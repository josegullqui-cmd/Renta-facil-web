import React, { useState } from 'react';
import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  UnitStatus,
} from '../types';
import { computeTenantRentBreakdown } from '../data/seedData';
import { formatUSD, shortFrequencyLabel } from '../utils/formatters';
import {
  Plus,
  Building2,
  MapPin,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  UserPlus,
  CreditCard,
  LogOut,
  DoorOpen,
} from 'lucide-react';

interface PropertiesModuleProps {
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  payments: RentPayment[];
  selectedPeriod: string;
  onAddProperty: () => void;
  onEditProperty: (property: Property) => void;
  onDeleteProperty: (property: Property) => void;
  onAddUnit: (propertyId: string) => void;
  onEditUnit: (unit: Unit) => void;
  onDeleteUnit: (unit: Unit) => void;
  onAssignTenantToUnit: (propertyId: string, unitId: string) => void;
  onCollectPayment: (payment: RentPayment) => void;
  onRequestEndLease: (tenant: Tenant) => void;
}

const UNIT_STATUS_STYLE: Record<UnitStatus, string> = {
  Ocupado: 'bg-[var(--success-bg)] text-[var(--success-strong)]',
  Disponible: 'bg-[var(--secondary-bg)] text-[var(--secondary-text)]',
  Mantenimiento: 'bg-[var(--warning-bg)] text-[var(--warning-strong)]',
};

export const PropertiesModule: React.FC<PropertiesModuleProps> = ({
  properties,
  units,
  tenants,
  payments,
  selectedPeriod,
  onAddProperty,
  onEditProperty,
  onDeleteProperty,
  onAddUnit,
  onEditUnit,
  onDeleteUnit,
  onAssignTenantToUnit,
  onCollectPayment,
  onRequestEndLease,
}) => {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (propId: string) => {
    setCollapsedIds((prev) => ({ ...prev, [propId]: !prev[propId] }));
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-bold text-[var(--text-primary)]">
            Mis propiedades
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Gestiona tus casas, edificios y habitaciones con estado de ocupación en tiempo real.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddProperty}
          className="organic-btn-primary px-4 min-h-[46px] text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nueva casa</span>
        </button>
      </div>

      {/* Lista de propiedades */}
      {properties.length === 0 ? (
        <div className="organic-card p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[var(--primary-bg)] text-[var(--primary)] flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Aún no registras ninguna propiedad
          </h2>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">
            Crea tu primera casa o edificio para añadir departamentos, suites o habitaciones y comenzar a llevar el control financiero.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onAddProperty}
              className="organic-btn-primary px-5 min-h-[46px] text-sm inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Agregar mi primera propiedad</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {properties.map((prop) => {
            const propUnits = units.filter((u) => u.propertyId === prop.id);
            const occupiedCount = propUnits.filter((u) => u.estado === 'Ocupado').length;
            const isExpanded = !collapsedIds[prop.id];

            return (
              <section key={prop.id} className="organic-card overflow-hidden">
                {/* Cabecera de la tarjeta de propiedad */}
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => toggleExpand(prop.id)}
                      className="text-left flex-1 min-w-0 space-y-2 cursor-pointer group"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--secondary-bg)] text-[var(--secondary-text)]">
                          {prop.tipo}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--success-bg)] text-[var(--success-strong)]">
                          Ocupación: {occupiedCount}/{propUnits.length}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono-tech font-medium bg-[var(--nav-pill)] text-[var(--text-secondary)]">
                          Meta margen: {prop.metaMargenNeto}%
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <h2 className="font-display text-[20px] font-bold text-[var(--text-primary)] group-hover:text-[var(--primary)] transition-colors truncate">
                          {prop.nombre}
                        </h2>
                        <span className="text-[var(--text-muted)] shrink-0">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                        <span className="truncate">
                          {prop.direccion}
                          {prop.ciudad ? `, ${prop.ciudad}` : ''}
                        </span>
                      </div>
                    </button>

                    {/* Acciones de propiedad */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAddUnit(prop.id)}
                        className="organic-btn-secondary px-3.5 min-h-[44px] text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-[var(--primary)]" />
                        <span>Agregar unidad</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditProperty(prop)}
                        title="Editar propiedad"
                        aria-label={`Editar ${prop.nombre}`}
                        className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteProperty(prop)}
                        title="Eliminar propiedad"
                        aria-label={`Eliminar ${prop.nombre}`}
                        className="organic-action-sq inline-flex items-center justify-center shrink-0 bg-[var(--danger-bg)] text-[var(--danger-strong)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {prop.notasOperativas && (
                    <p className="text-xs text-[var(--text-muted)] bg-[var(--surface-elevated)] px-3.5 py-2.5 rounded-[12px]">
                      {prop.notasOperativas}
                    </p>
                  )}
                </div>

                {/* Lista desplegable de unidades/pisos */}
                {isExpanded && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-elevated)]/45 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--text-secondary)]">
                        Unidades y habitaciones ({propUnits.length})
                      </span>
                    </div>

                    {propUnits.length === 0 ? (
                      <div className="rounded-[12px] border border-dashed border-[var(--border)] bg-[var(--surface)] p-5 text-center space-y-2.5">
                        <DoorOpen className="w-5 h-5 text-[var(--text-muted)] mx-auto" />
                        <p className="text-xs text-[var(--text-secondary)]">
                          Esta propiedad aún no tiene departamentos o habitaciones registrados.
                        </p>
                        <button
                          type="button"
                          onClick={() => onAddUnit(prop.id)}
                          className="organic-btn-primary px-4 min-h-[42px] text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Crear primera unidad</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {propUnits.map((unit) => {
                          const activeTenant = tenants.find(
                            (t) => t.unitId === unit.id && t.activo
                          );
                          const currentPayment = activeTenant
                            ? payments.find(
                                (p) =>
                                  p.tenantId === activeTenant.id &&
                                  p.periodo === selectedPeriod
                              )
                            : undefined;
                          const rentBreakdown = activeTenant
                            ? computeTenantRentBreakdown(activeTenant)
                            : null;

                          return (
                            <div
                              key={unit.id}
                              className="rounded-[12px] bg-[var(--surface)] border border-[var(--border)] p-4 flex flex-col justify-between gap-3"
                            >
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h3 className="font-display text-[16px] font-bold text-[var(--text-primary)]">
                                        {unit.codigo}
                                      </h3>
                                      <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
                                        {unit.piso}
                                      </span>
                                    </div>
                                    <p className="text-xs text-[var(--text-secondary)]">
                                      {unit.tipo}
                                    </p>
                                  </div>

                                  <span
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${UNIT_STATUS_STYLE[unit.estado]}`}
                                  >
                                    {unit.estado}
                                  </span>
                                </div>

                                {activeTenant && rentBreakdown ? (
                                  <div className="rounded-[10px] bg-[var(--surface-elevated)] px-3 py-2.5 flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                        {activeTenant.nombre}
                                      </div>
                                      <div className="text-[11px] text-[var(--text-muted)]">
                                        {shortFrequencyLabel(activeTenant.frecuenciaCobro)} · Corte día{' '}
                                        {activeTenant.diaCortePago}
                                      </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <div className="font-mono-tech text-xs font-semibold text-[var(--text-primary)]">
                                        {formatUSD(rentBreakdown.totalACobrar)}
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="rounded-[10px] bg-[var(--surface-elevated)] px-3 py-2 flex items-center justify-between text-xs">
                                    <span className="text-[var(--text-muted)]">
                                      Canon sugerido
                                    </span>
                                    <span className="font-mono-tech font-semibold text-[var(--text-primary)]">
                                      {formatUSD(unit.canonSugerido)}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Acciones de unidad */}
                              <div className="flex items-center justify-between gap-2 pt-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {!activeTenant && unit.estado !== 'Mantenimiento' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onAssignTenantToUnit(prop.id, unit.id)
                                      }
                                      className="organic-btn-primary px-3 min-h-[38px] text-xs inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <UserPlus className="w-3.5 h-3.5" />
                                      <span>Asignar inquilino</span>
                                    </button>
                                  )}

                                  {activeTenant &&
                                    currentPayment &&
                                    currentPayment.saldoPendiente > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => onCollectPayment(currentPayment)}
                                        className="organic-btn-primary px-3 min-h-[38px] text-xs inline-flex items-center gap-1.5 cursor-pointer"
                                      >
                                        <CreditCard className="w-3.5 h-3.5" />
                                        <span>Cobrar</span>
                                      </button>
                                    )}

                                  {activeTenant && (
                                    <button
                                      type="button"
                                      onClick={() => onRequestEndLease(activeTenant)}
                                      className="organic-btn-secondary px-3 min-h-[38px] text-xs inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <LogOut className="w-3.5 h-3.5" />
                                      <span>Finalizar</span>
                                    </button>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onEditUnit(unit)}
                                    title="Editar unidad"
                                    aria-label={`Editar unidad ${unit.codigo}`}
                                    className="w-9 h-9 rounded-[8px] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)] inline-flex items-center justify-center cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteUnit(unit)}
                                    title="Eliminar unidad"
                                    aria-label={`Eliminar unidad ${unit.codigo}`}
                                    className="w-9 h-9 rounded-[8px] bg-[var(--danger-bg)] text-[var(--danger-strong)] hover:opacity-90 border border-[var(--border)] inline-flex items-center justify-center cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
