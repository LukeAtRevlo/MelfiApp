// /location: places where sessions happen. Only listing and adding exist on the backend so far;
// editing and removing are planned (along with a rename to /places).

import type { ApiClient } from "@/api/client";

export type ApiLocation = {
  id: string;
  type: "IN_PERSON" | "REMOTE";
  name: string;
  /** Set for IN_PERSON, null for REMOTE */
  address: string | null;
};

export type NewLocation = { type: "IN_PERSON"; name: string; address: string } | { type: "REMOTE"; name: string };

export const getLocations = (api: ApiClient) => api.get<ApiLocation[]>("/location");

export const createLocation = (api: ApiClient, location: NewLocation) => api.post<ApiLocation>("/location", location);
