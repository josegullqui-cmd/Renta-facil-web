import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Ocurrió un problema inesperado al sincronizar tus datos.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message);
        if (parsed?.error) {
          if (String(parsed.error).toLowerCase().includes('permission')) {
            friendly =
              'Acceso denegado por la nube privada. Verifica que iniciaste sesión con tu cuenta autorizada.';
          } else if (String(parsed.error).toLowerCase().includes('quota')) {
            friendly =
              'Se alcanzó el límite diario gratuito de sincronización. Se restablece automáticamente mañana.';
          } else {
            friendly = `Error de sincronización: ${parsed.error}`;
          }
        }
      } catch {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)] flex items-center justify-center p-5">
          <div className="organic-modal max-w-md w-full p-7 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--danger-bg)] text-[var(--danger-text)] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
              No pudimos completar esta operación
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="organic-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recargar aplicación</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
