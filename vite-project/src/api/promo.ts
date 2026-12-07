// Promotional email + social caption for attendees.
// The AI part (subject, body, caption) comes from our server function
// /api/generate-promo; the per-attendee parts (greeting, registration link or
// "already checked-in" message) are added here so the wording is exact.
import type { Attendee } from "../assets/components/AttendeeForm";
import type { Concert } from "../types/concert";
import { formatDate, formatTime } from "../types/concert";
import { auth } from "../firebase/config";

export type PromoCopy = { subject: string; body: string; caption: string };

type PromoConcertInput = {
  name: string;
  genre?: string;
  date?: string;
  time?: string;
  location?: string;
  description?: string;
  ticketPrice?: number;
};

export const ALREADY_CHECKED_IN_MESSAGE =
  "You don't have to do anything, you are already checked-in.";

// Concert details for the AI: prefer the full concert (venue, price, description)
// when the attendee's concert matches one in the app, else use what the attendee has.
export function promoConcertFor(attendee: Attendee, concerts: Concert[]): PromoConcertInput {
  const name = attendee.concertName.trim().toLowerCase();
  const match = concerts.find((c) => c.name.trim().toLowerCase() === name);
  const date = match?.date || attendee.concertDate;
  const time = match?.time || attendee.concertTime;
  return {
    name: match?.name ?? attendee.concertName,
    genre: match?.genre || attendee.concertType || undefined,
    date: date ? formatDate(date) : undefined,
    time: time ? formatTime(time) : undefined,
    location: match?.location || undefined,
    description: match?.description || undefined,
    ticketPrice: match?.ticketPrice,
  };
}

// Same concert → same AI copy, so attendees of one concert don't each cost a call
const cache = new Map<string, Promise<PromoCopy>>();

export function generatePromo(
  concert: PromoConcertInput,
  { refresh = false } = {},
): Promise<PromoCopy> {
  const key = JSON.stringify(concert);
  const cached = cache.get(key);
  if (cached && !refresh) return cached;

  const request = (async () => {
    const res = await fetch("/api/generate-promo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ concert }),
    });
    const data = (await res.json().catch(() => null)) as
      | (PromoCopy & { error?: string })
      | null;
    if (!res.ok || !data || data.error) {
      throw new Error(data?.error ?? `The AI service returned an error (${res.status}).`);
    }
    return { subject: data.subject, body: data.body, caption: data.caption };
  })();

  cache.set(key, request);
  request.catch(() => cache.delete(key)); // don't keep failures
  return request;
}

// Link an attendee uses to register / check in. Set VITE_APP_URL to the
// deployed site so links in emails sent from localhost still work.
export function registrationLink(attendee: Attendee): string {
  const base = (import.meta.env.VITE_APP_URL as string | undefined) || window.location.origin;
  // Points at the attendee's record: users/{org}/attendees/{checkin}. Opening it
  // shows the attendee check-in screen (see src/main.tsx).
  const org = auth.currentUser?.uid ?? "";
  const params = new URLSearchParams({ checkin: attendee.id, org });
  return `${base.replace(/\/$/, "")}/?${params}`;
}

// The full email for one attendee
export function buildAttendeeEmail(attendee: Attendee, promo: PromoCopy) {
  const firstName = attendee.name.trim().split(/\s+/)[0] || "there";
  const nextStep = attendee.checkedIn
    ? ALREADY_CHECKED_IN_MESSAGE
    : `Haven't checked in yet? Check in here: ${registrationLink(attendee)}\nYour registration ID: ${attendee.registrationId}`;

  return {
    subject: promo.subject,
    body: `Hi ${firstName},\n\n${promo.body.trim()}\n\n${nextStep}\n\nSee you there!\nThe VibeTrack Team`,
  };
}

// Send the email for real through /api/send-email (Gmail). We pass the
// attendee's id, not their address — the server looks the address up as the
// signed-in user, so it can only email that user's own attendees.
export async function sendPromoEmail(attendee: Attendee, subject: string, body: string) {
  const user = auth.currentUser;
  if (!user) throw new Error("You're not signed in. Refresh the page and try again.");
  const token = await user.getIdToken();

  const res = await fetch("/api/send-email", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ attendeeId: attendee.id, subject, body }),
  });
  const data = (await res.json().catch(() => null)) as { sent?: boolean; to?: string; error?: string } | null;
  if (!res.ok || !data?.sent) {
    throw new Error(data?.error ?? `Couldn't send the email (${res.status}).`);
  }
  return data.to ?? attendee.email;
}

export const mailtoHref =(to: string, subject: string, body: string) =>
  `mailto:${to.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
