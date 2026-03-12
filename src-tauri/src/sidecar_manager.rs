use std::io::{BufRead, BufReader, BufWriter, Write};
use std::process::{Child, Command, Stdio};
use anyhow::{anyhow, Context, Result};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ErrorInfo {
    pub module_name: String,
    pub error_type: String,
    pub message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub stack_trace: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub context: Option<serde_json::Value>,
    pub timestamp: String,
}

impl ErrorInfo {
    pub fn new(module_name: &str, error_type: &str, message: &str) -> Self {
        Self {
            module_name: module_name.to_string(),
            error_type: error_type.to_string(),
            message: message.to_string(),
            stack_trace: None,
            context: None,
            timestamp: chrono::Utc::now().to_rfc3339(),
        }
    }

    pub fn with_stack_trace(mut self, trace: &str) -> Self {
        self.stack_trace = Some(trace.to_string());
        self
    }

    pub fn with_context(mut self, ctx: serde_json::Value) -> Self {
        self.context = Some(ctx);
        self
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnalysisResult {
    pub severity: String,
    pub root_cause: String,
    pub suggested_fixes: Vec<String>,
    pub confidence: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CodeGenerationResult {
    pub success: bool,
    pub code: String,
    pub language: String,
    pub explanation: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FixResult {
    pub success: bool,
    pub analysis: AnalysisResult,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fix: Option<CodeGenerationResult>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
    pub processing_time_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SidecarStatus {
    pub running: bool,
    pub pid: Option<u32>,
    pub uptime_secs: Option<u64>,
    pub requests_processed: u64,
    pub last_error: Option<String>,
}

pub struct SidecarManager {
    process: Option<Child>,
    stdin: Option<Arc<Mutex<BufWriter<std::process::ChildStdin>>>>,
    stdout: Option<Arc<Mutex<BufReader<std::process::ChildStdout>>>>,
    requests_processed: u64,
    start_time: Option<std::time::Instant>,
    auto_restart: bool,
    max_restart_attempts: u32,
    restart_attempts: u32,
}

impl SidecarManager {
    pub fn new() -> Self {
        Self {
            process: None,
            stdin: None,
            stdout: None,
            requests_processed: 0,
            start_time: None,
            auto_restart: true,
            max_restart_attempts: 3,
            restart_attempts: 0,
        }
    }

    pub fn with_auto_restart(mut self, enabled: bool) -> Self {
        self.auto_restart = enabled;
        self
    }

    pub fn with_max_restart_attempts(mut self, attempts: u32) -> Self {
        self.max_restart_attempts = attempts;
        self
    }

    pub fn spawn(&mut self) -> Result<()> {
        if self.process.is_some() {
            return Err(anyhow!("Sidecar process is already running"));
        }

        let sidecar_path = std::env::current_dir()
            .unwrap_or_else(|_| std::path::PathBuf::from("."))
            .join("src-node");

        let mut child = Command::new("node")
            .arg(sidecar_path.join("dist/index.js"))
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .env("NODE_ENV", "production")
            .spawn()
            .context("Failed to spawn sidecar process")?;

        let stdin = child
            .stdin
            .take()
            .ok_or_else(|| anyhow!("Failed to open sidecar stdin"))?;
        let stdout = child
            .stdout
            .take()
            .ok_or_else(|| anyhow!("Failed to open sidecar stdout"))?;

        self.process = Some(child);
        self.stdin = Some(Arc::new(Mutex::new(BufWriter::new(stdin))));
        self.stdout = Some(Arc::new(Mutex::new(BufReader::new(stdout))));
        self.start_time = Some(std::time::Instant::now());
        self.restart_attempts = 0;

        log::info!("[SidecarManager] Sidecar process started");
        Ok(())
    }

    pub fn ensure_running(&mut self) -> Result<()> {
        if !self.is_running() {
            if self.auto_restart && self.restart_attempts < self.max_restart_attempts {
                self.restart_attempts += 1;
                log::warn!("[SidecarManager] Sidecar not running, attempting restart ({}/{})", 
                    self.restart_attempts, self.max_restart_attempts);
                self.spawn()?;
            } else {
                return Err(anyhow!("Sidecar process is not running and auto-restart is disabled or max attempts reached"));
            }
        }
        Ok(())
    }

    pub fn send_error(&mut self, error: &ErrorInfo) -> Result<FixResult> {
        self.ensure_running()?;

        let start = std::time::Instant::now();
        let error_json = serde_json::to_string(error)
            .context("Failed to serialize error to JSON")?;

        if let Some(stdin_arc) = &self.stdin {
            let mut stdin = stdin_arc
                .lock()
                .map_err(|_| anyhow!("Failed to lock sidecar stdin"))?;
            writeln!(stdin, "{}", error_json)
                .context("Failed to write to sidecar stdin")?;
            stdin.flush().context("Failed to flush sidecar stdin")?;
        } else {
            return Err(anyhow!("Sidecar stdin is not available"));
        }

        if let Some(stdout_arc) = &self.stdout {
            let mut stdout = stdout_arc
                .lock()
                .map_err(|_| anyhow!("Failed to lock sidecar stdout"))?;

            let mut line = String::new();
            stdout
                .read_line(&mut line)
                .context("Failed to read from sidecar stdout")?;

            if line.is_empty() {
                return Err(anyhow!("No response from sidecar"));
            }

            let mut fix_result: FixResult =
                serde_json::from_str(&line).context("Failed to parse sidecar response")?;
            
            fix_result.processing_time_ms = start.elapsed().as_millis() as u64;
            self.requests_processed += 1;
            
            Ok(fix_result)
        } else {
            Err(anyhow!("Sidecar stdout is not available"))
        }
    }

    pub fn is_running(&mut self) -> bool {
        if let Some(ref mut process) = self.process {
            match process.try_wait() {
                Ok(Some(_)) => {
                    self.process = None;
                    self.stdin = None;
                    self.stdout = None;
                    false
                }
                Ok(None) => true,
                Err(_) => false,
            }
        } else {
            false
        }
    }

    pub fn status(&mut self) -> SidecarStatus {
        SidecarStatus {
            running: self.is_running(),
            pid: self.process.as_ref().map(|p| p.id()),
            uptime_secs: self.start_time.map(|t| t.elapsed().as_secs()),
            requests_processed: self.requests_processed,
            last_error: None,
        }
    }

    pub fn shutdown(&mut self) -> Result<()> {
        if let Some(mut process) = self.process.take() {
            process.kill()?;
            process.wait()?;
            log::info!("[SidecarManager] Sidecar process shut down");
        }
        self.stdin = None;
        self.stdout = None;
        self.start_time = None;
        Ok(())
    }
}

impl Default for SidecarManager {
    fn default() -> Self {
        Self::new()
    }
}

impl Drop for SidecarManager {
    fn drop(&mut self) {
        let _ = self.shutdown();
    }
}

pub struct EvolutionCoordinator {
    sidecar: SidecarManager,
    error_history: Vec<ErrorInfo>,
    fix_history: Vec<FixResult>,
    max_history: usize,
}

impl EvolutionCoordinator {
    pub fn new() -> Self {
        Self {
            sidecar: SidecarManager::new()
                .with_auto_restart(true)
                .with_max_restart_attempts(3),
            error_history: Vec::new(),
            fix_history: Vec::new(),
            max_history: 100,
        }
    }

    pub fn start(&mut self) -> Result<()> {
        self.sidecar.spawn()
    }

    pub fn process_error(&mut self, error: ErrorInfo) -> Result<FixResult> {
        self.error_history.push(error.clone());
        if self.error_history.len() > self.max_history {
            self.error_history.remove(0);
        }

        let result = self.sidecar.send_error(&error)?;
        
        self.fix_history.push(result.clone());
        if self.fix_history.len() > self.max_history {
            self.fix_history.remove(0);
        }

        Ok(result)
    }

    pub fn get_error_history(&self) -> &[ErrorInfo] {
        &self.error_history
    }

    pub fn get_fix_history(&self) -> &[FixResult] {
        &self.fix_history
    }

    pub fn get_status(&mut self) -> SidecarStatus {
        self.sidecar.status()
    }

    pub fn shutdown(&mut self) -> Result<()> {
        self.sidecar.shutdown()
    }
}

impl Default for EvolutionCoordinator {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_error_info_creation() {
        let error = ErrorInfo::new("test_module", "RuntimeError", "Division by zero")
            .with_stack_trace("at divide() line 10");
        
        assert_eq!(error.module_name, "test_module");
        assert_eq!(error.error_type, "RuntimeError");
        assert!(error.stack_trace.is_some());
    }

    #[test]
    fn test_sidecar_manager_creation() {
        let mut manager = SidecarManager::new();
        assert!(!manager.is_running());
    }

    #[test]
    fn test_error_info_serialization() {
        let error = ErrorInfo::new("test", "Error", "message");
        let json = serde_json::to_string(&error).unwrap();
        assert!(json.contains("test"));
        assert!(json.contains("Error"));
    }

    #[test]
    fn test_fix_result_deserialization() {
        let json = r#"{
            "success": true,
            "analysis": {
                "severity": "high",
                "root_cause": "Test cause",
                "suggested_fixes": ["fix1"],
                "confidence": 0.85
            },
            "fix": {
                "success": true,
                "code": "(module)",
                "language": "wat",
                "explanation": "Test"
            },
            "processing_time_ms": 1500
        }"#;

        let result: FixResult = serde_json::from_str(json).unwrap();
        assert!(result.success);
        assert_eq!(result.analysis.confidence, 0.85);
    }
}
