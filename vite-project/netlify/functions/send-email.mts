// Netlify Function: POST /api/send-email
// Sends one attendee their promotional email through a Gmail account.
//
// Env (Netlify → Site configuration → Environment variables, scope: Functions;
// and .env.local for `npm run dev`):
//   GMAIL_USER          the Gmail address emails are sent from
//   GMAIL_APP_PASSWORD  a 16-character Google "app password" for that account
//   VITE_FIREBASE_PROJECT_ID (already set for the app)
//
// Safety: the browser never sends the recipient address. It sends the
// attendee's id plus the signed-in user's Firebase ID token, and we read the
// attendee from Firestore *with that token*. Firestore checks the token and
// the security rules, so this can only email attendees that belong to the
// signed-in user — it can't be used to email arbitrary addresses.
import nodemailer from "nodemailer";
import { z } from "zod";

export const config = { path: "/api/send-email", method: "POST" };

const SendInput = z.object({
  attendeeId: z.string().regex(/^[\w-]{1,128}$/),
  subject: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(8000),
});

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

// Firebase user id from the ID token. Not verified here on purpose: Firestore
// verifies the token itself when we use it below, and its rules only let a
// user read users/{their own uid}/...
function uidFromToken(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    const uid = payload.user_id ?? payload.sub;
    return typeof uid === "string" && /^[\w-]{1,128}$/.test(uid) ? uid : null;
  } catch {
    return null;
  }
}

type FirestoreDoc = { fields?: Record<string, { stringValue?: string }> };

export default async function sendEmail(request: Request): Promise<Response> {
  const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  const projectId = process.env.FIREBASE_PROJECT_ID ?? process.env.VITE_FIREBASE_PROJECT_ID;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD || !projectId) {
    return json({ error: "Email sending isn't configured (missing GMAIL_USER / GMAIL_APP_PASSWORD)." }, 500);
  }

  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  const uid = token && uidFromToken(token);
  if (!token || !uid) return json({ error: "Please sign in again." }, 401);

  let input: z.infer<typeof SendInput>;
  try {
    const parsed = SendInput.safeParse(await request.json());
    if (!parsed.success) return json({ error: "Invalid email details." }, 400);
    input = parsed.data;
  } catch {
    return json({ error: "Request body must be JSON." }, 400);
  }

  // Look up the attendee as the signed-in user (Firestore enforces ownership)
  const docUrl =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}` +
    `/databases/(default)/documents/users/${uid}/attendees/${input.attendeeId}`;
  const docRes = await fetch(docUrl, { headers: { Authorization: `Bearer ${token}` } });
  if (docRes.status === 401 || docRes.status === 403) {
    return json({ error: "You can only email your own attendees. Try refreshing the page." }, 403);
  }
  if (docRes.status === 404) return json({ error: "That attendee no longer exists." }, 404);
  if (!docRes.ok) {
    console.error("Firestore lookup failed:", docRes.status, await docRes.text());
    return json({ error: "Couldn't look up the attendee." }, 502);
  }

  const doc = (await docRes.json()) as FirestoreDoc;
  const to = doc.fields?.email?.stringValue?.trim();
  if (!to || !z.email().safeParse(to).success) {
    return json({ error: "This attendee doesn't have a valid email address." }, 400);
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD.replace(/\s+/g, "") },
    });
    await transporter.sendMail({
      from: { name: "VibeTrack", address: GMAIL_USER },
      to,
      subject: input.subject,
      text: input.body,
    });
    return json({ sent: true, to });
  } catch (error) {
    console.error("Gmail send failed:", error);
    const authFailed =
      typeof error === "object" && error !== null && "code" in error && error.code === "EAUTH";
    return json(
      {
        error: authFailed
          ? "Gmail rejected the login. Check GMAIL_USER and GMAIL_APP_PASSWORD."
          : "Gmail couldn't send the email. Try again.",
      },
      502,
    );
  }
}
