'use client';

import { useEffect, useRef, useState } from 'react';
import { ProgressButton, useJuiceAgentNode, type ProgressButtonStatus } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

const lines = ['# Release notes', '## Review', 'Compare drafts.', '## Export', 'Save notes as Markdown.'];

export default function Example({ id = 'progress-button' }: { id?: string } = {}) {
  const [status, setStatus] = useState<ProgressButtonStatus>('idle');
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | null>(null);
  const file = useRef<Blob | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearInterval(timer.current); }, []);

  function start() {
    if (timer.current !== null || file.current) return false;
    setStatus('pending');
    setProgress(0);
    const parts: string[] = [];
    // A local export in small batches. Only finished lines count towards progress.
    timer.current = window.setInterval(() => {
      try {
        parts.push(lines[parts.length]! + '\n');
        setProgress(100 * parts.length / lines.length);
        if (parts.length < lines.length) return;
        file.current = new Blob(parts, { type: 'text/markdown' });
        setStatus('success');
      } catch {
        setStatus('error');
      }
      window.clearInterval(timer.current!);
      timer.current = null;
    }, 240);
  }
  function cancel() {
    if (timer.current === null) return false;
    window.clearInterval(timer.current);
    timer.current = null;
    setProgress(0);
    setStatus('idle');
  }
  function download() {
    if (!file.current) return;
    const href = URL.createObjectURL(file.current);
    const link = document.createElement('a');
    link.href = href;
    link.download = 'release-notes.md';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    file.current = null;
    setProgress(0);
    setStatus('idle');
  }
  useJuiceAgentNode(id, 'ProgressButton', { status, progress }, { start, cancel });
  return <ProgressButton status={status} progress={progress} onStart={start} onCancel={cancel}
    labels={{ success: 'Download .md' }} onSuccessAction={download} />;
}
