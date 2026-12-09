import { accumulateTrade, createAccumulator, serializeAccumulator } from './participationMath.js';
import { tapeState, scopedIdentity, publicRequester, tapeResult } from './participationTape.js';

const GATEWAY = 'https://gateway.prod.nado.xyz';
const ARCHIVE = 'https://archive.prod.nado.xyz';
const integer = (value) => typeof value === 'string' && /^-?\d+$/.test(value) ? BigInt(value) : Number.isSafeInteger(value) ? BigInt(value) : null;
const unsigned = (value) => { const n = integer(value); return n !== null && n >= 0n ? n : null; };
const magnitude = (n) => n < 0n ? -n : n;
const SCALE = 10n ** 18n;
const x18 = (value) => Number(value / SCALE) + Number(value % SCALE) / 1e18;
const sender = (value) => typeof value === 'string' && /^0x[0-9a-f]{64}$/i.test(value);

// Archive matches are order-side views, not separate economic executions.
// A submission_idx identifies the matching transaction; either side supplies
// actual base_filled. quote_filled is fee-adjusted (confirmed live), so NEVER
// sum its two sides or use cumulative order fills as trade notional.
export function normalizeNadoMatch(tx, views, markets, salt) {
  const idx = unsigned(tx?.submission_idx);
  const time = unsigned(tx?.timestamp);
  // Live mainnet also wraps maker/taker execution in match_orders_with_amount.
  // Its taker_amount_delta is NOT executed size; use actual base_filled below.
  const match = tx?.tx?.match_orders ?? tx?.tx?.match_orders_with_amount?.match_orders;
  if (idx === null || time === null || time > 8640000000000n || !match || match.amm === true || !markets.some((market) => market.id === match.product_id) || !views.length) return null;
  const maker = match.maker?.order, taker = match.taker?.order;
  const price = unsigned(maker?.price_x18);
  if (!sender(maker?.sender) || !sender(taker?.sender) || price === null || price === 0n) return null;
  const fills = [];
  for (const view of views) {
    const base = integer(view.base_filled);
    const expected = view.is_taker === true ? taker.sender : view.is_taker === false ? maker.sender : null;
    if (!expected || view.order?.sender?.toLowerCase() !== expected.toLowerCase() || unsigned(view.submission_idx) !== idx || base === null || base === 0n) return null;
    fills.push(magnitude(base));
  }
  if (fills.some((amount) => amount !== fills[0])) return null;
  // CLOB execution is at maker price; AMM executions are explicitly rejected
  // until their separate execution-price semantics are verified.
  const volumeUsd = x18(fills[0]) * x18(price);
  if (!Number.isFinite(volumeUsd) || volumeUsd <= 0) return null;
  return { id: `nado:${match.product_id}:${idx}`, marketId: String(match.product_id),
    timestamp: new Date(Number(time) * 1000).toISOString(), volumeUsd,
    maker: scopedIdentity('nado', 'SUBACCOUNT', maker.sender.toLowerCase(), salt),
    taker: scopedIdentity('nado', 'SUBACCOUNT', taker.sender.toLowerCase(), salt) };
}

export function nadoBoundarySnapshot(payload, cutoff) {
  const rows = payload?.snapshots;
  if (!Array.isArray(rows) || rows.length !== 1) return null;
  const time = Number(rows[0].timestamp);
  // Official snapshots are as-of: nearest transaction <= requested cutoff.
  // They need not have a transaction at exactly midnight.
  return Number.isSafeInteger(time) && time >= 0 && time <= cutoff && rows[0].cumulative_volumes && typeof rows[0].cumulative_volumes === 'object' ? rows[0] : null;
}

export function nadoDayVolumes(start, end, markets) {
  const result = {};
  for (const market of markets) {
    const a = unsigned(start?.cumulative_volumes?.[market.id]);
    const b = unsigned(end?.cumulative_volumes?.[market.id]);
    // Subtract exact integer cumulative quote values BEFORE conversion.
    // Missing product history is NULL, not an invented initial zero.
    const amount = a !== null && b !== null && b >= a ? x18(b - a) : null;
    result[String(market.id)] = amount !== null && Number.isFinite(amount) ? amount : null;
  }
  return result;
}

export async function collectNadoParticipation({ day, checkpoint = null, maxPages = 100, maxDurationMs = 50000, onCheckpoint = async () => {}, ...options } = {}) {
  const state = tapeState('nado', day, checkpoint), started = Date.now();
  const performance = { apiCalls: 0, retries: 0, pages: 0 };
  // Limit500 weight52: keep comfortably below the documented weighted limit.
  const config = { ...options, requestDelayMs: Math.max(state.requestDelayMs ?? options.requestDelayMs ?? 2000, options.fetchImpl ? 0 : 2000), deadline: started + maxDurationMs };
  const gateway = publicRequester(GATEWAY, config, performance);
  const archive = publicRequester(ARCHIVE, config, performance);
  const post = (body) => archive('/v1', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const start = Date.parse(state.periodStart) / 1000, end = Date.parse(state.periodEnd) / 1000;
  if (!state.markets) {
    const catalog = await gateway('/v1/query?type=all_products');
    if (catalog.status !== 'success' || !Array.isArray(catalog.data?.perp_products)) throw new Error('Malformed Nado perpetual catalog');
    state.markets = catalog.data.perp_products.map((market) => ({ id: market.product_id, name: String(market.product_id) }));
    if (!state.markets.length || state.markets.some((market) => !Number.isSafeInteger(market.id)) || new Set(state.markets.map((market) => market.id)).size !== state.markets.length) throw new Error('Missing/duplicate Nado perpetual products');
    state.stage = 'start'; state.cursor = null; state.marketVolumes = {};
  }
  const accumulator = createAccumulator(state.accumulator);
  while (!state.complete && !state.blockedReason && performance.pages < maxPages && Date.now() - started < maxDurationMs) {
    if (state.stage === 'start' || state.stage === 'end') {
      const cutoff = state.stage === 'start' ? start - 1 : end - 1;
      const payload = await post({ market_snapshots: { interval: { count: 1, granularity: 86400, max_time: cutoff }, product_ids: state.markets.map((market) => market.id) } });
      const snapshot = nadoBoundarySnapshot(payload, cutoff);
      if (state.stage === 'start') { state.startSnapshot = snapshot; state.stage = 'end'; }
      else { state.marketVolumes = nadoDayVolumes(state.startSnapshot, snapshot, state.markets); delete state.startSnapshot; state.stage = 'matches'; }
    } else {
      const query = { product_ids: state.markets.map((market) => market.id), max_time: String(end - 1), limit: 500 };
      if (state.cursor !== null) query.idx = state.cursor;
      const payload = await post({ matches: query });
      if (!Array.isArray(payload.matches) || !Array.isArray(payload.txs) || payload.matches.length > 500) throw new Error('Malformed Nado archive matches');
      const groups = new Map();
      let oldest = null, previous = state.cursor === null ? null : unsigned(state.cursor);
      for (const view of payload.matches) {
        const idx = unsigned(view.submission_idx);
        if (idx === null || (previous !== null && idx > previous)) throw new Error('Nado cursor violates descending submission bounds');
        previous = idx; oldest = idx;
        const key = String(idx);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(view);
      }
      let crossedStart = false;
      for (const [idx, views] of groups) {
        // Extra txs without returned match views are not executions in this
        // page and MUST NOT move the cursor past unprocessed fills.
        const txs = payload.txs.filter((tx) => String(tx.submission_idx) === idx);
        if (txs.length !== 1) throw new Error('Missing/duplicate Nado transaction for match');
        const tx = txs[0], time = Number(tx.timestamp);
        if (!Number.isSafeInteger(time) || time >= end || (state.lastTime !== undefined && time > state.lastTime)) throw new Error('Nado transaction violates frozen descending day bounds');
        state.lastTime = time;
        if (time < start) { crossedStart = true; continue; }
        const trade = normalizeNadoMatch(tx, views, state.markets, state.salt);
        if (trade) accumulateTrade(accumulator, trade, state); else accumulator.rejected++;
      }
      if (crossedStart || payload.matches.length < 500) state.complete = true;
      else if (oldest === null || (state.cursor !== null && oldest >= unsigned(state.cursor))) state.blockedReason = 'Nado submission-index page did not advance safely; no executions skipped.';
      else state.cursor = String(oldest);
      // Only one overlapping transaction ID is retained for inclusive paging.
      accumulator.seen = new Set([...accumulator.seen].filter((id) => id.endsWith(`:${oldest}`)));
    }
    performance.pages++;
    state.accumulator = serializeAccumulator(accumulator);
    state.requestDelayMs = performance.effectiveRequestDelayMs;
    await onCheckpoint(state);
  }
  return tapeResult(state, accumulator, { participantType: 'SUBACCOUNT', source: 'nado_archive_matches+nado_market_snapshots', performance, started, marketVolumes: state.marketVolumes,
    reason: 'Perpetual CLOB match transactions; order-side views deduplicated. USDT0 quote treated as nominal USD (peg risk). Independent cumulative quote-volume difference at exact UTC cutoffs; base candles are not USD. AMM/unusable matches suppress population publication. Liquidation position transfers are not inferred as matched executions.' });
}
