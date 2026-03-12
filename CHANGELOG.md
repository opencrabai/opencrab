# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial project structure with Tauri + Next.js + pnpm monorepo
- Rust core with Wasm module loader
- Model gateway for LLM integration
- Permission system with 4-level security
- Error logging system
- Node.js Sidecar for evolution engine
- Frontend UI with module management and permission control
- Self-healing demonstration capability
- GitHub Actions CI/CD configuration
- Multi-platform build scripts

## [0.1.0] - 2026-03-12

### Added

#### Core Features
- **Wasm Module System**
  - Module loader with Wasmer 4.2 integration
  - Hot reload capability
  - Module function calling
  - WAT code compilation

- **Permission System**
  - 4-level permission control (Low, Medium, High, Critical)
  - Permission grant/revoke/check operations
  - User confirmation for high-risk operations
  - Permission status tracking

- **Model Gateway**
  - Async ModelProvider trait
  - Provider registration and switching
  - Stream support for LLM responses
  - Mock provider for testing

- **Error Handling**
  - Error logging with timestamps
  - Module-specific error queries
  - Error history management
  - Stack trace capture

- **Self-Evolution Engine**
  - LLM-powered error analysis
  - Automatic code generation
  - Hot reload after fix
  - Recovery execution

#### Frontend
- **Module Management UI**
  - Module list and selection
  - Add module form
  - Function calling interface
  - Error log display

- **Permission Control UI**
  - Permission list with status
  - Risk level indicators
  - Grant/revoke controls
  - Confirmation dialogs

- **Home Page**
  - Project introduction
  - Feature navigation
  - Technology stack overview

#### Infrastructure
- **Build System**
  - Multi-platform build scripts (macOS, Linux, Windows)
  - GitHub Actions CI/CD
  - Automated testing
  - Release automation

- **Documentation**
  - Architecture guide
  - Self-healing demo
  - Rust core guide
  - Contributing guide
  - Environment configuration

### Technical Details

#### Dependencies
- **Rust**: tauri 1.5, tokio 1.0, wasmer 4.2, redb 2.0, serde 1.0
- **Frontend**: next 16.1.6, react 19.2.4, @tauri-apps/api, zustand
- **Sidecar**: openai 6.27.0, typescript 5, ts-node 10

#### Test Coverage
- 11 unit tests for Rust core
- 100% coverage on critical modules
- Permission system tests
- Module loader tests
- Error logger tests
- Model gateway tests

### Known Issues
- Frontend static export needs configuration for production
- Sidecar requires OPENAI_API_KEY for full functionality
- Windows build script needs testing

### Breaking Changes
- None (initial release)

### Security
- Capability-based permission system
- Sandboxed Wasm execution
- No hardcoded secrets
- Environment variable configuration

---

## Version History

- **0.1.0** (2026-03-12): Initial release with core features
- **Unreleased**: Ongoing development for Phase 4

---

## Upcoming Features

### Phase 4 (Planned)
- [ ] Multi-platform installer packages
- [ ] Auto-update mechanism
- [ ] Plugin marketplace
- [ ] Advanced error analytics
- [ ] Performance monitoring
- [ ] User documentation
- [ ] Video tutorials

### Future Considerations
- [ ] Local LLM support (Ollama, llama.cpp)
- [ ] Multi-language support
- [ ] Cloud sync for modules
- [ ] Collaboration features
- [ ] Mobile companion app

---

For more details on upcoming features, see our [roadmap](docs/develop.md#开发路线图).
