use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;

use super::memory::{MemoryStore, MemoryType, MemoryEntry, MemoryQuery};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeEntry {
    pub id: String,
    pub title: String,
    pub content: String,
    pub category: KnowledgeCategory,
    pub tags: Vec<String>,
    pub source: Option<String>,
    pub confidence: f32,
    pub usage_count: u32,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum KnowledgeCategory {
    ErrorPattern,
    FixPattern,
    BestPractice,
    ApiReference,
    CodeTemplate,
    Architecture,
    Security,
    Performance,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeQuery {
    pub query: String,
    pub categories: Option<Vec<KnowledgeCategory>>,
    pub tags: Option<Vec<String>>,
    pub min_confidence: f32,
    pub limit: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeSuggestion {
    pub entry: KnowledgeEntry,
    pub relevance: f32,
    pub reason: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeStats {
    pub total_entries: usize,
    pub by_category: HashMap<String, usize>,
    pub by_tag: HashMap<String, usize>,
    pub avg_confidence: f32,
    pub total_usage: u32,
}

pub struct KnowledgeBase {
    memory_store: MemoryStore,
    entries: HashMap<String, KnowledgeEntry>,
    category_index: HashMap<KnowledgeCategory, Vec<String>>,
    tag_index: HashMap<String, Vec<String>>,
    storage_path: PathBuf,
}

impl KnowledgeBase {
    pub fn new(storage_path: PathBuf) -> Self {
        Self {
            memory_store: MemoryStore::new(storage_path.join("memory")),
            entries: HashMap::new(),
            category_index: HashMap::new(),
            tag_index: HashMap::new(),
            storage_path,
        }
    }

    pub fn initialize(&mut self) -> Result<()> {
        std::fs::create_dir_all(&self.storage_path)
            .context("Failed to create knowledge base directory")?;
        
        self.memory_store.initialize()?;
        self.load_entries()?;
        
        self.seed_default_knowledge()?;
        
        log::info!("[KnowledgeBase] Initialized with {} entries", self.entries.len());
        Ok(())
    }

    fn entries_file(&self) -> PathBuf {
        self.storage_path.join("knowledge.json")
    }

    fn load_entries(&mut self) -> Result<()> {
        let file = self.entries_file();
        if !file.exists() {
            return Ok(());
        }

        let content = std::fs::read_to_string(&file)
            .context("Failed to read knowledge entries")?;
        
        let entries: Vec<KnowledgeEntry> = serde_json::from_str(&content)
            .context("Failed to parse knowledge entries")?;
        
        for entry in entries {
            self.index_entry(&entry);
            self.entries.insert(entry.id.clone(), entry);
        }
        
        Ok(())
    }

    fn save_entries(&self) -> Result<()> {
        let entries: Vec<&KnowledgeEntry> = self.entries.values().collect();
        let content = serde_json::to_string_pretty(&entries)
            .context("Failed to serialize knowledge entries")?;
        
        std::fs::write(self.entries_file(), content)
            .context("Failed to write knowledge entries")?;
        
        Ok(())
    }

    fn index_entry(&mut self, entry: &KnowledgeEntry) {
        self.category_index
            .entry(entry.category.clone())
            .or_default()
            .push(entry.id.clone());
        
        for tag in &entry.tags {
            self.tag_index
                .entry(tag.clone())
                .or_default()
                .push(entry.id.clone());
        }
    }

    fn seed_default_knowledge(&mut self) -> Result<()> {
        if !self.entries.is_empty() {
            return Ok(());
        }

        let default_entries = vec![
            KnowledgeEntry {
                id: "error-div-zero".to_string(),
                title: "Division by Zero Error Pattern".to_string(),
                content: "Division by zero errors occur when a divisor is zero. Always check for zero before division operations. Use guard clauses or return safe default values.".to_string(),
                category: KnowledgeCategory::ErrorPattern,
                tags: vec!["arithmetic".to_string(), "runtime".to_string()],
                source: Some("system".to_string()),
                confidence: 0.95,
                usage_count: 0,
                created_at: 0,
                updated_at: 0,
            },
            KnowledgeEntry {
                id: "fix-null-check".to_string(),
                title: "Null Pointer Check Pattern".to_string(),
                content: "Before dereferencing pointers, always verify they are not null. Implement early return pattern: if (ptr == null) return default_value;".to_string(),
                category: KnowledgeCategory::FixPattern,
                tags: vec!["pointer".to_string(), "safety".to_string()],
                source: Some("system".to_string()),
                confidence: 0.90,
                usage_count: 0,
                created_at: 0,
                updated_at: 0,
            },
            KnowledgeEntry {
                id: "best-memory-mgmt".to_string(),
                title: "Memory Management Best Practices".to_string(),
                content: "Always free allocated memory. Use RAII patterns where possible. Track memory allocations and deallocations. Avoid memory leaks by ensuring every malloc has a corresponding free.".to_string(),
                category: KnowledgeCategory::BestPractice,
                tags: vec!["memory".to_string(), "performance".to_string()],
                source: Some("system".to_string()),
                confidence: 0.92,
                usage_count: 0,
                created_at: 0,
                updated_at: 0,
            },
            KnowledgeEntry {
                id: "template-safe-div".to_string(),
                title: "Safe Division Template".to_string(),
                content: "(func $safe_div (param $a i32) (param $b i32) (result i32)\n  local.get $b\n  i32.eqz\n  if (result i32)\n    i32.const 0\n  else\n    local.get $a\n    local.get $b\n    i32.div_s\n  end\n)".to_string(),
                category: KnowledgeCategory::CodeTemplate,
                tags: vec!["arithmetic".to_string(), "safety".to_string()],
                source: Some("system".to_string()),
                confidence: 0.88,
                usage_count: 0,
                created_at: 0,
                updated_at: 0,
            },
            KnowledgeEntry {
                id: "perf-loop-opt".to_string(),
                title: "Loop Optimization Techniques".to_string(),
                content: "Minimize loop iterations by hoisting invariant computations outside loops. Use loop unrolling for small iteration counts. Prefer while loops over for loops when iteration count is unknown.".to_string(),
                category: KnowledgeCategory::Performance,
                tags: vec!["optimization".to_string(), "loops".to_string()],
                source: Some("system".to_string()),
                confidence: 0.85,
                usage_count: 0,
                created_at: 0,
                updated_at: 0,
            },
        ];

        for entry in default_entries {
            self.index_entry(&entry);
            self.entries.insert(entry.id.clone(), entry);
        }
        
        self.save_entries()?;
        Ok(())
    }

    pub fn add_entry(&mut self, entry: KnowledgeEntry) -> Result<String> {
        let id = if entry.id.is_empty() {
            uuid::Uuid::new_v4().to_string()
        } else {
            entry.id.clone()
        };
        
        let mut entry = entry;
        entry.id = id.clone();
        entry.created_at = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();
        entry.updated_at = entry.created_at;
        
        self.index_entry(&entry);
        self.entries.insert(id.clone(), entry.clone());
        self.save_entries()?;
        
        log::info!("[KnowledgeBase] Added entry: {}", id);
        Ok(id)
    }

    pub fn get_entry(&self, id: &str) -> Option<&KnowledgeEntry> {
        self.entries.get(id)
    }

    pub fn get_all_entries(&self) -> Vec<KnowledgeEntry> {
        self.entries.values().cloned().collect()
    }

    pub fn get_stats(&self) -> KnowledgeStats {
        let mut by_category: HashMap<String, usize> = HashMap::new();
        let mut by_tag: HashMap<String, usize> = HashMap::new();
        let mut total_confidence = 0.0f32;
        let mut total_usage = 0u32;
        
        for entry in self.entries.values() {
            *by_category.entry(format!("{:?}", entry.category)).or_default() += 1;
            for tag in &entry.tags {
                *by_tag.entry(tag.clone()).or_default() += 1;
            }
            total_confidence += entry.confidence;
            total_usage += entry.usage_count;
        }
        
        let avg_confidence = if !self.entries.is_empty() {
            total_confidence / self.entries.len() as f32
        } else {
            0.0
        };
        
        KnowledgeStats {
            total_entries: self.entries.len(),
            by_category,
            by_tag,
            avg_confidence,
            total_usage,
        }
    }

    pub fn update_entry(&mut self, id: &str, updates: KnowledgeEntryUpdate) -> Result<()> {
        let entry = self.entries.get_mut(id)
            .context("Entry not found")?;
        
        if let Some(title) = updates.title {
            entry.title = title;
        }
        if let Some(content) = updates.content {
            entry.content = content;
        }
        if let Some(category) = updates.category {
            entry.category = category;
        }
        if let Some(tags) = updates.tags {
            entry.tags = tags;
        }
        if let Some(confidence) = updates.confidence {
            entry.confidence = confidence;
        }
        
        entry.updated_at = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();
        
        self.save_entries()?;
        Ok(())
    }

    pub fn delete_entry(&mut self, id: &str) -> Result<()> {
        if let Some(entry) = self.entries.remove(id) {
            if let Some(ids) = self.category_index.get_mut(&entry.category) {
                ids.retain(|i| i != id);
            }
            for tag in &entry.tags {
                if let Some(ids) = self.tag_index.get_mut(tag) {
                    ids.retain(|i| i != id);
                }
            }
        }
        self.save_entries()?;
        Ok(())
    }

    pub fn search(&self, query: &KnowledgeQuery) -> Vec<KnowledgeSuggestion> {
        let query_lower = query.query.to_lowercase();
        
        let mut results: Vec<KnowledgeSuggestion> = self.entries
            .values()
            .filter(|entry| {
                if let Some(ref cats) = query.categories {
                    if !cats.contains(&entry.category) {
                        return false;
                    }
                }
                
                if let Some(ref tags) = query.tags {
                    if !tags.iter().any(|t| entry.tags.contains(t)) {
                        return false;
                    }
                }
                
                if entry.confidence < query.min_confidence {
                    return false;
                }
                
                true
            })
            .map(|entry| {
                let mut relevance = 0.0f32;
                
                if entry.title.to_lowercase().contains(&query_lower) {
                    relevance += 0.4;
                }
                if entry.content.to_lowercase().contains(&query_lower) {
                    relevance += 0.3;
                }
                for tag in &entry.tags {
                    if query_lower.contains(&tag.to_lowercase()) {
                        relevance += 0.1;
                    }
                }
                relevance += entry.confidence * 0.2;
                
                let reason = if relevance > 0.7 {
                    "Highly relevant match".to_string()
                } else if relevance > 0.4 {
                    "Moderately relevant".to_string()
                } else {
                    "Potentially related".to_string()
                };
                
                KnowledgeSuggestion {
                    entry: entry.clone(),
                    relevance,
                    reason,
                }
            })
            .filter(|s| s.relevance > 0.0)
            .collect();
        
        results.sort_by(|a, b| b.relevance.partial_cmp(&a.relevance).unwrap_or(std::cmp::Ordering::Equal));
        results.truncate(query.limit);
        results
    }

    pub fn get_by_category(&self, category: &KnowledgeCategory) -> Vec<&KnowledgeEntry> {
        self.category_index
            .get(category)
            .map(|ids| ids.iter().filter_map(|id| self.entries.get(id)).collect())
            .unwrap_or_default()
    }

    pub fn get_by_tag(&self, tag: &str) -> Vec<&KnowledgeEntry> {
        self.tag_index
            .get(tag)
            .map(|ids| ids.iter().filter_map(|id| self.entries.get(id)).collect())
            .unwrap_or_default()
    }

    pub fn increment_usage(&mut self, id: &str) -> Result<()> {
        if let Some(entry) = self.entries.get_mut(id) {
            entry.usage_count += 1;
            self.save_entries()?;
        }
        Ok(())
    }

    pub fn export(&self) -> Result<String> {
        serde_json::to_string_pretty(&self.entries)
            .context("Failed to export knowledge base")
    }

    pub fn import(&mut self, content: &str) -> Result<usize> {
        let entries: Vec<KnowledgeEntry> = serde_json::from_str(content)
            .context("Failed to parse import data")?;
        
        let count = entries.len();
        for entry in entries {
            self.index_entry(&entry);
            self.entries.insert(entry.id.clone(), entry);
        }
        
        self.save_entries()?;
        Ok(count)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KnowledgeEntryUpdate {
    pub title: Option<String>,
    pub content: Option<String>,
    pub category: Option<KnowledgeCategory>,
    pub tags: Option<Vec<String>>,
    pub confidence: Option<f32>,
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_knowledge_base() {
        let dir = tempdir().unwrap();
        let mut kb = KnowledgeBase::new(dir.path().to_path_buf());
        kb.initialize().unwrap();
        
        assert!(kb.entries.len() > 0);
    }

    #[test]
    fn test_search() {
        let dir = tempdir().unwrap();
        let mut kb = KnowledgeBase::new(dir.path().to_path_buf());
        kb.initialize().unwrap();
        
        let query = KnowledgeQuery {
            query: "division".to_string(),
            categories: None,
            tags: None,
            min_confidence: 0.0,
            limit: 10,
        };
        
        let results = kb.search(&query);
        assert!(!results.is_empty());
    }

    #[test]
    fn test_add_entry() {
        let dir = tempdir().unwrap();
        let mut kb = KnowledgeBase::new(dir.path().to_path_buf());
        kb.initialize().unwrap();
        
        let entry = KnowledgeEntry {
            id: "".to_string(),
            title: "Test Entry".to_string(),
            content: "Test content".to_string(),
            category: KnowledgeCategory::BestPractice,
            tags: vec!["test".to_string()],
            source: None,
            confidence: 0.8,
            usage_count: 0,
            created_at: 0,
            updated_at: 0,
        };
        
        let id = kb.add_entry(entry).unwrap();
        assert!(kb.get_entry(&id).is_some());
    }
}
