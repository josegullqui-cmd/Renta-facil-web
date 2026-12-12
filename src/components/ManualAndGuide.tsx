import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Building2,
  Users,
  Receipt,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { ScreenId } from './RetractableGlassSidebar';

interface SystemManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateScreen: (screen: ScreenId) => void;
}

const TUTORIAL_STEPS: {
  step: number;
  title: string;
  subtitle: string;
  description: string;
  tips: string[];
  targetScreen: ScreenId;
  actionLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    step: 1,
    title: 'Inicio y Ganancia Neta',
    subtitle: 'Tu tablero financiero en un vistazo',
    description:
      'En Inicio verás tu ganancia neta real del mes en la tarjeta Espresso, tus 4 indicadores clave y las alertas automáticas ordenadas por urgencia.',
    tips: [
      'Cambia de mes en cualquier momento con las flechas del selector en la cabecera.',
      'El botón Cobrar te permite elegir al instante a qué inquilino registrarle un pago.',
    ],
    targetScreen: 'dashboard',
    actionLabel: 'Ir a Inicio',
    icon: LayoutDashboard,
  },
  {
    step: 2,
    title: 'Propiedades y Unidades',
    subtitle: 'Organiza casas, edificios y pisos',
    description:
      'Registra tus propiedades con su tipo y meta de margen neto. Dentro de cada tarjeta desplegable podrás agregar, editar o eliminar unidades con su estado.',
    tips: [
      'Estados claros: Ocupado (verde), Disponible (oliva) y Mantenimiento (ámbar).',
      'Desde una unidad disponible puedes asignar un nuevo inquilino en un clic.',
    ],
    targetScreen: 'properties',
    actionLabel: 'Ver Propiedades',
    icon: Building2,
  },
  {
    step: 3,
    title: 'Inquilinos y Fórmula Clara',
    subtitle: 'Sin campos innecesarios ni enredos',
    description:
      'Solo guardamos lo esencial: nombre, teléfono (+593), contacto de referencia opcional, fechas de contrato, frecuencia de cobro, garantía y la fórmula Base + Extras − Descuento.',
    tips: [
      'Llama, escribe por WhatsApp o agenda recordatorios directo desde cada tarjeta.',
      'Al finalizar un arriendo, la unidad pasa automáticamente a Disponible.',
    ],
    targetScreen: 'tenants',
    actionLabel: 'Ir a Inquilinos',
    icon: Users,
  },
  {
    step: 4,
    title: 'Cobros, Mora Automática y Recibos',
    subtitle: 'Cero cálculos manuales de atraso',
    description:
      'La app calcula automáticamente si un cobro está Pagado, Parcial, Vence hoy, Vence en X días o Venció hace X días, separado de tus notas personales.',
    tips: [
      'En Transferencia, Depósito o Billetera Digital puedes guardar el número de referencia.',
      'En montos $ USD solo escribe dígitos (ej. 45000 se formatea solo a $450.00).',
    ],
    targetScreen: 'payments',
    actionLabel: 'Ir a Cobros',
    icon: Receipt,
  },
  {
    step: 5,
    title: 'Gastos de Servicios y Resumen PDF',
    subtitle: 'Control exacto de tu rentabilidad',
    description:
      'Registra planillas de Luz, Agua, Internet, Teléfono, Gas y Áreas Comunes. Los gastos pagados por el propietario se descuentan automáticamente de la ganancia neta.',
    tips: [
      'Usa la tarjeta Espresso en Gastos para generar e imprimir tu Resumen Mensual PDF.',
      'Activa el Modo Orgánico Oscuro o configura recordatorios en Mi cuenta.',
    ],
    targetScreen: 'expenses',
    actionLabel: 'Ir a Gastos',
    icon: FileText,
  },
];

export const SystemManualModal: React.FC<SystemManualModalProps> = ({
  isOpen,
  onClose,
  onNavigateScreen,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (isOpen) setCurrentIndex(0);
  }, [isOpen]);

  if (!isOpen) return null;

  const step = TUTORIAL_STEPS[currentIndex];
  const Icon = step.icon;
  const isLast = currentIndex === TUTORIAL_STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="organic-modal max-w-lg w-full p-6 sm:p-7 space-y-6 animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--secondary-bg)] text-[var(--secondary-text)]">
            <span>Tutorial</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tech">
              {step.step} / {TUTORIAL_STEPS.length}
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar tutorial"
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--primary-bg)] text-[var(--primary)] flex items-center justify-center">
            <Icon className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {step.title}
            </h2>
            <p className="text-xs font-semibold text-[var(--secondary-text)]">
              {step.subtitle}
            </p>
          </div>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {step.description}
          </p>

          <div className="organic-formula p-4 space-y-2">
            {step.tips.map((tip, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 text-xs text-[var(--text-primary)] leading-relaxed"
              >
                <span className="font-mono-tech font-semibold text-[var(--primary)] mt-0.5">
                  0{idx + 1}.
                </span>
                <span>{tip}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Indicadores de paso */}
        <div className="flex items-center justify-center gap-2">
          {TUTORIAL_STEPS.map((item, idx) => (
            <button
              key={item.step}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Ir al paso ${item.step}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === currentIndex
                  ? 'w-7 bg-[var(--primary)]'
                  : 'w-2 bg-[var(--border)] hover:bg-[var(--text-muted)]'
              }`}
            />
          ))}
        </div>

        {/* Navegación del carrusel */}
        <div className="flex items-center justify-between gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="organic-btn-secondary px-3.5 text-xs inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Anterior</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigateScreen(step.targetScreen);
              onClose();
            }}
            className="px-3 py-2 text-xs font-semibold text-[var(--secondary-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{step.actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          {isLast ? (
            <button
              type="button"
              onClick={onClose}
              className="organic-btn-primary px-5 text-xs cursor-pointer"
            >
              Comenzar
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))
              }
              className="organic-btn-primary px-4 text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
