use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use tokio::sync::Mutex;
use std::collections::HashMap;

use crate::sidecar_manager::{ErrorInfo, FixResult, EvolutionCoordinator, SidecarStatus};
use crate::core::hot_reload::HotReloadManager;
use crate::core::version_manager::ModuleVersionManager;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EvolutionEvent {
    pub id: String,
    pub timestamp: String,
    pub module_name: String,
    pub error: ErrorInfo,
    pub fix_result: FixResult,
    pub applied: bool,
    pub rollback_available: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EvolutionStats {
    pub total_errors: u64,
    pub total_fixes: u64,
    pub successful_fixes: u64,
    pub failed_fixes: u64,
    pub auto_applied: u64,
    pub rolled_back: u64,
    pub avg_processing_time_ms: f64,
    pub success_rate: f64,
}

impl Default for EvolutionStats {
    fn default() -> Self {
        Self {
            total_errors: 0,
            total_fixes: 0,
            successful_fixes: 0,
            failed_fixes: 0,
            auto_applied: 0,
            rolled_back: 0,
            avg_processing_time_ms: 0.0,
            success_rate: 0.0,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EvolutionConfig {
    pub auto_apply_fixes: bool,
    pub require_confirmation_for_critical: bool,
    pub max_auto_fixes_per_hour: u32,
    pub backup_before_fix: bool,
    pub rollback_enabled: bool,
    pub cooldown_seconds: u64,
}

impl Default for EvolutionConfig {
    fn default() -> Self {
        Self {
            auto_apply_fixes: true,
            require_confirmation_for_critical: true,
            max_auto_fixes_per_hour: 10,
            backup_before_fix: true,
            rollback_enabled: true,
            cooldown_seconds: 30,
        }
    }
}

pub struct EvolutionEngine {
    coordinator: Arc<Mutex<EvolutionCoordinator>>,
    hot_reloader: Arc<Mutex<HotReloadManager>>,
    version_manager: Arc<Mutex<ModuleVersionManager>>,
    config: EvolutionConfig,
    events: Vec<EvolutionEvent>,
    stats: EvolutionStats,
    modules_dir: PathBuf,
    fixes_this_hour: u32,
    last_fix_time: Option<std::time::Instant>,
}

impl EvolutionEngine {
    pub fn new(
        modules_dir: PathBuf,
        versions_dir: PathBuf,
    ) -> Self {
        let backup_dir = modules_dir.join("backups");
        Self {
            coordinator: Arc::new(Mutex::new(EvolutionCoordinator::new())),
            hot_reloader: Arc::new(Mutex::new(HotReloadManager::new(backup_dir))),
            version_manager: Arc::new(Mutex::new(ModuleVersionManager::new(versions_dir))),
            config: EvolutionConfig::default(),
            events: Vec::new(),
            stats: EvolutionStats::default(),
            modules_dir,
            fixes_this_hour: 0,
            last_fix_time: None,
        }
    }

    pub fn with_config(mut self, config: EvolutionConfig) -> Self {
        self.config = config;
        self
    }

    pub async fn start(&mut self) -> Result<()> {
        let mut coordinator = self.coordinator.lock().await;
        coordinator.start()?;
        log::info!("[EvolutionEngine] Started successfully");
        Ok(())
    }

    pub async fn process_error(&mut self, error: ErrorInfo) -> Result<EvolutionEvent> {
        self.stats.total_errors += 1;

        if !self.can_apply_fix() {
            log::warn!("[EvolutionEngine] Fix rate limit reached, skipping auto-fix");
            return self.create_skipped_event(error);
        }

        let fix_result = {
            let mut coordinator = self.coordinator.lock().await;
            coordinator.process_error(error.clone())?
        };

        self.stats.total_fixes += 1;
        if fix_result.success {
            self.stats.successful_fixes += 1;
        } else {
            self.stats.failed_fixes += 1;
        }

        let applied = if fix_result.success && self.should_auto_apply(&fix_result) {
            self.apply_fix(&error, &fix_result).await?
        } else {
            false
        };

        let event = EvolutionEvent {
            id: uuid::Uuid::new_v4().to_string(),
            timestamp: chrono::Utc::now().to_rfc3339(),
            module_name: error.module_name.clone(),
            error,
            fix_result,
            applied,
            rollback_available: applied && self.config.rollback_enabled,
        };

        self.events.push(event.clone());
        if self.events.len() > 100 {
            self.events.remove(0);
        }

        self.update_stats();
        self.last_fix_time = Some(std::time::Instant::now());
        self.fixes_this_hour += 1;

        Ok(event)
    }

    fn can_apply_fix(&self) -> bool {
        if let Some(last_time) = self.last_fix_time {
            if last_time.elapsed().as_secs() > 3600 {
                return true;
            }
        }
        self.fixes_this_hour < self.config.max_auto_fixes_per_hour
    }

    fn should_auto_apply(&self, fix_result: &FixResult) -> bool {
        if !self.config.auto_apply_fixes {
            return false;
        }

        if self.config.require_confirmation_for_critical {
            if fix_result.analysis.severity == "critical" {
                return false;
            }
        }

        fix_result.success && fix_result.fix.is_some()
    }

    async fn apply_fix(&mut self, error: &ErrorInfo, fix_result: &FixResult) -> Result<bool> {
        let fix = match &fix_result.fix {
            Some(f) => f,
            None => return Ok(false),
        };

        let module_path = self.modules_dir.join(format!("{}.wat", error.module_name));
        
        if self.config.backup_before_fix {
            let mut vm = self.version_manager.lock().await;
            if module_path.exists() {
                let _ = vm.register_module(&error.module_name, &module_path, Some("Pre-fix backup".to_string()));
            }
        }

        std::fs::write(&module_path, &fix.code)
            .context("Failed to write fix code to module file")?;

        let mut hot_reloader = self.hot_reloader.lock().await;
        hot_reloader.watch_module(&error.module_name, &module_path)?;

        log::info!("[EvolutionEngine] Successfully applied fix for module {}", error.module_name);
        self.stats.auto_applied += 1;
        Ok(true)
    }

    pub async fn rollback_last(&mut self, module_name: &str) -> Result<String> {
        let versions = {
            let vm = self.version_manager.lock().await;
            vm.list_versions(module_name).cloned()
        };

        let versions = versions.ok_or_else(|| anyhow::anyhow!("Module not found"))?;
        
        if versions.len() < 2 {
            return Err(anyhow::anyhow!("No previous version to rollback to"));
        }

        let prev_version = &versions[1];
        
        {
            let mut vm = self.version_manager.lock().await;
            vm.rollback(module_name, &prev_version.version)?;
        }

        let module_path = prev_version.wasm_path.clone();
        {
            let mut hot_reloader = self.hot_reloader.lock().await;
            hot_reloader.watch_module(module_name, &module_path)?;
        }

        self.stats.rolled_back += 1;
        log::info!("[EvolutionEngine] Rolled back module {} to version {}", module_name, prev_version.version);

        Ok(format!("Rolled back to version {}", prev_version.version))
    }

    fn create_skipped_event(&mut self, error: ErrorInfo) -> Result<EvolutionEvent> {
        Ok(EvolutionEvent {
            id: uuid::Uuid::new_v4().to_string(),
            timestamp: chrono::Utc::now().to_rfc3339(),
            module_name: error.module_name.clone(),
            error,
            fix_result: FixResult {
                success: false,
                analysis: crate::sidecar_manager::AnalysisResult {
                    severity: "unknown".to_string(),
                    root_cause: "Fix skipped due to rate limiting".to_string(),
                    suggested_fixes: vec![],
                    confidence: 0.0,
                },
                fix: None,
                error: Some("Rate limit reached".to_string()),
                processing_time_ms: 0,
            },
            applied: false,
            rollback_available: false,
        })
    }

    fn update_stats(&mut self) {
        if self.stats.total_fixes > 0 {
            self.stats.success_rate = 
                (self.stats.successful_fixes as f64 / self.stats.total_fixes as f64) * 100.0;
        }

        let total_time: u64 = self.events.iter()
            .map(|e| e.fix_result.processing_time_ms)
            .sum();
        if !self.events.is_empty() {
            self.stats.avg_processing_time_ms = 
                total_time as f64 / self.events.len() as f64;
        }
    }

    pub fn get_stats(&self) -> &EvolutionStats {
        &self.stats
    }

    pub fn get_events(&self) -> &[EvolutionEvent] {
        &self.events
    }

    pub fn get_recent_events(&self, limit: usize) -> Vec<&EvolutionEvent> {
        self.events.iter().rev().take(limit).collect()
    }

    pub fn get_config(&self) -> &EvolutionConfig {
        &self.config
    }

    pub fn set_config(&mut self, config: EvolutionConfig) {
        self.config = config;
    }

    pub async fn get_sidecar_status(&mut self) -> SidecarStatus {
        let mut coordinator = self.coordinator.lock().await;
        coordinator.get_status()
    }

    pub async fn shutdown(&mut self) -> Result<()> {
        let mut coordinator = self.coordinator.lock().await;
        coordinator.shutdown()?;
        log::info!("[EvolutionEngine] Shutdown complete");
        Ok(())
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SelfHealingReport {
    pub module_name: String,
    pub error_summary: String,
    pub analysis: crate::sidecar_manager::AnalysisResult,
    pub fix_applied: bool,
    pub fix_code: Option<String>,
    pub explanation: Option<String>,
    pub processing_time_ms: u64,
    pub recommendations: Vec<String>,
}

impl EvolutionEngine {
    pub fn generate_healing_report(&self, event: &EvolutionEvent) -> SelfHealingReport {
        let recommendations = if event.fix_result.success {
            vec![
                "Monitor the module for similar errors".to_string(),
                "Consider adding unit tests for edge cases".to_string(),
                "Review the fix code for potential improvements".to_string(),
            ]
        } else {
            vec![
                "Manual intervention may be required".to_string(),
                "Check module dependencies".to_string(),
                "Review error logs for more details".to_string(),
            ]
        };

        SelfHealingReport {
            module_name: event.module_name.clone(),
            error_summary: format!("{}: {}", event.error.error_type, event.error.message),
            analysis: event.fix_result.analysis.clone(),
            fix_applied: event.applied,
            fix_code: event.fix_result.fix.as_ref().map(|f| f.code.clone()),
            explanation: event.fix_result.fix.as_ref().map(|f| f.explanation.clone()),
            processing_time_ms: event.fix_result.processing_time_ms,
            recommendations,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_evolution_config_default() {
        let config = EvolutionConfig::default();
        assert!(config.auto_apply_fixes);
        assert!(config.rollback_enabled);
    }

    #[test]
    fn test_evolution_stats_default() {
        let stats = EvolutionStats::default();
        assert_eq!(stats.total_errors, 0);
    }
}
