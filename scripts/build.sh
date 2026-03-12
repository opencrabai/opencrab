#!/bin/bash

# OpenCrab 多平台构建脚本
# 用于本地构建和测试

set -e

echo "🦀 OpenCrab Build Script"
echo "========================"

# 检测操作系统
OS="$(uname -s)"
case "${OS}" in
    Linux*)     MACHINE=Linux;;
    Darwin*)    MACHINE=Mac;;
    CYGWIN*)    MACHINE=Cygwin;;
    MINGW*)     MACHINE=MinGw;;
    *)          MACHINE="UNKNOWN:${OS}"
esac

echo "Detected OS: ${MACHINE}"

# 清理旧的构建产物
clean() {
    echo "🧹 Cleaning build artifacts..."
    rm -rf apps/web/out
    rm -rf apps/web/.next
    rm -rf src-tauri/target
    echo "✓ Clean completed"
}

# 安装依赖
install() {
    echo "📦 Installing dependencies..."
    pnpm install
    echo "✓ Dependencies installed"
}

# 构建前端
build_frontend() {
    echo "🎨 Building frontend..."
    pnpm build:web
    echo "✓ Frontend built"
}

# 构建 Tauri 应用
build_tauri() {
    echo "🦀 Building Tauri application..."
    cd src-tauri
    cargo build --release
    cd ..
    echo "✓ Tauri app built"
}

# 完整构建
build_all() {
    clean
    install
    build_frontend
    build_tauri
    echo "✅ Build completed successfully!"
}

# 开发模式
dev() {
    echo "🚀 Starting development environment..."
    cargo tauri dev
}

# 运行测试
test() {
    echo "🧪 Running tests..."
    cd src-tauri
    cargo test
    cd ..
    pnpm typecheck
    echo "✓ Tests passed"
}

# 打包发布版本
release() {
    echo "📦 Building release version..."
    build_all
    
    # 根据操作系统打包
    case "${MACHINE}" in
        Mac)
            echo "Building for macOS..."
            cd src-tauri
            cargo tauri build --target universal-apple-darwin
            cd ..
            ;;
        Linux)
            echo "Building for Linux..."
            cd src-tauri
            cargo tauri build
            cd ..
            ;;
        *)
            echo "Building for current platform..."
            cd src-tauri
            cargo tauri build
            cd ..
            ;;
    esac
    
    echo "✅ Release build completed!"
    echo "📁 Check src-tauri/target/release/bundle/ for installers"
}

# 显示帮助信息
help() {
    echo "Usage: $0 {clean|install|build-frontend|build-tauri|build-all|dev|test|release}"
    echo ""
    echo "Commands:"
    echo "  clean           - Clean build artifacts"
    echo "  install         - Install dependencies"
    echo "  build-frontend  - Build Next.js frontend"
    echo "  build-tauri     - Build Tauri application"
    echo "  build-all       - Full build (clean + install + build)"
    echo "  dev             - Start development environment"
    echo "  test            - Run all tests"
    echo "  release         - Build release version for distribution"
    echo ""
}

# 主入口
case "$1" in
    clean)
        clean
        ;;
    install)
        install
        ;;
    build-frontend)
        build_frontend
        ;;
    build-tauri)
        build_tauri
        ;;
    build-all)
        build_all
        ;;
    dev)
        dev
        ;;
    test)
        test
        ;;
    release)
        release
        ;;
    *)
        help
        ;;
esac
