import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import CodeExecution from "@/models/CodeExecution";

// POST /api/executions — execute code via Wandbox or local Piston and save result
export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { language, code, files, wandboxId, stdin, pistonRuntime, engine: requestedEngine } = body;

    // Use files array if provided, fallback to single code string
    const executionFiles = files && files.length > 0 
      ? files 
      : [{ name: `main.${pistonRuntime?.language || language}`, content: code }];

    if (!executionFiles || executionFiles.length === 0 || !executionFiles[0].content) {
      return NextResponse.json({ error: "Code files are required" }, { status: 400 });
    }

    const engine = requestedEngine || process.env.EXECUTION_ENGINE || "wandbox";
    const pistonUrl = process.env.PISTON_URL || "http://localhost:2000";

    let output = "";
    let error = "";

    if (engine === "piston") {
      // 1. Execute via LOCAL Piston (Docker)
      try {
        const lang = pistonRuntime?.language || language;
        const extensionMap: Record<string, string> = {
          javascript: "js",
          typescript: "ts",
          python: "py",
          java: "java",
          go: "go",
          rust: "rs",
          cpp: "cpp",
          csharp: "cs",
          ruby: "rb",
          swift: "swift",
          bash: "sh",
        };
        const ext = extensionMap[lang] || "txt";

        const response = await fetch(`${pistonUrl}/api/v2/execute`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            language: lang,
            version: "*", // Always use latest installed version for local Piston
            files: executionFiles,
            stdin: stdin || "",
          }),
        });

        const data = await response.json();
        if (data.message) {
          error = data.message;
        } else if (data.run) {
          output = data.run.stdout || "";
          error = data.run.stderr || "";
          if (data.run.output && !output && !error) output = data.run.output;
        }
      } catch (execErr) {
        console.error("Local Piston error:", execErr);
        error = "Local Piston engine not found. Ensure Docker container is running.";
      }
    } else {
      // 2. Execute via Wandbox API (Public)
      if (!wandboxId) return NextResponse.json({ error: "wandboxId is required for public execution" }, { status: 400 });
      
      try {
        // Wandbox expects a single 'code' and optionally an array of 'codes' for additional files
        const mainFile = executionFiles[0];
        const additionalFiles = executionFiles.slice(1).map((f: any) => ({
          file: f.name,
          code: f.content
        }));

        const response = await fetch("https://wandbox.org/api/compile.json", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            compiler: wandboxId,
            code: mainFile.content,
            codes: additionalFiles.length > 0 ? additionalFiles : undefined,
            stdin: stdin || "",
            save: true,
          }),
        });

        const data = await response.json();
        if (data.program_message || data.compiler_message) {
          output = data.program_output || "";
          error = data.program_error || data.compiler_error || data.program_message || data.compiler_message || "";
        } else {
          output = data.program_output || "";
          error = data.program_error || data.compiler_error || "";
        }
      } catch (execErr) {
        console.error("Wandbox execution error:", execErr);
        error = "Execution service unavailable or timed out";
      }
    }

    // 2. Save result to MongoDB (saved code is combination of all files for simplicity or just main)
    const savedCode = executionFiles.map((f: any) => `// ${f.name}\n${f.content}`).join('\n\n');
    const execution = await CodeExecution.create({ 
      language: language || "unknown", 
      code: savedCode, 
      output: output.trim(), 
      error: error.trim() || null 
    });

    return NextResponse.json(
      { 
        ...execution.toObject(), 
        _id: execution._id.toString(),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/executions error:", err);
    return NextResponse.json({ error: "Failed to process execution" }, { status: 500 });
  }
}
