import test from 'node:test';
import assert from 'node:assert/strict';
import { categories, predictions, themes, defaultTheme, normalizeState, togglePrediction, filterPredictions } from '../src/features/bingo/bingoData.js';
import { cardSlots, posterSize, fitTitle } from '../src/features/bingo/bingoRenderer.js';
import { canvasToPng, canSharePng, shareOnX, sharePng, shareText, xIntent } from '../src/features/bingo/bingoExport.js';

test('Bingo catalog has 30 distinct predictions with 2027 deadlines and no fabricated markets', () => {
  assert.equal(predictions.length, 30);
  assert.equal(new Set(predictions.map(p => p.id)).size, 30);
  assert.equal(new Set(predictions.map(p => p.title)).size, 30);
  for (const p of predictions) {
    assert.ok(categories.includes(p.category));
    assert.ok(p.imageKey && p.description);
    assert.equal(p.resolutionDeadline, '2027-12-31T23:59:59Z');
    assert.equal(p.probability, null);
    assert.equal(p.polymarketSlug, undefined);
  }
});
test('selection caps at five, removes selected and supports replacement', () => {
  const ids = predictions.slice(0, 6).map(p => p.id);
  let selected = ids.reduce(togglePrediction, []);
  assert.deepEqual(selected, ids.slice(0, 5));
  selected = togglePrediction(selected, ids[1]);
  assert.equal(selected.length, 4);
  assert.deepEqual(togglePrediction(selected, ids[5]), [ids[0], ...ids.slice(2)]);
  assert.deepEqual(togglePrediction(selected, 'fake'), selected);
});
test('persisted data is sanitized and invalid themes default to Purple', () => {
  const ids = predictions.slice(0, 7).map(p => p.id);
  assert.deepEqual(normalizeState({ ids: ['bad', ids[0], ...ids], theme: 'bad' }), { ids: ids.slice(0, 5), theme: defaultTheme });
  for (const theme of themes) assert.equal(normalizeState({ids, theme: theme.id}).theme, theme.id);
  assert.equal(new Set(themes.map(t => t.accent)).size, 5);
  assert.deepEqual(normalizeState(null), { ids: [], theme: 'purple' });
});
test('filter combines text and category without changing the catalog', () => {
  assert.equal(filterPredictions('', '').length, 30);
  assert.ok(filterPredictions('hYpErLiQuId', 'Perp DEX').every(p => p.category === 'Perp DEX' && /hyperliquid/i.test(p.title)));
  assert.equal(filterPredictions('not-a-prediction', '').length, 0);
});
test('poster uses 1600px canvas and a centered 3 + 2 layout', () => {
  assert.equal(posterSize, 1600);
  assert.equal(cardSlots.length, 5);
  assert.equal(cardSlots.filter(([,y]) => y === cardSlots[0][1]).length, 3);
  assert.equal(cardSlots.filter(([,y]) => y === cardSlots[4][1]).length, 2);
  assert.equal((cardSlots[0][0]+cardSlots[2][0]+420)/2, 800);
  assert.equal((cardSlots[3][0]+cardSlots[4][0]+420)/2, 800);
  const ctx = { font: '', measureText(text) { return { width: text.length * parseInt(this.font.match(/\d+px/)[0]) * .55 }; } };
  for (const p of predictions) {
    const fit = fitTitle(ctx, p.title, 372);
    assert.ok(fit.lines.length <= 3, p.title);
    assert.ok(fit.lines.every(l => ctx.measureText(l).width <= 372), p.title);
  }
});
test('PNG encoding uses image/png and handles failed encoding', async () => {
  const png = new Blob(['test'], { type: 'image/png' });
  assert.equal(await canvasToPng({ toBlob: (cb, type) => { assert.equal(type, 'image/png'); cb(png); } }), png);
  await assert.rejects(canvasToPng({toBlob: cb => cb(null)}));
});
test('native sharing uses image file and exact text; cancellation never opens X', async () => {
  const png = new Blob(['test'], {type: 'image/png'});
  const file = new File([png], 'bingo.png');
  let captured;
  const options = { nav: { canShare: () => true, share: async data => { captured = data; } }, makeFile: () => file, download: () => assert.fail(), open: () => assert.fail() };
  assert.equal(await sharePng(png, options), 'shared');
  assert.deepEqual(captured, {files: [file], text: shareText});
  options.nav.share = async () => { throw Object.assign(new Error(), {name: 'AbortError'}); };
  assert.equal(await sharePng(png, options), 'cancelled');
});
test('unsupported native sharing downloads PNG and opens the prefilled intent', async () => {
  const png = new Blob(['test']);
  const calls = [];
  assert.equal(await sharePng(png, { nav: {}, makeFile: () => ({}), download: value => calls.push(value), open: value => calls.push(value) }), 'manual');
  assert.deepEqual(calls, [xIntent, png]);
  assert.equal(new URL(xIntent).searchParams.get('text'), shareText);
});
test('direct X sharing opens composer synchronously before download and never uses native share', () => {
  const png = new Blob(['test'], {type: 'image/png'});
  const calls = [];
  assert.equal(shareOnX(png, {open: value => calls.push(value), download: value => calls.push(value)}), 'manual');
  assert.deepEqual(calls, [xIntent, png]);
  assert.equal(new URL(xIntent).hostname, 'x.com');
  assert.equal(shareOnX(png, {open: () => { throw new Error('popup blocked'); }, download: value => calls.push(value)}), 'manual');
  assert.equal(calls.at(-1), png);
  assert.equal(canSharePng(png, {}), false);
  assert.equal(canSharePng(png, {share() {}, canShare: data => data.files.length === 1}), true);
});

test('all five palettes render a full poster with original artwork and no unverified percentages', async () => {
  const { renderBingo } = await import('../src/features/bingo/bingoRenderer.js');
  const observedColors = new Set();
  const observedText = [];
  const gradient = () => ({addColorStop(_, color) { observedColors.add(color); }});
  const makeContext = () => new Proxy({
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    createImageData: (w,h) => ({data: new Uint8ClampedArray(w*h*4)}),
    measureText: text => ({width: text.length * 25}),
    fillText: text => observedText.push(text),
  }, {get(target,key) { return key in target ? target[key] : () => {}; }});
  const oldDocument = globalThis.document;
  globalThis.document = {createElement: () => ({getContext: makeContext})};
  try {
    for (const theme of themes) {
      const canvas = {width: 0, height: 0, getContext: makeContext};
      observedColors.clear(); observedText.length = 0;
      renderBingo(canvas, predictions.slice(0,5), theme);
      assert.equal(canvas.width,1600);
      assert.equal(canvas.height,1600);
      assert.ok(observedColors.size > 20);
      assert.ok(observedText.includes('BINGO'));
      assert.ok(observedText.includes('ZigAnalytics'));
      assert.ok(!observedText.some(text => text.includes('Polymarket')));
    }
  } finally {
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
  }
});

test('generated backdrop is relit by theme, cached, and replaced if the image changes', async () => {
  const { drawSpace } = await import('../src/features/bingo/bingoArt.js');
  const { readFileSync } = await import('node:fs');
  const file = readFileSync(new URL('../public/bingo/lunar-landscape-v2.jpg', import.meta.url));
  assert.equal(file[0], 0xff);
  assert.equal(file[1], 0xd8);
  const originalDocument = globalThis.document;
  const operations = [];
  const stops = [];
  const gradient = () => ({ addColorStop: (_, color) => stops.push(color) });
  let allocations = 0;
  globalThis.document = { createElement: () => {
    allocations++;
    const ctx = {
      globalCompositeOperation: 'source-over',
      save() {}, restore() {}, fillRect() {},
      createRadialGradient: gradient, createLinearGradient: gradient,
      drawImage(image) { operations.push(image); },
    };
    return { width: 0, height: 0, getContext: () => ctx };
  } };
  const output = { drawImage() {} };
  const plate = {};
  try {
    for (const theme of themes) {
      drawSpace(output, theme.accent, plate);
      const count = allocations;
      drawSpace(output, theme.accent, plate);
      assert.equal(allocations, count, 'same image/theme should reuse the rendered background');
    }
    assert.ok(operations.every(image => image === plate));
    assert.equal(allocations, 5);
    assert.equal(operations.length, 5);
    for (const theme of themes) {
      const n = parseInt(theme.accent.slice(1), 16);
      assert.ok(stops.some(color => color.startsWith(`rgba(${n >> 16},${(n >> 8) & 255},${n & 255},`)));
    }
    drawSpace(output, themes.at(-1).accent, {});
    assert.equal(allocations, 6, 'a different image must invalidate the cache');
  } finally {
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
  }
});

test('revised catalog preserves requested order, unique illustration keys and rejects superseded picks', () => {
  assert.deepEqual(predictions.map(p => p.id), [
    'btc-100k-again', 'eth-5k-again', 'sol-200-again', 'hype-200', 'satoshi',
    'hyper-airdrop', 'hyper-kyc', 'base-token', 'ink-tge-delay', 'opensea-airdrop',
    'metamask-token', 'perp-dex-card', 'hyper-monthly-lead', 'lit-10', 'variational-third-delay',
    'qfex-airdrop', 'txflow-airdrop', 'arcus-airdrop', 'metric-airdrop', 'risex-airdrop',
    'lighter-robinhood-year', 'crypto-card-20m', 'stablecoin-payroll', 'new-btc-reserve',
    'solana-beats-ethereum', 'polymarket-token', 'ai-payments-1b', 'ai-crypto-card',
    'game-onchain-rewards', 'nft-chain-revival',
  ]);
  assert.equal(new Set(predictions.map(p => p.imageKey)).size, 30);
  assert.equal(predictions.find(p => p.id === 'nft-chain-revival').title, 'A new blockchain revives the NFT market');
  assert.equal(predictions.filter(p => /robinhood/i.test(p.title)).length, 1);
  assert.deepEqual(normalizeState({ids: ['btc-150k', 'eth-6k', 'sol-300', 'satoshi'], theme: 'blue'}), {ids: ['satoshi'], theme: 'blue'});
});

test('every revised illustration renders with local logos and with missing-logo fallbacks', async () => {
  const { drawIllustration, projectArtwork } = await import('../src/features/bingo/bingoArt.js');
  const { readFileSync } = await import('node:fs');
  const assets = {};
  for (const {logo} of Object.values(projectArtwork)) {
    if (!logo) continue;
    const bytes = readFileSync(new URL('../public/logos/' + logo + '.png', import.meta.url));
    assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
    assets[logo] = {logo, naturalWidth: bytes.readUInt32BE(16), naturalHeight: bytes.readUInt32BE(20)};
  }
  const texts = [];
  const drawn = [];
  const g = () => ({addColorStop() {}});
  const ctx = new Proxy({
    createLinearGradient: g,
    createRadialGradient: g,
    measureText(text) { return {width: text.length * 10}; },
    drawImage(image, x, y, width, height) {
      assert.ok(Number.isFinite(width) && Number.isFinite(height), image.logo);
      assert.ok(Math.abs(width / height - image.naturalWidth / image.naturalHeight) < 0.0001, image.logo);
      assert.equal(x, -width / 2);
      assert.equal(y, -height / 2);
      drawn.push(image.logo);
    },
    fillText(text) { texts.push(text); },
  }, {get(target,key) { return key in target ? target[key] : () => {}; }});
  for (const p of predictions) {
    drawIllustration(ctx, p.imageKey, 100, 100, 200, assets);
    drawIllustration(ctx, p.imageKey, 100, 100, 200, {});
  }
  for (const logo of Object.keys(assets)) assert.ok(drawn.includes(logo), logo);
  for (const {label} of Object.values(projectArtwork)) assert.ok(texts.includes(label), label);
  for (const [key, logo] of Object.entries({
    solana: 'solana', 'solana-spot': 'solana', 'ink-delay': 'ink',
    'opensea-airdrop': 'opensea', metamask: 'metamask', 'txflow-airdrop': 'txflow',
    'metric-airdrop': 'metric', 'polymarket-token': 'polymarket',
  })) assert.equal(projectArtwork[key].logo, logo);
});
