// Netlify Function: POST /api/notify-local-fans
// Emails "nearby local fans" about upcoming concerts. A nearby local fan is an
// attendee who is registered as a "Local" fan for any of the organizer's
// concerts (past or upcoming: being local doesn't depend on the date), when
// that concert is within NEARBY_MILES of the upcoming one. Each attendee
// record is one registration, and each gets its own email.
//
// Two ways to call it (body JSON):
//   { concertId, trigger: "new" | "updated" }
//       A concert was created or its details changed: email every nearby
//       local fan about it.
//   { attendeeId }
//       An attendee was added or changed: if they're now a nearby local fan
//       of any upcoming concerts, email them about each one.
// Both also take { today: "YYYY-MM-DD" } (the organizer's local date) and an
// optional { appUrl } for the email's call to action.
//
// There are no duplicate checks on purpose: when a concert's details change,
// or an attendee becomes eligible, they get the up-to-date email.
//
// Env: GMAIL_USER, GMAIL_APP_PASSWORD, VITE_FIREBASE_PROJECT_ID (same as
// send-email.mts).
//
// Safety: the browser only sends ids. Concerts and recipients are read from
// Firestore *with the signed-in user's ID token*, so this can only email the
// organizer's own attendees, never addresses supplied by the browser.
import nodemailer from "nodemailer";
import { z } from "zod";

import { NEARBY_MILES, isNearby, placeLabel } from "../../src/lib/localArea.ts";

export const config = { path: "/api/notify-local-fans", method: "POST" };

const docIdSchema = z.string().regex(/^[\w-]{1,128}$/);
const common = {
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  appUrl: z.url().max(300).optional(),
};
const NotifyInput = z.union([
  z.object({ ...common, concertId: docIdSchema, trigger: z.enum(["new", "updated"]) }),
  z.object({ ...common, attendeeId: docIdSchema }),
]);

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

// Firebase user id from the ID token. Not verified here on purpose: Firestore
// verifies the token itself on every request below.
function uidFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    const uid = payload.user_id ?? payload.sub;
    return typeof uid === "string" && /^[\w-]{1,128}$/.test(uid) ? uid : null;
  } catch {
    return null;
  }
}

// --- Firestore REST helpers -------------------------------------------------

type FirestoreValue = {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
};
type FirestoreDoc = { name: string; fields?: Record<string, FirestoreValue> };

class FirestoreError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function firestore(projectId: string, token: string) {
  const base =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents`;
  const headers = { Authorization: `Bearer ${token}` };

  return {
    // Every document in a collection (follows pagination)
    async list(path: string): Promise<FirestoreDoc[]> {
      const docs: FirestoreDoc[] = [];
      let pageToken = "";
      do {
        const params = new URLSearchParams({ pageSize: "300" });
        if (pageToken) params.set("pageToken", pageToken);
        const res = await fetch(`${base}/${path}?${params}`, { headers });
        if (!res.ok) throw new FirestoreError(res.status, await res.text());
        const data = (await res.json()) as { documents?: FirestoreDoc[]; nextPageToken?: string };
        docs.push(...(data.documents ?? []));
        pageToken = data.nextPageToken ?? "";
      } while (pageToken);
      return docs;
    },

    async get(path: string): Promise<FirestoreDoc | null> {
      const res = await fetch(`${base}/${path}`, { headers });
      if (res.status === 404) return null;
      if (!res.ok) throw new FirestoreError(res.status, await res.text());
      return (await res.json()) as FirestoreDoc;
    },
  };
}

const str = (doc: FirestoreDoc, key: string) => doc.fields?.[key]?.stringValue ?? "";
const num = (doc: FirestoreDoc, key: string): number | undefined => {
  const value = doc.fields?.[key];
  if (value?.integerValue !== undefined) return Number(value.integerValue);
  return value?.doubleValue;
};
const docId = (doc: FirestoreDoc) => doc.name.split("/").pop() ?? "";

type StoredConcert = {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
  description: string;
  genre: string;
  ticketPrice?: number;
  url: string;
};

const toConcert = (doc: FirestoreDoc): StoredConcert => ({
  id: docId(doc),
  name: str(doc, "name"),
  date: str(doc, "date"),
  time: str(doc, "time"),
  location: str(doc, "location"),
  description: str(doc, "description"),
  genre: str(doc, "genre"),
  ticketPrice: num(doc, "ticketPrice"),
  url: str(doc, "url"),
});

// The concert a Local attendee is registered for (past or upcoming), or null
// if they're not Local or their concert is gone.
function localConcertOf(
  attendee: FirestoreDoc,
  concertsById: Map<string, StoredConcert>,
): StoredConcert | null {
  if (str(attendee, "fanOrigin") !== "Local") return null;
  // Older attendees may not have a concertId: match those by name + date + time
  const concertId = str(attendee, "concertId");
  if (concertId) return concertsById.get(concertId) ?? null;
  return (
    [...concertsById.values()].find(
      (c) =>
        c.name === str(attendee, "concertName") &&
        c.date === str(attendee, "concertDate") &&
        c.time === str(attendee, "concertTime"),
    ) ?? null
  );
}

const validEmail = (email: string) => !!email && z.email().safeParse(email).success;

// --- Email ------------------------------------------------------------------

function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatTime(time: string) {
  if (!time) return "Time TBA";
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

// Who an email goes to, and the concert they're a local fan of
type Recipient = { email: string; name: string; theirConcert: string; theirsIsPast: boolean };

const recipientFor = (
  attendee: FirestoreDoc,
  email: string,
  theirs: StoredConcert,
  today: string,
): Recipient => ({
  email,
  name: str(attendee, "name"),
  theirConcert: theirs.name,
  theirsIsPast: theirs.date < today,
});

function buildEmail(
  concert: StoredConcert,
  recipient: Recipient,
  updated: boolean,
  appUrl?: string,
) {
  const firstName = recipient.name.trim().split(/\s+/)[0] || "there";
  const place = placeLabel(concert.location) ?? concert.location;
  const price =
    concert.ticketPrice === undefined || Number.isNaN(concert.ticketPrice)
      ? null
      : concert.ticketPrice === 0
        ? "Free"
        : concert.ticketPrice.toLocaleString("en-US", { style: "currency", currency: "USD" });

  const details = [
    `Event: ${concert.name}`,
    `Date: ${formatDate(concert.date)}`,
    `Time: ${formatTime(concert.time)}`,
    `Location: ${concert.location}`,
    concert.genre ? `Genre: ${concert.genre}` : null,
    price ? `Tickets: ${price}` : null,
  ].filter(Boolean);

  const callToAction = concert.url
    ? `Get your tickets here: ${concert.url}`
    : appUrl
      ? `Want in? Reply to this email to save your spot, or find out more at ${appUrl}`
      : "Want in? Reply to this email and we'll save you a spot.";

  const intro = updated
    ? `Heads up: the details for ${concert.name} have changed. Here's the latest, and we'd still love to see you there.`
    : recipient.theirsIsPast
      ? `Thanks for coming out to ${recipient.theirConcert}! We've got another show coming up near you, and we'd love to see you there.`
      : `You're on the list for ${recipient.theirConcert}, and we've got another show coming up near you that we think you'll love.`;

  return {
    subject: updated
      ? `Updated: ${concert.name} on ${formatDate(concert.date)}`
      : `Coming up near ${place}: ${concert.name} on ${formatDate(concert.date)}`,
    text: [
      `Hi ${firstName},`,
      intro,
      details.join("\n"),
      concert.description ? `About the show:\n${concert.description}` : null,
      callToAction,
      "See you there!\nThe VibeTrack Team",
      "You're getting this because you're a local fan of one of our events near this one.",
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}

// --- Handler ----------------------------------------------------------------

export default async function notifyLocalFans(request: Request): Promise<Response> {
  const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  const projectId = process.env.FIREBASE_PROJECT_ID ?? process.env.VITE_FIREBASE_PROJECT_ID;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !projectId) {
    return json({ error: "Email sending isn't configured (missing GMAIL_USER / GMAIL_APP_PASSWORD)." }, 500);
  }

  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const uid = token && uidFromToken(token);
  if (!token || !uid) return json({ error: "Please sign in again." }, 401);

  let input: z.infer<typeof NotifyInput>;
  try {
    const parsed = NotifyInput.safeParse(await request.json());
    if (!parsed.success) return json({ error: "Invalid notification request." }, 400);
    input = parsed.data;
  } catch {
    return json({ error: "Request body must be JSON." }, 400);
  }
  const { today } = input;

  const db = firestore(projectId, token);
  const userPath = `users/${uid}`;

  try {
    const concerts = (await db.list(`${userPath}/concerts`)).map(toConcert);
    const concertsById = new Map(concerts.map((c) => [c.id, c]));

    // What to send: (concert, recipient) pairs
    const emails: { concert: StoredConcert; recipient: Recipient }[] = [];
    let place: string | null = null;
    let updated = false;

    if ("concertId" in input) {
      // A concert was created or changed: every nearby local fan
      const concert = concerts.find((c) => c.id === input.concertId);
      if (!concert) return json({ error: "That concert no longer exists." }, 404);
      if (concert.date < today) {
        return json({ sent: 0, reason: "past-event", message: "This concert has already happened." });
      }
      place = placeLabel(concert.location);
      if (!place) {
        return json({
          sent: 0,
          reason: "no-area",
          message: "Couldn't tell which city this concert is in. Add the city to its location.",
        });
      }
      updated = input.trigger === "updated";

      for (const attendee of await db.list(`${userPath}/attendees`)) {
        const theirs = localConcertOf(attendee, concertsById);
        // Skip people registered for this very concert: they're already going
        if (!theirs || theirs.id === concert.id) continue;
        if (!isNearby(theirs.location, concert.location)) continue;
        const email = str(attendee, "email").trim();
        if (!validEmail(email)) continue;
        emails.push({ concert, recipient: recipientFor(attendee, email, theirs, today) });
      }

      if (emails.length === 0) {
        return json({
          sent: 0,
          area: place,
          reason: "no-local-fans",
          message: `No local attendees within ${NEARBY_MILES} miles of ${place} yet.`,
        });
      }
    } else {
      // An attendee was added or changed: every upcoming concert near where they live
      const attendee = await db.get(`${userPath}/attendees/${input.attendeeId}`);
      if (!attendee) return json({ error: "That attendee no longer exists." }, 404);

      const theirs = localConcertOf(attendee, concertsById);
      const email = str(attendee, "email").trim();
      if (!theirs || !validEmail(email)) {
        return json({ sent: 0, reason: "not-eligible" });
      }
      place = placeLabel(theirs.location);

      const recipient = recipientFor(attendee, email, theirs, today);
      for (const concert of concerts) {
        if (
          concert.id !== theirs.id &&
          concert.date >= today &&
          isNearby(theirs.location, concert.location)
        ) {
          emails.push({ concert, recipient });
        }
      }
      if (emails.length === 0) {
        return json({ sent: 0, area: place, reason: "no-upcoming-concerts" });
      }
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD.replace(/\s+/g, "") },
    });

    let failed = 0;
    let authFailed = false;
    for (const { concert, recipient } of emails) {
      if (authFailed) {
        failed++;
        continue;
      }
      try {
        const message = buildEmail(concert, recipient, updated, input.appUrl);
        await transporter.sendMail({
          from: { name: "VibeTrack", address: GMAIL_USER },
          to: recipient.email,
          subject: message.subject,
          text: message.text,
        });
      } catch (error) {
        console.error(`Gmail send to ${recipient.email} failed:`, error);
        failed++;
        // Bad credentials fail every send the same way: stop trying
        authFailed =
          typeof error === "object" && error !== null && "code" in error && error.code === "EAUTH";
      }
    }

    const sent = emails.length - failed;
    return json(
      {
        sent,
        failed,
        area: place,
        concerts: [...new Set(emails.map((e) => e.concert.name))],
        ...(failed && {
          error: authFailed
            ? "Gmail rejected the login. Check GMAIL_USER and GMAIL_APP_PASSWORD."
            : `${failed} email${failed === 1 ? "" : "s"} couldn't be sent.`,
        }),
      },
      sent === 0 && failed ? 502 : 200,
    );
  } catch (error) {
    if (error instanceof FirestoreError && (error.status === 401 || error.status === 403)) {
      console.error("Firestore refused access:", error.message);
      return json({ error: "The database refused access. Refresh the page and try again." }, 403);
    }
    console.error("notify-local-fans failed:", error);
    return json({ error: "Couldn't send the local fan notifications." }, 502);
  }
}
