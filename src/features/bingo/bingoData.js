// Every prediction is a hypothetical event during calendar year 2027 (UTC).
// No Polymarket market is linked until its exact resolution criteria are verified.
/**
 * @typedef {Object} BingoPrediction
 * @property {string} id
 * @property {string} title
 * @property {string} category
 * @property {string} imageKey
 * @property {string} [description]
 * @property {string} [polymarketSlug]
 * @property {number|null} [probability] Percentage in [0, 100], when verified.
 * @property {string} resolutionDeadline
 */
export const themes = [
  { id: 'red', name: 'Red Moon', accent: '#FF405C' },
  { id: 'green', name: 'Green Moon', accent: '#50FF98' },
  { id: 'yellow', name: 'Yellow Moon', accent: '#FFD34D' },
  { id: 'purple', name: 'Purple Moon', accent: '#B74DFF' },
  { id: 'blue', name: 'Blue Moon', accent: '#40BFFF' },
];
export const defaultTheme = 'purple';
export const categories = ['Price predictions', 'Bitcoin / Ethereum', 'Perp DEX', 'Airdrops / TGE', 'RWA / Tokenization', 'Infrastructure', 'Regulation', 'Crypto Wildcards'];
const [price, btc, perp, tge, rwa, infra, regulation, wildcard] = categories;
const rows = [
  ['btc-150k', 'BTC reaches $150,000', price, 'bitcoin'],
  ['eth-6k', 'ETH reaches $6,000', price, 'ethereum'],
  ['hype-100', 'HYPE reaches $100', price, 'hyperliquid'],
  ['sol-300', 'Solana reaches $300', price, 'solana'],
  ['btc-200k', 'BTC reaches $200,000', price, 'bitcoin'],
  ['eth-btc', 'ETH/BTC hits 0.08', price, 'ethereum'],
  ['satoshi', 'Satoshi moves Bitcoin', btc, 'satoshi', 'A transaction spends coins from a publicly attributed Satoshi-controlled address, independently verified.'],
  ['btc-quantum', 'Bitcoin activates a quantum-resistant upgrade', btc, 'shield', 'A quantum-resistant spending mechanism activates on Bitcoin mainnet.'],
  ['eth-100k', 'Ethereum exceeds 100 TPS', btc, 'ethereum', 'Ethereum L1 records a full UTC day averaging over 100 transactions per second.'],
  ['btc-reserve', 'A G20 country buys BTC for its reserve', regulation, 'bitcoin', 'A G20 national government publicly confirms a new purchase for its sovereign reserve.'],
  ['hyper-kyc', 'Hyperliquid introduces mandatory KYC', perp, 'hyperliquid', 'Identity verification becomes mandatory for all traders on the official trading interface.'],
  ['hyper-airdrop', 'Hyperliquid announces another airdrop', perp, 'hyperliquid'],
  ['perps-trillion', 'A Perp DEX hits $1T monthly volume', perp, 'chart', 'One decentralized perpetual exchange reports at least $1 trillion in a calendar month, independently corroborated.'],
  ['perps-equities', 'A Perp DEX launches S&P 500 perps', perp, 'rwa', 'A decentralized perpetual exchange lists a new perpetual contract tracking the S&P 500.'],
  ['perps-bank', 'A bank integrates a Perp DEX', perp, 'bank', 'A licensed bank publicly confirms a production integration with a decentralized perpetual exchange.'],
  ['base-token', 'Base launches a token', tge, 'base'],
  ['metamask-token', 'MetaMask launches a token', tge, 'fox'],
  ['opensea-token', 'OpenSea distributes a token', tge, 'token'],
  ['discord-token', 'Discord launches an onchain token', tge, 'token'],
  ['coinbase-rwa', 'Coinbase expands tokenized stock trading', rwa, 'rwa', 'Coinbase launches tokenized equity trading in a new national market.'],
  ['rwa-100b', 'Onchain tokenized Treasuries reach $100B', rwa, 'bank', 'Publicly tracked outstanding tokenized US Treasury assets reach $100 billion.'],
  ['stock-24h', 'A major US stock exchange lists onchain shares', rwa, 'rwa', 'NYSE or Nasdaq lists a publicly traded company whose shares settle directly on a public blockchain.'],
  ['stablecoin-500b', 'Stablecoin supply reaches $500B', infra, 'stable'],
  ['chain-outage', 'A top-10 chain halts for 24 hours', infra, 'broken', 'A non-stablecoin top-10 network by market cap stops finalizing blocks for at least 24 consecutive hours.'],
  ['zk-mobile', 'Apple enables native ZK identity proofs', infra, 'shield', 'Apple releases a production operating-system feature enabling zero-knowledge identity proofs.'],
  ['us-stablecoin', 'US federal stablecoin licenses go live', regulation, 'bank', 'A federal US regulator issues a new final operating license under a stablecoin-specific framework.'],
  ['btc-etf-japan', 'Japan approves a spot Bitcoin ETF', regulation, 'bitcoin'],
  ['cex-collapse', 'A top-10 CEX enters insolvency', wildcard, 'broken', 'A centralized exchange ranked in the top ten by spot volume immediately beforehand enters a formal insolvency proceeding.'],
  ['spacex-btc', 'SpaceX accepts BTC for a launch', wildcard, 'rocket', 'SpaceX publicly confirms accepting BTC as payment for a launch service.'],
  ['nft-million', 'A new NFT sale exceeds $10M', wildcard, 'gem', 'A single newly minted NFT sells for more than $10 million in a verifiable arm’s-length sale.'],
];
/** @type {BingoPrediction[]} */
export const predictions = rows.map(([id, title, category, imageKey, description]) => ({
  id, title, category, imageKey,
  description: description ?? (category === price ? 'The USD price (or stated trading ratio) reaches the threshold on a reputable liquid spot market during 2027.' : 'The named event is publicly confirmed and takes place during calendar year 2027.'),
  probability: null,
  resolutionDeadline: '2027-12-31T23:59:59Z',
}));
export const predictionById = new Map(predictions.map(p => [p.id, p]));
export const themeById = new Map(themes.map(t => [t.id, t]));
export const storageKey = 'ziganalytics:bingo:2027:v1';

export function normalizeState(value) {
  const ids = Array.isArray(value?.ids) ? [...new Set(value.ids.filter(id => predictionById.has(id)))].slice(0, 5) : [];
  return { ids, theme: themeById.has(value?.theme) ? value.theme : defaultTheme };
}
export function togglePrediction(ids, id) {
  const valid = normalizeState({ ids }).ids;
  if (!predictionById.has(id)) return valid;
  if (valid.includes(id)) return valid.filter(item => item !== id);
  return valid.length < 5 ? [...valid, id] : valid;
}
export function filterPredictions(query, category) {
  const search = query.trim().toLowerCase();
  return predictions.filter(p => (!category || p.category === category) && (p.title + ' ' + p.category).toLowerCase().includes(search));
}
