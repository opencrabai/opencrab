use std::path::PathBuf;
use std::fs;
use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub version: String,
    pub general: GeneralConfig,
    pub modules: ModulesConfig,
    pub security: SecurityConfig,
    pub logging: LoggingConfig,
    pub performance: PerformanceConfig,
    pub sidecar: SidecarConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeneralConfig {
    pub language: String,
    pub theme: String,
    pub auto_update: bool,
    pub check_updates_on_startup: bool,
    pub telemetry_enabled: bool,
}

impl Default for GeneralConfig {
    fn default() -> Self {
        Self {
            language: "en".to_string(),
            theme: "light".to_string(),
            auto_update: true,
            check_updates_on_startup: true,
            telemetry_enabled: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModulesConfig {
    pub auto_reload: bool,
    pub max_loaded_modules: usize,
    pub module_search_paths: Vec<String>,
    pub default_permissions: Vec<String>,
    pub hot_reload_enabled: bool,
    pub hot_reload_debounce_ms: u64,
}

impl Default for ModulesConfig {
    fn default() -> Self {
        Self {
            auto_reload: true,
            max_loaded_modules: 100,
            module_search_paths: vec!["./data/modules".to_string()],
            default_permissions: vec!["FsRead".to_string()],
            hot_reload_enabled: true,
            hot_reload_debounce_ms: 500,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityConfig {
    pub strict_mode: bool,
    pub confirm_high_risk: bool,
    pub confirm_critical_risk: bool,
    pub audit_enabled: bool,
    pub audit_log_path: String,
    pub max_audit_entries: usize,
}

impl Default for SecurityConfig {
    fn default() -> Self {
        Self {
            strict_mode: false,
            confirm_high_risk: true,
            confirm_critical_risk: true,
            audit_enabled: true,
            audit_log_path: "./data/logs/audit.log".to_string(),
            max_audit_entries: 10000,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LoggingConfig {
    pub level: String,
    pub file_enabled: bool,
    pub console_enabled: bool,
    pub log_dir: String,
    pub max_file_size_mb: u64,
    pub max_files: usize,
    pub format: String,
}

impl Default for LoggingConfig {
    fn default() -> Self {
        Self {
            level: "info".to_string(),
            file_enabled: true,
            console_enabled: true,
            log_dir: "./data/logs".to_string(),
            max_file_size_mb: 10,
            max_files: 5,
            format: "json".to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerformanceConfig {
    pub monitoring_enabled: bool,
    pub snapshot_interval_seconds: u64,
    pub max_snapshots: usize,
    pub metrics_retention_days: u64,
}

impl Default for PerformanceConfig {
    fn default() -> Self {
        Self {
            monitoring_enabled: true,
            snapshot_interval_seconds: 60,
            max_snapshots: 1000,
            metrics_retention_days: 30,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SidecarConfig {
    pub enabled: bool,
    pub auto_spawn: bool,
    pub sidecar_path: String,
    pub restart_on_failure: bool,
    pub max_restart_attempts: u32,
    pub restart_delay_ms: u64,
}

impl Default for SidecarConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            auto_spawn: true,
            sidecar_path: "./src-node/index.ts".to_string(),
            restart_on_failure: true,
            max_restart_attempts: 3,
            restart_delay_ms: 1000,
        }
    }
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            version: "1.0.0".to_string(),
            general: GeneralConfig::default(),
            modules: ModulesConfig::default(),
            security: SecurityConfig::default(),
            logging: LoggingConfig::default(),
            performance: PerformanceConfig::default(),
            sidecar: SidecarConfig::default(),
        }
    }
}

pub struct ConfigManager {
    config_path: PathBuf,
    config: AppConfig,
}

impl ConfigManager {
    pub fn new(config_path: PathBuf) -> Self {
        Self {
            config_path,
            config: AppConfig::default(),
        }
    }

    pub fn initialize(&mut self) -> Result<()> {
        if self.config_path.exists() {
            self.load()?;
        } else {
            self.save()?;
        }
        Ok(())
    }

    pub fn load(&mut self) -> Result<()> {
        let content = fs::read_to_string(&self.config_path)
            .context("Failed to read config file")?;
        
        self.config = toml::from_str(&content)
            .context("Failed to parse config file")?;
        
        log::info!("[Config] Loaded configuration from {:?}", self.config_path);
        Ok(())
    }

    pub fn save(&self) -> Result<()> {
        let content = toml::to_string_pretty(&self.config)
            .context("Failed to serialize config")?;
        
        if let Some(parent) = self.config_path.parent() {
            fs::create_dir_all(parent)
                .context("Failed to create config directory")?;
        }
        
        fs::write(&self.config_path, content)
            .context("Failed to write config file")?;
        
        log::info!("[Config] Saved configuration to {:?}", self.config_path);
        Ok(())
    }

    pub fn get(&self) -> &AppConfig {
        &self.config
    }

    pub fn get_mut(&mut self) -> &mut AppConfig {
        &mut self.config
    }

    pub fn update_general(&mut self, general: GeneralConfig) -> Result<()> {
        self.config.general = general;
        self.save()
    }

    pub fn update_modules(&mut self, modules: ModulesConfig) -> Result<()> {
        self.config.modules = modules;
        self.save()
    }

    pub fn update_security(&mut self, security: SecurityConfig) -> Result<()> {
        self.config.security = security;
        self.save()
    }

    pub fn update_logging(&mut self, logging: LoggingConfig) -> Result<()> {
        self.config.logging = logging;
        self.save()
    }

    pub fn reset(&mut self) -> Result<()> {
        self.config = AppConfig::default();
        self.save()?;
        log::info!("[Config] Reset to default configuration");
        Ok(())
    }

    pub fn export(&self) -> Result<String> {
        toml::to_string_pretty(&self.config)
            .context("Failed to export config")
    }

    pub fn import(&mut self, content: &str) -> Result<()> {
        self.config = toml::from_str(content)
            .context("Failed to parse imported config")?;
        self.save()?;
        log::info!("[Config] Imported configuration");
        Ok(())
    }

    pub fn validate(&self) -> Result<Vec<String>> {
        let mut warnings = Vec::new();

        if self.config.modules.max_loaded_modules > 1000 {
            warnings.push("max_loaded_modules is very high, may cause memory issues".to_string());
        }

        if self.config.logging.max_file_size_mb > 100 {
            warnings.push("max_file_size_mb is very high, may consume significant disk space".to_string());
        }

        if self.config.security.strict_mode && self.config.modules.default_permissions.is_empty() {
            warnings.push("strict_mode is enabled but no default permissions are set".to_string());
        }

        Ok(warnings)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_config_manager() {
        let dir = tempdir().unwrap();
        let config_path = dir.path().join("config.toml");
        let mut manager = ConfigManager::new(config_path);
        
        manager.initialize().unwrap();
        
        assert!(manager.config_path.exists());
        assert_eq!(manager.get().general.language, "en");
    }

    #[test]
    fn test_config_update() {
        let dir = tempdir().unwrap();
        let config_path = dir.path().join("config.toml");
        let mut manager = ConfigManager::new(config_path);
        manager.initialize().unwrap();
        
        let mut general = GeneralConfig::default();
        general.language = "zh".to_string();
        manager.update_general(general).unwrap();
        
        assert_eq!(manager.get().general.language, "zh");
    }

    #[test]
    fn test_config_reset() {
        let dir = tempdir().unwrap();
        let config_path = dir.path().join("config.toml");
        let mut manager = ConfigManager::new(config_path);
        manager.initialize().unwrap();
        
        let mut general = GeneralConfig::default();
        general.language = "zh".to_string();
        manager.update_general(general).unwrap();
        
        manager.reset().unwrap();
        assert_eq!(manager.get().general.language, "en");
    }

    #[test]
    fn test_config_validation() {
        let mut config = AppConfig::default();
        config.modules.max_loaded_modules = 2000;
        
        let manager = ConfigManager::new(PathBuf::from("/tmp/test.toml"));
        let warnings = manager.validate().unwrap();
        
        assert!(!warnings.is_empty());
    }
}
