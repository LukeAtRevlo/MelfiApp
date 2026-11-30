// /updates: the Updates list behind the bell on Today (docs/API.md, Updates).
// Privacy: clients appear only as ids. Names are filled in on screen from the in-memory client list.

import type { ApiClient } from "@/api/client";
import type { ApiNeedsYouItem, ApiRecentItem } from "@/api/insights";

export type ApiUpdates = {
  timeZone: string;
  /** Upcoming sessions on a day off or outside hours, soonest first. Dismiss with dismissInsightItem */
  needsYou: ApiNeedsYouItem[];
  /** The last 30 days, newest first: bookings through a link, links that ended unused */
  recent: ApiRecentItem[];
};

export const getUpdates = (api: ApiClient) => api.get<ApiUpdates>("/updates");
