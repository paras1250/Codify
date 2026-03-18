import { CodeEditorState } from "./../types/index";
import { LANGUAGE_CONFIG, getExtensionForLanguage } from "@/app/(root)/_constants";
import { create } from "zustand";
import { Monaco } from "@monaco-editor/react";

const getInitialState = () => {
  // if we're on the server, return default values
  if (typeof window === "undefined") {
    return {
      language: "javascript",
      fontSize: 16,
      theme: "vs-dark",
    };
  }

  // if we're on the client, return values from local storage bc localStorage is a browser API.
  const savedLanguage = localStorage.getItem("editor-language") || "javascript";
  const savedTheme = localStorage.getItem("editor-theme") || "vs-dark";
  const savedFontSize = localStorage.getItem("editor-font-size") || 16;

  return {
    language: savedLanguage,
    theme: savedTheme,
    fontSize: Number(savedFontSize),
  };
};

export const useCodeEditorStore = create<CodeEditorState>((set, get) => {
  const initialState = getInitialState();

  return {
    ...initialState,
    output: "",
    isRunning: false,
    isAnalyzing: false,
    aiInsights: null,
    showAI: false,
    ignoredMarkers: [],
    editorWidth: typeof window !== "undefined" ? Number(localStorage.getItem("editor-width")) || 45 : 45,
    aiWidth: typeof window !== "undefined" ? Number(localStorage.getItem("ai-width")) || 30 : 30,
    error: null,
    editor: null,
    files: [],
    activeFileId: null,
    chatMessages: [],
    isChatLoading: false,
    stdin: typeof window !== "undefined" ? localStorage.getItem("editor-stdin") || "" : "",
    executionResult: null,
    engine: (typeof window !== "undefined" ? (localStorage.getItem("editor-engine") as any) : "piston") || "piston",
    
    toggleAI: () => set((state) => ({ showAI: !state.showAI })),
    ignoreMarker: (markerHash: string) => set((state) => ({ 
      ignoredMarkers: [...state.ignoredMarkers, markerHash] 
    })),
    setEditorWidth: (width) => {
      localStorage.setItem("editor-width", width.toString());
      set({ editorWidth: width });
    },
    setAIWidth: (width) => {
      localStorage.setItem("ai-width", width.toString());
      set({ aiWidth: width });
    },
    getCode: () => {
      const { files, activeFileId, editor } = get();
      if (editor) return editor.getValue();
      const activeFile = files.find(f => f.id === activeFileId);
      return activeFile ? activeFile.content : "";
    },

    setEditor: (editor: any) => {
      const language = get().language;
      const savedFilesStr = localStorage.getItem(`editor-files-${language}`);
      const savedActiveFileId = localStorage.getItem(`editor-active-file-${language}`);
      const config = LANGUAGE_CONFIG[language];
      
      let initialFiles: { id: string, name: string, content: string }[] = [];
      let initialActiveId = savedActiveFileId;

      if (savedFilesStr) {
        try {
          initialFiles = JSON.parse(savedFilesStr);
        } catch (e) {
          console.error("Failed to parse saved files", e);
        }
      }

      if (initialFiles.length === 0) {
        // Fallback to old 'code' format or default
        const savedCode = localStorage.getItem(`editor-code-${language}`);
        const initialCode = savedCode || (config ? config.defaultCode : `// ${language} Playground\n\n`);
        const ext = getExtensionForLanguage(language);
        initialFiles = [{ id: "1", name: `main.${ext}`, content: initialCode }];
        initialActiveId = "1";
      }

      const activeFile = initialFiles.find(f => f.id === initialActiveId) || initialFiles[0];
      
      if (activeFile && editor) {
        editor.setValue(activeFile.content);
      }

      set({ editor, files: initialFiles, activeFileId: activeFile?.id || null });
    },

    setCode: (code: string) => {
      const { files, activeFileId, language } = get();
      if (!activeFileId) return;

      const updatedFiles = files.map(f => 
        f.id === activeFileId ? { ...f, content: code } : f
      );

      set({ files: updatedFiles });
      localStorage.setItem(`editor-files-${language}`, JSON.stringify(updatedFiles));
    },

    addFile: (name: string, content: string = "") => {
      const { files, language } = get();
      const newFile = {
        id: Math.random().toString(36).substring(2, 9),
        name,
        content: content || `// ${name}\n`
      };
      const updatedFiles = [...files, newFile];
      set({ files: updatedFiles, activeFileId: newFile.id });
      localStorage.setItem(`editor-files-${language}`, JSON.stringify(updatedFiles));
      localStorage.setItem(`editor-active-file-${language}`, newFile.id);
      
      const { editor } = get();
      if (editor) editor.setValue(newFile.content);
    },

    removeFile: (id: string) => {
      const { files, activeFileId, language } = get();
      if (files.length <= 1) return; // Don't delete the last file

      const updatedFiles = files.filter(f => f.id !== id);
      const newActiveId = activeFileId === id ? updatedFiles[0].id : activeFileId;

      set({ files: updatedFiles, activeFileId: newActiveId });
      localStorage.setItem(`editor-files-${language}`, JSON.stringify(updatedFiles));
      if (newActiveId) {
         localStorage.setItem(`editor-active-file-${language}`, newActiveId);
         const { editor } = get();
         const newActiveFile = updatedFiles.find(f => f.id === newActiveId);
         if (editor && newActiveFile) editor.setValue(newActiveFile.content);
      }
    },

    renameFile: (id: string, newName: string) => {
      const { files, language } = get();
      const updatedFiles = files.map(f => 
        f.id === id ? { ...f, name: newName } : f
      );
      set({ files: updatedFiles });
      localStorage.setItem(`editor-files-${language}`, JSON.stringify(updatedFiles));
    },

    setActiveFile: (id: string) => {
      const { files, language, editor } = get();
      const file = files.find(f => f.id === id);
      if (!file) return;

      set({ activeFileId: id });
      localStorage.setItem(`editor-active-file-${language}`, id);
      
      if (editor) {
        editor.setValue(file.content);
      }
    },

    setTheme: (theme: string) => {
      localStorage.setItem("editor-theme", theme);
      set({ theme });
    },

    setFontSize: (fontSize: number) => {
      localStorage.setItem("editor-font-size", fontSize.toString());
      set({ fontSize });
    },

    setStdin: (stdin: string) => {
      localStorage.setItem("editor-stdin", stdin);
      set({ stdin });
    },

    setEngine: (engine: "wandbox" | "piston") => {
      localStorage.setItem("editor-engine", engine);
      set({ engine });
    },

    setLanguage: (language: string) => {
      // Save current language code before switching
      const currentCode = get().getCode();
      if (currentCode) {
        localStorage.setItem(`editor-code-${get().language}`, currentCode);
      }

      localStorage.setItem("editor-language", language);

      const config = LANGUAGE_CONFIG[language];
      const nextCode = localStorage.getItem(`editor-code-${language}`) || (config ? config.defaultCode : `// ${language} Playground\n\n`);

      set({
        language,
        output: "",
        error: null,
        aiInsights: null, // Reset AI insights on language change
      });

      if (get().editor) {
        get().editor.setValue(nextCode);
      }
    },

    analyzeCode: async () => {
      const { language } = get();
      const code = get().getCode();
      if (!code) return;

      set({ isAnalyzing: true, error: null });

      try {
        const modes = ["explain", "security", "optimize", "visualize"] as const;
        const insights: any = {};

        // Run all AI analyses in parallel
        await Promise.all(
          modes.map(async (mode) => {
            const response = await fetch("/api/ai", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code, language, mode }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                let message = "AI analysis failed";
                try {
                  const data = JSON.parse(errorText);
                  message = data.error || data.message || message;
                } catch {
                  message = errorText || message;
                }
                throw new Error(message);
            }

            const data = await response.json();
            insights[mode] = data.result;
          })
        );

        set({ aiInsights: insights });
      } catch (error: any) {
        console.error("AI Analysis Error:", error);
        set({ error: `AI Analysis Failed: ${error.message}` });
      } finally {
        set({ isAnalyzing: false });
      }
    },

    runCode: async () => {
      const { language, stdin, files } = get();
      const code = get().getCode();

      if (!code) {
        set({ error: "Please enter some code" });
        return;
      }

      set({ isRunning: true, error: null, output: "" });

      try {
        const runtime = LANGUAGE_CONFIG[language];
        
        // Determine the engine to use. 
        // If the language doesn't have a wandboxId, we MUST use piston.
        let targetEngine = get().engine;
        if (targetEngine === "wandbox" && !runtime?.wandboxId) {
          targetEngine = "piston";
        }
        
        const response = await fetch("/api/executions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            language,
            code, // Keep for backward compatibility/single file fallback
            files, // Send all files
            engine: targetEngine,
            wandboxId: runtime?.wandboxId,
            pistonRuntime: runtime?.pistonRuntime || { language, version: "*" },
            stdin,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Execution failed");
        }

        if (data.error && !data.output) {
          set({
            error: data.error,
            executionResult: {
              code,
              output: "",
              error: data.error,
            },
          });
          return;
        }

        set({
          output: (data.output || "").trim(),
          error: data.error || null,
          executionResult: {
            code,
            output: (data.output || "").trim(),
            error: data.error || null,
          },
        });
      } catch (error) {
        console.error("Error running code:", error);
        const errorMsg = (error as any).message || "Error running code";
        set({
          error: `Error running code: ${errorMsg}`,
          executionResult: { code, output: "", error: `Error running code: ${errorMsg}` },
        });
      } finally {
        set({ isRunning: false });
      }
    },

    lintCode: async () => {
      const { language } = get();
      const code = get().getCode();
      if (!code || code.trim().length < 5) return [];

      try {
        const response = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, language, mode: "lint" }),
        });

        if (!response.ok) return [];

        const data = await response.json();
        // Clean markdown for JSON
        const cleanResult = data.result.replace(/```json/g, '').replace(/```/g, '').trim();
        const markers = JSON.parse(cleanResult);
        
        return Array.isArray(markers) ? markers : [];
      } catch (error) {
        console.error("AI Lint Error:", error);
        return [];
      }
    },

    sendAssistantMessage: async (message: string) => {
      const { language, chatMessages } = get();
      const code = get().getCode();
      const newMessage = { role: "user" as const, content: message };
      const updatedMessages = [...chatMessages, newMessage];
      
      set({ 
        chatMessages: updatedMessages,
        isChatLoading: true,
        error: null 
      });

      try {
        const response = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            code, 
            language, 
            mode: "chat",
            messages: updatedMessages 
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to get response from AI");
        }

        const data = await response.json();
        set((state) => ({
          chatMessages: [...state.chatMessages, { role: "assistant", content: data.result }],
        }));
      } catch (error: any) {
        console.error("AI Chat Error:", error);
        set({ error: `AI Assistant Error: ${error.message}` });
      } finally {
        set({ isChatLoading: false });
      }
    },

    clearChat: () => set({ chatMessages: [] }),
  };
});

export const getExecutionResult = () => useCodeEditorStore.getState().executionResult;
