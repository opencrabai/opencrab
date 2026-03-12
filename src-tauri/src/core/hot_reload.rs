use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};
use anyhow::{Context, Result};

#[derive(Debug, Clone)]
pub struct HotReloadConfig {
    pub debounce_ms: u64,
    pub watch_patterns: Vec<String>,
    pub ignore_patterns: Vec<String>,
    pub auto_reload: bool,
}

impl Default for HotReloadConfig {
    fn default() -> Self {
        Self {
            debounce_ms: 500,
            watch_patterns: vec!["*.wasm".to_string(), "*.wat".to_string()],
            ignore_patterns: vec![".*".to_string(), "_*".to_string()],
            auto_reload: true,
        }
    }
}

#[derive(Debug, Clone)]
pub struct ReloadEvent {
    pub module_name: String,
    pub path: PathBuf,
    pub timestamp: Instant,
    pub trigger: ReloadTrigger,
}

#[derive(Debug, Clone)]
pub enum ReloadTrigger {
    FileChanged,
    Manual,
    ErrorRecovery,
    VersionRollback,
}

#[derive(Debug, Clone)]
pub struct ReloadResult {
    pub success: bool,
    pub module_name: String,
    pub duration: Duration,
    pub error: Option<String>,
    pub backup_path: Option<PathBuf>,
}

pub struct HotReloadManager {
    config: HotReloadConfig,
    watched_paths: HashMap<PathBuf, String>,
    last_reload: HashMap<String, Instant>,
    backup_dir: PathBuf,
    reload_history: Vec<ReloadEvent>,
}

impl HotReloadManager {
    pub fn new(backup_dir: PathBuf) -> Self {
        Self {
            config: HotReloadConfig::default(),
            watched_paths: HashMap::new(),
            last_reload: HashMap::new(),
            backup_dir,
            reload_history: Vec::new(),
        }
    }

    pub fn with_config(mut self, config: HotReloadConfig) -> Self {
        self.config = config;
        self
    }

    pub fn initialize(&mut self) -> Result<()> {
        std::fs::create_dir_all(&self.backup_dir)
            .context("Failed to create backup directory")?;
        
        log::info!("[HotReload] Initialized with backup dir: {:?}", self.backup_dir);
        Ok(())
    }

    pub fn watch_module(&mut self, name: &str, path: &Path) -> Result<()> {
        let _parent = path.parent()
            .context("Invalid module path - no parent directory")?;
        
        self.watched_paths.insert(path.to_path_buf(), name.to_string());
        
        log::info!("[HotReload] Watching module '{}' at {:?}", name, path);
        Ok(())
    }

    pub fn unwatch_module(&mut self, name: &str) {
        self.watched_paths.retain(|_, n| n != name);
        log::info!("[HotReload] Stopped watching module '{}'", name);
    }

    pub fn should_reload(&self, name: &str) -> bool {
        if let Some(last) = self.last_reload.get(name) {
            let elapsed = last.elapsed();
            elapsed > Duration::from_millis(self.config.debounce_ms)
        } else {
            true
        }
    }

    pub fn create_backup(&self, name: &str, wasm_bytes: &[u8]) -> Result<PathBuf> {
        let timestamp = chrono::Utc::now().format("%Y%m%d_%H%M%S");
        let backup_path = self.backup_dir
            .join(name)
            .join(format!("backup_{}.wasm", timestamp));
        
        std::fs::create_dir_all(backup_path.parent().unwrap())?;
        std::fs::write(&backup_path, wasm_bytes)?;
        
        log::info!("[HotReload] Created backup at {:?}", backup_path);
        Ok(backup_path)
    }

    pub fn restore_backup(&self, name: &str) -> Result<Option<Vec<u8>>> {
        let module_backup_dir = self.backup_dir.join(name);
        
        if !module_backup_dir.exists() {
            return Ok(None);
        }

        let mut backups: Vec<_> = std::fs::read_dir(&module_backup_dir)?
            .filter_map(|e| e.ok())
            .filter(|e| e.path().extension().map(|ext| ext == "wasm").unwrap_or(false))
            .collect();
        
        backups.sort_by_key(|e| e.metadata().ok().and_then(|m| m.modified().ok()).unwrap_or(std::time::SystemTime::UNIX_EPOCH));
        
        if let Some(latest) = backups.last() {
            let bytes = std::fs::read(latest.path())?;
            log::info!("[HotReload] Restored backup from {:?}", latest.path());
            return Ok(Some(bytes));
        }
        
        Ok(None)
    }

    pub fn record_reload(&mut self, event: ReloadEvent) {
        self.last_reload.insert(event.module_name.clone(), event.timestamp);
        self.reload_history.push(event);
        
        if self.reload_history.len() > 100 {
            self.reload_history.remove(0);
        }
    }

    pub fn get_reload_history(&self, _name: Option<&str>) -> &[ReloadEvent] {
        &self.reload_history
    }

    pub fn get_last_reload(&self, name: &str) -> Option<Instant> {
        self.last_reload.get(name).copied()
    }

    pub fn list_watched_modules(&self) -> Vec<(&PathBuf, &String)> {
        self.watched_paths.iter().map(|(p, n)| (p, n)).collect()
    }

    pub fn cleanup_old_backups(&self, max_age_days: u64) -> Result<usize> {
        let mut removed = 0;
        let cutoff = std::time::SystemTime::now() - Duration::from_secs(max_age_days * 86400);
        
        for entry in std::fs::read_dir(&self.backup_dir)? {
            let entry = entry?;
            let path = entry.path();
            
            if path.is_dir() {
                for backup in std::fs::read_dir(&path)? {
                    let backup = backup?;
                    if let Ok(metadata) = backup.metadata() {
                        if let Ok(modified) = metadata.modified() {
                            if modified < cutoff {
                                std::fs::remove_file(backup.path())?;
                                removed += 1;
                            }
                        }
                    }
                }
            }
        }
        
        log::info!("[HotReload] Cleaned up {} old backups", removed);
        Ok(removed)
    }
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct HotReloadStats {
    pub total_reloads: u64,
    pub successful_reloads: u64,
    pub failed_reloads: u64,
    pub average_reload_time_ms: f64,
    pub watched_modules: usize,
    pub backup_size_bytes: u64,
}

impl HotReloadManager {
    pub fn get_stats(&self) -> HotReloadStats {
        let total_reloads = self.reload_history.len() as u64;
        let successful_reloads = self.reload_history.iter()
            .filter(|e| matches!(e.trigger, ReloadTrigger::FileChanged | ReloadTrigger::Manual))
            .count() as u64;
        
        let backup_size = self.calculate_backup_size().unwrap_or(0);
        
        HotReloadStats {
            total_reloads,
            successful_reloads,
            failed_reloads: total_reloads.saturating_sub(successful_reloads),
            average_reload_time_ms: 0.0,
            watched_modules: self.watched_paths.len(),
            backup_size_bytes: backup_size,
        }
    }

    fn calculate_backup_size(&self) -> Result<u64> {
        let mut total_size = 0u64;
        
        for entry in std::fs::read_dir(&self.backup_dir)? {
            let entry = entry?;
            let path = entry.path();
            
            if path.is_dir() {
                for backup in std::fs::read_dir(&path)? {
                    let backup = backup?;
                    if let Ok(metadata) = backup.metadata() {
                        total_size += metadata.len();
                    }
                }
            }
        }
        
        Ok(total_size)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_hot_reload_manager_creation() {
        let dir = tempdir().unwrap();
        let mut manager = HotReloadManager::new(dir.path().to_path_buf());
        manager.initialize().unwrap();
        
        assert!(manager.backup_dir.exists());
    }

    #[test]
    fn test_watch_module() {
        let dir = tempdir().unwrap();
        let mut manager = HotReloadManager::new(dir.path().to_path_buf());
        manager.initialize().unwrap();
        
        let module_path = dir.path().join("test.wasm");
        manager.watch_module("test", &module_path).unwrap();
        
        assert_eq!(manager.watched_paths.len(), 1);
    }

    #[test]
    fn test_create_and_restore_backup() {
        let dir = tempdir().unwrap();
        let mut manager = HotReloadManager::new(dir.path().to_path_buf());
        manager.initialize().unwrap();
        
        let wasm_bytes = b"\x00asm\x01\x00\x00\x00";
        let backup_path = manager.create_backup("test", wasm_bytes).unwrap();
        
        assert!(backup_path.exists());
        
        let restored = manager.restore_backup("test").unwrap();
        assert!(restored.is_some());
        assert_eq!(restored.unwrap(), wasm_bytes);
    }

    #[test]
    fn test_debounce() {
        let dir = tempdir().unwrap();
        let manager = HotReloadManager::new(dir.path().to_path_buf());
        
        assert!(manager.should_reload("test"));
    }
}
