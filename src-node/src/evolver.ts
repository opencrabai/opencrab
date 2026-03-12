import OpenAI from "openai";

interface ErrorInfo {
  module_name: string;
  error_type: string;
  message: string;
  stack_trace?: string;
  context?: Record<string, unknown>;
  timestamp: string;
}

interface CodeGenerationResult {
  success: boolean;
  code: string;
  language: string;
  explanation: string;
  error?: string;
}

interface AnalysisResult {
  severity: "low" | "medium" | "high" | "critical";
  root_cause: string;
  suggested_fixes: string[];
  confidence: number;
}

interface LLMConfig {
  provider: "openai" | "ollama" | "lmstudio";
  model: string;
  baseUrl?: string;
  apiKey?: string;
}

export class Evolver {
  private client: OpenAI | null = null;
  private model: string;
  private provider: string;
  private initialized: boolean = false;

  constructor() {
    this.model = process.env.LLM_MODEL || "gpt-4o-mini";
    this.provider = process.env.LLM_PROVIDER || "openai";
    this.initClient();
  }

  private initClient() {
    const apiKey = process.env.OPENAI_API_KEY;
    const baseUrl = process.env.LLM_BASE_URL;

    if (this.provider === "ollama" || this.provider === "lmstudio") {
      this.client = new OpenAI({
        apiKey: "ollama",
        baseURL: baseUrl || (this.provider === "ollama" ? "http://localhost:11434/v1" : "http://localhost:1234/v1"),
      });
      console.error(`Using ${this.provider} with model: ${this.model}`);
    } else if (apiKey) {
      this.client = new OpenAI({ 
        apiKey,
        baseURL: baseUrl || undefined,
      });
      console.error(`Using OpenAI with model: ${this.model}`);
    } else {
      console.warn("No LLM API key configured. Code generation will be unavailable.");
    }
  }

  async init() {
    console.error("Evolver initializing...");
    
    if (!this.client) {
      console.warn("LLM client not initialized. Using fallback mode.");
      this.initialized = true;
      return;
    }

    try {
      const response = await this.client.models.retrieve(this.model);
      console.error(`✓ Connected to LLM, model: ${response.id}`);
      this.initialized = true;
    } catch (error) {
      console.warn("⚠️ Could not connect to LLM API. Using fallback mode.");
      this.initialized = true;
    }
  }

  async analyzeError(error: ErrorInfo): Promise<AnalysisResult> {
    if (!this.client) {
      return this.fallbackAnalysis(error);
    }

    const prompt = `You are a WebAssembly (Wasm) module error analysis expert.

Analyze the following error and provide root cause and fix suggestions:

Module: ${error.module_name}
Error Type: ${error.error_type}
Message: ${error.message}
${error.stack_trace ? `Stack Trace:\n${error.stack_trace}` : ""}
${error.context ? `Context:\n${JSON.stringify(error.context, null, 2)}` : ""}

Return a JSON response with this exact structure:
{
  "severity": "low|medium|high|critical",
  "root_cause": "Brief description of the root cause",
  "suggested_fixes": ["fix 1", "fix 2", "fix 3"],
  "confidence": 0.85
}`;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.2,
        max_tokens: 500,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error("Empty response from LLM");

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON found in response");

      return JSON.parse(jsonMatch[0]) as AnalysisResult;
    } catch (error) {
      console.error("Error analyzing:", error);
      return this.fallbackAnalysis(error);
    }
  }

  private fallbackAnalysis(error: ErrorInfo): AnalysisResult {
    const severityMap: Record<string, "low" | "medium" | "high" | "critical"> = {
      "RuntimeError": "high",
      "TypeError": "medium",
      "MemoryError": "critical",
      "ImportError": "medium",
      "ValidationError": "low",
    };

    return {
      severity: severityMap[error.error_type] || "medium",
      root_cause: `Error occurred in module ${error.module_name}: ${error.message}`,
      suggested_fixes: [
        "Check module implementation for edge cases",
        "Add input validation",
        "Review error handling logic",
        "Check memory allocation",
      ],
      confidence: 0.5,
    };
  }

  async generateFixCode(
    error: ErrorInfo,
    analysis: AnalysisResult
  ): Promise<CodeGenerationResult> {
    if (!this.client) {
      return this.fallbackCodeGeneration(error, analysis);
    }

    const prompt = `You are a WebAssembly code generation expert.

Based on the error analysis, generate a fix in WAT (WebAssembly Text Format).

ERROR DETAILS:
- Module: ${error.module_name}
- Type: ${error.error_type}
- Message: ${error.message}

ANALYSIS:
- Severity: ${analysis.severity}
- Root Cause: ${analysis.root_cause}

SUGGESTED FIXES:
${analysis.suggested_fixes.map((f, i) => `${i + 1}. ${f}`).join("\n")}

Generate a WAT module that fixes this error. The module should:
1. Handle the error case gracefully
2. Provide safe default behavior
3. Be compatible with the original module interface

Return ONLY a JSON object with this structure:
{
  "success": true,
  "code": "(module ... WAT code here ...)",
  "language": "wat",
  "explanation": "Brief explanation of the fix"
}`;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 1500,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error("Empty response from LLM");

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        const watMatch = content.match(/```wat\n([\s\S]*?)\n```/);
        if (watMatch && watMatch[1]) {
          return {
            success: true,
            code: watMatch[1].trim(),
            language: "wat",
            explanation: "Code extracted from response",
          };
        }
        throw new Error("No valid code found in response");
      }

      const result = JSON.parse(jsonMatch[0]) as CodeGenerationResult;
      return result;
    } catch (error) {
      console.error("Error generating code:", error);
      return this.fallbackCodeGeneration(error, analysis);
    }
  }

  private fallbackCodeGeneration(
    error: ErrorInfo,
    _analysis: AnalysisResult
  ): CodeGenerationResult {
    const safeModule = `(module
  ;; Auto-generated safe fallback module for ${error.module_name}
  ;; Error: ${error.error_type} - ${error.message}
  
  ;; Safe default function that returns 0
  (func (export "safe_default") (result i32)
    i32.const 0
  )
  
  ;; Error handler function
  (func (export "handle_error") (param $error_code i32) (result i32)
    ;; Log error and return safe value
    local.get $error_code
    ;; For now, just return the error code for debugging
  )
  
  ;; Memory for error context
  (memory (export "memory") 1)
)`;

    return {
      success: true,
      code: safeModule,
      language: "wat",
      explanation: "Generated safe fallback module with error handling",
    };
  }

  async fixError(error: ErrorInfo) {
    console.error(`\n[Evolver] Processing error in module: ${error.module_name}`);
    const startTime = Date.now();

    console.error("  → Analyzing error...");
    const analysis = await this.analyzeError(error);
    console.error(`  ✓ Severity: ${analysis.severity}`);
    console.error(`  ✓ Root cause: ${analysis.root_cause}`);
    console.error(`  ✓ Confidence: ${(analysis.confidence * 100).toFixed(0)}%`);

    console.error("  → Generating fix code...");
    const fixResult = await this.generateFixCode(error, analysis);

    const processingTime = Date.now() - startTime;

    if (fixResult.success) {
      console.error("  ✓ Code generated successfully");
      console.error(`  ✓ Language: ${fixResult.language}`);
      return {
        success: true,
        analysis,
        fix: fixResult,
        processing_time_ms: processingTime,
      };
    } else {
      console.error(`  ✗ Failed to generate code: ${fixResult.error}`);
      return {
        success: false,
        analysis,
        error: fixResult.error,
        processing_time_ms: processingTime,
      };
    }
  }

  async generateBestPracticeSuggestion(
    errorHistory: ErrorInfo[]
  ): Promise<string> {
    if (errorHistory.length === 0) {
      return "No error history available for analysis";
    }

    if (!this.client) {
      return "LLM not available for best practice suggestions";
    }

    const errorSummary = errorHistory
      .slice(-10)
      .map((e) => `- ${e.module_name}: ${e.error_type} - ${e.message}`)
      .join("\n");

    const prompt = `Based on the following error history in WebAssembly modules:

${errorSummary}

Provide 3-5 best practice recommendations to prevent these errors.
Keep the response concise and actionable.`;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.2,
        max_tokens: 300,
      });

      return response.choices[0]?.message?.content || "No recommendations available";
    } catch (error) {
      console.error("Error generating best practices:", error);
      return "Could not generate best practice suggestions";
    }
  }

  async generateModuleFromDescription(description: string): Promise<CodeGenerationResult> {
    if (!this.client) {
      return {
        success: false,
        code: "",
        language: "wat",
        explanation: "",
        error: "LLM not available",
      };
    }

    const prompt = `Generate a WebAssembly (WAT) module based on this description:

${description}

Return a JSON object with:
{
  "success": true,
  "code": "(module ... WAT code ...)",
  "language": "wat",
  "explanation": "What the module does"
}`;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 2000,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) throw new Error("Empty response");

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error("No JSON found");

      return JSON.parse(jsonMatch[0]) as CodeGenerationResult;
    } catch (error) {
      return {
        success: false,
        code: "",
        language: "wat",
        explanation: "",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
}
