use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VectorRecord {
    pub id: String,
    pub vector: Vec<f32>,
    pub metadata: HashMap<String, String>,
    pub content: String,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub record: VectorRecord,
    pub score: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryEntry {
    pub id: String,
    pub content: String,
    pub entry_type: MemoryType,
    pub metadata: HashMap<String, String>,
    pub embedding: Vec<f32>,
    pub created_at: u64,
    pub relevance_score: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum MemoryType {
    ErrorPattern,
    FixPattern,
    BestPractice,
    UserFeedback,
    SystemKnowledge,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryQuery {
    pub query_text: String,
    pub entry_types: Option<Vec<MemoryType>>,
    pub limit: usize,
    pub min_score: f32,
}

pub struct VectorMemory {
    records: HashMap<String, VectorRecord>,
    dimension: usize,
    storage_path: PathBuf,
}

impl VectorMemory {
    pub fn new(storage_path: PathBuf, dimension: usize) -> Self {
        Self {
            records: HashMap::new(),
            dimension,
            storage_path,
        }
    }

    pub fn initialize(&mut self) -> Result<()> {
        std::fs::create_dir_all(&self.storage_path)
            .context("Failed to create memory storage directory")?;
        
        self.load_from_disk()?;
        log::info!("[VectorMemory] Initialized with {} records", self.records.len());
        Ok(())
    }

    fn storage_file(&self) -> PathBuf {
        self.storage_path.join("vectors.json")
    }

    fn load_from_disk(&mut self) -> Result<()> {
        let file = self.storage_file();
        if !file.exists() {
            return Ok(());
        }

        let content = std::fs::read_to_string(&file)
            .context("Failed to read vector storage")?;
        
        let records: Vec<VectorRecord> = serde_json::from_str(&content)
            .context("Failed to parse vector storage")?;
        
        for record in records {
            self.records.insert(record.id.clone(), record);
        }
        
        Ok(())
    }

    fn save_to_disk(&self) -> Result<()> {
        let records: Vec<&VectorRecord> = self.records.values().collect();
        let content = serde_json::to_string_pretty(&records)
            .context("Failed to serialize records")?;
        
        std::fs::write(self.storage_file(), content)
            .context("Failed to write vector storage")?;
        
        Ok(())
    }

    pub fn add_record(&mut self, record: VectorRecord) -> Result<()> {
        if record.vector.len() != self.dimension {
            return Err(anyhow::anyhow!(
                "Vector dimension mismatch: expected {}, got {}",
                self.dimension,
                record.vector.len()
            ));
        }
        
        self.records.insert(record.id.clone(), record);
        self.save_to_disk()?;
        Ok(())
    }

    pub fn get_record(&self, id: &str) -> Option<&VectorRecord> {
        self.records.get(id)
    }

    pub fn remove_record(&mut self, id: &str) -> Result<()> {
        self.records.remove(id);
        self.save_to_disk()?;
        Ok(())
    }

    pub fn search(&self, query: &[f32], limit: usize) -> Vec<SearchResult> {
        let mut results: Vec<SearchResult> = self.records
            .values()
            .map(|record| {
                let score = cosine_similarity(query, &record.vector);
                SearchResult {
                    record: record.clone(),
                    score,
                }
            })
            .collect();
        
        results.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap_or(std::cmp::Ordering::Equal));
        results.truncate(limit);
        results
    }

    pub fn search_by_metadata(
        &self,
        query: &[f32],
        metadata_filter: &HashMap<String, String>,
        limit: usize,
    ) -> Vec<SearchResult> {
        let mut results: Vec<SearchResult> = self.records
            .values()
            .filter(|record| {
                metadata_filter.iter().all(|(k, v)| {
                    record.metadata.get(k).map_or(false, |rv| rv == v)
                })
            })
            .map(|record| {
                let score = cosine_similarity(query, &record.vector);
                SearchResult {
                    record: record.clone(),
                    score,
                }
            })
            .collect();
        
        results.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap_or(std::cmp::Ordering::Equal));
        results.truncate(limit);
        results
    }

    pub fn count(&self) -> usize {
        self.records.len()
    }

    pub fn clear(&mut self) -> Result<()> {
        self.records.clear();
        self.save_to_disk()?;
        Ok(())
    }
}

pub struct MemoryStore {
    vector_memory: VectorMemory,
    embedding_dimension: usize,
}

impl MemoryStore {
    pub fn new(storage_path: PathBuf) -> Self {
        Self {
            vector_memory: VectorMemory::new(storage_path, 384),
            embedding_dimension: 384,
        }
    }

    pub fn initialize(&mut self) -> Result<()> {
        self.vector_memory.initialize()
    }

    pub async fn store_memory(
        &mut self,
        content: &str,
        entry_type: MemoryType,
        metadata: HashMap<String, String>,
    ) -> Result<String> {
        let id = uuid::Uuid::new_v4().to_string();
        let embedding = self.generate_embedding(content).await?;
        let timestamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs();

        let record = VectorRecord {
            id: id.clone(),
            vector: embedding,
            metadata: {
                let mut m = metadata;
                m.insert("entry_type".to_string(), serde_json::to_string(&entry_type)?);
                m
            },
            content: content.to_string(),
            created_at: timestamp,
            updated_at: timestamp,
        };

        self.vector_memory.add_record(record)?;
        log::info!("[MemoryStore] Stored memory: {}", id);
        Ok(id)
    }

    pub async fn search_memories(&self, query: &MemoryQuery) -> Result<Vec<MemoryEntry>> {
        let query_embedding = self.generate_embedding(&query.query_text).await?;
        
        let metadata_filter = if let Some(ref types) = query.entry_types {
            let mut filter = HashMap::new();
            if types.len() == 1 {
                filter.insert("entry_type".to_string(), serde_json::to_string(&types[0])?);
            }
            filter
        } else {
            HashMap::new()
        };

        let results = if metadata_filter.is_empty() {
            self.vector_memory.search(&query_embedding, query.limit)
        } else {
            self.vector_memory.search_by_metadata(&query_embedding, &metadata_filter, query.limit)
        };

        let entries: Vec<MemoryEntry> = results
            .into_iter()
            .filter(|r| r.score >= query.min_score)
            .map(|r| {
                let entry_type: MemoryType = r.record.metadata
                    .get("entry_type")
                    .and_then(|s| serde_json::from_str(s).ok())
                    .unwrap_or(MemoryType::SystemKnowledge);
                
                MemoryEntry {
                    id: r.record.id,
                    content: r.record.content,
                    entry_type,
                    metadata: r.record.metadata.clone(),
                    embedding: r.record.vector,
                    created_at: r.record.created_at,
                    relevance_score: r.score,
                }
            })
            .collect();

        Ok(entries)
    }

    pub fn get_memory(&self, id: &str) -> Option<MemoryEntry> {
        self.vector_memory.get_record(id).map(|r| {
            let entry_type: MemoryType = r.metadata
                .get("entry_type")
                .and_then(|s| serde_json::from_str(s).ok())
                .unwrap_or(MemoryType::SystemKnowledge);
            
            MemoryEntry {
                id: r.id.clone(),
                content: r.content.clone(),
                entry_type,
                metadata: r.metadata.clone(),
                embedding: r.vector.clone(),
                created_at: r.created_at,
                relevance_score: 1.0,
            }
        })
    }

    pub fn delete_memory(&mut self, id: &str) -> Result<()> {
        self.vector_memory.remove_record(id)
    }

    pub fn get_stats(&self) -> MemoryStats {
        let total = self.vector_memory.count();
        MemoryStats {
            total_entries: total,
            embedding_dimension: self.embedding_dimension,
        }
    }

    async fn generate_embedding(&self, text: &str) -> Result<Vec<f32>> {
        let mut embedding = vec![0.0f32; self.embedding_dimension];
        
        let bytes = text.as_bytes();
        for (i, byte) in bytes.iter().enumerate() {
            let idx = i % self.embedding_dimension;
            embedding[idx] = (embedding[idx] + *byte as f32 / 255.0) % 1.0;
        }
        
        let norm: f32 = embedding.iter().map(|x| x * x).sum::<f32>().sqrt();
        if norm > 0.0 {
            for x in &mut embedding {
                *x /= norm;
            }
        }
        
        Ok(embedding)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryStats {
    pub total_entries: usize,
    pub embedding_dimension: usize,
}

fn cosine_similarity(a: &[f32], b: &[f32]) -> f32 {
    if a.len() != b.len() {
        return 0.0;
    }
    
    let dot: f32 = a.iter().zip(b.iter()).map(|(x, y)| x * y).sum();
    let norm_a: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
    let norm_b: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();
    
    if norm_a > 0.0 && norm_b > 0.0 {
        dot / (norm_a * norm_b)
    } else {
        0.0
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_vector_memory() {
        let dir = tempdir().unwrap();
        let mut memory = VectorMemory::new(dir.path().to_path_buf(), 3);
        memory.initialize().unwrap();

        let record = VectorRecord {
            id: "test1".to_string(),
            vector: vec![1.0, 0.0, 0.0],
            metadata: HashMap::new(),
            content: "test content".to_string(),
            created_at: 0,
            updated_at: 0,
        };

        memory.add_record(record).unwrap();
        assert_eq!(memory.count(), 1);
    }

    #[test]
    fn test_cosine_similarity() {
        let a = vec![1.0, 0.0, 0.0];
        let b = vec![1.0, 0.0, 0.0];
        let c = vec![0.0, 1.0, 0.0];
        
        assert!((cosine_similarity(&a, &b) - 1.0).abs() < 0.001);
        assert!((cosine_similarity(&a, &c) - 0.0).abs() < 0.001);
    }

    #[test]
    fn test_search() {
        let dir = tempdir().unwrap();
        let mut memory = VectorMemory::new(dir.path().to_path_buf(), 3);
        memory.initialize().unwrap();

        memory.add_record(VectorRecord {
            id: "1".to_string(),
            vector: vec![1.0, 0.0, 0.0],
            metadata: HashMap::new(),
            content: "first".to_string(),
            created_at: 0,
            updated_at: 0,
        }).unwrap();

        memory.add_record(VectorRecord {
            id: "2".to_string(),
            vector: vec![0.0, 1.0, 0.0],
            metadata: HashMap::new(),
            content: "second".to_string(),
            created_at: 0,
            updated_at: 0,
        }).unwrap();

        let results = memory.search(&[1.0, 0.0, 0.0], 10);
        assert_eq!(results.len(), 2);
        assert_eq!(results[0].record.id, "1");
    }
}
