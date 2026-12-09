import { useMemo, useState } from 'react';
import { ArrowDownToLine, Download, RotateCcw, Search, Share2, Sparkles } from 'lucide-react';
import ProjectIcon from './ProjectIcon';
import { getLogoUrl } from '../lib/projectLogos';
import sourceProjects from '../data/projects.json';
import './TierListPage.css';

const ROWS = [
  { id: 'S', name: 'Elite', hint: 'Top of the market', color: '#ff6b62' },
  { id: 'A', name: 'Strong', hint: 'Leading contenders', color: '#ffad58' },
  { id: 'B', name: 'Promising', hint: 'Worth watching', color: '#f4d35e' },
  { id: 'C', name: 'Unproven', hint: 'Needs more time', color: '#78c99b' },
  { id: 'D', name: 'Avoid', hint: 'Too many question marks', color: '#79a9e8' },
];
const CATEGORIES = [
  { id: 'trading', title: 'Trading Experience', short: 'Trading', description: 'Rate execution, liquidity, fees and the overall trading experience.', mode: 'tiers' },
  { id: 'rewards', title: 'Points & Rewards', short: 'Points', description: 'Rank farming progress from F (0 / not farming) up to S (1,000+ points).', mode: 'score' },
  { id: 'security', title: 'Security & Trust', short: 'Security', description: 'Rate audits, transparency, uptime, custody and incident history.', mode: 'tiers' },
];
const MORE_PERPS = [
  ['ApeX', 'apex'], ['Jupiter Perps', 'jupiter-perpetual-exchange'], ['Drift', 'drift-trade'], ['dYdX', 'dydx'], ['GMX', 'gmx'],
  ['Paradex', 'paradex'], ['Aevo', 'aevo'], ['Orderly', 'orderly-network'], ['Injective', 'injective'], ['Vertex', 'vertex-protocol'],
  ['Decibel', 'decibel'], ['Avantis', 'avantis'], ['KiloEx', 'kiloex'], ['Phoenix', 'phoenix'], ['Vela', 'vela-exchange'],
];
const KNOWN = new Set(sourceProjects.filter((p) => p.is_active !== false && p.category !== 'Trading execution').map((p) => p.name.toLowerCase()));
const projects = [
  ...sourceProjects.filter((p) => p.is_active !== false && p.category !== 'Trading execution'),
  ...MORE_PERPS.filter(([name]) => !KNOWN.has(name.toLowerCase())).map(([name, logoSlug]) => ({ name, category: 'Perps', logoSlug })),
].map((p, index) => ({ ...p, id: p.name, index }));
const EMPTY_TIERS = () => ({ S: [], A: [], B: [], C: [], D: [] });
const EMPTY_CATEGORY = () => ({ tiers: EMPTY_TIERS(), scores: {} });
const INITIAL = () => Object.fromEntries(CATEGORIES.map(({ id }) => [id, EMPTY_CATEGORY()]));
const SCORE_ROWS = [
  { id: 'S', name: '1,000+', hint: 'Exceptional', min: 1000, max: Infinity },
  { id: 'A', name: '500–999', hint: 'Strong', min: 500, max: 999 },
  { id: 'B', name: '100–499', hint: 'Average', min: 100, max: 499 },
  { id: 'C', name: '10–99', hint: 'Below average', min: 10, max: 99 },
  { id: 'D', name: '1–9', hint: 'Weak', min: 1, max: 9 },
  { id: 'F', name: '0 · Not farming', hint: 'No points earned', min: 0, max: 0 },
];
const scoreTier = (score) => SCORE_ROWS.find((row) => score >= row.min && score <= row.max)?.id || 'B';
const scoreColor = (grade) => grade === 'F' ? '#777987' : ROWS.find((row) => row.id === grade)?.color || '#f4d35e';

export default function TierListPage() {
  const [categoryId, setCategoryId] = useState('trading');
  const [ratings, setRatings] = useState(INITIAL);
  const [query, setQuery] = useState('');
  const [dragged, setDragged] = useState(null);
  const [style, setStyle] = useState('neon');
  const category = CATEGORIES.find((item) => item.id === categoryId);
  const current = ratings[categoryId];
  const rankedIds = useMemo(() => new Set([...Object.values(current.tiers).flat().map((p) => p.id), ...Object.keys(current.scores)]), [current]);
  const pool = projects.filter((p) => !rankedIds.has(p.id) && p.name.toLowerCase().includes(query.toLowerCase()));
  const visibleRows = category.mode === 'score' ? SCORE_ROWS : ROWS;
  const getRowProjects = (row) => category.mode === 'score'
    ? projects.filter((p) => current.scores[p.id] != null && scoreTier(current.scores[p.id]) === row.id)
      .sort((a, b) => current.scores[b.id] - current.scores[a.id])
    : current.tiers[row.id];

  const moveProject = (target) => {
    if (!dragged) return;
    setRatings((state) => {
      const next = { ...state, [categoryId]: { ...state[categoryId], tiers: Object.fromEntries(Object.entries(state[categoryId].tiers).map(([key, values]) => [key, values.filter((p) => p.id !== dragged.id)])), scores: { ...state[categoryId].scores } } };
      delete next[categoryId].scores[dragged.id];
      if (target !== 'pool') {
        if (category.mode === 'score') next[categoryId].scores[dragged.id] = ({ S: 1500, A: 700, B: 300, C: 50, D: 5, F: 0 })[target];
        else next[categoryId].tiers[target] = [...next[categoryId].tiers[target], dragged];
      }
      return next;
    });
    setDragged(null);
  };
  const updateScore = (id, value) => setRatings((state) => ({ ...state, [categoryId]: { ...state[categoryId], scores: { ...state[categoryId].scores, [id]: Number(value) } } }));
  const resetCategory = () => setRatings((state) => ({ ...state, [categoryId]: EMPTY_CATEGORY() }));

  const drawShareImage = async () => {
    const assigned = category.mode === 'score'
      ? projects.filter((p) => current.scores[p.id] != null)
      : Object.values(current.tiers).flat();
    const width = 1200;
    const cardCounts = visibleRows.map((row) => Math.max(1, getRowProjects(row).length));
    const rowHeights = cardCounts.map((count) => 42 + Math.ceil(count / 6) * 54);
    const height = 270 + rowHeights.reduce((total, rowHeight) => total + rowHeight + 12, 0) + 70;
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = style === 'arcade' ? '#11101b' : style === 'terminal' ? '#101816' : '#17191d';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = style === 'arcade' ? '#d989ff' : style === 'terminal' ? '#78e1ad' : '#f18a68';
    ctx.font = '700 18px Arial'; ctx.fillText('ZIG ANALYTICS  /  PERPS RANKING', 64, 65);
    ctx.fillStyle = '#f5f1ec'; ctx.font = '700 50px Arial'; ctx.fillText(category.title, 64, 133);
    ctx.fillStyle = '#a29d97'; ctx.font = '20px Arial'; ctx.fillText(`${assigned.length} protocols ranked  ·  ${new Date().toLocaleDateString()}`, 64, 174);
    const logoImages = new Map();
    await Promise.all(assigned.map((project) => new Promise((resolve) => {
      const src = getLogoUrl(project.name) || (project.logoSlug ? `https://icons.llamao.fi/icons/protocols/${project.logoSlug}?w=96&h=96` : null);
      if (!src) { resolve(); return; }
      const image = new Image(); image.crossOrigin = 'anonymous'; image.onload = () => { logoImages.set(project.id, image); resolve(); }; image.onerror = resolve; image.src = src;
    })));
    let y = 220;
    for (let rowIndex = 0; rowIndex < visibleRows.length; rowIndex += 1) {
      const row = visibleRows[rowIndex];
      const items = getRowProjects(row);
      const color = category.mode === 'score' ? scoreColor(row.id) : row.color;
      const rowHeight = rowHeights[rowIndex];
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(64, y, 132, rowHeight, 12); ctx.fill();
      ctx.fillStyle = '#211c19'; ctx.font = '700 27px Arial'; ctx.textAlign = 'center'; ctx.fillText(row.id, 130, y + 34);
      ctx.font = '600 14px Arial'; ctx.fillText(category.mode === 'score' ? row.name : row.name, 130, y + 56); ctx.textAlign = 'left';
      ctx.fillStyle = '#22252a'; ctx.beginPath(); ctx.roundRect(211, y, width - 275, rowHeight, 12); ctx.fill();
      for (let itemIndex = 0; itemIndex < items.length; itemIndex += 1) {
        const project = items[itemIndex];
        const col = itemIndex % 6; const line = Math.floor(itemIndex / 6);
        const x = 227 + col * 153; const cy = y + 9 + line * 54;
        ctx.fillStyle = '#303339'; ctx.beginPath(); ctx.arc(x + 16, cy + 16, 16, 0, Math.PI * 2); ctx.fill();
        const image = logoImages.get(project.id);
        if (image) { ctx.save(); ctx.beginPath(); ctx.arc(x + 16, cy + 16, 15, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(image, x + 1, cy + 1, 30, 30); ctx.restore(); }
        else { ctx.fillStyle = '#f1eee9'; ctx.font = '700 13px Arial'; ctx.textAlign = 'center'; ctx.fillText(project.name.slice(0, 1), x + 16, cy + 21); ctx.textAlign = 'left'; }
        const label = category.mode === 'score' ? `${project.name}  ${current.scores[project.id]}` : project.name;
        ctx.fillStyle = '#f2eee9'; ctx.font = '600 15px Arial'; ctx.fillText(label, x + 39, cy + 22);
      }
      if (!items.length) { ctx.fillStyle = '#77736f'; ctx.font = '16px Arial'; ctx.fillText('—', 234, y + 44); }
      y += rowHeight + 12;
    }
    ctx.fillStyle = '#77736f'; ctx.font = '16px Arial'; ctx.fillText('Make your own ranking at Zig Analytics', 64, height - 36);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  };
  const downloadImage = async () => {
    const blob = await drawShareImage(); if (!blob) return;
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `zig-${categoryId}-tier-list.png`; link.click(); URL.revokeObjectURL(link.href);
  };
  const shareImage = async () => {
    const blob = await drawShareImage(); if (!blob) return;
    const file = new File([blob], `zig-${categoryId}-tier-list.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: `${category.title} ranking`, text: 'My perps ranking' }); return; }
    await downloadImage();
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(`My ${category.title} ranking from Zig Analytics — attaching the downloaded image.`)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className={`tierlist-page theme-${style}`}>
      <div className="tierlist-hero">
        <div className="tierlist-hero-copy">
          <div className="tierlist-eyebrow"><Sparkles size={14} /> PERPS COMMUNITY RANKING</div>
          <h1>Perps <span>Tier List</span></h1>
          <p>Build and share your view of the onchain perps market.</p>
        </div>
        <div className="tierlist-city-art" aria-hidden="true"><i>Ζ</i><b>◈</b><em>₿</em></div>
      </div>

      <div className="tierlist-controls">
        <div className="tier-category-tabs" role="tablist" aria-label="Ranking category">
          {CATEGORIES.map((item) => <button key={item.id} role="tab" aria-selected={categoryId === item.id} className={categoryId === item.id ? 'is-active' : ''} onClick={() => setCategoryId(item.id)}>{item.short}</button>)}
        </div>
        <div className="tier-style-picker"><span>Preview style</span>{[['neon', 'Neon city'], ['arcade', 'Arcade'], ['terminal', 'Terminal']].map(([id, label]) => <button key={id} className={style === id ? 'is-active' : ''} onClick={() => setStyle(id)}>{label}</button>)}</div>
      </div>

      <div className="tierlist-board">
        <div className="tierlist-board-head">
          <div><span className="tl-overline">{category.short.toUpperCase()} RANKING</span><h2>{category.title}</h2><p>{category.description}</p></div>
          <span className="tl-count">{rankedIds.size} / {projects.length} ranked</span>
        </div>
        <div className="tierlist-rows">
          {visibleRows.map((row) => {
            const rowProjects = getRowProjects(row);
            return <div className={`tier-row ${dragged ? 'tier-row-ready' : ''}`} key={row.id} onDragOver={(event) => event.preventDefault()} onDrop={() => moveProject(row.id)}>
              <div className="tier-label" style={{ '--tier-color': category.mode === 'score' ? scoreColor(row.id) : row.color }}><strong>{row.id}</strong><span>{row.name}</span></div>
              <div className="tier-dropzone">
                {rowProjects.length ? rowProjects.map((project) => <div className={`tier-project ${category.mode === 'score' ? 'tier-project-scored' : ''}`} key={project.id} draggable onDragStart={() => setDragged(project)} onDragEnd={() => setDragged(null)}>
                  <ProjectIcon name={project.name} index={project.index} size={30} logoSlug={project.logoSlug} /><span className="tier-project-name">{project.name}</span>
                  {category.mode === 'score' && <label className="score-control"><input aria-label={`${project.name} score slider`} type="range" min="0" max="10000" step="10" value={Math.min(current.scores[project.id], 10000)} onChange={(event) => updateScore(project.id, event.target.value)} onDragStart={(event) => event.preventDefault()} /><input className="score-number" aria-label={`${project.name} points`} type="number" min="0" step="1" value={current.scores[project.id]} onChange={(event) => updateScore(project.id, event.target.value === '' ? 0 : event.target.value)} onDragStart={(event) => event.preventDefault()} /></label>}
                </div>) : <span className="tier-placeholder">{row.hint} <span>Drop here</span></span>}
              </div>
            </div>;
          })}
        </div>
        <div className="tierlist-pool" onDragOver={(event) => event.preventDefault()} onDrop={() => moveProject('pool')}>
          <div className="pool-head"><div><span className="tl-overline">THE PROTOCOL POOL</span><h3>Unranked perps <span>{pool.length}</span></h3></div><label className="pool-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a protocol" /></label></div>
          <div className="pool-list">{pool.length ? pool.map((project) => <button className="pool-project" key={project.id} draggable onDragStart={() => setDragged(project)} onDragEnd={() => setDragged(null)} title={`Drag ${project.name} into a tier`}>
            <ProjectIcon name={project.name} index={project.index} size={30} logoSlug={project.logoSlug} /><span>{project.name}</span><ArrowDownToLine size={14} className="pool-drag-icon" />
          </button>) : <div className="pool-empty">{query ? 'No protocols match your search.' : 'All protocols are ranked. Drag one here to unrank it.'}</div>}</div>
          <div className="pool-tip">Drag exchanges into a tier. For Points, adjust the slider or enter an exact value; 1,000+ is S.</div>
        </div>
      </div>
      <div className="tier-share-panel">
        <div className="share-preview-wrap">
          <div className="share-preview-label"><span className="preview-eye">◉</span> SHAREABLE PREVIEW</div>
          <div className="share-preview-card">
            <div className="share-preview-rows">{visibleRows.map((row) => <div className="share-preview-row" key={row.id}>
              <strong style={{ '--tier-color': category.mode === 'score' ? scoreColor(row.id) : row.color }}>{row.id}</strong>
              <div>{getRowProjects(row).slice(0, 5).map((project) => <ProjectIcon key={project.id} name={project.name} index={project.index} size={22} logoSlug={project.logoSlug} />)}</div>
            </div>)}</div>
            <div className="share-preview-brand"><span>Z</span><b>ZigAnalytics</b><strong>{category.title}</strong><small>{category.short} · {rankedIds.size} ranked</small></div>
          </div>
        </div>
        <div className="share-actions-wrap">
          <div className="share-actions"><button className="tl-button tl-button-quiet" onClick={resetCategory}><RotateCcw size={15} /> Reset ranking</button><button className="tl-button tl-button-quiet" onClick={downloadImage}><Download size={16} /> Download PNG</button><button className="tl-button tl-button-primary" onClick={shareImage}><Share2 size={16} /> Share on X</button></div>
          <p>Your current {category.title} ranking will be exported as a high-quality image with Zig Analytics branding.</p>
        </div>
      </div>
    </section>
  );
}
