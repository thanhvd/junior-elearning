import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    // Never clears storage: reloading keeps the child's work.
    return (
      <main className="card error-page" role="alert">
        <h1>Something went wrong.</h1>
        <p>Reload the page.</p>
        <button type="button" className="action" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    )
  }
}
