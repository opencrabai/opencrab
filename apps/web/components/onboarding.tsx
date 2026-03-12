import React from "react"
import { HelpCircle } from "lucide-react"
import { Button } from "@workspace/ui/components/button"

interface OnboardingTooltipProps {
  step: number
  totalSteps: number
  title: string
  description: string
  onNext: () => void
  onSkip: () => void
  position?: { top: number; left: number }
}

export function OnboardingTooltip({
  step,
  totalSteps,
  title,
  description,
  onNext,
  onSkip,
  position = { top: 50, left: 50 },
}: OnboardingTooltipProps) {
  return (
    <div
      className="fixed z-50 w-80 rounded-lg bg-white p-4 shadow-xl border"
      style={{ top: position.top, left: position.left }}
    >
      <div className="mb-3 flex items-center gap-2">
        <HelpCircle className="h-5 w-5 text-blue-600" />
        <h3 className="font-semibold">{title}</h3>
      </div>
      <p className="mb-4 text-sm text-gray-600">{description}</p>
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">
          Step {step} of {totalSteps}
        </span>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onSkip}>
            Skip
          </Button>
          <Button size="sm" onClick={onNext}>
            {step === totalSteps ? "Finish" : "Next"}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function OnboardingGuide() {
  const [showGuide, setShowGuide] = React.useState(false)
  const [currentStep, setCurrentStep] = React.useState(0)

  const steps = [
    {
      title: "Welcome to OpenCrab!",
      description: "This is a self-evolving AI agent runtime. Let's explore the key features.",
      position: { top: 100, left: 100 },
    },
    {
      title: "Module Management",
      description: "Load and manage WebAssembly modules here. You can add, call, and monitor modules.",
      position: { top: 200, left: 200 },
    },
    {
      title: "Permission Control",
      description: "Manage security permissions for modules. Grant or revoke access as needed.",
      position: { top: 300, left: 300 },
    },
    {
      title: "Self-Healing",
      description: "When errors occur, OpenCrab automatically analyzes and fixes them using LLM!",
      position: { top: 400, left: 400 },
    },
  ]

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      setShowGuide(false)
      setCurrentStep(0)
    }
  }

  const handleSkip = () => {
    setShowGuide(false)
    setCurrentStep(0)
  }

  const currentStepData = steps[currentStep]

  if (!currentStepData) {
    return null
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setShowGuide(true)}
        className="gap-2"
      >
        <HelpCircle className="h-4 w-4" />
        Show Guide
      </Button>
      {showGuide && (
        <OnboardingTooltip
          step={currentStep + 1}
          totalSteps={steps.length}
          title={currentStepData.title}
          description={currentStepData.description}
          position={currentStepData.position}
          onNext={handleNext}
          onSkip={handleSkip}
        />
      )}
    </>
  )
}
