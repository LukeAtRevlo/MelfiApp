// /booking-links: the times a therapist offers one client. The backend issues the unguessable token;
// the client opens https://melfi.care/b/<token> (the website), which talks to the backend's public
// /public/b/<token>/... endpoints. See docs/backend-booking-links-spec.md.

import type { ApiClient } from "@/api/client";

export type ApiBookingLink = {
  id: string;
  /** The full address to send the client, e.g. "https://melfi.care/b/3kf9…" */
  url: string;
  clientId: string;
  sessionTypeIds: string[];
  placeIds: string[];
  /** Days on offer, "YYYY-MM-DD" */
  dates: string[];
  status: "ACTIVE" | "USED" | "EXPIRED" | "REVOKED";
  createdAt: string;
  expiresAt: string;
};

export type NewBookingLink = { clientId: string; sessionTypeIds: string[]; placeIds: string[]; dates: string[] };

export const createBookingLink = (api: ApiClient, link: NewBookingLink) =>
  api.post<ApiBookingLink>("/booking-links", link);

export const getBookingLinks = (api: ApiClient, clientId?: string) =>
  api.get<ApiBookingLink[]>(`/booking-links${clientId ? `?clientId=${clientId}` : ""}`);

/** Stops the link working; any session already booked through it stays */
export const revokeBookingLink = (api: ApiClient, id: string) => api.delete(`/booking-links/${id}`);
