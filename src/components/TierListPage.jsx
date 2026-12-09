import { useMemo, useState } from 'react';
import { ArrowDownToLine, Download, RotateCcw, Search, Share2, Sparkles } from 'lucide-react';
import ProjectIcon from './ProjectIcon';
import { getLogoUrl } from '../lib/projectLogos';
import sourceProjects from '../data/projects.json';
import './TierListPage.css';

const ROWS = [
  { id: 'S', name: 'Elite', hint: 'Top of the market', color: '#ffd46a' },
  { id: 'A', name: 'Strong', hint: 'Leading contenders', color: '#55e6f4' },
  { id: 'B', name: 'Promising', hint: 'Worth watching', color: '#ad78ff' },
  { id: 'C', name: 'Unproven', hint: 'Needs more time', color: '#61e29c' },
  { id: 'D', name: 'Weak', hint: 'Needs improvement', color: '#60a9ff' },
  { id: 'F', name: 'Avoid', hint: 'Not recommended', color: '#ff777e' },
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
const EMPTY_TIERS = () => ({ S: [], A: [], B: [], C: [], D: [], F: [] });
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
const scoreColor = (grade) => ROWS.find((row) => row.id === grade)?.color || '#ffd46a';

export default function TierListPage() {
  const [categoryId, setCategoryId] = useState('trading');
  const [ratings, setRatings] = useState(INITIAL);
  const [query, setQuery] = useState('');
  const [dragged, setDragged] = useState(null);
  const category = CATEGORIES.find((item) => item.id === categoryId);
  const isOrbital = categoryId === 'trading';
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
    const pixelScale = 2;
    const orbitalExport = categoryId === 'trading';
    const cardCounts = visibleRows.map((row) => Math.max(1, getRowProjects(row).length));
    const rowHeights = cardCounts.map((count) => 42 + Math.ceil(count / 6) * 54);
    const height = orbitalExport ? 675 : 270 + rowHeights.reduce((total, rowHeight) => total + rowHeight + 12, 0) + 70;
    const canvas = document.createElement('canvas');
    canvas.width = width * pixelScale; canvas.height = height * pixelScale;
    const ctx = canvas.getContext('2d');
    ctx.scale(pixelScale, pixelScale);
    const background = ctx.createRadialGradient(width * .52, height * .48, 35, width * .52, height * .48, width * .72);
    background.addColorStop(0, orbitalExport ? '#152039' : '#27202c');
    background.addColorStop(1, orbitalExport ? '#070b12' : '#111016');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    if (orbitalExport) {
      ctx.strokeStyle = 'rgba(142,171,218,.055)'; ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
      for (let y = 0; y < height; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
    }
    ctx.fillStyle = orbitalExport ? '#ff3d68' : '#ff3d68';
    if (!orbitalExport) {
      ctx.font = '700 18px Arial'; ctx.fillText('ZIG ANALYTICS  /  PERPS RANKING', 64, 65);
      ctx.fillStyle = '#f5f1ec'; ctx.font = '700 50px Arial'; ctx.fillText(category.title, 64, 133);
      const exportDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
      ctx.fillStyle = '#a29d97'; ctx.font = '20px Arial'; ctx.fillText(`${assigned.length} ${assigned.length === 1 ? 'protocol' : 'protocols'} ranked  ·  ${exportDate}`, 64, 174);
    }
    const logoImages = new Map();
    await Promise.all(assigned.map((project) => new Promise((resolve) => {
      const src = getLogoUrl(project.name) || (project.logoSlug ? `https://icons.llamao.fi/icons/protocols/${project.logoSlug}?w=96&h=96` : null);
      if (!src) { resolve(); return; }
      const image = new Image(); image.crossOrigin = 'anonymous'; image.onload = () => { logoImages.set(project.id, image); resolve(); }; image.onerror = resolve; image.src = src; setTimeout(resolve, 4000);
    })));
    const mascot = await new Promise((resolve) => {
      const image = new Image(); image.onload = () => resolve(image); image.onerror = () => resolve(null); image.src = '/zig-mascot-orb.png';
    });
    if (orbitalExport) {
      const cx = 600; const cy = 380;
      [180, 250, 290].forEach((radius, index) => { ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.strokeStyle = `rgba(173,198,235,${.2 - index * .045})`; ctx.setLineDash(index === 1 ? [5, 9] : []); ctx.lineWidth = 1; ctx.stroke(); });
      ctx.setLineDash([]);
      const positions = { S: { x: 480, y: 260, w: 240, h: 240, circle: true }, A: { x: 490, y: 150, w: 220, h: 108 }, B: { x: 908, y: 270, w: 238, h: 124 }, C: { x: 800, y: 505, w: 238, h: 124 }, D: { x: 162, y: 505, w: 238, h: 124 }, F: { x: 54, y: 270, w: 238, h: 124 } };
      for (const row of visibleRows) {
        const items = getRowProjects(row); const p = positions[row.id];
        const grad = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h); grad.addColorStop(0, 'rgba(255,255,255,.15)'); grad.addColorStop(.55, 'rgba(255,255,255,.06)'); grad.addColorStop(1, 'rgba(5,10,20,.94)');
        ctx.fillStyle = grad; ctx.strokeStyle = row.color; ctx.lineWidth = row.id === 'S' ? 4 : 2;
        if (p.circle) {
          ctx.beginPath(); ctx.arc(cx, cy, p.w / 2, 0, Math.PI * 2); ctx.fill(); ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, p.w / 2 - 4, 0, Math.PI * 2); ctx.clip();
          if (mascot) { ctx.globalAlpha = .22; ctx.drawImage(mascot, cx - 68, cy - 72, 136, 166); ctx.globalAlpha = 1; }
          ctx.restore(); ctx.stroke(); ctx.shadowColor = 'rgba(255,204,83,.42)'; ctx.shadowBlur = 34; ctx.stroke(); ctx.shadowBlur = 0;
        }
        else { ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 18); ctx.fill(); ctx.shadowColor = row.color; ctx.shadowBlur = 18; ctx.stroke(); ctx.shadowBlur = 0; }
        ctx.fillStyle = row.color; ctx.font = p.circle ? '700 65px Arial' : '700 36px Arial'; ctx.textAlign = 'center'; ctx.fillText(row.id, p.circle ? cx : p.x + 33, p.circle ? cy - 25 : p.y + 49);
        ctx.fillStyle = '#f1f3f7'; ctx.font = '600 13px Arial'; ctx.fillText(p.circle ? 'ELITE · TOP TIER' : row.name.toUpperCase(), p.circle ? cx : p.x + 136, p.circle ? cy + 2 : p.y + 48);
        ctx.textAlign = 'left';
        const startX = p.circle ? p.x + 25 : p.x + 18; const startY = p.circle ? cy + 32 : p.y + 70;
        if (items.length) items.slice(0, p.circle ? 3 : 2).forEach((project, index) => {
          const x = startX + (p.circle ? (index % 2) * 104 : 0); const y = startY + (p.circle ? Math.floor(index / 2) * 42 : index * 27);
          const image = logoImages.get(project.id);
          if (image) { ctx.save(); ctx.beginPath(); ctx.arc(x + 11, y + 10, 10, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(image, x + 1, y, 20, 20); ctx.restore(); }
          else { ctx.fillStyle = '#d8e0ef'; ctx.beginPath(); ctx.arc(x + 11, y + 10, 10, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#f4f6fa'; ctx.font = '600 12px Arial'; ctx.fillText(project.name, x + 27, y + 14);
        });
        if (items.length > (p.circle ? 3 : 2)) { ctx.fillStyle = '#aeb9cb'; ctx.font = '11px Arial'; ctx.fillText(`+${items.length - (p.circle ? 3 : 2)} more`, startX + (p.circle ? 0 : 28), p.circle ? startY + 68 : p.y + p.h - 10); }
        if (!items.length) { ctx.fillStyle = '#aeb9cb'; ctx.font = '11px Arial'; ctx.textAlign = 'center'; ctx.fillText('DROP A PROTOCOL', p.circle ? cx : p.x + p.w / 2, p.circle ? cy + 35 : p.y + 91); ctx.textAlign = 'left'; }
      }
      ctx.fillStyle = '#f5f1ec'; ctx.textAlign = 'left'; ctx.font = '700 18px Arial'; ctx.fillText('ZIG ANALYTICS  /  PERPS RANKING', 64, 56);
      ctx.fillStyle = '#f5f1ec'; ctx.font = '700 34px Arial'; ctx.fillText('Trading Experience', 64, 112);
      const exportDate = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
      ctx.fillStyle = '#9ca9bd'; ctx.font = '16px Arial'; ctx.fillText(`${assigned.length} ${assigned.length === 1 ? 'protocol' : 'protocols'} ranked  ·  ${exportDate}`, 64, 143);
      ctx.fillStyle = '#9ca9bd'; ctx.font = '13px Arial'; ctx.fillText('LIQUIDITY  ·  EXECUTION  ·  FEES', 820, 653);
      ctx.textAlign = 'left';
      return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    }
    if (mascot) { ctx.save(); ctx.globalAlpha = .78; ctx.drawImage(mascot, 1000, 8, 166, 203); ctx.restore(); }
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
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `zig-${categoryId}-tier-list.png`; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  const shareImage = async () => {
    const tweet = `My ${category.title} ranking on Zig Analytics #Perps`;
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(tweet)}`, '_blank', 'noopener,noreferrer');
    await downloadImage();
  };

  return (
    <section className="tierlist-page theme-neon">
      <div className="tierlist-hero">
        <div className="tierlist-hero-copy">
          <div className="tierlist-eyebrow"><Sparkles size={14} /> PERPS COMMUNITY RANKING</div>
          <h1>Perps <span>Tier List</span></h1>
          <p>Build and share your view of the onchain perps market.</p>
        </div>
        <div className="tierlist-mascot-wrap" aria-hidden="true"><img src="/zig-mascot-orb.png" alt="" /></div>
      </div>

      <div className="tierlist-controls">
        <div className="tier-category-tabs" role="tablist" aria-label="Ranking category">
          {CATEGORIES.map((item) => <button key={item.id} role="tab" aria-selected={categoryId === item.id} className={categoryId === item.id ? 'is-active' : ''} onClick={() => setCategoryId(item.id)}>{item.short}</button>)}
        </div>
      </div>

      <div className="tierlist-board">
        <div className="tierlist-board-head">
          <div><span className="tl-overline">{category.short.toUpperCase()} RANKING</span><h2>{category.title}</h2><p>{category.description}</p></div>
          <span className="tl-count">{rankedIds.size} / {projects.length} ranked</span>
        </div>
        {isOrbital ? (
          <div className="tierlist-orbit-stage">
            <div className="orbit-glow" />
            <div className="orbit-ring orbit-ring-one" />
            <div className="orbit-ring orbit-ring-two" />
            <div className="orbit-ring orbit-ring-three" />
            <div className="orbit-center tier-orbit tier-orbit-s" onDragOver={(event) => event.preventDefault()} onDrop={() => moveProject('S')}>
              <div className="orbit-tier-heading"><strong>S</strong><span>ELITE</span><b>TOP OF THE MARKET</b></div>
              <div className="orbit-projects">{getRowProjects({ id: 'S' }).length ? getRowProjects({ id: 'S' }).map((project) => <div className="orbit-project" key={project.id} draggable onDragStart={() => setDragged(project)} onDragEnd={() => setDragged(null)}><ProjectIcon name={project.name} index={project.index} size={27} logoSlug={project.logoSlug} /><span>{project.name}</span></div>) : <span className="orbit-empty">Drop best trading venues here</span>}</div>
            </div>
            {ROWS.filter((row) => row.id !== 'S').map((row) => (
              <div className={`orbit-satellite orbit-${row.id.toLowerCase()} ${dragged ? 'orbit-satellite-ready' : ''}`} key={row.id} onDragOver={(event) => event.preventDefault()} onDrop={() => moveProject(row.id)}>
                <div className="orbit-tier-heading"><strong>{row.id}</strong><span>{row.name.toUpperCase()}</span></div>
                <div className="orbit-projects">{getRowProjects(row).length ? getRowProjects(row).map((project) => <div className="orbit-project" key={project.id} draggable onDragStart={() => setDragged(project)} onDragEnd={() => setDragged(null)}><ProjectIcon name={project.name} index={project.index} size={26} logoSlug={project.logoSlug} /><span>{project.name}</span></div>) : <span className="orbit-empty">Drop protocol here</span>}</div>
              </div>
            ))}
            <div className="orbit-caption"><span>TRADING EXPERIENCE</span><i /> LIQUIDITY · EXECUTION · FEES
            </div>
          </div>
        ) : (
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
        )}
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
          <p>Download creates a full-size PNG. Share on X opens a post and downloads the image so you can attach it there.</p>
        </div>
      </div>
    </section>
  );
}
