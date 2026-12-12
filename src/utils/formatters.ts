import {
  BillingFrequency,
  DepositStatus,
  RentPayment,
  Tenant,
  UtilityCategory,
} from '../types';

const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const SPANISH_MONTHS_SHORT = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

/**
 * Formatea siempre en dólares estadounidenses con dos decimales: "$1,384.60 USD"
 */
export function formatUSD(amount: number, includeCode = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? '-' : '';
  const absFormatted = Math.abs(safe).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return includeCode ? `${sign}$${absFormatted} USD` : `${sign}$${absFormatted}`;
}

/**
 * Formatea centavos enteros como "$450.00" para inputs de entrada rápida numérica.
 */
export function formatCentsToMoney(cents: number): string {
  const safeCents = Math.max(0, Math.round(Number.isFinite(cents) ? cents : 0));
  return formatUSD(safeCents / 100, false);
}

export function dollarsToCents(dollars: number): number {
  const safe = Number.isFinite(dollars) ? dollars : 0;
  return Math.max(0, Math.round(safe * 100));
}

export function centsToDollars(cents: number): number {
  const safeCents = Math.max(0, Math.round(Number.isFinite(cents) ? cents : 0));
  return Math.round(safeCents) / 100;
}

/**
 * Convierte cualquier periodo "YYYY-MM" a etiqueta legible ("Diciembre 2026")
 */
export function formatPeriodMonthYear(period: string): string {
  const [yStr, mStr] = period.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  if (!year || monthIndex < 0 || monthIndex > 11) return period;
  return `${SPANISH_MONTHS[monthIndex]} ${year}`;
}

export function formatPeriodShort(period: string): string {
  const [yStr, mStr] = period.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  if (!year || monthIndex < 0 || monthIndex > 11) return period;
  return `${SPANISH_MONTHS_SHORT[monthIndex]} ${String(year).slice(-2)}`;
}

/**
 * Desplaza un periodo "YYYY-MM" en +/- N meses de forma segura.
 */
export function shiftPeriod(period: string, deltaMonths: number): string {
  const [yStr, mStr] = period.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = Number(mStr) || new Date().getMonth() + 1;
  const date = new Date(year, month - 1 + deltaMonths, 1);
  const nextY = date.getFullYear();
  const nextM = String(date.getMonth() + 1).padStart(2, '0');
  return `${nextY}-${nextM}`;
}

/**
 * Normaliza un teléfono al formato internacional de Ecuador (+593) para enlaces wa.me y tel:.
 */
export function normalizeEcuadorPhoneDigits(rawPhone?: string): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('593')) return digits;
  if (digits.startsWith('0') && digits.length >= 9 && digits.length <= 10) {
    return `593${digits.slice(1)}`;
  }
  if (digits.length === 9 && digits.startsWith('9')) {
    return `593${digits}`;
  }
  return digits;
}

export function buildTelHref(rawPhone?: string): string | null {
  const digits = normalizeEcuadorPhoneDigits(rawPhone);
  if (!digits) return null;
  return `tel:+${digits}`;
}

export function buildWhatsAppUrl(rawPhone: string | undefined, message: string): string | null {
  const digits = normalizeEcuadorPhoneDigits(rawPhone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildPaymentWhatsAppMessage(params: {
  tenant?: Tenant;
  payment: RentPayment;
  propertyName?: string;
  unitCode?: string;
  autoBadge: string;
}): string {
  const { tenant, payment, propertyName, unitCode, autoBadge } = params;
  const name = tenant?.nombre || 'estimado(a) inquilino(a)';
  const periodText = formatPeriodMonthYear(payment.periodo);
  const unitText = unitCode ? `${unitCode}${propertyName ? ` (${propertyName})` : ''}` : propertyName || 'tu arriendo';

  if (payment.saldoPendiente <= 0) {
    const refPart = payment.numeroReferencia ? `\nReferencia: ${payment.numeroReferencia}` : '';
    return `Hola ${name}, confirmamos tu pago de arriendo correspondiente a ${periodText} (${unitText}).\n\nTotal pagado: ${formatUSD(payment.montoPagado)}\nMétodo: ${payment.metodoPago || 'Registrado'}${refPart}\nFolio de recibo: ${payment.folioRecibo}\n\n¡Muchas gracias por tu puntualidad!`;
  }

  return `Hola ${name}, te saludamos de RentaFácil. Te recordamos tu arriendo de ${periodText} correspondiente a ${unitText}.\n\nEstado: ${autoBadge}\nSaldo pendiente: ${formatUSD(payment.saldoPendiente)}\nFecha de corte: ${payment.fechaVencimiento}\n\nPor favor envíanos el comprobante cuando realices el pago. ¡Gracias!`;
}

/**
 * Adaptadores de compatibilidad automática para registros históricos en Firestore.
 */
export function normalizeLegacyDepositStatus(raw?: string): DepositStatus {
  switch (raw) {
    case 'Pendiente':
    case 'Pendiente de Entrega':
      return 'Pendiente';
    case 'Recibido':
    case 'Retenido Activo':
      return 'Recibido';
    case 'Devuelto':
      return 'Devuelto';
    case 'Aplicado':
    case 'Parcialmente Descontado':
      return 'Aplicado';
    default:
      return 'Recibido';
  }
}

export function normalizeLegacyUtilityCategory(raw?: string): UtilityCategory {
  switch (raw) {
    case 'Luz Eléctrica':
    case 'Agua Potable':
    case 'Internet Fibra':
    case 'Teléfono Fijo':
    case 'Gas':
    case 'Áreas Comunes':
      return raw;
    case 'Gas y Áreas Comunes':
      return 'Áreas Comunes';
    default:
      return 'Áreas Comunes';
  }
}

export function normalizeLegacyFrequency(raw?: string): BillingFrequency {
  if (raw === 'Quincenal (15 días)' || raw === 'Semanal (7 días)' || raw === 'Mensual') {
    return raw;
  }
  return 'Mensual';
}

export function shortFrequencyLabel(freq?: BillingFrequency): string {
  if (freq === 'Quincenal (15 días)') return 'Quincenal';
  if (freq === 'Semanal (7 días)') return 'Semanal';
  return 'Mensual';
}
