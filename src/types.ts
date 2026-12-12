export type ThemeMode = 'light' | 'dark';

export interface ReminderSettings {
  enabled: boolean;
  daysBeforeDue: number;
  notifyOnDueDay: boolean;
  overdueCadenceDays: number;
  reminderTime: string; // HH:mm
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  daysBeforeDue: 3,
  notifyOnDueDay: true,
  overdueCadenceDays: 3,
  reminderTime: '09:00',
};

export type PropertyType =
  | 'Edificio de Departamentos'
  | 'Casa Grande Compartida'
  | 'Conjunto de Suites';

export const PROPERTY_TYPES: PropertyType[] = [
  'Edificio de Departamentos',
  'Casa Grande Compartida',
  'Conjunto de Suites',
];

export interface Property {
  id: string;
  nombre: string;
  direccion: string;
  ciudad: string;
  tipo: PropertyType;
  totalUnidades: number;
  metaMargenNeto: number;
  notasOperativas: string;
  imagenUrl?: string;
}

export type UnitType =
  | 'Departamento Exclusivo'
  | 'Suite Individual'
  | 'Estudio Amoblado'
  | 'Habitación con Baño';

export const UNIT_TYPES: UnitType[] = [
  'Departamento Exclusivo',
  'Suite Individual',
  'Estudio Amoblado',
  'Habitación con Baño',
];

export type UnitStatus = 'Ocupado' | 'Disponible' | 'Mantenimiento';

export const UNIT_STATUSES: UnitStatus[] = ['Ocupado', 'Disponible', 'Mantenimiento'];

export interface Unit {
  id: string;
  propertyId: string;
  codigo: string;
  piso: string;
  tipo: UnitType;
  canonSugerido: number;
  estado: UnitStatus;
  descripcion: string;
}

export type BillingFrequency =
  | 'Mensual'
  | 'Quincenal (15 días)'
  | 'Semanal (7 días)';

export const BILLING_FREQUENCIES: BillingFrequency[] = [
  'Mensual',
  'Quincenal (15 días)',
  'Semanal (7 días)',
];

export type ServiceBillingMode =
  | 'all_inclusive'
  | 'exclusive_extra'
  | 'service_discount';

export interface ExtraServiceCharge {
  concepto:
    | 'Luz Eléctrica'
    | 'Agua Potable'
    | 'Internet Fibra'
    | 'Teléfono / Cable'
    | 'Parqueadero / Gas';
  montoMensual: number;
  detalle: string;
}

export interface ServiceDiscountAgreement {
  servicioAsumido: string;
  montoDescuento: number;
  explicacion: string;
}

export type DepositStatus = 'Pendiente' | 'Recibido' | 'Devuelto' | 'Aplicado';

export const DEPOSIT_STATUSES: DepositStatus[] = [
  'Pendiente',
  'Recibido',
  'Devuelto',
  'Aplicado',
];

export interface SecurityDeposit {
  montoOriginal: number;
  montoActual: number;
  fechaEntrega: string;
  estado: DepositStatus;
  observaciones: string;
}

export interface Tenant {
  id: string;
  propertyId: string;
  unitId: string;
  nombre: string;
  ocupacion: string;
  telefono: string;
  email: string;
  contactoEmergencia: string; // Contacto de referencia opcional (ej. Padre, Madre)
  frecuenciaCobro: BillingFrequency;
  diaCortePago: number;
  fechaInicioContrato: string;
  fechaFinContrato: string;
  canonBase: number;
  modalidadServicios: ServiceBillingMode;
  cargosExtra: ExtraServiceCharge[];
  acuerdoDescuento?: ServiceDiscountAgreement;
  depositoGarantia: SecurityDeposit;
  activo: boolean;
}

export type PaymentStatus = 'Pagado' | 'Parcial' | 'Por vencer' | 'Atrasado';

export type PaymentMethod =
  | 'Transferencia Bancaria'
  | 'Efectivo'
  | 'Depósito'
  | 'Billetera Digital';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Transferencia Bancaria',
  'Efectivo',
  'Depósito',
  'Billetera Digital',
];

export interface RentPayment {
  id: string;
  tenantId: string;
  propertyId: string;
  unitId: string;
  periodo: string; // "YYYY-MM"
  canonBase: number;
  cargosServiciosInquilino: number;
  descuentoServiciosAsumidos: number;
  totalACobrar: number;
  montoPagado: number;
  saldoPendiente: number;
  fechaVencimiento: string; // "YYYY-MM-DD"
  fechaPago?: string;
  metodoPago?: PaymentMethod;
  numeroReferencia?: string;
  estado: PaymentStatus;
  folioRecibo: string;
  notas?: string;
}

export type UtilityCategory =
  | 'Luz Eléctrica'
  | 'Agua Potable'
  | 'Internet Fibra'
  | 'Teléfono Fijo'
  | 'Gas'
  | 'Áreas Comunes';

export const UTILITY_CATEGORIES: UtilityCategory[] = [
  'Luz Eléctrica',
  'Agua Potable',
  'Internet Fibra',
  'Teléfono Fijo',
  'Gas',
  'Áreas Comunes',
];

export interface UtilityExpense {
  id: string;
  propertyId: string;
  periodo: string; // "YYYY-MM"
  categoria: UtilityCategory;
  monto: number;
  fechaPago: string;
  referenciaMedidor: string;
  pagadoPor: 'Propietario' | 'Compensado por Inquilino';
  inquilinoCompensadorId?: string;
  notas: string;
}

export interface CalendarReminderPayload {
  summary: string;
  description: string;
  date: string; // YYYY-MM-DD
  tenantName?: string;
  propertyName?: string;
  amount?: number;
}
