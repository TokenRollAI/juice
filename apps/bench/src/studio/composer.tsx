'use client';

import { Composer } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'ai-composer' }: { id?: string } = {}) {
  return <Composer id={id} demo />;
}
