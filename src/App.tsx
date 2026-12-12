import React, { useState, useEffect } from 'react';
import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  UtilityExpense,
  PaymentMethod,
  UnitStatus,
  DepositStatus,
  CalendarReminderPayload,
  ThemeMode,
  ReminderSettings,
  DEFAULT_REMINDER_SETTINGS,
} from './types';
import {
  getDefaultCurrentPeriod,
  buildCompactStarterPortfolio,
  computeTenantRentBreakdown,
} from './data/seedData';
import { formatPeriodMonthYear, formatUSD } from './utils/formatters';
import {
  subscribeAuthState,
  signInAppWithGoogle,
  googleSignIn,
  logoutGoogle,
  createGoogleCalendarReminder,
} from './services/googleCalendar';
import { isAuthorizedOwner } from './services/firebase';
import {
  ensureOwnerWorkspace,
  markWorkspaceInitialized,
  saveWorkspacePreferences,
  subscribeOwnerPortfolio,
  savePropertyToCloud,
  deletePropertyCascadeInCloud,
  saveUnitToCloud,
  deleteUnitFromCloud,
  saveTenantToCloud,
  deleteTenantFromCloud,
  savePaymentToCloud,
  saveExpenseToCloud,
  deleteExpenseFromCloud,
  seedCompactStarterInCloud,
  clearAllCloudPortfolioData,
} from './services/firestoreSync';
import {
  evaluatePaymentTiming,
  reconcilePaymentsAutomatically,
} from './services/paymentStatusEngine';
import {
  RetractableGlassSidebar,
  ScreenId,
} from './components/RetractableGlassSidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { TopGlassHeader } from './components/TopGlassHeader';
import { OfflineIndicator } from './components/PWAInstallBanner';
import {
  CloudAuthGate,
  FirstRunOnboardingCard,
} from './components/CloudAuthGate';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { PropertiesModule } from './components/PropertiesModule';
import { TenantsModule } from './components/TenantsModule';
import { PaymentsAndExpensesModule } from './components/PaymentsAndExpensesModule';
import { SystemManualModal } from './components/ManualAndGuide';
import { AccountAndSettingsModal } from './components/AccountAndSettingsModal';
import { MonthlySummaryReportModal } from './components/MonthlySummaryReportModal';
import {
  QuickCollectPickerModal,
  PaymentCollectionModal,
  PaymentCelebrationModal,
  DigitalReceiptModal,
  CalendarConfirmationModal,
  TenantFormModal,
  EndLeaseModal,
  PropertyFormModal,
  UnitFormModal,
  ExpenseFormModal,
  ConfirmActionModal,
} from './components/Modals';
import { CheckCircle2, Filter } from 'lucide-react';
import { User } from 'firebase/auth';

const THEME_STORAGE_KEY = 'rentafacil_theme_v1';

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  tone?: 'danger' | 'warning';
  onConfirm: () => void;
}

export default function App() {
  // Tema Orgánico Claro (defecto) / Orgánico Oscuro
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>(
    DEFAULT_REMINDER_SETTINGS
  );

  // Estado de autenticación y nube privada
  const [authReady, setAuthReady] = useState(false);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [workspaceInitialized, setWorkspaceInitialized] = useState(true);
  const [isWorkspaceBusy, setIsWorkspaceBusy] = useState(false);
  const [cloudFatalError, setCloudFatalError] = useState<Error | null>(null);

  // Datos sincronizados con Firestore
  const [properties, setProperties] = useState<Property[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [payments, setPayments] = useState<RentPayment[]>([]);
  const [expenses, setExpenses] = useState<UtilityExpense[]>([]);

  // Navegación de 5 pantallas y filtros globales
  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() =>
    getDefaultCurrentPeriod()
  );

  // Modales interactivos
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [isQuickCollectOpen, setIsQuickCollectOpen] = useState(false);
  const [isMonthlyReportOpen, setIsMonthlyReportOpen] = useState(false);
  const [activePaymentForCollection, setActivePaymentForCollection] =
    useState<RentPayment | null>(null);
  const [celebrationState, setCelebrationState] = useState<{
    payment: RentPayment;
    amountPaidNow: number;
  } | null>(null);
  const [activePaymentForReceipt, setActivePaymentForReceipt] =
    useState<RentPayment | null>(null);

  const [calendarPayload, setCalendarPayload] =
    useState<CalendarReminderPayload | null>(null);
  const [isCreatingCalendarEvent, setIsCreatingCalendarEvent] = useState(false);
  const [createdEventLink, setCreatedEventLink] = useState<string | null>(null);
  const [calendarErrorMsg, setCalendarErrorMsg] = useState<string | null>(null);

  const [tenantModalState, setTenantModalState] = useState<{
    open: boolean;
    editingTenant?: Tenant | null;
    preselectedPropertyId?: string;
    preselectedUnitId?: string;
  }>({ open: false });

  const [tenantForEndLease, setTenantForEndLease] = useState<Tenant | null>(null);

  const [propertyModalState, setPropertyModalState] = useState<{
    open: boolean;
    editingProperty?: Property | null;
  }>({ open: false });

  const [unitModalState, setUnitModalState] = useState<{
    open: boolean;
    propertyId?: string;
    editingUnit?: Unit | null;
  }>({ open: false });

  const [expenseModalState, setExpenseModalState] = useState<{
    open: boolean;
    editingExpense?: UtilityExpense | null;
  }>({ open: false });

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const authorized = isAuthorizedOwner(googleUser);
  const activeUid = authorized && googleUser ? googleUser.uid : null;

  if (cloudFatalError) {
    throw cloudFatalError;
  }

  // Sincronizar tema con <html>, localStorage y meta theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // ignore
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeMode === 'dark' ? '#1A1713' : '#F7F2EA');
    }
  }, [themeMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsTutorialOpen(false);
        setIsAccountModalOpen(false);
        setIsQuickCollectOpen(false);
        setIsMonthlyReportOpen(false);
        setCelebrationState(null);
        setConfirmDialog(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Suscripción a Firebase Auth
  useEffect(() => {
    const unsubscribe = subscribeAuthState((user) => {
      setGoogleUser(user);
      setAuthReady(true);
      if (!user) {
        setProperties([]);
        setUnits([]);
        setTenants([]);
        setPayments([]);
        setExpenses([]);
        setWorkspaceReady(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Inicializar espacio privado y suscripción en tiempo real a Firestore
  useEffect(() => {
    if (!authReady || !activeUid || !googleUser) return;

    let cancelled = false;
    let unsubscribePortfolio: (() => void) | null = null;

    const connectCloud = async () => {
      try {
        const meta = await ensureOwnerWorkspace(googleUser);
        if (cancelled) return;
        setWorkspaceInitialized(meta.initialized);
        if (meta.themeMode) {
          setThemeMode(meta.themeMode);
        }
        if (meta.reminderSettings) {
          setReminderSettings(meta.reminderSettings);
        }
        setWorkspaceReady(true);

        unsubscribePortfolio = subscribeOwnerPortfolio(activeUid, {
          onProperties: (items) => setProperties(items),
          onUnits: (items) => setUnits(items),
          onTenants: (items) => setTenants(items),
          onPayments: (items) => setPayments(reconcilePaymentsAutomatically(items)),
          onExpenses: (items) => setExpenses(items),
          onError: (err) => setCloudFatalError(err),
        });
      } catch (err) {
        if (!cancelled) {
          setCloudFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    };

    void connectCloud();

    return () => {
      cancelled = true;
      if (unsubscribePortfolio) unsubscribePortfolio();
    };
  }, [authReady, activeUid, googleUser]);

  // Recalcular estados de vencimiento automáticamente
  useEffect(() => {
    const syncStatuses = () => {
      setPayments((prev) => {
        const reconciled = reconcilePaymentsAutomatically(prev);
        const changed = reconciled.some((item, idx) => item !== prev[idx]);
        return changed ? reconciled : prev;
      });
    };
    window.addEventListener('focus', syncStatuses);
    const intervalId = window.setInterval(syncStatuses, 60_000 * 15);
    return () => {
      window.removeEventListener('focus', syncStatuses);
      window.clearInterval(intervalId);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const runCloudTask = (task: Promise<void>) => {
    task.catch((err) => {
      setCloudFatalError(err instanceof Error ? err : new Error(String(err)));
    });
  };

  const handleSetThemeMode = (nextMode: ThemeMode) => {
    setThemeMode(nextMode);
    if (activeUid) {
      runCloudTask(saveWorkspacePreferences(activeUid, { themeMode: nextMode }));
    }
  };

  const handleToggleTheme = () => {
    handleSetThemeMode(themeMode === 'dark' ? 'light' : 'dark');
  };

  const handleSaveReminderSettings = (nextSettings: ReminderSettings) => {
    setReminderSettings(nextSettings);
    if (activeUid) {
      runCloudTask(
        saveWorkspacePreferences(activeUid, { reminderSettings: nextSettings })
      );
    }
    showToast('Preferencias de recordatorios guardadas.');
  };

  const handleTestReminder = async (settings: ReminderSettings) => {
    const pendingCount = payments.filter(
      (p) => p.periodo === selectedPeriod && p.saldoPendiente > 0
    ).length;
    const summaryText =
      pendingCount > 0
        ? `Tienes ${pendingCount} ${pendingCount === 1 ? 'cobro pendiente' : 'cobros pendientes'} en ${formatPeriodMonthYear(selectedPeriod)} (${settings.reminderTime}).`
        : `Todos tus cobros de ${formatPeriodMonthYear(selectedPeriod)} están al día (${settings.reminderTime}).`;

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        let perm = Notification.permission;
        if (perm === 'default') {
          perm = await Notification.requestPermission();
        }
        if (perm === 'granted') {
          new Notification('RentaFácil — Aviso de prueba', { body: summaryText });
          showToast('Notificación de prueba enviada.');
          return;
        }
      } catch {
        // Fallback a toast visual
      }
    }
    showToast(`Aviso de prueba: ${summaryText}`);
  };

  const handleSelectScreen = (screen: ScreenId) => {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAppGoogleLogin = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const user = await signInAppWithGoogle();
      setGoogleUser(user);
      if (isAuthorizedOwner(user)) {
        showToast(`Sesión iniciada como ${user.email}`);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo completar el inicio de sesión con Google.';
      setAuthError(message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleCalendarAuth = async () => {
    setIsSigningIn(true);
    setCalendarErrorMsg(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        showToast(`Google Calendar autorizado (${res.user.email})`);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'No se pudo autorizar Google Calendar.';
      setCalendarErrorMsg(message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logoutGoogle();
    setGoogleUser(null);
    showToast('Sesión cerrada.');
  };

  // --- ONBOARDING INICIAL / EJEMPLO / VACIAR ---
  const handleStartEmptyWorkspace = async () => {
    if (!activeUid) return;
    setIsWorkspaceBusy(true);
    try {
      await markWorkspaceInitialized(activeUid);
      setWorkspaceInitialized(true);
      handleSelectScreen('properties');
      showToast('Espacio privado listo. Agrega tu primera casa o edificio.');
    } catch (err) {
      setCloudFatalError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsWorkspaceBusy(false);
    }
  };

  const handleLoadCompactStarter = async () => {
    if (!activeUid) return;
    setIsWorkspaceBusy(true);
    try {
      const starter = buildCompactStarterPortfolio(selectedPeriod);
      await seedCompactStarterInCloud(activeUid, starter);
      setWorkspaceInitialized(true);
      showToast('Casa de ejemplo cargada en tu nube privada.');
    } catch (err) {
      setCloudFatalError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsWorkspaceBusy(false);
    }
  };

  const handleRequestClearPortfolio = () => {
    if (!activeUid) return;
    setConfirmDialog({
      title: '¿Vaciar toda tu cartera?',
      message:
        'Se eliminarán todas las propiedades, unidades, inquilinos, cobros y planillas de tu nube para comenzar desde cero con tus datos reales.',
      confirmLabel: 'Sí, vaciar todo',
      tone: 'danger',
      onConfirm: () => {
        setConfirmDialog(null);
        setSelectedPropertyId('all');
        runCloudTask(
          clearAllCloudPortfolioData(activeUid).then(() => {
            setWorkspaceInitialized(true);
            showToast('Cartera vaciada. Ya puedes registrar tus propiedades reales.');
          })
        );
      },
    });
  };

  // --- COBROS Y CELEBRACIÓN ---
  const handleConfirmPayment = (
    paymentId: string,
    amountPaidNow: number,
    method: PaymentMethod,
    notes: string,
    paymentDate: string,
    referenceNumber?: string
  ) => {
    if (!activeUid) return;
    const existing = payments.find((p) => p.id === paymentId);
    if (!existing) return;

    const nuevoPagado = Math.min(
      existing.totalACobrar,
      Math.round((existing.montoPagado + amountPaidNow) * 100) / 100
    );
    const nuevoSaldo = Math.max(
      0,
      Math.round((existing.totalACobrar - nuevoPagado) * 100) / 100
    );
    const cleanedNotes = notes.trim();
    const cleanedRef =
      method === 'Efectivo' ? undefined : referenceNumber?.trim() || undefined;
    const nextDraft: RentPayment = {
      ...existing,
      montoPagado: nuevoPagado,
      saldoPendiente: nuevoSaldo,
      metodoPago: method,
      numeroReferencia: cleanedRef,
      fechaPago: paymentDate,
      notas: cleanedNotes || undefined,
      estado: nuevoSaldo === 0 ? 'Pagado' : 'Parcial',
    };
    const timing = evaluatePaymentTiming(nextDraft);
    const updatedRecord: RentPayment = {
      ...nextDraft,
      estado: timing.computedStatus,
    };

    setPayments((prev) => prev.map((p) => (p.id === paymentId ? updatedRecord : p)));
    runCloudTask(savePaymentToCloud(activeUid, updatedRecord, false));
    setActivePaymentForCollection(null);
    setCelebrationState({ payment: updatedRecord, amountPaidNow });
  };

  const handleRequestRevertPayment = (payment: RentPayment) => {
    if (!activeUid) return;
    const tenant = tenants.find((t) => t.id === payment.tenantId);
    setConfirmDialog({
      title: '¿Reabrir y corregir este cobro?',
      message: `El recibo ${payment.folioRecibo} de ${tenant?.nombre || 'este inquilino'} volverá a estar pendiente por ${formatUSD(payment.totalACobrar)} para registrar el monto o método correcto.`,
      confirmLabel: 'Sí, reabrir cobro',
      tone: 'warning',
      onConfirm: () => {
        const reopened: RentPayment = {
          ...payment,
          montoPagado: 0,
          saldoPendiente: payment.totalACobrar,
          fechaPago: undefined,
          metodoPago: undefined,
          numeroReferencia: undefined,
          estado: 'Por vencer',
        };
        const timing = evaluatePaymentTiming(reopened);
        const finalPay: RentPayment = {
          ...reopened,
          estado: timing.computedStatus,
        };
        setPayments((prev) => prev.map((p) => (p.id === payment.id ? finalPay : p)));
        runCloudTask(savePaymentToCloud(activeUid, finalPay, false));
        setConfirmDialog(null);
        showToast(`Cobro ${payment.folioRecibo} reabierto para corrección.`);
      },
    });
  };

  // --- GOOGLE CALENDAR ---
  const handleOpenCalendarModal = (payload: CalendarReminderPayload) => {
    setCreatedEventLink(null);
    setCalendarErrorMsg(null);
    setCalendarPayload(payload);
  };

  const handleConfirmCreateCalendarEvent = async (
    updatedPayload: CalendarReminderPayload
  ) => {
    setIsCreatingCalendarEvent(true);
    setCalendarErrorMsg(null);
    try {
      const event = await createGoogleCalendarReminder(updatedPayload);
      setCreatedEventLink(event.htmlLink || 'https://calendar.google.com');
      showToast('Recordatorio agendado en tu Google Calendar.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'AUTH_REQUIRED') {
        setCalendarErrorMsg(
          'Pulsa "Autorizar Google Calendar" arriba para conceder permiso de agenda.'
        );
      } else {
        setCalendarErrorMsg(msg || 'Error al crear el recordatorio en Google Calendar.');
      }
    } finally {
      setIsCreatingCalendarEvent(false);
    }
  };

  // --- INQUILINOS Y CONTRATOS ---
  const handleSaveTenant = (tenantData: Omit<Tenant, 'id'>, existingId?: string) => {
    if (!activeUid) return;
    if (existingId) {
      const prevTenant = tenants.find((t) => t.id === existingId);
      const updatedTenant: Tenant = { ...tenantData, id: existingId };
      setTenants((prev) => prev.map((t) => (t.id === existingId ? updatedTenant : t)));
      runCloudTask(saveTenantToCloud(activeUid, updatedTenant, false));

      if (prevTenant && prevTenant.unitId !== updatedTenant.unitId) {
        const oldUnitStillOccupied = tenants.some(
          (t) => t.id !== existingId && t.activo && t.unitId === prevTenant.unitId
        );
        const oldUnit = units.find((u) => u.id === prevTenant.unitId);
        const newUnit = units.find((u) => u.id === updatedTenant.unitId);

        if (oldUnit && !oldUnitStillOccupied) {
          const updatedOld = { ...oldUnit, estado: 'Disponible' as UnitStatus };
          setUnits((prev) => prev.map((u) => (u.id === oldUnit.id ? updatedOld : u)));
          runCloudTask(saveUnitToCloud(activeUid, updatedOld, false));
        }
        if (newUnit && updatedTenant.activo) {
          const updatedNew = { ...newUnit, estado: 'Ocupado' as UnitStatus };
          setUnits((prev) => prev.map((u) => (u.id === newUnit.id ? updatedNew : u)));
          runCloudTask(saveUnitToCloud(activeUid, updatedNew, false));
        }
      }

      const breakdown = computeTenantRentBreakdown(updatedTenant);
      const dayStr = String(updatedTenant.diaCortePago).padStart(2, '0');
      const fechaVencimiento = `${selectedPeriod}-${dayStr}`;

      const affectedPay = payments.find(
        (p) => p.tenantId === existingId && p.periodo === selectedPeriod
      );
      if (affectedPay) {
        const nuevoSaldo = Math.max(
          0,
          Math.round((breakdown.totalACobrar - affectedPay.montoPagado) * 100) / 100
        );
        const updatedDraft: RentPayment = {
          ...affectedPay,
          propertyId: updatedTenant.propertyId,
          unitId: updatedTenant.unitId,
          canonBase: breakdown.canonBase,
          cargosServiciosInquilino: breakdown.cargosServiciosInquilino,
          descuentoServiciosAsumidos: breakdown.descuentoServiciosAsumidos,
          totalACobrar: breakdown.totalACobrar,
          saldoPendiente: nuevoSaldo,
          fechaVencimiento,
        };
        const timing = evaluatePaymentTiming(updatedDraft);
        const finalPay = { ...updatedDraft, estado: timing.computedStatus };
        setPayments((prev) => prev.map((p) => (p.id === finalPay.id ? finalPay : p)));
        runCloudTask(savePaymentToCloud(activeUid, finalPay, false));
      }

      showToast(`Contrato de ${updatedTenant.nombre} actualizado.`);
    } else {
      const newId = `ten-${Date.now()}`;
      const newTenant: Tenant = { ...tenantData, id: newId };
      setTenants((prev) => [...prev, newTenant]);
      runCloudTask(saveTenantToCloud(activeUid, newTenant, true));

      const targetUnit = units.find((u) => u.id === newTenant.unitId);
      if (targetUnit) {
        const occupiedUnit: Unit = { ...targetUnit, estado: 'Ocupado' };
        setUnits((prev) => prev.map((u) => (u.id === targetUnit.id ? occupiedUnit : u)));
        runCloudTask(saveUnitToCloud(activeUid, occupiedUnit, false));
      }

      const breakdown = computeTenantRentBreakdown(newTenant);
      const dayStr = String(newTenant.diaCortePago).padStart(2, '0');
      const fechaVencimiento = `${selectedPeriod}-${dayStr}`;
      const draftPayment: RentPayment = {
        id: `pay-${selectedPeriod}-${newId}`,
        tenantId: newId,
        propertyId: newTenant.propertyId,
        unitId: newTenant.unitId,
        periodo: selectedPeriod,
        canonBase: breakdown.canonBase,
        cargosServiciosInquilino: breakdown.cargosServiciosInquilino,
        descuentoServiciosAsumidos: breakdown.descuentoServiciosAsumidos,
        totalACobrar: breakdown.totalACobrar,
        montoPagado: 0,
        saldoPendiente: breakdown.totalACobrar,
        fechaVencimiento,
        estado: 'Por vencer',
        folioRecibo: `REC-${selectedPeriod.replace('-', '')}-${Math.floor(
          100 + Math.random() * 899
        )}`,
      };
      const timing = evaluatePaymentTiming(draftPayment);
      const newPayment: RentPayment = {
        ...draftPayment,
        estado: timing.computedStatus,
      };
      setPayments((prev) => [newPayment, ...prev]);
      runCloudTask(savePaymentToCloud(activeUid, newPayment, true));
      showToast(`Inquilino ${newTenant.nombre} guardado en la nube.`);
    }
    setTenantModalState({ open: false });
  };

  const handleConfirmEndLease = (
    tenantId: string,
    finalDepositStatus: DepositStatus,
    finalDepositAmount: number,
    closingNotes: string
  ) => {
    if (!activeUid) return;
    const target = tenants.find((t) => t.id === tenantId);
    if (!target) return;

    const updatedTenant: Tenant = {
      ...target,
      activo: false,
      depositoGarantia: {
        ...target.depositoGarantia,
        estado: finalDepositStatus,
        montoActual: finalDepositAmount,
        observaciones: closingNotes,
      },
    };
    setTenants((prev) => prev.map((t) => (t.id === tenantId ? updatedTenant : t)));
    runCloudTask(saveTenantToCloud(activeUid, updatedTenant, false));

    const otherActiveInUnit = tenants.some(
      (t) => t.id !== tenantId && t.activo && t.unitId === target.unitId
    );
    const targetUnit = units.find((u) => u.id === target.unitId);
    if (!otherActiveInUnit && targetUnit) {
      const freedUnit: Unit = { ...targetUnit, estado: 'Disponible' };
      setUnits((prev) => prev.map((u) => (u.id === targetUnit.id ? freedUnit : u)));
      runCloudTask(saveUnitToCloud(activeUid, freedUnit, false));
    }

    setTenantForEndLease(null);
    showToast(`Arriendo de ${target.nombre} finalizado y unidad liberada.`);
  };

  const handleRequestDeleteTenant = (tenant: Tenant) => {
    if (!activeUid) return;
    setConfirmDialog({
      title: `¿Eliminar registro de ${tenant.nombre}?`,
      message:
        'Se eliminará esta ficha de inquilino. Los recibos históricos ya emitidos se conservarán para no alterar tus balances.',
      confirmLabel: 'Eliminar registro',
      tone: 'danger',
      onConfirm: () => {
        setTenants((prev) => prev.filter((t) => t.id !== tenant.id));
        runCloudTask(deleteTenantFromCloud(activeUid, tenant.id));

        const otherActive = tenants.some(
          (t) => t.id !== tenant.id && t.activo && t.unitId === tenant.unitId
        );
        const targetUnit = units.find((u) => u.id === tenant.unitId);
        if (!otherActive && targetUnit) {
          const freedUnit: Unit = { ...targetUnit, estado: 'Disponible' };
          setUnits((prev) => prev.map((u) => (u.id === targetUnit.id ? freedUnit : u)));
          runCloudTask(saveUnitToCloud(activeUid, freedUnit, false));
        }
        setConfirmDialog(null);
        showToast(`Registro de ${tenant.nombre} eliminado.`);
      },
    });
  };

  const handleQuickUpdateDepositStatus = (
    tenantId: string,
    status: DepositStatus
  ) => {
    if (!activeUid) return;
    const target = tenants.find((t) => t.id === tenantId);
    if (!target) return;
    const updatedTenant: Tenant = {
      ...target,
      depositoGarantia: {
        ...target.depositoGarantia,
        estado: status,
      },
    };
    setTenants((prev) => prev.map((t) => (t.id === tenantId ? updatedTenant : t)));
    runCloudTask(saveTenantToCloud(activeUid, updatedTenant, false));
    showToast(`Garantía actualizada a "${status}".`);
  };

  // --- PROPIEDADES Y UNIDADES ---
  const handleSaveProperty = (propData: Omit<Property, 'id'>, existingId?: string) => {
    if (!activeUid) return;
    if (existingId) {
      const updatedProp: Property = { ...propData, id: existingId };
      setProperties((prev) => prev.map((p) => (p.id === existingId ? updatedProp : p)));
      runCloudTask(savePropertyToCloud(activeUid, updatedProp, false));
      setPropertyModalState({ open: false });
      showToast(`Propiedad "${propData.nombre}" actualizada.`);
      return;
    }

    const baseTs = Date.now();
    const newPropId = `prop-${baseTs}`;
    const unitsCount = Math.max(1, Math.min(16, propData.totalUnidades || 1));
    const newProp: Property = { ...propData, id: newPropId, totalUnidades: unitsCount };
    setProperties((prev) => [...prev, newProp]);
    runCloudTask(savePropertyToCloud(activeUid, newProp, true));
    if (!workspaceInitialized) {
      setWorkspaceInitialized(true);
      runCloudTask(markWorkspaceInitialized(activeUid));
    }

    const generatedUnits: Unit[] = Array.from({ length: unitsCount }, (_, idx) => {
      const floorNum = Math.floor(idx / 2) + 1;
      const unitInFloor = (idx % 2) + 1;
      const codeNumber = floorNum * 100 + unitInFloor;
      return {
        id: `unit-${baseTs}-${idx}`,
        propertyId: newPropId,
        codigo: `Dpto ${codeNumber}`,
        piso: `Piso ${floorNum}`,
        tipo:
          propData.tipo === 'Casa Grande Compartida'
            ? 'Suite Individual'
            : 'Departamento Exclusivo',
        canonSugerido: 320,
        estado: 'Disponible',
        descripcion: `Unidad inicial en Piso ${floorNum}, disponible para arriendo.`,
      };
    });

    setUnits((prev) => [...prev, ...generatedUnits]);
    generatedUnits.forEach((u) => runCloudTask(saveUnitToCloud(activeUid, u, true)));
    setPropertyModalState({ open: false });
    showToast(
      `Propiedad "${newProp.nombre}" creada con ${unitsCount} ${
        unitsCount === 1 ? 'unidad' : 'unidades'
      }.`
    );
  };

  const handleRequestDeleteProperty = (property: Property) => {
    if (!activeUid) return;
    const activeCount = tenants.filter(
      (t) => t.propertyId === property.id && t.activo
    ).length;
    setConfirmDialog({
      title: `¿Eliminar "${property.nombre}"?`,
      message:
        activeCount > 0
          ? `Esta propiedad tiene ${activeCount} ${
              activeCount === 1 ? 'inquilino activo' : 'inquilinos activos'
            }. Al eliminarla se borrarán la propiedad, sus unidades, contratos y planillas.`
          : 'Se eliminarán esta propiedad, todas sus unidades y sus planillas de servicios.',
      confirmLabel: 'Sí, eliminar propiedad',
      tone: 'danger',
      onConfirm: () => {
        const propUnitIds = units
          .filter((u) => u.propertyId === property.id)
          .map((u) => u.id);
        const propTenantIds = tenants
          .filter((t) => t.propertyId === property.id)
          .map((t) => t.id);
        const propPayIds = payments
          .filter((p) => p.propertyId === property.id)
          .map((p) => p.id);
        const propExpIds = expenses
          .filter((e) => e.propertyId === property.id)
          .map((e) => e.id);

        setProperties((prev) => prev.filter((p) => p.id !== property.id));
        setUnits((prev) => prev.filter((u) => u.propertyId !== property.id));
        setTenants((prev) => prev.filter((t) => t.propertyId !== property.id));
        setPayments((prev) => prev.filter((p) => p.propertyId !== property.id));
        setExpenses((prev) => prev.filter((e) => e.propertyId !== property.id));
        if (selectedPropertyId === property.id) {
          setSelectedPropertyId('all');
        }
        runCloudTask(
          deletePropertyCascadeInCloud(
            activeUid,
            property.id,
            propUnitIds,
            propTenantIds,
            propPayIds,
            propExpIds
          )
        );
        setConfirmDialog(null);
        showToast(`Propiedad "${property.nombre}" eliminada.`);
      },
    });
  };

  const handleSaveUnit = (unitData: Omit<Unit, 'id'>, existingId?: string) => {
    if (!activeUid) return;
    if (existingId) {
      const updatedUnit: Unit = { ...unitData, id: existingId };
      setUnits((prev) => prev.map((u) => (u.id === existingId ? updatedUnit : u)));
      runCloudTask(saveUnitToCloud(activeUid, updatedUnit, false));
      setUnitModalState({ open: false });
      showToast(`Unidad ${unitData.codigo} actualizada.`);
      return;
    }

    const newUnit: Unit = { ...unitData, id: `unit-${Date.now()}` };
    const nextUnitsCount =
      units.filter((u) => u.propertyId === unitData.propertyId).length + 1;
    setUnits((prev) => [...prev, newUnit]);
    runCloudTask(saveUnitToCloud(activeUid, newUnit, true));

    const parentProp = properties.find((p) => p.id === unitData.propertyId);
    if (parentProp) {
      const updatedParent = { ...parentProp, totalUnidades: nextUnitsCount };
      setProperties((prev) =>
        prev.map((p) => (p.id === parentProp.id ? updatedParent : p))
      );
      runCloudTask(savePropertyToCloud(activeUid, updatedParent, false));
    }

    setUnitModalState({ open: false });
    showToast(`Unidad ${newUnit.codigo} agregada.`);
  };

  const handleRequestDeleteUnit = (unit: Unit) => {
    if (!activeUid) return;
    setConfirmDialog({
      title: `¿Eliminar ${unit.codigo}?`,
      message: `Se quitará la unidad ${unit.codigo} (${unit.piso}) de esta propiedad.`,
      confirmLabel: 'Eliminar unidad',
      tone: 'danger',
      onConfirm: () => {
        const remainingCount = units.filter(
          (u) => u.propertyId === unit.propertyId && u.id !== unit.id
        ).length;
        setUnits((prev) => prev.filter((u) => u.id !== unit.id));
        runCloudTask(deleteUnitFromCloud(activeUid, unit.id));

        const parentProp = properties.find((p) => p.id === unit.propertyId);
        if (parentProp) {
          const updatedParent = { ...parentProp, totalUnidades: remainingCount };
          setProperties((prev) =>
            prev.map((p) => (p.id === parentProp.id ? updatedParent : p))
          );
          runCloudTask(savePropertyToCloud(activeUid, updatedParent, false));
        }

        setConfirmDialog(null);
        showToast(`Unidad ${unit.codigo} eliminada.`);
      },
    });
  };

  // --- GASTOS DE SERVICIOS ---
  const handleSaveExpense = (
    expData: Omit<UtilityExpense, 'id'>,
    existingId?: string
  ) => {
    if (!activeUid) return;
    if (existingId) {
      const updatedExp: UtilityExpense = { ...expData, id: existingId };
      setExpenses((prev) => prev.map((e) => (e.id === existingId ? updatedExp : e)));
      runCloudTask(saveExpenseToCloud(activeUid, updatedExp, false));
      setExpenseModalState({ open: false });
      showToast(`Gasto de ${expData.categoria} actualizado.`);
      return;
    }

    const newExp: UtilityExpense = { ...expData, id: `exp-${Date.now()}` };
    setExpenses((prev) => [newExp, ...prev]);
    runCloudTask(saveExpenseToCloud(activeUid, newExp, true));
    setExpenseModalState({ open: false });
    showToast(`Gasto de ${newExp.categoria} (${formatUSD(newExp.monto)}) guardado.`);
  };

  const handleRequestDeleteExpense = (expense: UtilityExpense) => {
    if (!activeUid) return;
    setConfirmDialog({
      title: `¿Eliminar gasto de ${expense.categoria}?`,
      message: `Se eliminará la planilla de ${formatUSD(expense.monto)} (${expense.referenciaMedidor}) y se recalculará la ganancia neta del mes.`,
      confirmLabel: 'Eliminar gasto',
      tone: 'danger',
      onConfirm: () => {
        setExpenses((prev) => prev.filter((e) => e.id !== expense.id));
        runCloudTask(deleteExpenseFromCloud(activeUid, expense.id));
        setConfirmDialog(null);
        showToast('Gasto eliminado.');
      },
    });
  };

  // Puerta de acceso privado editorial
  if (!authReady || !googleUser || !authorized) {
    return (
      <>
        <CloudAuthGate
          authReady={authReady}
          user={googleUser}
          isAuthorized={authorized}
          isSigningIn={isSigningIn}
          authError={authError}
          themeMode={themeMode}
          onToggleTheme={handleToggleTheme}
          onSignIn={handleAppGoogleLogin}
          onSignOut={handleGoogleLogout}
        />
        <OfflineIndicator />
      </>
    );
  }

  // Contadores coherentes con periodo y propiedad filtrada
  const pendingPaymentsScoped = payments.filter(
    (p) =>
      p.periodo === selectedPeriod &&
      (selectedPropertyId === 'all' || p.propertyId === selectedPropertyId) &&
      p.saldoPendiente > 0
  );

  const overdueCount = pendingPaymentsScoped.filter(
    (p) => evaluatePaymentTiming(p).isOverdue
  ).length;

  const urgentPaymentsCount = pendingPaymentsScoped.filter((p) => {
    const t = evaluatePaymentTiming(p);
    return t.isOverdue || t.isDueToday || p.estado === 'Parcial';
  }).length;

  const periodLabel = formatPeriodMonthYear(selectedPeriod);

  const unitModalProperty = unitModalState.propertyId
    ? properties.find((p) => p.id === unitModalState.propertyId) || properties[0]
    : properties[0];

  const showFirstRunBanner =
    workspaceReady && !workspaceInitialized && properties.length === 0;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)] overflow-x-hidden">
      {/* Sidebar editorial fija en escritorio (lg+) */}
      <RetractableGlassSidebar
        activeScreen={activeScreen}
        properties={properties}
        selectedPropertyId={selectedPropertyId}
        urgentPaymentsCount={urgentPaymentsCount}
        onSelectScreen={handleSelectScreen}
        onSelectPropertyFilter={setSelectedPropertyId}
      />

      {/* Contenedor derecho */}
      <div className="lg:pl-[236px] min-h-screen flex flex-col">
        {/* Cabecera armonizada */}
        <TopGlassHeader
          selectedPeriod={selectedPeriod}
          overdueCount={overdueCount}
          themeMode={themeMode}
          googleUser={googleUser}
          onGoHome={() => handleSelectScreen('dashboard')}
          onChangePeriod={setSelectedPeriod}
          onOpenTutorial={() => setIsTutorialOpen(true)}
          onToggleTheme={handleToggleTheme}
          onOpenAccountSettings={() => setIsAccountModalOpen(true)}
        />

        {/* Toast flotante */}
        {toastMessage && (
          <div className="fixed bottom-24 lg:bottom-6 right-4 left-4 sm:left-auto z-50 organic-modal px-4 py-3 flex items-center gap-2.5 text-xs font-semibold text-[var(--text-primary)] no-print animate-modal-pop">
            <CheckCircle2 className="w-4 h-4 text-[var(--success-text)] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Lienzo principal */}
        <main className="flex-1 px-4 lg:px-8 pt-5 pb-28 lg:py-7 max-w-[1200px] w-full mx-auto space-y-6 no-print">
          {/* Filtro rápido de propiedad en móvil cuando hay más de 1 propiedad */}
          {properties.length > 1 && (
            <div className="lg:hidden flex items-center gap-2">
              <Filter className="w-4 h-4 text-[var(--secondary)] shrink-0" />
              <select
                aria-label="Filtrar por propiedad"
                value={selectedPropertyId}
                onChange={(e) => setSelectedPropertyId(e.target.value)}
                className="organic-input flex-1 px-3 py-2 text-xs font-medium"
              >
                <option value="all">Todas las propiedades ({properties.length})</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>
          )}

          {showFirstRunBanner && (
            <FirstRunOnboardingCard
              isBusy={isWorkspaceBusy}
              onStartEmpty={handleStartEmptyWorkspace}
              onLoadCompactStarter={handleLoadCompactStarter}
            />
          )}

          {activeScreen === 'dashboard' && (
            <ExecutiveDashboard
              properties={properties}
              units={units}
              tenants={tenants}
              payments={payments}
              expenses={expenses}
              selectedPropertyId={selectedPropertyId}
              selectedPeriod={selectedPeriod}
              onOpenQuickCollect={() => setIsQuickCollectOpen(true)}
              onCollectPayment={(pay) => setActivePaymentForCollection(pay)}
              onScheduleReminder={handleOpenCalendarModal}
              onGoToPayments={() => handleSelectScreen('payments')}
              onOpenMonthlyReport={() => setIsMonthlyReportOpen(true)}
            />
          )}

          {activeScreen === 'properties' && (
            <PropertiesModule
              properties={properties}
              units={units}
              tenants={tenants}
              payments={payments}
              selectedPeriod={selectedPeriod}
              onAddProperty={() =>
                setPropertyModalState({ open: true, editingProperty: null })
              }
              onEditProperty={(prop) =>
                setPropertyModalState({ open: true, editingProperty: prop })
              }
              onDeleteProperty={handleRequestDeleteProperty}
              onAddUnit={(propId) =>
                setUnitModalState({ open: true, propertyId: propId, editingUnit: null })
              }
              onEditUnit={(unit) =>
                setUnitModalState({
                  open: true,
                  propertyId: unit.propertyId,
                  editingUnit: unit,
                })
              }
              onDeleteUnit={handleRequestDeleteUnit}
              onAssignTenantToUnit={(propId, uId) =>
                setTenantModalState({
                  open: true,
                  preselectedPropertyId: propId,
                  preselectedUnitId: uId,
                })
              }
              onCollectPayment={(pay) => setActivePaymentForCollection(pay)}
              onRequestEndLease={(tenant) => setTenantForEndLease(tenant)}
            />
          )}

          {activeScreen === 'tenants' && (
            <TenantsModule
              properties={properties}
              units={units}
              tenants={tenants}
              payments={payments}
              selectedPropertyId={selectedPropertyId}
              selectedPeriod={selectedPeriod}
              onAddTenant={() => setTenantModalState({ open: true })}
              onEditTenant={(tenant) =>
                setTenantModalState({ open: true, editingTenant: tenant })
              }
              onDeleteTenant={handleRequestDeleteTenant}
              onUpdateDepositStatus={handleQuickUpdateDepositStatus}
              onRequestEndLease={(tenant) => setTenantForEndLease(tenant)}
              onCollectPayment={(pay) => setActivePaymentForCollection(pay)}
              onViewReceipt={(pay) => setActivePaymentForReceipt(pay)}
              onScheduleReminder={handleOpenCalendarModal}
            />
          )}

          {(activeScreen === 'payments' || activeScreen === 'expenses') && (
            <PaymentsAndExpensesModule
              mode={activeScreen === 'expenses' ? 'expenses' : 'payments'}
              properties={properties}
              units={units}
              tenants={tenants}
              payments={payments}
              expenses={expenses}
              selectedPropertyId={selectedPropertyId}
              selectedPeriod={selectedPeriod}
              onOpenQuickCollect={() => setIsQuickCollectOpen(true)}
              onOpenPaymentModal={(pay) => setActivePaymentForCollection(pay)}
              onOpenReceiptModal={(pay) => setActivePaymentForReceipt(pay)}
              onRevertPaymentRequest={handleRequestRevertPayment}
              onOpenNewExpenseModal={() =>
                setExpenseModalState({ open: true, editingExpense: null })
              }
              onEditExpenseModal={(exp) =>
                setExpenseModalState({ open: true, editingExpense: exp })
              }
              onDeleteExpenseRequest={handleRequestDeleteExpense}
              onOpenMonthlyReport={() => setIsMonthlyReportOpen(true)}
              onScheduleCalendarReminder={handleOpenCalendarModal}
            />
          )}
        </main>
      </div>

      {/* Barra fija inferior móvil (5 pantallas) */}
      <MobileBottomNav
        activeScreen={activeScreen}
        urgentPaymentsCount={urgentPaymentsCount}
        onSelectScreen={handleSelectScreen}
      />

      {/* Indicador de caché offline */}
      <OfflineIndicator />

      {/* Tutorial interactivo de 5 pasos */}
      <SystemManualModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
        onNavigateScreen={handleSelectScreen}
      />

      {/* Mi cuenta y Ajustes (Tema, Recordatorios, Calendar, PWA, Datos, Salir) */}
      <AccountAndSettingsModal
        isOpen={isAccountModalOpen}
        googleUser={googleUser}
        themeMode={themeMode}
        reminderSettings={reminderSettings}
        isSigningIn={isSigningIn}
        onClose={() => setIsAccountModalOpen(false)}
        onSetThemeMode={handleSetThemeMode}
        onSaveReminderSettings={handleSaveReminderSettings}
        onTestReminder={handleTestReminder}
        onOpenTutorial={() => setIsTutorialOpen(true)}
        onAuthorizeGoogleCalendar={handleGoogleCalendarAuth}
        onLoadStarterDemo={handleLoadCompactStarter}
        onClearPortfolio={handleRequestClearPortfolio}
        onLogout={handleGoogleLogout}
      />

      {/* Resumen Mensual PDF */}
      <MonthlySummaryReportModal
        isOpen={isMonthlyReportOpen}
        properties={properties}
        units={units}
        tenants={tenants}
        payments={payments}
        expenses={expenses}
        selectedPropertyId={selectedPropertyId}
        selectedPeriod={selectedPeriod}
        onClose={() => setIsMonthlyReportOpen(false)}
      />

      {/* Selector rápido de cobro */}
      {isQuickCollectOpen && (
        <QuickCollectPickerModal
          pendingPayments={pendingPaymentsScoped}
          tenants={tenants}
          properties={properties}
          units={units}
          periodLabel={periodLabel}
          onSelectPayment={(pay) => {
            setIsQuickCollectOpen(false);
            setActivePaymentForCollection(pay);
          }}
          onGoToPaymentsScreen={() => handleSelectScreen('payments')}
          onClose={() => setIsQuickCollectOpen(false)}
        />
      )}

      {/* Modal de cobro / abono */}
      {activePaymentForCollection && (
        <PaymentCollectionModal
          payment={activePaymentForCollection}
          tenant={tenants.find((t) => t.id === activePaymentForCollection.tenantId)}
          property={properties.find(
            (p) => p.id === activePaymentForCollection.propertyId
          )}
          unit={units.find((u) => u.id === activePaymentForCollection.unitId)}
          onClose={() => setActivePaymentForCollection(null)}
          onConfirmPayment={handleConfirmPayment}
        />
      )}

      {/* Modal de celebración animada tras registrar cobro */}
      {celebrationState && (
        <PaymentCelebrationModal
          payment={celebrationState.payment}
          amountPaidNow={celebrationState.amountPaidNow}
          tenant={tenants.find((t) => t.id === celebrationState.payment.tenantId)}
          property={properties.find(
            (p) => p.id === celebrationState.payment.propertyId
          )}
          unit={units.find((u) => u.id === celebrationState.payment.unitId)}
          onOpenReceiptPdf={(pay) => setActivePaymentForReceipt(pay)}
          onClose={() => setCelebrationState(null)}
        />
      )}

      {/* Visor de recibo digital PDF */}
      {activePaymentForReceipt && (
        <DigitalReceiptModal
          payment={activePaymentForReceipt}
          tenant={tenants.find((t) => t.id === activePaymentForReceipt.tenantId)}
          property={properties.find(
            (p) => p.id === activePaymentForReceipt.propertyId
          )}
          unit={units.find((u) => u.id === activePaymentForReceipt.unitId)}
          onClose={() => setActivePaymentForReceipt(null)}
        />
      )}

      {/* Confirmación de Google Calendar */}
      {calendarPayload && (
        <CalendarConfirmationModal
          payload={calendarPayload}
          googleUser={googleUser}
          isSigningIn={isSigningIn}
          isCreatingEvent={isCreatingCalendarEvent}
          createdEventLink={createdEventLink}
          errorMsg={calendarErrorMsg}
          onSignInGoogle={handleGoogleCalendarAuth}
          onConfirmCreateEvent={handleConfirmCreateCalendarEvent}
          onClose={() => setCalendarPayload(null)}
        />
      )}

      {/* Formulario de inquilino */}
      {tenantModalState.open && (
        <TenantFormModal
          properties={properties}
          units={units}
          initialTenant={tenantModalState.editingTenant}
          preselectedPropertyId={tenantModalState.preselectedPropertyId}
          preselectedUnitId={tenantModalState.preselectedUnitId}
          onClose={() => setTenantModalState({ open: false })}
          onSaveTenant={handleSaveTenant}
        />
      )}

      {/* Finalizar arriendo */}
      {tenantForEndLease && (
        <EndLeaseModal
          tenant={tenantForEndLease}
          property={properties.find((p) => p.id === tenantForEndLease.propertyId)}
          unit={units.find((u) => u.id === tenantForEndLease.unitId)}
          onClose={() => setTenantForEndLease(null)}
          onConfirmEndLease={handleConfirmEndLease}
        />
      )}

      {/* Formulario de propiedad */}
      {propertyModalState.open && (
        <PropertyFormModal
          initialProperty={propertyModalState.editingProperty}
          onClose={() => setPropertyModalState({ open: false })}
          onSaveProperty={handleSaveProperty}
        />
      )}

      {/* Formulario de unidad */}
      {unitModalState.open && unitModalProperty && (
        <UnitFormModal
          property={unitModalProperty}
          initialUnit={unitModalState.editingUnit}
          onClose={() => setUnitModalState({ open: false })}
          onSaveUnit={handleSaveUnit}
        />
      )}

      {/* Formulario de gasto de servicio */}
      {expenseModalState.open && (
        <ExpenseFormModal
          properties={properties}
          selectedPropertyId={selectedPropertyId}
          selectedPeriod={selectedPeriod}
          initialExpense={expenseModalState.editingExpense}
          onClose={() => setExpenseModalState({ open: false })}
          onSaveExpense={handleSaveExpense}
        />
      )}

      {/* Diálogo seguro de confirmación */}
      {confirmDialog && (
        <ConfirmActionModal
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel={confirmDialog.confirmLabel}
          tone={confirmDialog.tone}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
        />
      )}
    </div>
  );
}
