import React from 'react';
import {
  LayoutDashboard,
  Building2,
  Users,
  Receipt,
  Zap,
} from 'lucide-react';
import { ScreenId } from './RetractableGlassSidebar';

interface MobileBottomNavProps {
  activeScreen: ScreenId;
  urgentPaymentsCount: number;
  onSelectScreen: (screen: ScreenId) => void;
}

const MOBILE_TABS: {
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

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeScreen,
  urgentPaymentsCount,
  onSelectScreen,
}) => {
  return (
    <nav
      aria-label="Navegación móvil"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 organic-bottom-nav px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] no-print"
    >
      <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeScreen === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectScreen(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-1 py-1 min-h-[48px] cursor-pointer"
            >
              <span
                className={`relative flex items-center justify-center w-12 h-7 rounded-full transition-colors ${
                  isActive
                    ? 'bg-[var(--nav-pill)] text-[var(--primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" />
                {tab.id === 'payments' && urgentPaymentsCount > 0 && (
                  <span className="absolute -top-1 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--danger-text)] text-white text-[9px] font-mono-tech font-bold flex items-center justify-center">
                    {urgentPaymentsCount}
                  </span>
                )}
              </span>
              <span
                className={`text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                  isActive
                    ? 'font-semibold text-[var(--primary)]'
                    : 'font-medium text-[var(--text-secondary)]'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
