'use client';

import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import { useNotification } from '@/hooks/use-notification';

interface UpdateInfo {
  version: string;
  current_version: string;
  release_date?: string;
  release_notes?: string;
  download_url?: string;
  file_size?: number;
}

interface UpdateStatus {
  checking: boolean;
  available: boolean;
  downloading: boolean;
  downloaded: boolean;
  error?: string;
  update_info?: UpdateInfo;
  progress: number;
}

export default function UpdatesPage() {
  const [status, setStatus] = useState<UpdateStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const { showNotification } = useNotification();

  const checkForUpdates = async () => {
    setChecking(true);
    try {
      const updateInfo = await invoke<UpdateInfo | null>('check_for_updates');
      if (updateInfo) {
        setStatus({
          checking: false,
          available: true,
          downloading: false,
          downloaded: false,
          update_info: updateInfo,
          progress: 0,
        });
        showNotification('info', `Version ${updateInfo.version} is available!`);
      } else {
        setStatus({
          checking: false,
          available: false,
          downloading: false,
          downloaded: false,
          progress: 0,
        });
        showNotification('success', 'You are running the latest version.');
      }
    } catch (error) {
      console.error('Failed to check for updates:', error);
      showNotification('error', String(error));
    } finally {
      setChecking(false);
    }
  };

  const downloadUpdate = async () => {
    setDownloading(true);
    try {
      const result = await invoke<string>('download_update');
      showNotification('success', result);
      setStatus((prev) => prev ? { ...prev, downloaded: true, downloading: false } : null);
    } catch (error) {
      console.error('Failed to download update:', error);
      showNotification('error', String(error));
    } finally {
      setDownloading(false);
    }
  };

  const installUpdate = async () => {
    if (!status?.update_info?.download_url) return;
    
    try {
      await invoke('install_update', { updateFile: status.update_info.download_url });
    } catch (error) {
      console.error('Failed to install update:', error);
      showNotification('error', String(error));
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  useEffect(() => {
    invoke<UpdateStatus>('get_update_status').then(setStatus).catch(console.error);
  }, []);

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Software Updates</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Check for updates and keep OpenCrab up to date
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold">Current Version</h2>
            <p className="text-gray-600 dark:text-gray-400">
              OpenCrab v{status?.update_info?.current_version || '0.1.0'}
            </p>
          </div>
          <button
            onClick={checkForUpdates}
            disabled={checking}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {checking ? 'Checking...' : 'Check for Updates'}
          </button>
        </div>

        {status?.available && status.update_info && (
          <div className="border-t dark:border-gray-700 pt-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
              <h3 className="text-lg font-semibold text-green-600 dark:text-green-400">
                Update Available: v{status.update_info.version}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Release Date</p>
                <p className="font-medium">
                  {status.update_info.release_date || 'Not specified'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">File Size</p>
                <p className="font-medium">
                  {formatFileSize(status.update_info.file_size)}
                </p>
              </div>
            </div>

            {status.update_info.release_notes && (
              <div className="mb-6">
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Release Notes</p>
                <div className="bg-gray-50 dark:bg-gray-900 rounded p-4 text-sm whitespace-pre-wrap">
                  {status.update_info.release_notes}
                </div>
              </div>
            )}

            {downloading && (
              <div className="mb-6">
                <div className="flex justify-between text-sm mb-1">
                  <span>Downloading...</span>
                  <span>{status.progress.toFixed(0)}%</span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${status.progress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3">
              {!status.downloaded ? (
                <button
                  onClick={downloadUpdate}
                  disabled={downloading}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  {downloading ? 'Downloading...' : 'Download Update'}
                </button>
              ) : (
                <button
                  onClick={installUpdate}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  Install and Restart
                </button>
              )}
            </div>
          </div>
        )}

        {status?.error && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-600 dark:text-red-400">{status.error}</p>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Update Settings</h2>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Automatic Updates</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Automatically check for updates on startup
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" defaultChecked />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Background Updates</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Download updates in the background
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium">Beta Updates</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Include pre-release versions
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" className="sr-only peer" />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
