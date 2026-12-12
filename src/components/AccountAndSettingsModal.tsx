import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import {
  X,
  Sun,
  Moon,
  Bell,
  BookOpen,
  Calendar,
  Sparkles,
  Trash2,
  LogOut,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { ReminderSettings, ThemeMode } from '../types';
import { DigitsInput } from './OrganicUI';
import { PWAInstallButton } from './PWAInstallBanner';

interface AccountAndSettingsModalProps {
  isOpen: boolean;
  googleUser: User | null;
  themeMode: ThemeMode;
  reminderSettings: ReminderSettings;
  isSigningIn: boolean;
  onClose: () => void;
  onSetThemeMode: (mode: ThemeMode) => void;
  onSaveReminderSettings: (settings: ReminderSettings) => void;
  onTestReminder: (settings: ReminderSettings) => void;
  onOpenTutorial: () => void;
  onAuthorizeGoogleCalendar: () => void;
  onLoadStarterDemo: () => void;
  onClearPortfolio: () => void;
  onLogout: () => void;
}

export const AccountAndSettingsModal: React.FC<AccountAndSettingsModalProps> = ({
  isOpen,
  googleUser,
  themeMode,
  reminderSettings,
  isSigningIn,
  onClose,
  onSetThemeMode,
  onSaveReminderSettings,
  onTestReminder,
  onOpenTutorial,
  onAuthorizeGoogleCalendar,
  onLoadStarterDemo,
  onClearPortfolio,
  onLogout,
}) => {
  const [draftReminders, setDraftReminders] = useState<ReminderSettings>(reminderSettings);
  const [savedFeedback, setSavedFeedback] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraftReminders(reminderSettings);
      setSavedFeedback(false);
    }
  }, [isOpen, reminderSettings]);

  if (!isOpen) return null;

  const initial = (googleUser?.displayName || googleUser?.email || 'P')
    .trim()
    .charAt(0)
    .toUpperCase();

  const handleSaveReminders = () => {
    onSaveReminderSettings(draftReminders);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-6 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Mi cuenta y Ajustes
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Perfil privado, apariencia y recordatorios de cobro
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Perfil privado */}
        <div className="organic-formula p-4 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-full bg-[var(--primary-bg)] text-[var(--primary)] font-display font-bold text-lg flex items-center justify-center shrink-0">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-[var(--text-primary)] truncate">
              {googleUser?.displayName || 'Propietario RentaFácil'}
            </div>
            <div className="text-xs font-mono-tech text-[var(--text-secondary)] truncate">
              {googleUser?.email}
            </div>
            <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--success-text)] mt-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Nube privada sincronizada con caché offline</span>
            </div>
          </div>
        </div>

        {/* Apariencia: Claro / Oscuro */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[var(--text-secondary)]">
            Apariencia del sistema
          </div>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => onSetThemeMode('light')}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                themeMode === 'light'
                  ? 'bg-[var(--surface)] text-[var(--primary)] border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>Orgánico Claro</span>
            </button>
            <button
              type="button"
              onClick={() => onSetThemeMode('dark')}
              className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                themeMode === 'dark'
                  ? 'bg-[var(--surface)] text-[var(--primary)] border border-[var(--border)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>Orgánico Oscuro</span>
            </button>
          </div>
        </div>

        {/* Recordatorios y Notificaciones */}
        <div className="space-y-3.5 pt-4 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--primary)]" />
              <span className="text-sm font-bold text-[var(--text-primary)]">
                Recordatorios de cobro
              </span>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={draftReminders.enabled}
                onChange={(e) =>
                  setDraftReminders((prev) => ({ ...prev, enabled: e.target.checked }))
                }
                className="w-4 h-4 accent-[var(--primary)] cursor-pointer"
              />
              <span>{draftReminders.enabled ? 'Activos' : 'Pausados'}</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Días previos
              </label>
              <DigitsInput
                value={draftReminders.daysBeforeDue}
                min={0}
                max={15}
                suffix="d"
                onChange={(v) => setDraftReminders((prev) => ({ ...prev, daysBeforeDue: v }))}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Cadencia en mora
              </label>
              <DigitsInput
                value={draftReminders.overdueCadenceDays}
                min={1}
                max={30}
                suffix="d"
                onChange={(v) =>
                  setDraftReminders((prev) => ({ ...prev, overdueCadenceDays: v }))
                }
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Hora preferida
              </label>
              <input
                type="time"
                value={draftReminders.reminderTime}
                onChange={(e) =>
                  setDraftReminders((prev) => ({
                    ...prev,
                    reminderTime: e.target.value || '09:00',
                  }))
                }
                className="organic-input font-mono-tech w-full px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={draftReminders.notifyOnDueDay}
              onChange={(e) =>
                setDraftReminders((prev) => ({ ...prev, notifyOnDueDay: e.target.checked }))
              }
              className="w-4 h-4 accent-[var(--primary)] cursor-pointer"
            />
            <span>Enviar alerta el mismo día de corte de cada contrato</span>
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSaveReminders}
              className="organic-btn-primary flex-1 px-4 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {savedFeedback ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Ajustes guardados</span>
                </>
              ) : (
                <span>Guardar recordatorios</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onTestReminder(draftReminders)}
              className="organic-btn-secondary px-4 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-[var(--secondary)]" />
              <span>Probar aviso</span>
            </button>
          </div>
        </div>

        {/* Herramientas y Tutorial */}
        <div className="space-y-2.5 pt-4 border-t border-[var(--border-subtle)]">
          <div className="text-xs font-semibold text-[var(--text-secondary)]">
            Integraciones y ayuda
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTutorial();
              }}
              className="organic-btn-secondary px-3.5 text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[var(--secondary)]" />
              <span>Ver tutorial (5 pasos)</span>
            </button>
            <button
              type="button"
              disabled={isSigningIn}
              onClick={onAuthorizeGoogleCalendar}
              className="organic-btn-secondary px-3.5 text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Calendar className="w-4 h-4 text-[var(--secondary)]" />
              <span>{isSigningIn ? 'Conectando...' : 'Autorizar Calendar'}</span>
            </button>
          </div>
          <PWAInstallButton variant="full" showFallbackGuide />
        </div>

        {/* Gestión de datos y sesión */}
        <div className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onLoadStarterDemo();
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--secondary-text)] hover:bg-[var(--secondary-bg)] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Cargar casa de ejemplo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onClearPortfolio();
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--danger-text)] hover:bg-[var(--danger-bg)] transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Vaciar cartera (empezar desde cero)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </div>
  );
};
