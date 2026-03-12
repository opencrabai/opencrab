use serde::{Deserialize, Serialize};
use std::collections::HashSet;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum Permission {
    FsRead,
    FsWrite,
    ProcessExec,
    SystemModify,
}

impl Permission {
    pub fn risk_level(&self) -> RiskLevel {
        match self {
            Permission::FsRead => RiskLevel::Low,
            Permission::FsWrite => RiskLevel::Medium,
            Permission::ProcessExec => RiskLevel::High,
            Permission::SystemModify => RiskLevel::Critical,
        }
    }

    pub fn requires_confirmation(&self) -> bool {
        matches!(
            self.risk_level(),
            RiskLevel::High | RiskLevel::Critical
        )
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum RiskLevel {
    Low,
    Medium,
    High,
    Critical,
}

/// 权限检查器
pub struct PermissionChecker {
    granted: HashSet<Permission>,
    denied: HashSet<Permission>,
}

impl PermissionChecker {
    pub fn new() -> Self {
        Self {
            granted: HashSet::new(),
            denied: HashSet::new(),
        }
    }

    pub fn grant(&mut self, perm: Permission) {
        self.granted.insert(perm);
        self.denied.remove(&perm);
    }

    pub fn revoke(&mut self, perm: Permission) {
        self.denied.insert(perm);
        self.granted.remove(&perm);
    }

    pub fn check(&self, perm: Permission) -> PermissionResult {
        if self.denied.contains(&perm) {
            PermissionResult::Denied
        } else if self.granted.contains(&perm) {
            PermissionResult::Granted
        } else {
            PermissionResult::NeedsApproval(perm.requires_confirmation())
        }
    }

    pub fn assert_permission(&self, perm: Permission) -> Result<(), SecurityError> {
        match self.check(perm) {
            PermissionResult::Granted => Ok(()),
            PermissionResult::Denied => Err(SecurityError::PermissionDenied(perm)),
            PermissionResult::NeedsApproval(_) => {
                Err(SecurityError::PermissionNotGranted(perm))
            }
        }
    }
}

#[derive(Debug, Clone)]
pub enum PermissionResult {
    Granted,
    Denied,
    NeedsApproval(bool), // bool = requires_user_confirmation
}

#[derive(Debug)]
pub enum SecurityError {
    PermissionDenied(Permission),
    PermissionNotGranted(Permission),
}

impl std::fmt::Display for SecurityError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            SecurityError::PermissionDenied(perm) => write!(f, "Permission {:?} denied", perm),
            SecurityError::PermissionNotGranted(perm) => write!(f, "Permission {:?} not granted", perm),
        }
    }
}

impl std::error::Error for SecurityError {}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_permission_risk_levels() {
        assert_eq!(Permission::FsRead.risk_level(), RiskLevel::Low);
        assert_eq!(Permission::FsWrite.risk_level(), RiskLevel::Medium);
        assert_eq!(Permission::ProcessExec.risk_level(), RiskLevel::High);
        assert_eq!(Permission::SystemModify.risk_level(), RiskLevel::Critical);
    }

    #[test]
    fn test_permission_confirmation() {
        assert!(!Permission::FsRead.requires_confirmation());
        assert!(!Permission::FsWrite.requires_confirmation());
        assert!(Permission::ProcessExec.requires_confirmation());
        assert!(Permission::SystemModify.requires_confirmation());
    }

    #[test]
    fn test_permission_checker() {
        let mut checker = PermissionChecker::new();

        // Initially neither granted nor denied -> NeedsApproval
        assert!(matches!(
            checker.check(Permission::FsRead),
            PermissionResult::NeedsApproval(_)
        ));

        // Grant permission
        checker.grant(Permission::FsRead);
        assert!(matches!(
            checker.check(Permission::FsRead),
            PermissionResult::Granted
        ));

        // Revoke permission
        checker.revoke(Permission::FsRead);
        assert!(matches!(
            checker.check(Permission::FsRead),
            PermissionResult::Denied
        ));
    }

    #[test]
    fn test_assert_permission() {
        let mut checker = PermissionChecker::new();
        checker.grant(Permission::FsRead);

        assert!(checker.assert_permission(Permission::FsRead).is_ok());
        assert!(checker.assert_permission(Permission::FsWrite).is_err());
    }
}
