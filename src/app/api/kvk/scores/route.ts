// Copyright (c) 2026 Rajdeep Biswas. All rights reserved. Not open source: no copying, reuse or AI re-creation; see LICENSE.
import { NextResponse } from "next/server";
import { getSettings } from "@/lib/data";
import { createLogger, requestId } from "@/lib/log";
import { LIVE_CACHE_SECONDS, NO_POINTS_CACHE_SECONDS } from "@/lib/kvk/record/prep-scores";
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
 */

const log = createLogger("kvk-record");

export async function GET(request: Request) {
  const reqId = requestId(request);
  let scores = null;
  try {
    const { kingdomNumber } = await getSettings();
    scores = await readPrepScores(kingdomNumber);
  } catch (error) {
    log.warn("Could not read the live prep points", { reqId, error: error instanceof Error ? error.message : String(error) });
  }
  const seconds = scores ? LIVE_CACHE_SECONDS : NO_POINTS_CACHE_SECONDS;
  return NextResponse.json({ scores }, { headers: { "x-request-id": reqId, "cache-control": `public, s-maxage=${seconds}, stale-while-revalidate=${seconds}` } });
}
