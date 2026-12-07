import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Icon } from './Icon';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado en la interfaz.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleHome = () => {
    this.setState({ hasError: false, message: '' });
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="error-boundary-shell">
        <section className="m3-card-elevated error-boundary-card" role="alert">
          <span className="error-boundary-icon">
            <Icon name="warning" filled size={32} />
          </span>
          <h1 className="font-display" style={{ margin: '12px 0 8px', fontSize: '1.65rem', fontWeight: 500 }}>
            Algo salió mal en esta vista
          </h1>
          <p style={{ margin: '0 0 18px', color: 'var(--md-sys-color-on-surface-variant)', lineHeight: 1.5 }}>
            Ocurrió un error inesperado al renderizar la pantalla. Puedes recargar la aplicación o volver al inicio.
          </p>
          {this.state.message && (
            <pre className="error-boundary-detail">{this.state.message}</pre>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 18 }}>
            <button type="button" className="m3-btn m3-btn-primary" onClick={this.handleReload}>
              <Icon name="refresh" size={18} />
              <span>Recargar página</span>
            </button>
            <button type="button" className="m3-btn m3-btn-outlined" onClick={this.handleHome}>
              <Icon name="home" size={18} />
              <span>Volver al inicio</span>
            </button>
          </div>
        </section>
      </div>
    );
  }
}
