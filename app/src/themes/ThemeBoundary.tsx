import { Component, type ComponentChildren } from 'preact';

/** Reports a theme that fails to draw, so the app can go back to the default one. */
export class ThemeBoundary extends Component<
  { onError: (error: unknown) => void; children: ComponentChildren },
  { failed: boolean }
> {
  state = { failed: false };

  componentDidCatch(error: unknown) {
    console.error('Theme failed to render', error);
    this.setState({ failed: true });
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
