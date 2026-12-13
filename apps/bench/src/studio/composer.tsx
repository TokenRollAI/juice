'use client';

import { Composer } from '@tokenroll/juice';

export default function Example({ id = 'ai-composer' }: { id?: string } = {}) {
  return <Composer id={id} demo />;
}
