'use client';

import { SwipeCard } from '@tokenroll/juice';
import '@tokenroll/juice/styles.css';

export default function Example({ id = 'swipe-card' }: { id?: string } = {}) {
  return <SwipeCard id={id} />;
}
