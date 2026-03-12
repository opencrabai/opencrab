"use client"

import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Settings, Moon, Sun, Globe, Bell, Shield, Database } from "lucide-react"

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    theme: "light",
    language: "en",
    notifications: true,
    autoHealing: true,
    logLevel: "info",
    maxLogSize: "100",
  })

  const handleToggle = (key: keyof typeof settings) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const handleChange = (key: keyof typeof settings, value: string) => {
    setSettings((prev) => ({
      ...prev,
      [key]: value,
    }))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 rounded-lg">
              <Settings className="h-6 w-6 text-gray-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Settings</h1>
              <p className="text-sm text-gray-500">Configure application preferences</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="space-y-6">
          <SettingsSection title="Appearance" icon={<Sun className="h-5 w-5" />}>
            <SettingsRow
              label="Theme"
              description="Choose your preferred color scheme"
            >
              <div className="flex gap-2">
                <Button
                  variant={settings.theme === "light" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleChange("theme", "light")}
                >
                  <Sun className="h-4 w-4 mr-1" />
                  Light
                </Button>
                <Button
                  variant={settings.theme === "dark" ? "default" : "outline"}
                  size="sm"
                  onClick={() => handleChange("theme", "dark")}
                >
                  <Moon className="h-4 w-4 mr-1" />
                  Dark
                </Button>
              </div>
            </SettingsRow>

            <SettingsRow
              label="Language"
              description="Select display language"
            >
              <select
                value={settings.language}
                onChange={(e) => handleChange("language", e.target.value)}
                className="px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="en">English</option>
                <option value="zh">中文</option>
                <option value="ja">日本語</option>
              </select>
            </SettingsRow>
          </SettingsSection>

          <SettingsSection title="Notifications" icon={<Bell className="h-5 w-5" />}>
            <SettingsRow
              label="Enable Notifications"
              description="Receive alerts for important events"
            >
              <ToggleSwitch
                checked={settings.notifications as boolean}
                onChange={() => handleToggle("notifications")}
              />
            </SettingsRow>
          </SettingsSection>

          <SettingsSection title="Security" icon={<Shield className="h-5 w-5" />}>
            <SettingsRow
              label="Auto-Healing"
              description="Automatically fix module errors when detected"
            >
              <ToggleSwitch
                checked={settings.autoHealing as boolean}
                onChange={() => handleToggle("autoHealing")}
              />
            </SettingsRow>
          </SettingsSection>

          <SettingsSection title="Logging" icon={<Database className="h-5 w-5" />}>
            <SettingsRow
              label="Log Level"
              description="Minimum severity level to log"
            >
              <select
                value={settings.logLevel}
                onChange={(e) => handleChange("logLevel", e.target.value)}
                className="px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="debug">Debug</option>
                <option value="info">Info</option>
                <option value="warn">Warning</option>
                <option value="error">Error</option>
              </select>
            </SettingsRow>

            <SettingsRow
              label="Max Log Size"
              description="Maximum number of log entries to keep"
            >
              <input
                type="number"
                value={settings.maxLogSize}
                onChange={(e) => handleChange("maxLogSize", e.target.value)}
                className="w-24 px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </SettingsRow>
          </SettingsSection>

          <div className="pt-4 border-t">
            <Button>Save Changes</Button>
          </div>
        </div>
      </main>
    </div>
  )
}

function SettingsSection({
  title,
  icon,
  children,
}: {
  title: string
  icon: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="border rounded-lg bg-white overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 border-b">
        <div className="text-gray-500">{icon}</div>
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="divide-y">{children}</div>
    </div>
  )
}

function SettingsRow({
  label,
  description,
  children,
}: {
  label: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between p-4">
      <div>
        <p className="font-medium text-gray-900">{label}</p>
        <p className="text-sm text-gray-500">{description}</p>
      </div>
      {children}
    </div>
  )
}

function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: () => void
}) {
  return (
    <button
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        checked ? "bg-blue-600" : "bg-gray-200"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  )
}
