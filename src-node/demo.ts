#!/usr/bin/env ts-node
// 演示脚本：展示 Evolver 的 LLM 功能

import { Evolver } from "./src/evolver";

async function demo() {
  const evolver = new Evolver();
  await evolver.init();

  // 模拟一个错误场景
  const sampleError = {
    module_name: "calculator_wasm",
    error_type: "DivisionByZero",
    message: "Attempt to divide by zero in function calculate",
    stack_trace: "at calculate (calculator.wasm:42)\nat process_input (calculator.wasm:100)",
  };

  console.log("\n=== Testing Evolver with sample error ===\n");
  console.log("Sample Error:", JSON.stringify(sampleError, null, 2));
  console.log("\n--- Analyzing error ---\n");

  const result = await evolver.fixError(sampleError);
  console.log("\n=== Result ===\n");
  console.log(JSON.stringify(result, null, 2));
}

demo().catch(console.error);
