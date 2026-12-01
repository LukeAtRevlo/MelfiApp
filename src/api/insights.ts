// /insights: totals for a date range from the diary, a summary sentence, things that need the therapist,
// and what happened recently (docs/API.md, Insights).
// Privacy: clients appear only as ids here. The app fills in names from its client list, held in memory.
// Nothing in this file ever sends client details anywhere: the backend writes any AI sentence from totals.

import type { ApiClient } from "@/api/client";

export type ApiInsightTotals = {
  /** The range, both included, in the therapist's time zone */
  fromDate: string;
  toDate: string;
  days: number;
  /** Cancelled sessions don't count anywhere; did-not-attend counts as a session but not as hours */
  sessions: number;
  /** To one decimal place */
  hoursWithClients: number;
  daysWorked: number;
  /** The day with the most sessions; null with none */
  fullestDay: { date: string; sessions: number } | null;
  /** The schedule's limit, or null if none */
  dailySessionLimit: number | null;
  daysOverLimit: number;
  restDays: number;
  /** Date key → sessions that day; days with none are left out */
  sessionsByDate: Record<string, number>;
};

export type ApiInsightSummary = {
  /** PENDING while an AI sentence is being written: ask again in a few seconds (text is null meanwhile) */
  status: "READY" | "PENDING";
  /** RULES: melfi's own wording. AI: written by the AI, from the totals only */
  source: "RULES" | "AI";
  text: string | null;
  generatedAt: string | null;
  /** Only on a READY AI sentence: identifies it, for rating it */
  fingerprint?: string | null;
  /** This therapist's thumbs up or down on it, if any */
  rating?: SummaryRating | null;
  ratingReason?: RatingReason | null;
  /** On AI summaries (PENDING too): melfi's own sentence for the same totals, to show if the AI's is slow */
  fallback?: string | null;
};

export type SummaryRating = "UP" | "DOWN";
/** Why a thumbs down: set choices only, so nothing personal can be typed in */
export type RatingReason = "NOT_ACCURATE" | "NOT_USEFUL" | "DIDNT_SOUND_RIGHT";

export type ApiNeedsYouItem = {
  /** Pass to dismissInsightItem */
  id: string;
  /** A booked session on a date marked as a day off, or outside that day's hours */
  type: "DAY_OFF" | "OUTSIDE_HOURS";
  sessionId: string;
  clientId: string;
  /** UTC */
  startDateTime: string;
  endDateTime: string;
};

export type ApiRecentItem = {
  type: "BOOKED_VIA_LINK" | "REMINDER_SENT" | "LINK_ENDED_UNUSED";
  /** UTC */
  at: string;
  clientId: string;
  sessionId: string | null;
  bookingLinkId: string | null;
  /** UTC: when that session is (bookings and reminders); null for a link that ended unused */
  sessionStartDateTime?: string | null;
};

export type ApiInsights = {
  timeZone: string;
  totals: ApiInsightTotals;
  /** 3 sessions or fewer: too little to sum up */
  quiet: boolean;
  summary: ApiInsightSummary;
  needsYou: ApiNeedsYouItem[];
  /** Newest first */
  recent: ApiRecentItem[];
};

/** Both dates included ("YYYY-MM-DD", the therapist's time zone); at most 92 days */
export const getInsights = (api: ApiClient, from: string, to: string) =>
  api.get<ApiInsights>(`/insights?from=${from}&to=${to}`);

/**
 * Thumbs up or down on the AI summary (APP-33), identified by its fingerprint. rating null takes it
 * back; a reason only goes with "DOWN". 404 if the summary has been rewritten since it was shown.
 */
export const rateSummary = (
  api: ApiClient,
  body: { fromDate: string; toDate: string; fingerprint: string; rating: SummaryRating | null; reason: RatingReason | null },
) => api.post<void>("/insights/summary/rating", body);

/** "Keep it" / "Done" on a needs-you item: it stays gone. Dismissing twice is fine */
export const dismissInsightItem = (api: ApiClient, id: string) =>
  api.post<void>(`/insights/items/${encodeURIComponent(id)}/dismiss`);
