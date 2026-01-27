import React, { useRef, useEffect } from 'react';
import {
  Plus,
  Paperclip,
  Mic,
  AudioLines,
  ArrowRight,
  ArrowUp,
  Search,
  FileText,
  X,
  Pencil,
  Sparkles,
  RotateCw,
  Send,
  LucideIcon,
  MicOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface UnifiedInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (text: string, files: { file: File, preview: string }[]) => void;
  placeholder?: string;
  leftIconType?: 'plus' | 'paperclip' | 'search';
  rightButtonType?: 'wave' | 'arrow' | 'none';
  className?: string;
  autoFocus?: boolean;
}

export const UnifiedInput: React.FC<UnifiedInputProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = "Ask anything",
  leftIconType = 'plus',
  rightButtonType = 'wave',
  className,
  autoFocus = false,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachedFiles, setAttachedFiles] = React.useState<{ file: File, preview: string }[]>([]);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const [isListening, setIsListening] = React.useState(false);
  const recognitionRef = useRef<any>(null);
  const silenceTimer = useRef<NodeJS.Timeout | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);

  // Keep refs updated
  useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
  }, [value, onChange]);

  const isValueEmpty = value.trim() === '';
  const isAttached = attachedFiles.length > 0;
  const showSendButton = !isValueEmpty || isAttached || isProcessing;

  // Track previous isProcessing state to detect when submission completes
  const wasProcessingRef = useRef(false);
  
  // Refocus textarea after processing completes
  useEffect(() => {
    if (wasProcessingRef.current && !isProcessing) {
      // Processing just finished, refocus the textarea
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    }
    wasProcessingRef.current = isProcessing;
  }, [isProcessing]);

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [autoFocus]);

  const stopListening = (reason: 'silence' | 'manual' = 'manual') => {
    try {
      if (recognitionRef.current) {
        if (reason === 'manual') {
          recognitionRef.current.abort(); // Immediately stop listening
        } else {
          recognitionRef.current.stop(); // Stop but process pending results
        }

        setIsListening(false);
        if (silenceTimer.current) clearTimeout(silenceTimer.current);

        if (reason === 'silence') {
          toast.info("Voice input stopped due to silence");
        }
      }
    } catch (error) {
      console.error("Error stopping recognition:", error);
      setIsListening(false);
    }
  };

  const resetSilenceTimer = () => {
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    silenceTimer.current = setTimeout(() => {
      stopListening('silence');
    }, 20000); // 20 seconds
  };

  // Initialize Speech Recognition
  useEffect(() => {
    if (typeof window !== 'undefined' && 'webkitSpeechRecognition' in window) {
      // @ts-ignore
      const recognition = new window.webkitSpeechRecognition();
      recognition.continuous = true; // Keep listening
      recognition.interimResults = true; // Show results as they are spoken
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        resetSilenceTimer();
        setIsListening(true); // Ensure state is synced
      };

      recognition.onresult = (event: any) => {
        resetSilenceTimer(); // Reset on any speech
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        // Append to current value if needed, or just set it
        const currentValue = valueRef.current;
        if (finalTranscript && onChangeRef.current) {
          onChangeRef.current(currentValue ? `${currentValue} ${finalTranscript}` : finalTranscript);
        }
      };

      recognition.onerror = (event: any) => {
        // Ignore aborted error which happens on manual stop
        if (event.error === 'aborted') {
          setIsListening(false);
          return;
        }
        console.error('Speech recognition error', event.error);
        setIsListening(false);
        if (silenceTimer.current) clearTimeout(silenceTimer.current);
        toast.error("Voice input error: " + event.error);
      };

      recognition.onend = () => {
        setIsListening(false);
        if (silenceTimer.current) clearTimeout(silenceTimer.current);
      };

      recognitionRef.current = recognition;

      return () => {
        if (recognition) {
          recognition.abort();
        }
        if (silenceTimer.current) clearTimeout(silenceTimer.current);
      };
    }
  }, []); // Empty dependency array ensures instance is stable

  const toggleListening = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!recognitionRef.current) {
      toast.error("Speech recognition not supported in this browser.");
      return;
    }

    if (isListening) {
      stopListening('manual');
      toast.info("Voice input stopped");
    } else {
      try {
        setIsListening(true); // Optimistically set to true to prevent double-clicks
        recognitionRef.current.start();
        toast.info("Listening...");
      } catch (err: any) {
        // If it's already started, that's fine, we just sync the state
        if (err.error === 'not-allowed' || err.name === 'NotAllowedError') {
          toast.error("Microphone access denied.");
          setIsListening(false);
          return;
        }

        if (err.message && err.message.includes('already started')) {
          console.log("Recognition already started, syncing state.");
          return;
        }

        console.error("Start error:", err);
        setIsListening(false);
        toast.error("Could not start voice input.");
      }
    }
  };


  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleInternalSubmit();
    }
  };

  const handleInternalSubmit = async () => {
    if (isListening) {
      stopListening('manual');
    }

    if ((isValueEmpty && !isAttached) || isProcessing) return;

    setIsProcessing(true);
    // Visual feedback delay
    await new Promise(resolve => setTimeout(resolve, 800));

    // Pass value and attachments
    onSubmit(value, attachedFiles);

    // Clear state
    onChange('');
    setAttachedFiles(prev => {
      prev.forEach(item => {
        if (item.preview) URL.revokeObjectURL(item.preview);
      });
      return [];
    });
    setIsProcessing(false);
  };

  const handlePlusClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      const newAttachments = files.map(file => ({
        file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : ''
      }));
      setAttachedFiles(prev => [...prev, ...newAttachments]);
      toast.success(`Attached ${files.length} ${files.length === 1 ? 'file' : 'files'}`);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    const fileToRemove = attachedFiles[index];
    if (fileToRemove.preview) URL.revokeObjectURL(fileToRemove.preview);
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <motion.div
      layout
      transition={{
        type: "spring",
        stiffness: 400,
        damping: 40,
        mass: 1,
        layout: { duration: 0.35, ease: [0.23, 1, 0.32, 1] }
      }}
      onClick={() => textareaRef.current?.focus()}
      className={cn(
        "relative w-full bg-white/80 backdrop-blur-xl flex flex-col shadow-[0_8px_32px_rgba(0,0,0,0.04)] border transition-all duration-500 overflow-hidden cursor-text",
        isAttached
          ? "rounded-[32px] p-6 border-black/[0.05]"
          : "rounded-[28px] px-4 py-2 border-black/[0.08] min-h-[56px] justify-center",
        isFocused && "border-zinc-300 ring-1 ring-black/[0.03]",
        isProcessing && "border-cyan-500/20 shadow-[0_0_40px_rgba(6,182,212,0.1)]",
        isListening && "border-red-500/20 shadow-[0_0_40px_rgba(239,68,68,0.1)]",
        className
      )}
    >
      {/* Aurora/Northern Lights Background Effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div
          animate={{
            x: isProcessing ? [-20, 20, -20] : [0, 10, 0],
            opacity: isProcessing ? [0.4, 0.7, 0.4] : [0.1, 0.2, 0.1],
            scale: isProcessing ? [1, 1.1, 1] : 1
          }}
          transition={{ duration: isProcessing ? 3 : 10, repeat: Infinity, ease: "linear" }}
          className={cn(
            "absolute -top-[100%] -left-[50%] w-[200%] h-[300%] bg-[radial-gradient(circle_at_50%_50%,rgba(16,185,129,0.15),rgba(6,182,212,0.1),rgba(59,130,246,0.08),transparent_60%)] blur-[100px]",
            isListening && "bg-[radial-gradient(circle_at_50%_50%,rgba(239,68,68,0.15),rgba(249,115,22,0.1),transparent_60%)]"
          )}
        />
        {isProcessing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-gradient-to-tr from-emerald-500/5 via-transparent to-blue-500/5 animate-pulse"
          />
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        multiple
      />

      {/* Attachment Preview Section */}
      <AnimatePresence initial={false}>
        {isAttached && (
          <motion.div
            key="attachment-previews"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{
              height: { type: "spring", stiffness: 400, damping: 40 },
              opacity: { duration: 0.2, delay: 0.1 }
            }}
            className="relative w-full mb-3 z-10"
          >
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 mask-linear-fade">
              {attachedFiles.map((item, idx) => {
                if (!item || !item.file) return null;
                return (
                  <motion.div
                    layout
                    key={`${item.file.name}-${idx}`}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="relative group flex items-center gap-2 p-1.5 pr-7 h-11 bg-[var(--bg-tertiary)] border border-[var(--border-primary)] rounded-xl shrink-0 max-w-[180px]"
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 overflow-hidden bg-white border border-black/5">
                      {item.preview ? (
                        <img src={item.preview} alt="preview" className="w-full h-full object-cover" />
                      ) : (
                        <FileText className="w-4 h-4 text-gray-400" />
                      )}
                    </div>

                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-[11px] font-medium text-[var(--text-primary)] truncate">
                        {item.file.name}
                      </span>
                      <span className="text-[9px] text-[var(--text-muted)] leading-none">
                        {(item.file.size / 1024).toFixed(0)}KB
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(idx);
                      }}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-primary)] hover:text-red-500 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input Control Row */}
      <motion.div
        layout="position"
        className={cn(
          "relative flex items-start w-full gap-2 z-20",
          isAttached ? "min-h-[48px]" : "min-h-[40px]"
        )}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePlusClick();
          }}
          disabled={isProcessing}
          className="w-10 h-10 flex items-center justify-center text-zinc-400 hover:text-black transition-colors shrink-0 mt-0.5 disabled:opacity-50"
        >
          <Plus className="w-6 h-6 stroke-[1.5px]" />
        </button>

        <div className="flex-1 flex flex-col py-2 min-w-0">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => {
              if (isListening) stopListening('manual');
              onChange(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            disabled={isProcessing}
            placeholder={isListening ? "Listening..." : (isProcessing ? "Sending..." : placeholder)}
            className="w-full bg-transparent border-none focus:outline-none text-[17px] text-zinc-800 placeholder:text-zinc-400 font-medium resize-none max-h-[200px] leading-relaxed no-scrollbar disabled:opacity-50 relative z-30 min-h-[26px] pointer-events-auto"
          />
        </div>

        <div className="flex items-center gap-1 shrink-0 mt-0.5">
          {!showSendButton && (
            <motion.button
              type="button"
              disabled={isProcessing}
              onClick={toggleListening}
              animate={{
                scale: isListening ? [1, 1.1, 1] : 1,
                backgroundColor: isListening ? "#FEE2E2" : "rgba(0,0,0,0)"
              }}
              transition={{
                scale: { repeat: isListening ? Infinity : 0, duration: 1.5 },
                backgroundColor: { duration: 0.2 }
              }}
              className={cn(
                "w-10 h-10 flex items-center justify-center transition-colors disabled:opacity-50 rounded-full",
                isListening ? "text-red-500" : "text-zinc-400 hover:text-black"
              )}
            >
              {isListening ? <MicOff className="w-5 h-5 stroke-[1.5px]" /> : <Mic className="w-5 h-5 stroke-[1.5px]" />}
            </motion.button>
          )}

          {showSendButton && (
            <motion.button
              layout
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleInternalSubmit}
              disabled={isProcessing || (isValueEmpty && !isAttached)}
              whileHover={{ scale: isProcessing ? 1 : 1.02 }}
              whileTap={{ scale: isProcessing ? 1 : 0.98 }}
              className={cn(
                "w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 relative overflow-hidden",
                (isValueEmpty && !isAttached && !isProcessing) ? "bg-[#F3F4F6] text-zinc-300" : "bg-[#0D0D15] text-white"
              )}
            >
              <AnimatePresence mode="wait">
                {isProcessing ? (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0, rotate: 0 }}
                    animate={{ opacity: 1, rotate: 360 }}
                    exit={{ opacity: 0 }}
                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  >
                    <RotateCw className="w-5 h-5" />
                  </motion.div>
                ) : (
                  <motion.div
                    key='arrow'
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.15 }}
                  >
                    <ArrowUp className="w-5 h-5 stroke-[2.5px]" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Subtle Glow on Send Button when active */}
              {(!isValueEmpty || isAttached) && !isProcessing && (
                <motion.div
                  layoutId="btn-glow"
                  className="absolute inset-0 bg-gradient-to-tr from-cyan-500/20 via-transparent to-emerald-500/20 pointer-events-none"
                />
              )}
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};