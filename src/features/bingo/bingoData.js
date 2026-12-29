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
export const categories = ['Price predictions', 'Bitcoin', 'Perp DEX', 'Airdrops / TGE', 'Crypto cards', 'Payments', 'Spot DEX', 'AI / Agents', 'NFTs / Gaming'];
const [price, btc, perp, tge, cards, payments, spot, ai, nft] = categories;
const rows = [
  ['btc-100k-again', 'BTC hits $100K again', price, 'bitcoin'],
  ['eth-5k-again', 'ETH hits $5K again', price, 'ethereum'],
  ['sol-200-again', 'Solana hits $200 again', price, 'solana'],
  ['hype-200', 'HYPE hits $200', price, 'hyperliquid'],
  ['satoshi', 'Satoshi moves Bitcoin', btc, 'satoshi', 'A transaction spends coins from a publicly attributed Satoshi-controlled address, independently verified.'],
  ['hyper-airdrop', 'Hyperliquid launches another airdrop', tge, 'hyperliquid-airdrop'],
  ['hyper-kyc', 'Hyperliquid introduces mandatory KYC', perp, 'hyperliquid-kyc', 'Identity verification becomes mandatory for traders on the official trading interface.'],
  ['base-token', 'Base launches a token', tge, 'base'],
  ['ink-tge-delay', 'INK postpones its TGE', tge, 'ink-delay'],
  ['opensea-airdrop', 'OpenSea launches an airdrop', tge, 'opensea-airdrop'],
  ['metamask-token', 'MetaMask launches a token', tge, 'metamask'],
  ['perp-dex-card', 'A Perp DEX launches its own crypto card', cards, 'crypto-card'],
  ['hyper-monthly-lead', 'Hyperliquid loses its monthly volume lead', perp, 'hyperliquid-volume', 'Another Perp DEX exceeds Hyperliquid in trading volume over a full calendar month.'],
  ['lit-10', 'LIT hits $10', price, 'lighter'],
  ['variational-third-delay', 'Variational delays its TGE for a third time', tge, 'variational-delay'],
  ['qfex-airdrop', 'QFEX launches an airdrop', tge, 'qfex-airdrop'],
  ['txflow-airdrop', 'TxFlow launches an airdrop', tge, 'txflow-airdrop'],
  ['arcus-airdrop', 'Arcus launches an airdrop', tge, 'arcus-airdrop'],
  ['metric-airdrop', 'Metric launches an airdrop', tge, 'metric-airdrop'],
  ['risex-airdrop', 'RISEx launches an airdrop', tge, 'risex-airdrop'],
  ['lighter-robinhood-year', 'Lighter × Robinhood campaign hits 1 year', perp, 'lighter-robinhood', 'The campaign reaches a duration of at least 12 months.'],
  ['crypto-card-20m', 'A crypto card hits 20M users', cards, 'card-users'],
  ['stablecoin-payroll', 'A 10K-employee firm pays in stablecoins', payments, 'stable-payroll', 'A firm with at least 10,000 employees publicly confirms using stablecoins for employee payroll.'],
  ['new-btc-reserve', 'A new country buys BTC for reserves', btc, 'bitcoin-reserve', 'A country publicly confirms its first sovereign Bitcoin reserve purchase during 2027.'],
  ['solana-beats-ethereum', 'Solana beats Ethereum in spot DEX volume', spot, 'solana-spot', 'Solana exceeds Ethereum in spot DEX trading volume over a full calendar month.'],
  ['polymarket-token', 'Polymarket launches a token', tge, 'polymarket-token'],
  ['ai-payments-1b', 'AI agents pay $1B onchain', ai, 'ai-payments', 'Independently documented cumulative onchain payments by AI agents reach $1 billion during 2027.'],
  ['ai-crypto-card', 'An AI agent gets a crypto card', ai, 'ai-card'],
  ['game-onchain-rewards', 'A major game gives onchain rewards', nft, 'game-rewards'],
  ['nft-chain-revival', 'A new blockchain revives the NFT market', nft, 'nft-revival'],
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
