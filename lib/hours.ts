import type { Site, WeekHours } from "../sites/types.ts";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

const label = (time: string) => {
  const [h, m] = time.split(":");
  return `${Number(h) % 12 || 12}:${m} ${Number(h) < 12 ? "AM" : "PM"}`;
};

/** Null when the site has no opening hours. */
export function openStatus({ hours, timezone }: Pick<Site, "hours" | "timezone">, now = new Date()) {
  if (!hours) return null;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  const today = DAYS.indexOf(parts.weekday);
  const time = minutes(`${parts.hour}:${parts.minute}`);
  const overnight = (day: { open: string; close: string }) => minutes(day.close) <= minutes(day.open);

  const yesterday = hours[(today + 6) % 7];
  if (yesterday && overnight(yesterday) && time < minutes(yesterday.close)) {
    return { open: true, text: `Yes, we’re open until ${label(yesterday.close)}.` };
  }
  const current = hours[today];
  if (current && time >= minutes(current.open) && (overnight(current) || time < minutes(current.close))) {
    return { open: true, text: `Yes, we’re open until ${label(current.close)}.` };
  }
  for (let ahead = 0; ahead <= 7; ahead++) {
    const day = hours[(today + ahead) % 7];
    if (!day || (ahead === 0 && time >= minutes(day.open))) continue;
    const when = ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : `on ${DAYS[(today + ahead) % 7]}`;
    return { open: false, text: `We’re closed right now. We open ${when} at ${label(day.open)}.` };
  }
  return { open: false, text: "We’re closed right now." };
}

export const weeklyHours = (hours: WeekHours) =>
  hours.map((day, i) => `${DAYS[i]}: ${day ? `${label(day.open)} to ${label(day.close)}` : "closed"}`);
