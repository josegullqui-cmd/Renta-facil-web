import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  LogOut,
  Lock,
  Sparkles,
  Building2,
  Cloud,
  MessageCircle,
  FileText,
  Sun,
  Moon,
  ShieldCheck,
} from 'lucide-react';
import { RentaFacilLogo } from './RentaFacilLogo';
import { PWAInstallButton } from './PWAInstallBanner';
import { AUTHORIZED_OWNER_EMAIL } from '../services/firebase';
import { LOGIN_HERO_IMAGE } from '../data/seedData';
import { ThemeMode } from '../types';

interface CloudAuthGateProps {
  authReady: boolean;
  user: User | null;
  isAuthorized: boolean;
  isSigningIn: boolean;
  authError: string | null;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const CloudAuthGate: React.FC<CloudAuthGateProps> = ({
  authReady,
  user,
  isAuthorized,
  isSigningIn,
  authError,
  themeMode,
  onToggleTheme,
  onSignIn,
  onSignOut,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center p-6 gap-4">
        <RentaFacilLogo size="lg" showWordmark />
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Conectando con tu espacio privado...
        </p>
      </div>
    );
  }

  if (user && !isAuthorized) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-5">
        <div className="organic-modal max-w-md w-full p-7 sm:p-8 space-y-5 text-center animate-modal-pop">
          <div className="flex justify-center">
            <RentaFacilLogo size="md" showWordmark />
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[var(--danger-bg)] text-[var(--danger-text)] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Espacio privado de propietario
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Iniciaste sesión como{' '}
              <strong className="text-[var(--text-primary)]">{user.email}</strong>, pero esta
              cartera está configurada exclusivamente para{' '}
              <strong className="text-[var(--primary)]">{AUTHORIZED_OWNER_EMAIL}</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="organic-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 text-sm cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cambiar de cuenta Google</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-[920px] rounded-[24px] overflow-hidden border border-[var(--border)] bg-[var(--surface)] grid grid-cols-1 md:grid-cols-12">
        {/* Panel Izquierdo: Hero Arquitectónico con degradado Espresso #3A3528 al 92% */}
        <div className="md:col-span-7 relative min-h-[300px] md:min-h-[520px] bg-[#3A3528] flex flex-col justify-between p-6 sm:p-8 overflow-hidden">
          {!heroImgFailed && (
            <img
              src={LOGIN_HERO_IMAGE}
              alt="Arquitectura residencial cálida en Ecuador"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(58, 53, 40, 0.32) 0%, rgba(58, 53, 40, 0.52) 45%, rgba(58, 53, 40, 0.92) 82%, rgba(58, 53, 40, 0.96) 100%)',
            }}
          />

          <div className="relative z-10 flex items-center justify-between">
            <RentaFacilLogo size="md" showWordmark onDarkHero />
          </div>

          <div className="relative z-10 space-y-5 mt-16 md:mt-0">
            <div className="space-y-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EFE7DA] leading-tight">
                Tu cartera de arriendos clara, ordenada y siempre contigo
              </h1>
              <p className="text-sm text-[#CEC4B2] leading-relaxed max-w-md">
                Controla casas, contratos, cobros mensuales, mora automática y gastos de servicios
                en un solo espacio privado sincronizado con tu celular.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#2E2923]/85 border border-[#574E3D] text-[#EFE7DA]">
                <Cloud className="w-3.5 h-3.5 text-[#E08E73]" />
                <span>Caché Offline</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#2E2923]/85 border border-[#574E3D] text-[#EFE7DA]">
                <MessageCircle className="w-3.5 h-3.5 text-[#9DB674]" />
                <span>WhatsApp +593</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#2E2923]/85 border border-[#574E3D] text-[#EFE7DA]">
                <FileText className="w-3.5 h-3.5 text-[#E08E73]" />
                <span>PDF &amp; Calendar</span>
              </span>
            </div>
          </div>
        </div>

        {/* Panel Derecho: Acceso Privado Limpio con botón Terracota armonizado */}
        <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-[var(--surface)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--secondary-text)] bg-[var(--secondary-bg)] px-2.5 py-1 rounded-full">
              Acceso Propietario
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Cambiar tema claro u oscuro"
              className="w-9 h-9 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--primary)] flex items-center justify-center transition-colors cursor-pointer"
            >
              {themeMode === 'dark' ? (
                <Sun className="w-4 h-4 text-[var(--primary)]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="space-y-5">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                Inicia sesión
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Tus propiedades, cobros y planillas se sincronizan automáticamente en tu nube
                privada.
              </p>
            </div>

            <div className="organic-formula p-3.5 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[var(--secondary)] shrink-0 mt-0.5" />
              <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Cuenta autorizada:{' '}
                <strong className="font-mono-tech text-[var(--text-primary)] break-all">
                  {AUTHORIZED_OWNER_EMAIL}
                </strong>
              </div>
            </div>

            {authError && (
              <div className="p-3.5 rounded-xl bg-[var(--danger-bg)] text-xs font-medium text-[var(--danger-strong)] leading-relaxed">
                {authError}
              </div>
            )}

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="organic-btn-primary w-full inline-flex items-center justify-center gap-3 px-4 py-3 text-sm cursor-pointer disabled:opacity-60"
              >
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 48 48" className="w-4 h-4" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                </span>
                <span>{isSigningIn ? 'Conectando...' : 'Continuar con Google'}</span>
              </button>

              <PWAInstallButton variant="full" showFallbackGuide />
            </div>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] text-center">
            Moneda $ USD · Ecuador (+593) · Respaldo privado en Firebase
          </p>
        </div>
      </div>
    </div>
  );
};

interface FirstRunOnboardingCardProps {
  isBusy: boolean;
  onStartEmpty: () => void;
  onLoadCompactStarter: () => void;
}

export const FirstRunOnboardingCard: React.FC<FirstRunOnboardingCardProps> = ({
  isBusy,
  onStartEmpty,
  onLoadCompactStarter,
}) => {
  return (
    <section className="organic-card p-6 sm:p-7 space-y-5">
      <div className="space-y-1">
        <span className="inline-block text-xs font-semibold text-[var(--secondary-text)] bg-[var(--secondary-bg)] px-2.5 py-1 rounded-full">
          Bienvenida
        </span>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] pt-1">
          Tu espacio privado está listo
        </h2>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Elige cómo prefieres comenzar. Desde <strong>Mi cuenta</strong> podrás cargar o vaciar la
          cartera de ejemplo en cualquier momento.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          disabled={isBusy}
          onClick={onStartEmpty}
          className="text-left p-5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--primary)] transition-colors space-y-2 cursor-pointer disabled:opacity-50"
        >
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[var(--primary)]">
            <Building2 className="w-4 h-4" />
            <span>Empezar desde cero</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Arranca en blanco y registra directamente tu primera propiedad e inquilinos reales.
          </p>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={onLoadCompactStarter}
          className="text-left p-5 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--secondary)] transition-colors space-y-2 cursor-pointer disabled:opacity-50"
        >
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[var(--secondary-text)]">
            <Sparkles className="w-4 h-4" />
            <span>{isBusy ? 'Cargando ejemplo...' : 'Cargar casa de ejemplo'}</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            Crea 1 casa con 3 unidades, 2 inquilinos, cobros y gastos para explorar todos los flujos.
          </p>
        </button>
      </div>
    </section>
  );
};
