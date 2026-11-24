// /booking-links: a single-use link a therapist sends one client to book one kind of session. The backend
// issues the unguessable token; the client opens https://melfi.care/b/<token> (the website), which talks to
// the backend's public /public/booking-links/<token> endpoints.

import type { ApiClient } from "@/api/client";

export type ApiBookingLinkStatus = "ACTIVE" | "USED" | "CANCELLED" | "EXPIRED";

export type ApiBookingLink = {
  id: string;
  /** The full address to send the client, e.g. "https://melfi.care/b/3kf9…" */
  url: string;
  clientId: string;
  sessionTypeId: string;
  /** Places the client may choose; empty means any place in the hours */
  locationIds: string[];
  /** Dates offered, in the therapist's time zone, both included */
  fromDate: string;
  toDate: string;
  /** UTC */
  expiresAt: string;
  status: ApiBookingLinkStatus;
  /** The session booked with it, once USED */
  sessionId: string | null;
  createdAt: string;
};

export type NewBookingLink = {
  clientId: string;
  sessionTypeId: string;
  /** Left out (or empty): any place in the hours */
  locationIds?: string[];
  /** Default today; can't be in the past */
  fromDate?: string;
  /** Default two weeks from fromDate; at most 62 days offered */
  toDate?: string;
  /** Default 7, 1 to 60 */
  expiresInDays?: number;
};

export const createBookingLink = (api: ApiClient, link: NewBookingLink) =>
  api.post<ApiBookingLink>("/booking-links", link);

/** What a link would offer if it were created now. A snapshot: later bookings may leave fewer times */
export type ApiBookingLinkPreview = {
  /** Free times the client could choose from, by the booking page's own rules (minimum notice included) */
  freeTimeCount: number;
  /** The dates it would offer, with the defaults filled in */
  fromDate: string;
  toDate: string;
  /** UTC */
  expiresAt: string;
};

/** Same body and errors as createBookingLink, but nothing is saved. Needs paid access (402) */
export const previewBookingLink = (api: ApiClient, link: NewBookingLink) =>
  api.post<ApiBookingLinkPreview>("/booking-links/preview", link);

/** A client's links, newest first */
export const getBookingLinks = (api: ApiClient, clientId: string) =>
  api.get<ApiBookingLink[]>(`/booking-links?clientId=${encodeURIComponent(clientId)}`);

/** Stops the link working; any session already booked through it stays */
export const cancelBookingLink = (api: ApiClient, id: string) => api.delete(`/booking-links/${id}`);
