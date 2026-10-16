// /availability: free start times for the therapist, worked out by the backend from the weekly hours,
// one-off changes, booked sessions, the buffer and the daily limit, in the therapist's time zone.

import type { ApiClient } from "@/api/client";

export type ApiFreeSlot = {
  /** UTC */
  start: string;
  end: string;
  /** The places this time can be at; book with one of them */
  locationIds: string[];
};

export type ApiAvailability = {
  timeZone: string;
  durationMinutes: number;
  /** Every date in the range, including days with nothing free */
  days: { date: string; slots: ApiFreeSlot[] }[];
};

export type AvailabilityQuery = {
  /** Both included, at most 62 days apart */
  from: string;
  to: string;
  /** The length: from a session type, or in minutes (5 to 480). One of them, not both */
  length: { sessionTypeId: string } | { durationMinutes: number };
  /** Only times at this place */
  locationId?: string;
  /** How often start times are offered, 5 to 120; default 30 */
  intervalMinutes?: number;
};

export function getAvailability(api: ApiClient, query: AvailabilityQuery) {
  const params = new URLSearchParams({ from: query.from, to: query.to });
  if ("sessionTypeId" in query.length) params.set("sessionTypeId", query.length.sessionTypeId);
  else params.set("durationMinutes", String(query.length.durationMinutes));
  if (query.locationId) params.set("locationId", query.locationId);
  if (query.intervalMinutes) params.set("intervalMinutes", String(query.intervalMinutes));
  return api.get<ApiAvailability>(`/availability?${params.toString()}`);
}
