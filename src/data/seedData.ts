import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  UtilityExpense,
} from '../types';
import propLosPinosImg from '../assets/images/estate_los_pinos_1794673894685.jpg';
import propSanMarcosImg from '../assets/images/estate_san_marcos_1794673894321.jpg';
import propVillaJardinImg from '../assets/images/estate_villa_jardin_1794673893920.jpg';
import propPortfolioOverviewImg from '../assets/images/estate_portfolio_hero_1794673893215.jpg';
import loginHeroEditorialImg from '../assets/images/login_hero_editorial.jpg';
import { formatPeriodMonthYear, formatPeriodShort, shiftPeriod } from '../utils/formatters';

export const PORTFOLIO_OVERVIEW_IMAGE = propPortfolioOverviewImg;
export const LOGIN_HERO_IMAGE = loginHeroEditorialImg;

export const PROPERTY_COVER_PRESETS = [
  { id: 'los-pinos', label: 'Edificio Residencial Moderno', url: propLosPinosImg },
  { id: 'san-marcos', label: 'Casona Universitaria', url: propSanMarcosImg },
  { id: 'villa-jardin', label: 'Villa con Jardín Central', url: propVillaJardinImg },
  { id: 'portfolio', label: 'Conjunto Patrimonial', url: propPortfolioOverviewImg },
];

export function getDefaultCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function buildRecentPeriodsWindow(centerPeriod: string, count = 6) {
  const list: { id: string; label: string; shortLabel: string }[] = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    const id = shiftPeriod(centerPeriod, offset);
    list.push({
      id,
      label: formatPeriodMonthYear(id),
      shortLabel: formatPeriodShort(id),
    });
  }
  return list;
}

export function computeTenantRentBreakdown(tenant: Tenant) {
  const canonBase = Number(tenant.canonBase || 0);
  const cargosServiciosInquilino = Array.isArray(tenant.cargosExtra)
    ? tenant.cargosExtra.reduce((acc, item) => acc + Number(item.montoMensual || 0), 0)
    : 0;
  const descuentoServiciosAsumidos =
    tenant.acuerdoDescuento && Number(tenant.acuerdoDescuento.montoDescuento || 0) > 0
      ? Number(tenant.acuerdoDescuento.montoDescuento)
      : 0;
  const totalACobrar = Math.max(
    0,
    Math.round((canonBase + cargosServiciosInquilino - descuentoServiciosAsumidos) * 100) / 100
  );
  return {
    canonBase,
    cargosServiciosInquilino,
    descuentoServiciosAsumidos,
    totalACobrar,
  };
}

/**
 * Cartera compacta de ejemplo (10 documentos exactos en Firestore):
 * 1 casa, 3 unidades, 2 inquilinos, 2 cobros y 2 gastos de servicio.
 */
export function buildCompactStarterPortfolio(period: string): {
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  payments: RentPayment[];
  expenses: UtilityExpense[];
} {
  const propId = 'prop-demo-1';
  const properties: Property[] = [
    {
      id: propId,
      nombre: 'Casa Residencial Los Pinos',
      direccion: 'Av. Los Pinos 442 y Calle 12',
      ciudad: 'Quito · Sector Norte',
      tipo: 'Edificio de Departamentos',
      totalUnidades: 3,
      metaMargenNeto: 82,
      notasOperativas: 'Propiedad de ejemplo con 3 unidades para probar cobros, recibos y gastos.',
      imagenUrl: propLosPinosImg,
    },
  ];

  const units: Unit[] = [
    {
      id: 'unit-demo-101',
      propertyId: propId,
      codigo: 'Dpto 101',
      piso: 'Piso 1',
      tipo: 'Departamento Exclusivo',
      canonSugerido: 420,
      estado: 'Ocupado',
      descripcion: 'Departamento de 1 dormitorio con balcón y luz independiente.',
    },
    {
      id: 'unit-demo-102',
      propertyId: propId,
      codigo: 'Dpto 102',
      piso: 'Piso 1',
      tipo: 'Estudio Amoblado',
      canonSugerido: 320,
      estado: 'Ocupado',
      descripcion: 'Estudio amoblado con parqueadero cubierto adicional.',
    },
    {
      id: 'unit-demo-201',
      propertyId: propId,
      codigo: 'Suite 201',
      piso: 'Piso 2',
      tipo: 'Suite Individual',
      canonSugerido: 360,
      estado: 'Disponible',
      descripcion: 'Suite luminosa recién pintada lista para arrendar.',
    },
  ];

  const tenants: Tenant[] = [
    {
      id: 'ten-demo-1',
      propertyId: propId,
      unitId: 'unit-demo-101',
      nombre: 'Camila Paredes',
      ocupacion: 'Arquitecta',
      telefono: '+593 99 412 8831',
      email: 'camila.paredes@correo.ec',
      contactoEmergencia: 'Carlos Paredes (Padre) · +593 98 331 2044',
      frecuenciaCobro: 'Mensual',
      diaCortePago: 5,
      fechaInicioContrato: '2026-06-01',
      fechaFinContrato: '2027-06-01',
      canonBase: 420,
      modalidadServicios: 'exclusive_extra',
      cargosExtra: [
        { concepto: 'Parqueadero / Gas', montoMensual: 15, detalle: 'Estacionamiento cubierto' },
      ],
      depositoGarantia: {
        montoOriginal: 420,
        montoActual: 420,
        fechaEntrega: '2026-05-29',
        estado: 'Recibido',
        observaciones: 'Depósito completo entregado al ingreso.',
      },
      activo: true,
    },
    {
      id: 'ten-demo-2',
      propertyId: propId,
      unitId: 'unit-demo-102',
      nombre: 'Mateo Villacís',
      ocupacion: 'Ingeniero de Software',
      telefono: '+593 98 774 1920',
      email: 'mateo.villacis@correo.ec',
      contactoEmergencia: 'Elena Villacís (Madre) · +593 99 550 7123',
      frecuenciaCobro: 'Mensual',
      diaCortePago: 15,
      fechaInicioContrato: '2026-07-01',
      fechaFinContrato: '2027-07-01',
      canonBase: 320,
      modalidadServicios: 'service_discount',
      cargosExtra: [],
      acuerdoDescuento: {
        servicioAsumido: 'Internet Fibra',
        montoDescuento: 20,
        explicacion: 'Descuento por gestionar el router principal.',
      },
      depositoGarantia: {
        montoOriginal: 320,
        montoActual: 320,
        fechaEntrega: '2026-06-28',
        estado: 'Recibido',
        observaciones: 'Sin novedades.',
      },
      activo: true,
    },
  ];

  const payments: RentPayment[] = [
    {
      id: `pay-demo-1-${period}`,
      tenantId: 'ten-demo-1',
      propertyId: propId,
      unitId: 'unit-demo-101',
      periodo: period,
      canonBase: 420,
      cargosServiciosInquilino: 15,
      descuentoServiciosAsumidos: 0,
      totalACobrar: 435,
      montoPagado: 0,
      saldoPendiente: 435,
      fechaVencimiento: `${period}-05`,
      estado: 'Atrasado',
      folioRecibo: `REC-${period.replace('-', '')}-001`,
      notas: 'Acordó transferir esta tarde.',
    },
    {
      id: `pay-demo-2-${period}`,
      tenantId: 'ten-demo-2',
      propertyId: propId,
      unitId: 'unit-demo-102',
      periodo: period,
      canonBase: 320,
      cargosServiciosInquilino: 0,
      descuentoServiciosAsumidos: 20,
      totalACobrar: 300,
      montoPagado: 300,
      saldoPendiente: 0,
      fechaVencimiento: `${period}-15`,
      fechaPago: `${period}-04`,
      metodoPago: 'Transferencia Bancaria',
      numeroReferencia: `TRF-${period.replace('-', '')}-8821`,
      estado: 'Pagado',
      folioRecibo: `REC-${period.replace('-', '')}-002`,
    },
  ];

  const expenses: UtilityExpense[] = [
    {
      id: `exp-demo-1-${period}`,
      propertyId: propId,
      periodo: period,
      categoria: 'Luz Eléctrica',
      monto: 48.5,
      fechaPago: `${period}-03`,
      referenciaMedidor: 'EEQ-204981',
      pagadoPor: 'Propietario',
      notas: 'Planilla mensual eléctrica general.',
    },
    {
      id: `exp-demo-2-${period}`,
      propertyId: propId,
      periodo: period,
      categoria: 'Áreas Comunes',
      monto: 32,
      fechaPago: `${period}-04`,
      referenciaMedidor: 'MANT-0102',
      pagadoPor: 'Propietario',
      notas: 'Limpieza quincenal de pasillos y jardín.',
    },
  ];

  return { properties, units, tenants, payments, expenses };
}
