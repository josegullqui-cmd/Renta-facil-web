import {
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { auth } from './firebase';
import { CalendarReminderPayload } from '../types';

export const SCOPES = ['https://www.googleapis.com/auth/calendar.events'];

const appAuthProvider = new GoogleAuthProvider();
appAuthProvider.setCustomParameters({ prompt: 'select_account' });

const calendarProvider = new GoogleAuthProvider();
SCOPES.forEach((scope) => calendarProvider.addScope(scope));

// In-memory token cache (never stored in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

export const subscribeAuthState = (
  onChange: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
    }
    onChange(user);
  });
};

export const signInAppWithGoogle = async (): Promise<User> => {
  const result = await signInWithPopup(auth, appAuthProvider);
  return result.user;
};

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken || '');
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    const result = await signInWithPopup(auth, calendarProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('No se pudo obtener el token de acceso de Google Calendar.');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Error al iniciar sesión con Google:', error);
    throw error;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logoutGoogle = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

export interface CreatedCalendarEvent {
  id: string;
  htmlLink: string;
  summary: string;
  start: { date?: string; dateTime?: string };
}

export const createGoogleCalendarReminder = async (
  payload: CalendarReminderPayload
): Promise<CreatedCalendarEvent> => {
  let token = await getAccessToken();
  if (!token) {
    // Request calendar scope seamlessly when the user confirms creating a reminder
    const res = await googleSignIn();
    token = res?.accessToken || null;
  }
  if (!token) {
    throw new Error('AUTH_REQUIRED');
  }

  const startDate = payload.date;
  const startObj = new Date(`${payload.date}T09:00:00`);
  const endObj = new Date(startObj.getTime() + 60 * 60 * 1000);

  const eventBody = {
    summary: payload.summary,
    description: payload.description,
    start: {
      dateTime: startObj.toISOString(),
    },
    end: {
      dateTime: endObj.toISOString(),
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'popup', minutes: 60 * 24 },
        { method: 'popup', minutes: 60 },
      ],
    },
  };

  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventBody),
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('AUTH_REQUIRED');
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message ||
        `Error al crear evento en Google Calendar (${res.status}) para ${startDate}`
    );
  }

  return await res.json();
};
