import { useCallback, useMemo, useRef } from 'react';
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
import Image from 'next/image';

interface ChatComposerProps {
  inputValue: string;
  attachments: File[];
  onInputChange: (value: string) => void;
  onSendMessage: (message: string) => void;
  onToggleInternet: () => void;
  isInternetSearchEnabled: boolean;
  onMicToggle: () => void;
  isRecording: boolean;
  onPickAttachments: (files: File[]) => void;
  className?: string;
  formClassName?: string;
  attachmentChipClassName?: string;
}

export function ChatComposer({
  inputValue,
  attachments,
  onInputChange,
  onSendMessage,
  onToggleInternet,
  isInternetSearchEnabled,
  onMicToggle,
  isRecording,
  onPickAttachments,
  className = '',
  formClassName = 'flex h-16 w-full items-center gap-3 rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-4',
  attachmentChipClassName = 'inline-flex items-center gap-2 rounded-full bg-[var(--bg-tertiary)] px-3 py-1',
}: ChatComposerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const hasInput = useMemo(() => inputValue.trim().length > 0, [inputValue]);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmed = inputValue.trim();
      if (!trimmed) return;
      onSendMessage(trimmed);
      onInputChange('');
    },
    [inputValue, onInputChange, onSendMessage]
  );

  const handleAttachmentSelection = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files ? Array.from(event.target.files) : [];
      if (files.length) {
        onPickAttachments(files);
      }
      event.target.value = '';
    },
    [onPickAttachments]
  );

  const focusInput = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className={`w-full ${className}`}>
      {attachments.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
          {attachments.map((file) => (
            <span key={`${file.name}-${file.size}`} className={attachmentChipClassName}>
              <Image src="/file.svg" alt="Attachment" width={14} height={14} className="h-3.5 w-3.5" />
              {file.name}
            </span>
          ))}
        </div>
      )}

      <form className={formClassName} onSubmit={handleSubmit} onClick={(event) => event.target === event.currentTarget && focusInput()}>
        <input
          ref={inputRef}
          value={inputValue}
          onChange={(event) => onInputChange(event.target.value)}
          onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              const trimmed = inputValue.trim();
              if (trimmed) {
                onSendMessage(trimmed);
                onInputChange('');
              }
            }
          }}
          placeholder="How Can I help you Today?"
          className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            multiple
            onChange={handleAttachmentSelection}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--bg-card)]"
            aria-label="Add attachments"
          >
            <Image src="/file.svg" alt="Upload file" width={18} height={18} className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleInternet}
            aria-pressed={isInternetSearchEnabled}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
              isInternetSearchEnabled ? 'bg-[var(--accent-secondary)]/10 text-[var(--accent-secondary)] outline outline-1 outline-[var(--accent-secondary)]' : 'text-[var(--text-muted)] hover:bg-[var(--bg-card)]'
            }`}
            aria-label={`Internet search ${isInternetSearchEnabled ? 'enabled' : 'disabled'}`}
          >
            <Image src="/globe.svg" alt="Toggle internet" width={18} height={18} className="h-4 w-4" />
          </button>
          {!hasInput && (
            <button
              type="button"
              onClick={onMicToggle}
              aria-pressed={isRecording}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                isRecording
                  ? 'bg-[var(--color-error)]/10 text-[var(--color-error)] outline outline-1 outline-[var(--color-error)]/30 animate-pulse'
                  : 'bg-[var(--accent-secondary)] text-[var(--text-inverse)] hover:shadow-lg'
              }`}
              aria-label={isRecording ? 'Stop voice input' : 'Start voice input'}
            >
              <Image src="/mic.svg" alt="Voice input" width={18} height={18} className="h-5 w-5" />
            </button>
          )}
          {hasInput && (
            <button
              type="submit"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-secondary)] text-[var(--text-inverse)] shadow-lg transition hover:scale-105"
              aria-label="Send message"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
              >
                <path d="M3.4 20.6L21 12L3.4 3.4L3.39 10.27L15.75 12L3.39 13.73L3.4 20.6Z" />
              </svg>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default ChatComposer;
