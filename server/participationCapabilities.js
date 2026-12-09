// Source evidence, NOT a tracked universe or a claim of completed collection.
// Source statuses are intentionally distinct from published data coverage.
const EVIDENCE = {
  hyperliquid: { status: 'FORWARD_CAPTURE_REQUIRED', sourceType: 'PUBLIC_TRADE_API_WITH_ACCOUNT', participantType: 'ADDRESS', docs: 'https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket/subscriptions', reason: 'Official trades stream exposes buyer/seller addresses. A complete durable forward capture or verified historical archive is required; recent trades cannot establish yesterday\'s full population. Forward capture is not enabled by the historical worker.' },
  variational: { status: 'SOURCE_UNAVAILABLE', sourceType: 'PARTICIPANT_DATA_UNAVAILABLE', participantType: 'UNKNOWN', docs: 'https://docs.variational.io/technical-documentation/api', reason: 'Variational currently documents aggregate market stats only. No public global execution tape with participant identities or complete account-volume distribution is available; participant count and concentration cannot be derived from Volume/OI.' },
  aster: { status: 'IDENTITIES_UNAVAILABLE', sourceType: 'ACCOUNT_DATA_AVAILABLE_BUT_VOLUME_ATTRIBUTION_LIMITED', participantType: 'UNKNOWN', docs: 'https://github.com/asterdex/api-docs/tree/master/V3(Recommended)', reason: 'Public recent/historical/aggregate trades omit trader identities. Authenticated personal fills do not enumerate the venue population; no protocol concentration is inferred from anonymous prints or a leaderboard subset.' },
  pacifica: { status: 'IDENTITIES_UNAVAILABLE', sourceType: 'ACCOUNT_DATA_AVAILABLE_BUT_VOLUME_ATTRIBUTION_LIMITED', participantType: 'UNKNOWN', docs: 'https://docs.pacifica.fi/api-documentation/api/rest-api/markets/get-recent-trades', reason: 'Public market prints omit participant identities. Known-account history is not a complete global account population. Participant count/concentration remain unavailable.' },
  edgex: { status: 'FORWARD_CAPTURE_REQUIRED', sourceType: 'PUBLIC_TRADE_API_WITH_ACCOUNT', participantType: 'ACCOUNT', docs: 'https://github.com/edgex-org/edgex-gitbook/blob/main/api/websocket-api.md', reason: 'Official Latest Trades stream exposes makerAccountId/takerAccountId. A complete durable capture and independent daily reconciliation are required; complete historical replay is not verified and forward capture is not enabled by this worker.' },
  extended: { status: 'IDENTITIES_UNAVAILABLE', sourceType: 'ACCOUNT_DATA_AVAILABLE_BUT_VOLUME_ATTRIBUTION_LIMITED', participantType: 'UNKNOWN', docs: 'https://api.docs.extended.exchange/#get-market-last-trades', reason: 'Public market trade schema contains price/quantity/time but not both participant identities. Private account fills and builder-scoped data do not establish full venue concentration. On-chain reconstruction has not been verified.' },
  grvt: { status: 'IDENTITIES_UNAVAILABLE', sourceType: 'ACCOUNT_DATA_AVAILABLE_BUT_VOLUME_ATTRIBUTION_LIMITED', participantType: 'UNKNOWN', docs: 'https://api-docs.grvt.io/market_data_api/#trade-history', reason: 'Public historical trades omit maker/taker account identities and filter private RFQs/AXEs. Private account data or public tape alone cannot establish the full protocol participant distribution.' },
  arcus: { status: 'HISTORICAL_ADAPTER_AVAILABLE', participantType: 'ADDRESS', docs: 'https://docs.arcus.xyz/api-reference/public/get-recent-public-trades' },
  lighter: { status: 'HISTORICAL_ADAPTER_AVAILABLE', participantType: 'ACCOUNT', docs: 'https://apidocs.lighter.xyz/reference/trades' },
  nado: { status: 'HISTORICAL_ADAPTER_AVAILABLE', participantType: 'SUBACCOUNT', docs: 'https://docs.nado.xyz/developer-resources/api/archive-indexer/matches' },
  '01-exchange': { status: 'HISTORICAL_ADAPTER_AVAILABLE', participantType: 'ACCOUNT', docs: 'https://docs.n1.xyz/developers/api/rest' },
};

export function participationCapability(slug) {
  const evidence = EVIDENCE[slug];
  return { status: evidence?.status || 'NOT_AUDITED', participantType: evidence?.participantType || 'UNKNOWN',
    sourceType: evidence?.sourceType || (evidence ? 'PUBLIC_TRADE_API_WITH_ACCOUNT' : 'PARTICIPANT_DATA_UNAVAILABLE'),
    docs: evidence?.docs || null,
    reason: evidence?.reason || (evidence ? 'Official public trade adapter available. A complete frozen UTC-day collection and same-window volume reconciliation are required before concentration is published.' : 'Participant data has not been collected for this protocol.') };
}

export function participationUnavailableReason(slug) {
  return participationCapability(slug).reason;
}
