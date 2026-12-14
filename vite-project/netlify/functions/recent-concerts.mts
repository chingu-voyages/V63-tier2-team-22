// Netlify Function: GET /api/recent-concerts
// Real-world concerts from the last 30 days, for the Event History page.
//
// Built so an outside outage never breaks the page:
//   1. A saved copy under FRESH_MS old?  Serve it (no outside calls).
//   2. Otherwise ask setlist.fm.          Works → save it and serve it.
//   3. setlist.fm down? Ask MusicBrainz.  Works → save it and serve it.
//   4. Both down? Serve the last saved copy, however old (marked stale).
//   5. Nothing saved at all? Serve an empty list with source: null; the page
//      then shows only the organizer's own events and a short note.
//
// The saved copy lives in Netlify Blobs (survives deploys and outages). On
// top of that, responses carry Netlify CDN cache headers, so most visitors
// get a cached answer without the function even running. Under `npm run dev`
// there is no Blobs environment, so the copy is saved to a local file instead.
//
// Env: SETLISTFM_API_KEY (server-only; get one at https://www.setlist.fm/settings/api).
// Without it, step 2 is skipped and MusicBrainz is used.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { getStore } from "@netlify/blobs";

import type { Concert } from "../../src/types/concert.ts";

export const config = { path: "/api/recent-concerts", method: "GET" };

const DAYS = 30; // how far back to look
const FRESH_MS = 6 * 60 * 60 * 1000; // step 1: a copy this new is served as-is
// setlist.fm's terms only allow keeping its data "for short periods", so an
// old setlist.fm copy is only used as a fallback (step 4) for this long
const SETLIST_MAX_STALE_MS = 7 * 24 * 60 * 60 * 1000;
// Netlify stops a function after 10s: stop starting new requests after this
const TIME_BUDGET_MS = 6_000;
const USER_AGENT = "VibeTrack/1.0 (Chingu Voyage team project)";

type Source = "setlist.fm" | "musicbrainz";

type Saved = {
  source: Source;
  fetchedAt: number;
  concerts: Concert[];
  // setlist.fm can only be searched one date at a time, so each day's results
  // are kept and only missing / recent days are re-fetched on a refresh
  setlistDays?: Record<string, { fetchedAt: number; concerts: Concert[] }>;
  complete?: boolean; // false = some setlist.fm days still to fetch
};

type ResponseBody = {
  concerts: Concert[];
  source: Source | null;
  fetchedAt: number | null;
  stale: boolean;
};

// --- Saved copy: Netlify Blobs, or a local file under `npm run dev` --------

const BLOB_KEY = "recent-concerts-v1";
const LOCAL_FILE = path.join(process.cwd(), "node_modules", ".cache", "vibetrack", `${BLOB_KEY}.json`);

function blobStore() {
  try {
    return getStore("event-history");
  } catch (error) {
    if (error instanceof Error && error.name === "MissingBlobsEnvironmentError") return null;
    throw error;
  }
}

async function loadSaved(): Promise<Saved | null> {
  try {
    const store = blobStore();
    if (store) return ((await store.get(BLOB_KEY, { type: "json" })) as Saved | null) ?? null;
    return JSON.parse(await readFile(LOCAL_FILE, "utf8")) as Saved;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Couldn't read the saved concert list:", error);
    }
    return null;
  }
}

async function save(saved: Saved) {
  try {
    const store = blobStore();
    if (store) {
      await store.setJSON(BLOB_KEY, saved);
    } else {
      await mkdir(path.dirname(LOCAL_FILE), { recursive: true });
      await writeFile(LOCAL_FILE, JSON.stringify(saved));
    }
  } catch (error) {
    // Still serve what we fetched; it just won't be there next time
    console.error("Couldn't save the concert list:", error);
  }
}

// --- Dates --------------------------------------------------------------------

const pad = (n: number) => String(n).padStart(2, "0");
const isoDate = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

// The last DAYS days, newest first, not including today
function pastDays(): string[] {
  const days: string[] = [];
  const d = new Date();
  for (let i = 1; i <= DAYS; i++) {
    d.setUTCDate(d.getUTCDate() - 1);
    days.push(isoDate(d));
  }
  return days;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

class SourceDown extends Error {}
// setlist.fm said "429 Too Many Requests": it's up, we just need to slow down
class RateLimited extends SourceDown {}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Gap between setlist.fm requests. Their docs don't give a number; 0.6s got
// 429s, so stay at about one request per second.
const SETLIST_GAP_MS = 1_100;

// --- Step 2: setlist.fm -------------------------------------------------------

type SLSetlist = {
  id: string;
  eventDate?: string; // "dd-MM-yyyy"
  url?: string;
  artist?: { name?: string };
  venue?: { name?: string; city?: { name?: string; stateCode?: string; country?: { code?: string } } };
  tour?: { name?: string };
};

function fromSetlist(s: SLSetlist): Concert | null {
  const [dd, mm, yyyy] = (s.eventDate ?? "").split("-");
  const artist = s.artist?.name?.trim();
  if (!yyyy || !artist) return null;
  const city = s.venue?.city;
  return {
    id: `sl-${s.id}`,
    source: "live",
    name: artist,
    artist,
    date: `${yyyy}-${mm}-${dd}`,
    time: "",
    location:
      [s.venue?.name, city?.name, city?.stateCode].filter(Boolean).join(", ") || "Venue unknown",
    description: s.tour?.name ?? "",
    expectedAttendance: 0,
    url: s.url, // setlist.fm requires linking back to this page
  };
}

// One day of US concerts from setlist.fm
async function setlistDay(day: string, apiKey: string): Promise<Concert[]> {
  const [yyyy, mm, dd] = day.split("-");
  const params = new URLSearchParams({ date: `${dd}-${mm}-${yyyy}`, countryCode: "US", p: "1" });
  let res: Response;
  try {
    res = await fetch(`https://api.setlist.fm/rest/1.0/search/setlists?${params}`, {
      headers: { "x-api-key": apiKey, Accept: "application/json", "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(3_000),
    });
  } catch (error) {
    throw new SourceDown(`setlist.fm unreachable: ${error}`);
  }
  if (res.status === 404) return []; // no concerts that day
  if (res.status === 429) throw new RateLimited("setlist.fm rate limit (429)");
  if (!res.ok) throw new SourceDown(`setlist.fm returned ${res.status}`);
  const data = (await res.json()) as { setlist?: SLSetlist[] };
  return (data.setlist ?? []).map(fromSetlist).filter((c): c is Concert => c !== null);
}

// Refresh from setlist.fm, re-using the days we already have. Throws
// SourceDown if setlist.fm can't be reached at all.
async function fromSetlistFm(apiKey: string, saved: Saved | null, deadline: number): Promise<Saved> {
  const now = Date.now();
  const days = pastDays();
  const previous = saved?.source === "setlist.fm" ? (saved.setlistDays ?? {}) : {};
  const setlistDays: NonNullable<Saved["setlistDays"]> = {};
  for (const day of days) if (previous[day]) setlistDays[day] = previous[day];

  // Missing days, plus the last few days again (setlists get added after the show)
  const toFetch = days.filter(
    (day, i) => !setlistDays[day] || (i < 4 && now - setlistDays[day].fetchedAt > FRESH_MS),
  );

  let fetched = 0;
  let complete = true;
  for (const day of toFetch) {
    if (Date.now() > deadline) {
      complete = false; // finish on the next request
      break;
    }
    try {
      setlistDays[day] = { fetchedAt: Date.now(), concerts: await setlistDay(day, apiKey) };
      fetched++;
    } catch (error) {
      // Rate limited: setlist.fm is fine, so keep its days and carry on next time.
      const throttled = error instanceof RateLimited && Object.keys(setlistDays).length > 0;
      // Down from the first request: let MusicBrainz try (and keep the old
      // copy's age honest). Down part-way: keep what we got.
      if (fetched === 0 && !throttled) throw error;
      console.info(`setlist.fm paused after ${fetched} day(s): ${messageOf(error)}. Continuing next time.`);
      complete = false;
      break;
    }
    if (day !== toFetch[toFetch.length - 1]) await wait(SETLIST_GAP_MS);
  }

  // Same artist at the same venue on the same day → one entry
  const byKey = new Map<string, Concert>();
  for (const day of days) {
    for (const c of setlistDays[day]?.concerts ?? []) {
      byKey.set(`${c.artist}|${c.location}|${c.date}`.toLowerCase(), c);
    }
  }
  return {
    source: "setlist.fm",
    fetchedAt: now,
    concerts: [...byKey.values()],
    setlistDays,
    complete,
  };
}

// --- Step 3: MusicBrainz ------------------------------------------------------

type MBRelation = {
  type: string;
  artist?: { name: string };
  place?: { name: string };
  area?: { name: string };
};
type MBEvent = {
  id: string;
  name: string;
  time?: string;
  cancelled?: boolean;
  "life-span"?: { begin?: string };
  relations?: MBRelation[];
};

function fromMusicBrainz(e: MBEvent): Concert | null {
  const date = e["life-span"]?.begin;
  if (!date || date.length !== 10 || e.cancelled) return null;
  const rels = e.relations ?? [];
  const performers = rels.filter((r) => r.artist);
  const main =
    performers.find((r) => r.type === "main performer" || r.type === "headliner") ??
    performers.find((r) => r.type !== "support act");
  const artist = main?.artist?.name;
  const support = performers
    .filter((r) => r !== main && r.type === "support act")
    .map((r) => r.artist!.name);
  const place = rels.find((r) => r.place)?.place;
  // City: from a "held in" area, or from tour names like "The Unraveled Tour: Toronto"
  const tourCity = e.name.includes(": ") ? e.name.split(": ").pop() : undefined;
  const city = rels.find((r) => r.area)?.area?.name ?? tourCity;

  // "Barry Manilow at Westgate" → "Barry Manilow"; "Tour: Toronto" → "Artist: Tour"
  let title = e.name;
  if (/ at /i.test(title)) title = artist ?? title.split(/ at /i)[0];
  else {
    const tour = title.split(": ")[0];
    title = artist && !tour.toLowerCase().includes(artist.toLowerCase()) ? `${artist}: ${tour}` : tour;
  }

  return {
    id: `mb-${e.id}`,
    source: "live",
    name: title,
    artist,
    date,
    time: e.time?.slice(0, 5) ?? "",
    location: [place?.name, city].filter(Boolean).join(", ") || "Venue unknown",
    description: support.length ? `with ${support.join(", ")}` : "",
    expectedAttendance: 0,
    url: `https://musicbrainz.org/event/${e.id}`,
  };
}

async function fromMusicBrainzApi(deadline: number): Promise<Saved> {
  const days = pastDays();
  const query = `type:Concert AND begin:[${days[days.length - 1]} TO ${days[0]}]`;
  const url = `https://musicbrainz.org/ws/2/event?fmt=json&limit=100&query=${encodeURIComponent(query)}`;
  let res: Response;
  try {
    res = await fetch(url, {
      // MusicBrainz asks servers to identify themselves
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(Math.min(3_000, Math.max(1_000, deadline - Date.now()))),
    });
  } catch (error) {
    throw new SourceDown(`MusicBrainz unreachable: ${error}`);
  }
  if (!res.ok) throw new SourceDown(`MusicBrainz returned ${res.status}`);
  const data = (await res.json()) as { events?: MBEvent[] };
  const concerts = (data.events ?? []).map(fromMusicBrainz).filter((c): c is Concert => c !== null);
  return { source: "musicbrainz", fetchedAt: Date.now(), concerts, complete: true };
}

// --- Handler ------------------------------------------------------------------

function respond(body: ResponseBody, cdnSeconds: number) {
  return Response.json(body, {
    headers: {
      // Netlify's CDN keeps this answer for cdnSeconds and shares it across
      // edge nodes ("durable"); while refreshing it keeps serving the old one
      "Netlify-CDN-Cache-Control": `public, durable, max-age=${cdnSeconds}, stale-while-revalidate=86400`,
      // Browsers always ask the CDN (which is fast) instead of caching themselves
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

type Answer = [body: ResponseBody, cdnSeconds: number];

const serve = (saved: Saved, stale: boolean, cdnSeconds: number): Answer => [
  { concerts: saved.concerts, source: saved.source, fetchedAt: saved.fetchedAt, stale },
  cdnSeconds,
];

// One refresh at a time: requests that arrive while one is running wait for
// it and share its answer, instead of each firing their own setlist.fm calls
// (which would double the request rate and get rate limited)
let inFlight: Promise<Answer> | null = null;

export default async function recentConcerts(): Promise<Response> {
  inFlight ??= findConcerts().finally(() => {
    inFlight = null;
  });
  const [body, cdnSeconds] = await inFlight;
  return respond(body, cdnSeconds);
}

async function findConcerts(): Promise<Answer> {
  const deadline = Date.now() + TIME_BUDGET_MS;
  const saved = await loadSaved();
  const age = saved ? Date.now() - saved.fetchedAt : Infinity;

  // 1. Fresh enough: serve the saved copy
  if (saved && age < FRESH_MS && saved.complete !== false) {
    return serve(saved, false, Math.min(3600, Math.floor((FRESH_MS - age) / 1000)));
  }

  // 2. setlist.fm
  const apiKey = process.env.SETLISTFM_API_KEY?.trim();
  if (apiKey) {
    try {
      const result = await fromSetlistFm(apiKey, saved, deadline);
      await save(result);
      // Still filling in days: let the next visitor's request continue soon
      return serve(result, false, result.complete === false ? 60 : 3600);
    } catch (error) {
      console.warn(`setlist.fm unavailable (${messageOf(error)}), trying MusicBrainz.`);
    }
  } else {
    console.warn("SETLISTFM_API_KEY isn't set; using MusicBrainz.");
  }

  // 3. MusicBrainz
  try {
    const result = await fromMusicBrainzApi(deadline);
    // An empty answer is treated like an outage, so it never replaces a good copy
    if (result.concerts.length === 0) throw new SourceDown("MusicBrainz returned no concerts");
    await save(result);
    return serve(result, false, 3600);
  } catch (error) {
    console.warn(`MusicBrainz unavailable (${messageOf(error)}).`);
  }

  // 4. Both down: the last saved copy, however old (within setlist.fm's terms)
  if (saved && (saved.source !== "setlist.fm" || age < SETLIST_MAX_STALE_MS)) {
    return serve(saved, true, 300);
  }

  // 5. Nothing at all: the page shows the organizer's own events only
  return [{ concerts: [], source: null, fetchedAt: null, stale: true }, 60];
}
