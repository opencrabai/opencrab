#!/bin/bash

# OpenCrab Icon Generator Script
# Generates all required icon formats from a source icon

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ICONS_DIR="${SCRIPT_DIR}/../src-tauri/icons"
SOURCE_ICON="${ICONS_DIR}/icon.png"

echo "🎨 OpenCrab Icon Generator"
echo "=========================="

if [ ! -f "$SOURCE_ICON" ]; then
    echo "❌ Source icon not found: $SOURCE_ICON"
    echo "Please place a high-resolution PNG icon (1024x1024 recommended) at: $SOURCE_ICON"
    exit 1
fi

# Check for required tools
check_command() {
    if ! command -v "$1" &> /dev/null; then
        echo "⚠️  $1 not found. Skipping $2 generation."
        return 1
    fi
    return 0
}

# Create icons directory if needed
mkdir -p "$ICONS_DIR"

# Generate PNG icons for various sizes
generate_png_icons() {
    echo "📦 Generating PNG icons..."
    
    if check_command convert "PNG icons"; then
        # Standard sizes
        convert "$SOURCE_ICON" -resize 32x32 "${ICONS_DIR}/32x32.png"
        convert "$SOURCE_ICON" -resize 128x128 "${ICONS_DIR}/128x128.png"
        convert "$SOURCE_ICON" -resize 256x256 "${ICONS_DIR}/128x128@2x.png"
        convert "$SOURCE_ICON" -resize 512x512 "${ICONS_DIR}/512x512.png"
        convert "$SOURCE_ICON" -resize 1024x1024 "${ICONS_DIR}/1024x1024.png"
        echo "✓ PNG icons generated"
    fi
}

# Generate macOS ICNS icon
generate_icns() {
    echo "🍎 Generating macOS ICNS icon..."
    
    if check_command iconutil "ICNS"; then
        # Create iconset directory
        ICONSET_DIR="${ICONS_DIR}/icon.iconset"
        mkdir -p "$ICONSET_DIR"
        
        # Generate all required sizes for ICNS
        convert "$SOURCE_ICON" -resize 16x16 "${ICONSET_DIR}/icon_16x16.png"
        convert "$SOURCE_ICON" -resize 32x32 "${ICONSET_DIR}/icon_16x16@2x.png"
        convert "$SOURCE_ICON" -resize 32x32 "${ICONSET_DIR}/icon_32x32.png"
        convert "$SOURCE_ICON" -resize 64x64 "${ICONSET_DIR}/icon_32x32@2x.png"
        convert "$SOURCE_ICON" -resize 128x128 "${ICONSET_DIR}/icon_128x128.png"
        convert "$SOURCE_ICON" -resize 256x256 "${ICONSET_DIR}/icon_128x128@2x.png"
        convert "$SOURCE_ICON" -resize 256x256 "${ICONSET_DIR}/icon_256x256.png"
        convert "$SOURCE_ICON" -resize 512x512 "${ICONSET_DIR}/icon_256x256@2x.png"
        convert "$SOURCE_ICON" -resize 512x512 "${ICONSET_DIR}/icon_512x512.png"
        convert "$SOURCE_ICON" -resize 1024x1024 "${ICONSET_DIR}/icon_512x512@2x.png"
        
        # Generate ICNS
        iconutil -c icns "$ICONSET_DIR" -o "${ICONS_DIR}/icon.icns"
        
        # Cleanup
        rm -rf "$ICONSET_DIR"
        echo "✓ ICNS icon generated"
    fi
}

# Generate Windows ICO icon
generate_ico() {
    echo "🪟 Generating Windows ICO icon..."
    
    if check_command convert "ICO"; then
        # Generate ICO with multiple sizes
        convert "$SOURCE_ICON" \
            \( -clone 0 -resize 16x16 \) \
            \( -clone 0 -resize 32x32 \) \
            \( -clone 0 -resize 48x48 \) \
            \( -clone 0 -resize 64x64 \) \
            \( -clone 0 -resize 128x128 \) \
            \( -clone 0 -resize 256x256 \) \
            -delete 0 \
            "${ICONS_DIR}/icon.ico"
        echo "✓ ICO icon generated"
    fi
}

# Generate Windows installer images
generate_installer_images() {
    echo "🖼️  Generating Windows installer images..."
    
    if check_command convert "installer images"; then
        # Header image (150x57 pixels recommended)
        convert "$SOURCE_ICON" -resize 150x57 -background white -gravity center -extent 150x57 "${ICONS_DIR}/header.bmp"
        
        # Sidebar image (164x314 pixels recommended)
        convert "$SOURCE_ICON" -resize 164x314 -background white -gravity center -extent 164x314 "${ICONS_DIR}/sidebar.bmp"
        
        echo "✓ Installer images generated"
    fi
}

# Generate Linux icons
generate_linux_icons() {
    echo "🐧 Generating Linux icons..."
    
    if check_command convert "Linux icons"; then
        # Standard Linux icon sizes
        mkdir -p "${ICONS_DIR}/hicolor/16x16/apps"
        mkdir -p "${ICONS_DIR}/hicolor/32x32/apps"
        mkdir -p "${ICONS_DIR}/hicolor/48x48/apps"
        mkdir -p "${ICONS_DIR}/hicolor/64x64/apps"
        mkdir -p "${ICONS_DIR}/hicolor/128x128/apps"
        mkdir -p "${ICONS_DIR}/hicolor/256x256/apps"
        mkdir -p "${ICONS_DIR}/hicolor/512x512/apps"
        mkdir -p "${ICONS_DIR}/hicolor/scalable/apps"
        
        convert "$SOURCE_ICON" -resize 16x16 "${ICONS_DIR}/hicolor/16x16/apps/opencrab.png"
        convert "$SOURCE_ICON" -resize 32x32 "${ICONS_DIR}/hicolor/32x32/apps/opencrab.png"
        convert "$SOURCE_ICON" -resize 48x48 "${ICONS_DIR}/hicolor/48x48/apps/opencrab.png"
        convert "$SOURCE_ICON" -resize 64x64 "${ICONS_DIR}/hicolor/64x64/apps/opencrab.png"
        convert "$SOURCE_ICON" -resize 128x128 "${ICONS_DIR}/hicolor/128x128/apps/opencrab.png"
        convert "$SOURCE_ICON" -resize 256x256 "${ICONS_DIR}/hicolor/256x256/apps/opencrab.png"
        convert "$SOURCE_ICON" -resize 512x512 "${ICONS_DIR}/hicolor/512x512/apps/opencrab.png"
        
        # Copy source as scalable (SVG would be better, but PNG works)
        cp "$SOURCE_ICON" "${ICONS_DIR}/hicolor/scalable/apps/opencrab.png"
        
        echo "✓ Linux icons generated"
    fi
}

# Main execution
echo "Source icon: $SOURCE_ICON"
echo "Output directory: $ICONS_DIR"
echo ""

generate_png_icons
generate_icns
generate_ico
generate_installer_images
generate_linux_icons

echo ""
echo "✅ Icon generation complete!"
echo ""
echo "Generated files:"
ls -la "$ICONS_DIR"
