import { Component } from 'react';
import { tr } from '../utils/i18n.js';

// Catches rendering errors so one broken page never blanks the whole app (also shown if a lazy chunk fails to load)
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('Page error:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container py-5 text-center" role="alert">
        <h1 className="h3">{tr('err.boundary.title')}</h1>
        <p className="text-muted">{tr('err.boundary.text')}</p>
        <button className="btn btn-primary me-2" onClick={() => window.location.reload()}>{tr('err.boundary.retry')}</button>
        <a className="btn btn-outline-secondary" href="/">{tr('nf.home')}</a>
      </div>
    );
  }
}
