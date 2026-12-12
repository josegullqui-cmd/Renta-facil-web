import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  Property,
  Unit,
  Tenant,
  RentPayment,
  UtilityExpense,
  ThemeMode,
  ReminderSettings,
  DEFAULT_REMINDER_SETTINGS,
} from '../types';
import { PROPERTY_COVER_PRESETS, PORTFOLIO_OVERVIEW_IMAGE } from '../data/seedData';
import {
  normalizeLegacyDepositStatus,
  normalizeLegacyFrequency,
  normalizeLegacyUtilityCategory,
} from '../utils/formatters';

function clampStr(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

function clampNum(val: number | undefined, min: number, max: number): number {
  const n = Number(val ?? 0);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function sanitizeImageUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.length > 1000) {
    return undefined;
  }
  return trimmed;
}

function resolveCoverFallback(prop: Property, index: number): string {
  if (prop.imagenUrl && !prop.imagenUrl.startsWith('data:')) {
    return prop.imagenUrl;
  }
  return PROPERTY_COVER_PRESETS[index % PROPERTY_COVER_PRESETS.length]?.url || PORTFOLIO_OVERVIEW_IMAGE;
}

export interface WorkspaceMetadata {
  uid: string;
  email: string;
  displayName?: string;
  initialized: boolean;
  themeMode?: ThemeMode;
  reminderSettings?: ReminderSettings;
}

function parseReminderSettings(raw: unknown): ReminderSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  return {
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_REMINDER_SETTINGS.enabled,
    daysBeforeDue: clampNum(
      typeof obj.daysBeforeDue === 'number' ? obj.daysBeforeDue : DEFAULT_REMINDER_SETTINGS.daysBeforeDue,
      0,
      15
    ),
    notifyOnDueDay:
      typeof obj.notifyOnDueDay === 'boolean'
        ? obj.notifyOnDueDay
        : DEFAULT_REMINDER_SETTINGS.notifyOnDueDay,
    overdueCadenceDays: clampNum(
      typeof obj.overdueCadenceDays === 'number'
        ? obj.overdueCadenceDays
        : DEFAULT_REMINDER_SETTINGS.overdueCadenceDays,
      1,
      30
    ),
    reminderTime:
      typeof obj.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(obj.reminderTime)
        ? obj.reminderTime
        : DEFAULT_REMINDER_SETTINGS.reminderTime,
  };
}

export async function ensureOwnerWorkspace(user: User): Promise<WorkspaceMetadata> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        email: String(data.email || user.email || ''),
        displayName: typeof data.displayName === 'string' ? data.displayName : undefined,
        initialized: Boolean(data.initialized),
        themeMode: data.themeMode === 'dark' || data.themeMode === 'light' ? data.themeMode : undefined,
        reminderSettings: parseReminderSettings(data.reminderSettings),
      };
    }

    const payload: Record<string, unknown> = {
      uid: user.uid,
      email: clampStr(user.email || '', 200),
      initialized: false,
      themeMode: 'light',
      reminderSettings: DEFAULT_REMINDER_SETTINGS,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.displayName) {
      payload.displayName = clampStr(user.displayName, 120);
    }

    await setDoc(ref, payload);
    return {
      uid: user.uid,
      email: clampStr(user.email || '', 200),
      displayName: user.displayName ? clampStr(user.displayName, 120) : undefined,
      initialized: false,
      themeMode: 'light',
      reminderSettings: DEFAULT_REMINDER_SETTINGS,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markWorkspaceInitialized(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      initialized: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveWorkspacePreferences(
  uid: string,
  prefs: { themeMode?: ThemeMode; reminderSettings?: ReminderSettings }
): Promise<void> {
  const path = `users/${uid}`;
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (prefs.themeMode) {
    updatePayload.themeMode = prefs.themeMode;
  }
  if (prefs.reminderSettings) {
    updatePayload.reminderSettings = {
      enabled: Boolean(prefs.reminderSettings.enabled),
      daysBeforeDue: clampNum(prefs.reminderSettings.daysBeforeDue, 0, 15),
      notifyOnDueDay: Boolean(prefs.reminderSettings.notifyOnDueDay),
      overdueCadenceDays: clampNum(prefs.reminderSettings.overdueCadenceDays, 1, 30),
      reminderTime: /^\d{2}:\d{2}$/.test(prefs.reminderSettings.reminderTime)
        ? prefs.reminderSettings.reminderTime
        : '09:00',
    };
  }
  try {
    await updateDoc(doc(db, 'users', uid), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function buildPropertyCreatePayload(prop: Property, ownerId: string) {
  const payload: Record<string, unknown> = {
    ownerId,
    nombre: clampStr(prop.nombre, 120) || 'Propiedad sin nombre',
    direccion: clampStr(prop.direccion, 200),
    ciudad: clampStr(prop.ciudad, 120),
    tipo: prop.tipo,
    totalUnidades: clampNum(prop.totalUnidades, 0, 500),
    metaMargenNeto: clampNum(prop.metaMargenNeto, 0, 100),
    notasOperativas: clampStr(prop.notasOperativas, 600),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const safeUrl = sanitizeImageUrl(prop.imagenUrl);
  if (safeUrl) payload.imagenUrl = safeUrl;
  return payload;
}

function buildPropertyUpdatePayload(prop: Property) {
  const safeUrl = sanitizeImageUrl(prop.imagenUrl);
  return {
    nombre: clampStr(prop.nombre, 120) || 'Propiedad sin nombre',
    direccion: clampStr(prop.direccion, 200),
    ciudad: clampStr(prop.ciudad, 120),
    tipo: prop.tipo,
    totalUnidades: clampNum(prop.totalUnidades, 0, 500),
    metaMargenNeto: clampNum(prop.metaMargenNeto, 0, 100),
    notasOperativas: clampStr(prop.notasOperativas, 600),
    imagenUrl: safeUrl ? safeUrl : deleteField(),
    updatedAt: serverTimestamp(),
  };
}

function buildUnitCreatePayload(unit: Unit, ownerId: string) {
  return {
    ownerId,
    propertyId: unit.propertyId,
    codigo: clampStr(unit.codigo, 60) || 'Unidad',
    piso: clampStr(unit.piso, 60) || 'Planta Baja',
    tipo: unit.tipo,
    canonSugerido: clampNum(unit.canonSugerido, 0, 100000),
    estado: unit.estado,
    descripcion: clampStr(unit.descripcion, 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

function buildUnitUpdatePayload(unit: Unit) {
  return {
    codigo: clampStr(unit.codigo, 60) || 'Unidad',
    piso: clampStr(unit.piso, 60) || 'Planta Baja',
    tipo: unit.tipo,
    canonSugerido: clampNum(unit.canonSugerido, 0, 100000),
    estado: unit.estado,
    descripcion: clampStr(unit.descripcion, 400),
    updatedAt: serverTimestamp(),
  };
}

function sanitizeExtraCharges(charges: Tenant['cargosExtra']) {
  return (charges || []).slice(0, 10).map((c) => ({
    concepto: clampStr(c.concepto, 80) || 'Luz Eléctrica',
    montoMensual: clampNum(c.montoMensual, 0, 50000),
    detalle: clampStr(c.detalle, 200),
  }));
}

function sanitizeDeposit(dep: Tenant['depositoGarantia']) {
  return {
    montoOriginal: clampNum(dep?.montoOriginal, 0, 100000),
    montoActual: clampNum(dep?.montoActual, 0, 100000),
    fechaEntrega: clampStr(dep?.fechaEntrega, 20),
    estado: normalizeLegacyDepositStatus(dep?.estado),
    observaciones: clampStr(dep?.observaciones, 400),
  };
}

function sanitizeDiscount(disc?: Tenant['acuerdoDescuento']) {
  if (!disc || clampNum(disc.montoDescuento, 0, 50000) <= 0) return undefined;
  return {
    servicioAsumido: clampStr(disc.servicioAsumido, 120) || 'Descuento acordado',
    montoDescuento: clampNum(disc.montoDescuento, 0, 50000),
    explicacion: clampStr(disc.explicacion, 300),
  };
}

function buildTenantCreatePayload(tenant: Tenant, ownerId: string) {
  const payload: Record<string, unknown> = {
    ownerId,
    propertyId: tenant.propertyId,
    unitId: tenant.unitId,
    nombre: clampStr(tenant.nombre, 120) || 'Inquilino',
    ocupacion: clampStr(tenant.ocupacion, 120),
    telefono: clampStr(tenant.telefono, 40),
    email: clampStr(tenant.email, 160),
    contactoEmergencia: clampStr(tenant.contactoEmergencia, 160),
    frecuenciaCobro: normalizeLegacyFrequency(tenant.frecuenciaCobro),
    diaCortePago: clampNum(tenant.diaCortePago, 1, 31),
    fechaInicioContrato: clampStr(tenant.fechaInicioContrato, 20),
    fechaFinContrato: clampStr(tenant.fechaFinContrato, 20),
    canonBase: clampNum(tenant.canonBase, 0, 100000),
    modalidadServicios: tenant.modalidadServicios,
    cargosExtra: sanitizeExtraCharges(tenant.cargosExtra),
    depositoGarantia: sanitizeDeposit(tenant.depositoGarantia),
    activo: Boolean(tenant.activo),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const disc = sanitizeDiscount(tenant.acuerdoDescuento);
  if (disc) payload.acuerdoDescuento = disc;
  return payload;
}

function buildTenantUpdatePayload(tenant: Tenant) {
  const disc = sanitizeDiscount(tenant.acuerdoDescuento);
  return {
    propertyId: tenant.propertyId,
    unitId: tenant.unitId,
    nombre: clampStr(tenant.nombre, 120) || 'Inquilino',
    ocupacion: clampStr(tenant.ocupacion, 120),
    telefono: clampStr(tenant.telefono, 40),
    email: clampStr(tenant.email, 160),
    contactoEmergencia: clampStr(tenant.contactoEmergencia, 160),
    frecuenciaCobro: normalizeLegacyFrequency(tenant.frecuenciaCobro),
    diaCortePago: clampNum(tenant.diaCortePago, 1, 31),
    fechaInicioContrato: clampStr(tenant.fechaInicioContrato, 20),
    fechaFinContrato: clampStr(tenant.fechaFinContrato, 20),
    canonBase: clampNum(tenant.canonBase, 0, 100000),
    modalidadServicios: tenant.modalidadServicios,
    cargosExtra: sanitizeExtraCharges(tenant.cargosExtra),
    acuerdoDescuento: disc ? disc : deleteField(),
    depositoGarantia: sanitizeDeposit(tenant.depositoGarantia),
    activo: Boolean(tenant.activo),
    updatedAt: serverTimestamp(),
  };
}

function buildPaymentCreatePayload(pay: RentPayment, ownerId: string) {
  const payload: Record<string, unknown> = {
    ownerId,
    tenantId: pay.tenantId,
    propertyId: pay.propertyId,
    unitId: pay.unitId,
    periodo: clampStr(pay.periodo, 10),
    canonBase: clampNum(pay.canonBase, 0, 100000),
    cargosServiciosInquilino: clampNum(pay.cargosServiciosInquilino, 0, 100000),
    descuentoServiciosAsumidos: clampNum(pay.descuentoServiciosAsumidos, 0, 100000),
    totalACobrar: clampNum(pay.totalACobrar, 0, 200000),
    montoPagado: clampNum(pay.montoPagado, 0, 200000),
    saldoPendiente: clampNum(pay.saldoPendiente, 0, 200000),
    fechaVencimiento: clampStr(pay.fechaVencimiento, 20),
    estado: pay.estado,
    folioRecibo: clampStr(pay.folioRecibo, 40) || 'REC-0000',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (pay.fechaPago) payload.fechaPago = clampStr(pay.fechaPago, 20);
  if (pay.metodoPago) payload.metodoPago = pay.metodoPago;
  if (pay.numeroReferencia) payload.numeroReferencia = clampStr(pay.numeroReferencia, 80);
  if (pay.notas) payload.notas = clampStr(pay.notas, 400);
  return payload;
}

function buildPaymentUpdatePayload(pay: RentPayment) {
  return {
    propertyId: pay.propertyId,
    unitId: pay.unitId,
    canonBase: clampNum(pay.canonBase, 0, 100000),
    cargosServiciosInquilino: clampNum(pay.cargosServiciosInquilino, 0, 100000),
    descuentoServiciosAsumidos: clampNum(pay.descuentoServiciosAsumidos, 0, 100000),
    totalACobrar: clampNum(pay.totalACobrar, 0, 200000),
    montoPagado: clampNum(pay.montoPagado, 0, 200000),
    saldoPendiente: clampNum(pay.saldoPendiente, 0, 200000),
    fechaVencimiento: clampStr(pay.fechaVencimiento, 20),
    fechaPago: pay.fechaPago ? clampStr(pay.fechaPago, 20) : deleteField(),
    metodoPago: pay.metodoPago ? pay.metodoPago : deleteField(),
    numeroReferencia: pay.numeroReferencia
      ? clampStr(pay.numeroReferencia, 80)
      : deleteField(),
    estado: pay.estado,
    notas: pay.notas ? clampStr(pay.notas, 400) : deleteField(),
    updatedAt: serverTimestamp(),
  };
}

function buildExpenseCreatePayload(exp: UtilityExpense, ownerId: string) {
  const payload: Record<string, unknown> = {
    ownerId,
    propertyId: exp.propertyId,
    periodo: clampStr(exp.periodo, 10),
    categoria: normalizeLegacyUtilityCategory(exp.categoria),
    monto: clampNum(exp.monto, 0, 100000),
    fechaPago: clampStr(exp.fechaPago, 20),
    referenciaMedidor: clampStr(exp.referenciaMedidor, 80),
    pagadoPor: exp.pagadoPor,
    notas: clampStr(exp.notas, 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (exp.inquilinoCompensadorId) {
    payload.inquilinoCompensadorId = exp.inquilinoCompensadorId;
  }
  return payload;
}

function buildExpenseUpdatePayload(exp: UtilityExpense) {
  return {
    propertyId: exp.propertyId,
    periodo: clampStr(exp.periodo, 10),
    categoria: normalizeLegacyUtilityCategory(exp.categoria),
    monto: clampNum(exp.monto, 0, 100000),
    fechaPago: clampStr(exp.fechaPago, 20),
    referenciaMedidor: clampStr(exp.referenciaMedidor, 80),
    pagadoPor: exp.pagadoPor,
    inquilinoCompensadorId: exp.inquilinoCompensadorId
      ? exp.inquilinoCompensadorId
      : deleteField(),
    notas: clampStr(exp.notas, 400),
    updatedAt: serverTimestamp(),
  };
}

export interface PortfolioCallbacks {
  onProperties: (items: Property[]) => void;
  onUnits: (items: Unit[]) => void;
  onTenants: (items: Tenant[]) => void;
  onPayments: (items: RentPayment[]) => void;
  onExpenses: (items: UtilityExpense[]) => void;
  onError: (err: Error) => void;
}

export function subscribeOwnerPortfolio(
  uid: string,
  callbacks: PortfolioCallbacks
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const propPath = `users/${uid}/properties`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'properties'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d, idx) => {
          const raw = d.data() as Property;
          return {
            ...raw,
            id: d.id,
            imagenUrl: resolveCoverFallback({ ...raw, id: d.id }, idx),
          };
        });
        callbacks.onProperties(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, propPath);
        } catch (wrapped) {
          callbacks.onError(wrapped as Error);
        }
      }
    )
  );

  const unitPath = `users/${uid}/units`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'units'), where('ownerId', '==', uid), limit(250)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as Unit), id: d.id }));
        callbacks.onUnits(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, unitPath);
        } catch (wrapped) {
          callbacks.onError(wrapped as Error);
        }
      }
    )
  );

  const tenantPath = `users/${uid}/tenants`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'tenants'), where('ownerId', '==', uid), limit(250)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data() as Record<string, unknown>;
          const rawDep = (raw.depositoGarantia || {}) as Record<string, unknown>;
          return {
            ...(raw as unknown as Tenant),
            id: d.id,
            frecuenciaCobro: normalizeLegacyFrequency(
              typeof raw.frecuenciaCobro === 'string' ? raw.frecuenciaCobro : undefined
            ),
            depositoGarantia: {
              montoOriginal: Number(rawDep.montoOriginal ?? 0),
              montoActual: Number(rawDep.montoActual ?? 0),
              fechaEntrega: String(rawDep.fechaEntrega ?? ''),
              estado: normalizeLegacyDepositStatus(
                typeof rawDep.estado === 'string' ? rawDep.estado : undefined
              ),
              observaciones: String(rawDep.observaciones ?? ''),
            },
          } as Tenant;
        });
        callbacks.onTenants(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, tenantPath);
        } catch (wrapped) {
          callbacks.onError(wrapped as Error);
        }
      }
    )
  );

  const payPath = `users/${uid}/payments`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'payments'), where('ownerId', '==', uid), limit(300)),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...(d.data() as RentPayment), id: d.id }));
        callbacks.onPayments(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, payPath);
        } catch (wrapped) {
          callbacks.onError(wrapped as Error);
        }
      }
    )
  );

  const expPath = `users/${uid}/expenses`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'expenses'), where('ownerId', '==', uid), limit(300)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data() as UtilityExpense;
          return {
            ...raw,
            id: d.id,
            categoria: normalizeLegacyUtilityCategory(raw.categoria),
          };
        });
        callbacks.onExpenses(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, expPath);
        } catch (wrapped) {
          callbacks.onError(wrapped as Error);
        }
      }
    )
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

export async function savePropertyToCloud(
  uid: string,
  prop: Property,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/properties/${prop.id}`;
  const ref = doc(db, 'users', uid, 'properties', prop.id);
  try {
    if (isNew) {
      await setDoc(ref, buildPropertyCreatePayload(prop, uid));
    } else {
      await updateDoc(ref, buildPropertyUpdatePayload(prop));
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveUnitToCloud(
  uid: string,
  unit: Unit,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/units/${unit.id}`;
  const ref = doc(db, 'users', uid, 'units', unit.id);
  try {
    if (isNew) {
      await setDoc(ref, buildUnitCreatePayload(unit, uid));
    } else {
      await updateDoc(ref, buildUnitUpdatePayload(unit));
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteUnitFromCloud(uid: string, unitId: string): Promise<void> {
  const path = `users/${uid}/units/${unitId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'units', unitId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deletePropertyCascadeInCloud(
  uid: string,
  propertyId: string,
  unitIds: string[],
  tenantIds: string[],
  paymentIds: string[],
  expenseIds: string[]
): Promise<void> {
  const path = `users/${uid}/properties/${propertyId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'properties', propertyId));
    unitIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'units', id)));
    tenantIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'tenants', id)));
    paymentIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'payments', id)));
    expenseIds.forEach((id) => batch.delete(doc(db, 'users', uid, 'expenses', id)));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTenantToCloud(
  uid: string,
  tenant: Tenant,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/tenants/${tenant.id}`;
  const ref = doc(db, 'users', uid, 'tenants', tenant.id);
  try {
    if (isNew) {
      await setDoc(ref, buildTenantCreatePayload(tenant, uid));
    } else {
      await updateDoc(ref, buildTenantUpdatePayload(tenant));
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTenantFromCloud(uid: string, tenantId: string): Promise<void> {
  const path = `users/${uid}/tenants/${tenantId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tenants', tenantId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePaymentToCloud(
  uid: string,
  payment: RentPayment,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/payments/${payment.id}`;
  const ref = doc(db, 'users', uid, 'payments', payment.id);
  try {
    if (isNew) {
      await setDoc(ref, buildPaymentCreatePayload(payment, uid));
    } else {
      await updateDoc(ref, buildPaymentUpdatePayload(payment));
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function saveExpenseToCloud(
  uid: string,
  expense: UtilityExpense,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/expenses/${expense.id}`;
  const ref = doc(db, 'users', uid, 'expenses', expense.id);
  try {
    if (isNew) {
      await setDoc(ref, buildExpenseCreatePayload(expense, uid));
    } else {
      await updateDoc(ref, buildExpenseUpdatePayload(expense));
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteExpenseFromCloud(uid: string, expenseId: string): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedCompactStarterInCloud(
  uid: string,
  starter: {
    properties: Property[];
    units: Unit[];
    tenants: Tenant[];
    payments: RentPayment[];
    expenses: UtilityExpense[];
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    starter.properties.forEach((p) => {
      batch.set(doc(db, 'users', uid, 'properties', p.id), buildPropertyCreatePayload(p, uid));
    });
    starter.units.forEach((u) => {
      batch.set(doc(db, 'users', uid, 'units', u.id), buildUnitCreatePayload(u, uid));
    });
    starter.tenants.forEach((t) => {
      batch.set(doc(db, 'users', uid, 'tenants', t.id), buildTenantCreatePayload(t, uid));
    });
    starter.payments.forEach((pay) => {
      batch.set(doc(db, 'users', uid, 'payments', pay.id), buildPaymentCreatePayload(pay, uid));
    });
    starter.expenses.forEach((exp) => {
      batch.set(doc(db, 'users', uid, 'expenses', exp.id), buildExpenseCreatePayload(exp, uid));
    });
    batch.update(doc(db, 'users', uid), {
      initialized: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearAllCloudPortfolioData(uid: string): Promise<void> {
  const subcollections = ['properties', 'units', 'tenants', 'payments', 'expenses'] as const;
  try {
    for (const sub of subcollections) {
      const snap = await getDocs(
        query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(300))
      );
      if (snap.empty) continue;
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await markWorkspaceInitialized(uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
  }
}
