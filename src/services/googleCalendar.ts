import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";
import { CalendarEventDraft, CalendarEventItem } from "../types";

export const SCOPES = ["https://www.googleapis.com/auth/calendar.events"];

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

// In-memory access token cache ONLY (never stored in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function initCalendarAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
}

export async function googleCalendarSignIn(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Could not obtain Google Calendar access token.");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function googleCalendarSignOut(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

export function getCachedCalendarToken(): string | null {
  return cachedAccessToken;
}

export async function listUpcomingCalendarEvents(
  accessToken: string,
  maxResults = 8
): Promise<CalendarEventItem[]> {
  const nowIso = new Date().toISOString();
  const params = new URLSearchParams({
    timeMin: nowIso,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: String(maxResults),
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error("AUTH_EXPIRED");
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Failed to load Google Calendar events.");
  }

  return Array.isArray(data.items) ? (data.items as CalendarEventItem[]) : [];
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  draft: CalendarEventDraft
): Promise<CalendarEventItem> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const [year, month, day] = draft.date.split("-").map(Number);
  const [hour, minute] = draft.startTime.split(":").map(Number);

  const startLocal = new Date(year, (month || 1) - 1, day || 1, hour || 9, minute || 0, 0);
  const endLocal = new Date(startLocal.getTime() + (draft.durationMinutes || 60) * 60 * 1000);

  const pad = (n: number) => String(n).padStart(2, "0");
  const formatLocalIsoNoOffset = (d: Date) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

  const body = {
    summary: draft.summary.trim(),
    location: draft.location?.trim() || undefined,
    description: draft.description?.trim() || undefined,
    start: {
      dateTime: formatLocalIsoNoOffset(startLocal),
      timeZone,
    },
    end: {
      dateTime: formatLocalIsoNoOffset(endLocal),
      timeZone,
    },
  };

  const res = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error("AUTH_EXPIRED");
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || "Failed to add event to Google Calendar.");
  }

  return data as CalendarEventItem;
}

export async function deleteGoogleCalendarEvent(
  accessToken: string,
  eventId: string
): Promise<void> {
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error("AUTH_EXPIRED");
  }

  if (!res.ok && res.status !== 204) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error?.message || "Failed to delete calendar event.");
  }
}
