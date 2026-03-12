use std::collections::HashMap;
use std::time::{Duration, Instant};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceMetric {
    pub name: String,
    pub value: f64,
    pub unit: String,
    pub timestamp: u64,
    pub tags: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceSnapshot {
    pub timestamp: u64,
    pub metrics: Vec<PerformanceMetric>,
    pub memory_usage_mb: f64,
    pub cpu_usage_percent: f64,
    pub module_count: usize,
    pub error_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceReport {
    pub duration_seconds: u64,
    pub total_operations: u64,
    pub operations_per_second: f64,
    pub average_latency_ms: f64,
    pub p50_latency_ms: f64,
    pub p95_latency_ms: f64,
    pub p99_latency_ms: f64,
    pub error_rate: f64,
    pub throughput: f64,
}

pub struct PerformanceMonitor {
    start_time: Instant,
    operation_latencies: Vec<Duration>,
    operation_counts: HashMap<String, u64>,
    error_counts: HashMap<String, u64>,
    snapshots: Vec<PerformanceSnapshot>,
    max_snapshots: usize,
}

impl PerformanceMonitor {
    pub fn new() -> Self {
        Self {
            start_time: Instant::now(),
            operation_latencies: Vec::new(),
            operation_counts: HashMap::new(),
            error_counts: HashMap::new(),
            snapshots: Vec::new(),
            max_snapshots: 1000,
        }
    }

    pub fn record_operation(&mut self, operation: &str, latency: Duration) {
        *self.operation_counts.entry(operation.to_string()).or_insert(0) += 1;
        self.operation_latencies.push(latency);
        
        if self.operation_latencies.len() > 10000 {
            self.operation_latencies.remove(0);
        }
    }

    pub fn record_error(&mut self, operation: &str) {
        *self.error_counts.entry(operation.to_string()).or_insert(0) += 1;
    }

    pub fn take_snapshot(&mut self, module_count: usize, error_count: usize) -> PerformanceSnapshot {
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        let memory_usage_mb = Self::get_memory_usage_mb();
        let cpu_usage_percent = Self::get_cpu_usage_percent();

        let snapshot = PerformanceSnapshot {
            timestamp,
            metrics: self.collect_current_metrics(),
            memory_usage_mb,
            cpu_usage_percent,
            module_count,
            error_count,
        };

        self.snapshots.push(snapshot.clone());
        
        if self.snapshots.len() > self.max_snapshots {
            self.snapshots.remove(0);
        }

        snapshot
    }

    fn collect_current_metrics(&self) -> Vec<PerformanceMetric> {
        let mut metrics = Vec::new();
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        for (op, count) in &self.operation_counts {
            metrics.push(PerformanceMetric {
                name: format!("{}_count", op),
                value: *count as f64,
                unit: "count".to_string(),
                timestamp,
                tags: HashMap::new(),
            });
        }

        for (op, count) in &self.error_counts {
            metrics.push(PerformanceMetric {
                name: format!("{}_errors", op),
                value: *count as f64,
                unit: "count".to_string(),
                timestamp,
                tags: HashMap::new(),
            });
        }

        metrics
    }

    fn get_memory_usage_mb() -> f64 {
        0.0
    }

    fn get_cpu_usage_percent() -> f64 {
        0.0
    }

    pub fn generate_report(&self) -> PerformanceReport {
        let duration_seconds = self.start_time.elapsed().as_secs();
        let total_operations: u64 = self.operation_counts.values().sum();
        let total_errors: u64 = self.error_counts.values().sum();

        let operations_per_second = if duration_seconds > 0 {
            total_operations as f64 / duration_seconds as f64
        } else {
            0.0
        };

        let mut latencies_ms: Vec<f64> = self.operation_latencies
            .iter()
            .map(|d| d.as_secs_f64() * 1000.0)
            .collect();
        latencies_ms.sort_by(|a, b| a.partial_cmp(b).unwrap());

        let average_latency_ms = if !latencies_ms.is_empty() {
            latencies_ms.iter().sum::<f64>() / latencies_ms.len() as f64
        } else {
            0.0
        };

        let p50_latency_ms = Self::percentile(&latencies_ms, 50.0);
        let p95_latency_ms = Self::percentile(&latencies_ms, 95.0);
        let p99_latency_ms = Self::percentile(&latencies_ms, 99.0);

        let error_rate = if total_operations > 0 {
            total_errors as f64 / total_operations as f64
        } else {
            0.0
        };

        PerformanceReport {
            duration_seconds,
            total_operations,
            operations_per_second,
            average_latency_ms,
            p50_latency_ms,
            p95_latency_ms,
            p99_latency_ms,
            error_rate,
            throughput: operations_per_second,
        }
    }

    fn percentile(sorted_values: &[f64], p: f64) -> f64 {
        if sorted_values.is_empty() {
            return 0.0;
        }
        
        if sorted_values.len() == 1 {
            return sorted_values[0];
        }
        
        let rank = (p / 100.0) * (sorted_values.len() - 1) as f64;
        let lower = rank.floor() as usize;
        let upper = (lower + 1).min(sorted_values.len() - 1);
        let fraction = rank - lower as f64;
        
        sorted_values[lower] * (1.0 - fraction) + sorted_values[upper] * fraction
    }

    pub fn get_operation_stats(&self) -> &HashMap<String, u64> {
        &self.operation_counts
    }

    pub fn get_error_stats(&self) -> &HashMap<String, u64> {
        &self.error_counts
    }

    pub fn get_snapshots(&self) -> &[PerformanceSnapshot] {
        &self.snapshots
    }

    pub fn reset(&mut self) {
        self.start_time = Instant::now();
        self.operation_latencies.clear();
        self.operation_counts.clear();
        self.error_counts.clear();
        self.snapshots.clear();
    }
}

impl Default for PerformanceMonitor {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_performance_monitor() {
        let mut monitor = PerformanceMonitor::new();
        
        monitor.record_operation("module_load", Duration::from_millis(10));
        monitor.record_operation("module_load", Duration::from_millis(15));
        monitor.record_operation("module_call", Duration::from_millis(5));
        
        let stats = monitor.get_operation_stats();
        assert_eq!(*stats.get("module_load").unwrap(), 2);
        assert_eq!(*stats.get("module_call").unwrap(), 1);
    }

    #[test]
    fn test_performance_report() {
        let mut monitor = PerformanceMonitor::new();
        
        for i in 0..100 {
            monitor.record_operation("test_op", Duration::from_millis(i + 1));
        }
        
        let report = monitor.generate_report();
        assert_eq!(report.total_operations, 100);
        assert!(report.average_latency_ms > 0.0);
    }

    #[test]
    fn test_percentile() {
        let values = vec![1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0];
        
        assert!((PerformanceMonitor::percentile(&values, 50.0) - 5.5).abs() < 0.01);
        assert!((PerformanceMonitor::percentile(&values, 95.0) - 9.55).abs() < 0.01);
        assert!((PerformanceMonitor::percentile(&values, 99.0) - 9.91).abs() < 0.01);
        assert!((PerformanceMonitor::percentile(&values, 0.0) - 1.0).abs() < 0.01);
        assert!((PerformanceMonitor::percentile(&values, 100.0) - 10.0).abs() < 0.01);
    }
}
