'use client';

import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import { useNotification } from '@/hooks/use-notification';

interface KnowledgeEntry {
  id: string;
  title: string;
  content: string;
  category: KnowledgeCategory;
  tags: string[];
  source?: string;
  confidence: number;
  usage_count: number;
  created_at: number;
  updated_at: number;
}

type KnowledgeCategory =
  | 'ErrorPattern'
  | 'FixPattern'
  | 'BestPractice'
  | 'ApiReference'
  | 'CodeTemplate'
  | 'Architecture'
  | 'Security'
  | 'Performance';

interface KnowledgeStats {
  total_entries: number;
  by_category: Record<string, number>;
  by_tag: Record<string, number>;
  avg_confidence: number;
  total_usage: number;
}

const CATEGORY_LABELS: Record<KnowledgeCategory, string> = {
  ErrorPattern: 'Error Pattern',
  FixPattern: 'Fix Pattern',
  BestPractice: 'Best Practice',
  ApiReference: 'API Reference',
  CodeTemplate: 'Code Template',
  Architecture: 'Architecture',
  Security: 'Security',
  Performance: 'Performance',
};

const CATEGORY_COLORS: Record<KnowledgeCategory, string> = {
  ErrorPattern: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  FixPattern: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  BestPractice: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  ApiReference: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  CodeTemplate: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  Architecture: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  Security: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  Performance: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
};

export default function KnowledgePage() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [stats, setStats] = useState<KnowledgeStats | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<KnowledgeCategory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEntry, setNewEntry] = useState<Partial<KnowledgeEntry>>({
    title: '',
    content: '',
    category: 'BestPractice',
    tags: [],
    confidence: 0.8,
  });
  const [tagInput, setTagInput] = useState('');
  const { showNotification } = useNotification();

  const fetchKnowledge = async () => {
    setIsLoading(true);
    try {
      const [entriesData, statsData] = await Promise.all([
        invoke<KnowledgeEntry[]>('list_knowledge_entries'),
        invoke<KnowledgeStats>('get_knowledge_stats'),
      ]);
      setEntries(entriesData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to fetch knowledge:', error);
      showNotification('error', 'Failed to load knowledge base');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchKnowledge();
  }, []);

  const filteredEntries = entries.filter((entry) => {
    const matchesSearch =
      entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = !selectedCategory || entry.category === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const handleAddEntry = async () => {
    if (!newEntry.title || !newEntry.content) {
      showNotification('error', 'Title and content are required');
      return;
    }

    try {
      await invoke('add_knowledge_entry', {
        entry: {
          id: '',
          title: newEntry.title,
          content: newEntry.content,
          category: newEntry.category || 'BestPractice',
          tags: newEntry.tags || [],
          source: newEntry.source || null,
          confidence: newEntry.confidence || 0.8,
          usage_count: 0,
          created_at: 0,
          updated_at: 0,
        },
      });
      
      showNotification('success', 'Knowledge entry added');
      setShowAddModal(false);
      setNewEntry({
        title: '',
        content: '',
        category: 'BestPractice',
        tags: [],
        confidence: 0.8,
      });
      fetchKnowledge();
    } catch (error) {
      console.error('Failed to add entry:', error);
      showNotification('error', `Failed to add entry: ${error}`);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    try {
      await invoke('delete_knowledge_entry', { id });
      showNotification('success', 'Entry deleted');
      fetchKnowledge();
    } catch (error) {
      console.error('Failed to delete entry:', error);
      showNotification('error', `Failed to delete entry: ${error}`);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim()) {
      setNewEntry((prev) => ({
        ...prev,
        tags: [...(prev.tags || []), tagInput.trim()],
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setNewEntry((prev) => ({
      ...prev,
      tags: (prev.tags || []).filter((t) => t !== tag),
    }));
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Knowledge Base</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage knowledge entries for self-evolution capabilities
        </p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Entries</p>
            <p className="text-2xl font-bold">{stats.total_entries}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Categories</p>
            <p className="text-2xl font-bold">{Object.keys(stats.by_category).length}</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Avg Confidence</p>
            <p className="text-2xl font-bold">{(stats.avg_confidence * 100).toFixed(0)}%</p>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
            <p className="text-sm text-gray-500 dark:text-gray-400">Total Usage</p>
            <p className="text-2xl font-bold">{stats.total_usage}</p>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <div className="flex flex-wrap gap-4 items-center justify-between mb-4">
          <div className="flex-1 min-w-64">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search knowledge..."
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
            />
          </div>
          
          <div className="flex gap-2">
            <select
              value={selectedCategory || ''}
              onChange={(e) => setSelectedCategory(e.target.value as KnowledgeCategory || null)}
              className="px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
            >
              <option value="">All Categories</option>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Add Entry
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {Object.entries(stats?.by_category || {}).map(([category, count]) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(selectedCategory === category as KnowledgeCategory ? null : category as KnowledgeCategory)}
              className={`px-3 py-1 rounded-full text-sm ${
                selectedCategory === category
                  ? CATEGORY_COLORS[category as KnowledgeCategory]
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
              }`}
            >
              {CATEGORY_LABELS[category as KnowledgeCategory] || category}: {count}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-gray-500">Loading knowledge entries...</p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No entries found
          </div>
        ) : (
          <div className="space-y-4">
            {filteredEntries.map((entry) => (
              <div
                key={entry.id}
                className="border dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold text-lg">{entry.title}</h3>
                    <span className={`inline-block px-2 py-0.5 rounded text-xs ${CATEGORY_COLORS[entry.category]}`}>
                      {CATEGORY_LABELS[entry.category]}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDeleteEntry(entry.id)}
                    className="text-red-500 hover:text-red-700 text-sm"
                  >
                    Delete
                  </button>
                </div>
                
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-3 line-clamp-2">
                  {entry.content}
                </p>
                
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <div className="flex items-center gap-4">
                    {entry.tags.length > 0 && (
                      <div className="flex gap-1">
                        {entry.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">
                            {tag}
                          </span>
                        ))}
                        {entry.tags.length > 3 && (
                          <span>+{entry.tags.length - 3}</span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <span>Confidence: {(entry.confidence * 100).toFixed(0)}%</span>
                    <span>Used: {entry.usage_count}x</span>
                    <span>{formatDate(entry.created_at)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold mb-4">Add Knowledge Entry</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={newEntry.title || ''}
                  onChange={(e) => setNewEntry({ ...newEntry, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                  placeholder="Entry title"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  value={newEntry.category || 'BestPractice'}
                  onChange={(e) => setNewEntry({ ...newEntry, category: e.target.value as KnowledgeCategory })}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                >
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Content</label>
                <textarea
                  value={newEntry.content || ''}
                  onChange={(e) => setNewEntry({ ...newEntry, content: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                  rows={6}
                  placeholder="Knowledge content..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Tags</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                    className="flex-1 px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                    placeholder="Add tag"
                  />
                  <button
                    onClick={handleAddTag}
                    className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(newEntry.tags || []).map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-sm flex items-center gap-1"
                    >
                      {tag}
                      <button onClick={() => handleRemoveTag(tag)} className="hover:text-blue-900">×</button>
                    </span>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">
                  Confidence: {((newEntry.confidence || 0.8) * 100).toFixed(0)}%
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={newEntry.confidence || 0.8}
                  onChange={(e) => setNewEntry({ ...newEntry, confidence: parseFloat(e.target.value) })}
                  className="w-full"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-1">Source (optional)</label>
                <input
                  type="text"
                  value={newEntry.source || ''}
                  onChange={(e) => setNewEntry({ ...newEntry, source: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                  placeholder="e.g., documentation, experience"
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 border rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleAddEntry}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Entry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
