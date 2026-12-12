'use client';

import { useState } from 'react';
import { ReactionButton, useJuiceAgentNode } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'reaction-button' }: { id?: string } = {}) {
  const [pressed, setPressed] = useState(false);
  useJuiceAgentNode(id, 'ReactionButton', { pressed, count: 29 + Number(pressed) }, {
    toggle: () => setPressed(previous => !previous),
  });
  return <ReactionButton kind="heart" baseCount={29} pressed={pressed} onPressedChange={setPressed} />;
}
