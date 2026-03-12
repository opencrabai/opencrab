# Rust 底座开发指南

本文档记录 OpenCrab Rust 底座（`src-tauri/`）的核心模块、设计模式及测试规范。

## 核心模块

### core/module_loader.rs

**Wasm 模块加载器**，负责动态加载、实例化与调用 Wasm 模块。

```rust
let mut loader = ModuleLoader::new();
loader.load_module("my_module", Path::new("module.wasm"))?;
let results = loader.call("my_module", "exported_func")?;
```

**主要功能**：
- `load_module(name, path)` — 加载 Wasm 文件并存储实例
- `call(name, fn_name)` — 调用模块导出的函数（返回 Wasm Values）
- `reload_module(path)` — 热重载模块（清除旧实例并重新加载）

**测试**: `test_loader_load_and_call` — 验证加载、调用与热重载。

### core/error_logger.rs

**错误日志存储**，用于记录 Wasm panic、调用失败等错误信息。

```rust
let mut logger = ErrorLogger::new(100); // 最多保存 100 条日志
logger.log_error(ErrorLog::new(
    "module_name".into(),
    "Panic".into(),
    "Assertion failed".into(),
    "at line 42".into(),
));
let errors = logger.get_errors("module_name"); // 查询特定模块的错误
```

**主要功能**：
- `log_error(error)` — 记录错误日志
- `get_errors(module_name)` — 查询特定模块的错误
- `get_recent_errors(count)` — 获取最近 N 条错误

### gateway/provider.rs

**模型网关**，支持多个 AI 模型提供者的动态注册与切换。

```rust
let mut gateway = ModelGateway::new();
gateway.register_provider("openai".into(), Arc::new(OpenAIProvider::new()));
gateway.set_active_provider("openai".into())?;
let response = gateway.generate("Hello".into()).await?;
```

**主要功能**：
- 定义 `ModelProvider` 异步 Trait（需实现 `generate` 和 `generate_stream`）
- `register_provider()` — 注册新的模型提供者
- `set_active_provider()` — 切换活跃提供者
- `generate()` — 调用活跃提供者生成文本

### security/mod.rs

**权限系统**（能力级访问控制），定义权限与检查流程。

```rust
let mut checker = PermissionChecker::new();
checker.grant(Permission::FsRead);
checker.assert_permission(Permission::FsRead)?; // OK
checker.revoke(Permission::FsRead);
checker.assert_permission(Permission::FsRead)?; // Err
```

**权限等级**：
- `FsRead` (Low) — 读文件
- `FsWrite` (Medium) — 写文件
- `ProcessExec` (High) — 执行进程（需用户确认）
- `SystemModify` (Critical) — 修改系统（需用户确认）

**权限检查结果**：
- `Granted` — 已授予
- `Denied` — 已拒绝
- `NeedsApproval(bool)` — 待审批（bool = 是否需要用户交互）

### cli.rs

**CLI 助手**，协调各系统的交互。

```rust
let mut cli = OpenCrabCli::new();
cli.grant_permission(Permission::ProcessExec);
cli.load_module("test", Path::new("test.wasm"))?;
cli.call_module("test", "main")?;
cli.list_errors(Some("test")); // 列出 "test" 模块的错误
```

**主要方法**：
- `load_module()` — 加载模块（检查权限）
- `call_module()` — 调用模块函数（捕获错误到日志）
- `list_errors()` — 列出错误日志
- `grant_permission()` / `revoke_permission()` — 权限管理
- `check_permission()` — 查询权限状态

## 测试规范

所有模块都包含 `#[cfg(test)]` 单元测试。运行：

```bash
cd src-tauri
cargo test --quiet
```

目前共 11 个测试通过：
- 3 个权限系统测试（权限等级、确认流程、检查逻辑）
- 1 个 Wasm 加载器测试（load & call）
- 3 个错误日志系统测试（创建、存储、清理）
- 1 个网关测试（提供者注册与切换）
- 2 个 CLI 测试（创建、权限控制）
- 1 个权限 Display trait 测试

## 依赖说明

在 `Cargo.toml` 中已引入：
- `wasmer` 4.2 — Wasm 运行时
- `tokio` 1.0 — 异步运行时
- `async-trait` 0.1 — 异步 Trait 支持
- `log`, `env_logger` — 日志记录
- `serde` — 序列化（用于 ErrorLog）
- `anyhow` — 错误处理

## 下一步

- **集成到 Tauri IPC**：暴露 CLI 方法为 Tauri commands
- **前端调用**：从 Next.js 前端通过 @tauri-apps/api 调用后端
- **Sidecar 集成**：错误捕获时触发 Node.js sidecar 进化引擎
- **测试覆盖**：增加集成测试和压力测试
