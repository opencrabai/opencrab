// Node.js sidecar entry point
// 负责与 Rust 底座/前端通信以及触发进化引擎逻辑。

import { Evolver } from "./evolver";
import * as readline from "readline";

const evolver = new Evolver();

async function processErrorFromRust(errorJson: string) {
  try {
    const error = JSON.parse(errorJson);
    const result = await evolver.fixError(error);
    console.log(JSON.stringify(result));
  } catch (e) {
    console.error("Failed to process error:", e);
    process.stdout.write(JSON.stringify({ success: false, error: String(e) }));
  }
}

async function main() {
  console.error("sidecar starting...");
  await evolver.init();

  // 设置 stdin/stdout 通信
  // Rust 底座可以通过 stdio 发送 JSON 格式的错误信息
  // 格式: {"module_name": "...", "error_type": "...", ...}
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false,
  });

  console.error("listening for error events from rust core...");

  rl.on("line", async (line) => {
    if (line.trim()) {
      await processErrorFromRust(line);
    }
  });

  rl.on("close", () => {
    console.error("sidecar shutting down");
    process.exit(0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});