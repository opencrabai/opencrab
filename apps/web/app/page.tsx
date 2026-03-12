"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@workspace/ui/components/button"
import {
  Package,
  Shield,
  Zap,
  FileText,
  ArrowRight,
  Github,
  Book,
  BarChart3,
  Store,
  MessageSquare,
  Gauge,
  Bug,
  FileCode,
  Activity,
} from "lucide-react"

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <Package className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">OpenCrab</h1>
              <p className="text-xs text-gray-500">Self-evolving AI runtime</p>
            </div>
          </div>
          <nav className="flex items-center gap-4">
            <a
              href="https://github.com/opencrab/opencrab"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-600 hover:text-gray-900 transition-colors"
            >
              <Github className="h-5 w-5" />
            </a>
            <Link href="/modules">
              <Button>Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <section className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Build Self-Healing AI Agents
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            OpenCrab is a self-evolving AI agent runtime that can detect errors,
            analyze problems, and automatically fix itself.
          </p>
        </section>

        <section className="grid md:grid-cols-3 gap-6 mb-16">
          <FeatureCard
            icon={<Zap className="h-6 w-6 text-blue-600" />}
            title="Self-Healing"
            description="Automatically detects and fixes errors in Wasm modules using LLM-powered code generation."
          />
          <FeatureCard
            icon={<Shield className="h-6 w-6 text-green-600" />}
            title="Capability Security"
            description="Fine-grained permission control with 4 risk levels and confirmation dialogs for critical operations."
          />
          <FeatureCard
            icon={<Package className="h-6 w-6 text-purple-600" />}
            title="Hot Reload"
            description="Dynamically load and swap Wasm modules without restarting the application."
          />
        </section>

        <section className="border rounded-xl p-8 bg-gray-50 mb-16">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">
            Quick Start
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <QuickStartCard
              title="Module Management"
              description="Load and manage Wasm modules"
              href="/modules"
              icon={<Package className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Permissions"
              description="Configure security settings"
              href="/permissions"
              icon={<Shield className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Chat Interface"
              description="Interact with AI agents"
              href="/chat"
              icon={<MessageSquare className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Error Analytics"
              description="Analyze error patterns"
              href="/analytics"
              icon={<BarChart3 className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Module Market"
              description="Discover community modules"
              href="/market"
              icon={<Store className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Performance"
              description="Benchmark module performance"
              href="/benchmark"
              icon={<Gauge className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Debugger"
              description="Debug Wasm modules"
              href="/debug"
              icon={<Bug className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Logs"
              description="View system logs"
              href="/logs"
              icon={<FileText className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Monitor"
              description="System monitoring"
              href="/monitor"
              icon={<Activity className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Settings"
              description="Application settings"
              href="/settings"
              icon={<FileCode className="h-5 w-5" />}
            />
            <QuickStartCard
              title="Documentation"
              description="Learn more about OpenCrab"
              href="https://github.com/opencrab/opencrab"
              icon={<Book className="h-5 w-5" />}
              external
            />
          </div>
        </section>

        <section className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Technology Stack
          </h3>
          <div className="flex justify-center gap-8 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <span className="font-medium">Frontend:</span>
              <span>Next.js 15 + shadcn/ui</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Backend:</span>
              <span>Rust + Wasmer + Tauri</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-medium">Sidecar:</span>
              <span>Node.js + LLM</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="border rounded-lg p-6 bg-white hover:shadow-lg transition-shadow">
      <div className="p-3 bg-gray-50 rounded-lg w-fit mb-4">{icon}</div>
      <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  )
}

function QuickStartCard({
  title,
  description,
  href,
  icon,
  external,
}: {
  title: string
  description: string
  href: string
  icon: React.ReactNode
  external?: boolean
}) {
  const content = (
    <div className="flex items-center justify-between p-4 border rounded-lg bg-white hover:border-blue-500 hover:shadow-md transition-all group">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-blue-50 transition-colors">
          {icon}
        </div>
        <div>
          <h4 className="font-medium text-gray-900">{title}</h4>
          <p className="text-xs text-gray-500">{description}</p>
        </div>
      </div>
      <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
    </div>
  )

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    )
  }

  return <Link href={href}>{content}</Link>
}
