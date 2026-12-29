import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, RotateCcw, Search, Share2 } from 'lucide-react';
import { categories, defaultTheme, filterPredictions, normalizeState, predictions, predictionById, storageKey, themeById, themes, togglePrediction } from './bingoData';
import { loadIllustrationAssets, makeThumbnail } from './bingoArt';
import { posterSize, renderBingo } from './bingoRenderer';
import { canSharePng, canvasToPng, downloadPng, shareOnX, sharePng, xIntent } from './bingoExport';
import './bingo.css';

function readState() {
  try { return normalizeState(JSON.parse(localStorage.getItem(storageKey))); }
  catch { return normalizeState({}); }
}

function PredictionSelector({ ids, toggle, reset, thumbnails }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const list = filterPredictions(query, category);
  return (
    <section className="bingo-selector" aria-label="Choose your predictions">
      <div className="bingo-selection-heading">
        <div>
          <h2>Pick your predictions</h2>
          <p aria-live="polite"><strong>{ids.length} / 5</strong> selected</p>
        </div>
        <button type="button" className="bingo-reset" disabled={!ids.length} onClick={reset}><RotateCcw size={15} /> Reset</button>
      </div>
      {ids.length > 0 && <div className="bingo-selected-list" aria-label="Selected predictions">
        {ids.map(id => <button type="button" key={id} onClick={() => toggle(id)} aria-label={'Remove ' + predictionById.get(id).title}>{predictionById.get(id).title}<span aria-hidden="true">×</span></button>)}
      </div>}
      <div className="bingo-search"><Search size={17} aria-hidden="true" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search predictions…" aria-label="Search predictions" /></div>
      <div className="bingo-filters" aria-label="Filter by category">
        {['', ...categories].map(item => <button type="button" key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item || 'All'}</button>)}
      </div>
      <div className="bingo-prediction-grid">
        {list.map(p => {
          const selected = ids.includes(p.id);
          return <button type="button" className="bingo-prediction" key={p.id} aria-pressed={selected} disabled={!selected && ids.length === 5} onClick={() => toggle(p.id)} title={p.description}>
            <span className="bingo-thumb">{thumbnails[p.imageKey] && <img src={thumbnails[p.imageKey]} alt="" />}</span>
            <span className="bingo-prediction-text"><strong>{p.title}</strong><small>{p.category}</small></span>
            <span className="bingo-check">{selected ? <Check size={14} strokeWidth={3} /> : '+'}</span>
          </button>;
        })}
      </div>
      {!list.length && <p className="bingo-no-results">No predictions match your search.</p>}
      <button type="button" className="bingo-preview-link" onClick={() => document.getElementById('bingo-preview')?.scrollIntoView({ block: 'start' })}>View your poster ↓</button>
    </section>
  );
}

function ThemePicker({ theme, setTheme }) {
  return <div className="bingo-theme-picker">
    <div><h2>Moon color</h2><span>{themeById.get(theme).name}</span></div>
    <div className="bingo-swatches" aria-label="Choose moon color">
      {themes.map(t => <button type="button" key={t.id} style={{ '--swatch': t.accent }} aria-label={t.name} title={t.name} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>{theme === t.id && <Check size={17} strokeWidth={3} />}</button>)}
    </div>
  </div>;
}
export default function CryptoBingoPage() {
  const [state, setState] = useState(readState);
  const [assets, setAssets] = useState(null);
  const [blob, setBlob] = useState(null);
  const [message, setMessage] = useState('');
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState('');
  const canvasRef = useRef(null);
  const { ids, theme } = state;
  const selected = useMemo(() => ids.map(id => predictionById.get(id)), [ids]);
  const ready = ids.length === 5 && !!blob && !error;
  const nativeShareAvailable = ready && canSharePng(blob);
  const themeInfo = themeById.get(theme) || themeById.get(defaultTheme);

  useEffect(() => {
    let alive = true;
    loadIllustrationAssets().then(value => { if (alive) setAssets(value); });
    return () => { alive = false; };
  }, []);
  const thumbnails = useMemo(() => assets ? Object.fromEntries([...new Set(predictions.map(p => p.imageKey))].map(key => [key, makeThumbnail(key, assets)])) : {}, [assets]);
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* private mode */ } }, [state]);
  useEffect(() => {
    if (!assets || !canvasRef.current) return;
    let alive = true;
    setBlob(null); setError('');
    try {
      renderBingo(canvasRef.current, selected, themeInfo, assets);
      if (selected.length === 5) canvasToPng(canvasRef.current).then(value => { if (alive) setBlob(value); }).catch(() => { if (alive) setError('Could not create the PNG. Try changing the moon color or reloading.'); });
    } catch { setError('The poster could not be rendered on this device.'); }
    return () => { alive = false; };
  }, [selected, themeInfo, assets]);

  function update(next) {
    setBlob(null);
    setMessage('');
    setState(next);
  }
  function download() {
    if (!ready) return;
    try { downloadPng(blob); setMessage('PNG download started.'); } catch { setMessage('Download failed. Please try again.'); }
  }
  function share() {
    if (!ready || sharing) return;
    try {
      shareOnX(blob);
      setMessage('PNG download started. Attach the downloaded image manually in X.');
    } catch { setMessage('Download failed. Download the PNG again and attach it in X.'); }
  }
  async function shareNative() {
    if (!ready || sharing) return;
    setSharing(true); setMessage('');
    try {
      const result = await sharePng(blob);
      setMessage(result === 'manual' ? 'PNG download started. Open X and attach the image manually.' : result === 'shared' ? 'Image sent to your chosen share destination.' : '');
    } catch { setMessage('Sharing failed. Download the PNG and attach it in X.'); }
    finally { setSharing(false); }
  }

  return <div className="bingo-page" style={{ '--bingo-accent': themeInfo.accent }}>
    <div className="bingo-heading"><h1>Crypto Bingo <span>'27</span></h1><p>Pick 5 predictions. Share your vision of 2027.</p></div>
    <div className="bingo-layout">
      <PredictionSelector ids={ids} toggle={id => update(prev => ({ ...prev, ids: togglePrediction(prev.ids, id) }))} reset={() => update(prev => ({ ...prev, ids: [] }))} thumbnails={thumbnails} />
      <section className="bingo-customization" id="bingo-preview" aria-label="Customize and export your poster">
        <ThemePicker theme={theme} setTheme={value => { if (value !== theme) update(prev => ({ ...prev, theme: value })); }} />
        <div className="bingo-canvas-wrap">
          {!assets && <div className="bingo-loading" role="status">Preparing artwork…</div>}
          <canvas ref={canvasRef} width={posterSize} height={posterSize} className="bingo-canvas" role="img" aria-label={'Crypto Bingo poster, ' + themeInfo.name + ', ' + selected.map(p => p.title).join(', ')} />
        </div>
        <div className="bingo-actions">
          <button type="button" className="bingo-download" disabled={!ready || sharing} onClick={download}><Download size={18} /> Download PNG</button>
          <button type="button" className="bingo-share" disabled={!ready || sharing} onClick={share}><Share2 size={18} /> Share on X</button>
        </div>
        {nativeShareAvailable && <button type="button" className="bingo-native-share" disabled={sharing} onClick={shareNative}>{sharing ? 'Sharing…' : 'Share image via device'}</button>}
        <p className="bingo-export-note" aria-live="polite">{error || message || (ids.length < 5 ? `Choose ${5 - ids.length} more prediction${ids.length === 4 ? '' : 's'} to export.` : !ready ? 'Preparing your 1600 × 1600 PNG…' : '1600 × 1600 PNG · Share on X opens the composer and downloads your image for manual attachment.')}</p>
        {message && message.includes('attach') && <a className="bingo-x-link" href={xIntent} target="_blank" rel="noopener noreferrer">Open X composer ↗</a>}
      </section>
    </div>
  </div>;
}
