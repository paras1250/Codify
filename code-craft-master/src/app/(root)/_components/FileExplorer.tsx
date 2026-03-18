"use client";

import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { 
  FileIcon, 
  FolderIcon, 
  PlusIcon, 
  Trash2Icon, 
  Edit2Icon,
  CheckIcon,
  XIcon
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const FileExplorer = () => {
  const { files, activeFileId, addFile, removeFile, renameFile, setActiveFile, language } = useCodeEditorStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [editFileName, setEditFileName] = useState("");
  const newFileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCreating && newFileInputRef.current) {
      newFileInputRef.current.focus();
    }
  }, [isCreating]);

  useEffect(() => {
    if (editingFileId && editFileInputRef.current) {
      editFileInputRef.current.focus();
    }
  }, [editingFileId]);

  const handleCreateCancel = () => {
    setIsCreating(false);
    setNewFileName("");
  };

  const handleCreateSubmit = () => {
    if (newFileName.trim()) {
      addFile(newFileName.trim());
    }
    handleCreateCancel();
  };

  const handleEditCancel = () => {
    setEditingFileId(null);
    setEditFileName("");
  };

  const handleEditSubmit = () => {
    if (editingFileId && editFileName.trim()) {
      renameFile(editingFileId, editFileName.trim());
    }
    handleEditCancel();
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0a0f]/80 backdrop-blur-xl border-r border-white/[0.05] p-4 select-none">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <FolderIcon className="w-4 h-4 text-blue-400" />
          Explorer
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="p-1.5 text-gray-400 hover:text-white hover:bg-white/5 rounded-md transition-colors"
          title="New File"
        >
          <PlusIcon className="w-4 h-4" />
        </button>
      </div>

      {/* File List */}
      <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
        {/* New File Input */}
        <AnimatePresence>
          {isCreating && (
            <motion.div
              key="new-file-input-container"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="flex items-center gap-2 px-2 py-1.5 bg-white/5 rounded-md border border-blue-500/50"
            >
              <FileIcon className="w-4 h-4 text-blue-400 shrink-0" />
              <input
                ref={newFileInputRef}
                type="text"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreateSubmit();
                  if (e.key === "Escape") handleCreateCancel();
                }}
                onBlur={() => {
                  if (newFileName.trim()) {
                    handleCreateSubmit();
                  } else {
                    handleCreateCancel();
                  }
                }}
                placeholder="filename.ext"
                className="w-full bg-transparent text-xs text-white focus:outline-none"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {files.map((file) => (
          <div
            key={file.id}
            onClick={() => setActiveFile(file.id)}
            className={`group flex items-center justify-between px-2 py-1.5 rounded-md cursor-pointer transition-colors
              ${activeFileId === file.id ? "bg-blue-500/10 text-blue-400" : "text-gray-400 hover:bg-white/5 hover:text-gray-200"}`}
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <FileIcon className={`w-4 h-4 shrink-0 ${activeFileId === file.id ? "text-blue-400" : "text-gray-500"}`} />
              
              {editingFileId === file.id ? (
                <input
                  ref={editFileInputRef}
                  type="text"
                  value={editFileName}
                  onChange={(e) => setEditFileName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleEditSubmit();
                    if (e.key === "Escape") handleEditCancel();
                  }}
                  onBlur={() => {
                    if (editFileName.trim()) {
                      handleEditSubmit();
                    } else {
                      handleEditCancel();
                    }
                  }}
                  className="w-full bg-transparent text-xs text-white focus:outline-none"
                  onClick={(e) => e.stopPropagation()}
                />
              ) : (
                <span className="text-xs truncate">{file.name}</span>
              )}
            </div>

            {/* Actions */}
            {!editingFileId && (
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button
                   onClick={(e) => {
                     e.stopPropagation();
                     setEditingFileId(file.id);
                     setEditFileName(file.name);
                   }}
                   className="p-1 hover:text-blue-400 hover:bg-blue-500/10 rounded"
                   title="Rename"
                 >
                   <Edit2Icon className="w-3 h-3" />
                 </button>
                 {files.length > 1 && (
                   <button
                     onClick={(e) => {
                       e.stopPropagation();
                       removeFile(file.id);
                     }}
                     className="p-1 hover:text-red-400 hover:bg-red-500/10 rounded"
                     title="Delete"
                   >
                     <Trash2Icon className="w-3 h-3" />
                   </button>
                 )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FileExplorer;
