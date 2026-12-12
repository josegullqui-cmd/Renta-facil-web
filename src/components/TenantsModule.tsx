import React, { useState } from 'react';
import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  DepositStatus,
  DEPOSIT_STATUSES,
  CalendarReminderPayload,
} from '../types';
import { computeTenantRentBreakdown } from '../data/seedData';
import {
  buildPaymentWhatsAppMessage,
  buildTelHref,
  buildWhatsAppUrl,
  formatUSD,
  shortFrequencyLabel,
} from '../utils/formatters';
import { evaluatePaymentTiming } from '../services/paymentStatusEngine';
import { FormulaBlock } from './OrganicUI';
import {
  Plus,
  Search,
  Phone,
  MessageCircle,
  Calendar,
  CreditCard,
  Pencil,
  Trash2,
  LogOut,
  Users,
  ShieldCheck,
  FileText,
} from 'lucide-react';

interface TenantsModuleProps {
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  payments: RentPayment[];
  selectedPropertyId: string;
  selectedPeriod: string;
  onAddTenant: () => void;
  onEditTenant: (tenant: Tenant) => void;
  onDeleteTenant: (tenant: Tenant) => void;
  onUpdateDepositStatus: (tenantId: string, status: DepositStatus) => void;
  onRequestEndLease: (tenant: Tenant) => void;
  onCollectPayment: (payment: RentPayment) => void;
  onViewReceipt: (payment: RentPayment) => void;
  onScheduleReminder: (payload: CalendarReminderPayload) => void;
}

const DEPOSIT_STYLE: Record<DepositStatus, string> = {
  Recibido: 'bg-[var(--success-bg)] text-[var(--success-strong)]',
  Pendiente: 'bg-[var(--warning-bg)] text-[var(--warning-strong)]',
  Devuelto: 'bg-[var(--secondary-bg)] text-[var(--secondary-text)]',
  Aplicado: 'bg-[var(--primary-bg)] text-[var(--primary)]',
};

export const TenantsModule: React.FC<TenantsModuleProps> = ({
  properties,
  units,
  tenants,
  payments,
  selectedPropertyId,
  selectedPeriod,
  onAddTenant,
  onEditTenant,
  onDeleteTenant,
  onUpdateDepositStatus,
  onRequestEndLease,
  onCollectPayment,
  onViewReceipt,
  onScheduleReminder,
}) => {
  const [statusFilter, setStatusFilter] = useState<'activos' | 'finalizados'>('activos');
  const [searchQuery, setSearchQuery] = useState('');

  const scopedTenants = tenants.filter(
    (t) => selectedPropertyId === 'all' || t.propertyId === selectedPropertyId
  );

  const activeCount = scopedTenants.filter((t) => t.activo).length;
  const endedCount = scopedTenants.filter((t) => !t.activo).length;

  const filteredTenants = scopedTenants.filter((t) => {
    const matchesStatus = statusFilter === 'activos' ? t.activo : !t.activo;
    if (!matchesStatus) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const unit = units.find((u) => u.id === t.unitId);
    const prop = properties.find((p) => p.id === t.propertyId);
    return (
      t.nombre.toLowerCase().includes(q) ||
      t.telefono.toLowerCase().includes(q) ||
      (unit?.codigo.toLowerCase().includes(q) ?? false) ||
      (prop?.nombre.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-bold text-[var(--text-primary)]">
            Inquilinos y contratos
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Ficha limpia con fórmula de arriendo, garantía y contacto directo para Ecuador (+593).
          </p>
        </div>

        <button
          type="button"
          onClick={onAddTenant}
          className="organic-btn-primary px-4 min-h-[46px] text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo inquilino</span>
        </button>
      </div>

      {/* Filtros Activos / Finalizados + Buscador */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-full bg-[var(--nav-pill)] border border-[var(--border)] self-start">
          <button
            type="button"
            onClick={() => setStatusFilter('activos')}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'activos'
                ? 'bg-[var(--surface)] text-[var(--primary)] border border-[var(--border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Activos ({activeCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('finalizados')}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'finalizados'
                ? 'bg-[var(--surface)] text-[var(--primary)] border border-[var(--border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Finalizados ({endedCount})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar inquilino o unidad..."
            className="organic-input w-full pl-10 pr-3.5 py-2.5 text-xs"
          />
        </div>
      </div>

      {/* Tarjetas de inquilinos */}
      {filteredTenants.length === 0 ? (
        <div className="organic-card p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[var(--primary-bg)] text-[var(--primary)] flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            {statusFilter === 'activos'
              ? 'No hay inquilinos activos en esta vista'
              : 'Sin contratos finalizados'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            {statusFilter === 'activos'
              ? 'Registra un inquilino para asignarle su unidad, frecuencia de cobro y fórmula mensual.'
              : 'Cuando finalices un contrato, su historial y estado de garantía quedarán guardados aquí.'}
          </p>
          {statusFilter === 'activos' && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onAddTenant}
                className="organic-btn-primary px-5 min-h-[44px] text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar inquilino</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredTenants.map((tenant) => {
            const prop = properties.find((p) => p.id === tenant.propertyId);
            const unit = units.find((u) => u.id === tenant.unitId);
            const breakdown = computeTenantRentBreakdown(tenant);
            const periodPayment = payments.find(
              (p) => p.tenantId === tenant.id && p.periodo === selectedPeriod
            );
            const telHref = buildTelHref(tenant.telefono);

            const waMessage = periodPayment
              ? buildPaymentWhatsAppMessage({
                  tenant,
                  payment: periodPayment,
                  propertyName: prop?.nombre,
                  unitCode: unit?.codigo,
                  autoBadge: evaluatePaymentTiming(periodPayment).autoNotice,
                })
              : `Hola ${tenant.nombre}, te saludamos de RentaFácil respecto a tu arriendo en ${unit?.codigo || ''} (${prop?.nombre || ''}).`;
            const waUrl = buildWhatsAppUrl(tenant.telefono, waMessage);

            return (
              <article
                key={tenant.id}
                className="organic-card p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  {/* Cabecera */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            tenant.activo
                              ? 'bg-[var(--success-bg)] text-[var(--success-strong)]'
                              : 'bg-[var(--nav-pill)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {tenant.activo ? 'Activo' : 'Finalizado'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--secondary-bg)] text-[var(--secondary-text)]">
                          {shortFrequencyLabel(tenant.frecuenciaCobro)}
                        </span>
                      </div>

                      <h2 className="font-display text-[19px] font-bold text-[var(--text-primary)] truncate">
                        {tenant.nombre}
                      </h2>

                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {unit?.codigo || 'Sin unidad'} · {prop?.nombre || 'Propiedad'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditTenant(tenant)}
                        title="Editar inquilino"
                        aria-label={`Editar a ${tenant.nombre}`}
                        className="w-9 h-9 rounded-[8px] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTenant(tenant)}
                        title="Eliminar registro"
                        aria-label={`Eliminar a ${tenant.nombre}`}
                        className="w-9 h-9 rounded-[8px] bg-[var(--danger-bg)] text-[var(--danger-strong)] hover:opacity-90 border border-[var(--border)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Datos de contacto limpios (sin edad ni garante) */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                    <span className="font-mono-tech text-[12px] text-[var(--text-primary)]">
                      {tenant.telefono || 'Sin teléfono'}
                    </span>
                    {tenant.ocupacion && <span>· {tenant.ocupacion}</span>}
                    {tenant.email && (
                      <span className="truncate text-[var(--text-muted)]">
                        {tenant.email}
                      </span>
                    )}
                  </div>

                  {tenant.contactoEmergencia && (
                    <div className="text-[11px] text-[var(--text-muted)]">
                      Referencia: {tenant.contactoEmergencia}
                    </div>
                  )}

                  {/* FormulaBlock */}
                  <FormulaBlock>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        Arriendo neto ({shortFrequencyLabel(tenant.frecuenciaCobro)})
                      </span>
                      <span className="font-display text-[17px] font-bold text-[var(--text-primary)]">
                        {formatUSD(breakdown.totalACobrar)}
                      </span>
                    </div>
                    <div className="font-mono-tech text-[12px] text-[var(--text-secondary)]">
                      Base {formatUSD(breakdown.canonBase, false)} + Extras{' '}
                      {formatUSD(breakdown.cargosServiciosInquilino, false)} − Desc.{' '}
                      {formatUSD(breakdown.descuentoServiciosAsumidos, false)} ={' '}
                      <strong className="text-[var(--text-primary)]">
                        {formatUSD(breakdown.totalACobrar, false)}
                      </strong>
                    </div>
                    <div className="font-mono-tech text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        Contrato: {tenant.fechaInicioContrato} → {tenant.fechaFinContrato}
                      </span>
                      <span>Corte día {tenant.diaCortePago}</span>
                    </div>
                  </FormulaBlock>

                  {/* Garantía (4 estados exactos editables) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border-subtle)] px-3.5 py-2.5 bg-[var(--surface)]">
                    <div className="flex items-center gap-2 text-xs">
                      <ShieldCheck className="w-4 h-4 text-[var(--secondary)] shrink-0" />
                      <span className="text-[var(--text-secondary)]">Garantía:</span>
                      <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                        {formatUSD(tenant.depositoGarantia.montoActual)}
                      </span>
                    </div>

                    <select
                      aria-label={`Estado de garantía de ${tenant.nombre}`}
                      value={tenant.depositoGarantia.estado}
                      onChange={(e) =>
                        onUpdateDepositStatus(
                          tenant.id,
                          e.target.value as DepositStatus
                        )
                      }
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border border-transparent cursor-pointer focus:outline-none ${DEPOSIT_STYLE[tenant.depositoGarantia.estado]}`}
                    >
                      {DEPOSIT_STATUSES.map((st) => (
                        <option
                          key={st}
                          value={st}
                          className="bg-[var(--surface)] text-[var(--text-primary)]"
                        >
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Barra de acciones */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2">
                    {telHref && (
                      <a
                        href={telHref}
                        title="Llamar"
                        aria-label={`Llamar a ${tenant.nombre}`}
                        className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--secondary-bg)] text-[var(--secondary-text)] hover:opacity-90 border border-[var(--border)]"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Enviar WhatsApp"
                        aria-label={`WhatsApp a ${tenant.nombre}`}
                        className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--success-bg)] text-[var(--success-strong)] hover:opacity-90 border border-[var(--border)]"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const dueDate =
                          periodPayment?.fechaVencimiento ||
                          `${selectedPeriod}-${String(tenant.diaCortePago).padStart(2, '0')}`;
                        onScheduleReminder({
                          summary: `Cobro arriendo: ${tenant.nombre} (${unit?.codigo || ''})`,
                          description: `Canon neto: ${formatUSD(breakdown.totalACobrar)} (${tenant.frecuenciaCobro}). Propiedad: ${prop?.nombre || ''}.`,
                          date: dueDate,
                          tenantName: tenant.nombre,
                          propertyName: prop?.nombre,
                          amount: periodPayment?.saldoPendiente ?? breakdown.totalACobrar,
                        });
                      }}
                      title="Agendar en Google Calendar"
                      aria-label={`Agendar recordatorio de ${tenant.nombre}`}
                      className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--secondary-bg)] text-[var(--secondary-text)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
                    >
                      <Calendar className="w-4 h-4" />
                    </button>

                    {tenant.activo && periodPayment && periodPayment.saldoPendiente > 0 ? (
                      <button
                        type="button"
                        onClick={() => onCollectPayment(periodPayment)}
                        className="organic-btn-primary flex-1 min-h-[44px] px-4 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>Cobrar</span>
                      </button>
                    ) : periodPayment ? (
                      <button
                        type="button"
                        onClick={() => onViewReceipt(periodPayment)}
                        className="flex-1 min-h-[44px] px-4 rounded-[12px] text-xs font-semibold bg-[var(--primary-bg)] text-[var(--primary)] hover:opacity-90 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Ver recibo PDF</span>
                      </button>
                    ) : null}
                  </div>

                  {tenant.activo && (
                    <button
                      type="button"
                      onClick={() => onRequestEndLease(tenant)}
                      className="organic-btn-secondary w-full min-h-[42px] px-3 text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                      <span>Finalizar arriendo y liberar unidad</span>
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
};
