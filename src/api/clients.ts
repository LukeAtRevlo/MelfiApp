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

export type NewClient = { firstName: string; lastName: string; email: string; phone?: string };

/** Sorted by surname, then first name */
export const getClients = (api: ApiClient) => api.get<ApiClientRecord[]>("/clients");

export const createClient = (api: ApiClient, client: NewClient) => api.post<ApiClientRecord>("/clients", client);

/** Send only what changed; "phone": "" removes the number */
export const updateClient = (api: ApiClient, id: string, change: Partial<NewClient>) =>
  api.patch<ApiClientRecord>(`/clients/${id}`, change);

/** Permanently erases the client and all their sessions. Confirm first */
export const deleteClient = (api: ApiClient, id: string) => api.delete(`/clients/${id}`);
