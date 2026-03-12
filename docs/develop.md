# OpenCrab 技术架构与开发规范文档
> **文档版本**: v1.0
> **最后更新**: 2026年
> **适用对象**: AI 开发者、核心贡献者
> **核心定位**: Self-Evolving AI Agent Runtime (自我进化运行时)

> 📚 **所有项目相关说明、架构图、指南和规范均保存在 `docs/` 目录**，开发过程中任何变更需同步更新本文档以保持一致。
---
## 目录
- [一、项目概述](#一项目概述)
- [二、系统架构设计](#二系统架构设计)
- [三、核心组件详解](#三核心组件详解)
- [四、模块系统设计](#四模块系统设计)
- [五、自我进化机制](#五自我进化机制)
- [六、安全机制](#六安全机制)
- [七、数据架构](#七数据架构)
- [八、前端架构](#八前端架构)
- [九、项目目录结构](#九项目目录结构)
- [十、开发路线图](#十开发路线图)
- [十一、技术栈详解](#十一技术栈详解)
- [十二、配置文件规范](#十二配置文件规范)
- [十三、给 AI 的开发指令](#十三给-ai-的开发指令)
---
## 一、项目概述
### 1.1 项目定位
**OpenCrab** 不仅仅是一个 AI 聊天客户端，它是一个运行在用户本地电脑上的、具备**自我进化**和**自我修复**能力的智能体运行平台。
### 1.2 核心理念
传统 AI 应用是“静态”的，功能在发布时已固定。OpenCrab 引入**“数字免疫系统”**：
1.  **自我感知**：运行时捕获错误与异常。
2.  **自我修复**：调用 LLM 分析错误，生成修复代码。
3.  **自我进化**：编译并热加载新逻辑，无需重启应用。
### 1.3 技术栈选型
*   **核心底座**: Rust + Tauri (轻量、安全、原生性能)。
*   **前端界面**: Next.js 16 (App Router) + shadcn/ui + Tailwind CSS + pnpm，位于 `apps/web` 子项目。
*   **UI 组件**: 封装在 `packages/ui`，通过 pnpm workspace 共享。
*   **包管理**: pnpm workspaces（monorepo）。
*   **智能体核心**: WebAssembly (Wasm) —— 实现热更新与沙箱隔离。
*   **进化引擎**: Node.js Sidecar (TypeScript) —— 负责复杂的 Prompt 工程与代码生成。
---
## 二、系统架构设计
### 2.1 整体架构图
OpenCrab 采用“双脑协同”与“三层分离”架构。
```
┌─────────────────────────────────────────────────────────────┐
│                 用户界面层                        │
│           Next.js 16 + shadcn/ui + Tailwind CSS            │
│           构建产物：静态文件                 │
└─────────────────────────┬───────────────────────────────────┘
                          │ IPC (Webview -> Native)
┌─────────────────────────▼───────────────────────────────────┐
│                Rust 底座 - 操作系统内核                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  模型网关    │  │  安全沙箱    │  │  Wasm 运行时  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  职责：资源调度、权限控制、模块生命周期管理                  │
└─────────────────────────┬───────────────────────────────────┘
                          │ Sidecar (IPC / Stdio)
┌─────────────────────────▼───────────────────────────────────┐
│             智能体核心 - 动态逻辑层 & 进化引擎                │
│  ┌──────────────────┐       ┌──────────────────┐           │
│  │  Wasm Agents     │       │  Node.js Sidecar │           │
│  │  (执行体/左脑)    │       │  (思考者/右脑)    │           │
│  └──────────────────┘       └──────────────────┘           │
└─────────────────────────────────────────────────────────────┘
```
### 2.2 双脑协同机制
*   **左脑 (Rust + Wasm)**：
    *   **角色**：进化执行体。
    *   **职责**：负责高性能的本地操作（文件、进程）、承载被进化出来的能力（Wasm 插件）。
    *   **特性**：稳定、安全、原生性能。
*   **右脑**：
    *   **角色**：进化引擎与连接器。
    *   **职责**：负责复杂的 Prompt 工程、调用 LLM 生成修复代码、编译 Wasm 模块。
    *   **特性**：灵活、生态丰富、迭代快。
---
## 三、核心组件详解
### 3.1 模型网关系统
统一的大模型接入层，支持云端与本地模型切换。
```rust
// src-tauri/src/gateway/provider.rs
use async_trait::async_trait;
#[async_trait]
pub trait ModelProvider: Send + Sync {
    async fn generate(&self, prompt: String) -> Result<String, GatewayError>;
    // 支持流式输出
    async fn generate_stream(&self, prompt: String) -> Result<tokio::sync::mpsc::Receiver<String>, GatewayError>;
}
pub struct ModelGateway {
    providers: HashMap<String, Box<dyn ModelProvider>>,
    active_provider: String,
}
```
### 3.2 Wasm 运行时系统
负责模块的加载、实例化与热重载。
```rust
// src-tauri/src/core/module_loader.rs
pub struct ModuleLoader {
    store: wasmer::Store,
    loaded_modules: HashMap<String, ModuleInstance>,
}
impl ModuleLoader {
    /// 热重载模块
    pub fn reload_module(&mut self, wasm_path: &Path) -> Result<(), Error> {
        // 1. 备份旧状态
        // 2. 加载新 Wasm 文件
        // 3. 原子替换实例
        // 4. 恢复状态
        Ok(())
    }
}
```
---
## 四、模块系统设计
### 4.1 模块结构规范
模块存放在 `data/modules/` 目录下。
**module.json 规范**：
```json
{
  "name": "file-agent",
  "version": "0.1.0",
  "permissions": ["fs.read", "fs.write"],
  "entrypoint": "module.wasm"
}
```
### 4.2 模块生命周期
1.  **Created**: 放入 `modules/` 目录。
2.  **Loaded**: Rust 底座加载 `.wasm`。
3.  **Initialized**: 调用 Wasm 导出的 `init()` 函数。
4.  **Running**: 执行任务。
5.  **Evolved**: 被 AI 生成的新版本热替换。
---
## 五、自我进化机制
### 5.1 数字免疫系统流程
```
1. 错误发生
   └─> Wasm 模块执行 Panic
   
2. 错误捕获
   └─> Rust 底座捕获错误堆栈，保存到 data/patches/error_logs
   
3. 右脑分析
   └─> Node.js Sidecar 接收错误信息
   └─> 构造反思 Prompt，调用 LLM 分析根因
   
4. 代码生成
   └─> LLM 生成修复后的 Rust 代码
   └─> Sidecar 调用 cargo 编译 -> new_module.wasm
   
5. 热加载
   └─> Rust 底座扫描安全风险
   └─> 原子替换内存中的模块实例
```
---
## 六、安全机制
采用**能力级安全控制**。
| 权限 | 风险等级 | 需要用户确认 |
|------|---------|-------------|
| `fs.read` | 低 | 否 |
| `fs.write` | 中 | 可选 |
| `process.exec` | 高 | 是 |
| `system.modify` | 极高 | 是 |
**恢复模式**：当检测到连续启动失败时，自动禁用所有第三方/自生成模块，进入安全模式。
---
## 七、数据架构
### 三层存储策略
| 路径 | 引擎 | 内容 | 理由 |
| :--- | :--- | :--- | :--- |
| `data/system.db` | **redb** | 系统元数据、配置 | 纯 Rust，ACID，极快 |
| `data/memory.db` | **LanceDB** | 向量记忆、知识库 | 支持向量搜索，本地存储 |
| `data/business.db`| **SQLite** | 任务记录、日志 | 结构化强的事务数据 |
---
## 八、前端架构
### 8.1 技术栈
*   **框架**: Next.js 16 (App Router)
*   **UI 库**: shadcn/ui (基于 Radix UI + Tailwind CSS)
*   **状态管理**: Zustand
*   **包管理**: pnpm
*   **构建目标**: 静态导出，适配 Tauri
### 8.2 关键配置
Next.js 必须配置为静态导出模式，以便 Tauri 加载本地 HTML 文件。
```javascript
// apps/web/next.config.mjs
const nextConfig = {
  output: 'export', // 关键：启用静态导出
  images: { unoptimized: true }, // 静态导出需禁置图片优化
  trailingSlash: true,
}
```
---
## 九、项目目录结构
```
/
├── apps/
│   └── web/                # Next.js 16 前端子项目
│       ├── app/            # App Router 目录
│       ├── components/     # 业务组件
│       ├── hooks/          # 自定义 hooks
│       ├── lib/            # 工具库
│       ├── package.json
│       ├── next.config.mjs
│       └── tsconfig.json
├── packages/               # 共享包
│   ├── eslint-config/      # ESLint 配置集合
│   ├── typescript-config/  # tsconfig 模板
│   └── ui/                 # shadcn/ui 组件库
├── docs/                   # 文档
│   └── develop.md
├── package.json            # workspace 根依赖
├── pnpm-workspace.yaml     # pnpm 工作区配置
├── turbo.json              # turborepo 配置
├── tsconfig.json           # 根 tsconfig
└── README.md
```

> **提示**: 如果后续加入 Rust/Tauri 底座，会在根目录新增 `src-tauri/`，并通过 pnpm script 触发构建。
---
## 十、开发路线图
### Phase 1: 骨架搭建 (Week 1-3) ✅ 已完成
- [x] 初始化 Tauri 项目。
- [x] 初始化 Next.js + shadcn/ui 项目。
- [x] 配置 Next.js 静态导出并与 Tauri 集成。
- [x] 实现基础 IPC 通信。
### Phase 2: 核心功能 (Week 4-8) ✅ 已完成
- [x] 实现 Wasm 加载器 (`core/module_loader.rs`)
- [x] 实现模型网关 (`gateway/provider.rs`)
- [x] 实现权限系统 (`security/mod.rs`)
- [x] 实现错误日志系统 (`core/error_logger.rs`)
- [x] 创建 CLI 助手 (`cli.rs`)
- [x] 前端模块管理界面
- [x] 前端权限控制界面
- [x] 集成 Tauri IPC commands
- [x] 实现 Node.js Sidecar LLM 集成
- [x] 模块版本管理
- [x] 错误分析与统计
- [x] 模块市场
- [x] 代码编辑器
- [x] 模块调试器
- [x] 性能基准测试
### Phase 3: 进化闭环 (Week 9-12) ✅ 已完成
- [x] 错误捕获与日志记录
- [x] Sidecar 进程管理
- [x] 完整的错误捕获与 Sidecar 调用链路
- [x] LLM 代码生成逻辑 (WAT/Wasm 生成)
- [x] Wasm 编译并热重载完整流程
- [x] 演示完整的自我修复流程
- [x] EvolutionEngine 进化引擎
- [x] 自我修复演示页面
- [x] 向量记忆系统 (VectorMemory)
- [x] 知识库管理
### Phase 4: 发布 (Week 13-16) ✅ 已完成
- [x] UI 完善与集成
- [x] 多平台打包 (macOS/Linux/Windows)
- [x] 文档完善及示例代码
- [x] 自动更新机制
- [x] 系统托盘
- [x] 本地 LLM 支持 (Ollama/LM Studio)
- [x] 多语言国际化 (en/zh-CN/ja/ko)
### Phase 5: 增强功能 (未来规划)
- [ ] 云端模型支持 (OpenAI/Anthropic/Google)
- [ ] 插件系统扩展
- [ ] 团队协作功能
- [ ] 远程部署支持
- [ ] 移动端适配
- [ ] 性能优化与内存管理
- [ ] 安全审计日志
- [ ] 自动化测试覆盖
---
## 十一、技术栈详解
### 11.1 Rust 核心依赖
```toml
[dependencies]
tauri = { version = "1.5", features = ["shell-sidecar", "fs-all"] }
tokio = { version = "1.0", features = ["full"] }
serde = { version = "1.0", features = ["derive"] }
wasmer = "4.2" # Wasm 运行时
redb = "2.0"   # 嵌入式 KV 数据库
reqwest = "0.11"
```
### 11.2 前端依赖
```json
{
  "dependencies": {
    "next": "16.x",
    "react": "^18",
    "@tauri-apps/api": "^1.5.0",
    "zustand": "^4.5.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.0",
    "lucide-react": "^0.312.0"
  },
  "devDependencies": {
    "typescript": "^5",
    "tailwindcss": "^3.4.0",
    "pnpm": "^8.0.0"
  }
}
```
---
## 十二、配置文件规范
### 12.1 Tauri 配置 (`src-tauri/tauri.conf.json`)
> *此文件仅在项目添加 Rust/Tauri 底座时存在。*
指向 Next.js 的构建入口和输出目录。
```json
{
  "build": {
    "beforeBuildCommand": "pnpm build",
    "beforeDevCommand": "pnpm dev",
    "devPath": "http://localhost:3000",
    "distDir": "../apps/web/out" 
  },
  "tauri": {
    "bundle": {
      "identifier": "com.opencrab.app"
    },
    "allowlist": {
      "fs": { "all": true, "scope": ["$HOME/**"] },
      "shell": { "all": true, "sidecar": true }
    }
  }
}
```
---
## 十三、给 AI 的开发指令
如果你是 AI 开发助手，请严格按照以下步骤初始化项目：
> 📁 **目录说明**：所有开发相关文档请存放在 `docs/`，例如本文件、架构图、模块规范、测试指南等。### 步骤 1: 创建项目结构
```bash
mkdir OpenCrab && cd OpenCrab
mkdir -p apps/web packages/ui packages/eslint-config packages/typescript-config docs
```
### 步骤 2: 初始化前端 (Next.js + shadcn/ui)
```bash
cd apps/web
# 初始化 Next.js (指定 pnpm)
pnpm create next-app@latest . --typescript --tailwind --app --src-dir=false --import-alias="@/*"
# 安装 shadcn/ui
pnpm dlx shadcn-ui@latest init
# 安装 Tauri API
pnpm add @tauri-apps/api zustand
```
### 步骤 3: 配置 Next.js 静态导出
修改 `apps/web/next.config.mjs`，添加 `output: 'export'` 和 `images: { unoptimized: true }`。

> ⚙️ 本地开发环境需要 `.env.local`（或类似）声明 API keys、模型配置等；样例可在 `docs/env.example` 中维护。### 步骤 4: 初始化 Tauri (Rust)
在项目根目录 `OpenCrab/` 下执行：
```bash
cargo tauri init
# 配置时，Web UI 路径指向 apps/web/out
```

> 💡 路径、环境变量及构建脚本可以定义于 monorepo 根的 `package.json` 中，例如：
> ```json
> "scripts": {
>   "dev:web": "pnpm --filter apps/web dev",
>   "build:web": "pnpm --filter apps/web build",
>   "tauri:dev": "cd src-tauri && cargo tauri dev"
> }
> ```
### 步骤 5: 实现核心代码
1.  在 `src-tauri/src/core`（如果后续添加 Rust 底座）实现 Wasm 加载器。
2.  前端在 `apps/web/app/page.tsx` 使用 shadcn/ui 组件构建界面。
3.  在 `packages/ui` 中编写可复用组件。
4.  （可选）在 `src-node/src/evolver.ts` 实现右脑进化引擎逻辑。

> 🔁 **同步开发与文档**：每次添加新功能或修改架构，先更新 `docs/develop.md`，然后再实现代码，保持文档和实现一致。

## 十四、团队协作与开发规范
本节归纳了一些日常开发流程和协作规范，确保项目代码与文档保持长期一致。

### 14.1 环境与配置
* 使用 `.env.example`（放在 `docs/`）记录必需环境变量。
* 本地运行需 `pnpm install` 后执行 `pnpm dev:web`（或其它脚本）。
* 安装全局依赖时优先使用工作区 `pnpm` 方案：`pnpm add -w <pkg>`。
* 建议 Node.js >=18，Rust 使用 stable 版本。

### 14.2 测试与质量控制
* 前端使用 `vitest`（或类似）做单元/组件测试，测试代码放在对应包下。
* E2E 可使用 `playwright`，脚本置于 `apps/web/e2e`。
* ESLint/Prettier 规范由 `packages/eslint-config` 提供，git 提交前会自动执行格式化。
* CI 配置（例如 GitHub Actions）运行 `pnpm lint && pnpm test`，并对 PR 强制检查。

### 14.3 文档同步策略
* 所有设计变更（架构、数据模型、API、模块规范）必须写入 `docs/`。
* 新增文档文件请以功能/模块命名，并在目录顶部 `[TOC]` 更新。
* 文档变更与代码应放在同一 PR 下，标题格式 `docs: <简要说明>`。

### 14.4 版本与发布流程
* 使用 `pnpm version` 在 workspace 根统一 bump 版本号。
* 发布前更新 `CHANGELOG.md`（可借助 `conventional-changelog`）。
* 对于 `packages/ui` 等独立包，可单独发布至 npm，遵循 workspace 检出逻辑。

### 14.5 贡献指南
* 提交 PR 前请先与负责人或 issue 讨论设计方案。
* 使用 `git cz` 或符合规范的 commit message（`feat:`, `fix:`, `docs:` 等）。
* 新人请先阅读 `docs/contributing.md`（新文件可添加）。

---
**文档结束**
**文档结束**
