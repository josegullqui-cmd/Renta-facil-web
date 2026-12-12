import React, { useState } from 'react';
import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  UtilityExpense,
  UtilityCategory,
  UTILITY_CATEGORIES,
  CalendarReminderPayload,
} from '../types';
import {
  evaluatePaymentTiming,
  stripLegacyAutoNotes,
} from '../services/paymentStatusEngine';
import {
  buildPaymentWhatsAppMessage,
  buildWhatsAppUrl,
  formatPeriodMonthYear,
  formatUSD,
} from '../utils/formatters';
import { AutoStatusBadge, FormulaBlock } from './OrganicUI';
import {
  CreditCard,
  FileText,
  MessageCircle,
  Calendar,
  RotateCcw,
  Plus,
  Zap,
  Droplets,
  Wifi,
  Phone,
  Flame,
  Trees,
  Pencil,
  Trash2,
  Receipt,
  StickyNote,
} from 'lucide-react';

interface PaymentsAndExpensesModuleProps {
  mode: 'payments' | 'expenses';
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  payments: RentPayment[];
  expenses: UtilityExpense[];
  selectedPropertyId: string;
  selectedPeriod: string;
  onOpenQuickCollect: () => void;
  onOpenPaymentModal: (payment: RentPayment) => void;
  onOpenReceiptModal: (payment: RentPayment) => void;
  onRevertPaymentRequest: (payment: RentPayment) => void;
  onOpenNewExpenseModal: () => void;
  onEditExpenseModal: (expense: UtilityExpense) => void;
  onDeleteExpenseRequest: (expense: UtilityExpense) => void;
  onOpenMonthlyReport: () => void;
  onScheduleCalendarReminder: (payload: CalendarReminderPayload) => void;
}

type PaymentFilterId = 'todos' | 'atrasados' | 'por_vencer' | 'parciales' | 'pagados';

const CATEGORY_ICON: Record<UtilityCategory, React.ComponentType<{ className?: string }>> = {
  'Luz Eléctrica': Zap,
  'Agua Potable': Droplets,
  'Internet Fibra': Wifi,
  'Teléfono Fijo': Phone,
  Gas: Flame,
  'Áreas Comunes': Trees,
};

export const PaymentsAndExpensesModule: React.FC<PaymentsAndExpensesModuleProps> = ({
  mode,
  properties,
  units,
  tenants,
  payments,
  expenses,
  selectedPropertyId,
  selectedPeriod,
  onOpenQuickCollect,
  onOpenPaymentModal,
  onOpenReceiptModal,
  onRevertPaymentRequest,
  onOpenNewExpenseModal,
  onEditExpenseModal,
  onDeleteExpenseRequest,
  onOpenMonthlyReport,
  onScheduleCalendarReminder,
}) => {
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilterId>('todos');
  const [categoryFilter, setCategoryFilter] = useState<'all' | UtilityCategory>('all');

  const periodLabel = formatPeriodMonthYear(selectedPeriod);

  const periodPayments = payments.filter(
    (p) =>
      p.periodo === selectedPeriod &&
      (selectedPropertyId === 'all' || p.propertyId === selectedPropertyId)
  );

  const periodExpenses = expenses.filter(
    (e) =>
      e.periodo === selectedPeriod &&
      (selectedPropertyId === 'all' || e.propertyId === selectedPropertyId)
  );

  // ============================================================================
  // PANTALLA 4: COBROS MENSUALES
  // ============================================================================
  if (mode === 'payments') {
    const evaluated = periodPayments.map((pay) => ({
      payment: pay,
      timing: evaluatePaymentTiming(pay),
    }));

    const counts: Record<PaymentFilterId, number> = {
      todos: evaluated.length,
      atrasados: evaluated.filter(
        ({ payment, timing }) => payment.saldoPendiente > 0 && timing.isOverdue
      ).length,
      por_vencer: evaluated.filter(
        ({ payment, timing }) =>
          payment.saldoPendiente > 0 &&
          !timing.isOverdue &&
          timing.computedStatus !== 'Parcial'
      ).length,
      parciales: evaluated.filter(
        ({ timing }) => timing.computedStatus === 'Parcial'
      ).length,
      pagados: evaluated.filter(({ payment }) => payment.saldoPendiente <= 0).length,
    };

    const filtered = evaluated
      .filter(({ payment, timing }) => {
        if (paymentFilter === 'atrasados') {
          return payment.saldoPendiente > 0 && timing.isOverdue;
        }
        if (paymentFilter === 'por_vencer') {
          return (
            payment.saldoPendiente > 0 &&
            !timing.isOverdue &&
            timing.computedStatus !== 'Parcial'
          );
        }
        if (paymentFilter === 'parciales') {
          return timing.computedStatus === 'Parcial';
        }
        if (paymentFilter === 'pagados') {
          return payment.saldoPendiente <= 0;
        }
        return true;
      })
      .sort((a, b) => {
        // Vencidos primero, luego parciales, luego por vencer, luego pagados
        const rank = (item: (typeof evaluated)[number]) => {
          if (item.payment.saldoPendiente <= 0) return 3;
          if (item.timing.isOverdue) return 0;
          if (item.timing.isDueToday || item.timing.computedStatus === 'Parcial') return 1;
          return 2;
        };
        const rDiff = rank(a) - rank(b);
        if (rDiff !== 0) return rDiff;
        return a.payment.fechaVencimiento.localeCompare(b.payment.fechaVencimiento);
      });

    const filterChips: { id: PaymentFilterId; label: string }[] = [
      { id: 'todos', label: 'Todos' },
      { id: 'atrasados', label: 'Atrasados' },
      { id: 'por_vencer', label: 'Por vencer' },
      { id: 'parciales', label: 'Parciales' },
      { id: 'pagados', label: 'Pagados' },
    ];

    return (
      <div className="space-y-6">
        {/* Encabezado */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-[24px] font-bold text-[var(--text-primary)]">
              Cobros mensuales
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Recibos, abonos parciales y mora calculada automáticamente para {periodLabel}.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenQuickCollect}
            className="organic-btn-primary px-4 min-h-[46px] text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>Cobrar</span>
          </button>
        </div>

        {/* 5 Chips de filtro */}
        <div className="flex flex-wrap items-center gap-2">
          {filterChips.map((chip) => {
            const active = paymentFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setPaymentFilter(chip.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'bg-[var(--nav-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
                }`}
              >
                <span>{chip.label}</span>
                <span
                  className={`font-mono-tech text-[11px] px-1.5 py-0.2 rounded-full ${
                    active ? 'bg-black/15 text-[var(--on-primary)]' : 'bg-[var(--surface)] text-[var(--text-muted)]'
                  }`}
                >
                  {counts[chip.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Lista de tarjetas de cobro */}
        {filtered.length === 0 ? (
          <div className="organic-card p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[var(--primary-bg)] text-[var(--primary)] flex items-center justify-center mx-auto">
              <Receipt className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              No hay cobros en esta categoría
            </h2>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
              Prueba con otro filtro o cambia de mes desde el selector en la parte superior.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map(({ payment, timing }) => {
              const tenant = tenants.find((t) => t.id === payment.tenantId);
              const prop = properties.find((p) => p.id === payment.propertyId);
              const unit = units.find((u) => u.id === payment.unitId);
              const ownerNote = stripLegacyAutoNotes(payment.notas);
              const isPaid = payment.saldoPendiente <= 0;
              const paidPct =
                payment.totalACobrar > 0
                  ? Math.min(
                      100,
                      Math.round((payment.montoPagado / payment.totalACobrar) * 100)
                    )
                  : 0;

              const waMessage = buildPaymentWhatsAppMessage({
                tenant,
                payment,
                propertyName: prop?.nombre,
                unitCode: unit?.codigo,
                autoBadge: timing.autoNotice,
              });
              const waUrl = buildWhatsAppUrl(tenant?.telefono, waMessage);

              return (
                <article
                  key={payment.id}
                  className="organic-card p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    {/* Fila superior: Estado automático izquierda + Folio DM Mono derecha */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <AutoStatusBadge timing={timing} />
                      <span className="font-mono-tech text-[11px] font-medium px-2.5 py-1 rounded-full bg-[var(--nav-pill)] text-[var(--text-secondary)]">
                        {payment.folioRecibo}
                      </span>
                    </div>

                    {/* Inquilino y monto */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-display text-[18px] font-bold text-[var(--text-primary)] truncate">
                          {tenant?.nombre || 'Inquilino'}
                        </h2>
                        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                          {unit?.codigo || 'Unidad'} · {prop?.nombre || 'Propiedad'}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {isPaid ? 'Total cobrado' : 'Saldo pendiente'}
                        </div>
                        <div
                          className={`font-display text-[20px] font-bold leading-tight ${
                            isPaid
                              ? 'text-[var(--success-strong)]'
                              : timing.isOverdue
                              ? 'text-[var(--danger-strong)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {formatUSD(isPaid ? payment.montoPagado : payment.saldoPendiente)}
                        </div>
                      </div>
                    </div>

                    {/* FormulaBlock con desglose y barra de progreso */}
                    <FormulaBlock>
                      <div className="font-mono-tech text-[12px] text-[var(--text-secondary)] leading-relaxed">
                        Base {formatUSD(payment.canonBase, false)} + Extras{' '}
                        {formatUSD(payment.cargosServiciosInquilino, false)} − Desc.{' '}
                        {formatUSD(payment.descuentoServiciosAsumidos, false)} ={' '}
                        <strong className="text-[var(--text-primary)]">
                          {formatUSD(payment.totalACobrar, false)}
                        </strong>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-muted)]">
                          <span>
                            Abonado {formatUSD(payment.montoPagado, false)} /{' '}
                            {formatUSD(payment.totalACobrar, false)}
                          </span>
                          <span>{paidPct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--border)] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isPaid
                                ? 'bg-[var(--success-text)]'
                                : 'bg-[var(--warning-text)]'
                            }`}
                            style={{ width: `${paidPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="pt-1.5 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tech text-[var(--text-muted)]">
                        <span>Corte {payment.fechaVencimiento}</span>
                        {payment.metodoPago && (
                          <span className="text-[var(--text-secondary)]">
                            {payment.metodoPago}
                            {payment.fechaPago ? ` · ${payment.fechaPago}` : ''}
                          </span>
                        )}
                      </div>

                      {payment.numeroReferencia && (
                        <div className="text-[11px] font-mono-tech text-[var(--secondary-text)]">
                          Ref. comprobante: {payment.numeroReferencia}
                        </div>
                      )}
                    </FormulaBlock>

                    {/* Caja separada para notas manuales del propietario */}
                    {ownerNote && (
                      <div className="rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex items-start gap-2 text-xs">
                        <StickyNote className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 mt-0.5" />
                        <div className="text-[var(--text-secondary)] leading-relaxed">
                          <span className="font-semibold text-[var(--text-primary)] mr-1">
                            Nota:
                          </span>
                          <span>{ownerNote}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Barra de acciones */}
                  <div className="flex items-center gap-2 pt-1">
                    {!isPaid ? (
                      <button
                        type="button"
                        onClick={() => onOpenPaymentModal(payment)}
                        className="organic-btn-primary flex-1 min-h-[44px] px-4 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>{payment.montoPagado > 0 ? 'Abonar saldo' : 'Cobrar'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenReceiptModal(payment)}
                        className="flex-1 min-h-[44px] px-4 rounded-[12px] text-sm font-semibold bg-[var(--primary-bg)] text-[var(--primary)] hover:opacity-90 inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Ver recibo PDF</span>
                      </button>
                    )}

                    {!isPaid && (
                      <button
                        type="button"
                        onClick={() => onOpenReceiptModal(payment)}
                        title="Ver recibo / estado de cuenta PDF"
                        aria-label={`Ver PDF de ${tenant?.nombre || 'inquilino'}`}
                        className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--primary-bg)] text-[var(--primary)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                    )}

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={isPaid ? 'Enviar confirmación por WhatsApp' : 'Recordar cobro por WhatsApp'}
                        aria-label={`Enviar WhatsApp a ${tenant?.nombre || 'inquilino'}`}
                        className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--success-bg)] text-[var(--success-strong)] hover:opacity-90 border border-[var(--border)]"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onScheduleCalendarReminder({
                          summary: `Cobro arriendo: ${tenant?.nombre || 'Inquilino'} (${unit?.codigo || ''})`,
                          description: `Folio ${payment.folioRecibo}. Estado: ${timing.autoNotice}. Saldo: ${formatUSD(payment.saldoPendiente)}.`,
                          date: payment.fechaVencimiento,
                          tenantName: tenant?.nombre,
                          propertyName: prop?.nombre,
                          amount: payment.saldoPendiente || payment.totalACobrar,
                        })
                      }
                      title="Agendar en Google Calendar"
                      aria-label={`Agendar en Calendar a ${tenant?.nombre || 'inquilino'}`}
                      className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--secondary-bg)] text-[var(--secondary-text)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
                    >
                      <Calendar className="w-4 h-4" />
                    </button>

                    {payment.montoPagado > 0 && (
                      <button
                        type="button"
                        onClick={() => onRevertPaymentRequest(payment)}
                        title="Reabrir y corregir cobro"
                        aria-label={`Reabrir cobro ${payment.folioRecibo}`}
                        className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] border border-[var(--border)] cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // PANTALLA 5: GASTOS DE SERVICIOS + TARJETA HERO ESPRESSO RESUMEN MENSUAL PDF
  // ============================================================================
  const totalCollected = periodPayments.reduce((acc, p) => acc + p.montoPagado, 0);
  const totalOwnerExpenses = periodExpenses
    .filter((e) => e.pagadoPor === 'Propietario')
    .reduce((acc, e) => acc + e.monto, 0);
  const netProfit = totalCollected - totalOwnerExpenses;

  const filteredExpenses =
    categoryFilter === 'all'
      ? periodExpenses
      : periodExpenses.filter((e) => e.categoria === categoryFilter);

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-bold text-[var(--text-primary)]">
            Gastos de servicios
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Planillas de {periodLabel}. Solo las pagadas por el propietario se descuentan de tu ganancia neta.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewExpenseModal}
          className="organic-btn-primary px-4 min-h-[46px] text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo gasto</span>
        </button>
      </div>

      {/* Tarjeta Hero Espresso: Resumen Mensual PDF (Radio 24px) */}
      <section className="organic-hero p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2 min-w-0">
          <div className="inline-flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--hero-subtext)]">
              Cierre contable del mes
            </span>
            <span className="font-mono-tech text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-[var(--hero-text)]">
              {selectedPeriod}
            </span>
          </div>

          <h2 className="font-display text-[22px] sm:text-[26px] font-bold text-[var(--hero-text)]">
            Resumen Mensual PDF — {periodLabel}
          </h2>

          <div className="font-mono-tech text-xs sm:text-[13px] text-[var(--hero-subtext)] pt-0.5">
            Ingresos {formatUSD(totalCollected, false)} • Gastos{' '}
            {formatUSD(totalOwnerExpenses, false)} • Neto{' '}
            <strong className="text-[var(--hero-text)]">
              {formatUSD(netProfit)}
            </strong>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenMonthlyReport}
          className="organic-btn-hero px-5 min-h-[48px] text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span>Generar y compartir Resumen PDF</span>
        </button>
      </section>

      {/* Chips de filtro de las 6 categorías exactas */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
            categoryFilter === 'all'
              ? 'bg-[var(--primary)] text-[var(--on-primary)]'
              : 'bg-[var(--nav-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
          }`}
        >
          <span>Todas</span>
          <span
            className={`font-mono-tech text-[11px] px-1.5 rounded-full ${
              categoryFilter === 'all'
                ? 'bg-black/15 text-[var(--on-primary)]'
                : 'bg-[var(--surface)] text-[var(--text-muted)]'
            }`}
          >
            {periodExpenses.length}
          </span>
        </button>

        {UTILITY_CATEGORIES.map((cat) => {
          const count = periodExpenses.filter((e) => e.categoria === cat).length;
          const active = categoryFilter === cat;
          const Icon = CATEGORY_ICON[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'bg-[var(--nav-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{cat}</span>
              <span
                className={`font-mono-tech text-[11px] px-1.5 rounded-full ${
                  active
                    ? 'bg-black/15 text-[var(--on-primary)]'
                    : 'bg-[var(--surface)] text-[var(--text-muted)]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Lista de planillas */}
      {filteredExpenses.length === 0 ? (
        <div className="organic-card p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[var(--danger-bg)] text-[var(--danger-text)] flex items-center justify-center mx-auto">
            <Zap className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            No hay gastos registrados en {periodLabel}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            Registra tus planillas de Luz, Agua, Internet, Teléfono, Gas o Áreas Comunes para calcular la ganancia neta exacta.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenNewExpenseModal}
              className="organic-btn-primary px-5 min-h-[44px] text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar planilla</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredExpenses.map((exp) => {
            const prop = properties.find((p) => p.id === exp.propertyId);
            const Icon = CATEGORY_ICON[exp.categoria] || Zap;
            const isOwnerPaid = exp.pagadoPor === 'Propietario';

            return (
              <article
                key={exp.id}
                className="organic-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-[10px] bg-[var(--danger-bg)] text-[var(--danger-text)] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-[17px] font-bold text-[var(--text-primary)] truncate">
                          {exp.categoria}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {prop?.nombre || 'Propiedad'} · {exp.fechaPago}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-display text-[19px] font-bold text-[var(--danger-strong)]">
                        {formatUSD(exp.monto)}
                      </div>
                    </div>
                  </div>

                  <div className="organic-formula px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        isOwnerPaid
                          ? 'bg-[var(--danger-bg)] text-[var(--danger-strong)]'
                          : 'bg-[var(--secondary-bg)] text-[var(--secondary-text)]'
                      }`}
                    >
                      {exp.pagadoPor}
                    </span>
                    <span className="font-mono-tech text-[12px] text-[var(--text-secondary)]">
                      Medidor: {exp.referenciaMedidor || 'Sin código'}
                    </span>
                  </div>

                  {exp.notas && (
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {exp.notas}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() =>
                      onScheduleCalendarReminder({
                        summary: `Planilla ${exp.categoria}: ${prop?.nombre || ''}`,
                        description: `Monto: ${formatUSD(exp.monto)}. Medidor/Planilla: ${exp.referenciaMedidor}. ${exp.notas}`,
                        date: exp.fechaPago,
                        propertyName: prop?.nombre,
                        amount: exp.monto,
                      })
                    }
                    title="Agendar recordatorio en Google Calendar"
                    aria-label={`Agendar planilla de ${exp.categoria}`}
                    className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--secondary-bg)] text-[var(--secondary-text)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditExpenseModal(exp)}
                    title="Editar gasto"
                    aria-label={`Editar gasto ${exp.categoria}`}
                    className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteExpenseRequest(exp)}
                    title="Eliminar gasto"
                    aria-label={`Eliminar gasto ${exp.categoria}`}
                    className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--danger-bg)] text-[var(--danger-strong)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
