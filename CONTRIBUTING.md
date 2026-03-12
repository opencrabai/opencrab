# Contributing to OpenCrab

First off, thank you for considering contributing to OpenCrab! It's people like you that make OpenCrab such a great tool.

## 📜 Code of Conduct

This project and everyone participating in it is governed by the [OpenCrab Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code. Please report unacceptable behavior to conduct@opencrab.dev.

## 🤔 How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the issue list as you might find out that you don't need to create one. When you are creating a bug report, please include as many details as possible:

* **Use a clear and descriptive title**
* **Describe the exact steps to reproduce the problem**
* **Provide specific examples to demonstrate the steps**
* **Describe the behavior you observed after following the steps**
* **Explain which behavior you expected to see instead and why**
* **Include screenshots and animated GIFs** if possible
* **Include debug logs** from the console

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, include:

* **Use a clear and descriptive title**
* **Provide a step-by-step description of the suggested enhancement**
* **Provide specific examples to demonstrate the steps**
* **Describe the current behavior** and explain which behavior you expected to see instead
* **Explain why this enhancement would be useful**

### Pull Requests

* Fill in the required template
* Do not include issue numbers in the PR title
* Include screenshots and animated GIFs in your pull request whenever possible
* Follow the Rust and TypeScript style guides
* Include thoughtfully-worded, well-structured tests
* Document new code based on the Documentation Style Guide
* End all files with a newline

## 🎨 Style Guides

### Git Commit Messages

* Use the present tense ("Add feature" not "Added feature")
* Use the imperative mood ("Move cursor to..." not "Moves cursor to...")
* Limit the first line to 72 characters or less
* Reference issues and pull requests liberally after the first line
* Consider starting the commit message with an applicable emoji:
  * 🎨 `:art:` when improving the format/structure of the code
  * 🐎 `:racehorse:` when improving performance
  * 🚱 `:non-potable_water:` when plugging memory leaks
  * 📝 `:memo:` when writing docs
  * 🐛 `:bug:` when fixing a bug
  * 🔥 `:fire:` when removing code or files
  * 💚 `:green_heart:` when fixing the CI build
  * ✅ `:white_check_mark:` when adding tests
  * 🔒 `:lock:` when dealing with security
  * ⬆️ `:arrow_up:` when upgrading dependencies
  * ⬇️ `:arrow_down:` when downgrading dependencies

### Rust Style Guide

* Follow the [Rust API Guidelines](https://rust-lang.github.io/api-guidelines/)
* Use `cargo fmt` to format your code
* Use `cargo clippy` to catch common mistakes
* Write documentation comments for public APIs
* Write unit tests for new functionality

### TypeScript Style Guide

* Use TypeScript for all new code
* Follow the [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html)
* Use `pnpm lint` to check your code
* Use `pnpm format` to format your code
* Write JSDoc comments for public APIs

### Documentation Style Guide

* Use [Markdown](https://daringfireball.net/projects/markdown) for documentation
* Reference functions, classes, and modules in backticks
* Include code examples when introducing new features
* Update the CHANGELOG.md for notable changes

## 🧪 Testing

### Rust Tests

```bash
cd src-tauri
cargo test
```

### Frontend Tests

```bash
pnpm test
```

### Integration Tests

```bash
./scripts/test.sh
```

## 📚 Documentation

* Update the README.md with details of changes to the interface
* Update the CHANGELOG.md with details of changes
* Update the docs/ directory with technical documentation
* Add JSDoc/Rustdoc comments to new code

## 🔧 Development Setup

### Prerequisites

* Node.js 20+
* Rust stable
* pnpm 9+

### Installation

```bash
git clone https://github.com/opencrab/opencrab.git
cd opencrab
pnpm install
```

### Development

```bash
# Start development environment
cargo tauri dev

# Run tests
pnpm test
cd src-tauri && cargo test

# Build
pnpm build
```

## 🐛 Debugging

### Rust Debugging

```bash
RUST_LOG=debug cargo tauri dev
```

### Frontend Debugging

Open Chrome DevTools in the Tauri window with `Ctrl+Shift+I` (Windows/Linux) or `Cmd+Option+I` (macOS).

## 📦 Release Process

1. Update version numbers in:
   - `package.json`
   - `src-tauri/Cargo.toml`
   - `src-tauri/tauri.conf.json`

2. Update `CHANGELOG.md`

3. Create a git tag:
   ```bash
   git tag -a v0.1.0 -m "Release version 0.1.0"
   git push origin v0.1.0
   ```

4. GitHub Actions will automatically build and release

## 🙏 Thank You!

Your contributions to OpenCrab are greatly appreciated. Every contribution, no matter how small, helps make the project better for everyone.

---

For more information, see the [Architecture Guide](docs/develop.md) and [Rust Core Guide](docs/rust-core-guide.md).
