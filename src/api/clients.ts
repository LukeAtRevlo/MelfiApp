// /clients. Privacy: client details stay in memory on the phone; never save them to device storage,
// and never send them to an AI model.

import type { ApiClient } from "@/api/client";

export type ApiClientRecord = {
  id: string;
  firstName: string;
  lastName: string;
  /** Lower case */
  email: string;
  phone: string | null;
};

/** A client's next session: their earliest BOOKED session that hasn't started yet. Times are UTC */
export type ApiNextSession = {
  id: string;
  startDateTime: string;
  endDateTime: string;
  sessionTypeId: string | null;
  locationId: string;
};

/** A client fetched with ?include=nextSession; nextSession is null when nothing is booked */
export type ApiClientWithNext = ApiClientRecord & { nextSession: ApiNextSession | null };

export type NewClient = { firstName: string; lastName: string; email: string; phone?: string };

/** Sorted by surname, then first name */
export const getClients = (api: ApiClient) => api.get<ApiClientRecord[]>("/clients");

/** The same list, each with their next session, for "Coming up" and "No session booked" */
export const getClientsWithNextSession = (api: ApiClient) =>
  api.get<ApiClientWithNext[]>("/clients?include=nextSession");

/** One client with their next session, for "Next session" on the client's page */
export const getClientWithNextSession = (api: ApiClient, id: string) =>
  api.get<ApiClientWithNext>(`/clients/${id}?include=nextSession`);

export const createClient = (api: ApiClient, client: NewClient) => api.post<ApiClientRecord>("/clients", client);

/** Send only what changed; "phone": "" removes the number */
export const updateClient = (api: ApiClient, id: string, change: Partial<NewClient>) =>
  api.patch<ApiClientRecord>(`/clients/${id}`, change);

/** Permanently erases the client and all their sessions. Confirm first */
export const deleteClient = (api: ApiClient, id: string) => api.delete(`/clients/${id}`);
