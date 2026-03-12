# OpenCrab API Reference

## Table of Contents

1. [Tauri IPC Commands](#tauri-ipc-commands)
2. [Frontend API](#frontend-api)
3. [Module API](#module-api)
4. [Sidecar Protocol](#sidecar-protocol)
5. [Configuration Schema](#configuration-schema)

---

## Tauri IPC Commands

All commands are invoked from the frontend using `invoke()` from `@tauri-apps/api/tauri`.

### Module Management

#### `load_module`

Load a WebAssembly module into the runtime.

```typescript
await invoke('load_module', { 
  name: 'calculator', 
  path: '/path/to/module.wasm' 
});
// Returns: "Module 'calculator' loaded successfully"
```

**Parameters:**
| Name | Type | Description |
|------|------|-------------|
| `name` | `string` | Unique module identifier |
| `path` | `string` | Absolute path to .wasm or .wat file |

**Returns:** `string` - Success message

**Throws:** `string` - Error message

---

#### `unload_module`

Unload a module from the runtime.

```typescript
await invoke('unload_module', { name: 'calculator' });
// Returns: "Module 'calculator' unloaded successfully"
```

**Parameters:**
| Name | Type | Description |
|------|------|-------------|
| `name` | `string` | Module identifier |

**Returns:** `string` - Success message

---

#### `call_module`

Execute a function in a loaded module.

```typescript
const result = await invoke('call_module', { 
  module: 'calculator', 
  function: 'add' 
});
// Returns: "Function 'add' in module 'calculator' called successfully"
```

**Parameters:**
| Name | Type | Description |
|------|------|-------------|
| `module` | `string` | Module identifier |
| `function` | `string` | Function name to call |

**Returns:** `string` - Execution result or auto-fix message

**Note:** If execution fails, auto-healing is triggered automatically.

---

#### `list_modules`

Get list of loaded modules.

```typescript
const modules = await invoke<string[]>('list_modules');
// Returns: ["calculator", "string_utils", "array_utils"]
```

**Returns:** `string[]` - Array of module names

---

### Permission Management

#### `get_permission_status`

Check status of a permission.

```typescript
const status = await invoke('get_permission_status', { 
  permission: 'FsRead' 
});
// Returns: "GRANTED" | "DENIED" | "NEEDS_APPROVAL"
```

**Parameters:**
| Name | Type | Description |
|------|------|-------------|
| `permission` | `string` | Permission identifier |

**Returns:** `string` - Permission status

---

#### `grant_permission`

Grant a permission.

```typescript
await invoke('grant_permission', { permission: 'FsRead' });
```

---

#### `revoke_permission`

Revoke a permission.

```typescript
await invoke('revoke_permission', { permission: 'FsRead' });
```

---

### Error Management

#### `get_error_logs`

Retrieve error logs.

```typescript
const logs = await invoke<string[]>('get_error_logs', { 
  module: 'calculator' // optional filter
});
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `module` | `string` | No | Filter by module name |

**Returns:** `string[]` - Array of log entries

---

#### `clear_error_logs`

Clear all error logs.

```typescript
await invoke('clear_error_logs');
```

---

#### `get_error_statistics`

Get error statistics and analytics.

```typescript
interface ErrorStatistics {
  total_errors: number;
  errors_by_type: Record<string, number>;
  errors_by_module: Record<string, number>;
  errors_last_24h: number;
  errors_last_7d: number;
  most_common_errors: CommonError[];
  error_trend: DailyErrorCount[];
  self_healing_success_rate: number;
  self_healing_attempts: number;
  self_healing_successes: number;
}

const stats = await invoke<ErrorStatistics>('get_error_statistics');
```

---

### Self-Healing

#### `trigger_self_healing`

Manually trigger self-healing for an error.

```typescript
const result = await invoke('trigger_self_healing', {
  module: 'calculator',
  error: 'Division by zero in function divide'
});
```

**Parameters:**
| Name | Type | Description |
|------|------|-------------|
| `module` | `string` | Module with error |
| `error` | `string` | Error description |

**Returns:** `string` - Analysis and suggested fixes

---

### Version Management

#### `register_module_version`

Register a new module version.

```typescript
await invoke('register_module_version', {
  name: 'calculator',
  path: '/path/to/module.wasm',
  description: 'Fixed division bug'
});
```

**Parameters:**
| Name | Type | Required | Description |
|------|------|----------|-------------|
| `name` | `string` | Yes | Module name |
| `path` | `string` | Yes | Path to module file |
| `description` | `string` | No | Version description |

---

#### `list_module_versions`

List all versions of a module.

```typescript
interface ModuleVersion {
  version: string;
  timestamp: string;
  path: string;
  description?: string;
  checksum: string;
}

const versions = await invoke<ModuleVersion[]>('list_module_versions', {
  name: 'calculator'
});
```

---

#### `rollback_module`

Rollback to a previous version.

```typescript
await invoke('rollback_module', {
  name: 'calculator',
  version: '1.2.0'
});
```

---

### System Information

#### `get_system_info`

Get system information.

```typescript
interface SystemInfo {
  version: string;
  platform: string;
  modulesLoaded: number;
  uptime: number;
}

const info = await invoke<SystemInfo>('get_system_info');
```

---

### Updates

#### `check_for_updates`

Check for available updates.

```typescript
interface UpdateInfo {
  version: string;
  current_version: string;
  release_date?: string;
  release_notes?: string;
  download_url?: string;
  file_size?: number;
}

const update = await invoke<UpdateInfo | null>('check_for_updates');
```

**Returns:** `UpdateInfo | null` - Update info if available, null otherwise

---

#### `get_update_status`

Get current update status.

```typescript
interface UpdateStatus {
  checking: boolean;
  available: boolean;
  downloading: boolean;
  downloaded: boolean;
  error?: string;
  update_info?: UpdateInfo;
  progress: number;
}

const status = await invoke<UpdateStatus>('get_update_status');
```

---

#### `download_update`

Download the available update.

```typescript
const path = await invoke<string>('download_update');
// Returns: "Update downloaded to: /tmp/opencrab-1.2.0.dmg"
```

---

#### `install_update`

Install a downloaded update.

```typescript
await invoke('install_update', { 
  updateFile: '/tmp/opencrab-1.2.0.dmg' 
});
```

**Note:** This will restart the application.

---

### Notifications

#### `show_notification`

Show a system notification.

```typescript
await invoke('show_notification', {
  title: 'Update Available',
  body: 'Version 1.2.0 is ready to install'
});
```

---

### System Tray

#### `get_tray_menu`

Get current tray menu items.

```typescript
interface TrayMenuItem {
  type: 'item' | 'separator' | 'submenu';
  id?: string;
  label?: string;
  enabled?: boolean;
  children?: TrayMenuItem[];
}

const menu = await invoke<TrayMenuItem[]>('get_tray_menu');
```

---

#### `handle_tray_click`

Handle tray menu item click.

```typescript
await invoke('handle_tray_click', { id: 'show' });
```

---

## Frontend API

### TauriAPI Class

Located in `apps/web/lib/tauri.ts`.

```typescript
import { tauriApi } from '@/lib/tauri';

// Module operations
await tauriApi.loadModule('name', '/path/to/module.wasm');
await tauriApi.unloadModule('name');
await tauriApi.callModule('name', 'functionName');
const modules = await tauriApi.listModules();

// Permission operations
await tauriApi.grantPermission('FsRead');
await tauriApi.revokePermission('FsRead');
const status = await tauriApi.getPermissionStatus('FsRead');

// Error operations
const logs = await tauriApi.getErrorLogs('moduleName');
await tauriApi.clearErrorLogs();
const stats = await tauriApi.getErrorStatistics();

// Self-healing
const result = await tauriApi.triggerSelfHealing('module', 'error');

// System
const info = await tauriApi.getSystemInfo();

// Updates
const update = await tauriApi.checkForUpdates();
const status = await tauriApi.getUpdateStatus();
await tauriApi.downloadUpdate();
await tauriApi.installUpdate('/path/to/update');

// Check if running in Tauri
if (tauriApi.isTauri()) {
  // Use Tauri APIs
}
```

---

## Module API

### WebAssembly Module Structure

Modules must export functions following this pattern:

```wat
(module
  ;; Export functions
  (func (export "add") (param i32 i32) (result i32)
    local.get 0
    local.get 1
    i32.add)
  
  ;; Memory (optional)
  (memory (export "memory") 1)
)
```

### Supported Types

| WAT Type | TypeScript |
|----------|------------|
| `i32` | `number` |
| `i64` | `bigint` |
| `f32` | `number` |
| `f64` | `number` |

### Module Manifest

Optional `module.json` alongside the module:

```json
{
  "name": "calculator",
  "version": "1.0.0",
  "description": "Basic math operations",
  "author": "OpenCrab Team",
  "permissions": ["FsRead"],
  "dependencies": ["string_utils"],
  "exports": {
    "add": {
      "params": ["i32", "i32"],
      "returns": "i32",
      "description": "Add two numbers"
    }
  }
}
```

---

## Sidecar Protocol

### Communication

The Node.js sidecar communicates via stdio:

```
[Parent Process] <--stdin/stdout--> [Sidecar Process]
```

### Message Format

All messages are JSON, newline-delimited:

```json
{"type":"error","data":{...}}\n
```

### Error Report Format

```typescript
interface ErrorInfo {
  module_name: string;
  error_type: string;
  message: string;
  stack_trace?: string;
}
```

### Fix Result Format

```typescript
interface FixResult {
  success: boolean;
  analysis: {
    root_cause: string;
    error_type: string;
    suggested_fixes: string[];
  };
  fix?: {
    success: boolean;
    code: string;  // WAT code
    description: string;
  };
  error?: string;
}
```

---

## Configuration Schema

### Application Config (`config.toml`)

```toml
version = "1.0.0"

[general]
language = "en"
theme = "light"
auto_update = true
check_updates_on_startup = true
telemetry_enabled = false

[modules]
auto_reload = true
max_loaded_modules = 100
module_search_paths = ["./data/modules"]
default_permissions = ["FsRead"]
hot_reload_enabled = true
hot_reload_debounce_ms = 500

[security]
strict_mode = false
confirm_high_risk = true
confirm_critical_risk = true
audit_enabled = true
audit_log_path = "./data/logs/audit.log"
max_audit_entries = 10000

[logging]
level = "info"
file_enabled = true
console_enabled = true
log_dir = "./data/logs"
max_file_size_mb = 10
max_files = 5
format = "json"

[performance]
monitoring_enabled = true
snapshot_interval_seconds = 60
max_snapshots = 1000
metrics_retention_days = 30

[sidecar]
enabled = true
auto_spawn = true
sidecar_path = "./src-node/index.ts"
restart_on_failure = true
max_restart_attempts = 3
restart_delay_ms = 1000
```

---

## REST API (Internal)

OpenCrab provides internal REST endpoints for the frontend:

### `POST /api/compile`

Compile WAT to WASM.

```typescript
// Request
{
  "code": "(module (func (export \"add\") ...))"
}

// Response
{
  "success": true,
  "wasm": "AGFzbQ...", // Base64 encoded
  "exports": ["add"]
}
```

### `POST /api/benchmark`

Run a benchmark.

```typescript
// Request
{
  "module": "calculator",
  "function": "add",
  "iterations": 1000
}

// Response
{
  "iterations": 1000,
  "totalMs": 15.5,
  "avgMs": 0.0155,
  "minMs": 0.01,
  "maxMs": 0.05,
  "p50": 0.015,
  "p95": 0.02,
  "p99": 0.03
}
```

### `GET /api/logs`

Get paginated logs.

```typescript
// Query params: ?page=1&limit=100&level=error

// Response
{
  "logs": [...],
  "total": 500,
  "page": 1,
  "limit": 100
}
```

### `GET /api/market`

List available modules in market.

```typescript
// Response
{
  "modules": [
    {
      "id": "calculator",
      "name": "Calculator",
      "version": "1.0.0",
      "description": "Basic math operations",
      "downloads": 1000,
      "rating": 4.5
    }
  ]
}
```

### `POST /api/market/:id/install`

Install a module from market.

```typescript
// Response
{
  "success": true,
  "installedPath": "/data/modules/calculator.wasm"
}
```

---

## Events

The frontend can listen to events from the backend:

```typescript
import { listen } from '@tauri-apps/api/event';

// Navigate event from tray
listen('navigate', (event) => {
  const path = event.payload as string;
  router.push(path);
});

// Module reload event
listen('module-reload', (event) => {
  const { name, success } = event.payload;
  // Handle reload notification
});

// Update available event
listen('update-available', (event) => {
  const updateInfo = event.payload;
  // Show update notification
});
```

### Available Events

| Event | Payload | Description |
|-------|---------|-------------|
| `navigate` | `string` | Navigation path |
| `module-reload` | `{ name, success }` | Module reloaded |
| `update-available` | `UpdateInfo` | Update found |
| `error-occurred` | `ErrorInfo` | Error detected |
| `healing-complete` | `FixResult` | Self-healing done |
