// Finds the city in a free-text concert location ("Venue, City, ST") and tells
// whether two locations are near each other (within NEARBY_MILES), using the
// bundled US city list. No API calls.
//
// Shared by the app (location suggestions) and the notify-local-fans server
// function (who counts as a nearby fan).
import { US_CITIES, type City } from "./usCities.ts";

export type { City };

// Fans of shows in one city will usually travel to shows this far away.
// 120 rather than 100 so a region holds together (LA → San Diego is 111 mi).
export const NEARBY_MILES = 120;

// Short names people type instead of the city
const ALIASES: Record<string, [string, string]> = {
  la: ["los angeles", "CA"],
  nyc: ["new york", "NY"],
  ny: ["new york", "NY"],
  sf: ["san francisco", "CA"],
  dfw: ["dallas", "TX"],
  atl: ["atlanta", "GA"],
  dc: ["washington", "DC"],
  philly: ["philadelphia", "PA"],
  vegas: ["las vegas", "NV"],
  nola: ["new orleans", "LA"],
};

const STATES: Record<string, string> = {
  alabama: "AL", alaska: "AK", arizona: "AZ", arkansas: "AR", california: "CA",
  colorado: "CO", connecticut: "CT", delaware: "DE", florida: "FL",
  georgia: "GA", hawaii: "HI", idaho: "ID", illinois: "IL", indiana: "IN",
  iowa: "IA", kansas: "KS", kentucky: "KY", louisiana: "LA", maine: "ME",
  maryland: "MD", massachusetts: "MA", michigan: "MI", minnesota: "MN",
  mississippi: "MS", missouri: "MO", montana: "MT", nebraska: "NE",
  nevada: "NV", "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM",
  "new york": "NY", "north carolina": "NC", "north dakota": "ND", ohio: "OH",
  oklahoma: "OK", oregon: "OR", pennsylvania: "PA", "rhode island": "RI",
  "south carolina": "SC", "south dakota": "SD", tennessee: "TN", texas: "TX",
  utah: "UT", vermont: "VT", virginia: "VA", washington: "WA",
  "west virginia": "WV", wisconsin: "WI", wyoming: "WY",
  "district of columbia": "DC",
};
const STATE_CODES = new Set([...Object.values(STATES)]);
const COUNTRIES = new Set(["usa", "us", "united states", "united states of america"]);

export const normalizeText = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\bst\.? (?=[a-z])/g, "saint ") // "St. Louis" = "Saint Louis"
    .replace(/[^a-z0-9, ]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ?, ?/g, ",")
    .trim();

const cityKey = (name: string) => normalizeText(name).replace(/,/g, " ");

// Normalized city name → cities with that name (biggest first)
const BY_NAME = new Map<string, City[]>();
for (const city of US_CITIES) {
  const key = cityKey(city.name);
  BY_NAME.set(key, [...(BY_NAME.get(key) ?? []), city]);
}
const NAMES = [...BY_NAME.keys()];

// "tx" / "texas" / "tx 75201" → "TX"; anything else → null
function stateOf(part: string): string | null {
  const text = part.replace(/ ?\d{5}(-\d{4})?$/, "");
  const code = text.toUpperCase();
  if (STATE_CODES.has(code)) return code;
  return STATES[text] ?? null;
}

const isStateOrCountry = (part: string) =>
  stateOf(part) !== null || COUNTRIES.has(part) || /^\d{5}(-\d{4})?$/.test(part);

// Typos between two names (a swapped pair of letters counts as one),
// giving up once it's over `max`
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], prevPrev[j - 2] + 1);
      }
      best = Math.min(best, row[j]);
    }
    if (best > max) return max + 1;
    prevPrev = prev;
    prev = row;
  }
  return prev[b.length];
}

// How many typos to forgive in a city name of this length
const typoAllowance = (name: string) => (name.length >= 9 ? 2 : name.length >= 5 ? 1 : 0);

function pick(name: string, state: string | null): City | null {
  const matches = BY_NAME.get(name);
  if (!matches) return null;
  return (state ? matches.find((c) => c.state === state) : matches[0]) ?? null;
}

// The city a location is in, or null if none is recognized.
// Handles "Venue, City, ST", "City, ST", "City", "Venue, City ST", aliases
// like "LA", and small typos ("Los Angelos").
export function findCity(location: string | undefined | null): City | null {
  if (!location) return null;
  const text = normalizeText(location);
  if (!text) return null;

  // Split "Los Angeles CA" into "Los Angeles" + "CA"
  const parts = text
    .split(",")
    .filter(Boolean)
    .flatMap((part) => {
      const m = part.match(/^(.+) ([a-z]{2})$/);
      return m && STATE_CODES.has(m[2].toUpperCase()) && !BY_NAME.has(part) ? [m[1], m[2]] : [part];
    });

  // 1. An alias in the city slot: "LA", "Venue, LA", "Venue, NYC, NY".
  //    (Not a trailing state code: "Venue, New Orleans, LA" is Louisiana.)
  const citySlot = Math.min(1, parts.length - 1);
  const alias = ALIASES[parts[citySlot]];
  if (alias && !(citySlot === parts.length - 1 && parts.length > 2)) {
    return pick(alias[0], alias[1]);
  }

  // The state is the last part that is one (and not the only part)
  const statePart = parts.length > 1 ? [...parts].reverse().find((p) => stateOf(p)) : undefined;
  const state = statePart ? stateOf(statePart) : null;

  // City candidates, last first: the city usually comes after the venue
  const candidates = parts.filter((p) => p !== statePart && !COUNTRIES.has(p)).reverse();

  // 2. Exact names (in the given state, if there is one)
  for (const part of candidates) {
    const city = pick(part, state);
    if (city) return city;
  }

  // 3. Small typos ("Los Angelos", "Pheonix")
  for (const part of candidates) {
    const max = typoAllowance(part);
    if (!max) continue;
    let best: { city: City; distance: number } | null = null;
    for (const name of NAMES) {
      const distance = editDistance(part, name, max);
      if (distance > max || (best && distance >= best.distance)) continue;
      const city = pick(name, state);
      if (city) best = { city, distance };
    }
    if (best) return best.city;
  }

  return null;
}

export function milesBetween(a: City, b: City): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

export const cityLabel = (city: City) => `${city.name}, ${city.state}`;

// For a location whose city isn't in the list: its last non-state part
function rawCity(location: string): string | null {
  const parts = normalizeText(location).split(",").filter(Boolean);
  const places = parts.filter((p) => !isStateOrCountry(p));
  const city = places.length > 1 ? places[places.length - 1] : places[0];
  return city && !/\b(tba|tbd|unknown)\b/.test(city) ? city : null;
}

// Are two concert locations within NEARBY_MILES of each other?
// Cities not in the list only match a location with the same city name.
export function isNearby(a: string | undefined | null, b: string | undefined | null): boolean {
  if (!a || !b) return false;
  const cityA = findCity(a);
  const cityB = findCity(b);
  if (cityA && cityB) return milesBetween(cityA, cityB) <= NEARBY_MILES;
  if (cityA || cityB) return false;
  const rawA = rawCity(a);
  return rawA !== null && rawA === rawCity(b);
}

// Readable place name for messages: the recognized city, else the raw text
export function placeLabel(location: string): string | null {
  const city = findCity(location);
  if (city) return cityLabel(city);
  const raw = rawCity(location);
  return raw ? raw.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : null;
}

// Cities to suggest while typing: names starting with the query first, then
// names with a later word starting with it ("angeles" → Los Angeles).
// Bigger cities come first within each group.
export function suggestCities(query: string, limit = 6): City[] {
  const q = cityKey(query);
  if (q.length < 2) return [];
  const starts: City[] = [];
  const words: City[] = [];
  for (const city of US_CITIES) {
    const name = cityKey(city.name);
    if (name.startsWith(q)) starts.push(city);
    else if (name.includes(` ${q}`)) words.push(city);
    if (starts.length >= limit) break;
  }
  return [...starts, ...words].slice(0, limit);
}
