// Emails local attendees (of any concert, past or upcoming) about upcoming
// concerts near them, through
// /api/notify-local-fans. The server picks the recipients from the organizer's
// own attendees and concerts in Firestore; we only send ids.
//
// Sent when:
//   - a concert is created, or its emailed details change → its nearby local fans
//   - an attendee is added or changed → that attendee, for upcoming concerts near them
import { auth } from "../firebase/config";
import { todayISO } from "../types/concert";

export type NotifyResult = {
  sent: number;
  failed?: number;
  area?: string | null;
  concerts?: string[];
  reason?: "past-event" | "no-area" | "no-local-fans" | "not-eligible" | "no-upcoming-concerts";
  message?: string;
  error?: string;
};

async function callNotify(payload: object): Promise<NotifyResult> {
  const user = auth.currentUser;
  if (!user) throw new Error("You're not signed in. Refresh the page and try again.");
  const token = await user.getIdToken();

  const appUrl = (import.meta.env.VITE_APP_URL as string | undefined) || undefined;
  const res = await fetch("/api/notify-local-fans", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ today: todayISO(), appUrl, ...payload }),
  });

  const data = (await res.json().catch(() => null)) as NotifyResult | null;
  if (!data) throw new Error(`Couldn't notify local fans (${res.status}).`);
  if (!res.ok && data.sent === undefined) {
    throw new Error(data.error ?? `Couldn't notify local fans (${res.status}).`);
  }
  return data;
}

// A concert was created ("new") or its details changed ("updated")
export const notifyAboutConcert = (concertId: string, trigger: "new" | "updated") =>
  callNotify({ concertId, trigger });

// An attendee was added or changed
export const notifyAttendee = (attendeeId: string) => callNotify({ attendeeId });

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// One line for the organizer after a concert is saved
export function describeConcertResult(
  concertName: string,
  trigger: "new" | "updated",
  result: NotifyResult,
): string {
  if (result.sent > 0) {
    const where = result.area ? ` near ${result.area}` : "";
    const what = trigger === "updated" ? `the changes to ${concertName}` : concertName;
    const failed = result.failed ? ` ${result.error ?? ""}` : "";
    return `Emailed ${plural(result.sent, "local attendee")}${where} about ${what}.${failed}`;
  }
  return result.error ?? result.message ?? "No local fans to notify.";
}

// One line for the organizer after an attendee is saved, or null if there's
// nothing worth saying (they aren't a nearby local fan of anything)
export function describeAttendeeResult(attendeeName: string, result: NotifyResult): string | null {
  if (result.sent > 0) {
    const shows = result.concerts?.length ? `: ${result.concerts.join(", ")}` : "";
    const failed = result.failed ? ` ${result.error ?? ""}` : "";
    return `Emailed ${attendeeName} about ${plural(result.sent, "upcoming concert")} near them${shows}.${failed}`;
  }
  return result.error ?? null;
}
