import React from 'react';
import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  UtilityExpense,
} from '../types';
import { evaluatePaymentTiming } from '../services/paymentStatusEngine';
import { formatPeriodMonthYear, formatUSD } from '../utils/formatters';
import { X, Printer } from 'lucide-react';
import { RentaFacilLogo } from './RentaFacilLogo';

interface MonthlySummaryReportModalProps {
  isOpen: boolean;
  properties: Property[];
  units: Unit[];
  tenants: Tenant[];
  payments: RentPayment[];
  expenses: UtilityExpense[];
  selectedPropertyId: string;
  selectedPeriod: string;
  onClose: () => void;
}

export const MonthlySummaryReportModal: React.FC<MonthlySummaryReportModalProps> = ({
  isOpen,
  properties,
  units,
  tenants,
  payments,
  expenses,
  selectedPropertyId,
  selectedPeriod,
  onClose,
}) => {
  if (!isOpen) return null;

  const periodLabel = formatPeriodMonthYear(selectedPeriod);

  const scopedProperties =
    selectedPropertyId === 'all'
      ? properties
      : properties.filter((p) => p.id === selectedPropertyId);

  const scopedPayments = payments.filter(
    (p) =>
      p.periodo === selectedPeriod &&
      (selectedPropertyId === 'all' || p.propertyId === selectedPropertyId)
  );
  const scopedExpenses = expenses.filter(
    (e) =>
      e.periodo === selectedPeriod &&
      (selectedPropertyId === 'all' || e.propertyId === selectedPropertyId)
  );

  const totalFacturado = scopedPayments.reduce((acc, p) => acc + p.totalACobrar, 0);
  const totalCobrado = scopedPayments.reduce((acc, p) => acc + p.montoPagado, 0);
  const totalPendiente = scopedPayments.reduce((acc, p) => acc + p.saldoPendiente, 0);
  const totalGastosDueno = scopedExpenses
    .filter((e) => e.pagadoPor === 'Propietario')
    .reduce((acc, e) => acc + e.monto, 0);
  const gananciaLibre = totalCobrado - totalGastosDueno;
  const margen =
    totalCobrado > 0 ? Math.round((gananciaLibre / totalCobrado) * 1000) / 10 : 0;

  const pendingList = scopedPayments.filter((p) => p.saldoPendiente > 0);
  const todayFormatted = new Date().toLocaleDateString('es-EC', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-4xl w-full p-5 sm:p-6 space-y-5 my-8 max-h-[92vh] overflow-y-auto print-sheet animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra superior (oculta al imprimir) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)] no-print">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Resumen Mensual PDF — {periodLabel}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Usa "Guardar como PDF" en la ventana de impresión de tu navegador o celular.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="organic-btn-primary px-4 min-h-[42px] text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Guardar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar reporte"
              className="w-10 h-10 rounded-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hoja editorial marfil/blanca limpia para impresión */}
        <div className="bg-[#FFFDF9] text-[#231F1A] rounded-[16px] p-6 sm:p-8 border border-[#D9CEBC] space-y-6">
          {/* Encabezado */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E8DFD1]">
            <div>
              <RentaFacilLogo size="sm" showWordmark />
              <h1 className="font-display text-2xl font-bold text-[#231F1A] mt-2.5">
                Balance Mensual — {periodLabel}
              </h1>
              <p className="text-xs text-[#5E564B] mt-1">
                Alcance:{' '}
                {selectedPropertyId === 'all'
                  ? `Todas las propiedades (${properties.length} inmuebles)`
                  : scopedProperties[0]?.nombre}
              </p>
            </div>
            <div className="sm:text-right text-xs text-[#5E564B] font-mono-tech space-y-0.5">
              <div>Periodo: {selectedPeriod}</div>
              <div>Emitido: {todayFormatted}</div>
              <div>Moneda: Dólares ($ USD)</div>
            </div>
          </div>

          {/* 4 Cifras Resumen */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-[12px] bg-[#F2EBE0] border border-[#D9CEBC]">
              <div className="text-[11px] font-medium text-[#5E564B]">Facturado del mes</div>
              <div className="font-display text-lg font-bold text-[#231F1A] mt-1">
                {formatUSD(totalFacturado)}
              </div>
            </div>
            <div className="p-4 rounded-[12px] bg-[#DCFCE7] border border-[#BBF7D0]">
              <div className="text-[11px] font-medium text-[#245933]">Total cobrado</div>
              <div className="font-display text-lg font-bold text-[#245933] mt-1">
                {formatUSD(totalCobrado)}
              </div>
            </div>
            <div className="p-4 rounded-[12px] bg-[#FEE2E2] border border-[#FECACA]">
              <div className="text-[11px] font-medium text-[#991B1B]">Gastos servicios</div>
              <div className="font-display text-lg font-bold text-[#991B1B] mt-1">
                -{formatUSD(totalGastosDueno)}
              </div>
            </div>
            <div className="p-4 rounded-[12px] bg-[#E9F0DC] border border-[#C7D8A8]">
              <div className="text-[11px] font-semibold text-[#475B25]">
                Ganancia neta ({margen}%)
              </div>
              <div className="font-display text-lg font-bold text-[#475B25] mt-1">
                {formatUSD(gananciaLibre)}
              </div>
            </div>
          </div>

          {/* 1. Rendimiento por Propiedad */}
          <div className="space-y-3">
            <h2 className="font-display text-sm font-bold text-[#231F1A] pb-2 border-b border-[#E8DFD1]">
              1. Rendimiento por Propiedad
            </h2>
            <div className="divide-y divide-[#E8DFD1] text-xs">
              {scopedProperties.map((prop) => {
                const pUnits = units.filter((u) => u.propertyId === prop.id);
                const pOcc = pUnits.filter((u) => u.estado === 'Ocupado').length;
                const pPays = payments.filter(
                  (p) => p.propertyId === prop.id && p.periodo === selectedPeriod
                );
                const pExps = expenses.filter(
                  (e) =>
                    e.propertyId === prop.id &&
                    e.periodo === selectedPeriod &&
                    e.pagadoPor === 'Propietario'
                );
                const pCobrado = pPays.reduce((a, p) => a + p.montoPagado, 0);
                const pPendiente = pPays.reduce((a, p) => a + p.saldoPendiente, 0);
                const pServicios = pExps.reduce((a, e) => a + e.monto, 0);
                const pNeto = pCobrado - pServicios;

                return (
                  <div
                    key={prop.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-[#231F1A]">{prop.nombre}</div>
                      <div className="text-[#5E564B]">
                        {prop.tipo} · Ocupación: {pOcc}/{pUnits.length} unidades
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 font-mono-tech">
                      <span>
                        <span className="text-[#877D6F] mr-1">Cobrado:</span>
                        <strong className="text-[#245933]">{formatUSD(pCobrado, false)}</strong>
                      </span>
                      <span>
                        <span className="text-[#877D6F] mr-1">Servicios:</span>
                        <strong className="text-[#991B1B]">-{formatUSD(pServicios, false)}</strong>
                      </span>
                      {pPendiente > 0 && (
                        <span>
                          <span className="text-[#877D6F] mr-1">Pendiente:</span>
                          <strong className="text-[#9A4407]">{formatUSD(pPendiente, false)}</strong>
                        </span>
                      )}
                      <span>
                        <span className="text-[#877D6F] mr-1">Neto:</span>
                        <strong className="text-[#231F1A]">{formatUSD(pNeto)}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Cobros Pendientes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E8DFD1]">
              <h2 className="font-display text-sm font-bold text-[#231F1A]">
                2. Cobros Pendientes ({pendingList.length})
              </h2>
              <span className="text-xs font-mono-tech font-semibold text-[#9A4407]">
                Por cobrar: {formatUSD(totalPendiente)}
              </span>
            </div>

            {pendingList.length === 0 ? (
              <p className="text-xs text-[#245933] py-1">
                Todos los cobros de este periodo se encuentran cancelados al 100%.
              </p>
            ) : (
              <div className="divide-y divide-[#E8DFD1] text-xs">
                {pendingList.map((pay) => {
                  const tenant = tenants.find((t) => t.id === pay.tenantId);
                  const prop = properties.find((p) => p.id === pay.propertyId);
                  const unit = units.find((u) => u.id === pay.unitId);
                  const timing = evaluatePaymentTiming(pay);
                  return (
                    <div
                      key={pay.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-semibold text-[#231F1A]">{tenant?.nombre}</span>
                        <span className="text-[#5E564B]">
                          {' '}
                          · {unit?.codigo} ({prop?.nombre}) · Corte {pay.fechaVencimiento}
                        </span>
                      </div>
                      <div className="font-mono-tech flex items-center gap-3">
                        <span className={timing.isOverdue ? 'text-[#991B1B] font-semibold' : 'text-[#5E564B]'}>
                          {timing.autoNotice}
                        </span>
                        <strong className="text-[#991B1B]">
                          {formatUSD(pay.saldoPendiente)}
                        </strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. Planillas de Servicios */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E8DFD1]">
              <h2 className="font-display text-sm font-bold text-[#231F1A]">
                3. Planillas de Servicios ({scopedExpenses.length})
              </h2>
              <span className="text-xs font-mono-tech font-semibold text-[#991B1B]">
                Pagado por propietario: {formatUSD(totalGastosDueno)}
              </span>
            </div>
            {scopedExpenses.length === 0 ? (
              <p className="text-xs text-[#5E564B] py-1">
                No se registraron gastos de servicios en este periodo.
              </p>
            ) : (
              <div className="divide-y divide-[#E8DFD1] text-xs">
                {scopedExpenses.map((exp) => {
                  const prop = properties.find((p) => p.id === exp.propertyId);
                  return (
                    <div
                      key={exp.id}
                      className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <div>
                        <span className="font-semibold text-[#231F1A]">{exp.categoria}</span>
                        <span className="text-[#5E564B]">
                          {' '}
                          · {prop?.nombre} · {exp.fechaPago} ({exp.pagadoPor})
                        </span>
                        {exp.referenciaMedidor && (
                          <span className="font-mono-tech text-[#877D6F]">
                            {' '}
                            · {exp.referenciaMedidor}
                          </span>
                        )}
                      </div>
                      <span className="font-mono-tech font-semibold text-[#231F1A]">
                        {formatUSD(exp.monto)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#E8DFD1] flex items-center justify-between text-[11px] text-[#877D6F]">
            <span>RentaFácil — Sistema Orgánico Moderno</span>
            <span>Documento generado para cierre y respaldo mensual</span>
          </div>
        </div>
      </div>
    </div>
  );
};
