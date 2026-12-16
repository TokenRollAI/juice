import { Component, type ReactNode } from 'react';
import { Button, EmptyState } from '@tokenroll/juice';

export function LoadError({ title = 'Couldn’t load this view' }: { title?: string }) {
  return (
    <EmptyState
      variant="inline"
      role="alert"
      title={title}
      description="Check your connection and try again."
      actions={<Button variant="secondary" onClick={() => location.reload()}>Reload page</Button>}
    />
  );
}

export class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <LoadError /> : this.props.children;
  }
}
