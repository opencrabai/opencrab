use std::collections::HashMap;
use std::path::{Path, PathBuf};
use serde::{Deserialize, Serialize};
use anyhow::{Context, Result};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleVersion {
    pub version: String,
    pub hash: String,
    pub created_at: u64,
    pub description: Option<String>,
    pub wasm_path: PathBuf,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleVersionInfo {
    pub name: String,
    pub current_version: String,
    pub versions: Vec<ModuleVersion>,
    pub created_at: u64,
    pub updated_at: u64,
}

pub struct ModuleVersionManager {
    versions_dir: PathBuf,
    version_registry: HashMap<String, ModuleVersionInfo>,
}

impl ModuleVersionManager {
    pub fn new(versions_dir: PathBuf) -> Self {
        Self {
            versions_dir,
            version_registry: HashMap::new(),
        }
    }

    pub fn initialize(&mut self) -> Result<()> {
        std::fs::create_dir_all(&self.versions_dir)
            .context("Failed to create versions directory")?;
        
        self.load_registry()?;
        Ok(())
    }

    fn registry_path(&self) -> PathBuf {
        self.versions_dir.join("registry.json")
    }

    fn load_registry(&mut self) -> Result<()> {
        let registry_path = self.registry_path();
        if registry_path.exists() {
            let content = std::fs::read_to_string(&registry_path)
                .context("Failed to read version registry")?;
            self.version_registry = serde_json::from_str(&content)
                .context("Failed to parse version registry")?;
        }
        Ok(())
    }

    fn save_registry(&self) -> Result<()> {
        let content = serde_json::to_string_pretty(&self.version_registry)
            .context("Failed to serialize version registry")?;
        std::fs::write(self.registry_path(), content)
            .context("Failed to write version registry")?;
        Ok(())
    }

    fn calculate_hash(data: &[u8]) -> String {
        use sha2::{Sha256, Digest};
        let mut hasher = Sha256::new();
        hasher.update(data);
        format!("{:x}", hasher.finalize())
    }

    pub fn register_module(&mut self, name: &str, wasm_path: &Path, description: Option<String>) -> Result<String> {
        let wasm_bytes = std::fs::read(wasm_path)
            .context("Failed to read WASM file")?;
        
        let hash = Self::calculate_hash(&wasm_bytes);
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        let version = format!("{}.{}.{}", 
            self.version_registry.get(name).map(|v| v.versions.len() as u64).unwrap_or(0),
            timestamp % 1000,
            &hash[..8]
        );

        let version_dir = self.versions_dir.join(name).join(&version);
        std::fs::create_dir_all(&version_dir)
            .context("Failed to create version directory")?;

        let stored_path = version_dir.join("module.wasm");
        std::fs::copy(wasm_path, &stored_path)
            .context("Failed to copy WASM file to version storage")?;

        let module_version = ModuleVersion {
            version: version.clone(),
            hash: hash.clone(),
            created_at: timestamp,
            description,
            wasm_path: stored_path,
        };

        if let Some(info) = self.version_registry.get_mut(name) {
            info.versions.push(module_version);
            info.current_version = version.clone();
            info.updated_at = timestamp;
        } else {
            let info = ModuleVersionInfo {
                name: name.to_string(),
                current_version: version.clone(),
                versions: vec![module_version],
                created_at: timestamp,
                updated_at: timestamp,
            };
            self.version_registry.insert(name.to_string(), info);
        }

        self.save_registry()?;
        Ok(version)
    }

    pub fn get_version(&self, name: &str, version: &str) -> Option<&ModuleVersion> {
        self.version_registry.get(name)?.versions.iter()
            .find(|v| v.version == version)
    }

    pub fn get_current_version(&self, name: &str) -> Option<&ModuleVersion> {
        let info = self.version_registry.get(name)?;
        info.versions.iter()
            .find(|v| v.version == info.current_version)
    }

    pub fn list_versions(&self, name: &str) -> Option<&Vec<ModuleVersion>> {
        Some(&self.version_registry.get(name)?.versions)
    }

    pub fn rollback(&mut self, name: &str, target_version: &str) -> Result<PathBuf> {
        let info = self.version_registry.get(name)
            .context("Module not found in registry")?;
        
        let version = info.versions.iter()
            .find(|v| v.version == target_version)
            .context("Target version not found")?;

        let wasm_path = version.wasm_path.clone();
        
        if let Some(info) = self.version_registry.get_mut(name) {
            info.current_version = target_version.to_string();
            info.updated_at = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_secs();
        }

        self.save_registry()?;
        Ok(wasm_path)
    }

    pub fn delete_version(&mut self, name: &str, version: &str) -> Result<()> {
        let info = self.version_registry.get(name)
            .context("Module not found in registry")?;
        
        if info.current_version == version {
            anyhow::bail!("Cannot delete current version");
        }

        if info.versions.len() <= 1 {
            anyhow::bail!("Cannot delete the only version");
        }

        let version_to_delete = info.versions.iter()
            .find(|v| v.version == version)
            .context("Version not found")?;

        if version_to_delete.wasm_path.exists() {
            std::fs::remove_file(&version_to_delete.wasm_path)
                .context("Failed to delete WASM file")?;
        }

        if let Some(info) = self.version_registry.get_mut(name) {
            info.versions.retain(|v| v.version != version);
        }

        self.save_registry()?;
        Ok(())
    }

    pub fn get_module_info(&self, name: &str) -> Option<&ModuleVersionInfo> {
        self.version_registry.get(name)
    }

    pub fn list_modules(&self) -> Vec<&ModuleVersionInfo> {
        self.version_registry.values().collect()
    }

    pub fn compare_versions(&self, name: &str, v1: &str, v2: &str) -> Result<VersionDiff> {
        let version1 = self.get_version(name, v1)
            .context("Version 1 not found")?;
        let version2 = self.get_version(name, v2)
            .context("Version 2 not found")?;

        Ok(VersionDiff {
            version1: v1.to_string(),
            version2: v2.to_string(),
            hash_changed: version1.hash != version2.hash,
            time_diff_seconds: (version1.created_at as i64 - version2.created_at as i64).abs(),
        })
    }
}

#[derive(Debug, Serialize)]
pub struct VersionDiff {
    pub version1: String,
    pub version2: String,
    pub hash_changed: bool,
    pub time_diff_seconds: i64,
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_version_manager() {
        let dir = tempdir().unwrap();
        let mut manager = ModuleVersionManager::new(dir.path().to_path_buf());
        manager.initialize().unwrap();

        let wasm_content = b"\x00asm\x01\x00\x00\x00";
        let wasm_path = dir.path().join("test.wasm");
        std::fs::write(&wasm_path, wasm_content).unwrap();

        let version = manager.register_module("test", &wasm_path, Some("Initial version".to_string())).unwrap();
        assert!(version.starts_with("0."));

        let versions = manager.list_versions("test").unwrap();
        assert_eq!(versions.len(), 1);

        let current = manager.get_current_version("test").unwrap();
        assert_eq!(current.version, version);
    }

    #[test]
    fn test_rollback() {
        let dir = tempdir().unwrap();
        let mut manager = ModuleVersionManager::new(dir.path().to_path_buf());
        manager.initialize().unwrap();

        let wasm_content1 = b"\x00asm\x01\x00\x00\x00";
        let wasm_path1 = dir.path().join("test1.wasm");
        std::fs::write(&wasm_path1, wasm_content1).unwrap();

        let version1 = manager.register_module("test", &wasm_path1, None).unwrap();

        let wasm_content2 = b"\x00asm\x02\x00\x00\x00";
        let wasm_path2 = dir.path().join("test2.wasm");
        std::fs::write(&wasm_path2, wasm_content2).unwrap();

        let version2 = manager.register_module("test", &wasm_path2, None).unwrap();

        assert_ne!(version1, version2);

        let rollback_path = manager.rollback("test", &version1).unwrap();
        assert!(rollback_path.exists());

        let current = manager.get_current_version("test").unwrap();
        assert_eq!(current.version, version1);
    }
}
