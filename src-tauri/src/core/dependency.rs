use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::fs;
use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleManifest {
    pub name: String,
    pub version: String,
    pub description: Option<String>,
    pub author: Option<String>,
    pub dependencies: Vec<ModuleDependency>,
    pub exports: Vec<String>,
    pub permissions: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ModuleDependency {
    pub name: String,
    pub version: Option<String>,
    pub required: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DependencyCheckResult {
    pub has_cycles: bool,
    pub cycles: Vec<String>,
    pub missing_dependencies: HashMap<String, Vec<String>>,
    pub all_satisfied: bool,
}

pub struct DependencyGraph {
    nodes: HashMap<String, ModuleManifest>,
    edges: HashMap<String, Vec<String>>,
}

impl DependencyGraph {
    pub fn new() -> Self {
        Self {
            nodes: HashMap::new(),
            edges: HashMap::new(),
        }
    }

    pub fn add_module(&mut self, manifest: ModuleManifest) {
        let name = manifest.name.clone();
        let deps: Vec<String> = manifest.dependencies.iter()
            .map(|d| d.name.clone())
            .collect();
        
        self.nodes.insert(name.clone(), manifest);
        self.edges.insert(name, deps);
    }

    pub fn remove_module(&mut self, name: &str) {
        self.nodes.remove(name);
        self.edges.remove(name);
    }

    pub fn get_dependencies(&self, module: &str) -> Option<&Vec<String>> {
        self.edges.get(module)
    }

    pub fn get_dependents(&self, module: &str) -> Vec<String> {
        self.edges.iter()
            .filter(|(_, deps)| deps.contains(&module.to_string()))
            .map(|(name, _)| name.clone())
            .collect()
    }

    pub fn check_circular_dependencies(&self) -> Vec<String> {
        let mut cycles = Vec::new();
        let mut visited = HashSet::new();
        
        for module in self.nodes.keys() {
            if !visited.contains(module) {
                let mut path = Vec::new();
                if let Err(cycle) = self.detect_cycle(module, &mut visited, &mut path) {
                    cycles.push(cycle);
                }
            }
        }
        
        cycles
    }

    fn detect_cycle(
        &self,
        module: &str,
        visited: &mut HashSet<String>,
        path: &mut Vec<String>,
    ) -> Result<(), String> {
        if path.contains(&module.to_string()) {
            return Err(module.to_string());
        }

        if visited.contains(module) {
            return Ok(());
        }

        path.push(module.to_string());

        if let Some(deps) = self.edges.get(module) {
            for dep in deps {
                self.detect_cycle(dep, visited, path)?;
            }
        }

        path.pop();
        visited.insert(module.to_string());
        Ok(())
    }

    pub fn get_missing_dependencies(&self) -> HashMap<String, Vec<String>> {
        let mut missing = HashMap::new();
        
        for (module, deps) in &self.edges {
            let missing_deps: Vec<String> = deps.iter()
                .filter(|dep| !self.nodes.contains_key(*dep))
                .cloned()
                .collect();
            
            if !missing_deps.is_empty() {
                missing.insert(module.clone(), missing_deps);
            }
        }
        
        missing
    }

    pub fn get_load_order(&self, module: &str) -> Result<Vec<String>> {
        let mut order = Vec::new();
        let mut visited = HashSet::new();
        
        self.collect_dependencies(module, &mut visited, &mut order)?;
        
        Ok(order)
    }

    fn collect_dependencies(
        &self,
        module: &str,
        visited: &mut HashSet<String>,
        order: &mut Vec<String>,
    ) -> Result<()> {
        if visited.contains(module) {
            return Ok(());
        }

        visited.insert(module.to_string());

        if let Some(deps) = self.edges.get(module) {
            for dep in deps {
                if self.nodes.contains_key(dep) {
                    self.collect_dependencies(dep, visited, order)?;
                }
            }
        }

        order.push(module.to_string());
        Ok(())
    }
}

impl Default for DependencyGraph {
    fn default() -> Self {
        Self::new()
    }
}

pub struct DependencyManager {
    graph: DependencyGraph,
    manifests_path: PathBuf,
}

impl DependencyManager {
    pub fn new(manifests_path: PathBuf) -> Self {
        Self {
            graph: DependencyGraph::new(),
            manifests_path,
        }
    }

    pub fn initialize(&mut self) -> Result<()> {
        std::fs::create_dir_all(&self.manifests_path)
            .context("Failed to create manifests directory")?;
        
        self.load_manifests()?;
        Ok(())
    }

    fn load_manifests(&mut self) -> Result<()> {
        if !self.manifests_path.exists() {
            return Ok(());
        }

        for entry in std::fs::read_dir(&self.manifests_path)? {
            let entry = entry?;
            let path = entry.path();
            
            if path.extension().map(|e| e == "json").unwrap_or(false) {
                let content = fs::read_to_string(&path)
                    .context("Failed to read manifest file")?;
                let manifest: ModuleManifest = serde_json::from_str(&content)
                    .context("Failed to parse manifest file")?;
                self.graph.add_module(manifest);
            }
        }

        Ok(())
    }

    pub fn register_module(&mut self, manifest: ModuleManifest) -> Result<()> {
        let manifest_path = self.manifests_path.join(format!("{}.json", manifest.name));
        let content = serde_json::to_string_pretty(&manifest)
            .context("Failed to serialize manifest")?;
        fs::write(&manifest_path, content)
            .context("Failed to write manifest file")?;
        
        self.graph.add_module(manifest);
        Ok(())
    }

    pub fn unregister_module(&mut self, name: &str) -> Result<()> {
        let manifest_path = self.manifests_path.join(format!("{}.json", name));
        if manifest_path.exists() {
            fs::remove_file(&manifest_path)
                .context("Failed to remove manifest file")?;
        }
        
        self.graph.remove_module(name);
        Ok(())
    }

    pub fn get_graph(&self) -> &DependencyGraph {
        &self.graph
    }

    pub fn resolve_dependencies(&self, module: &str) -> Result<Vec<String>> {
        self.graph.get_load_order(module)
    }

    pub fn check_dependencies(&self) -> DependencyCheckResult {
        let cycles = self.graph.check_circular_dependencies();
        let missing = self.graph.get_missing_dependencies();
        
        let all_satisfied = cycles.is_empty() && missing.is_empty();
        
        DependencyCheckResult {
            has_cycles: !cycles.is_empty(),
            cycles,
            missing_dependencies: missing,
            all_satisfied,
        }
    }

    pub fn get_dependents(&self, module: &str) -> Vec<String> {
        self.graph.get_dependents(module)
    }

    pub fn can_unload(&self, module: &str) -> bool {
        self.graph.get_dependents(module).is_empty()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_dependency_graph() {
        let mut graph = DependencyGraph::new();
        
        let manifest_a = ModuleManifest {
            name: "module_a".to_string(),
            version: "1.0.0".to_string(),
            description: None,
            author: None,
            dependencies: vec![ModuleDependency {
                name: "module_b".to_string(),
                version: None,
                required: true,
            }],
            exports: vec!["func_a".to_string()],
            permissions: vec![],
        };
        
        let manifest_b = ModuleManifest {
            name: "module_b".to_string(),
            version: "1.0.0".to_string(),
            description: None,
            author: None,
            dependencies: vec![],
            exports: vec!["func_b".to_string()],
            permissions: vec![],
        };
        
        graph.add_module(manifest_a);
        graph.add_module(manifest_b);
        
        let deps = graph.get_dependencies("module_a").unwrap();
        assert_eq!(deps.len(), 1);
        assert_eq!(deps[0], "module_b");
    }

    #[test]
    fn test_load_order() {
        let mut graph = DependencyGraph::new();
        
        graph.add_module(ModuleManifest {
            name: "a".to_string(),
            version: "1.0.0".to_string(),
            description: None,
            author: None,
            dependencies: vec![ModuleDependency {
                name: "b".to_string(),
                version: None,
                required: true,
            }],
            exports: vec![],
            permissions: vec![],
        });
        
        graph.add_module(ModuleManifest {
            name: "b".to_string(),
            version: "1.0.0".to_string(),
            description: None,
            author: None,
            dependencies: vec![ModuleDependency {
                name: "c".to_string(),
                version: None,
                required: true,
            }],
            exports: vec![],
            permissions: vec![],
        });
        
        graph.add_module(ModuleManifest {
            name: "c".to_string(),
            version: "1.0.0".to_string(),
            description: None,
            author: None,
            dependencies: vec![],
            exports: vec![],
            permissions: vec![],
        });
        
        let order = graph.get_load_order("a").unwrap();
        assert_eq!(order, vec!["c", "b", "a"]);
    }

    #[test]
    fn test_missing_dependencies() {
        let mut graph = DependencyGraph::new();
        
        graph.add_module(ModuleManifest {
            name: "a".to_string(),
            version: "1.0.0".to_string(),
            description: None,
            author: None,
            dependencies: vec![ModuleDependency {
                name: "missing".to_string(),
                version: None,
                required: true,
            }],
            exports: vec![],
            permissions: vec![],
        });
        
        let missing = graph.get_missing_dependencies();
        assert!(missing.contains_key("a"));
        assert!(missing["a"].contains(&"missing".to_string()));
    }

    #[test]
    fn test_dependency_manager() {
        let dir = tempdir().unwrap();
        let mut manager = DependencyManager::new(dir.path().join("manifests"));
        manager.initialize().unwrap();
        
        let manifest = ModuleManifest {
            name: "test".to_string(),
            version: "1.0.0".to_string(),
            description: Some("Test module".to_string()),
            author: Some("Test Author".to_string()),
            dependencies: vec![],
            exports: vec!["test_func".to_string()],
            permissions: vec!["FsRead".to_string()],
        };
        
        manager.register_module(manifest).unwrap();
        
        let check = manager.check_dependencies();
        assert!(check.all_satisfied);
    }
}
