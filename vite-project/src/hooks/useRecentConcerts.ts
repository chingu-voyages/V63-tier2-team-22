import { useEffect, useState } from "react";

import type { Concert } from "../types/concert";

// Real-world concerts from the last 30 days, from our /api/recent-concerts
// function. The function picks the source (setlist.fm, then MusicBrainz, then
// its last saved copy), so this never talks to those services directly.

export type RecentSource = "setlist.fm" | "musicbrainz";

export type RecentConcerts = {
  concerts: Concert[];
  // loading: waiting for the answer
  // ready: got a list (maybe an older saved one: see `stale`)
  // unavailable: no outside concerts right now; show the user's own events only
  status: "loading" | "ready" | "unavailable";
  source: RecentSource | null;
  fetchedAt: number | null; // when the list was fetched from the source
  stale: boolean; // true = an older saved copy, because the sources are down
};

type ApiBody = {
  concerts?: Concert[];
  source?: RecentSource | null;
  fetchedAt?: number | null;
  stale?: boolean;
};

const UNAVAILABLE: RecentConcerts = {
  concerts: [],
  status: "unavailable",
  source: null,
  fetchedAt: null,
  stale: true,
};

// One request per page load, shared by every component that asks
let request: Promise<RecentConcerts> | null = null;

function load(): Promise<RecentConcerts> {
  request ??= fetch("/api/recent-concerts")
    .then((res) => (res.ok ? (res.json() as Promise<ApiBody>) : null))
    .then((body): RecentConcerts => {
      if (!body?.source || !body.concerts?.length) return UNAVAILABLE;
      return {
        concerts: body.concerts,
        status: "ready",
        source: body.source,
        fetchedAt: body.fetchedAt ?? null,
        stale: body.stale ?? false,
      };
    })
    .catch((err: unknown) => {
      console.error("Recent concerts unavailable:", err);
      request = null; // let a later visit to the page try again
      return UNAVAILABLE;
    });
  return request;
}

export function useRecentConcerts(): RecentConcerts {
  const [result, setResult] = useState<RecentConcerts>({
    ...UNAVAILABLE,
    status: "loading",
  });

  useEffect(() => {
    let active = true;
    load().then((r) => active && setResult(r));
    return () => {
      active = false;
    };
  }, []);

  return result;
}
