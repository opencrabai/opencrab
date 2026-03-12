use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::time::Duration;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateInfo {
    pub version: String,
    pub current_version: String,
    pub release_date: Option<String>,
    pub release_notes: Option<String>,
    pub download_url: Option<String>,
    pub file_size: Option<u64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateStatus {
    pub checking: bool,
    pub available: bool,
    pub downloading: bool,
    pub downloaded: bool,
    pub error: Option<String>,
    pub update_info: Option<UpdateInfo>,
    pub progress: f32,
}

impl Default for UpdateStatus {
    fn default() -> Self {
        Self {
            checking: false,
            available: false,
            downloading: false,
            downloaded: false,
            error: None,
            update_info: None,
            progress: 0.0,
        }
    }
}

pub struct AutoUpdater {
    current_version: String,
    endpoint: String,
    status: UpdateStatus,
    auto_check: bool,
    check_interval: Duration,
}

impl AutoUpdater {
    pub fn new(current_version: &str, endpoint: &str) -> Self {
        Self {
            current_version: current_version.to_string(),
            endpoint: endpoint.to_string(),
            status: UpdateStatus::default(),
            auto_check: true,
            check_interval: Duration::from_secs(3600),
        }
    }

    pub fn with_auto_check(mut self, enabled: bool) -> Self {
        self.auto_check = enabled;
        self
    }

    pub fn with_check_interval(mut self, interval: Duration) -> Self {
        self.check_interval = interval;
        self
    }

    pub fn status(&self) -> &UpdateStatus {
        &self.status
    }

    pub async fn check_for_update(&mut self) -> Result<Option<UpdateInfo>> {
        self.status.checking = true;
        self.status.error = None;

        let result = self.check_update_internal().await;

        self.status.checking = false;

        match result {
            Ok(info) => {
                if let Some(ref update_info) = info {
                    self.status.available = true;
                    self.status.update_info = Some(update_info.clone());
                } else {
                    self.status.available = false;
                }
                Ok(info)
            }
            Err(e) => {
                self.status.error = Some(e.to_string());
                Err(e)
            }
        }
    }

    async fn check_update_internal(&self) -> Result<Option<UpdateInfo>> {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(30))
            .build()
            .context("Failed to create HTTP client")?;

        let target = std::env::consts::OS;
        let arch = std::env::consts::ARCH;
        
        let url = self.endpoint
            .replace("{{target}}", target)
            .replace("{{arch}}", arch)
            .replace("{{current_version}}", &self.current_version);

        let response = client
            .get(&url)
            .send()
            .await
            .context("Failed to fetch update information")?;

        if response.status() == reqwest::StatusCode::NO_CONTENT {
            return Ok(None);
        }

        if !response.status().is_success() {
            anyhow::bail!("Update server returned status: {}", response.status());
        }

        let update_data: serde_json::Value = response
            .json()
            .await
            .context("Failed to parse update response")?;

        let version = update_data["version"]
            .as_str()
            .context("Missing version in update response")?
            .to_string();

        if version == self.current_version {
            return Ok(None);
        }

        let update_info = UpdateInfo {
            version,
            current_version: self.current_version.clone(),
            release_date: update_data["date"].as_str().map(|s| s.to_string()),
            release_notes: update_data["notes"].as_str().map(|s| s.to_string()),
            download_url: update_data["url"].as_str().map(|s| s.to_string()),
            file_size: update_data["size"].as_u64(),
        };

        Ok(Some(update_info))
    }

    pub async fn download_update(&mut self) -> Result<PathBuf> {
        let update_info = self.status.update_info.clone()
            .context("No update available to download")?;

        let download_url = update_info.download_url
            .context("No download URL available")?;

        self.status.downloading = true;
        self.status.progress = 0.0;

        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(300))
            .build()
            .context("Failed to create HTTP client")?;

        let response = client
            .get(&download_url)
            .send()
            .await
            .context("Failed to start download")?;

        let total_size = response.content_length().unwrap_or(0);
        let mut downloaded: u64 = 0;

        let temp_dir = std::env::temp_dir();
        let file_name = download_url.rsplit('/').next().unwrap_or("update");
        let file_path = temp_dir.join(file_name);

        let mut file = std::fs::File::create(&file_path)
            .context("Failed to create update file")?;

        use std::io::Write;
        let mut stream = response.bytes_stream();
        use futures::StreamExt;

        while let Some(chunk) = stream.next().await {
            let chunk = chunk.context("Failed to read download chunk")?;
            file.write_all(&chunk).context("Failed to write update file")?;
            downloaded += chunk.len() as u64;
            
            if total_size > 0 {
                self.status.progress = (downloaded as f32 / total_size as f32) * 100.0;
            }
        }

        self.status.downloading = false;
        self.status.downloaded = true;
        self.status.progress = 100.0;

        Ok(file_path)
    }

    pub async fn install_update(&self, update_file: PathBuf) -> Result<()> {
        #[cfg(target_os = "windows")]
        {
            std::process::Command::new(&update_file)
                .spawn()
                .context("Failed to start installer")?;
            std::process::exit(0);
        }

        #[cfg(target_os = "macos")]
        {
            let app_path = std::env::current_exe()
                .context("Failed to get current executable path")?;
            let _app_dir = app_path
                .parent()
                .and_then(|p| p.parent())
                .context("Failed to find app bundle")?;
            
            std::process::Command::new("open")
                .arg(&update_file)
                .spawn()
                .context("Failed to open update DMG")?;
            std::process::exit(0);
        }

        #[cfg(target_os = "linux")]
        {
            std::process::Command::new("xdg-open")
                .arg(&update_file)
                .spawn()
                .context("Failed to open update file")?;
            std::process::exit(0);
        }

        #[cfg(not(any(target_os = "windows", target_os = "macos", target_os = "linux")))]
        {
            anyhow::bail!("Unsupported platform for auto-update installation");
        }
    }

    pub fn should_auto_check(&self) -> bool {
        self.auto_check
    }

    pub fn check_interval(&self) -> Duration {
        self.check_interval
    }
}

pub fn get_current_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

pub fn get_platform_info() -> (String, String) {
    (std::env::consts::OS.to_string(), std::env::consts::ARCH.to_string())
}
