@echo off
REM OpenCrab Windows Build Script

echo 🦀 OpenCrab Build Script
echo ========================

if "%1"=="" goto help
if "%1"=="clean" goto clean
if "%1"=="install" goto install
if "%1"=="build-frontend" goto build_frontend
if "%1"=="build-tauri" goto build_tauri
if "%1"=="build-all" goto build_all
if "%1"=="dev" goto dev
if "%1"=="test" goto test
if "%1"=="release" goto release
goto help

:clean
echo 🧹 Cleaning build artifacts...
if exist apps\web\out rmdir /s /q apps\web\out
if exist apps\web\.next rmdir /s /q apps\web\.next
if exist src-tauri\target rmdir /s /q src-tauri\target
echo ✓ Clean completed
goto end

:install
echo 📦 Installing dependencies...
call pnpm install
echo ✓ Dependencies installed
goto end

:build_frontend
echo 🎨 Building frontend...
call pnpm build:web
echo ✓ Frontend built
goto end

:build_tauri
echo 🦀 Building Tauri application...
cd src-tauri
call cargo build --release
cd ..
echo ✓ Tauri app built
goto end

:build_all
call :clean
call :install
call :build_frontend
call :build_tauri
echo ✅ Build completed successfully!
goto end

:dev
echo 🚀 Starting development environment...
call cargo tauri dev
goto end

:test
echo 🧪 Running tests...
cd src-tauri
call cargo test
cd ..
call pnpm typecheck
echo ✓ Tests passed
goto end

:release
echo 📦 Building release version...
call :build_all
echo Building for Windows...
cd src-tauri
call cargo tauri build
cd ..
echo ✅ Release build completed!
echo 📁 Check src-tauri\target\release\bundle\ for installers
goto end

:help
echo Usage: %0 {clean^|install^|build-frontend^|build-tauri^|build-all^|dev^|test^|release}
echo.
echo Commands:
echo   clean           - Clean build artifacts
echo   install         - Install dependencies
echo   build-frontend  - Build Next.js frontend
echo   build-tauri     - Build Tauri application
echo   build-all       - Full build (clean + install + build)
echo   dev             - Start development environment
echo   test            - Run all tests
echo   release         - Build release version for distribution
echo.
goto end

:end
