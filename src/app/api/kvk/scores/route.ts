// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { NextResponse } from "next/server";
import { getSettings } from "@/lib/data";
import { createLogger, requestId } from "@/lib/log";
import { liveMemo } from "@/lib/kvk/record/live-memo";
import { LIVE_CACHE_SECONDS, NO_POINTS_CACHE_SECONDS, type PrepScores } from "@/lib/kvk/record/prep-scores";
import { readPrepScores } from "@/lib/kvk/record/sync";

/**
 * GET /api/kvk/scores
 *
 * The kingdom's prep points as MightPulse has them now, for the KvK status
 * page's live block (it asks only while a prep week runs). Public game data
 * and the same for everyone, so the CDN answers for five minutes with one
 * copy: however many pages are open, MightPulse gets one call in that time.
 * `{ scores: null }` when there are none (no paid key, no KvK, MightPulse
 * down), kept for an hour, so a key without the subscription costs a call an
 * hour at most. Never an error: the page then keeps the points it was drawn with.
 *
 * The CDN keeps one copy per address, and any query string makes another, so
 * an address with one is refused and the function keeps its own copy for the
 * same time (`liveMemo`): made-up addresses never reach MightPulse.
 */

const log = createLogger("kvk-record");

const cacheSeconds = (scores: PrepScores | null) => (scores ? LIVE_CACHE_SECONDS : NO_POINTS_CACHE_SECONDS);
const live = liveMemo(cacheSeconds);

export async function GET(request: Request) {
  const reqId = requestId(request);
  if (new URL(request.url).search) return NextResponse.json({ scores: null }, { status: 404, headers: { "x-request-id": reqId } });
  const scores = await live(async () => {
    try {
      const { kingdomNumber } = await getSettings();
      return await readPrepScores(kingdomNumber);
    } catch (error) {
      log.warn("Could not read the live prep points", { reqId, error: error instanceof Error ? error.message : String(error) });
      return null;
    }
  }, Date.now());
  const seconds = cacheSeconds(scores);
  return NextResponse.json({ scores }, { headers: { "x-request-id": reqId, "cache-control": `public, s-maxage=${seconds}, stale-while-revalidate=${seconds}` } });
}
