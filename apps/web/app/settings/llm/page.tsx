'use client';

import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import { useNotification } from '@/hooks/use-notification';

interface LLMConfig {
  provider: string;
  base_url: string;
  model: string;
  api_key?: string;
  temperature: number;
  max_tokens: number;
}

interface ModelInfo {
  name: string;
  size?: string;
  modified?: string;
}

const PROVIDERS = [
  { id: 'ollama', name: 'Ollama', defaultUrl: 'http://localhost:11434' },
  { id: 'lmstudio', name: 'LM Studio', defaultUrl: 'http://localhost:1234' },
  { id: 'openai-compatible', name: 'OpenAI Compatible', defaultUrl: 'http://localhost:8000' },
];

export default function LLMSettingsPage() {
  const [config, setConfig] = useState<LLMConfig>({
    provider: 'ollama',
    base_url: 'http://localhost:11434',
    model: 'llama2',
    temperature: 0.7,
    max_tokens: 2048,
  });
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [testPrompt, setTestPrompt] = useState('Hello, how are you?');
  const [testResponse, setTestResponse] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const { showNotification } = useNotification();

  const checkConnection = async () => {
    setIsChecking(true);
    try {
      const available = await invoke<boolean>('check_llm_connection', { config });
      setIsConnected(available);
      if (available) {
        showNotification('success', `Successfully connected to ${config.provider}`);
        await fetchModels();
      } else {
        showNotification('error', `Could not connect to ${config.provider} at ${config.base_url}`);
      }
    } catch (error) {
      console.error('Connection check failed:', error);
      setIsConnected(false);
    } finally {
      setIsChecking(false);
    }
  };

  const fetchModels = async () => {
    try {
      const modelList = await invoke<string[]>('list_llm_models', { config });
      setModels(modelList.map(name => ({ name })));
    } catch (error) {
      console.error('Failed to fetch models:', error);
    }
  };

  const testGeneration = async () => {
    setIsTesting(true);
    setTestResponse('');
    try {
      const response = await invoke<string>('test_llm_generation', {
        config,
        prompt: testPrompt,
      });
      setTestResponse(response);
      showNotification('success', 'LLM responded successfully');
    } catch (error) {
      console.error('Generation failed:', error);
      showNotification('error', String(error));
    } finally {
      setIsTesting(false);
    }
  };

  const handleProviderChange = (providerId: string) => {
    const provider = PROVIDERS.find((p) => p.id === providerId);
    setConfig((prev) => ({
      ...prev,
      provider: providerId,
      base_url: provider?.defaultUrl || prev.base_url,
    }));
    setIsConnected(null);
    setModels([]);
  };

  const saveConfig = async () => {
    try {
      await invoke('save_llm_config', { config });
      showNotification('success', 'LLM configuration saved');
    } catch (error) {
      console.error('Failed to save config:', error);
      showNotification('error', String(error));
    }
  };

  useEffect(() => {
    invoke<LLMConfig>('get_llm_config')
      .then(setConfig)
      .catch(console.error);
  }, []);

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Local LLM Settings</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Configure local LLM providers for self-healing and AI features
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Provider Configuration</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Provider</label>
            <select
              value={config.provider}
              onChange={(e) => handleProviderChange(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Base URL</label>
            <input
              type="text"
              value={config.base_url}
              onChange={(e) => setConfig({ ...config, base_url: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
              placeholder="http://localhost:11434"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Model</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={config.model}
                onChange={(e) => setConfig({ ...config, model: e.target.value })}
                className="flex-1 px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                placeholder="llama2"
              />
              {models.length > 0 && (
                <select
                  onChange={(e) => setConfig({ ...config, model: e.target.value })}
                  className="px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                >
                  <option value="">Select from list</option>
                  {models.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {config.provider !== 'ollama' && (
            <div>
              <label className="block text-sm font-medium mb-2">API Key (optional)</label>
              <input
                type="password"
                value={config.api_key || ''}
                onChange={(e) => setConfig({ ...config, api_key: e.target.value || undefined })}
                className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                placeholder="sk-..."
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Temperature: {config.temperature}
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={config.temperature}
                onChange={(e) =>
                  setConfig({ ...config, temperature: parseFloat(e.target.value) })
                }
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Max Tokens: {config.max_tokens}
              </label>
              <input
                type="range"
                min="256"
                max="8192"
                step="256"
                value={config.max_tokens}
                onChange={(e) =>
                  setConfig({ ...config, max_tokens: parseInt(e.target.value) })
                }
                className="w-full"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={checkConnection}
              disabled={isChecking}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isChecking ? 'Checking...' : 'Test Connection'}
            </button>
            <button
              onClick={saveConfig}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Save Configuration
            </button>
          </div>

          {isConnected !== null && (
            <div
              className={`p-4 rounded-lg ${
                isConnected
                  ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                  : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-3 h-3 rounded-full ${
                    isConnected ? 'bg-green-500' : 'bg-red-500'
                  }`}
                />
                <span
                  className={`font-medium ${
                    isConnected
                      ? 'text-green-700 dark:text-green-300'
                      : 'text-red-700 dark:text-red-300'
                  }`}
                >
                  {isConnected ? 'Connected' : 'Not Connected'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Test Generation</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Test Prompt</label>
            <textarea
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
              rows={3}
              placeholder="Enter a test prompt..."
            />
          </div>

          <button
            onClick={testGeneration}
            disabled={isTesting || !isConnected}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
          >
            {isTesting ? 'Generating...' : 'Test Generation'}
          </button>

          {testResponse && (
            <div>
              <label className="block text-sm font-medium mb-2">Response</label>
              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg whitespace-pre-wrap">
                {testResponse}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Available Models</h2>

        {models.length > 0 ? (
          <div className="space-y-2">
            {models.map((model) => (
              <div
                key={model.name}
                className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
              >
                <div>
                  <p className="font-medium">{model.name}</p>
                  {model.size && (
                    <p className="text-sm text-gray-500">{model.size}</p>
                  )}
                </div>
                <button
                  onClick={() => setConfig({ ...config, model: model.name })}
                  className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded"
                >
                  Use
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 dark:text-gray-400">
            No models found. Connect to a provider to list available models.
          </p>
        )}
      </div>
    </div>
  );
}
