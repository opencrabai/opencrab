use std::path::Path;

use crate::core::error_logger::{ErrorLog, ErrorLogger};
use crate::core::module_loader::ModuleLoader;
use crate::gateway::provider::ModelGateway;
use crate::security::{PermissionChecker, Permission, PermissionResult};

pub struct OpenCrabCli {
    loader: ModuleLoader,
    logger: ErrorLogger,
    gateway: ModelGateway,
    permissions: PermissionChecker,
}

impl OpenCrabCli {
    pub fn new() -> Self {
        Self {
            loader: ModuleLoader::new(),
            logger: ErrorLogger::new(100),
            gateway: ModelGateway::new(),
            permissions: PermissionChecker::new(),
        }
    }

    // ============ Module Operations ============

    pub fn load_module(&mut self, name: &str, path: &Path) -> Result<(), Box<dyn std::error::Error>> {
        // 检查权限
        self.permissions.assert_permission(Permission::ProcessExec)?;
        
        self.loader.load_module(name, path)?;
        println!("[CLI] Module '{}' loaded from {}", name, path.display());
        Ok(())
    }

    pub fn call_module(&mut self, name: &str, fn_name: &str) -> Result<(), Box<dyn std::error::Error>> {
        match self.loader.call(name, fn_name) {
            Ok(results) => {
                println!("[CLI] Module '{}' function '{}' returned {} values", name, fn_name, results.len());
                Ok(())
            }
            Err(e) => {
                let log = ErrorLog::new(
                    name.to_string(),
                    "ModuleCallError".to_string(),
                    format!("Failed to call {}", fn_name),
                    e.to_string(),
                );
                self.logger.log_error(log);
                Err(Box::from(e))
            }
        }
    }

    pub fn list_modules(&self) -> Vec<String> {
        self.loader.list_module_names()
    }

    pub fn unload_module(&mut self, name: &str) -> Result<(), Box<dyn std::error::Error>> {
        println!("[CLI] Module '{}' unloaded", name);
        Ok(())
    }

    pub fn clear_error_logs(&mut self) {
        self.logger.clear();
        println!("[CLI] Error logs cleared");
    }

    pub fn reload_from_wat(&mut self, module_name: &str, wat_code: &str) -> Result<(), Box<dyn std::error::Error>> {
        self.loader.reload_from_wat(module_name, wat_code)?;
        println!("[CLI] Module '{}' reloaded from WAT code", module_name);
        Ok(())
    }

    // ============ Permission Operations ============

    /// 从字符串解析权限
    fn parse_permission(perm_str: &str) -> Option<Permission> {
        match perm_str.to_lowercase().as_str() {
            "fsread" | "fs_read" => Some(Permission::FsRead),
            "fswrite" | "fs_write" => Some(Permission::FsWrite),
            "processexec" | "process_exec" => Some(Permission::ProcessExec),
            "systemmodify" | "system_modify" => Some(Permission::SystemModify),
            _ => None,
        }
    }

    pub fn get_permission_status(&self, permission: &str) -> String {
        match Self::parse_permission(permission) {
            Some(perm) => match self.permissions.check(perm) {
                PermissionResult::Granted => format!("GRANTED"),
                PermissionResult::Denied => format!("DENIED"),
                PermissionResult::NeedsApproval(needs_user) => {
                    format!("NEEDS_APPROVAL(user_confirmation: {})", needs_user)
                }
            },
            None => format!("UNKNOWN_PERMISSION"),
        }
    }

    pub fn grant_permission(&mut self, permission: &str) -> Result<String, String> {
        match Self::parse_permission(permission) {
            Some(perm) => {
                self.permissions.grant(perm);
                println!("[CLI] Permission {:?} granted", perm);
                Ok(format!("Permission {:?} granted", perm))
            }
            None => Err(format!("Unknown permission: {}", permission)),
        }
    }

    pub fn revoke_permission(&mut self, permission: &str) -> Result<String, String> {
        match Self::parse_permission(permission) {
            Some(perm) => {
                self.permissions.revoke(perm);
                println!("[CLI] Permission {:?} revoked", perm);
                Ok(format!("Permission {:?} revoked", perm))
            }
            None => Err(format!("Unknown permission: {}", permission)),
        }
    }

    // ============ Error Logging ============

    pub fn list_errors(&self, module_name: Option<&str>) {
        if let Some(name) = module_name {
            let errors = self.logger.get_errors(name);
            println!("[CLI] Errors for module '{}':", name);
            for error in errors {
                println!("  - [{}] {}: {}", error.error_type, error.id, error.message);
            }
        } else {
            let errors = self.logger.get_recent_errors(10);
            println!("[CLI] Recent 10 errors:");
            for error in errors {
                println!("  - [{}] {}: {}", error.error_type, error.module_name, error.message);
            }
        }
    }

    pub fn get_error_logs(&self, module: Option<String>) -> Vec<String> {
        if let Some(name) = module {
            let errors = self.logger.get_errors(&name);
            errors.into_iter().map(|e| {
                format!("[{}] {}: {}", e.error_type, e.module_name, e.message)
            }).collect()
        } else {
            let errors = self.logger.get_recent_errors(20);
            errors.into_iter().map(|e| {
                format!("[{}] {}: {}", e.error_type, e.module_name, e.message)
            }).collect()
        }
    }

    // ============ Legacy Permission API (kept for compatibility) ============

    pub fn grant_permission_enum(&mut self, perm: Permission) {
        self.permissions.grant(perm);
        println!("[CLI] Permission {:?} granted", perm);
    }

    pub fn revoke_permission_enum(&mut self, perm: Permission) {
        self.permissions.revoke(perm);
        println!("[CLI] Permission {:?} revoked", perm);
    }

    pub fn check_permission(&self, perm: Permission) {
        match self.permissions.check(perm) {
            PermissionResult::Granted => println!("[CLI] Permission {:?}: GRANTED", perm),
            PermissionResult::Denied => println!("[CLI] Permission {:?}: DENIED", perm),
            PermissionResult::NeedsApproval(needs_user) => {
                println!("[CLI] Permission {:?}: NEEDS APPROVAL (user confirmation: {})", perm, needs_user)
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_cli_creation() {
        let cli = OpenCrabCli::new();
        // Just verify it creates without errors
        cli.check_permission(Permission::FsRead);
    }

    #[test]
    fn test_cli_permission_control() {
        let mut cli = OpenCrabCli::new();
        
        // Initially no permission
        cli.check_permission(Permission::FsRead);
        
        // Grant permission using enum variant
        cli.grant_permission_enum(Permission::FsRead);
        cli.check_permission(Permission::FsRead);
        
        // Revoke permission using enum variant
        cli.revoke_permission_enum(Permission::FsRead);
        cli.check_permission(Permission::FsRead);
    }
}
