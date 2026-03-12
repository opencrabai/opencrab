#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

mod core;
mod gateway;
mod security;
mod cli;
mod sidecar_manager;

use std::sync::{Arc, Mutex};
use tauri::State;
use cli::OpenCrabCli;
use sidecar_manager::{SidecarManager, ErrorInfo};
use std::path::PathBuf;
use core::version_manager::ModuleVersionManager;
use core::error_analyzer::{ErrorAnalyzer, ErrorAnalysis};
use core::updater::{AutoUpdater, UpdateInfo, UpdateStatus};
use core::tray::{SystemTrayManager, TrayNotification};
use core::knowledge::{KnowledgeBase, KnowledgeEntry, KnowledgeStats, KnowledgeCategory};
use gateway::local_llm::{LocalLLMConfig, LocalLLMProvider};
use gateway::provider::ModelProvider;
use serde::{Serialize, Deserialize};
use tauri::{Manager, SystemTray, SystemTrayMenu, SystemTrayMenuItem, CustomMenuItem};

pub struct AppState {
    cli: Arc<Mutex<OpenCrabCli>>,
    sidecar: Arc<Mutex<SidecarManager>>,
    version_manager: Arc<Mutex<ModuleVersionManager>>,
    error_analyzer: Arc<Mutex<ErrorAnalyzer>>,
    updater: Arc<tokio::sync::Mutex<AutoUpdater>>,
    tray: Arc<Mutex<SystemTrayManager>>,
    llm_config: Arc<Mutex<LocalLLMConfig>>,
    knowledge_base: Arc<Mutex<KnowledgeBase>>,
}

#[derive(Serialize)]
pub struct SystemInfo {
    version: String,
    platform: String,
    modules_loaded: usize,
    uptime: u64,
}

#[derive(Serialize)]
pub struct ErrorStatisticsResponse {
    total_errors: u64,
    errors_by_type: std::collections::HashMap<String, u64>,
    errors_by_module: std::collections::HashMap<String, u64>,
    errors_last_24h: u64,
    errors_last_7d: u64,
    most_common_errors: Vec<core::error_analyzer::CommonError>,
    error_trend: Vec<core::error_analyzer::DailyErrorCount>,
    self_healing_success_rate: f64,
    self_healing_attempts: u64,
    self_healing_successes: u64,
}

#[tauri::command]
fn load_module(
    name: String,
    path: String,
    state: State<AppState>,
) -> Result<String, String> {
    let mut cli = state.cli.lock().unwrap();
    match cli.load_module(&name, &PathBuf::from(&path)) {
        Ok(_) => Ok(format!("Module '{}' loaded successfully", name)),
        Err(e) => Err(format!("Failed to load module: {}", e)),
    }
}

#[tauri::command]
fn unload_module(
    name: String,
    state: State<AppState>,
) -> Result<String, String> {
    let mut cli = state.cli.lock().unwrap();
    match cli.unload_module(&name) {
        Ok(_) => Ok(format!("Module '{}' unloaded successfully", name)),
        Err(e) => Err(format!("Failed to unload module: {}", e)),
    }
}

#[tauri::command]
fn call_module(
    module: String,
    function: String,
    state: State<AppState>,
) -> Result<String, String> {
    let mut cli = state.cli.lock().unwrap();
    
    match cli.call_module(&module, &function) {
        Ok(_) => Ok(format!("Function '{}' in module '{}' called successfully", function, module)),
        Err(e) => {
            log::warn!("[IPC] Module call failed: {}. Attempting autofix...", e);
            
            let error_info = ErrorInfo::new(
                &module,
                "ModuleCallError",
                &format!("Failed to call {} in {}: {}", function, module, e),
            );

            let mut sidecar = state.sidecar.lock().unwrap();
            
            if !sidecar.is_running() {
                match sidecar.spawn() {
                    Ok(_) => log::info!("[IPC] Sidecar spawned"),
                    Err(e) => log::warn!("[IPC] Failed to spawn sidecar: {}", e),
                }
            }

            match sidecar.send_error(&error_info) {
                Ok(fix_result) => {
                    if fix_result.success {
                        log::info!("[IPC] Auto-fix generated successfully");
                        
                        if let Some(fix) = fix_result.fix.as_ref() {
                            if fix.success && !fix.code.is_empty() {
                                match cli.reload_from_wat(&module, &fix.code) {
                                    Ok(_) => {
                                        log::info!("[IPC] Module reloaded from generated WAT");
                                        
                                        match cli.call_module(&module, &function) {
                                            Ok(_) => {
                                                return Ok(format!(
                                                    "Function call failed, but auto-fix succeeded!\nAnalysis: {}\nRecovery: Module reloaded and function executed successfully",
                                                    fix_result.analysis.root_cause
                                                ));
                                            }
                                            Err(retry_err) => {
                                                log::warn!("[IPC] Function execution failed after hot-reload: {}", retry_err);
                                                return Ok(format!(
                                                    "Function call failed, auto-fix generated but retry failed.\nAnalysis: {}\nFix code generated but execution error: {}",
                                                    fix_result.analysis.root_cause,
                                                    retry_err
                                                ));
                                            }
                                        }
                                    }
                                    Err(reload_err) => {
                                        log::error!("[IPC] Failed to reload module from WAT: {}", reload_err);
                                        return Ok(format!(
                                            "Function call failed, auto-fix generated but reload failed.\nAnalysis: {}\nReload error: {}",
                                            fix_result.analysis.root_cause,
                                            reload_err
                                        ));
                                    }
                                }
                            }
                        }

                        Ok(format!(
                            "Module execution failed, but auto-fix analysis generated.\nAnalysis: {}\nSuggested fixes: {}",
                            fix_result.analysis.root_cause,
                            fix_result.analysis.suggested_fixes.join(", ")
                        ))
                    } else {
                        Err(format!("Module call failed and auto-fix failed: {}", 
                            fix_result.error.unwrap_or_default()))
                    }
                }
                Err(sidecar_err) => {
                    log::error!("[IPC] Sidecar error: {}", sidecar_err);
                    Err(format!("Module call failed: {}. Sidecar unavailable: {}", e, sidecar_err))
                }
            }
        }
    }
}

#[tauri::command]
fn get_permission_status(
    permission: String,
    state: State<AppState>,
) -> Result<String, String> {
    let cli = state.cli.lock().unwrap();
    let status = cli.get_permission_status(&permission);
    Ok(status)
}

#[tauri::command]
fn grant_permission(
    permission: String,
    state: State<AppState>,
) -> Result<String, String> {
    let mut cli = state.cli.lock().unwrap();
    match cli.grant_permission(&permission) {
        Ok(msg) => Ok(msg),
        Err(e) => Err(format!("Failed to grant permission: {}", e)),
    }
}

#[tauri::command]
fn revoke_permission(
    permission: String,
    state: State<AppState>,
) -> Result<String, String> {
    let mut cli = state.cli.lock().unwrap();
    match cli.revoke_permission(&permission) {
        Ok(msg) => Ok(msg),
        Err(e) => Err(format!("Failed to revoke permission: {}", e)),
    }
}

#[tauri::command]
fn get_error_logs(
    module: Option<String>,
    state: State<AppState>,
) -> Result<Vec<String>, String> {
    let cli = state.cli.lock().unwrap();
    let logs = cli.get_error_logs(module);
    Ok(logs)
}

#[tauri::command]
fn clear_error_logs(state: State<AppState>) -> Result<String, String> {
    let mut cli = state.cli.lock().unwrap();
    cli.clear_error_logs();
    Ok("Error logs cleared".to_string())
}

#[tauri::command]
fn list_modules(state: State<AppState>) -> Result<Vec<String>, String> {
    let cli = state.cli.lock().unwrap();
    let modules = cli.list_modules();
    Ok(modules)
}

#[tauri::command]
fn get_system_info(state: State<AppState>) -> Result<SystemInfo, String> {
    let cli = state.cli.lock().unwrap();
    Ok(SystemInfo {
        version: env!("CARGO_PKG_VERSION").to_string(),
        platform: std::env::consts::OS.to_string(),
        modules_loaded: cli.list_modules().len(),
        uptime: std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_secs(),
    })
}

#[tauri::command]
fn trigger_self_healing(
    module: String,
    error: String,
    state: State<AppState>,
) -> Result<String, String> {
    let mut sidecar = state.sidecar.lock().unwrap();
    
    if !sidecar.is_running() {
        sidecar.spawn().map_err(|e| format!("Failed to spawn sidecar: {}", e))?;
    }

    let error_info = ErrorInfo::new(
        &module,
        "ManualTrigger",
        &error,
    );

    match sidecar.send_error(&error_info) {
        Ok(result) => {
            if result.success {
                Ok(format!(
                    "Self-healing analysis: {}\nSuggested fixes: {}",
                    result.analysis.root_cause,
                    result.analysis.suggested_fixes.join(", ")
                ))
            } else {
                Err(format!("Self-healing failed: {}", result.error.unwrap_or_default()))
            }
        }
        Err(e) => Err(format!("Sidecar error: {}", e)),
    }
}

#[tauri::command]
fn get_error_statistics(state: State<AppState>) -> Result<ErrorStatisticsResponse, String> {
    let cli = state.cli.lock().unwrap();
    let logs = cli.get_error_logs(None);
    
    let analyzer = state.error_analyzer.lock().unwrap();
    let analyses: Vec<ErrorAnalysis> = logs.iter()
        .map(|log| analyzer.analyze(log, "unknown"))
        .collect();
    
    let stats = analyzer.calculate_statistics(&analyses);
    
    Ok(ErrorStatisticsResponse {
        total_errors: stats.total_errors,
        errors_by_type: stats.errors_by_type,
        errors_by_module: stats.errors_by_module,
        errors_last_24h: stats.errors_last_24h,
        errors_last_7d: stats.errors_last_7d,
        most_common_errors: stats.most_common_errors,
        error_trend: stats.error_trend,
        self_healing_success_rate: stats.self_healing_success_rate,
        self_healing_attempts: stats.self_healing_attempts,
        self_healing_successes: stats.self_healing_successes,
    })
}

#[tauri::command]
fn register_module_version(
    name: String,
    path: String,
    description: Option<String>,
    state: State<AppState>,
) -> Result<String, String> {
    let mut vm = state.version_manager.lock().unwrap();
    
    match vm.register_module(&name, &PathBuf::from(&path), description) {
        Ok(version) => Ok(format!("Module {} registered with version {}", name, version)),
        Err(e) => Err(format!("Failed to register module version: {}", e)),
    }
}

#[tauri::command]
fn list_module_versions(
    name: String,
    state: State<AppState>,
) -> Result<Vec<core::version_manager::ModuleVersion>, String> {
    let vm = state.version_manager.lock().unwrap();
    
    match vm.list_versions(&name) {
        Some(versions) => Ok(versions.clone()),
        None => Ok(vec![]),
    }
}

#[tauri::command]
fn rollback_module(
    name: String,
    version: String,
    state: State<AppState>,
) -> Result<String, String> {
    let mut vm = state.version_manager.lock().unwrap();
    
    match vm.rollback(&name, &version) {
        Ok(path) => Ok(format!("Module {} rolled back to version {}. Path: {}", name, version, path.display())),
        Err(e) => Err(format!("Failed to rollback module: {}", e)),
    }
}

#[tauri::command]
async fn check_for_updates(state: State<'_, AppState>) -> Result<Option<UpdateInfo>, String> {
    let mut updater = state.updater.lock().await;
    
    match updater.check_for_update().await {
        Ok(info) => Ok(info),
        Err(e) => Err(format!("Failed to check for updates: {}", e)),
    }
}

#[tauri::command]
async fn get_update_status(state: State<'_, AppState>) -> Result<UpdateStatus, String> {
    let updater = state.updater.lock().await;
    Ok(updater.status().clone())
}

#[tauri::command]
async fn download_update(state: State<'_, AppState>) -> Result<String, String> {
    let mut updater = state.updater.lock().await;
    
    match updater.download_update().await {
        Ok(path) => Ok(format!("Update downloaded to: {}", path.display())),
        Err(e) => Err(format!("Failed to download update: {}", e)),
    }
}

#[tauri::command]
async fn install_update(
    state: State<'_, AppState>,
    update_file: String,
) -> Result<String, String> {
    let updater = state.updater.lock().await;
    let path = PathBuf::from(&update_file);
    
    match updater.install_update(path).await {
        Ok(_) => Ok("Installing update...".to_string()),
        Err(e) => Err(format!("Failed to install update: {}", e)),
    }
}

#[tauri::command]
fn show_notification(
    title: String,
    body: String,
    _state: State<AppState>,
) -> Result<String, String> {
    let notification = TrayNotification {
        title,
        body,
        icon: None,
    };
    
    Ok(format!("Notification: {} - {}", notification.title, notification.body))
}

#[tauri::command]
fn get_tray_menu(state: State<AppState>) -> Result<Vec<core::tray::TrayMenuItem>, String> {
    let tray = state.tray.lock().unwrap();
    Ok(tray.state().menu.clone())
}

#[tauri::command]
fn handle_tray_click(
    id: String,
    state: State<AppState>,
) -> Result<String, String> {
    let tray = state.tray.lock().unwrap();
    
    match tray.handle_menu_click(&id) {
        Ok(_) => Ok(format!("Tray action '{}' executed", id)),
        Err(e) => Err(format!("Failed to handle tray click: {}", e)),
    }
}

#[tauri::command]
fn get_llm_config(state: State<AppState>) -> Result<LocalLLMConfig, String> {
    let config = state.llm_config.lock().unwrap();
    Ok(config.clone())
}

#[tauri::command]
fn save_llm_config(
    config: LocalLLMConfig,
    state: State<AppState>,
) -> Result<String, String> {
    let mut current = state.llm_config.lock().unwrap();
    *current = config;
    Ok("LLM configuration saved".to_string())
}

#[tauri::command]
async fn check_llm_connection(
    config: LocalLLMConfig,
) -> Result<bool, String> {
    let provider = LocalLLMProvider::new(config);
    provider.health_check().await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn list_llm_models(
    config: LocalLLMConfig,
) -> Result<Vec<String>, String> {
    use gateway::local_llm::OllamaProvider;
    
    if config.provider != "ollama" {
        return Ok(vec![]);
    }
    
    let ollama = OllamaProvider::new(gateway::local_llm::OllamaConfig {
        base_url: config.base_url,
        ..Default::default()
    });
    
    ollama.list_models().await.map_err(|e| e.to_string())
}

#[tauri::command]
async fn test_llm_generation(
    config: LocalLLMConfig,
    prompt: String,
) -> Result<String, String> {
    let provider = LocalLLMProvider::new(config);
    provider.generate(prompt).await.map_err(|e| e.to_string())
}

#[tauri::command]
fn list_knowledge_entries(state: State<AppState>) -> Result<Vec<KnowledgeEntry>, String> {
    let kb = state.knowledge_base.lock().unwrap();
    Ok(kb.get_all_entries())
}

#[tauri::command]
fn get_knowledge_stats(state: State<AppState>) -> Result<KnowledgeStats, String> {
    let kb = state.knowledge_base.lock().unwrap();
    Ok(kb.get_stats())
}

#[tauri::command]
fn add_knowledge_entry(
    entry: KnowledgeEntry,
    state: State<AppState>,
) -> Result<String, String> {
    let mut kb = state.knowledge_base.lock().unwrap();
    kb.add_entry(entry).map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_knowledge_entry(
    id: String,
    state: State<AppState>,
) -> Result<(), String> {
    let mut kb = state.knowledge_base.lock().unwrap();
    kb.delete_entry(&id).map_err(|e| e.to_string())
}

#[tauri::command]
fn search_knowledge(
    query: String,
    category: Option<KnowledgeCategory>,
    limit: Option<usize>,
    state: State<AppState>,
) -> Result<Vec<core::knowledge::KnowledgeSuggestion>, String> {
    let kb = state.knowledge_base.lock().unwrap();
    let search_query = core::knowledge::KnowledgeQuery {
        query,
        categories: category.map(|c| vec![c]),
        tags: None,
        min_confidence: 0.0,
        limit: limit.unwrap_or(10),
    };
    Ok(kb.search(&search_query))
}

fn create_system_tray() -> SystemTray {
    let show = CustomMenuItem::new("show".to_string(), "Show Window");
    let modules = CustomMenuItem::new("modules".to_string(), "Modules");
    let logs = CustomMenuItem::new("logs".to_string(), "View Logs");
    let settings = CustomMenuItem::new("settings".to_string(), "Settings");
    let quit = CustomMenuItem::new("quit".to_string(), "Quit OpenCrab");
    
    let tray_menu = SystemTrayMenu::new()
        .add_item(show)
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(modules)
        .add_item(logs)
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(settings)
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(quit);
    
    SystemTray::new().with_menu(tray_menu)
}

fn main() {
    env_logger::init();
    log::info!("OpenCrab Tauri app starting...");

    let cli = OpenCrabCli::new();
    let sidecar = SidecarManager::new();
    
    let versions_dir = std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("data")
        .join("versions");
    
    let mut version_manager = ModuleVersionManager::new(versions_dir);
    if let Err(e) = version_manager.initialize() {
        log::warn!("Failed to initialize version manager: {}", e);
    }
    
    let error_analyzer = ErrorAnalyzer::new();
    
    let current_version = env!("CARGO_PKG_VERSION");
    let updater = AutoUpdater::new(
        current_version,
        "https://releases.opencrab.io/{{target}}/{{arch}}/{{current_version}}",
    );
    
    let tray_manager = SystemTrayManager::new();
    
    let llm_config = LocalLLMConfig::default();
    
    let knowledge_dir = std::env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("data")
        .join("knowledge");
    let mut knowledge_base = KnowledgeBase::new(knowledge_dir);
    if let Err(e) = knowledge_base.initialize() {
        log::warn!("Failed to initialize knowledge base: {}", e);
    }
    
    let app_state = AppState {
        cli: Arc::new(Mutex::new(cli)),
        sidecar: Arc::new(Mutex::new(sidecar)),
        version_manager: Arc::new(Mutex::new(version_manager)),
        error_analyzer: Arc::new(Mutex::new(error_analyzer)),
        updater: Arc::new(tokio::sync::Mutex::new(updater)),
        tray: Arc::new(Mutex::new(tray_manager)),
        llm_config: Arc::new(Mutex::new(llm_config)),
        knowledge_base: Arc::new(Mutex::new(knowledge_base)),
    };

    tauri::Builder::default()
        .system_tray(create_system_tray())
        .on_system_tray_event(|app, event| {
            match event {
                tauri::SystemTrayEvent::LeftClick { .. } => {
                    if let Some(window) = app.get_window("main") {
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                }
                tauri::SystemTrayEvent::MenuItemClick { id, .. } => {
                    match id.as_str() {
                        "show" => {
                            if let Some(window) = app.get_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => {
                            std::process::exit(0);
                        }
                        "logs" => {
                            log::info!("View logs requested");
                        }
                        "settings" => {
                            if let Some(window) = app.get_window("main") {
                                let _ = window.show();
                                let _ = window.emit("navigate", "/settings");
                            }
                        }
                        "modules" => {
                            if let Some(window) = app.get_window("main") {
                                let _ = window.show();
                                let _ = window.emit("navigate", "/modules");
                            }
                        }
                        _ => {}
                    }
                }
                _ => {}
            }
        })
        .manage(app_state)
        .invoke_handler(tauri::generate_handler![
            load_module,
            unload_module,
            call_module,
            get_permission_status,
            grant_permission,
            revoke_permission,
            get_error_logs,
            clear_error_logs,
            list_modules,
            get_system_info,
            trigger_self_healing,
            get_error_statistics,
            register_module_version,
            list_module_versions,
            rollback_module,
            check_for_updates,
            get_update_status,
            download_update,
            install_update,
            show_notification,
            get_tray_menu,
            handle_tray_click,
            get_llm_config,
            save_llm_config,
            check_llm_connection,
            list_llm_models,
            test_llm_generation,
            list_knowledge_entries,
            get_knowledge_stats,
            add_knowledge_entry,
            delete_knowledge_entry,
            search_knowledge,
        ])
        .setup(|app| {
            let _window = tauri::WindowBuilder::new(
                app,
                "main",
                tauri::WindowUrl::App("/".into()),
            )
            .title("OpenCrab")
            .inner_size(1400.0, 900.0)
            .build()
            .expect("failed to build window");
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
