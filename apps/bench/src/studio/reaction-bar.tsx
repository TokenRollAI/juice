'use client';

import { useState } from 'react';
import { ReactionBar, useJuiceAgentNode, type ReactionKind } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

const items = [
  { kind: 'heart', baseCount: 24 }, { kind: 'clap', baseCount: 5 },
  { kind: 'spark' }, { kind: 'fire' }, { kind: 'smile' },
] as const;

export default function Example({ id = 'reaction-bar' }: { id?: string } = {}) {
  const [selected, setSelected] = useState<ReactionKind[]>(['clap']);
  const [open, setOpen] = useState(false);
  useJuiceAgentNode(id, 'ReactionBar', { selected, open }, {
    toggle: (payload: unknown) => {
      const kind = items.find(item => item.kind === payload)?.kind;
      if (!kind) return false;
      setSelected(old => old.includes(kind) ? old.filter(key => key !== kind) : [...old, kind]);
      setOpen(false);
    },
    setOpen: (next: unknown) => typeof next === 'boolean' ? setOpen(next) : false,
  });
  return <ReactionBar items={items} value={selected} onChange={setSelected} open={open} onOpenChange={setOpen} />;
}
