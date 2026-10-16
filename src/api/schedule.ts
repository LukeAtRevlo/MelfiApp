// /schedule and /schedule/overrides: the usual week, its settings, and one-off changes to single dates.
// Times are "H:mm" (sent as "HH:mm", which the backend also accepts). Days are "MONDAY"…"SUNDAY".

import type { ApiClient } from "@/api/client";

export const API_WEEKDAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"] as const;
export type ApiWeekday = (typeof API_WEEKDAYS)[number];

export type ApiSlot = { startTime: string; endTime: string; locationIds: string[] };

/** The schedule's settings, changed with PATCH /schedule */
export type ApiScheduleSettings = {
  /** IANA name, e.g. "Europe/London"; slot times are in this zone */
  timeZone: string;
  /** 0 to 120, kept free after each session */
  bufferMinutes: number;
  /** 1 to 24; null means no limit */
  dailySessionLimit: number | null;
  /** 0 to 168; clients can cancel until this long before */
  cancellationNoticeHours: number;
  /** 0 to 168; clients booking through a link can't pick a time sooner than this */
  minimumNoticeHours: number;
};

export type ApiSchedule = ApiScheduleSettings & { id: string; slots: Record<ApiWeekday, ApiSlot[]> };

export type ApiOverride = {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** A day off; slots is then empty */
  unavailable: boolean;
  reason: string | null;
  slots: ApiSlot[];
};

export type NewOverride = { date: string; unavailable: boolean; reason?: string; slots?: ApiSlot[] };

/** 404 until the therapist has saved a week (or settings) */
export const getSchedule = (api: ApiClient) => api.get<ApiSchedule>("/schedule", { expected: [404] });

/** Replaces the whole week's hours (not the settings); send all seven days */
export const putSchedule = (api: ApiClient, slots: Record<ApiWeekday, ApiSlot[]>) =>
  api.put<ApiSchedule>("/schedule", { slots });

/**
 * Changes settings; send only what changes (`clearDailySessionLimit: true` removes the limit). Creates a
 * schedule with no hours if there isn't one yet.
 */
export const patchSchedule = (
  api: ApiClient,
  change: Partial<ApiScheduleSettings> & { clearDailySessionLimit?: boolean },
) => api.patch<ApiSchedule>("/schedule", change);

/** Both dates included; at most 366 days apart */
export const getOverrides = (api: ApiClient, from: string, to: string) =>
  api.get<ApiOverride[]>(`/schedule/overrides?from=${from}&to=${to}`);

/** Creates or replaces the override for a date. The week must be saved first */
export const putOverride = (api: ApiClient, override: NewOverride) =>
  api.put<ApiOverride>(`/schedule/overrides/${override.date}`, override);

/** That date goes back to the usual week. 404 if it had no override */
export const deleteOverrideOn = (api: ApiClient, date: string) => api.delete(`/schedule/overrides/${date}`);
