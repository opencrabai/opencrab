'use client';

import { useState, useEffect } from 'react';
import { invoke } from '@tauri-apps/api/tauri';
import { useNotification } from '@/hooks/use-notification';

interface ErrorInfo {
  module_name: string;
  error_type: string;
  message: string;
  stack_trace?: string;
  timestamp: string;
}

interface AnalysisResult {
  severity: string;
  root_cause: string;
  suggested_fixes: string[];
  confidence: number;
}

interface CodeGenerationResult {
  success: boolean;
  code: string;
  language: string;
  explanation: string;
  error?: string;
}

interface FixResult {
  success: boolean;
  analysis: AnalysisResult;
  fix?: CodeGenerationResult;
  error?: string;
  processing_time_ms: number;
}

interface SelfHealingReport {
  module_name: string;
  error_summary: string;
  analysis: AnalysisResult;
  fix_applied: boolean;
  fix_code?: string;
  explanation?: string;
  processing_time_ms: number;
  recommendations: string[];
}

export default function SelfHealingPage() {
  const [moduleName, setModuleName] = useState('calculator');
  const [errorType, setErrorType] = useState('RuntimeError');
  const [errorMessage, setErrorMessage] = useState('Division by zero in function divide');
  const [isProcessing, setIsProcessing] = useState(false);
  const [report, setReport] = useState<SelfHealingReport | null>(null);
  const [history, setHistory] = useState<SelfHealingReport[]>([]);
  const { showNotification } = useNotification();

  const triggerSelfHealing = async () => {
    setIsProcessing(true);
    setReport(null);

    try {
      const result = await invoke<FixResult>('trigger_self_healing', {
        module: moduleName,
        error: `${errorType}: ${errorMessage}`,
      });

      const healingReport: SelfHealingReport = {
        module_name: moduleName,
        error_summary: `${errorType}: ${errorMessage}`,
        analysis: result.analysis,
        fix_applied: result.success && result.fix?.success === true,
        fix_code: result.fix?.code,
        explanation: result.fix?.explanation,
        processing_time_ms: result.processing_time_ms,
        recommendations: result.success
          ? ['Monitor the module for similar errors', 'Consider adding unit tests', 'Review the fix code']
          : ['Manual intervention may be required', 'Check module dependencies', 'Review error logs'],
      };

      setReport(healingReport);
      setHistory((prev) => [healingReport, ...prev].slice(0, 10));

      if (result.success) {
        showNotification('success', 'Self-healing completed successfully');
      } else {
        showNotification('warning', 'Self-healing analysis completed, but fix was not applied');
      }
    } catch (error) {
      console.error('Self-healing failed:', error);
      showNotification('error', `Self-healing failed: ${error}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const simulateError = async (type: string) => {
    const scenarios: Record<string, { module: string; errorType: string; message: string }> = {
      division_by_zero: {
        module: 'calculator',
        errorType: 'RuntimeError',
        message: 'Division by zero in function divide',
      },
      memory_overflow: {
        module: 'array_utils',
        errorType: 'MemoryError',
        message: 'Memory allocation failed: requested 4294967295 bytes',
      },
      null_pointer: {
        module: 'string_utils',
        errorType: 'NullPointerError',
        message: 'Attempted to read from null pointer at offset 0',
      },
      stack_overflow: {
        module: 'recursion',
        errorType: 'StackOverflowError',
        message: 'Maximum call stack size exceeded in function fibonacci',
      },
    };

    const scenario = scenarios[type];
    if (scenario) {
      setModuleName(scenario.module);
      setErrorType(scenario.errorType);
      setErrorMessage(scenario.message);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-100 dark:bg-red-900/30';
      case 'high':
        return 'text-orange-600 bg-orange-100 dark:bg-orange-900/30';
      case 'medium':
        return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30';
      case 'low':
        return 'text-green-600 bg-green-100 dark:bg-green-900/30';
      default:
        return 'text-gray-600 bg-gray-100 dark:bg-gray-900/30';
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Self-Healing Evolution</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Demonstrate the self-evolving AI runtime capabilities
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Trigger Self-Healing</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Module Name</label>
              <input
                type="text"
                value={moduleName}
                onChange={(e) => setModuleName(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                placeholder="calculator"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Error Type</label>
              <select
                value={errorType}
                onChange={(e) => setErrorType(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
              >
                <option value="RuntimeError">RuntimeError</option>
                <option value="MemoryError">MemoryError</option>
                <option value="TypeError">TypeError</option>
                <option value="NullPointerError">NullPointerError</option>
                <option value="StackOverflowError">StackOverflowError</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Error Message</label>
              <textarea
                value={errorMessage}
                onChange={(e) => setErrorMessage(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
                rows={3}
                placeholder="Division by zero in function divide"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Quick Scenarios</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'division_by_zero', label: 'Division by Zero' },
                  { key: 'memory_overflow', label: 'Memory Overflow' },
                  { key: 'null_pointer', label: 'Null Pointer' },
                  { key: 'stack_overflow', label: 'Stack Overflow' },
                ].map((s) => (
                  <button
                    key={s.key}
                    onClick={() => simulateError(s.key)}
                    className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={triggerSelfHealing}
              disabled={isProcessing}
              className="w-full px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 font-medium"
            >
              {isProcessing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Processing...
                </span>
              ) : (
                'Trigger Self-Healing'
              )}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Healing Report</h2>

          {report ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{report.module_name}</h3>
                <span className={`px-2 py-1 rounded text-sm ${getSeverityColor(report.analysis.severity)}`}>
                  {report.analysis.severity.toUpperCase()}
                </span>
              </div>

              <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Error</p>
                <p className="font-mono text-sm">{report.error_summary}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Root Cause</p>
                <p className="text-sm">{report.analysis.root_cause}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Confidence</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${report.analysis.confidence * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{(report.analysis.confidence * 100).toFixed(0)}%</span>
                </div>
              </div>

              {report.fix_applied && report.fix_code && (
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Generated Fix</p>
                  <pre className="p-3 bg-gray-900 text-gray-100 rounded-lg text-xs overflow-x-auto">
                    {report.fix_code}
                  </pre>
                </div>
              )}

              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">Recommendations</p>
                <ul className="list-disc list-inside text-sm space-y-1">
                  {report.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>

              <div className="text-xs text-gray-500 dark:text-gray-400">
                Processing time: {report.processing_time_ms}ms
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <p>No healing report yet.</p>
              <p className="text-sm mt-2">Trigger a self-healing event to see the report.</p>
            </div>
          )}
        </div>
      </div>

      {history.length > 0 && (
        <div className="mt-6 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Healing History</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b dark:border-gray-700">
                  <th className="text-left py-2 px-3">Module</th>
                  <th className="text-left py-2 px-3">Error</th>
                  <th className="text-left py-2 px-3">Severity</th>
                  <th className="text-left py-2 px-3">Fixed</th>
                  <th className="text-left py-2 px-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item, i) => (
                  <tr key={i} className="border-b dark:border-gray-700">
                    <td className="py-2 px-3 font-mono">{item.module_name}</td>
                    <td className="py-2 px-3 truncate max-w-xs">{item.error_summary}</td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded text-xs ${getSeverityColor(item.analysis.severity)}`}>
                        {item.analysis.severity}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      {item.fix_applied ? (
                        <span className="text-green-600">✓</span>
                      ) : (
                        <span className="text-red-600">✗</span>
                      )}
                    </td>
                    <td className="py-2 px-3">{item.processing_time_ms}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
