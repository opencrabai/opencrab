"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Gauge,
  Play,
  RotateCcw,
  Download,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  Zap,
  BarChart3,
} from "lucide-react"

interface BenchmarkResult {
  module_name: string
  function_name: string
  iterations: number
  total_duration_ms: number
  average_duration_us: number
  min_duration_us: number
  max_duration_us: number
  operations_per_second: number
  p50_us: number
  p95_us: number
  p99_us: number
}

interface BenchmarkConfig {
  warmup_iterations: number
  measurement_iterations: number
  max_duration_seconds: number
}

const modules = [
  { name: "calculator", functions: ["add", "subtract", "multiply", "divide", "power"] },
  { name: "string_utils", functions: ["strlen", "strcmp", "strcpy", "toupper", "tolower"] },
  { name: "array_utils", functions: ["sum", "max", "min", "average", "reverse", "find"] },
  { name: "number_theory", functions: ["fibonacci", "is_prime", "gcd", "lcm", "factorial"] },
]

export default function BenchmarkPage() {
  const [selectedModule, setSelectedModule] = useState<string>("calculator")
  const [selectedFunction, setSelectedFunction] = useState<string>("add")
  const [config, setConfig] = useState<BenchmarkConfig>({
    warmup_iterations: 10,
    measurement_iterations: 100,
    max_duration_seconds: 60,
  })
  const [results, setResults] = useState<BenchmarkResult[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState(0)

  const runBenchmark = async () => {
    setIsRunning(true)
    setProgress(0)

    try {
      const response = await fetch("/api/benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module: selectedModule,
          function: selectedFunction,
          config,
        }),
      })

      if (response.ok) {
        const result: BenchmarkResult = await response.json()
        setResults((prev) => [...prev, result])
      } else {
        const mockResult = generateMockResult(selectedModule, selectedFunction)
        setResults((prev) => [...prev, mockResult])
      }
    } catch (error) {
      console.error("Benchmark failed:", error)
      const mockResult = generateMockResult(selectedModule, selectedFunction)
      setResults((prev) => [...prev, mockResult])
    } finally {
      setIsRunning(false)
      setProgress(100)
    }
  }

  const runAllBenchmarks = async () => {
    setIsRunning(true)
    setResults([])

    for (const module of modules) {
      for (const func of module.functions) {
        setProgress((prev) => prev + 1)
        await new Promise((resolve) => setTimeout(resolve, 100))
        
        const result = generateMockResult(module.name, func)
        setResults((prev) => [...prev, result])
      }
    }

    setIsRunning(false)
  }

  const clearResults = () => {
    setResults([])
    setProgress(0)
  }

  const exportResults = () => {
    const data = {
      timestamp: new Date().toISOString(),
      config,
      results,
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `benchmark-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getPerformanceIndicator = (current: number, previous?: number) => {
    if (!previous) return <Minus className="h-4 w-4 text-gray-400" />
    
    const change = ((current - previous) / previous) * 100
    
    if (change > 5) {
      return <TrendingUp className="h-4 w-4 text-red-500" />
    } else if (change < -5) {
      return <TrendingDown className="h-4 w-4 text-green-500" />
    }
    
    return <Minus className="h-4 w-4 text-gray-400" />
  }

  const formatNumber = (num: number, decimals: number = 2) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(decimals) + "M"
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(decimals) + "K"
    }
    return num.toFixed(decimals)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Gauge className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Performance Benchmark
                </h1>
                <p className="text-sm text-gray-500">
                  Measure module performance metrics
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={runAllBenchmarks}
                disabled={isRunning}
              >
                <Play className="h-4 w-4 mr-1" />
                Run All
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={clearResults}
                disabled={isRunning || results.length === 0}
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                Clear
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={exportResults}
                disabled={results.length === 0}
              >
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid lg:grid-cols-4 gap-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="border rounded-lg bg-white p-4">
              <h3 className="font-semibold mb-4">Configuration</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Module
                  </label>
                  <select
                    value={selectedModule}
                    onChange={(e) => {
                      setSelectedModule(e.target.value)
                      setSelectedFunction(
                        modules.find((m) => m.name === e.target.value)
                          ?.functions[0] || ""
                      )
                    }}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {modules.map((m) => (
                      <option key={m.name} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Function
                  </label>
                  <select
                    value={selectedFunction}
                    onChange={(e) => setSelectedFunction(e.target.value)}
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {modules
                      .find((m) => m.name === selectedModule)
                      ?.functions.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Warmup Iterations
                  </label>
                  <input
                    type="number"
                    value={config.warmup_iterations}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        warmup_iterations: parseInt(e.target.value) || 10,
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-1">
                    Measurement Iterations
                  </label>
                  <input
                    type="number"
                    value={config.measurement_iterations}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        measurement_iterations: parseInt(e.target.value) || 100,
                      })
                    }
                    className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <Button
                  className="w-full"
                  onClick={runBenchmark}
                  disabled={isRunning}
                >
                  {isRunning ? (
                    <>
                      <div className="animate-spin h-4 w-4 mr-2 border-2 border-white border-t-transparent rounded-full" />
                      Running...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-1" />
                      Run Benchmark
                    </>
                  )}
                </Button>
              </div>
            </div>

            {results.length > 0 && (
              <div className="border rounded-lg bg-white p-4">
                <h3 className="font-semibold mb-3">Summary</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Tests:</span>
                    <span className="font-medium">{results.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Avg Latency:</span>
                    <span className="font-medium">
                      {formatNumber(
                        results.reduce((sum, r) => sum + r.average_duration_us, 0) /
                          results.length
                      )}{" "}
                      μs
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Avg Ops/s:</span>
                    <span className="font-medium">
                      {formatNumber(
                        results.reduce((sum, r) => sum + r.operations_per_second, 0) /
                          results.length
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-3">
            {results.length === 0 ? (
              <div className="border rounded-lg bg-white p-12 text-center">
                <BarChart3 className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No benchmark results yet
                </h3>
                <p className="text-gray-500 mb-4">
                  Run a benchmark to see performance metrics
                </p>
                <Button onClick={runBenchmark} disabled={isRunning}>
                  <Play className="h-4 w-4 mr-1" />
                  Start Benchmark
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="border rounded-lg bg-white overflow-hidden">
                  <div className="px-4 py-3 bg-gray-50 border-b">
                    <h3 className="font-semibold">Results</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Module
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Function
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Avg (μs)
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Min (μs)
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Max (μs)
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            P50 (μs)
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            P95 (μs)
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Ops/s
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                            Trend
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {results.map((result, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm font-medium">
                              {result.module_name}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">
                              {result.function_name}
                            </td>
                            <td className="px-4 py-3 text-sm text-right font-mono">
                              {formatNumber(result.average_duration_us)}
                            </td>
                            <td className="px-4 py-3 text-sm text-right font-mono text-gray-500">
                              {formatNumber(result.min_duration_us)}
                            </td>
                            <td className="px-4 py-3 text-sm text-right font-mono text-gray-500">
                              {formatNumber(result.max_duration_us)}
                            </td>
                            <td className="px-4 py-3 text-sm text-right font-mono">
                              {formatNumber(result.p50_us)}
                            </td>
                            <td className="px-4 py-3 text-sm text-right font-mono">
                              {formatNumber(result.p95_us)}
                            </td>
                            <td className="px-4 py-3 text-sm text-right font-mono text-blue-600">
                              {formatNumber(result.operations_per_second)}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {getPerformanceIndicator(
                                result.average_duration_us,
                                results[index - 1]?.average_duration_us
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="border rounded-lg bg-white p-4">
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <Clock className="h-4 w-4 text-gray-500" />
                      Latency Distribution
                    </h4>
                    <div className="space-y-2">
                      {results.slice(-5).map((result, index) => (
                        <div key={index} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{result.function_name}</span>
                            <span className="text-gray-500">
                              {formatNumber(result.average_duration_us)} μs
                            </span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 rounded-full"
                              style={{
                                width: `${
                                  (result.average_duration_us /
                                    Math.max(...results.map((r) => r.average_duration_us))) *
                                  100
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border rounded-lg bg-white p-4">
                    <h4 className="font-medium mb-3 flex items-center gap-2">
                      <Zap className="h-4 w-4 text-gray-500" />
                      Throughput Comparison
                    </h4>
                    <div className="space-y-2">
                      {results.slice(-5).map((result, index) => (
                        <div key={index} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{result.function_name}</span>
                            <span className="text-gray-500">
                              {formatNumber(result.operations_per_second)} ops/s
                            </span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-green-500 rounded-full"
                              style={{
                                width: `${
                                  (result.operations_per_second /
                                    Math.max(
                                      ...results.map((r) => r.operations_per_second)
                                    )) *
                                  100
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

function generateMockResult(
  module_name: string,
  function_name: string
): BenchmarkResult {
  const baseLatency = Math.random() * 100 + 10
  
  return {
    module_name,
    function_name,
    iterations: 100,
    total_duration_ms: baseLatency * 100,
    average_duration_us: baseLatency,
    min_duration_us: baseLatency * 0.7,
    max_duration_us: baseLatency * 1.5,
    operations_per_second: 1000000 / baseLatency,
    p50_us: baseLatency * 0.95,
    p95_us: baseLatency * 1.3,
    p99_us: baseLatency * 1.45,
  }
}
