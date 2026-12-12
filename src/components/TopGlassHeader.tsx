import React from 'react';
import {
  HelpCircle,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { RentaFacilLogo } from './RentaFacilLogo';
import { ThemeMode } from '../types';
import { formatPeriodMonthYear, shiftPeriod } from '../utils/formatters';

interface TopGlassHeaderProps {
  selectedPeriod: string;
  overdueCount: number;
  themeMode: ThemeMode;
  googleUser: User | null;
  onGoHome: () => void;
  onChangePeriod: (nextPeriod: string) => void;
  onOpenTutorial: () => void;
  onToggleTheme: () => void;
  onOpenAccountSettings: () => void;
}

/**
 * Cabecera fija armonizada (Sistema Orgánico Moderno):
 * Izquierda: Logo + Marca (con aviso sutil en rojo si hay vencidos)
 * Centro: Selector de periodo en pill #EFE7DA (< Diciembre 2026 · 2026-12 >)
 * Derecha: Ayuda (?), Modo Claro/Oscuro y Mi cuenta (sin botones competidores ni ruido)
 */
export const TopGlassHeader: React.FC<TopGlassHeaderProps> = ({
  selectedPeriod,
  overdueCount,
  themeMode,
  googleUser,
  onGoHome,
  onChangePeriod,
  onOpenTutorial,
  onToggleTheme,
  onOpenAccountSettings,
}) => {
  const monthYearLabel = formatPeriodMonthYear(selectedPeriod);
  const initial = (googleUser?.displayName || googleUser?.email || 'P')
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 organic-topbar no-print">
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Zona 1: Marca + aviso sutil de vencidos */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RentaFacilLogo size="sm" showWordmark />
          </button>

          {overdueCount > 0 && (
            <span
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--danger-bg)] text-[var(--danger-strong)] whitespace-nowrap shrink-0"
              title={`${overdueCount} ${overdueCount === 1 ? 'cobro vencido' : 'cobros vencidos'} este periodo`}
            >
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-[var(--danger-text)] animate-urgent-dot"
              />
              <span>
                {overdueCount} {overdueCount === 1 ? 'vencido' : 'vencidos'}
              </span>
            </span>
          )}
        </div>

        {/* Zona 2: Selector de periodo en pill #EFE7DA */}
        <div className="order-3 md:order-2 w-full md:w-auto flex justify-center">
          <div className="inline-flex items-center gap-1 bg-[var(--nav-pill)] border border-[var(--border-subtle)] rounded-full px-1.5 py-1">
            <button
              type="button"
              onClick={() => onChangePeriod(shiftPeriod(selectedPeriod, -1))}
              aria-label="Mes anterior"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--primary)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-2.5 text-xs font-medium text-[var(--text-primary)] whitespace-nowrap select-none flex items-center gap-1.5">
              <span className="font-semibold">{monthYearLabel}</span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                {selectedPeriod}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onChangePeriod(shiftPeriod(selectedPeriod, 1))}
              aria-label="Mes siguiente"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--primary)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Zona 3: Ayuda (?) + Modo Claro/Oscuro + Mi cuenta */}
        <div className="order-2 md:order-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="Ver tutorial y ayuda"
            title="Tutorial paso a paso"
            className="w-10 h-10 rounded-xl bg-[var(--secondary-bg)] text-[var(--secondary-text)] hover:opacity-90 flex items-center justify-center transition-opacity cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              themeMode === 'dark' ? 'Cambiar a Modo Orgánico Claro' : 'Cambiar a Modo Orgánico Oscuro'
            }
            title={themeMode === 'dark' ? 'Modo Orgánico Claro' : 'Modo Orgánico Oscuro'}
            className="w-10 h-10 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--primary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            {themeMode === 'dark' ? (
              <Sun className="w-4 h-4 text-[var(--primary)]" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--text-secondary)]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAccountSettings}
            aria-label="Mi cuenta y ajustes"
            className="inline-flex items-center gap-2 pl-1.5 pr-3 h-10 rounded-full bg-[var(--primary-bg)] text-[var(--primary)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-full bg-[var(--primary)] text-[var(--on-primary)] text-xs font-bold flex items-center justify-center shrink-0">
              {initial || <UserIcon className="w-3.5 h-3.5" />}
            </span>
            <span className="hidden sm:inline text-xs font-semibold">Mi cuenta</span>
          </button>
        </div>
      </div>
    </header>
  );
};
