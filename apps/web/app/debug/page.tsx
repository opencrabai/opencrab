"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Play,
  Pause,
  SkipForward,
  ArrowDownToLine,
  ArrowUpFromLine,
  RotateCcw,
  FileCode,
  Layers,
  AlertCircle,
  Terminal,
  Bug,
  Settings,
  ChevronDown,
} from "lucide-react"

interface Variable {
  name: string
  type: string
  value: string
  scope: "parameter" | "local" | "global"
}

interface CallStackFrame {
  id: string
  module: string
  function: string
  line: number
}

interface DebugState {
  isRunning: boolean
  isPaused: boolean
  currentLine: number
  callStack: CallStackFrame[]
  variables: Variable[]
  breakpoints: number[]
  output: string[]
  error: string | null
}

const codeLines = [
  "(module",
  "  (func $add (param $a i32) (param $b i32) (result i32)",
  "    local.get $a",
  "    local.get $b",
  "    i32.add",
  "  )",
  "  ",
  "  (export \"add\" (func $add))",
  ")",
]

const modules = [
  { name: "calculator", path: "/data/modules/calculator.wasm" },
  { name: "string_utils", path: "/data/modules/string_utils.wasm" },
  { name: "array_utils", path: "/data/modules/array_utils.wasm" },
  { name: "number_theory", path: "/data/modules/number_theory.wasm" },
]

export default function DebugPage() {
  const [selectedModule, setSelectedModule] = useState<string>("calculator")
  const [debugState, setDebugState] = useState<DebugState>({
    isRunning: false,
    isPaused: false,
    currentLine: 0,
    callStack: [],
    variables: [],
    breakpoints: [],
    output: [],
    error: null,
  })

  const [code, setCode] = useState(`(module
  (func $add (param $a i32) (param $b i32) (result i32)
    local.get $a
    local.get $b
    i32.add
  )

  (export "add" (func $add))
)`)

  const handleStart = () => {
    setDebugState({
      ...debugState,
      isRunning: true,
      isPaused: false,
      currentLine: 1,
      callStack: [
        {
          id: "frame-1",
          function: "add",
          module: selectedModule || "test_module",
          line: 1,
        },
      ],
      variables: [
        { name: "a", type: "i32", value: "10", scope: "parameter" },
        { name: "b", type: "i32", value: "20", scope: "parameter" },
      ],
      output: ["[Debug] Starting execution...", "[Debug] Entering function: add"],
      error: null,
    })
  }

  const handlePause = () => {
    setDebugState({
      ...debugState,
      isPaused: true,
      output: [...debugState.output, "[Debug] Execution paused"],
    })
  }

  const handleContinue = () => {
    setDebugState({
      ...debugState,
      isPaused: false,
      output: [...debugState.output, "[Debug] Continuing execution..."],
    })
  }

  const handleStepOver = () => {
    const newLine = debugState.currentLine + 1
    setDebugState({
      ...debugState,
      currentLine: newLine,
      output: [
        ...debugState.output,
        `[Debug] Step over: line ${newLine}`,
        `[Debug] local.get $a -> 10`,
      ],
    })
  }

  const handleStepInto = () => {
    setDebugState({
      ...debugState,
      currentLine: debugState.currentLine + 1,
      output: [...debugState.output, "[Debug] Stepping into..."],
    })
  }

  const handleStepOut = () => {
    setDebugState({
      ...debugState,
      currentLine: debugState.currentLine + 1,
      output: [...debugState.output, "[Debug] Stepping out..."],
    })
  }

  const handleRestart = () => {
    setDebugState({
      isRunning: false,
      isPaused: false,
      currentLine: 0,
      callStack: [],
      variables: [],
      breakpoints: debugState.breakpoints,
      output: [],
      error: null,
    })
  }

  const handleStop = () => {
    setDebugState({
      ...debugState,
      isRunning: false,
      output: [...debugState.output, "[Debug] Execution stopped"],
    })
  }

  const toggleBreakpoint = (line: number) => {
    const breakpoints = debugState.breakpoints.includes(line)
      ? debugState.breakpoints.filter((l) => l !== line)
      : [...debugState.breakpoints, line]
    
    setDebugState({
      ...debugState,
      breakpoints,
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-100 rounded-lg">
                <Bug className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Module Debugger</h1>
                <p className="text-sm text-gray-500">
                  Debug WebAssembly modules step-by-step
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!debugState.isRunning ? (
                <Button size="sm" onClick={handleStart}>
                  <Play className="h-4 w-4 mr-1" />
                  Start
                </Button>
              ) : (
                <>
                  {debugState.isPaused ? (
                    <Button size="sm" onClick={handleContinue}>
                      <Play className="h-4 w-4 mr-1" />
                      Continue
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={handlePause}>
                      <Pause className="h-4 w-4 mr-1" />
                      Pause
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={handleStepOver}>
                    <SkipForward className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleStepInto}>
                    <ArrowDownToLine className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleStepOut}>
                    <ArrowUpFromLine className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleRestart}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={handleStop}
                  >
                    Stop
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="border rounded-lg bg-white overflow-hidden">
              <div className="px-4 py-2 bg-gray-50 border-b flex items-center gap-2">
                <FileCode className="h-4 w-4 text-gray-500" />
                <span className="font-medium">Source Code</span>
              </div>
              <div className="font-mono text-sm">
                {codeLines.map((line, index) => {
                  const lineNum = index + 1
                  const hasBreakpoint = debugState.breakpoints.includes(lineNum)
                  const isCurrentLine = debugState.currentLine === lineNum

                  return (
                    <div
                      key={index}
                      className={`flex ${
                        isCurrentLine ? "bg-yellow-100" : ""
                      } ${hasBreakpoint ? "bg-red-50" : ""}`}
                    >
                      <div
                        className="w-10 text-center text-gray-400 border-r cursor-pointer hover:bg-gray-100"
                        onClick={() => toggleBreakpoint(lineNum)}
                      >
                        {hasBreakpoint && (
                          <span className="text-red-500">●</span>
                        )}
                      </div>
                      <div className="w-10 text-center text-gray-400 border-r">
                        {lineNum}
                      </div>
                      <div className="flex-1 px-4 py-1 whitespace-pre">
                        {line || " "}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="border rounded-lg bg-white overflow-hidden">
              <div className="px-4 py-2 bg-gray-50 border-b flex items-center gap-2">
                <Terminal className="h-4 w-4 text-gray-500" />
                <span className="font-medium">Output</span>
              </div>
              <div className="divide-y max-h-48 overflow-y-auto">
                {debugState.output.length === 0 ? (
                  <p className="p-4 text-gray-400 text-sm">No output</p>
                ) : (
                  debugState.output.map((line, index) => (
                    <div key={index} className="p-2 px-4 text-sm font-mono">
                      {line}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="border rounded-lg bg-white overflow-hidden">
              <div className="px-4 py-2 bg-gray-50 border-b flex items-center gap-2">
                <Settings className="h-4 w-4 text-gray-500" />
                <span className="font-medium">Variables</span>
              </div>
              <div className="divide-y max-h-48 overflow-y-auto">
                {debugState.variables.length === 0 ? (
                  <p className="p-4 text-gray-400 text-sm">No variables</p>
                ) : (
                  debugState.variables.map((variable) => (
                    <div key={variable.name} className="p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-medium">
                          {variable.name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {variable.type}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-mono text-blue-600">
                        {variable.value}
                      </div>
                      <div className="mt-1">
                        <span
                          className={`text-xs px-2 py-0.5 rounded ${
                            variable.scope === "parameter"
                              ? "bg-purple-100 text-purple-700"
                              : variable.scope === "local"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {variable.scope}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border rounded-lg bg-white overflow-hidden">
              <div className="px-4 py-2 bg-gray-50 border-b flex items-center gap-2">
                <Layers className="h-4 w-4 text-gray-500" />
                <span className="font-medium">Call Stack</span>
              </div>
              <div className="divide-y max-h-64 overflow-y-auto">
                {debugState.callStack.length === 0 ? (
                  <p className="p-4 text-gray-400 text-sm">No call stack</p>
                ) : (
                  debugState.callStack.map((frame, index) => (
                    <div key={frame.id} className="p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm">
                          {frame.function}
                        </span>
                        <span className="text-xs text-gray-500">
                          Line {frame.line}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-gray-500">
                        {frame.module}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border rounded-lg bg-white overflow-hidden">
              <div className="px-4 py-2 bg-gray-50 border-b flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-gray-500" />
                <span className="font-medium">Breakpoints</span>
              </div>
              <div className="divide-y max-h-48 overflow-y-auto">
                {debugState.breakpoints.length === 0 ? (
                  <p className="p-4 text-gray-400 text-sm">
                    No breakpoints set
                  </p>
                ) : (
                  debugState.breakpoints.map((line) => (
                    <div
                      key={line}
                      className="p-3 flex items-center justify-between"
                    >
                      <span className="text-sm">Line {line}</span>
                      <button
                        onClick={() => toggleBreakpoint(line)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
