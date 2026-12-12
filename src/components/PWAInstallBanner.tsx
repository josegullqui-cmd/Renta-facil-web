import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X, Share } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
  showFallbackGuide?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  showFallbackGuide = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  if (!isInstallable && !isIOS && !showFallbackGuide) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'full'
            ? 'organic-btn-secondary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs cursor-pointer'
            : 'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--secondary-bg)] text-[var(--secondary-text)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer'
        }
        title="Instalar RentaFácil en tu celular"
      >
        {isIOS ? (
          <Smartphone className="w-4 h-4 shrink-0 text-[var(--secondary)]" />
        ) : (
          <Download className="w-4 h-4 shrink-0 text-[var(--secondary)]" />
        )}
        <span className={variant === 'compact' ? 'hidden sm:inline' : ''}>
          {isInstallable ? 'Instalar app en celular' : 'Cómo instalar en celular'}
        </span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="organic-modal max-w-sm w-full p-6 space-y-4 animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[var(--secondary-bg)] text-[var(--secondary-text)] flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    Instalar en tu celular
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Acceso directo sin barra del navegador
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Cerrar instrucciones"
                className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono-tech font-bold text-[var(--primary)]">1.</span>
                  <span>
                    Abre este enlace en <strong className="text-[var(--text-primary)]">Safari</strong> y toca{' '}
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                      <Share className="w-3 h-3" /> Compartir
                    </span>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-tech font-bold text-[var(--primary)]">2.</span>
                  <span>
                    Selecciona <strong className="text-[var(--text-primary)]">Agregar a pantalla de inicio</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-tech font-bold text-[var(--primary)]">3.</span>
                  <span>
                    Toca <strong className="text-[var(--text-primary)]">Agregar</strong> para abrirla como app independiente.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-mono-tech font-bold text-[var(--primary)]">1.</span>
                  <span>
                    Abre el enlace en <strong className="text-[var(--text-primary)]">Google Chrome</strong> en tu teléfono.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-tech font-bold text-[var(--primary)]">2.</span>
                  <span>
                    Toca el menú <strong className="text-[var(--text-primary)]">(⋮)</strong> y elige{' '}
                    <strong className="text-[var(--text-primary)]">Instalar aplicación</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-tech font-bold text-[var(--primary)]">3.</span>
                  <span>
                    Quedará instalada con caché sin conexión y sincronización en tu nube privada.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="organic-btn-primary w-full text-sm cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-4 right-4 sm:right-auto z-50 flex items-center gap-2 rounded-2xl bg-[var(--warning-bg)] border border-[var(--warning-text)]/30 px-4 py-2.5 text-xs font-semibold text-[var(--warning-strong)] no-print">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Sin conexión — tus cambios se guardan localmente y se sincronizan al volver.</span>
    </div>
  );
};
