import { PaymentStatus, RentPayment } from '../types';

export interface PaymentTimingEvaluation {
  computedStatus: PaymentStatus;
  isOverdue: boolean;
  isDueToday: boolean;
  shouldPulse: boolean;
  daysOverdue: number;
  daysUntilDue: number;
  autoNotice: string;
  shortBadge: string;
  tone: 'success' | 'danger' | 'warning' | 'olive';
}

export function getLocalTodayStr(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffCalendarDays(fromDateStr: string, toDateStr: string): number {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return 0;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

/**
 * Evalúa automáticamente los 5 estados visuales exactos contra la fecha actual:
 * Pagado · Parcial · Vence hoy · Vence en X días · Venció hace X días
 */
export function evaluatePaymentTiming(
  payment: Pick<
    RentPayment,
    'fechaVencimiento' | 'saldoPendiente' | 'montoPagado' | 'fechaPago'
  >,
  referenceDate: Date = new Date()
): PaymentTimingEvaluation {
  const todayStr = getLocalTodayStr(referenceDate);

  if (payment.saldoPendiente <= 0) {
    const paidLateDays = payment.fechaPago
      ? diffCalendarDays(payment.fechaVencimiento, payment.fechaPago)
      : 0;

    return {
      computedStatus: 'Pagado',
      isOverdue: false,
      isDueToday: false,
      shouldPulse: false,
      daysOverdue: 0,
      daysUntilDue: 0,
      autoNotice:
        paidLateDays > 0
          ? `Pagado con ${paidLateDays} ${paidLateDays === 1 ? 'día' : 'días'} de retraso`
          : 'Pagado dentro del plazo',
      shortBadge: 'Pagado',
      tone: 'success',
    };
  }

  const diffDays = diffCalendarDays(payment.fechaVencimiento, todayStr);
  const isPartial = payment.montoPagado > 0;

  if (diffDays > 0) {
    const overdueLabel =
      diffDays === 1 ? 'Venció hace 1 día' : `Venció hace ${diffDays} días`;
    return {
      computedStatus: isPartial ? 'Parcial' : 'Atrasado',
      isOverdue: true,
      isDueToday: false,
      shouldPulse: true,
      daysOverdue: diffDays,
      daysUntilDue: 0,
      autoNotice: isPartial ? `Parcial · ${overdueLabel}` : overdueLabel,
      shortBadge: isPartial ? `Parcial · ${overdueLabel}` : overdueLabel,
      tone: isPartial ? 'warning' : 'danger',
    };
  }

  if (diffDays === 0) {
    return {
      computedStatus: isPartial ? 'Parcial' : 'Por vencer',
      isOverdue: false,
      isDueToday: true,
      shouldPulse: true,
      daysOverdue: 0,
      daysUntilDue: 0,
      autoNotice: isPartial ? 'Parcial · Vence hoy' : 'Vence hoy',
      shortBadge: isPartial ? 'Parcial · Vence hoy' : 'Vence hoy',
      tone: 'warning',
    };
  }

  const daysUntilDue = Math.abs(diffDays);
  const upcomingLabel =
    daysUntilDue === 1 ? 'Vence en 1 día' : `Vence en ${daysUntilDue} días`;

  return {
    computedStatus: isPartial ? 'Parcial' : 'Por vencer',
    isOverdue: false,
    isDueToday: false,
    shouldPulse: false,
    daysOverdue: 0,
    daysUntilDue,
    autoNotice: isPartial ? `Parcial · ${upcomingLabel}` : upcomingLabel,
    shortBadge: isPartial ? 'Parcial' : upcomingLabel,
    tone: isPartial ? 'warning' : 'olive',
  };
}

export function stripLegacyAutoNotes(notes?: string): string | undefined {
  if (!notes) return undefined;
  const cleaned = notes
    .replace(/^Venci[oó]\s+el\s+[^.]*\.\s*/i, '')
    .replace(/^Pr[oó]ximo corte de pago[^.]*\.\s*/i, '')
    .replace(/^Pago mensual registrado al d[ií]a\.\s*/i, '')
    .replace(/^Ticket generado para cobro del periodo\.\s*/i, '')
    .trim();

  return cleaned || undefined;
}

export function reconcilePaymentsAutomatically(
  payments: RentPayment[],
  referenceDate: Date = new Date()
): RentPayment[] {
  return payments.map((pay) => {
    const timing = evaluatePaymentTiming(pay, referenceDate);
    const cleanedNotes = stripLegacyAutoNotes(pay.notas);

    if (pay.estado === timing.computedStatus && pay.notas === cleanedNotes) {
      return pay;
    }

    return {
      ...pay,
      estado: timing.computedStatus,
      notas: cleanedNotes,
    };
  });
}
