// /places: where sessions happen. Removing a place archives it: it leaves the list and can't be used for
// new hours or sessions, but past sessions still point at it.

import type { ApiClient } from "@/api/client";

export type ApiPlace = {
  id: string;
  type: "IN_PERSON" | "REMOTE";
  name: string;
  /** Set for IN_PERSON, null for REMOTE */
  address: string | null;
  /** Removed; kept so past sessions can still show where they were */
  archived: boolean;
};

export type NewPlace = { type: "IN_PERSON"; name: string; address: string } | { type: "REMOTE"; name: string };

/** Type can't change; send only what changes. An in-person place can't lose its address */
export type PlaceUpdate = { name?: string; address?: string };

/** Active places, plus removed ones with `includeArchived` (to name the place of a past session) */
export const getPlaces = (api: ApiClient, includeArchived = false) =>
  api.get<ApiPlace[]>(`/places${includeArchived ? "?includeArchived=true" : ""}`);

export const createPlace = (api: ApiClient, place: NewPlace) => api.post<ApiPlace>("/places", place);

export const updatePlace = (api: ApiClient, id: string, change: PlaceUpdate) =>
  api.patch<ApiPlace>(`/places/${id}`, change);

/** Archives it. 409 if any weekly hours or one-off change still use it */
export const deletePlace = (api: ApiClient, id: string) => api.delete(`/places/${id}`);
