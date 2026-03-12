use std::time::{Duration, Instant};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BenchmarkResult {
    pub module_name: String,
    pub function_name: String,
    pub iterations: u64,
    pub total_duration_ms: f64,
    pub average_duration_us: f64,
    pub min_duration_us: f64,
    pub max_duration_us: f64,
    pub operations_per_second: f64,
    pub p50_us: f64,
    pub p95_us: f64,
    pub p99_us: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BenchmarkConfig {
    pub warmup_iterations: u64,
    pub measurement_iterations: u64,
    pub max_duration_seconds: u64,
}

impl Default for BenchmarkConfig {
    fn default() -> Self {
        Self {
            warmup_iterations: 10,
            measurement_iterations: 100,
            max_duration_seconds: 60,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BenchmarkReport {
    pub timestamp: u64,
    pub config: BenchmarkConfig,
    pub results: Vec<BenchmarkResult>,
    pub system_info: SystemBenchmarkInfo,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SystemBenchmarkInfo {
    pub platform: String,
    pub cpu_count: usize,
    pub total_memory_mb: u64,
}

pub struct BenchmarkRunner {
    config: BenchmarkConfig,
    results: Vec<BenchmarkResult>,
}

impl BenchmarkRunner {
    pub fn new(config: BenchmarkConfig) -> Self {
        Self {
            config,
            results: Vec::new(),
        }
    }

    pub fn with_default_config() -> Self {
        Self::new(BenchmarkConfig::default())
    }

    pub fn run_benchmark<F>(
        &mut self,
        module_name: &str,
        function_name: &str,
        mut operation: F,
    ) -> BenchmarkResult
    where
        F: FnMut() -> Result<(), Box<dyn std::error::Error>>,
    {
        log::info!(
            "[Benchmark] Starting benchmark for {}::{}",
            module_name,
            function_name
        );

        // Warmup phase
        for _ in 0..self.config.warmup_iterations {
            let _ = operation();
        }

        // Measurement phase
        let mut durations = Vec::with_capacity(self.config.measurement_iterations as usize);
        let start_total = Instant::now();

        for _ in 0..self.config.measurement_iterations {
            let start = Instant::now();
            let _ = operation();
            durations.push(start.elapsed());
        }

        let total_duration = start_total.elapsed();

        // Calculate statistics
        let result = self.calculate_statistics(
            module_name,
            function_name,
            durations,
            total_duration,
        );

        self.results.push(result.clone());
        result
    }

    fn calculate_statistics(
        &self,
        module_name: &str,
        function_name: &str,
        durations: Vec<Duration>,
        total_duration: Duration,
    ) -> BenchmarkResult {
        let iterations = durations.len() as u64;
        
        let mut durations_us: Vec<f64> = durations
            .iter()
            .map(|d| d.as_secs_f64() * 1_000_000.0)
            .collect();
        durations_us.sort_by(|a, b| a.partial_cmp(b).unwrap());

        let total_duration_ms = total_duration.as_secs_f64() * 1000.0;
        let average_duration_us = durations_us.iter().sum::<f64>() / iterations as f64;
        let min_duration_us = durations_us.first().copied().unwrap_or(0.0);
        let max_duration_us = durations_us.last().copied().unwrap_or(0.0);
        
        let operations_per_second = if total_duration.as_secs_f64() > 0.0 {
            iterations as f64 / total_duration.as_secs_f64()
        } else {
            0.0
        };

        let p50_us = Self::percentile(&durations_us, 50.0);
        let p95_us = Self::percentile(&durations_us, 95.0);
        let p99_us = Self::percentile(&durations_us, 99.0);

        BenchmarkResult {
            module_name: module_name.to_string(),
            function_name: function_name.to_string(),
            iterations,
            total_duration_ms,
            average_duration_us,
            min_duration_us,
            max_duration_us,
            operations_per_second,
            p50_us,
            p95_us,
            p99_us,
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

    pub fn get_results(&self) -> &[BenchmarkResult] {
        &self.results
    }

    pub fn clear_results(&mut self) {
        self.results.clear();
    }

    pub fn generate_report(&self) -> BenchmarkReport {
        let system_info = SystemBenchmarkInfo {
            platform: std::env::consts::OS.to_string(),
            cpu_count: num_cpus::get(),
            total_memory_mb: sys_info::mem_info()
                .map(|m| m.total / 1024)
                .unwrap_or(0),
        };

        BenchmarkReport {
            timestamp: std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_secs(),
            config: self.config.clone(),
            results: self.results.clone(),
            system_info,
        }
    }

    pub fn compare_results(
        &self,
        baseline: &BenchmarkResult,
        current: &BenchmarkResult,
    ) -> BenchmarkComparison {
        let avg_change_percent = if baseline.average_duration_us > 0.0 {
            ((current.average_duration_us - baseline.average_duration_us) 
                / baseline.average_duration_us) * 100.0
        } else {
            0.0
        };

        let ops_change_percent = if baseline.operations_per_second > 0.0 {
            ((current.operations_per_second - baseline.operations_per_second) 
                / baseline.operations_per_second) * 100.0
        } else {
            0.0
        };

        BenchmarkComparison {
            baseline: baseline.clone(),
            current: current.clone(),
            avg_duration_change_percent: avg_change_percent,
            ops_per_second_change_percent: ops_change_percent,
            is_regression: avg_change_percent > 10.0,
            is_improvement: avg_change_percent < -10.0,
        }
    }
}

#[derive(Debug, Serialize)]
pub struct BenchmarkComparison {
    pub baseline: BenchmarkResult,
    pub current: BenchmarkResult,
    pub avg_duration_change_percent: f64,
    pub ops_per_second_change_percent: f64,
    pub is_regression: bool,
    pub is_improvement: bool,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_benchmark_runner() {
        let mut runner = BenchmarkRunner::with_default_config();
        
        let result = runner.run_benchmark(
            "test_module",
            "test_function",
            || Ok(()),
        );

        assert_eq!(result.module_name, "test_module");
        assert_eq!(result.function_name, "test_function");
        assert_eq!(result.iterations, 100);
        assert!(result.average_duration_us >= 0.0);
    }

    #[test]
    fn test_percentile() {
        let values = vec![1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0, 9.0, 10.0];
        
        let p50 = BenchmarkRunner::percentile(&values, 50.0);
        assert!((p50 - 5.5).abs() < 0.01);
        
        let p95 = BenchmarkRunner::percentile(&values, 95.0);
        assert!((p95 - 9.55).abs() < 0.01);
    }

    #[test]
    fn test_benchmark_comparison() {
        let runner = BenchmarkRunner::with_default_config();
        
        let baseline = BenchmarkResult {
            module_name: "test".to_string(),
            function_name: "func".to_string(),
            iterations: 100,
            total_duration_ms: 100.0,
            average_duration_us: 1000.0,
            min_duration_us: 800.0,
            max_duration_us: 1200.0,
            operations_per_second: 1000.0,
            p50_us: 950.0,
            p95_us: 1100.0,
            p99_us: 1150.0,
        };

        let current = BenchmarkResult {
            module_name: "test".to_string(),
            function_name: "func".to_string(),
            iterations: 100,
            total_duration_ms: 80.0,
            average_duration_us: 800.0,
            min_duration_us: 600.0,
            max_duration_us: 1000.0,
            operations_per_second: 1250.0,
            p50_us: 750.0,
            p95_us: 900.0,
            p99_us: 950.0,
        };

        let comparison = runner.compare_results(&baseline, &current);
        
        assert!(comparison.is_improvement);
        assert!(!comparison.is_regression);
        assert!((comparison.avg_duration_change_percent - (-20.0)).abs() < 0.01);
    }
}
