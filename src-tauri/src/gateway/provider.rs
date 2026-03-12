use async_trait::async_trait;
use std::collections::HashMap;
use std::sync::Arc;

#[async_trait]
pub trait ModelProvider: Send + Sync + 'static {
    async fn generate(&self, prompt: String) -> Result<String, GatewayError>;
    async fn generate_stream(&self, prompt: String) -> Result<tokio::sync::mpsc::Receiver<String>, GatewayError>;
}

pub struct ModelGateway {
    providers: HashMap<String, Arc<dyn ModelProvider>>,
    active_provider: String,
}

#[derive(Debug)]
pub enum GatewayError {
    ProviderNotFound(String),
    Other(String),
}

impl std::fmt::Display for GatewayError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            GatewayError::ProviderNotFound(name) => write!(f, "Provider {} not found", name),
            GatewayError::Other(msg) => write!(f, "{}", msg),
        }
    }
}

impl ModelGateway {
    pub fn new() -> Self {
        Self {
            providers: HashMap::new(),
            active_provider: String::from("default"),
        }
    }

    pub fn register_provider(&mut self, name: String, provider: Arc<dyn ModelProvider>) {
        self.providers.insert(name, provider);
    }

    pub fn set_active_provider(&mut self, name: String) -> Result<(), GatewayError> {
        if !self.providers.contains_key(&name) {
            return Err(GatewayError::ProviderNotFound(name));
        }
        self.active_provider = name;
        Ok(())
    }

    pub fn get_active_provider(&self) -> Result<Arc<dyn ModelProvider>, GatewayError> {
        self.providers
            .get(&self.active_provider)
            .cloned()
            .ok_or_else(|| GatewayError::ProviderNotFound(self.active_provider.clone()))
    }

    pub async fn generate(&self, prompt: String) -> Result<String, GatewayError> {
        let provider = self.get_active_provider()?;
        provider.generate(prompt).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct MockProvider {
        response: String,
    }

    #[async_trait]
    impl ModelProvider for MockProvider {
        async fn generate(&self, _prompt: String) -> Result<String, GatewayError> {
            Ok(self.response.clone())
        }

        async fn generate_stream(
            &self,
            _prompt: String,
        ) -> Result<tokio::sync::mpsc::Receiver<String>, GatewayError> {
            let (tx, rx) = tokio::sync::mpsc::channel(1);
            let _ = tx.send(self.response.clone()).await;
            Ok(rx)
        }
    }

    #[tokio::test]
    async fn test_gateway_register_and_use() {
        let mut gateway = ModelGateway::new();
        let provider = Arc::new(MockProvider {
            response: "Hello from mock".to_string(),
        });
        gateway.register_provider("mock".to_string(), provider);
        gateway.set_active_provider("mock".to_string()).unwrap();

        let result = gateway.generate("test prompt".to_string()).await;
        assert!(result.is_ok());
        assert_eq!(result.unwrap(), "Hello from mock");
    }
}
