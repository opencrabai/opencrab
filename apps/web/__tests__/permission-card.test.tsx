import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import { PermissionCard, PermissionDescription } from "../components/permission-card"
import { PermissionStatus } from "../lib/types"

describe("PermissionCard", () => {
  const mockPermission: PermissionStatus = {
    permission: "FsRead",
    status: "GRANTED",
    level: "Low",
    requiresConfirmation: false,
  }

  it("should render permission card", () => {
    render(
      <PermissionCard
        permission={mockPermission}
        onToggle={() => {}}
        isLoading={false}
      />
    )

    expect(screen.getByText("FsRead")).toBeInTheDocument()
    expect(screen.getByText("Low Risk")).toBeInTheDocument()
    expect(screen.getByText("GRANTED")).toBeInTheDocument()
  })

  it("should show revoke button when granted", () => {
    render(
      <PermissionCard
        permission={mockPermission}
        onToggle={() => {}}
        isLoading={false}
      />
    )

    expect(screen.getByText("Revoke")).toBeInTheDocument()
  })

  it("should show grant button when denied", () => {
    const deniedPermission = { ...mockPermission, status: "DENIED" as const }

    render(
      <PermissionCard
        permission={deniedPermission}
        onToggle={() => {}}
        isLoading={false}
      />
    )

    expect(screen.getByText("Grant")).toBeInTheDocument()
  })

  it("should call onToggle when button clicked", () => {
    const onToggle = vi.fn()

    render(
      <PermissionCard
        permission={mockPermission}
        onToggle={onToggle}
        isLoading={false}
      />
    )

    fireEvent.click(screen.getByText("Revoke"))
    expect(onToggle).toHaveBeenCalled()
  })

  it("should disable button when loading", () => {
    render(
      <PermissionCard
        permission={mockPermission}
        onToggle={() => {}}
        isLoading={true}
      />
    )

    expect(screen.getByText("Revoke")).toBeDisabled()
  })

  it("should show confirmation badge when required", () => {
    const permissionWithConfirmation = {
      ...mockPermission,
      requiresConfirmation: true,
    }

    render(
      <PermissionCard
        permission={permissionWithConfirmation}
        onToggle={() => {}}
        isLoading={false}
      />
    )

    expect(screen.getByText(/Requires Confirmation/)).toBeInTheDocument()
  })

  it("should apply correct risk level colors", () => {
    const { rerender } = render(
      <PermissionCard
        permission={{ ...mockPermission, level: "Low" }}
        onToggle={() => {}}
        isLoading={false}
      />
    )
    expect(screen.getByText("Low Risk")).toHaveClass("bg-green-100")

    rerender(
      <PermissionCard
        permission={{ ...mockPermission, level: "Medium" }}
        onToggle={() => {}}
        isLoading={false}
      />
    )
    expect(screen.getByText("Medium Risk")).toHaveClass("bg-yellow-100")

    rerender(
      <PermissionCard
        permission={{ ...mockPermission, level: "High" }}
        onToggle={() => {}}
        isLoading={false}
      />
    )
    expect(screen.getByText("High Risk")).toHaveClass("bg-orange-100")

    rerender(
      <PermissionCard
        permission={{ ...mockPermission, level: "Critical" }}
        onToggle={() => {}}
        isLoading={false}
      />
    )
    expect(screen.getByText("Critical Risk")).toHaveClass("bg-red-100")
  })
})

describe("PermissionDescription", () => {
  it("should render description for FsRead", () => {
    render(<PermissionDescription permission="FsRead" />)
    expect(screen.getByText(/reading files/i)).toBeInTheDocument()
  })

  it("should render description for FsWrite", () => {
    render(<PermissionDescription permission="FsWrite" />)
    expect(screen.getByText(/writing or modifying files/i)).toBeInTheDocument()
  })

  it("should render description for ProcessExec", () => {
    render(<PermissionDescription permission="ProcessExec" />)
    expect(screen.getByText(/spawning external processes/i)).toBeInTheDocument()
  })

  it("should render description for SystemModify", () => {
    render(<PermissionDescription permission="SystemModify" />)
    expect(screen.getByText(/modifying system settings/i)).toBeInTheDocument()
  })

  it("should render default message for unknown permission", () => {
    render(<PermissionDescription permission="Unknown" />)
    expect(screen.getByText("No description available.")).toBeInTheDocument()
  })
})
