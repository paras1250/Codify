"use client";

import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { 
  Send, 
  User, 
  Bot, 
  Loader2, 
  Trash2,
  Code2
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import ReactSyntaxHighlighter from "react-syntax-highlighter";
import { atomOneDark } from "react-syntax-highlighter/dist/esm/styles/hljs";

const AIAssistance = () => {
  const { chatMessages, sendAssistantMessage, isChatLoading, clearChat, code, language } = useCodeEditorStore();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages, isChatLoading]);

  const handleSend = async () => {
    if (!input.trim() || isChatLoading) return;
    const message = input;
    setInput("");
    await sendAssistantMessage(message);
  };

  const renderContent = (content: string) => {
    return content.split('```').map((block, i) => {
      if (i % 2 === 1) {
        const lines = block.split('\n');
        const lang = lines[0].trim();
        const codeContent = lines.slice(1).join('\n').trim();
        return (
          <div key={i} className="rounded-lg overflow-hidden my-3 border border-white/[0.05] shadow-2xl">
            <div className="flex items-center justify-between px-3 py-1.5 bg-white/[0.03] border-b border-white/[0.05]">
                <div className="flex items-center gap-2 text-[10px] text-gray-400 font-medium">
                    <Code2 className="w-3 h-3" />
                    {lang || 'code'}
                </div>
            </div>
            <ReactSyntaxHighlighter
              language={lang || 'text'}
              style={atomOneDark}
              customStyle={{ margin: 0, padding: '12px', fontSize: '11px', background: '#050505' }}
            >
              {codeContent}
            </ReactSyntaxHighlighter>
          </div>
        );
      }
      return <span key={i} className="whitespace-pre-wrap">{block}</span>;
    });
  };

  return (
    <div className="flex flex-col h-full bg-black/20">
      {/* Chat Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar"
      >
        {chatMessages.length === 0 && !isChatLoading && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-50 grayscale scale-95 transition-all">
            <div className="p-4 bg-blue-500/5 rounded-full mb-4">
                <Bot className="w-10 h-10 text-blue-500/40" />
            </div>
            <p className="text-sm text-gray-400 font-medium">How can I help you with your code?</p>
            <p className="text-xs text-gray-500 mt-1 max-w-[200px]">
                Ask about optimization, refactoring, or bug fixes.
            </p>
          </div>
        )}

        <AnimatePresence initial={false}>
          {chatMessages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
            >
              <div className={`size-8 rounded-lg flex items-center justify-center shrink-0 border
                ${msg.role === "user" 
                  ? "bg-blue-500/10 border-blue-500/20 text-blue-400" 
                  : "bg-purple-500/10 border-purple-500/20 text-purple-400"}`}
              >
                {msg.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
              </div>

              <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm
                ${msg.role === "user"
                  ? "bg-blue-500/10 text-blue-50 border border-blue-500/10 rounded-tr-none"
                  : "bg-white/[0.03] text-gray-200 border border-white/[0.05] rounded-tl-none"}`}
              >
                {renderContent(msg.content)}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isChatLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex gap-3"
          >
            <div className="size-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <Bot className="size-4" />
            </div>
            <div className="bg-white/[0.03] border border-white/[0.05] rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-2">
                <Loader2 className="size-3 animate-spin text-purple-400" />
                <span className="text-[10px] text-gray-500 font-medium">Assistant is thinking...</span>
            </div>
          </motion.div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white/[0.02] border-t border-white/[0.05]">
        <div className="relative group">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask a question about your code..."
            className="w-full bg-black/40 border border-white/[0.05] rounded-xl px-4 py-3 pr-24 
              text-xs text-gray-200 placeholder:text-gray-600 focus:outline-none focus:ring-1 
              focus:ring-blue-500/40 transition-all resize-none custom-scrollbar min-h-[44px] max-h-[120px]"
            rows={1}
          />
          <div className="absolute right-2 bottom-2 flex items-center gap-2">
            {chatMessages.length > 0 && (
              <button
                onClick={clearChat}
                className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
                title="Clear chat"
              >
                <Trash2 className="size-4" />
              </button>
            )}
            <button
              onClick={handleSend}
              disabled={!input.trim() || isChatLoading}
              className="p-1.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 
                disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-blue-500/20"
            >
              {isChatLoading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            </button>
          </div>
        </div>
        <p className="text-[10px] text-gray-600 mt-2 text-center">
            Shift + Enter for new line. AI may generate inaccurate info.
        </p>
      </div>
    </div>
  );
};

export default AIAssistance;
