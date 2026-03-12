use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ErrorLog {
    pub id: String,
    pub module_name: String,
    pub error_type: String,
    pub message: String,
    pub stack_trace: String,
    pub timestamp: u64,
}

impl ErrorLog {
    pub fn new(
        module_name: String,
        error_type: String,
        message: String,
        stack_trace: String,
    ) -> Self {
        let timestamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs();

        Self {
            id: format!("{}-{}", module_name, timestamp),
            module_name,
            error_type,
            message,
            stack_trace,
            timestamp,
        }
    }
}

/// 错误日志存储
pub struct ErrorLogger {
    logs: Vec<ErrorLog>,
    max_logs: usize,
}

impl ErrorLogger {
    pub fn new(max_logs: usize) -> Self {
        Self {
            logs: Vec::new(),
            max_logs,
        }
    }

    pub fn log_error(&mut self, error: ErrorLog) {
        self.logs.push(error);
        // 只保留最近的 N 条日志
        if self.logs.len() > self.max_logs {
            self.logs.remove(0);
        }
    }

    pub fn get_errors(&self, module_name: &str) -> Vec<ErrorLog> {
        self.logs
            .iter()
            .filter(|log| log.module_name == module_name)
            .cloned()
            .collect()
    }

    pub fn get_recent_errors(&self, count: usize) -> Vec<ErrorLog> {
        self.logs.iter().rev().take(count).cloned().collect()
    }

    pub fn clear(&mut self) {
        self.logs.clear();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_error_log_creation() {
        let log = ErrorLog::new(
            "test_module".to_string(),
            "Panic".to_string(),
            "Assertion failed".to_string(),
            "at line 42".to_string(),
        );

        assert_eq!(log.module_name, "test_module");
        assert_eq!(log.error_type, "Panic");
        assert_eq!(log.message, "Assertion failed");
        assert_eq!(log.stack_trace, "at line 42");
        assert!(log.timestamp > 0);
    }

    #[test]
    fn test_error_logger() {
        let mut logger = ErrorLogger::new(5);

        let log1 = ErrorLog::new(
            "module1".to_string(),
            "Panic".to_string(),
            "Error 1".to_string(),
            "stack1".to_string(),
        );
        logger.log_error(log1);

        let log2 = ErrorLog::new(
            "module1".to_string(),
            "Panic".to_string(),
            "Error 2".to_string(),
            "stack2".to_string(),
        );
        logger.log_error(log2);

        let errors = logger.get_errors("module1");
        assert_eq!(errors.len(), 2);

        let recent = logger.get_recent_errors(1);
        assert_eq!(recent.len(), 1);
        assert_eq!(recent[0].message, "Error 2");
    }

    #[test]
    fn test_error_logger_max_size() {
        let mut logger = ErrorLogger::new(3);

        for i in 0..5 {
            let log = ErrorLog::new(
                "module".to_string(),
                "Error".to_string(),
                format!("Error {}", i),
                "stack".to_string(),
            );
            logger.log_error(log);
        }

        assert_eq!(logger.logs.len(), 3);
        // 最早的两个应该被移除
        assert_eq!(logger.logs[0].message, "Error 2");
        assert_eq!(logger.logs[2].message, "Error 4");
    }
}
