import { useEffect, useRef, useState, type Ref } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { Button, IconButton } from '@tokenroll/juice';
import './feedback.css';

function useClipboard(text: string, onDenied?: () => void, onCopied?: () => void) {
  const [status, setStatus] = useState<'idle' | 'copying' | 'copied' | 'failed'>('idle');
  const generation = useRef(0);
  const pending = useRef(false);
  const timer = useRef<number>(undefined);
  useEffect(() => {
    setStatus('idle');
    return () => {
      generation.current++;
      pending.current = false;
      window.clearTimeout(timer.current);
    };
  }, [text]);
  async function copy() {
    if (pending.current) return;
    pending.current = true;
    const current = ++generation.current;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus('copying'), 150);
    let result: 'copied' | 'failed' = 'copied';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      result = 'failed';
    }
    if (current !== generation.current) return;
    pending.current = false;
    window.clearTimeout(timer.current);
    setStatus(result);
    timer.current = window.setTimeout(() => setStatus('idle'), 1800);
    if (result === 'failed') onDenied?.();
    else onCopied?.();
  }
  return { status, copy };
}

export function CopyAction({
  text,
  label = 'Copy',
  name,
  className = 'clip',
  onDenied,
  onCopied,
  successLabel = 'Copied',
  buttonRef,
}: {
  text: string;
  label?: string;
  successLabel?: string;
  name?: string;
  className?: string;
  onDenied?: () => void;
  onCopied?: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  const { copy, status } = useClipboard(text, onDenied, onCopied);
  const compact = className === 'site-copy-btn' || Boolean(name);
  const action = name ?? label;
  const current = status === 'copying' ? 'idle' : status;
  const feedback = {
    idle: action,
    copying: `${action}, copying`,
    copied: `${action}, copied`,
    failed: `${action}, copy failed`,
  };
  return (
    <Button
      ref={buttonRef}
      type="button"
      variant={compact ? 'ghost' : className === 'secondary' ? 'secondary' : 'primary'}
      className={`copy-action ${className}`}
      data-state={status}
      onClick={copy}
      aria-label={feedback[status]}
      aria-live="polite"
      loading={status === 'copying'}
      leftIcon={
        <span className="copy-symbol" aria-hidden="true">
          <Copy size={16} />
          <Check size={16} strokeWidth={2.5} />
          <X size={16} />
        </span>
      }
    >
      {/* Reserve the widest caption throughout the press, reply and reset. */}
      <span className="copy-caption" aria-hidden="true">
        <span data-visible={current === 'idle'}>{label}</span>
        <span data-visible={current === 'copied'}>{successLabel}</span>
        <span data-visible={current === 'failed'}>{compact ? 'Failed' : 'Copy failed'}</span>
      </span>
    </Button>
  );
}

// The manual field contains the exact payload, without line numbers or markup.
// Keep it next to the source even when clipboard access is blocked in an embed.
export function useCopyField(text: string, name?: string, className = 'site-copy-btn') {
  const trigger = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const [manual, show] = useState(false);
  useEffect(() => {
    show(false);
  }, [text]);

  function close() {
    show(false);
    trigger.current?.focus({ preventScroll: true });
  }

  return {
    copyButton: (
      <CopyAction
        label={name ? 'Copy' : 'Copy for AI'}
        name={name}
        className={name ? className : 'clip'}
        text={text}
        buttonRef={trigger}
        onCopied={manual ? close : undefined}
        onDenied={() => {
          if (field.current) {
            field.current.focus();
            field.current.select();
          } else show(true);
        }}
      />
    ),
    manualCopy: manual && (
      <div
        className="site-manual-copy enter"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
          }
        }}
      >
        <div>
          <span>Clipboard unavailable. Copy the selected text.</span>
          <IconButton label={name ? 'Close manual copy' : 'Close prompt'} variant="ghost" onClick={close}>
            <X size={15} />
          </IconButton>
        </div>
        <textarea
          aria-label={name ? name + ' manually' : 'Complete AI prompt'}
          ref={field}
          value={text}
          readOnly
          autoFocus
          onFocus={(event) => event.currentTarget.select()}
        />
      </div>
    ),
  };
}
