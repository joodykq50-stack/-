import React, { useCallback, useEffect, useState } from "react";
import { User } from "firebase/auth";
import {
  Calendar,
  CalendarPlus,
  ExternalLink,
  Loader2,
  LogOut,
  MapPin,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { CalendarEventDraft, CalendarEventItem } from "../types";
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  getCachedCalendarToken,
  googleCalendarSignIn,
  googleCalendarSignOut,
  initCalendarAuth,
  listUpcomingCalendarEvents,
} from "../services/googleCalendar";

interface CalendarCardProps {
  externalEventText: string;
  clearExternalEventText: () => void;
  onEventAddedToHistory: (summary: string, dateStr: string) => void;
}

function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const CalendarCard: React.FC<CalendarCardProps> = ({
  externalEventText,
  clearExternalEventText,
  onEventAddedToHistory,
}) => {
  const { language, strings } = useLanguage();

  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getCachedCalendarToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [events, setEvents] = useState<CalendarEventItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [smartText, setSmartText] = useState("");
  const [extracting, setExtracting] = useState(false);

  const [draft, setDraft] = useState<CalendarEventDraft>(() => ({
    summary: "",
    date: getTodayDateString(),
    startTime: "10:00",
    durationMinutes: 60,
    location: "",
    description: "",
  }));

  // Explicit confirmation dialogs before mutating Google Calendar data
  const [pendingAddDraft, setPendingAddDraft] = useState<CalendarEventDraft | null>(null);
  const [pendingDeleteEvent, setPendingDeleteEvent] = useState<CalendarEventItem | null>(null);
  const [mutating, setMutating] = useState(false);

  const fetchEvents = useCallback(async (accessToken: string) => {
    setLoadingEvents(true);
    setError(null);
    try {
      const list = await listUpcomingCalendarEvents(accessToken);
      setEvents(list);
    } catch (err) {
      if (err instanceof Error && err.message === "AUTH_EXPIRED") {
        setToken(null);
        setNeedsAuth(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to load events.");
      }
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  useEffect(() => {
    const unsub = initCalendarAuth(
      (authedUser, accessToken) => {
        setUser(authedUser);
        setToken(accessToken);
        setNeedsAuth(false);
        fetchEvents(accessToken);
      },
      (existingUser) => {
        setUser(existingUser);
        setToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, [fetchEvents]);

  const handleSmartExtract = useCallback(
    async (textToParse: string) => {
      const trimmed = textToParse.trim();
      if (!trimmed || extracting) return;

      setExtracting(true);
      setError(null);
      try {
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        const res = await fetch("/api/extract-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: trimmed,
            referenceDate: new Date().toISOString(),
            timeZone,
            languageName: language.name || language.nativeName,
            languageCode: language.code,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Could not parse event details.");
        }
        setDraft({
          summary: data.summary || trimmed,
          date: data.date || getTodayDateString(),
          startTime: data.startTime || "10:00",
          durationMinutes: Number(data.durationMinutes) || 60,
          location: data.location || "",
          description: data.description || "",
        });
        setSmartText("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error parsing event.");
      } finally {
        setExtracting(false);
      }
    },
    [extracting, language]
  );

  // If Brain Dump sent an occasion here, auto-extract it into the form
  useEffect(() => {
    if (externalEventText) {
      setSmartText(externalEventText);
      handleSmartExtract(externalEventText);
      clearExternalEventText();
    }
  }, [externalEventText, clearExternalEventText, handleSmartExtract]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setError(null);
    try {
      const result = await googleCalendarSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      await fetchEvents(result.accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await googleCalendarSignOut();
    setUser(null);
    setToken(null);
    setEvents([]);
    setNeedsAuth(true);
  };

  const handleRequestAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.summary.trim() || !draft.date || !draft.startTime) return;
    setPendingAddDraft({ ...draft, summary: draft.summary.trim() });
  };

  const handleConfirmAdd = async () => {
    if (!pendingAddDraft) return;
    const activeToken = token || getCachedCalendarToken();
    if (!activeToken) {
      setPendingAddDraft(null);
      setNeedsAuth(true);
      return;
    }

    setMutating(true);
    setError(null);
    try {
      await createGoogleCalendarEvent(activeToken, pendingAddDraft);
      onEventAddedToHistory(
        pendingAddDraft.summary,
        `${pendingAddDraft.date} ${pendingAddDraft.startTime}`
      );
      setPendingAddDraft(null);
      setDraft({
        summary: "",
        date: getTodayDateString(),
        startTime: "10:00",
        durationMinutes: 60,
        location: "",
        description: "",
      });
      setSuccessMsg(strings.calendarAddedSuccess);
      setTimeout(() => setSuccessMsg(null), 4000);
      await fetchEvents(activeToken);
    } catch (err) {
      if (err instanceof Error && err.message === "AUTH_EXPIRED") {
        setToken(null);
        setNeedsAuth(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to create event.");
      }
      setPendingAddDraft(null);
    } finally {
      setMutating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteEvent) return;
    const activeToken = token || getCachedCalendarToken();
    if (!activeToken) {
      setPendingDeleteEvent(null);
      setNeedsAuth(true);
      return;
    }

    setMutating(true);
    setError(null);
    try {
      await deleteGoogleCalendarEvent(activeToken, pendingDeleteEvent.id);
      setPendingDeleteEvent(null);
      setSuccessMsg(strings.calendarDeletedSuccess);
      setTimeout(() => setSuccessMsg(null), 3500);
      await fetchEvents(activeToken);
    } catch (err) {
      if (err instanceof Error && err.message === "AUTH_EXPIRED") {
        setToken(null);
        setNeedsAuth(true);
      } else {
        setError(err instanceof Error ? err.message : "Failed to delete event.");
      }
      setPendingDeleteEvent(null);
    } finally {
      setMutating(false);
    }
  };

  const formatEventDateTime = (item: CalendarEventItem) => {
    const raw = item.start?.dateTime || item.start?.date;
    if (!raw) return "";
    const dateObj = new Date(raw);
    if (Number.isNaN(dateObj.getTime())) return raw;

    if (item.start?.date && !item.start?.dateTime) {
      return new Intl.DateTimeFormat(language.code || "ar", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(dateObj);
    }

    return new Intl.DateTimeFormat(language.code || "ar", {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(dateObj);
  };

  return (
    <section className="bg-white border border-[#E6EAE4] rounded-2xl p-4 sm:p-6 shadow-[0_1px_3px_rgba(28,43,35,0.03)] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-[#46735B]" />
          <h2 className="text-lg font-bold text-[#1F2D25]">{strings.calendarTitle}</h2>
        </div>
        <span className="text-xs text-[#7B8A81]">{strings.calendarSubtitle}</span>
      </div>

      {error && (
        <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="text-xs sm:text-sm font-medium text-[#284A38] bg-[#EAF1EC] border border-[#C9DDD0] rounded-xl px-3.5 py-2.5">
          {successMsg}
        </div>
      )}

      {needsAuth || !token ? (
        <div className="bg-[#F8FAF7] border border-[#E6EAE4] rounded-2xl p-5 text-center space-y-4">
          <p className="text-xs sm:text-sm text-[#5C6B62] leading-relaxed">
            {strings.calendarConnectPrompt}
          </p>

          <button
            type="button"
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="gsi-material-button"
          >
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: "block" }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {isLoggingIn ? "..." : strings.calendarSignInGoogle}
              </span>
            </div>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Connected Account Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F6F8F4] border border-[#E4E8E1] rounded-xl px-3.5 py-2.5 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-semibold text-[#2E5440] truncate">
                {strings.calendarConnectedLabel}
              </span>
              {user?.email && (
                <>
                  <span aria-hidden="true" className="text-[#9AA89F]">
                    ·
                  </span>
                  <span className="text-[#5C6B62] truncate">{user.email}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => fetchEvents(token)}
                disabled={loadingEvents}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#DCE2D9] hover:bg-[#F1F4EF] text-[#35463C] px-2.5 py-1.5 transition-colors min-h-[32px]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingEvents ? "animate-spin" : ""}`} />
                <span>{strings.calendarRefresh}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#DCE2D9] hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-[#5C6B62] px-2.5 py-1.5 transition-colors min-h-[32px]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{strings.calendarSignOut}</span>
              </button>
            </div>
          </div>

          {/* Smart Event Extraction Quick Input */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={smartText}
              onChange={(e) => setSmartText(e.target.value)}
              placeholder={strings.calendarSmartPlaceholder}
              className="flex-1 min-h-[42px] rounded-xl border border-[#DCE2D9] bg-[#F8FAF7] px-3.5 py-2 text-xs sm:text-sm text-[#1F2D25] placeholder:text-[#8B9890] focus:outline-none focus:border-[#46735B] focus:bg-white transition-colors"
            />
            <button
              type="button"
              disabled={extracting || !smartText.trim()}
              onClick={() => handleSmartExtract(smartText)}
              className="min-h-[42px] rounded-xl bg-[#EAF1EC] hover:bg-[#DCE8DF] disabled:opacity-60 text-[#2E5440] font-semibold text-xs sm:text-sm px-3.5 py-2 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {extracting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>{strings.calendarSmartFillBtn}</span>
            </button>
          </div>

          {/* Direct Event Form */}
          <form onSubmit={handleRequestAddEvent} className="space-y-3 bg-[#FAFBF9] border border-[#EAEFEA] rounded-2xl p-3.5 sm:p-4">
            <div>
              <label className="block text-xs font-medium text-[#5C6B62] mb-1">
                {strings.calendarFieldTitle}
              </label>
              <input
                type="text"
                required
                value={draft.summary}
                onChange={(e) => setDraft((d) => ({ ...d, summary: e.target.value }))}
                placeholder={strings.calendarFieldTitle}
                className="w-full min-h-[42px] rounded-xl border border-[#DCE2D9] bg-white px-3.5 py-2 text-sm text-[#1F2D25] focus:outline-none focus:border-[#46735B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#5C6B62] mb-1">
                  {strings.calendarFieldDate}
                </label>
                <input
                  type="date"
                  required
                  value={draft.date}
                  onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
                  className="w-full min-h-[40px] rounded-xl border border-[#DCE2D9] bg-white px-3 py-1.5 text-sm text-[#1F2D25] font-mono-num focus:outline-none focus:border-[#46735B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C6B62] mb-1">
                  {strings.calendarFieldTime}
                </label>
                <input
                  type="time"
                  required
                  value={draft.startTime}
                  onChange={(e) => setDraft((d) => ({ ...d, startTime: e.target.value }))}
                  className="w-full min-h-[40px] rounded-xl border border-[#DCE2D9] bg-white px-3 py-1.5 text-sm text-[#1F2D25] font-mono-num focus:outline-none focus:border-[#46735B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C6B62] mb-1">
                  {strings.calendarFieldDuration}
                </label>
                <select
                  value={draft.durationMinutes}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, durationMinutes: Number(e.target.value) }))
                  }
                  className="w-full min-h-[40px] rounded-xl border border-[#DCE2D9] bg-white px-3 py-1.5 text-sm text-[#1F2D25] focus:outline-none focus:border-[#46735B]"
                >
                  <option value={15}>15m</option>
                  <option value={30}>30m</option>
                  <option value={60}>60m</option>
                  <option value={90}>90m</option>
                  <option value={120}>120m</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
              <div className="flex-1">
                <label className="block text-xs font-medium text-[#5C6B62] mb-1">
                  {strings.calendarFieldLocation}
                </label>
                <input
                  type="text"
                  value={draft.location || ""}
                  onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
                  placeholder={strings.calendarFieldLocation}
                  className="w-full min-h-[40px] rounded-xl border border-[#DCE2D9] bg-white px-3 py-1.5 text-sm text-[#1F2D25] focus:outline-none focus:border-[#46735B]"
                />
              </div>
              <button
                type="submit"
                disabled={!draft.summary.trim()}
                className="min-h-[42px] rounded-xl bg-[#46735B] hover:bg-[#3A614C] disabled:opacity-60 text-white font-semibold text-xs sm:text-sm px-4 py-2 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>{strings.calendarAddBtn}</span>
              </button>
            </div>
          </form>

          {/* Upcoming Events */}
          <div className="space-y-2 pt-1">
            <h3 className="text-xs font-semibold text-[#5C6B62]">{strings.calendarUpcomingTitle}</h3>

            {loadingEvents && events.length === 0 ? (
              <div className="py-4 text-center text-xs text-[#7B8A81]">
                <Loader2 className="w-4 h-4 animate-spin inline-block me-1.5" />
              </div>
            ) : events.length === 0 ? (
              <p className="text-xs text-[#7B8A81] bg-[#FAFBF9] border border-dashed border-[#DCE2D9] rounded-xl p-4 text-center">
                {strings.calendarEmptyUpcoming}
              </p>
            ) : (
              <ul className="divide-y divide-[#EFF2EC] border border-[#EAEFEA] rounded-xl overflow-hidden">
                {events.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 bg-white hover:bg-[#FAFBF9] transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-[#1F2D25] truncate">
                        {ev.summary || "—"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#7B8A81]">
                        <span className="font-mono-num">{formatEventDateTime(ev)}</span>
                        {ev.location && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">{ev.location}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {ev.htmlLink && (
                        <a
                          href={ev.htmlLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open in Google Calendar"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#5C6B62] hover:bg-[#EAF1EC] hover:text-[#2E5440] transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setPendingDeleteEvent(ev)}
                        aria-label="Delete event"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7B8A81] hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Adding Calendar Event */}
      {pendingAddDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
          onClick={() => !mutating && setPendingAddDraft(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-[#E6EAE4] p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#1F2D25]">{strings.calendarConfirmAddTitle}</h3>
            <p className="text-sm text-[#5C6B62]">{strings.calendarConfirmAddDesc}</p>

            <div className="bg-[#F6F7F4] border border-[#E6EAE4] rounded-2xl p-4 space-y-1.5 text-sm">
              <p className="font-bold text-[#1F2D25]">{pendingAddDraft.summary}</p>
              <p className="text-xs text-[#4A5950] font-mono-num">
                {pendingAddDraft.date} · {pendingAddDraft.startTime} ({pendingAddDraft.durationMinutes}m)
              </p>
              {pendingAddDraft.location && (
                <p className="text-xs text-[#5C6B62]">{pendingAddDraft.location}</p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={mutating}
                onClick={() => setPendingAddDraft(null)}
                className="min-h-[42px] rounded-xl bg-[#EEF1EC] hover:bg-[#E2E7DF] text-[#1F2D25] font-medium text-sm px-4 py-2"
              >
                {strings.calendarCancel}
              </button>
              <button
                type="button"
                disabled={mutating}
                onClick={handleConfirmAdd}
                className="min-h-[42px] rounded-xl bg-[#46735B] hover:bg-[#3A614C] text-white font-semibold text-sm px-5 py-2 inline-flex items-center gap-2"
              >
                {mutating && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{strings.calendarConfirmProceed}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Deleting Calendar Event */}
      {pendingDeleteEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
          onClick={() => !mutating && setPendingDeleteEvent(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white border border-[#E6EAE4] p-6 shadow-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#1F2D25]">{strings.calendarConfirmDeleteTitle}</h3>
            <p className="text-sm text-[#5C6B62]">{strings.calendarConfirmDeleteDesc}</p>

            <div className="bg-red-50/60 border border-red-200 rounded-2xl p-4 space-y-1 text-sm">
              <p className="font-bold text-[#1F2D25]">{pendingDeleteEvent.summary}</p>
              <p className="text-xs text-[#5C6B62] font-mono-num">
                {formatEventDateTime(pendingDeleteEvent)}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={mutating}
                onClick={() => setPendingDeleteEvent(null)}
                className="min-h-[42px] rounded-xl bg-[#EEF1EC] hover:bg-[#E2E7DF] text-[#1F2D25] font-medium text-sm px-4 py-2"
              >
                {strings.calendarCancel}
              </button>
              <button
                type="button"
                disabled={mutating}
                onClick={handleConfirmDelete}
                className="min-h-[42px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm px-5 py-2 inline-flex items-center gap-2"
              >
                {mutating && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{strings.calendarConfirmProceed}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
