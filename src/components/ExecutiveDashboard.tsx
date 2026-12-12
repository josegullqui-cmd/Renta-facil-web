import React from 'react';
import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  UtilityExpense,
  CalendarReminderPayload,
} from '../types';
import {
  evaluatePaymentTiming,
  PaymentTimingEvaluation,
} from '../services/paymentStatusEngine';
import {
  buildPaymentWhatsAppMessage,
  buildWhatsAppUrl,
  formatPeriodMonthYear,
  formatUSD,
} from '../utils/formatters';
import { AutoStatusBadge, FormulaBlock } from './OrganicUI';
import {
  Wallet,
  Clock,
  Zap,
  TrendingUp,
  CreditCard,
  MessageCircle,
  Calendar,
  CheckCircle2,
  ArrowRight,
  FileText,
  Building2,
  Users,
} from 'lucide-react';

interface ExecutiveDashboardProps {
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  payments: RentPayment[];
  expenses: UtilityExpense[];
  selectedPropertyId: string;
  selectedPeriod: string;
  onOpenQuickCollect: () => void;
  onCollectPayment: (payment: RentPayment) => void;
  onScheduleReminder: (payload: CalendarReminderPayload) => void;
  onGoToPayments: () => void;
  onOpenMonthlyReport: () => void;
}

function getUrgencyScore(timing: PaymentTimingEvaluation): number {
  if (timing.isOverdue) return -1000 - timing.daysOverdue;
  if (timing.isDueToday) return -500;
  if (timing.computedStatus === 'Parcial') return -200 + timing.daysUntilDue;
  return timing.daysUntilDue;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  properties,
  units,
  tenants,
  payments,
  expenses,
  selectedPropertyId,
  selectedPeriod,
  onOpenQuickCollect,
  onCollectPayment,
  onScheduleReminder,
  onGoToPayments,
  onOpenMonthlyReport,
}) => {
  const periodLabel = formatPeriodMonthYear(selectedPeriod);

  const scopedProperties =
    selectedPropertyId === 'all'
      ? properties
      : properties.filter((p) => p.id === selectedPropertyId);

  const scopedUnits =
    selectedPropertyId === 'all'
      ? units
      : units.filter((u) => u.propertyId === selectedPropertyId);

  const activeTenants = tenants.filter(
    (t) =>
      t.activo &&
      (selectedPropertyId === 'all' || t.propertyId === selectedPropertyId)
  );

  const periodPayments = payments.filter(
    (p) =>
      p.periodo === selectedPeriod &&
      (selectedPropertyId === 'all' || p.propertyId === selectedPropertyId)
  );

  const periodOwnerExpenses = expenses.filter(
    (e) =>
      e.periodo === selectedPeriod &&
      e.pagadoPor === 'Propietario' &&
      (selectedPropertyId === 'all' || e.propertyId === selectedPropertyId)
  );

  const totalCollected = periodPayments.reduce((acc, p) => acc + p.montoPagado, 0);
  const totalPending = periodPayments.reduce((acc, p) => acc + p.saldoPendiente, 0);
  const totalOwnerExpenses = periodOwnerExpenses.reduce((acc, e) => acc + e.monto, 0);
  const netProfit = totalCollected - totalOwnerExpenses;
  const netMarginPct =
    totalCollected > 0 ? Math.round((netProfit / totalCollected) * 100) : 0;
  const clampedMarginPct = Math.max(0, Math.min(100, netMarginPct));

  const occupiedUnits = scopedUnits.filter((u) => u.estado === 'Ocupado').length;
  const paidCount = periodPayments.filter((p) => p.saldoPendiente <= 0).length;

  const urgentAlerts = periodPayments
    .filter((p) => p.saldoPendiente > 0)
    .map((pay) => ({
      payment: pay,
      timing: evaluatePaymentTiming(pay),
    }))
    .sort((a, b) => getUrgencyScore(a.timing) - getUrgencyScore(b.timing));

  return (
    <div className="space-y-6">
      {/* 1. TARJETA HERO ESPRESSO (Radio 24px) */}
      <section className="organic-hero p-6 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--hero-subtext)]">
                Ganancia neta · {periodLabel}
              </span>
              <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-[var(--hero-text)]">
                {selectedPeriod}
              </span>
            </div>

            <div className="font-display text-[30px] sm:text-[36px] font-bold leading-tight text-[var(--hero-text)]">
              {formatUSD(netProfit)}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--hero-subtext)] pt-0.5">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 opacity-80" />
                <span>
                  {scopedProperties.length}{' '}
                  {scopedProperties.length === 1 ? 'propiedad' : 'propiedades'} ·{' '}
                  {occupiedUnits}/{scopedUnits.length} ocupadas
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 opacity-80" />
                <span>
                  {activeTenants.length}{' '}
                  {activeTenants.length === 1
                    ? 'inquilino activo'
                    : 'inquilinos activos'}
                </span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenQuickCollect}
              className="organic-btn-hero px-5 min-h-[46px] text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              <span>Cobrar</span>
            </button>
            <button
              type="button"
              onClick={onOpenMonthlyReport}
              className="px-4 min-h-[46px] rounded-[12px] text-xs font-semibold text-[var(--hero-text)] bg-white/10 hover:bg-white/15 border border-white/15 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Resumen PDF</span>
            </button>
          </div>
        </div>

        {/* Barra de margen neto del mes */}
        <div className="pt-4 border-t border-white/12 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--hero-subtext)] font-medium">
              Margen neto del mes
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono-tech text-[11px] text-[var(--hero-subtext)] hidden sm:inline">
                Cobrado {formatUSD(totalCollected, false)} − Servicios{' '}
                {formatUSD(totalOwnerExpenses, false)}
              </span>
              <span className="font-mono-tech text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/12 text-[var(--hero-text)]">
                {netMarginPct}%
              </span>
            </div>
          </div>
          <div className="h-2.5 rounded-full bg-black/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--hero-cta)] transition-all duration-500"
              style={{ width: `${clampedMarginPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* 2. CUADRÍCULA KPI (2x2 móvil / 4x1 escritorio, Radio 16px) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total cobrado (Verde) */}
        <div className="organic-card p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Total cobrado
            </span>
            <span className="w-8 h-8 rounded-[8px] bg-[var(--success-bg)] text-[var(--success-text)] flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--success-strong)] leading-tight">
            {formatUSD(totalCollected)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {paidCount} de {periodPayments.length} recibos pagados
          </div>
        </div>

        {/* Pendiente (Ámbar) */}
        <div className="organic-card p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Pendiente
            </span>
            <span className="w-8 h-8 rounded-[8px] bg-[var(--warning-bg)] text-[var(--warning-text)] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--warning-strong)] leading-tight">
            {formatUSD(totalPending)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {urgentAlerts.length}{' '}
            {urgentAlerts.length === 1 ? 'cobro abierto' : 'cobros abiertos'}
          </div>
        </div>

        {/* Gastos servicios (Rojo) */}
        <div className="organic-card p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Gastos servicios
            </span>
            <span className="w-8 h-8 rounded-[8px] bg-[var(--danger-bg)] text-[var(--danger-text)] flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--danger-strong)] leading-tight">
            {formatUSD(totalOwnerExpenses)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            {periodOwnerExpenses.length}{' '}
            {periodOwnerExpenses.length === 1 ? 'planilla' : 'planillas'} del dueño
          </div>
        </div>

        {/* Ganancia neta (Oliva) */}
        <div className="organic-card p-4 sm:p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Ganancia neta
            </span>
            <span className="w-8 h-8 rounded-[8px] bg-[var(--secondary-bg)] text-[var(--secondary-text)] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-[18px] sm:text-[20px] font-bold text-[var(--secondary-text)] leading-tight">
            {formatUSD(netProfit)}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Margen operativo {netMarginPct}%
          </div>
        </div>
      </section>

      {/* 3. ALERTAS AUTOMÁTICAS ORDENADAS POR URGENCIA */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-[20px] font-bold text-[var(--text-primary)]">
              Alertas automáticas
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--nav-pill)] text-[var(--text-secondary)]">
              {urgentAlerts.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onGoToPayments}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
          >
            <span>Ver todos los cobros</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {urgentAlerts.length === 0 ? (
          <div className="organic-card p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[var(--success-bg)] text-[var(--success-text)] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Sin cobros pendientes en {periodLabel}
            </h3>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
              Todos tus inquilinos están al día en este periodo. Puedes consultar los recibos emitidos o generar el resumen mensual en PDF.
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onGoToPayments}
                className="organic-btn-secondary px-4 min-h-[44px] text-xs cursor-pointer"
              >
                Revisar recibos
              </button>
              <button
                type="button"
                onClick={onOpenMonthlyReport}
                className="organic-btn-primary px-4 min-h-[44px] text-xs cursor-pointer"
              >
                Generar Resumen PDF
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {urgentAlerts.map(({ payment, timing }) => {
              const tenant = tenants.find((t) => t.id === payment.tenantId);
              const prop = properties.find((p) => p.id === payment.propertyId);
              const unit = units.find((u) => u.id === payment.unitId);

              const waMessage = buildPaymentWhatsAppMessage({
                tenant,
                payment,
                propertyName: prop?.nombre,
                unitCode: unit?.codigo,
                autoBadge: timing.autoNotice,
              });
              const waUrl = buildWhatsAppUrl(tenant?.telefono, waMessage);
              const paidPct =
                payment.totalACobrar > 0
                  ? Math.min(
                      100,
                      Math.round((payment.montoPagado / payment.totalACobrar) * 100)
                    )
                  : 0;

              return (
                <article
                  key={payment.id}
                  className="organic-card p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    {/* Fila superior: Badge pulsante + Corte */}
                    <div className="flex items-center justify-between gap-2">
                      <AutoStatusBadge timing={timing} />
                      <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                        Corte {payment.fechaVencimiento}
                      </span>
                    </div>

                    {/* Nombre + Saldo grande */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-display text-[18px] font-bold text-[var(--text-primary)] truncate">
                          {tenant?.nombre || 'Inquilino'}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                          {unit?.codigo || 'Unidad'} · {prop?.nombre || 'Propiedad'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[11px] text-[var(--text-muted)]">
                          Saldo pendiente
                        </div>
                        <div className="font-display text-[20px] font-bold text-[var(--text-primary)] leading-tight">
                          {formatUSD(payment.saldoPendiente)}
                        </div>
                      </div>
                    </div>

                    {/* Bloque interno de fórmula (DM Mono) */}
                    <FormulaBlock>
                      <div className="font-mono-tech text-[12px] text-[var(--text-secondary)] leading-relaxed">
                        Base {formatUSD(payment.canonBase, false)} + Extras{' '}
                        {formatUSD(payment.cargosServiciosInquilino, false)} − Desc.{' '}
                        {formatUSD(payment.descuentoServiciosAsumidos, false)} ={' '}
                        <strong className="text-[var(--text-primary)]">
                          {formatUSD(payment.totalACobrar, false)}
                        </strong>
                      </div>
                      {payment.montoPagado > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
                            <span>Abonado {formatUSD(payment.montoPagado, false)}</span>
                            <span>{paidPct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--warning-text)]"
                              style={{ width: `${paidPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </FormulaBlock>
                  </div>

                  {/* Acciones rápidas: Cobrar (Terracota) + WhatsApp + Calendar */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onCollectPayment(payment)}
                      className="organic-btn-primary flex-1 min-h-[44px] px-4 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>{payment.montoPagado > 0 ? 'Abonar saldo' : 'Cobrar'}</span>
                    </button>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Enviar recordatorio por WhatsApp"
                        aria-label={`Enviar WhatsApp a ${tenant?.nombre || 'inquilino'}`}
                        className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--success-bg)] text-[var(--success-strong)] hover:opacity-90 border border-[var(--border)]"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onScheduleReminder({
                          summary: `Cobro arriendo: ${tenant?.nombre || 'Inquilino'} (${unit?.codigo || ''})`,
                          description: `Saldo pendiente: ${formatUSD(payment.saldoPendiente)}. Estado: ${timing.autoNotice}. Propiedad: ${prop?.nombre || ''}.`,
                          date: payment.fechaVencimiento,
                          tenantName: tenant?.nombre,
                          propertyName: prop?.nombre,
                          amount: payment.saldoPendiente,
                        })
                      }
                      title="Agendar recordatorio en Google Calendar"
                      aria-label={`Agendar en Calendar a ${tenant?.nombre || 'inquilino'}`}
                      className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--secondary-bg)] text-[var(--secondary-text)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
                    >
                      <Calendar className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
