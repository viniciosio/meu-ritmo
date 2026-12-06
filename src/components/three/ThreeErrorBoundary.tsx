import { Component, type ReactNode } from 'react'

/** Catches WebGL/loader failures so the rest of the page keeps working. */
export class ThreeErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.warn('3D indisponível:', err)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
