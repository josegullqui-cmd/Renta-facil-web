import React from 'react';
import { Property } from '../types';
import {
  LayoutDashboard,
  Building2,
  Users,
  Receipt,
  Zap,
  Filter,
} from 'lucide-react';
import { RentaFacilLogo } from './RentaFacilLogo';

export type ScreenId = 'dashboard' | 'properties' | 'tenants' | 'payments' | 'expenses';

interface RetractableGlassSidebarProps {
  activeScreen: ScreenId;
  properties: Property[];
  selectedPropertyId: string;
  urgentPaymentsCount: number;
  onSelectScreen: (screen: ScreenId) => void;
  onSelectPropertyFilter: (propertyId: string) => void;
}

const NAV_ITEMS: {
  id: ScreenId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard },
  { id: 'properties', label: 'Propiedades', icon: Building2 },
  { id: 'tenants', label: 'Inquilinos', icon: Users },
  { id: 'payments', label: 'Cobros', icon: Receipt },
  { id: 'expenses', label: 'Gastos', icon: Zap },
];

/**
 * Sidebar editorial limpia en escritorio (lg+), con pill activo #EFE7DA (#3A332A en oscuro)
 * e ícono/texto Terracota #8C422B (#E08E73 en oscuro).
 */
export const RetractableGlassSidebar: React.FC<RetractableGlassSidebarProps> = ({
  activeScreen,
  properties,
  selectedPropertyId,
  urgentPaymentsCount,
  onSelectScreen,
  onSelectPropertyFilter,
}) => {
  return (
    <aside
      aria-label="Navegación principal"
      className="hidden lg:flex fixed left-0 top-0 bottom-0 w-[236px] z-40 organic-sidebar flex-col justify-between p-5 no-print"
    >
      <div className="space-y-8">
        <button
          type="button"
          onClick={() => onSelectScreen('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer px-2"
        >
          <RentaFacilLogo size="md" showWordmark />
        </button>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectScreen(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-3 px-4 h-11 rounded-full text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--nav-pill)] text-[var(--primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text-primary)] font-medium'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>

                {item.id === 'payments' && urgentPaymentsCount > 0 && (
                  <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[var(--danger-bg)] text-[var(--danger-strong)] text-[11px] font-mono-tech font-semibold flex items-center justify-center shrink-0">
                    {urgentPaymentsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Filtro rápido de propiedad al pie del sidebar */}
      <div className="pt-4 border-t border-[var(--border-subtle)] space-y-2">
        <label
          htmlFor="sidebar-property-filter"
          className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)] px-1"
        >
          <Filter className="w-3.5 h-3.5 text-[var(--secondary)]" />
          <span>Filtrar cartera</span>
        </label>
        <select
          id="sidebar-property-filter"
          value={selectedPropertyId}
          onChange={(e) => onSelectPropertyFilter(e.target.value)}
          className="organic-input w-full px-3 py-2 text-xs font-medium cursor-pointer"
        >
          <option value="all">Todas las casas ({properties.length})</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>
    </aside>
  );
};
