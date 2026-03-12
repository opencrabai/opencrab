# OpenCrab User Guide

## Table of Contents

1. [Getting Started](#getting-started)
2. [Interface Overview](#interface-overview)
3. [Module Management](#module-management)
4. [Permissions System](#permissions-system)
5. [Self-Healing Features](#self-healing-features)
6. [Performance Monitoring](#performance-monitoring)
7. [Settings](#settings)
8. [Updates](#updates)
9. [Troubleshooting](#troubleshooting)

---

## Getting Started

### System Requirements

- **macOS**: 10.13 (High Sierra) or later
- **Windows**: Windows 10 or later
- **Linux**: Ubuntu 18.04+, Debian 10+, or compatible distributions

### Installation

1. Download the installer for your platform from the [Releases](https://github.com/opencrab/opencrab/releases) page
2. Run the installer and follow the prompts
3. Launch OpenCrab from your applications menu

### First Launch

On first launch, OpenCrab will:
1. Create necessary directories in your user data folder
2. Load default sample modules
3. Initialize the security sandbox
4. Check for updates (if enabled)

---

## Interface Overview

### Main Navigation

OpenCrab features a sidebar navigation with the following sections:

| Section | Description |
|---------|-------------|
| **Home** | Dashboard with system overview |
| **Modules** | Manage loaded Wasm modules |
| **Market** | Browse and install community modules |
| **Editor** | Write and compile WAT code |
| **Debug** | Debug modules with breakpoints |
| **Benchmark** | Performance testing tools |
| **Logs** | View application and error logs |
| **Analytics** | Error statistics and trends |
| **Permissions** | Manage module permissions |
| **Chat** | Interact with AI assistant |
| **Updates** | Check and install updates |
| **Settings** | Configure application |

### System Tray

OpenCrab runs in the system tray for quick access:
- **Left-click**: Show/hide main window
- **Right-click**: Quick actions menu
  - Show Window
  - Modules
  - View Logs
  - Settings
  - Quit

---

## Module Management

### Loading Modules

1. Navigate to **Modules** section
2. Click **Load Module**
3. Select a `.wat` or `.wasm` file
4. The module will be loaded into the sandbox

### Module Information

Each module displays:
- Name and version
- Load time
- Memory usage
- Function exports
- Permission status

### Hot Reload

OpenCrab supports hot reloading:
1. Edit your module source code
2. Click **Reload** in the module card
3. The module updates without restarting

### Module Versions

Track and manage module versions:
- View all registered versions
- Rollback to previous versions
- Compare version differences

---

## Permissions System

### Permission Levels

| Level | Description | Examples |
|-------|-------------|----------|
| **Low** | Minimal risk | Read own data |
| **Medium** | Moderate risk | Read user files |
| **High** | Significant risk | Write files, network access |
| **Critical** | Maximum risk | Execute commands, system access |

### Granting Permissions

1. Navigate to **Permissions** section
2. Find the permission you want to grant
3. Click **Grant**
4. Confirm the action

### Revoking Permissions

1. Navigate to **Permissions** section
2. Find the permission you want to revoke
3. Click **Revoke**

### Security Best Practices

- Only grant permissions you understand
- Review permissions regularly
- Use the principle of least privilege
- Monitor the audit log for suspicious activity

---

## Self-Healing Features

### Automatic Error Detection

OpenCrab automatically detects:
- Runtime errors in modules
- Memory access violations
- Permission denials
- Timeout conditions

### Self-Healing Process

When an error occurs:

1. **Detection**: Error is captured with full context
2. **Analysis**: LLM analyzes the error and root cause
3. **Generation**: Fix code is generated
4. **Application**: Fix is applied via hot reload
5. **Verification**: System verifies the fix works

### Triggering Manual Self-Healing

1. Navigate to **Analytics** section
2. Find the error you want to fix
3. Click **Trigger Self-Healing**
4. Review the generated fix
5. Apply or reject the fix

### Self-Healing Statistics

View in **Analytics** section:
- Total healing attempts
- Success rate
- Common error patterns
- Healing history

---

## Performance Monitoring

### Real-time Metrics

Monitor in **Monitor** section:
- CPU usage
- Memory consumption
- Module execution times
- Error rates

### Snapshots

Performance snapshots are taken periodically:
- View historical performance
- Compare time periods
- Export data for analysis

### Benchmarks

Run performance benchmarks:
1. Navigate to **Benchmark** section
2. Select module and function
3. Configure iterations
4. Click **Run Benchmark**
5. View results with percentiles

---

## Settings

### General Settings

- **Language**: Interface language
- **Theme**: Light or dark mode
- **Auto-update**: Automatic update checking
- **Telemetry**: Anonymous usage data

### Module Settings

- **Auto-reload**: Reload modules on file change
- **Max loaded modules**: Memory limit
- **Search paths**: Where to find modules
- **Default permissions**: Permissions for new modules

### Security Settings

- **Strict mode**: Enhanced security checks
- **Confirm high-risk**: Prompt for high-risk permissions
- **Audit logging**: Record security events

### Logging Settings

- **Log level**: Debug, Info, Warn, Error
- **File logging**: Save logs to disk
- **Console logging**: Print to terminal
- **Retention**: How long to keep logs

---

## Updates

### Checking for Updates

1. Navigate to **Updates** section
2. Click **Check for Updates**
3. If available, review release notes
4. Download and install

### Automatic Updates

Enable in Settings:
- Check on startup
- Download automatically
- Install on exit

### Update Channels

- **Stable**: Production releases
- **Beta**: Pre-release versions (opt-in)

---

## Troubleshooting

### Common Issues

#### Module Won't Load

1. Check file format (`.wat` or `.wasm`)
2. Verify syntax with the Editor
3. Check permissions
4. View error logs

#### Self-Healing Not Working

1. Verify API key is configured
2. Check network connectivity
3. Review sidecar logs
4. Ensure LLM service is available

#### High Memory Usage

1. Reduce loaded modules
2. Clear old logs
3. Restart the application
4. Check for memory leaks in modules

#### Permission Denied Errors

1. Check current permission status
2. Grant required permissions
3. Review security settings
4. Check audit log

### Log Files

Find logs in:
- **macOS**: `~/Library/Application Support/io.opencrab.app/logs/`
- **Windows**: `%APPDATA%\io.opencrab.app\logs\`
- **Linux**: `~/.local/share/io.opencrab.app/logs/`

### Getting Help

1. Check the [Documentation](https://docs.opencrab.io)
2. Search [GitHub Issues](https://github.com/opencrab/opencrab/issues)
3. Join our [Discord](https://discord.gg/opencrab)
4. Create a new issue with logs attached

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + N` | New module |
| `Cmd/Ctrl + O` | Open module |
| `Cmd/Ctrl + S` | Save module |
| `Cmd/Ctrl + R` | Reload module |
| `Cmd/Ctrl + ,` | Open settings |
| `Cmd/Ctrl + Q` | Quit application |
| `F5` | Refresh view |
| `F12` | Open DevTools |

---

## Data Storage

OpenCrab stores data in:

| Type | Location |
|------|----------|
| **Config** | `{userData}/config/` |
| **Modules** | `{userData}/modules/` |
| **Logs** | `{userData}/logs/` |
| **Cache** | `{userData}/cache/` |
| **Versions** | `{userData}/versions/` |

---

## Security Considerations

### Sandboxed Execution

All modules run in a WebAssembly sandbox:
- No direct file system access
- No network access without permission
- Memory isolation
- CPU time limits

### Data Privacy

- All data stays on your machine
- No telemetry without consent
- API keys stored securely
- Logs may contain sensitive data

### Best Practices

1. Review modules before loading
2. Use minimal permissions
3. Keep software updated
4. Regular security audits
5. Backup important data
