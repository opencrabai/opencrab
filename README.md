# 🦀 OpenCrab

<div align="center">

**Self-Evolving AI Agent Runtime**

*一个具备自我修复和自我进化能力的智能体运行平台*

[![Build Status](https://img.shields.io/github/workflow/status/opencrab/opencrab/Build%20and%20Release?style=flat-square)](https://github.com/opencrab/opencrab/actions)
[![License](https://img.shields.io/badge/license-MIT-blue.svg?style=flat-square)](LICENSE)
[![Tauri](https://img.shields.io/badge/Tauri-1.5-blue?style=flat-square&logo=tauri)](https://tauri.app)
[![Rust](https://img.shields.io/badge/Rust-stable-orange?style=flat-square&logo=rust)](https://www.rust-lang.org)

[English](#english) | [中文文档](#中文文档)

</div>

---

## English

### 🎯 What is OpenCrab?

OpenCrab is not just another AI chat client. It's a **self-evolving AI agent runtime** that runs locally on your machine with the ability to:

- **Self-Perceive**: Capture errors and anomalies at runtime
- **Self-Heal**: Analyze errors using LLM and generate fix code
- **Self-Evolve**: Hot-reload new logic without restarting the application

### ✨ Key Features

- 🔥 **Hot Reload**: Update modules without restarting
- 🤖 **LLM-Powered Auto-Fix**: Automatic error analysis and code generation
- 🔒 **Capability-Based Security**: Fine-grained permission control
- ⚡ **WebAssembly Runtime**: Safe, sandboxed module execution
- 🎨 **Modern UI**: Built with Next.js 16 and shadcn/ui
- 🖥️ **Cross-Platform**: Works on macOS, Linux, and Windows

### 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                 User Interface Layer (Next.js)              │
│           Next.js 16 + shadcn/ui + Tailwind CSS            │
└─────────────────────────┬───────────────────────────────────┘
                          │ IPC (Webview -> Native)
┌─────────────────────────▼───────────────────────────────────┐
│                Rust Core - Operating System Kernel           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Model Gateway│  │Security Sandbox│ │ Wasm Runtime │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────┬───────────────────────────────────┘
                          │ Sidecar (IPC / Stdio)
┌─────────────────────────▼───────────────────────────────────┐
│             Agent Core - Dynamic Logic & Evolution Engine    │
│  ┌──────────────────┐       ┌──────────────────┐           │
│  │  Wasm Agents     │       │  Node.js Sidecar │           │
│  │  (Executor)      │       │  (Evolver)       │           │
│  └──────────────────┘       └──────────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

### 🚀 Quick Start

#### Prerequisites

- Node.js 20+
- Rust stable
- pnpm 9+

#### Installation

```bash
# Clone the repository
git clone https://github.com/opencrab/opencrab.git
cd opencrab

# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# Start development environment
cargo tauri dev
```

#### Build for Production

```bash
# Build release version
./scripts/build.sh release

# Or on Windows
scripts\build.bat release
```

### 📚 Documentation

- [Architecture Guide](docs/develop.md)
- [Self-Healing Demo](docs/SELF_HEALING_DEMO.md)
- [Rust Core Guide](docs/rust-core-guide.md)
- [Contributing](docs/contributing.md)

### 🧪 Testing

```bash
# Run Rust tests
cd src-tauri && cargo test

# Run type checking
pnpm typecheck

# Run linter
pnpm lint
```

### 📦 Project Structure

```
opencrab/
├── apps/web/              # Next.js frontend
├── src-tauri/             # Rust backend
├── src-node/              # Node.js Sidecar
├── packages/
│   ├── ui/                # Shared UI components
│   ├── eslint-config/     # ESLint configuration
│   └── typescript-config/ # TypeScript configuration
├── data/                  # Runtime data
│   └── modules/           # Wasm modules
├── docs/                  # Documentation
└── scripts/               # Build scripts
```

### 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](docs/contributing.md) for details.

### 📄 License

MIT License - see [LICENSE](LICENSE) for details.

---

## 中文文档

### 🎯 OpenCrab 是什么？

OpenCrab 不仅仅是一个 AI 聊天客户端，它是一个运行在用户本地电脑上的、具备**自我进化**和**自我修复**能力的智能体运行平台。

### ✨ 核心特性

- 🔥 **热重载**：无需重启即可更新模块
- 🤖 **LLM 驱动的自动修复**：自动分析错误并生成修复代码
- 🔒 **能力级安全控制**：细粒度的权限管理
- ⚡ **WebAssembly 运行时**：安全的沙箱模块执行
- 🎨 **现代化界面**：基于 Next.js 16 和 shadcn/ui
- 🖥️ **跨平台**：支持 macOS、Linux 和 Windows

### 🚀 快速开始

#### 环境要求

- Node.js 20+
- Rust stable
- pnpm 9+

#### 安装步骤

```bash
# 克隆仓库
git clone https://github.com/opencrab/opencrab.git
cd opencrab

# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件，添加你的 OPENAI_API_KEY

# 启动开发环境
cargo tauri dev
```

#### 生产构建

```bash
# 构建发布版本
./scripts/build.sh release

# 或者在 Windows 上
scripts\build.bat release
```

### 📚 文档

- [架构指南](docs/develop.md)
- [自我修复演示](docs/SELF_HEALING_DEMO.md)
- [Rust 核心指南](docs/rust-core-guide.md)
- [贡献指南](docs/contributing.md)

### 🧪 测试

```bash
# 运行 Rust 测试
cd src-tauri && cargo test

# 运行类型检查
pnpm typecheck

# 运行代码检查
pnpm lint
```

### 📦 项目结构

```
opencrab/
├── apps/web/              # Next.js 前端
├── src-tauri/             # Rust 后端
├── src-node/              # Node.js Sidecar
├── packages/
│   ├── ui/                # 共享 UI 组件
│   ├── eslint-config/     # ESLint 配置
│   └── typescript-config/ # TypeScript 配置
├── data/                  # 运行时数据
│   └── modules/           # Wasm 模块
├── docs/                  # 文档
└── scripts/               # 构建脚本
```

### 🤝 贡献

我们欢迎各种形式的贡献！请查看[贡献指南](docs/contributing.md)了解详情。

### 📄 许可证

MIT 许可证 - 详见 [LICENSE](LICENSE) 文件。

---

## 🙏 Acknowledgments

- [Tauri](https://tauri.app) - Cross-platform desktop apps
- [Next.js](https://nextjs.org) - React framework
- [shadcn/ui](https://ui.shadcn.com) - UI components
- [Wasmer](https://wasmer.io) - WebAssembly runtime
- [OpenAI](https://openai.com) - LLM API

---

<div align="center">
Made with ❤️ by the OpenCrab Team
</div>
