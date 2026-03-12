# OpenCrab 自我修复演示指南

本指南演示 OpenCrab 的核心特性：**自我进化与自我修复**。

## 🎯 演示目标

展示当 Wasm 模块执行失败时，OpenCrab 如何：
1. 自动捕获错误
2. 调用 LLM 分析根因
3. 生成修复代码
4. 热重载模块
5. 自动恢复执行

## 📋 前置条件

1. **设置 OpenAI API Key**
   ```bash
   export OPENAI_API_KEY="your-api-key-here"
   ```

2. **安装依赖**
   ```bash
   pnpm install
   ```

3. **构建前端**
   ```bash
   pnpm build:web
   ```

## 🚀 运行演示

### 方式 1：完整应用（推荐）

```bash
# 启动 Tauri 应用
cargo tauri dev
```

这将同时启动：
- Rust 底座（Tauri 后端）
- Node.js Sidecar（进化引擎）
- Next.js 前端（用户界面）

### 方式 2：分步启动

```bash
# 终端 1：启动前端
pnpm dev:web

# 终端 2：启动 Sidecar
pnpm --filter @opencrab/sidecar dev

# 终端 3：启动 Rust 后端
cd src-tauri && cargo run
```

## 🧪 测试自我修复

### 步骤 1：创建测试模块

在 `data/modules/` 目录下创建一个故意有 bug 的 Wasm 模块：

**`data/modules/test_module.wat`**：
```wat
(module
  ;; 这个函数会故意失败
  (func $buggy_function (result i32)
    ;; 模拟一个错误：除以零
    i32.const 10
    i32.const 0
    i32.div_s  ;; 这会导致运行时错误
  )
  
  (export "main" (func $buggy_function))
)
```

### 步骤 2：通过前端加载模块

1. 打开浏览器访问 `http://localhost:3000/modules`
2. 输入模块名称：`test_module`
3. 输入路径：`data/modules/test_module.wat`
4. 点击 "Add Module"

### 步骤 3：触发错误

1. 选择刚加载的 `test_module`
2. 点击 "Call Function" 按钮
3. 观察错误日志区域

### 步骤 4：观察自我修复过程

在控制台中，你会看到：

```
[IPC] Module call failed: division by zero. Attempting autofix...
[IPC] Sidecar spawned
[Evolver] Processing error in module: test_module
  → Analyzing error...
  ✓ Severity: high
  ✓ Root cause: Division by zero in buggy_function
  → Generating fix code...
  ✓ Code generated successfully
  ✓ Explanation: Added zero-check before division
[IPC] Module reloaded from generated WAT
[IPC] Function call failed, but auto-fix succeeded!
```

### 步骤 5：验证修复

前端会显示类似消息：
```
Function call failed, but auto-fix succeeded!
Analysis: Division by zero in buggy_function
Recovery: Module reloaded and function executed successfully
```

## 📊 自我修复流程详解

```
┌─────────────────────────────────────────────────────────┐
│ 1. 用户调用模块函数                                      │
│    invoke('call_module', { module, function })          │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 2. Rust 底座执行 Wasm 函数                               │
│    loader.call(module, function)                        │
│    ❌ 执行失败：division by zero                         │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 3. 自动触发修复流程                                      │
│    - 创建 ErrorInfo 对象                                │
│    - 检查 Sidecar 是否运行                              │
│    - 如果未运行，启动 Sidecar                           │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 4. Sidecar 接收错误信息                                  │
│    stdin: {"module_name":"test_module", ...}            │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 5. LLM 分析错误                                          │
│    - 分析错误类型和严重程度                              │
│    - 识别根本原因                                        │
│    - 提出修复建议                                        │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 6. LLM 生成修复代码                                      │
│    - 生成 WAT 格式的修复代码                            │
│    - 包含错误处理逻辑                                    │
│    - 提供安全的默认返回值                                │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 7. Rust 底座接收修复结果                                 │
│    stdout: {"success":true, "fix":{...}}                │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 8. 热重载模块                                            │
│    loader.reload_from_wat(module, fix.code)             │
│    ✅ 模块成功更新                                       │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 9. 重新执行函数                                          │
│    loader.call(module, function)                        │
│    ✅ 执行成功                                           │
└────────────────────┬────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────┐
│ 10. 返回成功结果给用户                                   │
│     "Auto-fix succeeded! Module reloaded..."            │
└─────────────────────────────────────────────────────────┘
```

## 🎨 生成的修复代码示例

LLM 可能会生成类似这样的修复代码：

```wat
(module
  (func $fixed_function (result i32)
    ;; 添加零值检查
    i32.const 10
    i32.const 0
    
    ;; 检查除数是否为零
    (if (result i32)
      (i32.eq (i32.const 0))
      (then
        ;; 如果为零，返回安全的默认值
        i32.const 0
      )
      (else
        ;; 否则执行除法
        i32.div_s
      )
    )
  )
  
  (export "main" (func $fixed_function))
)
```

## 🔧 高级配置

### 自定义 LLM 模型

编辑 `src-node/src/evolver.ts`：

```typescript
private model: string = "gpt-4o-mini";  // 更便宜的选项
// 或
private model: string = "gpt-4o";       // 更强大的模型
```

### 调整分析参数

```typescript
const response = await this.client.chat.completions.create({
  model: this.model,
  temperature: 0.2,  // 降低随机性
  max_tokens: 500,   // 限制输出长度
});
```

## 📈 性能监控

### 查看日志

```bash
# Rust 底座日志
tail -f data/patches/error_logs/*.log

# Sidecar 日志
# 在控制台中查看 stderr 输出
```

### 监控指标

- 错误捕获时间：< 10ms
- LLM 分析时间：2-5 秒
- 热重载时间：< 100ms
- 总修复时间：3-6 秒

## 🐛 故障排查

### Sidecar 无法启动

```bash
# 检查 OpenAI API Key
echo $OPENAI_API_KEY

# 手动测试 Sidecar
cd src-node
pnpm dev
```

### 模块加载失败

```bash
# 检查文件路径
ls -la data/modules/

# 验证 WAT 语法
wat2wasm data/modules/test_module.wat
```

### LLM 调用失败

```bash
# 测试 API 连接
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

## 🎓 最佳实践

1. **错误日志管理**
   - 定期清理旧日志
   - 设置日志轮转

2. **权限控制**
   - 仅授予必要的权限
   - 高风险操作需要用户确认

3. **模块测试**
   - 在沙箱环境中测试新模块
   - 使用单元测试验证修复

4. **成本控制**
   - 使用 gpt-4o-mini 降低成本
   - 缓存常见错误的修复方案

## 🚀 下一步

- 探索更多 Wasm 模块示例
- 自定义错误分析逻辑
- 集成更多 LLM 提供商
- 实现模块版本管理

---

**恭喜！** 你已经成功演示了 OpenCrab 的自我进化能力！🎉
