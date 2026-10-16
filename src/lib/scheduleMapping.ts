// Between the backend's schedule shapes and the app's.
// The app keeps times as minutes since midnight and weekdays as Monday 0 … Sunday 6; the backend
// uses "H:mm" and "MONDAY" … "SUNDAY". A day off is [] in the app and `unavailable: true` on an override.

import type { ApiPlace, NewPlace } from "@/api/places";
import type { ApiSessionType } from "@/api/sessionTypes";
import {
  API_WEEKDAYS,
  type ApiOverride,
  type ApiSchedule,
  type ApiScheduleSettings,
  type ApiSlot,
  type ApiWeekday,
  type NewOverride,
} from "@/api/schedule";
import { defaultSchedule, type Place, type SessionType, type TimeSlot, type WeeklySchedule } from "@/data/schedule";
import { formatTime, minutesSinceMidnight } from "@/lib/dates";

export const placeFromApi = (place: ApiPlace): Place => ({
  id: place.id,
  name: place.name,
  kind: place.type === "REMOTE" ? "remote" : "in-person",
  address: place.address ?? undefined,
});

export const placeToApi = (place: Omit<Place, "id">): NewPlace =>
  place.kind === "remote"
    ? { type: "REMOTE", name: place.name }
    : { type: "IN_PERSON", name: place.name, address: place.address ?? "" };

export const sessionTypeFromApi = (type: ApiSessionType): SessionType => ({
  id: type.id,
  name: type.name,
  minutes: type.durationMinutes,
});

const slotFromApi = (slot: ApiSlot): TimeSlot => ({
  start: minutesSinceMidnight(slot.startTime),
  end: minutesSinceMidnight(slot.endTime),
});

/**
 * Every slot offers every place for now: the app doesn't choose places per block of hours yet,
 * and the backend needs at least one on each slot.
 */
const slotToApi = (placeIds: string[]) => (slot: TimeSlot): ApiSlot => ({
  startTime: formatTime(slot.start),
  endTime: formatTime(slot.end),
  locationIds: [...placeIds].sort(),
});

export const daysFromApi = (schedule: ApiSchedule): TimeSlot[][] =>
  API_WEEKDAYS.map((day) => (schedule.slots[day] ?? []).map(slotFromApi));

export function daysToApi(days: TimeSlot[][], placeIds: string[]): Record<ApiWeekday, ApiSlot[]> {
  const toSlot = slotToApi(placeIds);
  return Object.fromEntries(API_WEEKDAYS.map((day, i) => [day, days[i].map(toSlot)])) as Record<ApiWeekday, ApiSlot[]>;
}

export const overrideFromApi = (override: ApiOverride): TimeSlot[] =>
  override.unavailable ? [] : override.slots.map(slotFromApi);

export const overrideToApi = (date: string, slots: TimeSlot[], placeIds: string[]): NewOverride =>
  slots.length === 0 ? { date, unavailable: true } : { date, unavailable: false, slots: slots.map(slotToApi(placeIds)) };

/** True when any block of hours needs a place but there isn't one yet */
export const needsPlace = (slotsByDay: TimeSlot[][], placeIds: string[]) =>
  placeIds.length === 0 && slotsByDay.some((slots) => slots.length > 0);

const normaliseSlot = (slot: ApiSlot): ApiSlot => ({
  startTime: formatTime(minutesSinceMidnight(slot.startTime)),
  endTime: formatTime(minutesSinceMidnight(slot.endTime)),
  locationIds: [...slot.locationIds].sort(),
});

/** The week as the server has it, in the same form as daysToApi, so the two can be compared */
export const normaliseApiDays = (schedule: ApiSchedule): Record<ApiWeekday, ApiSlot[]> =>
  Object.fromEntries(API_WEEKDAYS.map((day) => [day, (schedule.slots[day] ?? []).map(normaliseSlot)])) as Record<
    ApiWeekday,
    ApiSlot[]
  >;

/** An override as the server has it, in the same form as overrideToApi (its reason is left out) */
export const normaliseApiOverride = (override: ApiOverride): NewOverride =>
  override.unavailable
    ? { date: override.date, unavailable: true }
    : { date: override.date, unavailable: false, slots: override.slots.map(normaliseSlot) };

/** The schedule settings the app shows */
export type ScheduleSettings = Pick<
  WeeklySchedule,
  "timeZone" | "bufferMinutes" | "dailyCapacity" | "cancellationHours" | "minimumNoticeHours"
>;

/** A server that doesn't send minimum notice yet uses its default */
const minimumNoticeOf = (schedule: ApiSchedule) => schedule.minimumNoticeHours ?? defaultSchedule.minimumNoticeHours;

/**
 * The server's settings in the app's terms. "No limit" (null) becomes `fallbackLimit`: the app always plans
 * with a daily limit, and saves it on the next sync.
 */
export const settingsFromApi = (schedule: ApiSchedule, fallbackLimit: number): ScheduleSettings => ({
  timeZone: schedule.timeZone,
  bufferMinutes: schedule.bufferMinutes,
  dailyCapacity: schedule.dailySessionLimit ?? fallbackLimit,
  cancellationHours: schedule.cancellationNoticeHours,
  minimumNoticeHours: minimumNoticeOf(schedule),
});

export const settingsToApi = (settings: ScheduleSettings): ApiScheduleSettings => ({
  timeZone: settings.timeZone,
  bufferMinutes: settings.bufferMinutes,
  dailySessionLimit: settings.dailyCapacity,
  cancellationNoticeHours: settings.cancellationHours,
  minimumNoticeHours: settings.minimumNoticeHours,
});

/** The server's settings exactly as stored, in the same form as settingsToApi, so the two can be compared */
export const normaliseApiSettings = (schedule: ApiSchedule): ApiScheduleSettings => ({
  timeZone: schedule.timeZone,
  bufferMinutes: schedule.bufferMinutes,
  dailySessionLimit: schedule.dailySessionLimit,
  cancellationNoticeHours: schedule.cancellationNoticeHours,
  minimumNoticeHours: minimumNoticeOf(schedule),
});
