use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::sync::Arc;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrayMenu {
    pub id: String,
    pub label: String,
    pub enabled: bool,
    pub checked: Option<bool>,
    pub children: Vec<TrayMenuItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum TrayMenuItem {
    Separator,
    Item(TrayMenu),
    Submenu { label: String, items: Vec<TrayMenuItem> },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrayState {
    pub icon: String,
    pub tooltip: String,
    pub menu: Vec<TrayMenuItem>,
    pub visible: bool,
}

impl Default for TrayState {
    fn default() -> Self {
        Self {
            icon: "icons/icon.png".to_string(),
            tooltip: "OpenCrab - Self-Evolving AI Runtime".to_string(),
            menu: vec![
                TrayMenuItem::Item(TrayMenu {
                    id: "show".to_string(),
                    label: "Show Window".to_string(),
                    enabled: true,
                    checked: None,
                    children: vec![],
                }),
                TrayMenuItem::Separator,
                TrayMenuItem::Item(TrayMenu {
                    id: "modules".to_string(),
                    label: "Modules".to_string(),
                    enabled: true,
                    checked: None,
                    children: vec![],
                }),
                TrayMenuItem::Item(TrayMenu {
                    id: "logs".to_string(),
                    label: "View Logs".to_string(),
                    enabled: true,
                    checked: None,
                    children: vec![],
                }),
                TrayMenuItem::Separator,
                TrayMenuItem::Item(TrayMenu {
                    id: "settings".to_string(),
                    label: "Settings".to_string(),
                    enabled: true,
                    checked: None,
                    children: vec![],
                }),
                TrayMenuItem::Separator,
                TrayMenuItem::Item(TrayMenu {
                    id: "quit".to_string(),
                    label: "Quit OpenCrab".to_string(),
                    enabled: true,
                    checked: None,
                    children: vec![],
                }),
            ],
            visible: true,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TrayNotification {
    pub title: String,
    pub body: String,
    pub icon: Option<String>,
}

pub struct SystemTrayManager {
    state: TrayState,
    callbacks: HashMap<String, Arc<dyn Fn() + Send + Sync>>,
}

impl SystemTrayManager {
    pub fn new() -> Self {
        Self {
            state: TrayState::default(),
            callbacks: HashMap::new(),
        }
    }

    pub fn state(&self) -> &TrayState {
        &self.state
    }

    pub fn set_tooltip(&mut self, tooltip: &str) {
        self.state.tooltip = tooltip.to_string();
    }

    pub fn set_icon(&mut self, icon: &str) {
        self.state.icon = icon.to_string();
    }

    pub fn set_visible(&mut self, visible: bool) {
        self.state.visible = visible;
    }

    pub fn add_menu_item(&mut self, item: TrayMenuItem) {
        self.state.menu.push(item);
    }

    pub fn remove_menu_item(&mut self, id: &str) {
        self.state.menu.retain(|item| {
            if let TrayMenuItem::Item(menu) = item {
                menu.id != id
            } else {
                true
            }
        });
    }

    pub fn update_menu_item(&mut self, id: &str, updates: TrayMenu) {
        for item in &mut self.state.menu {
            if let TrayMenuItem::Item(menu) = item {
                if menu.id == id {
                    *menu = updates.clone();
                    break;
                }
            }
        }
    }

    pub fn set_menu_item_enabled(&mut self, id: &str, enabled: bool) {
        for item in &mut self.state.menu {
            if let TrayMenuItem::Item(menu) = item {
                if menu.id == id {
                    menu.enabled = enabled;
                    break;
                }
            }
        }
    }

    pub fn register_callback(&mut self, id: &str, callback: Arc<dyn Fn() + Send + Sync>) {
        self.callbacks.insert(id.to_string(), callback);
    }

    pub fn handle_menu_click(&self, id: &str) -> Result<()> {
        if let Some(callback) = self.callbacks.get(id) {
            callback();
            Ok(())
        } else {
            Ok(())
        }
    }

    pub fn build_default_menu() -> Vec<TrayMenuItem> {
        vec![
            TrayMenuItem::Item(TrayMenu {
                id: "show".to_string(),
                label: "Show Window".to_string(),
                enabled: true,
                checked: None,
                children: vec![],
            }),
            TrayMenuItem::Separator,
            TrayMenuItem::Submenu {
                label: "Quick Actions".to_string(),
                items: vec![
                    TrayMenuItem::Item(TrayMenu {
                        id: "reload_modules".to_string(),
                        label: "Reload All Modules".to_string(),
                        enabled: true,
                        checked: None,
                        children: vec![],
                    }),
                    TrayMenuItem::Item(TrayMenu {
                        id: "clear_logs".to_string(),
                        label: "Clear Error Logs".to_string(),
                        enabled: true,
                        checked: None,
                        children: vec![],
                    }),
                ],
            },
            TrayMenuItem::Separator,
            TrayMenuItem::Item(TrayMenu {
                id: "check_updates".to_string(),
                label: "Check for Updates".to_string(),
                enabled: true,
                checked: None,
                children: vec![],
            }),
            TrayMenuItem::Separator,
            TrayMenuItem::Item(TrayMenu {
                id: "quit".to_string(),
                label: "Quit OpenCrab".to_string(),
                enabled: true,
                checked: None,
                children: vec![],
            }),
        ]
    }

    pub fn build_module_submenu(modules: &[String]) -> TrayMenuItem {
        let items: Vec<TrayMenuItem> = modules
            .iter()
            .map(|name| {
                TrayMenuItem::Item(TrayMenu {
                    id: format!("module_{}", name),
                    label: name.clone(),
                    enabled: true,
                    checked: Some(true),
                    children: vec![],
                })
            })
            .collect();

        TrayMenuItem::Submenu {
            label: "Loaded Modules".to_string(),
            items,
        }
    }
}

impl Default for SystemTrayManager {
    fn default() -> Self {
        Self::new()
    }
}

pub fn create_notification(title: &str, body: &str) -> TrayNotification {
    TrayNotification {
        title: title.to_string(),
        body: body.to_string(),
        icon: None,
    }
}

pub fn create_error_notification(error: &str) -> TrayNotification {
    TrayNotification {
        title: "OpenCrab Error".to_string(),
        body: format!("An error occurred: {}", error),
        icon: Some("icons/error.png".to_string()),
    }
}

pub fn create_success_notification(message: &str) -> TrayNotification {
    TrayNotification {
        title: "OpenCrab".to_string(),
        body: message.to_string(),
        icon: Some("icons/success.png".to_string()),
    }
}
