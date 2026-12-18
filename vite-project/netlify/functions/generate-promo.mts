// Netlify Function: POST /api/generate-promo
// Uses Claude to write promotional copy (email subject + body + social caption)
// for one concert. Runs on the server so ANTHROPIC_API_KEY is never sent to
// the browser. Set ANTHROPIC_API_KEY in Netlify → Site configuration →
// Environment variables (scope must include Functions), and in .env.local
// for `npm run dev`.
//
// The per-attendee parts (greeting, registration link / "already checked-in"
// line) are added by the app, not the AI — so one result can be reused for
// every attendee of the same concert, and the required wording is exact.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

const ConcertInput = z.object({
  name: z.string().trim().min(1).max(200),
  genre: z.string().trim().max(60).optional(),
  date: z.string().trim().max(40).optional(),
  time: z.string().trim().max(40).optional(),
  location: z.string().trim().max(200).optional(),
  description: z.string().trim().max(1500).optional(),
  ticketPrice: z.number().min(0).max(100000).optional(),
});

const PromoOutput = z.object({
  subject: z.string(),
  body: z.string(),
  caption: z.string(),
});

export type PromoConcertInput = z.infer<typeof ConcertInput>;
export type PromoCopy = z.infer<typeof PromoOutput>;

const SYSTEM_PROMPT = `You write promotional copy for concerts listed in VibeTrack, a concert management app. The promoter sends your email to people who registered for the concert.

Write three things from the event details you are given:
- subject: an email subject line, under 70 characters, specific to this concert.
- body: the main email text, 2 short paragraphs (about 60-110 words total). Build excitement and include the date, time and venue when they are given. Start directly with the content: the app adds the "Hi <name>," greeting, the check-in / registration instructions and the sign-off itself, so do not write a greeting, a sign-off, links, or anything about registering or checking in.
- caption: a social media caption under 220 characters with 2-4 relevant hashtags.

Use only the details provided; never invent performers, prices, perks or venues. If a detail is missing, leave it out. Plain text only, no markdown.`;

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

// Served at /api/generate-promo (instead of /.netlify/functions/generate-promo)
export const config = { path: "/api/generate-promo", method: "POST" };

// The key as pasted into Netlify's dashboard can carry stray whitespace or the
// quotes from a .env file ("sk-ant-..."); .env files strip those, Netlify doesn't
const apiKey = () =>
  process.env.ANTHROPIC_API_KEY?.trim().replace(/^(["'])(.*)\1$/, "$2").trim();

export default async function generatePromo(request: Request): Promise<Response> {
  if (!apiKey()) {
    return json({ error: "The AI service isn't configured (missing ANTHROPIC_API_KEY)." }, 500);
  }

  let concert: PromoConcertInput;
  try {
    const payload = (await request.json()) as { concert?: unknown } | null;
    const parsed = ConcertInput.safeParse(payload?.concert);
    if (!parsed.success) return json({ error: "Invalid concert details." }, 400);
    concert = parsed.data;
  } catch {
    return json({ error: "Request body must be JSON." }, 400);
  }

  const details = [
    `Concert: ${concert.name}`,
    concert.genre && `Genre: ${concert.genre}`,
    concert.date && `Date: ${concert.date}`,
    concert.time && `Time: ${concert.time}`,
    concert.location && `Venue: ${concert.location}`,
    concert.ticketPrice !== undefined &&
      `Ticket price per person: ${concert.ticketPrice === 0 ? "Free" : `$${concert.ticketPrice}`}`,
    concert.description && `Description: ${concert.description}`,
  ]
    .filter(Boolean)
    .join("\n");

  const client = new Anthropic({ apiKey: apiKey() });

  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      // If a safety classifier declines, the API retries on a fallback model
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(PromoOutput) },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: `Event details:\n${details}` }],
    });

    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return json({ error: "The AI couldn't write copy for this concert. Try again." }, 502);
    }
    return json(response.parsed_output satisfies PromoCopy);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return json({ error: "The AI service is busy. Try again in a minute." }, 429);
    }
    if (error instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic auth failed — check ANTHROPIC_API_KEY");
      return json({ error: "The AI service isn't configured correctly." }, 500);
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`Anthropic API error ${error.status}:`, error.message);
      return json({ error: "The AI service had a problem. Try again." }, 502);
    }
    console.error("generate-promo failed:", error);
    return json({ error: "Couldn't reach the AI service." }, 502);
  }
}
