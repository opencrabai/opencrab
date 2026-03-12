# OpenCrab Phase 2 完成 & Phase 3 规划

## 📊 当前进度

**Phase 2 完成率: 100%** ✅

### Phase 2 成果

#### 1️⃣ Tauri IPC Commands 暴露 ✅

**位置**: [src-tauri/src/main.rs](../../src-tauri/src/main.rs)

实现了 7 个 IPC commands 用于前后端通信：

```rust
#[tauri::command]
async fn load_module(name: String, path: String) -> Result<String>
async fn call_module(module: String, function: String) -> Result<String>
async fn get_permission_status(permission: String) -> Result<String>
async fn grant_permission(permission: String) -> Result<String>
async fn revoke_permission(permission: String) -> Result<String>
async fn get_error_logs(module: Option<String>) -> Result<Vec<String>>
async fn list_modules() -> Result<Vec<String>>
```

**验证**: 编译成功 ✓

---

#### 2️⃣ 前端 Tauri API 集成 ✅

**更新页面**:
- [apps/web/app/modules/page.tsx](../../apps/web/app/modules/page.tsx)
  - ➕ `useEffect` 钩子获取已加载模块
  - ➕ 使用 `invoke()` 调用后端的 `load_module`
  - ➕ 实时模块列表和错误日志刷新
  - ➕ 提供了加载状态反馈和错误消息显示

- [apps/web/app/permissions/page.tsx](../../apps/web/app/permissions/page.tsx)
  - ➕ `useEffect` 初始化时加载所有权限状态
  - ➕ 使用 `invoke()` 调用 `grant_permission` / `revoke_permission`
  - ➕ 实时权限状态同步
  - ➕ 权限名称与 Rust 后端一致

**依赖添加**:
```bash
pnpm --filter web add @tauri-apps/api@^1.5
```

**验证**: 前端编译成功 ✓

---

#### 3️⃣ Node.js Sidecar LLM 基础 ✅

**实现**: [src-node/src/evolver.ts](../../src-node/src/evolver.ts) (~280 行, 完整实现)

**核心功能**:

```typescript
class Evolver {
  async analyzeError(error: ErrorInfo): Promise<AnalysisResult>
    // 调用 OpenAI 分析错误根本原因和风险等级
    
  async generateFixCode(error, analysis): Promise<CodeGenerationResult>
    // 根据分析生成 WebAssembly (WAT) 修复代码
    
  async fixError(error): Promise<Result>
    // 完整流程：分析 → 代码生成 → 返回结果
    
  async generateBestPracticeSuggestion(errorHistory)
    // 基于错误历史生成最佳实践建议
}
```

**特性**:
- ✅ OpenAI API 集成（支持 `gpt-4o-mini`, 可配置为 `gpt-3.5-turbo`)  
- ✅ JSON 格式的错误分析结果
- ✅ WebAssembly (WAT) 代码生成
- ✅ 自动错误处理和回退机制
- ✅ Stdio 通信框架（stdin/stdout）

**依赖添加**:
```bash
pnpm --filter @opencrab/sidecar add openai
```

**编译验证**: TypeScript 编译成功 ✓

**运行**: 
```bash
pnpm --filter @opencrab/sidecar dev  # 启动 Evolver 实例
```

---

## 🔄 错误捕获 → Sidecar 调用工作流

### 完整的数据流

```
┌─────────────────────────────────────────────────────────────┐
│                    用户界面层                                 │
│           (apps/web → modules/permissions)                   │
│              (React + @tauri-apps/api)                        │
└──────────────────────┬──────────────────────────────────────┘
                       │ invoke("call_module")
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  Rust 底座 (Tauri)                            │
│                   src-tauri/main.rs                           │
│                                                              │
│  IPC Command Handler:                                        │
│  ┌──────────────────────────────────────────────┐           │
│  │ call_module(module, function)                │           │
│  │   ↓                                          │           │
│  │ cli.call_module()                           │           │
│  │   ↓ (Error occurs)                          │           │
│  │ ErrorLogger::log_error()                    │           │
│  │   ↓                                          │           │
│  │ Spawn Sidecar Process                       │           │
│  │   └─→ Send JSON: {"module_name", ...}      │           │
│  └──────────────────────────────────────────────┘           │
└──────────────────────┬──────────────────────────────────────┘
                       │ stdio pipe
                       ▼
┌─────────────────────────────────────────────────────────────┐
│            Node.js Sidecar (src-node)                         │
│                 (Evolver Engine)                              │
│                                                              │
│  ┌────────────────────────────────────────────┐            │
│  │ Read JSON from Rust: ErrorInfo             │            │
│  │   ↓                                        │            │
│  │ Evolver.analyzeError()                     │            │
│  │   ↓                                        │            │
│  │ Call OpenAI API: Analyze + Generate Code   │            │
│  │   ↓                                        │            │
│  │ Return AnalysisResult + CodeGenerationResult          │            │
│  │   ↓                                        │            │
│  │ Write JSON to stdout                       │            │
│  │ {"analysis": {...}, "fix": {...}}          │            │
│  └────────────────────────────────────────────┘            │
└──────────────────────┬──────────────────────────────────────┘
                       │ stdio pipe
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                  Rust 底座 (Tauri)                            │
│                                                              │
│  ┌──────────────────────────────────────────────┐           │
│  │ Parse Sidecar Output                         │           │
│  │   ↓                                          │           │
│  │ Validate Generated Code (WAT format)         │           │
│  │   ↓                                          │           │
│  │ Compile WAT → WebAssembly                    │           │
│  │   ↓                                          │           │
│  │ Hot-reload Module (ModuleLoader::reload)     │           │
│  │   ↓                                          │           │
│  │ Store Fix Result in ErrorLogger              │           │
│  └──────────────────────────────────────────────┘           │
└──────────────────────┬──────────────────────────────────────┘
                       │ IPC Response
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    用户界面层                                 │
│                                                              │
│  ✅ Display Fix Result                                      │
│  ✅ Show Generated Code                                     │
│  ✅ Confirm Auto-healing Success                           │
└─────────────────────────────────────────────────────────────┘
```

### 实现步骤 (待完成部分)

#### Step 1: Sidecar 进程管理

在 Rust 底座中集成 Sidecar 启动和通信：

```rust
// src-tauri/src/sidecar_manager.rs
pub struct SidecarManager {
    process: std::process::Child,
}

impl SidecarManager {
    pub fn spawn() -> Result<Self> {
        // 启动 Node.js Sidecar 进程
        // 配置 stdin/stdout 管道
    }
    
    pub fn send_error(&mut self, error: ErrorInfo) -> Result<()> {
        // 通过 stdin 发送错误 JSON
    }
    
    pub fn receive_fix(&mut self) -> Result<FixResult> {
        // 从 stdout 读取修复结果 JSON
    }
}
```

#### Step 2: 错误触发工作流

在 CLI 中添加自动 Sidecar 调用：

```rust
// src-tauri/src/cli.rs
pub async fn call_module_with_autofix(&mut self, name: &str, fn_name: &str) {
    match self.loader.call(name, fn_name) {
        Ok(_) => {
            // Success
        }
        Err(e) => {
            let error = ErrorLog::new(/* ... */);
            self.logger.log_error(error.clone());
            
            // 触发 Sidecar 进行自动修复
            let fix_result = self.sidecar_manager.send_error(&error).await?;
            
            if fix_result.success {
                // 编译并加载修复代码
                self.loader.reload_fixed_module(name, &fix_result.code)?;
            }
        }
    }
}
```

#### Step 3: 前端显示修复结果

在模块管理页面增加修复状态展示：

```typescript
// apps/web/app/modules/page.tsx
interface FixResult {
  success: boolean;
  analysis: AnalysisResult;
  fix?: CodeGenerationResult;
}

// 在 UI 中显示：
// - 错误分析 (severity, root_cause, suggested_fixes)
// - 自动生成的修复代码
// - 热重载状态
```

---

## 📈 项目统计 (更新)

### 代码行数

| 模块 | 语言 | 行数 | 描述 |
|-----|------|------|------|
| src-tauri/src/main.rs | Rust | 130 | Tauri 应用入口 + 7 个 IPC commands |
| src-tauri/src/cli.rs | Rust | 210 | CLI 协调器 + 字符串 API |
| src-tauri/src/core/ | Rust | 200 | 模块加载器 + 错误日志 |
| src-tauri/src/security/ | Rust | 165 | 权限系统 |
| src-tauri/src/gateway/ | Rust | 120 | 模型网关 |
| **Rust 合计** | | **825** | |
| apps/web/app/modules/page.tsx | TypeScript | 180 | 模块管理 UI + Tauri 集成 |
| apps/web/app/permissions/page.tsx | TypeScript | 160 | 权限管理 UI + Tauri 集成 |
| apps/web/ | TypeScript | **340** | |
| src-node/src/evolver.ts | TypeScript | 280 | LLM 驱动的 Evolver |
| src-node/src/index.ts | TypeScript | 50 | Sidecar 入口 + stdio 通信 |
| **Node.js 合计** | | **330** | |
| **总计** | | **1495+** | |

### 测试覆盖

- ✅ 11/11 Rust 单元测试通过
- ✅ Tauri 编译成功
- ✅ 前端编译成功
- ✅ Node.js 编译成功

---

## 🚀 下一步 (Phase 3 完整计划)

### Phase 3: 进化闭环和集成

1. **Sidecar 进程管理** (优先级: 高)
   - [ ] 在 Rust 底座实现 SidecarManager
   - [ ] 配置 stdin/stdout 管道
   - [ ] 错误 JSON 序列化/反序列化
   - [ ] 超时和错误处理

2. **自动修复工作流** (优先级: 高)
   - [ ] 集成 Sidecar 调用到 CLI
   - [ ] 修复代码编译和验证
   - [ ] 热重载机制改进
   - [ ] 修复历史追踪

3. **前端集成** (优先级: 中)
   - [ ] 显示自动修复状态
   - [ ] 展示生成的代码
   - [ ] 错误详情和分析结果
   - [ ] 实时进度反馈

4. **演示和文档** (优先级: 中)
   - [ ] 完整的自我修复演示场景
   - [ ] 架构文档更新
   - [ ] API 文档
   - [ ] 最佳实践指南

---

## 📝 关键信息

### 环境变量配置

```bash
# .env 或系统环境变量
export OPENAI_API_KEY="sk-..."    # 用于 Sidecar LLM 调用
export TAURI_ENV="development"    # 开发模式
```

### 启动命令

```bash
# 开发模式 - Tauri 应用
cd src-tauri && cargo build

# 前端开发
cd apps/web && pnpm dev

# Sidecar 演示
cd src-node && pnpm dev
```

### 文件清单

- [src-tauri/src/main.rs](../../src-tauri/src/main.rs) - Tauri IPC 实现
- [src-tauri/src/cli.rs](../../src-tauri/src/cli.rs) - CLI 协调器（已更新）
- [apps/web/app/modules/page.tsx](../../apps/web/app/modules/page.tsx) - 前端模块管理
- [apps/web/app/permissions/page.tsx](../../apps/web/app/permissions/page.tsx) - 前端权限管理
- [src-node/src/evolver.ts](../../src-node/src/evolver.ts) - Node.js Sidecar Evolver
- [src-node/src/index.ts](../../src-node/src/index.ts) - Sidecar 入口
- [src-node/demo.ts](../../src-node/demo.ts) - Evolver 演示脚本

---

**最后更新**: 2026 年 3 月 12 日
**阶段状态**: Phase 2 ✅ 完成 | Phase 3 ⏳ 规划中
