import { Component, type ReactNode } from 'react';

export class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="site-loading" role="alert">
        <p>Couldn’t load this view. Check your connection and try again.</p>
        <button type="button" className="secondary" onClick={() => location.reload()}>
          Reload page
        </button>
      </div>
    );
  }
}
