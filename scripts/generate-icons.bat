@echo off
REM OpenCrab Icon Generator Script for Windows
REM Generates all required icon formats from a source icon

setlocal enabledelayedexpansion

set SCRIPT_DIR=%~dp0
set ICONS_DIR=%SCRIPT_DIR%..\src-tauri\icons
set SOURCE_ICON=%ICONS_DIR%\icon.png

echo ===================================
echo   OpenCrab Icon Generator
echo ===================================
echo.

if not exist "%SOURCE_ICON%" (
    echo ERROR: Source icon not found: %SOURCE_ICON%
    echo Please place a high-resolution PNG icon ^(1024x1024 recommended^) at: %SOURCE_ICON%
    exit /b 1
)

REM Check for ImageMagick
where convert >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo WARNING: ImageMagick not found. Please install ImageMagick to generate icons.
    echo Download from: https://imagemagick.org/script/download.php#windows
    exit /b 1
)

REM Create icons directory if needed
if not exist "%ICONS_DIR%" mkdir "%ICONS_DIR%"

echo Generating PNG icons...
convert "%SOURCE_ICON%" -resize 32x32 "%ICONS_DIR%\32x32.png"
convert "%SOURCE_ICON%" -resize 128x128 "%ICONS_DIR%\128x128.png"
convert "%SOURCE_ICON%" -resize 256x256 "%ICONS_DIR%\128x128@2x.png"
convert "%SOURCE_ICON%" -resize 512x512 "%ICONS_DIR%\512x512.png"
convert "%SOURCE_ICON%" -resize 1024x1024 "%ICONS_DIR%\1024x1024.png"
echo PNG icons generated.

echo Generating Windows ICO icon...
convert "%SOURCE_ICON%" ^
    ( -clone 0 -resize 16x16 ) ^
    ( -clone 0 -resize 32x32 ) ^
    ( -clone 0 -resize 48x48 ) ^
    ( -clone 0 -resize 64x64 ) ^
    ( -clone 0 -resize 128x128 ) ^
    ( -clone 0 -resize 256x256 ) ^
    -delete 0 ^
    "%ICONS_DIR%\icon.ico"
echo ICO icon generated.

echo Generating Windows installer images...
convert "%SOURCE_ICON%" -resize 150x57 -background white -gravity center -extent 150x57 "%ICONS_DIR%\header.bmp"
convert "%SOURCE_ICON%" -resize 164x314 -background white -gravity center -extent 164x314 "%ICONS_DIR%\sidebar.bmp"
echo Installer images generated.

echo.
echo ===================================
echo   Icon generation complete!
echo ===================================
echo.
echo Generated files:
dir /b "%ICONS_DIR%"

endlocal
