'use client';

import { SwipeCard } from '@tokenroll/juice';

export default function Example({ id = 'swipe-card' }: { id?: string } = {}) {
  return <SwipeCard id={id} />;
}
