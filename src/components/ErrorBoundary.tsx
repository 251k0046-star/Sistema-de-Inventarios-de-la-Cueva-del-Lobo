import React from 'react';

interface State {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', isQuotaError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    const msg = error?.message || 'Error inesperado en la aplicación.';
    const isQuotaError = msg.toLowerCase().includes('quota exceeded');
    return { hasError: true, message: msg, isQuotaError };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">
              {this.state.isQuotaError
                ? 'Límite de cuota diaria de Firestore alcanzado'
                : 'Se produjo un error de conexión o permisos'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {this.state.isQuotaError
                ? 'La cuota gratuita diaria de operaciones en Firestore se ha agotado. Se restablecerá automáticamente el día de mañana.'
                : 'No fue posible completar la operación solicitada con la base de datos. Revisa tu sesión o recarga la página.'}
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono text-slate-700 break-words max-h-36 overflow-y-auto">
              {this.state.message}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-teal-700 text-white rounded-lg hover:bg-teal-800 transition-colors"
            >
              Recargar sistema
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
