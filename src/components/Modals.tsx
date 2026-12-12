import React, { useState } from 'react';
import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  UtilityExpense,
  PaymentMethod,
  PAYMENT_METHODS,
  ServiceBillingMode,
  ExtraServiceCharge,
  CalendarReminderPayload,
  PropertyType,
  PROPERTY_TYPES,
  UnitType,
  UNIT_TYPES,
  UnitStatus,
  UNIT_STATUSES,
  UtilityCategory,
  UTILITY_CATEGORIES,
  DepositStatus,
  DEPOSIT_STATUSES,
  BillingFrequency,
  BILLING_FREQUENCIES,
  PaymentStatus,
} from '../types';
import {
  evaluatePaymentTiming,
  getLocalTodayStr,
  stripLegacyAutoNotes,
} from '../services/paymentStatusEngine';
import {
  buildPaymentWhatsAppMessage,
  buildWhatsAppUrl,
  formatUSD,
} from '../utils/formatters';
import {
  AutoStatusBadge,
  DigitsInput,
  FormulaBlock,
  MoneyInput,
} from './OrganicUI';
import { RentaFacilLogo } from './RentaFacilLogo';
import {
  X,
  Printer,
  Calendar,
  CheckCircle2,
  Plus,
  Trash2,
  AlertCircle,
  ExternalLink,
  Search,
  CreditCard,
  LogOut,
  ShieldAlert,
  Hash,
  MessageCircle,
  Sparkles,
  FileText,
} from 'lucide-react';
import { User } from 'firebase/auth';

const inputCls = 'organic-input w-full px-3.5 py-2.5 text-sm';

const PAYMENT_PRIORITY: Record<PaymentStatus, number> = {
  Atrasado: 0,
  Parcial: 1,
  'Por vencer': 2,
  Pagado: 3,
};

// ============================================================================
// 0. SELECTOR RÁPIDO DE COBRO (DESDE HERO O HEADER)
// ============================================================================
interface QuickCollectPickerModalProps {
  pendingPayments: RentPayment[];
  tenants: Tenant[];
  properties: Property[];
  units: Unit[];
  periodLabel: string;
  onSelectPayment: (payment: RentPayment) => void;
  onGoToPaymentsScreen: () => void;
  onClose: () => void;
}

export const QuickCollectPickerModal: React.FC<QuickCollectPickerModalProps> = ({
  pendingPayments,
  tenants,
  properties,
  units,
  periodLabel,
  onSelectPayment,
  onGoToPaymentsScreen,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const sorted = [...pendingPayments].sort((a, b) => {
    const diff = PAYMENT_PRIORITY[a.estado] - PAYMENT_PRIORITY[b.estado];
    if (diff !== 0) return diff;
    return a.fechaVencimiento.localeCompare(b.fechaVencimiento);
  });

  const filtered = sorted.filter((pay) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    const tenant = tenants.find((t) => t.id === pay.tenantId);
    const unit = units.find((u) => u.id === pay.unitId);
    const prop = properties.find((p) => p.id === pay.propertyId);
    return (
      (tenant?.nombre.toLowerCase().includes(q) ?? false) ||
      (unit?.codigo.toLowerCase().includes(q) ?? false) ||
      (prop?.nombre.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-xl w-full p-6 space-y-5 max-h-[88vh] flex flex-col animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <span className="text-xs font-semibold text-[var(--primary)]">
              Cobro rápido
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">
              ¿A qué inquilino deseas cobrar?
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Pendientes de {periodLabel} ordenados por urgencia.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector"
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {pendingPayments.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[var(--success-bg)] text-[var(--success-text)] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Todos los cobros de {periodLabel} están al día
            </h3>
            <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
              No queda ningún saldo pendiente. Puedes consultar los recibos ya emitidos en Cobros.
            </p>
            <div className="pt-2 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="organic-btn-secondary px-4 text-xs cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToPaymentsScreen();
                }}
                className="organic-btn-primary px-4 text-xs cursor-pointer"
              >
                Ver recibos del mes
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar inquilino, unidad o propiedad..."
                className={`${inputCls} pl-10 text-xs`}
                autoFocus
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {filtered.map((pay) => {
                const tenant = tenants.find((t) => t.id === pay.tenantId);
                const unit = units.find((u) => u.id === pay.unitId);
                const prop = properties.find((p) => p.id === pay.propertyId);
                const timing = evaluatePaymentTiming(pay);

                return (
                  <button
                    key={pay.id}
                    type="button"
                    onClick={() => onSelectPayment(pay)}
                    className="w-full text-left p-4 rounded-[16px] bg-[var(--surface-elevated)] hover:border-[var(--primary)] border border-[var(--border)] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                          {tenant?.nombre || 'Inquilino'}
                        </span>
                        <AutoStatusBadge timing={timing} />
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate">
                        {unit?.codigo} · {prop?.nombre} ·{' '}
                        <span className="font-mono-tech">Corte {pay.fechaVencimiento}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-display text-base font-bold text-[var(--primary)]">
                        {formatUSD(pay.saldoPendiente)}
                      </div>
                      <div className="text-[11px] font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1">
                        <CreditCard className="w-3 h-3" />
                        <span>Cobrar</span>
                      </div>
                    </div>
                  </button>
                );
              })}

              {filtered.length === 0 && (
                <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                  No se encontró ningún cobro pendiente para "{query}".
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 1. MODAL DE REGISTRO DE COBRO O ABONO PARCIAL (MONEYINPUT + REFERENCIA OPCIONAL)
// ============================================================================
interface PaymentCollectionModalProps {
  payment: RentPayment;
  tenant?: Tenant;
  property?: Property;
  unit?: Unit;
  onClose: () => void;
  onConfirmPayment: (
    paymentId: string,
    amountPaidNow: number,
    method: PaymentMethod,
    notes: string,
    paymentDate: string,
    referenceNumber?: string
  ) => void;
}

export const PaymentCollectionModal: React.FC<PaymentCollectionModalProps> = ({
  payment,
  tenant,
  property,
  unit,
  onClose,
  onConfirmPayment,
}) => {
  const todayStr = getLocalTodayStr();
  const [amountToPay, setAmountToPay] = useState<number>(payment.saldoPendiente);
  const [method, setMethod] = useState<PaymentMethod>(
    payment.metodoPago || 'Transferencia Bancaria'
  );
  const [paymentDate, setPaymentDate] = useState<string>(todayStr);
  const [referenceNumber, setReferenceNumber] = useState<string>(
    payment.numeroReferencia || ''
  );
  const [notes, setNotes] = useState<string>(stripLegacyAutoNotes(payment.notas) || '');

  const timing = evaluatePaymentTiming(payment);
  const clampedAmount = Math.min(payment.saldoPendiente, Math.max(0, amountToPay));
  const newTotalPaid = Math.min(
    payment.totalACobrar,
    Math.round((payment.montoPagado + clampedAmount) * 100) / 100
  );
  const newRemaining = Math.max(
    0,
    Math.round((payment.totalACobrar - newTotalPaid) * 100) / 100
  );
  const halfAmount = Math.max(1, Math.round((payment.saldoPendiente / 2) * 100) / 100);
  const supportsReference = method !== 'Efectivo';

  const referenceTitle =
    method === 'Transferencia Bancaria'
      ? 'Número de referencia de transferencia'
      : method === 'Depósito'
      ? 'Número de papeleta o depósito'
      : 'Código de operación / comprobante';

  const referencePlaceholder =
    method === 'Transferencia Bancaria'
      ? 'Ej. TRF-0048291 o #998214'
      : method === 'Depósito'
      ? 'Ej. DEP-450129'
      : 'Ej. ID-778231';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (clampedAmount <= 0) return;
    onConfirmPayment(
      payment.id,
      clampedAmount,
      method,
      notes.trim(),
      paymentDate,
      supportsReference ? referenceNumber.trim() || undefined : undefined
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-lg w-full p-6 space-y-5 my-8 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <span className="text-xs font-semibold text-[var(--primary)]">
              Registrar cobro · {payment.periodo}
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">
              {tenant?.nombre || 'Inquilino'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {property?.nombre} · {unit?.codigo} ·{' '}
              <span className="font-mono-tech">{payment.folioRecibo}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Resumen financiero y estado automático */}
          <FormulaBlock>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
              <AutoStatusBadge timing={timing} />
              <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                Corte {payment.fechaVencimiento}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Total del periodo:</span>
              <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                {formatUSD(payment.totalACobrar)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Abonado previamente:</span>
              <span className="font-mono-tech text-[var(--success-strong)]">
                {formatUSD(payment.montoPagado)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[var(--border-subtle)] text-sm font-bold">
              <span className="text-[var(--text-primary)]">Saldo pendiente:</span>
              <span className="font-mono-tech text-[var(--danger-strong)]">
                {formatUSD(payment.saldoPendiente)}
              </span>
            </div>
          </FormulaBlock>

          {/* Monto a registrar con botones Pago completo / Abono 50% */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="payment-amount-input"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Monto que entrega ($ USD)
              </label>
              <MoneyInput
                id="payment-amount-input"
                value={amountToPay}
                onChange={(val) =>
                  setAmountToPay(Math.min(payment.saldoPendiente, val))
                }
                ariaLabel="Monto a cobrar en dólares"
              />
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setAmountToPay(payment.saldoPendiente)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--primary-bg)] text-[var(--primary)] hover:opacity-90 cursor-pointer"
                >
                  Pago completo
                </button>
                <button
                  type="button"
                  onClick={() => setAmountToPay(halfAmount)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--nav-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Abono 50%
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="payment-date-input"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Fecha del pago
              </label>
              <input
                id="payment-date-input"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className={`${inputCls} font-mono-tech`}
              />
            </div>
          </div>

          {/* Método de pago (4 exactos) */}
          <div className="space-y-1.5">
            <label
              htmlFor="payment-method-select"
              className="block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Método de pago
            </label>
            <select
              id="payment-method-select"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className={`${inputCls} cursor-pointer`}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Tarjeta destacada opcional para Número de referencia (solo si != Efectivo) */}
          {supportsReference && (
            <div className="organic-formula p-3.5 space-y-2 border-[var(--secondary)]/35">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="payment-reference-input"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--secondary-text)]"
                >
                  <Hash className="w-3.5 h-3.5" />
                  <span>{referenceTitle}</span>
                </label>
                <span className="text-[11px] text-[var(--text-muted)]">Opcional</span>
              </div>
              <input
                id="payment-reference-input"
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder={referencePlaceholder}
                className={`${inputCls} font-mono-tech`}
              />
            </div>
          )}

          {/* Nota manual separada */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="payment-notes-input"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Nota personal del propietario
              </label>
              <span className="text-[11px] text-[var(--text-muted)]">Opcional</span>
            </div>
            <input
              id="payment-notes-input"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Comprobante recibido por WhatsApp..."
              className={inputCls}
            />
          </div>

          {/* Previsualización de resultado */}
          <div className="px-4 py-3 rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--text-secondary)]">Estado resultante:</span>
            <span
              className={`font-semibold ${
                newRemaining === 0
                  ? 'text-[var(--success-strong)]'
                  : 'text-[var(--warning-strong)]'
              }`}
            >
              {newRemaining === 0
                ? 'Pagado completo ($0.00 pendiente)'
                : `Abono parcial (restan ${formatUSD(newRemaining)})`}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="organic-btn-secondary px-4 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={clampedAmount <= 0}
              className="organic-btn-primary px-5 text-xs cursor-pointer disabled:opacity-50"
            >
              Confirmar cobro
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 1B. MODAL DE CELEBRACIÓN DE COBRO (CHECK CON SPARKLES O ANILLO SVG PARCIAL)
// ============================================================================
interface PaymentCelebrationModalProps {
  payment: RentPayment;
  amountPaidNow: number;
  tenant?: Tenant;
  property?: Property;
  unit?: Unit;
  onOpenReceiptPdf: (payment: RentPayment) => void;
  onClose: () => void;
}

export const PaymentCelebrationModal: React.FC<PaymentCelebrationModalProps> = ({
  payment,
  amountPaidNow,
  tenant,
  property,
  unit,
  onOpenReceiptPdf,
  onClose,
}) => {
  const isFullPayment = payment.saldoPendiente <= 0;
  const paidPct =
    payment.totalACobrar > 0
      ? Math.min(100, Math.round((payment.montoPagado / payment.totalACobrar) * 100))
      : 100;
  const radius = 40;
  const circumference = 2 * Math.PI * radius; // ~251.3
  const strokeDashoffset = circumference - (paidPct / 100) * circumference;

  const timing = evaluatePaymentTiming(payment);
  const waMsg = buildPaymentWhatsAppMessage({
    tenant,
    payment,
    propertyName: property?.nombre,
    unitCode: unit?.codigo,
    autoBadge: timing.autoNotice,
  });
  const waUrl = buildWhatsAppUrl(tenant?.telefono, waMsg);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-md w-full p-6 sm:p-7 text-center space-y-5 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end -mb-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar celebración"
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Gráfico animado: Check con sparkles (Pago total) o Anillo SVG (Parcial) */}
        <div className="flex justify-center">
          {isFullPayment ? (
            <div className="relative animate-celebration-badge">
              <div className="w-24 h-24 rounded-full bg-[var(--success-bg)] text-[var(--success-text)] border-2 border-[var(--success-text)]/30 flex items-center justify-center">
                <CheckCircle2 className="w-12 h-12" />
              </div>
              <span className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-[var(--primary-bg)] text-[var(--primary)] flex items-center justify-center border border-[var(--border)]">
                <Sparkles className="w-4 h-4" />
              </span>
            </div>
          ) : (
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-28 h-28 -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="var(--warning-text)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="animate-ring-progress"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-xl font-bold text-[var(--warning-strong)]">
                  {paidPct}%
                </span>
                <span className="text-[10px] font-medium text-[var(--text-muted)]">
                  cubierto
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <span
            className={`inline-block px-3 py-1 rounded-full text-[11px] font-semibold ${
              isFullPayment
                ? 'bg-[var(--success-bg)] text-[var(--success-strong)]'
                : 'bg-[var(--warning-bg)] text-[var(--warning-strong)]'
            }`}
          >
            {isFullPayment ? 'Pago completo registrado' : 'Abono parcial registrado'}
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            +{formatUSD(amountPaidNow)}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {tenant?.nombre} · {unit?.codigo} ({property?.nombre})
          </p>
        </div>

        <FormulaBlock className="text-left">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Folio de recibo:</span>
            <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
              {payment.folioRecibo}
            </span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Método:</span>
            <span className="font-medium text-[var(--text-primary)]">
              {payment.metodoPago || 'Registrado'}
            </span>
          </div>
          {payment.numeroReferencia && (
            <div className="flex justify-between text-xs">
              <span className="text-[var(--text-secondary)]">Referencia:</span>
              <span className="font-mono-tech text-[var(--secondary-text)]">
                {payment.numeroReferencia}
              </span>
            </div>
          )}
          {!isFullPayment && (
            <div className="flex justify-between text-xs pt-1.5 border-t border-[var(--border-subtle)] font-semibold">
              <span className="text-[var(--warning-strong)]">Saldo restante:</span>
              <span className="font-mono-tech text-[var(--warning-strong)]">
                {formatUSD(payment.saldoPendiente)}
              </span>
            </div>
          )}
        </FormulaBlock>

        <div className="space-y-2.5 pt-1">
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[46px] rounded-[12px] bg-[var(--success-bg)] text-[var(--success-strong)] border border-[var(--success-text)]/25 hover:opacity-90 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-opacity"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar comprobante por WhatsApp</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReceiptPdf(payment);
            }}
            className="organic-btn-primary w-full text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Compartir / Imprimir PDF</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="organic-btn-secondary w-full text-xs cursor-pointer"
          >
            Listo, volver a la app
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. VISOR DE RECIBO DIGITAL DE ARRIENDO (IMPRIMIBLE / PDF)
// ============================================================================
interface DigitalReceiptModalProps {
  payment: RentPayment;
  tenant?: Tenant;
  property?: Property;
  unit?: Unit;
  onClose: () => void;
}

export const DigitalReceiptModal: React.FC<DigitalReceiptModalProps> = ({
  payment,
  tenant,
  property,
  unit,
  onClose,
}) => {
  const timing = evaluatePaymentTiming(payment);
  const cleanNote = stripLegacyAutoNotes(payment.notas);
  const waMsg = buildPaymentWhatsAppMessage({
    tenant,
    payment,
    propertyName: property?.nombre,
    unitCode: unit?.codigo,
    autoBadge: timing.autoNotice,
  });
  const waUrl = buildWhatsAppUrl(tenant?.telefono, waMsg);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-xl w-full p-5 sm:p-6 space-y-5 my-8 print-sheet animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)] no-print">
          <div className="text-xs font-semibold text-[var(--text-secondary)]">
            Comprobante oficial de arriendo
          </div>
          <div className="flex items-center gap-2">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 min-h-[40px] rounded-[10px] text-xs font-semibold bg-[var(--success-bg)] text-[var(--success-strong)] inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="organic-btn-primary px-3.5 min-h-[40px] text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar recibo"
              className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hoja editorial marfil para impresión limpia */}
        <div className="border border-[#D9CEBC] rounded-[16px] p-6 sm:p-7 bg-[#FFFDF9] text-[#231F1A] space-y-5">
          <div className="flex items-start justify-between border-b border-[#E8DFD1] pb-4 gap-4">
            <div>
              <RentaFacilLogo size="sm" showWordmark />
              <div className="font-display text-base font-bold text-[#231F1A] mt-2">
                {property?.nombre || 'Administración RentaFácil'}
              </div>
              <div className="text-xs text-[#5E564B]">{property?.direccion}</div>
              <div className="text-xs text-[#5E564B]">{property?.ciudad}</div>
            </div>
            <div className="text-right font-mono-tech shrink-0">
              <div className="text-[11px] text-[#877D6F]">RECIBO DIGITAL</div>
              <div className="text-sm font-bold text-[#8C422B]">
                {payment.folioRecibo}
              </div>
              <div className="text-xs text-[#5E564B]">Periodo: {payment.periodo}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F2EBE0] p-4 rounded-[12px] border border-[#E8DFD1]">
            <div>
              <div className="text-[#877D6F]">Arrendatario:</div>
              <div className="font-display font-bold text-[#231F1A] text-sm mt-0.5">
                {tenant?.nombre}
              </div>
              {tenant?.telefono && (
                <div className="font-mono-tech text-[#5E564B]">{tenant.telefono}</div>
              )}
            </div>
            <div className="sm:text-right">
              <div className="text-[#877D6F]">Unidad arrendada:</div>
              <div className="font-display font-bold text-[#231F1A] text-sm mt-0.5">
                {unit?.codigo} ({unit?.piso})
              </div>
              <div className="text-[#5E564B]">{unit?.tipo}</div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-display font-bold text-[#231F1A] pb-1.5 border-b border-[#E8DFD1]">
              Desglose de arriendo y ajustes
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#5E564B]">Canon base</span>
              <span className="font-mono-tech text-[#231F1A]">
                {formatUSD(payment.canonBase)}
              </span>
            </div>

            {payment.cargosServiciosInquilino > 0 && (
              <div className="flex justify-between py-1 gap-4">
                <div>
                  <span className="text-[#231F1A]">(+) Cargos adicionales</span>
                  {tenant?.cargosExtra.length ? (
                    <div className="text-[#5E564B]">
                      {tenant.cargosExtra
                        .map((c) => `${c.concepto}: ${formatUSD(c.montoMensual, false)}`)
                        .join(' · ')}
                    </div>
                  ) : null}
                </div>
                <span className="font-mono-tech text-[#245933] shrink-0">
                  +{formatUSD(payment.cargosServiciosInquilino)}
                </span>
              </div>
            )}

            {payment.descuentoServiciosAsumidos > 0 && (
              <div className="flex justify-between py-1 gap-4">
                <div>
                  <span className="text-[#231F1A]">
                    (−) Descuento aplicado
                    {tenant?.acuerdoDescuento?.servicioAsumido
                      ? ` (${tenant.acuerdoDescuento.servicioAsumido})`
                      : ''}
                  </span>
                </div>
                <span className="font-mono-tech text-[#9A4407] shrink-0">
                  -{formatUSD(payment.descuentoServiciosAsumidos)}
                </span>
              </div>
            )}

            <div className="flex justify-between py-2 border-t border-b border-[#E8DFD1] font-bold text-sm text-[#231F1A]">
              <span>Total neto a cobrar</span>
              <span className="font-mono-tech">{formatUSD(payment.totalACobrar)}</span>
            </div>

            <div className="flex justify-between py-1 font-semibold text-[#245933]">
              <span>
                Monto pagado ({payment.metodoPago || 'Sin registrar'}
                {payment.numeroReferencia ? ` · Ref. ${payment.numeroReferencia}` : ''})
              </span>
              <span className="font-mono-tech">{formatUSD(payment.montoPagado)}</span>
            </div>

            <div className="flex justify-between py-1 font-semibold">
              <span className="text-[#5E564B]">Saldo pendiente</span>
              <span
                className={`font-mono-tech ${
                  payment.saldoPendiente > 0 ? 'text-[#991B1B]' : 'text-[#245933]'
                }`}
              >
                {formatUSD(payment.saldoPendiente)} ({timing.autoNotice})
              </span>
            </div>
          </div>

          {cleanNote && (
            <div className="rounded-[12px] bg-[#F2EBE0] border border-[#E8DFD1] px-3.5 py-2.5 text-xs text-[#231F1A]">
              <span className="font-semibold text-[#5E564B] mr-1.5">Nota:</span>
              <span>{cleanNote}</span>
            </div>
          )}

          <div className="pt-4 border-t border-[#E8DFD1] flex items-center justify-between text-xs text-[#5E564B]">
            <div className="font-mono-tech space-y-0.5">
              <div>Corte: {payment.fechaVencimiento}</div>
              <div>Pago: {payment.fechaPago || 'Pendiente'}</div>
            </div>
            <div className="text-right">
              <div className="font-semibold text-[#231F1A]">RentaFácil</div>
              <div>Comprobante de control patrimonial</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. MODAL DE CONFIRMACIÓN PARA GOOGLE CALENDAR
// ============================================================================
interface CalendarConfirmationModalProps {
  payload: CalendarReminderPayload;
  googleUser: User | null;
  isSigningIn: boolean;
  isCreatingEvent: boolean;
  createdEventLink: string | null;
  errorMsg: string | null;
  onSignInGoogle: () => void;
  onConfirmCreateEvent: (updatedPayload: CalendarReminderPayload) => void;
  onClose: () => void;
}

export const CalendarConfirmationModal: React.FC<CalendarConfirmationModalProps> = ({
  payload,
  googleUser,
  isSigningIn,
  isCreatingEvent,
  createdEventLink,
  errorMsg,
  onSignInGoogle,
  onConfirmCreateEvent,
  onClose,
}) => {
  const [summary, setSummary] = useState(payload.summary);
  const [date, setDate] = useState(payload.date);
  const [description, setDescription] = useState(payload.description);

  const handleDownloadICS = () => {
    const cleanDate = date.replace(/-/g, '');
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//RentaFacil//Control Patrimonial//ES',
      'BEGIN:VEVENT',
      `SUMMARY:${summary}`,
      `DTSTART;VALUE=DATE:${cleanDate}`,
      `DTEND;VALUE=DATE:${cleanDate}`,
      `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `recordatorio_rentafacil_${date}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-lg w-full p-6 space-y-5 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-[10px] bg-[var(--secondary-bg)] text-[var(--secondary-text)] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Recordatorio en Google Calendar
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Confirma el detalle antes de agendar el evento.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {createdEventLink ? (
          <div className="p-5 bg-[var(--success-bg)] rounded-[16px] space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--success-strong)]">
              <CheckCircle2 className="w-5 h-5" />
              <span>Recordatorio creado en Google Calendar</span>
            </div>
            <p className="text-xs text-[var(--success-strong)]/90 leading-relaxed">
              Evento programado para el <strong className="font-mono-tech">{date}</strong> con alerta automática 24 horas y 1 hora antes.
            </p>
            <div className="flex items-center justify-between pt-2">
              <a
                href={createdEventLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--success-strong)] underline"
              >
                <span>Abrir en Google Calendar</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={onClose}
                className="organic-btn-primary px-4 text-xs cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Título del evento
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                    Fecha del recordatorio
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${inputCls} font-mono-tech`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                    Monto de referencia
                  </label>
                  <div className="organic-formula px-3.5 py-2.5 min-h-[44px] flex items-center text-sm font-mono-tech font-semibold text-[var(--text-primary)]">
                    {formatUSD(payload.amount || 0)}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Notas del evento
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-[var(--danger-bg)] rounded-[12px] flex items-start gap-2 text-xs text-[var(--danger-strong)]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="organic-formula p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[var(--text-secondary)]">
                {googleUser ? (
                  <span>
                    Cuenta: <strong className="text-[var(--text-primary)]">{googleUser.email}</strong>
                  </span>
                ) : (
                  <span>Autoriza Google Calendar para agendar directamente.</span>
                )}
              </div>

              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={isSigningIn}
                className="organic-btn-secondary px-3.5 min-h-[38px] text-xs shrink-0 cursor-pointer"
              >
                {isSigningIn
                  ? 'Conectando...'
                  : googleUser
                  ? 'Renovar permiso Calendar'
                  : 'Autorizar Google Calendar'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={handleDownloadICS}
                className="text-xs font-semibold text-[var(--secondary-text)] hover:underline cursor-pointer"
              >
                Descargar archivo .ICS
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="organic-btn-secondary px-4 text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!googleUser || isCreatingEvent}
                  onClick={() =>
                    onConfirmCreateEvent({
                      ...payload,
                      summary,
                      date,
                      description,
                    })
                  }
                  className="organic-btn-primary px-5 text-xs cursor-pointer disabled:opacity-50"
                >
                  {isCreatingEvent ? 'Agendando...' : 'Confirmar y crear'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. MODAL DE INQUILINO Y CONTRATO (SIN EDAD NI GARANTE · CON FRECUENCIA Y FÓRMULA)
// ============================================================================
interface TenantFormModalProps {
  properties: Property[];
  units: Unit[];
  initialTenant?: Tenant | null;
  preselectedPropertyId?: string;
  preselectedUnitId?: string;
  onClose: () => void;
  onSaveTenant: (tenantData: Omit<Tenant, 'id'>, existingId?: string) => void;
}

export const TenantFormModal: React.FC<TenantFormModalProps> = ({
  properties,
  units,
  initialTenant,
  preselectedPropertyId,
  preselectedUnitId,
  onClose,
  onSaveTenant,
}) => {
  const defaultPropId =
    initialTenant?.propertyId || preselectedPropertyId || properties[0]?.id || '';
  const propUnits = units.filter((u) => u.propertyId === defaultPropId);
  const firstAvailableUnit =
    propUnits.find((u) => u.estado === 'Disponible') || propUnits[0];
  const defaultUnitId =
    initialTenant?.unitId || preselectedUnitId || firstAvailableUnit?.id || '';
  const initialUnitObj = units.find((u) => u.id === defaultUnitId);

  const [propertyId, setPropertyId] = useState(defaultPropId);
  const [unitId, setUnitId] = useState(defaultUnitId);
  const [nombre, setNombre] = useState(initialTenant?.nombre || '');
  const [telefono, setTelefono] = useState(initialTenant?.telefono || '+593 99 ');
  const [ocupacion, setOcupacion] = useState(initialTenant?.ocupacion || '');
  const [email, setEmail] = useState(initialTenant?.email || '');
  const [contactoReferencia, setContactoReferencia] = useState(
    initialTenant?.contactoEmergencia || ''
  );
  const [frecuenciaCobro, setFrecuenciaCobro] = useState<BillingFrequency>(
    initialTenant?.frecuenciaCobro || 'Mensual'
  );
  const [diaCortePago, setDiaCortePago] = useState(initialTenant?.diaCortePago || 5);
  const [fechaInicioContrato, setFechaInicioContrato] = useState(
    initialTenant?.fechaInicioContrato || getLocalTodayStr()
  );
  const [fechaFinContrato, setFechaFinContrato] = useState(
    initialTenant?.fechaFinContrato || '2027-12-31'
  );
  const [canonBase, setCanonBase] = useState(
    initialTenant?.canonBase ?? initialUnitObj?.canonSugerido ?? 320
  );

  const [hasExtras, setHasExtras] = useState<boolean>(
    Boolean(initialTenant && initialTenant.cargosExtra.length > 0)
  );
  const [cargosExtra, setCargosExtra] = useState<ExtraServiceCharge[]>(
    initialTenant?.cargosExtra.length
      ? initialTenant.cargosExtra
      : [{ concepto: 'Luz Eléctrica', montoMensual: 20, detalle: 'Consumo adicional' }]
  );

  const [hasDiscount, setHasDiscount] = useState<boolean>(
    Boolean(
      initialTenant?.acuerdoDescuento &&
        initialTenant.acuerdoDescuento.montoDescuento > 0
    )
  );
  const [montoDescuento, setMontoDescuento] = useState<number>(
    initialTenant?.acuerdoDescuento?.montoDescuento || 20
  );
  const [conceptoDescuento, setConceptoDescuento] = useState<string>(
    initialTenant?.acuerdoDescuento?.servicioAsumido || 'Descuento acordado'
  );

  const [montoGarantia, setMontoGarantia] = useState<number>(
    initialTenant?.depositoGarantia.montoActual ?? initialUnitObj?.canonSugerido ?? 320
  );
  const [estadoGarantia, setEstadoGarantia] = useState<DepositStatus>(
    initialTenant?.depositoGarantia.estado || 'Recibido'
  );

  const unitsForProp = units.filter((u) => u.propertyId === propertyId);

  const handlePropertyChange = (newPropId: string) => {
    setPropertyId(newPropId);
    const list = units.filter((u) => u.propertyId === newPropId);
    const pick = list.find((u) => u.estado === 'Disponible') || list[0];
    if (pick) {
      setUnitId(pick.id);
      if (!initialTenant) {
        setCanonBase(pick.canonSugerido);
        setMontoGarantia(pick.canonSugerido);
      }
    } else {
      setUnitId('');
    }
  };

  const handleUnitChange = (newUnitId: string) => {
    setUnitId(newUnitId);
    if (!initialTenant) {
      const u = units.find((item) => item.id === newUnitId);
      if (u) {
        setCanonBase(u.canonSugerido);
        setMontoGarantia(u.canonSugerido);
      }
    }
  };

  const activeExtras = hasExtras
    ? cargosExtra.filter((c) => Number(c.montoMensual) > 0)
    : [];
  const sumExtras = activeExtras.reduce((acc, c) => acc + Number(c.montoMensual || 0), 0);
  const discountVal = hasDiscount ? Math.max(0, Number(montoDescuento || 0)) : 0;
  const totalNetPreview = Math.max(
    0,
    Math.round((Number(canonBase || 0) + sumExtras - discountVal) * 100) / 100
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId || !unitId || !nombre.trim()) return;

    const derivedMode: ServiceBillingMode =
      discountVal > 0 && sumExtras === 0
        ? 'service_discount'
        : sumExtras > 0
        ? 'exclusive_extra'
        : 'all_inclusive';

    onSaveTenant(
      {
        propertyId,
        unitId,
        nombre: nombre.trim(),
        ocupacion: ocupacion.trim(),
        telefono: telefono.trim(),
        email: email.trim(),
        contactoEmergencia: contactoReferencia.trim(),
        frecuenciaCobro,
        diaCortePago: Math.max(1, Math.min(28, diaCortePago || 5)),
        fechaInicioContrato,
        fechaFinContrato,
        canonBase: Number(canonBase),
        modalidadServicios: derivedMode,
        cargosExtra: activeExtras,
        acuerdoDescuento:
          discountVal > 0
            ? {
                servicioAsumido: conceptoDescuento.trim() || 'Descuento acordado',
                montoDescuento: discountVal,
                explicacion: `Descuento de ${formatUSD(discountVal)} acordado en contrato.`,
              }
            : undefined,
        depositoGarantia: {
          montoOriginal: initialTenant?.depositoGarantia.montoOriginal ?? Number(montoGarantia),
          montoActual: Number(montoGarantia),
          fechaEntrega: initialTenant?.depositoGarantia.fechaEntrega || fechaInicioContrato,
          estado: estadoGarantia,
          observaciones:
            initialTenant?.depositoGarantia.observaciones ||
            'Garantía registrada en contrato.',
        },
        activo: initialTenant ? initialTenant.activo : true,
      },
      initialTenant?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-2xl w-full p-6 space-y-5 my-8 max-h-[92vh] overflow-y-auto animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <span className="text-xs font-semibold text-[var(--primary)]">
              Inquilino y contrato
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">
              {initialTenant ? `Editar a ${initialTenant.nombre}` : 'Nuevo inquilino'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Datos personales esenciales (SIN edad ni garante) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Nombre completo *
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Camila Paredes"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Teléfono Ecuador (+593) *
              </label>
              <input
                type="tel"
                inputMode="tel"
                required
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+593 99 412 8831"
                className={`${inputCls} font-mono-tech`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Ocupación (opcional)
              </label>
              <input
                type="text"
                value={ocupacion}
                onChange={(e) => setOcupacion(e.target.value)}
                placeholder="Ej. Arquitecta / Estudiante"
                className={inputCls}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Correo electrónico (opcional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@correo.ec"
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Contacto de referencia familiar (opcional)
              </label>
              <input
                type="text"
                value={contactoReferencia}
                onChange={(e) => setContactoReferencia(e.target.value)}
                placeholder="Ej. Madre / Padre · +593 98 000 0000"
                className={inputCls}
              />
            </div>
          </div>

          {/* Propiedad, Unidad y Frecuencia */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-3 border-t border-[var(--border-subtle)]">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Propiedad *
              </label>
              <select
                value={propertyId}
                onChange={(e) => handlePropertyChange(e.target.value)}
                className={inputCls}
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Unidad / Habitación *
              </label>
              <select
                value={unitId}
                onChange={(e) => handleUnitChange(e.target.value)}
                className={inputCls}
              >
                {unitsForProp.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.codigo} ({u.estado}) — {formatUSD(u.canonSugerido, false)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Frecuencia de cobro
              </label>
              <select
                value={frecuenciaCobro}
                onChange={(e) => setFrecuenciaCobro(e.target.value as BillingFrequency)}
                className={inputCls}
              >
                {BILLING_FREQUENCIES.map((freq) => (
                  <option key={freq} value={freq}>
                    {freq}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Día de corte de pago (1–28)
              </label>
              <DigitsInput
                value={diaCortePago}
                min={1}
                max={28}
                onChange={setDiaCortePago}
                ariaLabel="Día de corte de pago"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Inicio del contrato
              </label>
              <input
                type="date"
                value={fechaInicioContrato}
                onChange={(e) => setFechaInicioContrato(e.target.value)}
                className={`${inputCls} font-mono-tech`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Fin del contrato
              </label>
              <input
                type="date"
                value={fechaFinContrato}
                onChange={(e) => setFechaFinContrato(e.target.value)}
                className={`${inputCls} font-mono-tech`}
              />
            </div>
          </div>

          {/* Fórmula simple: Base + Extras - Descuento */}
          <div className="space-y-3.5 pt-3 border-t border-[var(--border-subtle)]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Arriendo base ($ USD)
                </label>
                <MoneyInput
                  value={canonBase}
                  onChange={setCanonBase}
                  ariaLabel="Arriendo base en dólares"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Depósito garantía ($ USD)
                </label>
                <MoneyInput
                  value={montoGarantia}
                  onChange={setMontoGarantia}
                  ariaLabel="Depósito de garantía"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Estado de garantía
                </label>
                <select
                  value={estadoGarantia}
                  onChange={(e) => setEstadoGarantia(e.target.value as DepositStatus)}
                  className={inputCls}
                >
                  {DEPOSIT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cargos extra opcionales */}
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasExtras}
                  onChange={(e) => setHasExtras(e.target.checked)}
                  className="w-4 h-4 accent-[var(--primary)] cursor-pointer"
                />
                <span>Sumar cargos extra fijos (ej. parqueadero, luz, agua)</span>
              </label>

              {hasExtras && (
                <div className="space-y-2 pl-1">
                  {cargosExtra.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <select
                        value={item.concepto}
                        onChange={(e) =>
                          setCargosExtra((prev) =>
                            prev.map((c, i) =>
                              i === idx
                                ? {
                                    ...c,
                                    concepto: e.target.value as ExtraServiceCharge['concepto'],
                                  }
                                : c
                            )
                          )
                        }
                        className={`${inputCls} col-span-6 text-xs`}
                      >
                        <option value="Luz Eléctrica">Luz Eléctrica</option>
                        <option value="Agua Potable">Agua Potable</option>
                        <option value="Internet Fibra">Internet Fibra</option>
                        <option value="Teléfono / Cable">Teléfono / Cable</option>
                        <option value="Parqueadero / Gas">Parqueadero / Gas</option>
                      </select>

                      <div className="col-span-5">
                        <MoneyInput
                          value={item.montoMensual}
                          onChange={(val) =>
                            setCargosExtra((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, montoMensual: val } : c
                              )
                            )
                          }
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setCargosExtra((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Quitar cargo"
                        className="col-span-1 h-10 rounded-[8px] bg-[var(--danger-bg)] text-[var(--danger-strong)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setCargosExtra((prev) => [
                        ...prev,
                        { concepto: 'Parqueadero / Gas', montoMensual: 15, detalle: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar otro cargo extra</span>
                  </button>
                </div>
              )}
            </div>

            {/* Descuento opcional */}
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasDiscount}
                  onChange={(e) => setHasDiscount(e.target.checked)}
                  className="w-4 h-4 accent-[var(--primary)] cursor-pointer"
                />
                <span>Aplicar descuento acordado</span>
              </label>

              {hasDiscount && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-1">
                  <input
                    type="text"
                    value={conceptoDescuento}
                    onChange={(e) => setConceptoDescuento(e.target.value)}
                    placeholder="Motivo (ej. Asume Internet Fibra)"
                    className={inputCls}
                  />
                  <MoneyInput
                    value={montoDescuento}
                    onChange={setMontoDescuento}
                    ariaLabel="Monto de descuento en dólares"
                  />
                </div>
              )}
            </div>

            {/* Vista previa de fórmula en vivo */}
            <FormulaBlock>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Fórmula final del cobro ({frecuenciaCobro})
                </span>
                <span className="font-display text-lg font-bold text-[var(--primary)]">
                  {formatUSD(totalNetPreview)}
                </span>
              </div>
              <div className="font-mono-tech text-xs text-[var(--text-secondary)]">
                Base {formatUSD(canonBase, false)} + Extras {formatUSD(sumExtras, false)} −
                Desc. {formatUSD(discountVal, false)} ={' '}
                <strong className="text-[var(--text-primary)]">
                  {formatUSD(totalNetPreview, false)}
                </strong>
              </div>
            </FormulaBlock>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="organic-btn-secondary px-4 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="organic-btn-primary px-5 text-xs cursor-pointer"
            >
              Guardar inquilino y contrato
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 5. MODAL DE FINALIZAR ARRIENDO (CHECK-OUT CON 4 ESTADOS CANÓNICOS)
// ============================================================================
interface EndLeaseModalProps {
  tenant: Tenant;
  property?: Property;
  unit?: Unit;
  onClose: () => void;
  onConfirmEndLease: (
    tenantId: string,
    finalDepositStatus: DepositStatus,
    finalDepositAmount: number,
    closingNotes: string
  ) => void;
}

export const EndLeaseModal: React.FC<EndLeaseModalProps> = ({
  tenant,
  property,
  unit,
  onClose,
  onConfirmEndLease,
}) => {
  const [finalStatus, setFinalStatus] = useState<DepositStatus>('Devuelto');
  const [finalAmount, setFinalAmount] = useState<number>(
    tenant.depositoGarantia.montoActual
  );
  const [closingNotes, setClosingNotes] = useState<string>(
    'Entrega de llaves y revisión de unidad completada sin novedades.'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmEndLease(tenant.id, finalStatus, finalAmount, closingNotes);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-lg w-full p-6 space-y-5 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-[10px] bg-[var(--danger-bg)] text-[var(--danger-text)] flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Finalizar arriendo — {tenant.nombre}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {unit?.codigo} · {property?.nombre}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="organic-formula p-4 text-xs text-[var(--text-secondary)] leading-relaxed">
            Al confirmar, la unidad <strong className="text-[var(--text-primary)]">{unit?.codigo}</strong> pasará automáticamente a estado{' '}
            <strong className="text-[var(--secondary-text)]">Disponible</strong>. Los recibos históricos de {tenant.nombre} se conservarán intactos.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Estado final de garantía
              </label>
              <select
                value={finalStatus}
                onChange={(e) => setFinalStatus(e.target.value as DepositStatus)}
                className={inputCls}
              >
                {DEPOSIT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Monto liquidado ($ USD)
              </label>
              <MoneyInput
                value={finalAmount}
                onChange={setFinalAmount}
                ariaLabel="Monto final de garantía"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Nota de cierre y entrega de llaves
            </label>
            <textarea
              rows={3}
              value={closingNotes}
              onChange={(e) => setClosingNotes(e.target.value)}
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="organic-btn-secondary px-4 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-[12px] text-xs font-semibold bg-[var(--danger-text)] text-white hover:opacity-90 cursor-pointer"
            >
              Finalizar arriendo y liberar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 6. MODAL DE PROPIEDAD (3 TIPOS EXACTOS + DIGITSINPUT)
// ============================================================================
interface PropertyFormModalProps {
  initialProperty?: Property | null;
  onClose: () => void;
  onSaveProperty: (propData: Omit<Property, 'id'>, existingId?: string) => void;
}

export const PropertyFormModal: React.FC<PropertyFormModalProps> = ({
  initialProperty,
  onClose,
  onSaveProperty,
}) => {
  const [nombre, setNombre] = useState(initialProperty?.nombre || '');
  const [tipo, setTipo] = useState<PropertyType>(
    initialProperty?.tipo || 'Edificio de Departamentos'
  );
  const [ciudad, setCiudad] = useState(initialProperty?.ciudad || '');
  const [direccion, setDireccion] = useState(initialProperty?.direccion || '');
  const [totalUnidades, setTotalUnidades] = useState(
    initialProperty?.totalUnidades || 3
  );
  const [metaMargenNeto, setMetaMargenNeto] = useState(
    initialProperty?.metaMargenNeto || 80
  );
  const [notasOperativas, setNotasOperativas] = useState(
    initialProperty?.notasOperativas || ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return;
    onSaveProperty(
      {
        nombre: nombre.trim(),
        tipo,
        ciudad: ciudad.trim() || 'Quito, Ecuador',
        direccion: direccion.trim() || 'Dirección por definir',
        totalUnidades: Number(totalUnidades),
        metaMargenNeto: Number(metaMargenNeto),
        notasOperativas: notasOperativas.trim(),
        imagenUrl: initialProperty?.imagenUrl,
      },
      initialProperty?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-xl w-full p-6 space-y-5 my-8 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <span className="text-xs font-semibold text-[var(--primary)]">
              Mis propiedades
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">
              {initialProperty ? `Editar ${initialProperty.nombre}` : 'Nueva propiedad'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Nombre de la casa o edificio *
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Casa Residencial Los Pinos"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Tipo de propiedad
              </label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value as PropertyType)}
                className={inputCls}
              >
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Ciudad o sector
              </label>
              <input
                type="text"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                placeholder="Ej. Quito · Sector Norte"
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Dirección
            </label>
            <input
              type="text"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              placeholder="Av. Principal 123 y Secundaria"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {!initialProperty && (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Unidades iniciales (1–16)
                </label>
                <DigitsInput
                  value={totalUnidades}
                  min={1}
                  max={16}
                  onChange={setTotalUnidades}
                />
              </div>
            )}
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Meta de margen neto (%)
              </label>
              <DigitsInput
                value={metaMargenNeto}
                min={30}
                max={98}
                suffix="%"
                onChange={setMetaMargenNeto}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Notas operativas (opcional)
            </label>
            <textarea
              rows={2}
              value={notasOperativas}
              onChange={(e) => setNotasOperativas(e.target.value)}
              placeholder="Ej. Medidor de agua general, acceso con tag..."
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="organic-btn-secondary px-4 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="organic-btn-primary px-5 text-xs cursor-pointer"
            >
              {initialProperty ? 'Guardar cambios' : 'Crear propiedad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 7. MODAL DE UNIDAD (4 TIPOS EXACTOS + 3 ESTADOS + MONEYINPUT)
// ============================================================================
interface UnitFormModalProps {
  property: Property;
  initialUnit?: Unit | null;
  onClose: () => void;
  onSaveUnit: (unitData: Omit<Unit, 'id'>, existingId?: string) => void;
}

export const UnitFormModal: React.FC<UnitFormModalProps> = ({
  property,
  initialUnit,
  onClose,
  onSaveUnit,
}) => {
  const [codigo, setCodigo] = useState(initialUnit?.codigo || '');
  const [piso, setPiso] = useState(initialUnit?.piso || 'Piso 1');
  const [tipo, setTipo] = useState<UnitType>(
    initialUnit?.tipo || 'Departamento Exclusivo'
  );
  const [canonSugerido, setCanonSugerido] = useState(
    initialUnit?.canonSugerido ?? 320
  );
  const [estado, setEstado] = useState<UnitStatus>(
    initialUnit?.estado || 'Disponible'
  );
  const [descripcion, setDescripcion] = useState(initialUnit?.descripcion || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigo.trim()) return;
    onSaveUnit(
      {
        propertyId: property.id,
        codigo: codigo.trim(),
        piso: piso.trim() || 'Piso 1',
        tipo,
        canonSugerido: Number(canonSugerido),
        estado,
        descripcion: descripcion.trim(),
      },
      initialUnit?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-md w-full p-6 space-y-5 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <span className="text-xs font-semibold text-[var(--secondary-text)]">
              {property.nombre}
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">
              {initialUnit ? `Editar ${initialUnit.codigo}` : 'Agregar unidad'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Código *
              </label>
              <input
                type="text"
                required
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="Ej. Dpto 201"
                className={inputCls}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Piso / Nivel
              </label>
              <input
                type="text"
                required
                value={piso}
                onChange={(e) => setPiso(e.target.value)}
                placeholder="Ej. Piso 2"
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Tipo de unidad
            </label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as UnitType)}
              className={inputCls}
            >
              {UNIT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Canon sugerido ($ USD)
              </label>
              <MoneyInput
                value={canonSugerido}
                onChange={setCanonSugerido}
                ariaLabel="Canon sugerido en dólares"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Estado
              </label>
              <select
                value={estado}
                onChange={(e) => setEstado(e.target.value as UnitStatus)}
                className={inputCls}
              >
                {UNIT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Descripción breve (opcional)
            </label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej. Balcón, baño privado, excelente luz..."
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="organic-btn-secondary px-4 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="organic-btn-primary px-5 text-xs cursor-pointer"
            >
              {initialUnit ? 'Guardar cambios' : 'Guardar unidad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 8. MODAL DE GASTO DE SERVICIO (6 CATEGORÍAS EXACTAS + MONEYINPUT)
// ============================================================================
interface ExpenseFormModalProps {
  properties: Property[];
  selectedPropertyId: string;
  selectedPeriod: string;
  initialExpense?: UtilityExpense | null;
  onClose: () => void;
  onSaveExpense: (expData: Omit<UtilityExpense, 'id'>, existingId?: string) => void;
}

export const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
  properties,
  selectedPropertyId,
  selectedPeriod,
  initialExpense,
  onClose,
  onSaveExpense,
}) => {
  const [propertyId, setPropertyId] = useState(
    initialExpense?.propertyId ||
      (selectedPropertyId !== 'all' ? selectedPropertyId : properties[0]?.id || '')
  );
  const [categoria, setCategoria] = useState<UtilityCategory>(
    initialExpense?.categoria || 'Luz Eléctrica'
  );
  const [monto, setMonto] = useState(initialExpense?.monto ?? 45);
  const [fechaPago, setFechaPago] = useState(
    initialExpense?.fechaPago || getLocalTodayStr()
  );
  const [referenciaMedidor, setReferenciaMedidor] = useState(
    initialExpense?.referenciaMedidor || ''
  );
  const [pagadoPor, setPagadoPor] = useState<
    'Propietario' | 'Compensado por Inquilino'
  >(initialExpense?.pagadoPor || 'Propietario');
  const [notas, setNotas] = useState(initialExpense?.notas || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyId || monto <= 0) return;
    onSaveExpense(
      {
        propertyId,
        periodo: initialExpense?.periodo || selectedPeriod,
        categoria,
        monto: Number(monto),
        fechaPago,
        referenciaMedidor: referenciaMedidor.trim() || 'Sin código',
        pagadoPor,
        inquilinoCompensadorId: initialExpense?.inquilinoCompensadorId,
        notas: notas.trim(),
      },
      initialExpense?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-lg w-full p-6 space-y-5 my-8 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <span className="text-xs font-semibold text-[var(--primary)]">
              Gastos de servicios · {initialExpense?.periodo || selectedPeriod}
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">
              {initialExpense
                ? `Editar ${initialExpense.categoria}`
                : 'Registrar gasto de servicio'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-xl hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Propiedad
              </label>
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className={inputCls}
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Categoría del servicio
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value as UtilityCategory)}
                className={inputCls}
              >
                {UTILITY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Valor de planilla ($ USD)
              </label>
              <MoneyInput
                value={monto}
                onChange={setMonto}
                ariaLabel="Valor de planilla en dólares"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Fecha de pago
              </label>
              <input
                type="date"
                value={fechaPago}
                onChange={(e) => setFechaPago(e.target.value)}
                className={`${inputCls} font-mono-tech`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Código de medidor / planilla
              </label>
              <input
                type="text"
                value={referenciaMedidor}
                onChange={(e) => setReferenciaMedidor(e.target.value)}
                placeholder="Ej. EEQ-204981"
                className={`${inputCls} font-mono-tech`}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                ¿Quién pagó?
              </label>
              <select
                value={pagadoPor}
                onChange={(e) =>
                  setPagadoPor(
                    e.target.value as 'Propietario' | 'Compensado por Inquilino'
                  )
                }
                className={inputCls}
              >
                <option value="Propietario">Propietario (descuenta ganancia)</option>
                <option value="Compensado por Inquilino">
                  Compensado por Inquilino
                </option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Detalle (opcional)
            </label>
            <input
              type="text"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej. Planilla mensual de consumo general..."
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="organic-btn-secondary px-4 text-xs cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={monto <= 0}
              className="organic-btn-primary px-5 text-xs cursor-pointer disabled:opacity-50"
            >
              {initialExpense ? 'Guardar cambios' : 'Guardar gasto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ============================================================================
// 9. MODAL DE CONFIRMACIÓN SEGURA (REEMPLAZA WINDOW.CONFIRM)
// ============================================================================
interface ConfirmActionModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: 'danger' | 'warning';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  title,
  message,
  confirmLabel,
  tone = 'danger',
  onConfirm,
  onCancel,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onCancel}
    >
      <div
        className="organic-modal max-w-md w-full p-6 space-y-5 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span
            className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-[var(--danger-bg)] text-[var(--danger-text)]'
                : 'bg-[var(--warning-bg)] text-[var(--warning-text)]'
            }`}
          >
            <ShieldAlert className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {title}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
              {message}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={onCancel}
            className="organic-btn-secondary px-4 text-xs cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-4 rounded-[12px] text-xs font-semibold text-white cursor-pointer transition-opacity hover:opacity-90 ${
              tone === 'danger'
                ? 'bg-[var(--danger-text)]'
                : 'bg-[var(--warning-text)]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
