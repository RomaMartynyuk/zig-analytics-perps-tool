# Dynamic Top 10 participation scope

## Selection and API

`getTopVolumeParticipationUniverse()` ranks active database protocols by valid `volume_24h` on ONE latest canonical daily snapshot. PostgreSQL NUMERIC sorting preserves precision; missing/negative/NaN values are excluded. No protocol list is duplicated. The requested size is ten, not an assumed universe size.

Existing endpoint: `/api/analytics/concentration?view=participation&scope=top-volume&period=24h`. `scope=all` remains supported. The default frontend shows Top 10 and offers All tracked. Ranking date and participant date are separate: rolling volume determines selection, while participation represents a completed UTC calendar day. Missing current participation is not replaced with an older protocol observation.

Each record includes `capability` with integration status, evidence URL and limitation. Capabilities are source evidence, not metric coverage. Public coverage counts only validated published observations.

## Official-source audit (2026-10-09)

The real canonical ranking on 2026-10-08 selected the following protocols. This table documents that audit; production selection remains dynamic.

| Protocol | Participant collection status | Limitation |
| --- | --- | --- |
| Hyperliquid | Forward capture required | Official trades stream exposes addresses. Full durable capture is not implemented. Historical S3 archives are requester-pays; no paid access enabled. |
| Variational | Source unavailable | Official API exposes aggregates, not a global participant-attributed tape. |
| Lighter | Historical adapter available | Full daily scan and reconciliation still required; bounded scan is not a daily population. |
| Aster | Identities unavailable | Public trade prints omit maker/taker identities. Personal authenticated fills are not the whole venue. |
| Pacifica | Identities unavailable | Public market prints omit identities; known-account queries do not enumerate all participants. |
| edgeX | Forward capture required | LatestTrades exposes maker/taker account IDs. Full historical replay is not verified; durable stream collection is not implemented. |
| Arcus | Historical adapter available | Complete scan supported; missing exact-day denominators can suppress protocol concentration even when counts exist. |
| Extended | Identities unavailable | Public prints omit identities. Private account/builder scopes do not establish full venue distribution. |
| GRVT | Identities unavailable | Anonymous public history also excludes private RFQs/AXEs. No full population concentration claim. |
| Nado | Historical adapter available | New resumable perpetual match adapter; full daily completion still needs operational validation. |

Official evidence links are returned by `participationCapabilities.js`. Unsupported protocols remain explicitly unavailable, not zero. Integration of the selection/UI for ten protocols does **not** mean ten working participant data sources.

## Nado methodology

Read mainnet `all_products.perp_products`, then archive `matches` and `market_snapshots`. Both `match_orders` and the live `match_orders_with_amount.match_orders` wrapper are supported. One submission transaction is one economic execution; maker/taker views are deduplicated. Actual `base_filled` × maker price gives quote notional. Fee-adjusted `quote_filled`, cumulative order fills and requested `taker_amount_delta` are not execution notional. AMM/unusable executions are rejected and suppress public population statistics.

Subtract x18 cumulative quote volumes at UTC start-minus-one-second and end-minus-one-second BEFORE floating conversion, preserving integer difference precision. Every perpetual product must have both boundaries for a protocol denominator. USDT0 quote is treated as nominal USD; peg risk remains. Liquidation position transfers are not assumed to be matched trades. Subaccounts are proxies, not people/entities.

Paging uses inclusive submission indices, preserves the boundary execution for deduplication, validates descending indices/timestamps, and ignores extra transactions with no returned match views. Private checkpoints, pacing, bounded retries and fault isolation reuse existing infrastructure. No additional tables or serverless functions.

## Checks and real coverage

- 161 Node tests passed, including source gating, dynamic ranking, no stale date fallback, Nado execution variants, exact cumulative subtraction, NULL semantics and staged resume.
- Read-only Neon API check: ranking and participant date 2026-10-08, ten selected protocols; public participant coverage **0/10**, concentration **0/10** on that day. Older completed Arcus observations are not substituted.
- Corrected bounded Nado run: 12 pages / 13 calls, 2-second pacing, 2,491 accepted executions, zero rejected, nine overlapping duplicates; 82/82 independent denominators. Scan remained incomplete, so all population/concentration outputs remained NULL. No corrected QA run was persisted.
- Worker top-volume dry-run read actual database ranking, made no trade requests or writes.

An earlier exploratory Nado checkpoint has rejected executions from the previously unsupported wrapper. Do not resume that checkpoint expecting complete statistics: restart a real-day scan using a fresh private checkpoint directory. Never erase rejects from an accumulator or count missing trades as collected.

## Activation

Use `PARTICIPATION_PROTOCOLS=top-volume` on the persistent worker described in [participation-worker.md](participation-worker.md). No always-on host has been provisioned or activated, and nothing was deployed. Hyperliquid/edgeX need a separately verified durable stream/archive strategy; five venues need an official attributed source before trustworthy concentration can be computed. Do not present these as implemented collectors.
