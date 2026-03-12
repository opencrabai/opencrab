use std::collections::HashMap;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ErrorStatistics {
    pub total_errors: u64,
    pub errors_by_type: HashMap<String, u64>,
    pub errors_by_module: HashMap<String, u64>,
    pub errors_last_24h: u64,
    pub errors_last_7d: u64,
    pub most_common_errors: Vec<CommonError>,
    pub error_trend: Vec<DailyErrorCount>,
    pub self_healing_success_rate: f64,
    pub self_healing_attempts: u64,
    pub self_healing_successes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommonError {
    pub error_type: String,
    pub message_pattern: String,
    pub count: u64,
    pub first_seen: u64,
    pub last_seen: u64,
    pub affected_modules: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DailyErrorCount {
    pub date: String,
    pub count: u64,
    pub resolved: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ErrorAnalysis {
    pub error_id: String,
    pub module: String,
    pub error_type: String,
    pub message: String,
    pub stack_trace: Option<String>,
    pub timestamp: u64,
    pub severity: ErrorSeverity,
    pub suggested_fix: Option<String>,
    pub related_errors: Vec<String>,
    pub root_cause: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum ErrorSeverity {
    Low,
    Medium,
    High,
    Critical,
}

pub struct ErrorAnalyzer {
    error_patterns: Vec<ErrorPattern>,
}

#[derive(Debug, Clone)]
struct ErrorPattern {
    pattern: regex::Regex,
    error_type: String,
    severity: ErrorSeverity,
    suggested_fix: String,
}

impl ErrorAnalyzer {
    pub fn new() -> Self {
        let patterns = vec![
            Self::create_pattern(
                r"memory access out of bounds",
                "MemoryError",
                ErrorSeverity::High,
                "Check array bounds and memory allocation size",
            ),
            Self::create_pattern(
                r"unreachable executed",
                "UnreachableError",
                ErrorSeverity::Critical,
                "Review control flow and remove unreachable code",
            ),
            Self::create_pattern(
                r"indirect call type mismatch",
                "TypeMismatchError",
                ErrorSeverity::High,
                "Verify function signatures match expected types",
            ),
            Self::create_pattern(
                r"stack underflow",
                "StackError",
                ErrorSeverity::High,
                "Check stack operations and ensure proper push/pop balance",
            ),
            Self::create_pattern(
                r"permission denied",
                "PermissionError",
                ErrorSeverity::Medium,
                "Request required permissions before executing operation",
            ),
            Self::create_pattern(
                r"module not found",
                "ModuleNotFoundError",
                ErrorSeverity::Medium,
                "Ensure module is loaded before calling functions",
            ),
            Self::create_pattern(
                r"function not found",
                "FunctionNotFoundError",
                ErrorSeverity::Medium,
                "Verify function name and module exports",
            ),
        ];

        Self { error_patterns: patterns }
    }

    fn create_pattern(
        pattern_str: &str,
        error_type: &str,
        severity: ErrorSeverity,
        suggested_fix: &str,
    ) -> ErrorPattern {
        ErrorPattern {
            pattern: regex::Regex::new(pattern_str).unwrap(),
            error_type: error_type.to_string(),
            severity,
            suggested_fix: suggested_fix.to_string(),
        }
    }

    pub fn analyze(&self, error_message: &str, module: &str) -> ErrorAnalysis {
        let error_id = format!("err-{}", uuid::Uuid::new_v4());
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        for pattern in &self.error_patterns {
            if pattern.pattern.is_match(error_message) {
                return ErrorAnalysis {
                    error_id: error_id.clone(),
                    module: module.to_string(),
                    error_type: pattern.error_type.clone(),
                    message: error_message.to_string(),
                    stack_trace: None,
                    timestamp,
                    severity: pattern.severity.clone(),
                    suggested_fix: Some(pattern.suggested_fix.clone()),
                    related_errors: vec![],
                    root_cause: None,
                };
            }
        }

        ErrorAnalysis {
            error_id,
            module: module.to_string(),
            error_type: "UnknownError".to_string(),
            message: error_message.to_string(),
            stack_trace: None,
            timestamp,
            severity: ErrorSeverity::Medium,
            suggested_fix: None,
            related_errors: vec![],
            root_cause: None,
        }
    }

    pub fn calculate_statistics(&self, errors: &[ErrorAnalysis]) -> ErrorStatistics {
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        let one_day_ago = now - 86400;
        let seven_days_ago = now - 86400 * 7;

        let mut errors_by_type: HashMap<String, u64> = HashMap::new();
        let mut errors_by_module: HashMap<String, u64> = HashMap::new();
        let mut errors_last_24h = 0u64;
        let mut errors_last_7d = 0u64;

        for error in errors {
            *errors_by_type.entry(error.error_type.clone()).or_insert(0) += 1;
            *errors_by_module.entry(error.module.clone()).or_insert(0) += 1;

            if error.timestamp > one_day_ago {
                errors_last_24h += 1;
            }
            if error.timestamp > seven_days_ago {
                errors_last_7d += 1;
            }
        }

        let mut type_counts: Vec<_> = errors_by_type.iter().collect();
        type_counts.sort_by(|a, b| b.1.cmp(a.1));

        let most_common_errors = type_counts
            .iter()
            .take(5)
            .map(|(error_type, count)| CommonError {
                error_type: (*error_type).clone(),
                message_pattern: String::new(),
                count: **count,
                first_seen: 0,
                last_seen: now,
                affected_modules: vec![],
            })
            .collect();

        ErrorStatistics {
            total_errors: errors.len() as u64,
            errors_by_type,
            errors_by_module,
            errors_last_24h,
            errors_last_7d,
            most_common_errors,
            error_trend: vec![],
            self_healing_success_rate: 0.0,
            self_healing_attempts: 0,
            self_healing_successes: 0,
        }
    }

    pub fn find_related_errors(
        &self,
        target: &ErrorAnalysis,
        all_errors: &[ErrorAnalysis],
    ) -> Vec<String> {
        all_errors
            .iter()
            .filter(|e| {
                e.error_id != target.error_id
                    && (e.error_type == target.error_type
                        || e.module == target.module)
            })
            .map(|e| e.error_id.clone())
            .take(10)
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_analyze_memory_error() {
        let analyzer = ErrorAnalyzer::new();
        let analysis = analyzer.analyze("memory access out of bounds at offset 100", "test_module");

        assert_eq!(analysis.error_type, "MemoryError");
        assert_eq!(analysis.severity, ErrorSeverity::High);
        assert!(analysis.suggested_fix.is_some());
    }

    #[test]
    fn test_analyze_unknown_error() {
        let analyzer = ErrorAnalyzer::new();
        let analysis = analyzer.analyze("something weird happened", "test_module");

        assert_eq!(analysis.error_type, "UnknownError");
        assert_eq!(analysis.severity, ErrorSeverity::Medium);
    }

    #[test]
    fn test_calculate_statistics() {
        let analyzer = ErrorAnalyzer::new();
        let errors = vec![
            analyzer.analyze("memory access out of bounds", "module1"),
            analyzer.analyze("memory access out of bounds", "module1"),
            analyzer.analyze("permission denied", "module2"),
        ];

        let stats = analyzer.calculate_statistics(&errors);

        assert_eq!(stats.total_errors, 3);
        assert_eq!(*stats.errors_by_type.get("MemoryError").unwrap(), 2);
        assert_eq!(*stats.errors_by_module.get("module1").unwrap(), 2);
    }
}
