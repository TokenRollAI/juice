'use client';

import { ToastStack } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'toast-stack' }: { id?: string } = {}) {
  return <ToastStack id={id} />;
}
