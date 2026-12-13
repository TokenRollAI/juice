'use client';

import { ToastStack } from '@tokenroll/juice';

export default function Example({ id = 'toast-stack' }: { id?: string } = {}) {
  return <ToastStack id={id} />;
}
