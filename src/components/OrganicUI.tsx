import React from 'react';
import {
  centsToDollars,
  dollarsToCents,
  formatCentsToMoney,
} from '../utils/formatters';
import { PaymentTimingEvaluation } from '../services/paymentStatusEngine';

interface MoneyInputProps {
  id?: string;
  value: number;
  onChange: (dollars: number) => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Input de dinero en $ USD con puntuación automática desde $0.00:
 * El usuario solo escribe dígitos (ej. 45000 -> $450.00).
 */
export const MoneyInput: React.FC<MoneyInputProps> = ({
  id,
  value,
  onChange,
  disabled = false,
  ariaLabel,
  className = '',
}) => {
  const cents = dollarsToCents(value);
  const formatted = formatCentsToMoney(cents);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawDigits = e.target.value.replace(/\D/g, '').slice(0, 10);
    const nextCents = rawDigits ? parseInt(rawDigits, 10) : 0;
    onChange(centsToDollars(nextCents));
  };

  return (
    <div className="relative flex items-center">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        disabled={disabled}
        aria-label={ariaLabel}
        value={formatted}
        onChange={handleChange}
        className={`organic-input font-mono-tech w-full px-3.5 py-2.5 pr-12 text-sm font-medium ${className}`}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 text-[11px] font-mono-tech font-medium text-[var(--text-muted)]"
      >
        USD
      </span>
    </div>
  );
};

interface DigitsInputProps {
  id?: string;
  value: number;
  min?: number;
  max?: number;
  suffix?: string;
  onChange: (val: number) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * Input numérico estricto de solo dígitos (día de corte, meta de margen %, etc.).
 */
export const DigitsInput: React.FC<DigitsInputProps> = ({
  id,
  value,
  min = 0,
  max = 9999,
  suffix,
  onChange,
  ariaLabel,
  className = '',
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    if (!digits) {
      onChange(min);
      return;
    }
    const parsed = parseInt(digits, 10);
    onChange(Math.min(max, Math.max(min, parsed)));
  };

  return (
    <div className="relative flex items-center">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={ariaLabel}
        value={String(value)}
        onChange={handleChange}
        className={`organic-input font-mono-tech w-full px-3.5 py-2.5 text-sm font-medium ${
          suffix ? 'pr-10' : ''
        } ${className}`}
      />
      {suffix && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 text-xs font-mono-tech text-[var(--text-muted)]"
        >
          {suffix}
        </span>
      )}
    </div>
  );
};

interface FormulaBlockProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Bloque interno de fórmula (#F2EBE0 en claro / #2E2923 en oscuro, radio 12px)
 * para lectura financiera instantánea dentro de tarjetas de Inquilinos, Alertas y Cobros.
 */
export const FormulaBlock: React.FC<FormulaBlockProps> = ({
  children,
  className = '',
}) => {
  return <div className={`organic-formula p-3.5 space-y-2 ${className}`}>{children}</div>;
};

interface AutoStatusBadgeProps {
  timing: PaymentTimingEvaluation;
}

/**
 * Pill de estado automático de vencimiento con indicador pulsante
 * exclusivamente en "Vence hoy" y "Venció hace X días".
 */
export const AutoStatusBadge: React.FC<AutoStatusBadgeProps> = ({ timing }) => {
  const toneStyles: Record<PaymentTimingEvaluation['tone'], string> = {
    success: 'bg-[var(--success-bg)] text-[var(--success-strong)]',
    warning: 'bg-[var(--warning-bg)] text-[var(--warning-strong)]',
    danger: 'bg-[var(--danger-bg)] text-[var(--danger-strong)]',
    olive: 'bg-[var(--secondary-bg)] text-[var(--secondary-text)]',
  };

  const dotColor =
    timing.tone === 'danger'
      ? 'bg-[var(--danger-text)]'
      : timing.tone === 'warning'
      ? 'bg-[var(--warning-text)]'
      : timing.tone === 'success'
      ? 'bg-[var(--success-text)]'
      : 'bg-[var(--secondary)]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${toneStyles[timing.tone]}`}
    >
      {timing.shouldPulse && (
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rounded-full animate-urgent-dot shrink-0 ${dotColor}`}
        />
      )}
      <span>{timing.shortBadge}</span>
    </span>
  );
};
