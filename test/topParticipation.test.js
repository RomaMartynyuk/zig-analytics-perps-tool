import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNadoMatch, nadoDayVolumes, nadoBoundarySnapshot, collectNadoParticipation } from '../server/nadoParticipationAdapter.js';
import { getTopVolumeParticipationUniverse } from '../server/participationUniverse.js';
import { participationCapability } from '../server/participationCapabilities.js';
import { buildParticipationResponse, getParticipationAnalytics } from '../server/participationService.js';
import { PARTICIPATION_METHOD } from '../server/participationMath.js';

const day = '2026-10-08', start = Date.parse(`${day}T00:00:00Z`) / 1000;
const addr = (n) => `0x${n.toString(16).padStart(64, '0')}`;
const market = { id: 2 };
const tx = (idx = '100', time = start + 100) => ({ submission_idx: idx, timestamp: String(time), tx: { match_orders: { product_id: 2,
  maker: { order: { sender: addr(1), price_x18: '50000000000000000000000' } }, taker: { order: { sender: addr(2) } } } } });
const views = (idx = '100') => [true, false].map((is_taker) => ({ submission_idx: idx, is_taker, base_filled: is_taker ? '10000000000000000' : '-10000000000000000', quote_filled: is_taker ? '-500250000000000000000' : '499900000000000000000', order: { sender: addr(is_taker ? 2 : 1) } }));
const response = (value) => ({ ok: true, json: async () => value });
const transport = async (url, init) => {
  if (url.includes('/query?')) return response({ status: 'success', data: { perp_products: [{ product_id: 2 }], spot_products: [{ product_id: 1 }] } });
  const body = JSON.parse(init.body);
  if (body.market_snapshots) {
    const cutoff = body.market_snapshots.interval.max_time;
    return response({ snapshots: [{ timestamp: cutoff - 2, cumulative_volumes: { 2: cutoff === start - 1 ? '1000000000000000000000' : '1500000000000000000000' } }] });
  }
  return response({ matches: views(), txs: [tx(), tx('99')] });
};

test('Nado deduplicates order-side views into one actual notional, ignores fee-adjusted quote fills', () => {
  const trade = normalizeNadoMatch(tx(), views(), [market], 'salt');
  assert.equal(trade.volumeUsd, 500); assert.equal(trade.id, 'nado:2:100');
  assert.notEqual(trade.maker, addr(1)); assert.notEqual(trade.maker, trade.taker);
  assert.equal(normalizeNadoMatch(tx(), [views()[0]], [market], 'salt').volumeUsd, 500);
  assert.equal(normalizeNadoMatch(tx(), [views()[1]], [market], 'salt').volumeUsd, 500);
});

test('Nado invalid/mismatched subaccounts, spot, inconsistent fills and AMM are not fabricated', () => {
  const amm = tx(); amm.tx.match_orders.amm = true;
  assert.equal(normalizeNadoMatch(amm, views(), [market], 'salt'), null);
  assert.equal(normalizeNadoMatch(tx(), views(), [{ id: 1 }], 'salt'), null);
  assert.equal(normalizeNadoMatch(tx(), [{ ...views()[0], order: { sender: 'bad' } }], [market], 'salt'), null);
  assert.equal(normalizeNadoMatch(tx(), [views()[0], { ...views()[1], base_filled: '-2' }], [market], 'salt'), null);
});

test('Nado mainnet with-amount wrapper uses actual fills, never requested amount delta', () => {
  const record = tx();
  record.tx = { match_orders_with_amount: { match_orders: record.tx.match_orders, taker_amount_delta: '999999999999999999999999' } };
  assert.equal(normalizeNadoMatch(record, views(), [market], 'salt').volumeUsd, 500);
});

test('Nado exact cumulative subtraction preserves precision and missing/negative differences remain NULL', () => {
  const large = 10n ** 35n;
  const a = { cumulative_volumes: { 2: String(large), 4: '9' } };
  const b = { cumulative_volumes: { 2: String(large + 500n * 10n ** 18n), 4: '8', 6: '1' } };
  assert.deepEqual(nadoDayVolumes(a, b, [{ id: 2 }, { id: 4 }, { id: 6 }]), { 2: 500, 4: null, 6: null });
  assert.equal(nadoDayVolumes(a, a, [market])[2], 0);
  assert.equal(nadoBoundarySnapshot({ snapshots: [{ timestamp: start - 2, cumulative_volumes: {} }] }, start - 1).timestamp, start - 2);
  assert.equal(nadoBoundarySnapshot({ snapshots: [{ timestamp: start + 1, cumulative_volumes: {} }] }, start - 1), null);
});

test('Nado stages resume the same frozen day; extra txs never double count unreturned matches', async () => {
  const options = { day, fetchImpl: transport, requestDelayMs: 0, maxPages: 1 };
  const a = await collectNadoParticipation(options);
  assert.equal(a.complete, false); assert.equal(a.rows[0].activeParticipants, null);
  const b = await collectNadoParticipation({ ...options, checkpoint: a.checkpoint });
  const c = await collectNadoParticipation({ ...options, checkpoint: b.checkpoint });
  assert.equal(c.complete, true); assert.equal(c.diagnostics.accepted, 1);
  assert.equal(c.rows[0].attributedVolumeUsd, 500); assert.equal(c.rows[0].activeParticipants, 2);
  assert.equal(c.rows[0].coverageRatio, 1); assert.equal(c.rows[0].hhi, 0.5);
  assert.equal(c.participantType, 'SUBACCOUNT'); assert.equal(c.rows.length, 2);
});

test('Nado unavailable cumulative denominator does not become candle-price notional', async () => {
  const result = await collectNadoParticipation({ day, requestDelayMs: 0, fetchImpl: async (url, init) => {
    if (init?.body && JSON.parse(init.body).market_snapshots) return response({ snapshots: [] });
    return transport(url, init);
  } });
  assert.equal(result.complete, true); assert.equal(result.rows[0].hhi, null);
  assert.equal(result.rows[0].comparableVolumeUsd, null); assert.equal(result.rows[0].activeParticipants, 2);
});

test('Nado malformed/AMM execution suppresses publication despite nominal full traversal', async () => {
  const result = await collectNadoParticipation({ day, requestDelayMs: 0, fetchImpl: async (url, init) => {
    if (init?.body && JSON.parse(init.body).matches) { const record = tx(); record.tx.match_orders.amm = true; return response({ matches: views(), txs: [record] }); }
    return transport(url, init);
  } });
  assert.equal(result.diagnostics.rejected, 1); assert.equal(result.rows[0].activeParticipants, null); assert.equal(result.rows[0].hhi, null);
});

test('top-volume selection uses one active canonical date, full valid NUMERIC ranking and dynamic limit', async () => {
  const sql = async (strings, ...values) => {
    const text = strings.join('?');
    assert.match(text, /MAX\(d.snapshot_date\)/); assert.match(text, /d.snapshot_date = latest.day/);
    assert.match(text, /p.is_active = TRUE/); assert.match(text, /volume_24h IS NOT NULL/);
    assert.match(text, /ORDER BY d.volume_24h DESC, p.slug/); assert.equal(values.at(-1), 10);
    return Array.from({ length: 10 }, (_, i) => ({ id: i, slug: `new-${i}`, name: `New ${i}`, is_active: true, ranking_date: day }));
  };
  const result = await getTopVolumeParticipationUniverse({ sql });
  assert.equal(result.rankingDate, day); assert.equal(result.protocols.length, 10);
  assert.equal(result.protocols[9].volumeRank, 10);
  await assert.rejects(() => getTopVolumeParticipationUniverse({ sql, limit: 0 }));
});

test('top scope does not silently substitute older participant records when another protocol advances canonical day', () => {
  const protocol = { id: 1, slug: 'arcus', name: 'Arcus', is_active: true };
  const rows = [{ protocol_id: 1, market_id: null, snapshot_date: '2026-10-06', methodology_version: PARTICIPATION_METHOD, collection_complete: true, active_participants: 12 }];
  const result = buildParticipationResponse([protocol], rows, { canonicalSnapshotDate: day });
  assert.equal(result.snapshotDate, day); assert.equal(result.protocols[0].activeParticipants, null);
  assert.equal(result.coverage.participantAvailable, 0);
});

test('top scope ranking metadata, unsupported rows and NULL coverage are kept separate', async () => {
  const sql = async (strings) => {
    if (strings.join('').includes('WITH latest')) return [{ id: 1, slug: 'variational', name: 'Variational', is_active: true, ranking_date: day }];
    return [];
  };
  const result = await getParticipationAnalytics({ sql, scope: 'top-volume' });
  assert.equal(result.universe.rankingDate, day); assert.equal(result.coverage.total, 1);
  assert.equal(result.coverage.participantAvailable, 0); assert.equal(result.protocols[0].activeParticipants, null);
  assert.equal(result.protocols[0].capability.status, 'SOURCE_UNAVAILABLE');
  await assert.rejects(() => getParticipationAnalytics({ sql, scope: 'top-volume', protocolSlug: 'arcus' }));
});

test('no unsupported public sources are misrepresented as adapters; new protocols stay dynamic', () => {
  for (const slug of ['aster', 'pacifica', 'grvt', 'extended']) assert.equal(participationCapability(slug).status, 'IDENTITIES_UNAVAILABLE');
  for (const slug of ['hyperliquid', 'edgex']) assert.equal(participationCapability(slug).status, 'FORWARD_CAPTURE_REQUIRED');
  assert.equal(participationCapability('new-venue').status, 'NOT_AUDITED');
});
