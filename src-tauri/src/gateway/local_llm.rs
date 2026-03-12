use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use std::time::Duration;
use super::provider::{ModelProvider, GatewayError};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OllamaConfig {
    pub base_url: String,
    pub model: String,
    pub temperature: f32,
    pub top_p: f32,
    pub top_k: u32,
    pub num_ctx: u32,
    pub num_predict: i32,
    pub stop: Vec<String>,
}

impl Default for OllamaConfig {
    fn default() -> Self {
        Self {
            base_url: "http://localhost:11434".to_string(),
            model: "llama2".to_string(),
            temperature: 0.7,
            top_p: 0.9,
            top_k: 40,
            num_ctx: 4096,
            num_predict: -1,
            stop: vec![],
        }
    }
}

#[derive(Debug, Serialize)]
struct OllamaRequest {
    model: String,
    prompt: String,
    stream: bool,
    options: OllamaOptions,
}

#[derive(Debug, Serialize)]
struct OllamaOptions {
    temperature: f32,
    top_p: f32,
    top_k: u32,
    num_ctx: u32,
    num_predict: i32,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    stop: Vec<String>,
}

#[derive(Debug, Deserialize)]
struct OllamaResponse {
    response: String,
    done: bool,
}

pub struct OllamaProvider {
    config: OllamaConfig,
    client: reqwest::Client,
}

impl OllamaProvider {
    pub fn new(config: OllamaConfig) -> Self {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(300))
            .build()
            .expect("Failed to create HTTP client");
        
        Self { config, client }
    }

    pub fn with_default_config() -> Self {
        Self::new(OllamaConfig::default())
    }

    pub async fn is_available(&self) -> bool {
        let url = format!("{}/api/tags", self.config.base_url);
        match self.client.get(&url).send().await {
            Ok(response) => response.status().is_success(),
            Err(_) => false,
        }
    }

    pub async fn list_models(&self) -> Result<Vec<String>, GatewayError> {
        let url = format!("{}/api/tags", self.config.base_url);
        
        let response = self.client
            .get(&url)
            .send()
            .await
            .map_err(|e| GatewayError::Other(format!("Failed to list models: {}", e)))?;

        #[derive(Deserialize)]
        struct ModelsResponse {
            models: Vec<ModelInfo>,
        }

        #[derive(Deserialize)]
        struct ModelInfo {
            name: String,
        }

        let data: ModelsResponse = response
            .json()
            .await
            .map_err(|e| GatewayError::Other(format!("Failed to parse response: {}", e)))?;

        Ok(data.models.into_iter().map(|m| m.name).collect())
    }

    pub async fn pull_model(&self, model: &str) -> Result<(), GatewayError> {
        let url = format!("{}/api/pull", self.config.base_url);
        
        #[derive(Serialize)]
        struct PullRequest {
            name: String,
        }

        let _response = self.client
            .post(&url)
            .json(&PullRequest { name: model.to_string() })
            .send()
            .await
            .map_err(|e| GatewayError::Other(format!("Failed to pull model: {}", e)))?;

        Ok(())
    }
}

#[async_trait]
impl ModelProvider for OllamaProvider {
    async fn generate(&self, prompt: String) -> Result<String, GatewayError> {
        let url = format!("{}/api/generate", self.config.base_url);
        
        let request = OllamaRequest {
            model: self.config.model.clone(),
            prompt,
            stream: false,
            options: OllamaOptions {
                temperature: self.config.temperature,
                top_p: self.config.top_p,
                top_k: self.config.top_k,
                num_ctx: self.config.num_ctx,
                num_predict: self.config.num_predict,
                stop: self.config.stop.clone(),
            },
        };

        let response = self.client
            .post(&url)
            .json(&request)
            .send()
            .await
            .map_err(|e| GatewayError::Other(format!("Request failed: {}", e)))?;

        if !response.status().is_success() {
            let status = response.status();
            let body = response.text().await.unwrap_or_default();
            return Err(GatewayError::Other(format!(
                "Ollama returned status {}: {}",
                status, body
            )));
        }

        let data: OllamaResponse = response
            .json()
            .await
            .map_err(|e| GatewayError::Other(format!("Failed to parse response: {}", e)))?;

        Ok(data.response)
    }

    async fn generate_stream(
        &self,
        prompt: String,
    ) -> Result<tokio::sync::mpsc::Receiver<String>, GatewayError> {
        let url = format!("{}/api/generate", self.config.base_url);
        
        let request = OllamaRequest {
            model: self.config.model.clone(),
            prompt,
            stream: true,
            options: OllamaOptions {
                temperature: self.config.temperature,
                top_p: self.config.top_p,
                top_k: self.config.top_k,
                num_ctx: self.config.num_ctx,
                num_predict: self.config.num_predict,
                stop: self.config.stop.clone(),
            },
        };

        let (tx, rx) = tokio::sync::mpsc::channel(100);

        let client = self.client.clone();
        let url = url.clone();
        
        tokio::spawn(async move {
            match client.post(&url).json(&request).send().await {
                Ok(response) => {
                    use futures::StreamExt;
                    let mut stream = response.bytes_stream();
                    
                    while let Some(chunk) = stream.next().await {
                        match chunk {
                            Ok(bytes) => {
                                if let Ok(text) = std::str::from_utf8(&bytes) {
                                    for line in text.lines() {
                                        if let Ok(data) = serde_json::from_str::<OllamaResponse>(line) {
                                            if tx.send(data.response).await.is_err() {
                                                break;
                                            }
                                        }
                                    }
                                }
                            }
                            Err(_) => break,
                        }
                    }
                }
                Err(_) => {}
            }
        });

        Ok(rx)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocalLLMConfig {
    pub provider: String,
    pub base_url: String,
    pub model: String,
    pub api_key: Option<String>,
    pub temperature: f32,
    pub max_tokens: u32,
}

impl Default for LocalLLMConfig {
    fn default() -> Self {
        Self {
            provider: "ollama".to_string(),
            base_url: "http://localhost:11434".to_string(),
            model: "llama2".to_string(),
            api_key: None,
            temperature: 0.7,
            max_tokens: 2048,
        }
    }
}

pub struct LocalLLMProvider {
    config: LocalLLMConfig,
    client: reqwest::Client,
}

impl LocalLLMProvider {
    pub fn new(config: LocalLLMConfig) -> Self {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(300))
            .build()
            .expect("Failed to create HTTP client");
        
        Self { config, client }
    }

    pub async fn health_check(&self) -> Result<bool, GatewayError> {
        match self.config.provider.as_str() {
            "ollama" => {
                let url = format!("{}/api/tags", self.config.base_url);
                match self.client.get(&url).send().await {
                    Ok(response) => Ok(response.status().is_success()),
                    Err(_) => Ok(false),
                }
            }
            "lmstudio" => {
                let url = format!("{}/v1/models", self.config.base_url);
                match self.client.get(&url).send().await {
                    Ok(response) => Ok(response.status().is_success()),
                    Err(_) => Ok(false),
                }
            }
            _ => Ok(false),
        }
    }
}

#[async_trait]
impl ModelProvider for LocalLLMProvider {
    async fn generate(&self, prompt: String) -> Result<String, GatewayError> {
        match self.config.provider.as_str() {
            "ollama" => {
                let ollama = OllamaProvider::new(OllamaConfig {
                    base_url: self.config.base_url.clone(),
                    model: self.config.model.clone(),
                    temperature: self.config.temperature,
                    ..Default::default()
                });
                ollama.generate(prompt).await
            }
            "lmstudio" | "openai-compatible" => {
                self.generate_openai_compatible(prompt).await
            }
            _ => Err(GatewayError::Other(format!(
                "Unknown provider: {}",
                self.config.provider
            ))),
        }
    }

    async fn generate_stream(
        &self,
        prompt: String,
    ) -> Result<tokio::sync::mpsc::Receiver<String>, GatewayError> {
        match self.config.provider.as_str() {
            "ollama" => {
                let ollama = OllamaProvider::new(OllamaConfig {
                    base_url: self.config.base_url.clone(),
                    model: self.config.model.clone(),
                    temperature: self.config.temperature,
                    ..Default::default()
                });
                ollama.generate_stream(prompt).await
            }
            _ => {
                let (tx, rx) = tokio::sync::mpsc::channel(1);
                let result = self.generate(prompt).await?;
                let _ = tx.send(result).await;
                Ok(rx)
            }
        }
    }
}

impl LocalLLMProvider {
    async fn generate_openai_compatible(&self, prompt: String) -> Result<String, GatewayError> {
        let url = format!("{}/v1/chat/completions", self.config.base_url);
        
        #[derive(Serialize)]
        struct ChatRequest {
            model: String,
            messages: Vec<Message>,
            temperature: f32,
            max_tokens: u32,
            stream: bool,
        }

        #[derive(Serialize)]
        struct Message {
            role: String,
            content: String,
        }

        let request = ChatRequest {
            model: self.config.model.clone(),
            messages: vec![Message {
                role: "user".to_string(),
                content: prompt,
            }],
            temperature: self.config.temperature,
            max_tokens: self.config.max_tokens,
            stream: false,
        };

        let mut builder = self.client.post(&url).json(&request);
        
        if let Some(ref api_key) = self.config.api_key {
            builder = builder.header("Authorization", format!("Bearer {}", api_key));
        }

        let response = builder
            .send()
            .await
            .map_err(|e| GatewayError::Other(format!("Request failed: {}", e)))?;

        if !response.status().is_success() {
            return Err(GatewayError::Other(format!(
                "API returned status: {}",
                response.status()
            )));
        }

        #[derive(Deserialize)]
        struct ChatResponse {
            choices: Vec<Choice>,
        }

        #[derive(Deserialize)]
        struct Choice {
            message: ResponseMessage,
        }

        #[derive(Deserialize)]
        struct ResponseMessage {
            content: String,
        }

        let data: ChatResponse = response
            .json()
            .await
            .map_err(|e| GatewayError::Other(format!("Failed to parse response: {}", e)))?;

        data.choices
            .first()
            .map(|c| c.message.content.clone())
            .ok_or_else(|| GatewayError::Other("No response generated".to_string()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_ollama_config_default() {
        let config = OllamaConfig::default();
        assert_eq!(config.base_url, "http://localhost:11434");
        assert_eq!(config.model, "llama2");
        assert_eq!(config.temperature, 0.7);
    }

    #[test]
    fn test_local_llm_config_default() {
        let config = LocalLLMConfig::default();
        assert_eq!(config.provider, "ollama");
        assert!(config.api_key.is_none());
    }
}
