import { useMemo, useState } from 'react';
import { ArrowDownToLine, RotateCcw, Search, Share2, Sparkles } from 'lucide-react';
import ProjectIcon from './ProjectIcon';
import projects from '../data/projects.json';
import './TierListPage.css';

const ROWS = [
  { id: 'S', name: 'Elite', hint: 'Top of the market', color: '#ff6b62' },
  { id: 'A', name: 'Strong', hint: 'Leading contenders', color: '#ffad58' },
  { id: 'B', name: 'Promising', hint: 'Worth watching', color: '#f4d35e' },
  { id: 'C', name: 'Unproven', hint: 'Needs more time', color: '#78c99b' },
  { id: 'D', name: 'Avoid', hint: 'Too many question marks', color: '#79a9e8' },
];

const INITIAL_TIERS = { S: [], A: [], B: [], C: [], D: [] };

export default function TierListPage() {
  const [tiers, setTiers] = useState(INITIAL_TIERS);
  const [query, setQuery] = useState('');
  const [dragged, setDragged] = useState(null);
  const placed = useMemo(() => new Set(Object.values(tiers).flat().map((p) => p.id)), [tiers]);
  const pool = projects.map((project, index) => ({ ...project, id: project.name, index }))
    .filter((p) => !placed.has(p.id) && p.name.toLowerCase().includes(query.toLowerCase()));

  const moveProject = (target) => {
    if (!dragged) return;
    setTiers((current) => {
      const next = Object.fromEntries(Object.entries(current).map(([key, values]) => [key, values.filter((p) => p.id !== dragged.id)]));
      if (target !== 'pool') next[target] = [...next[target], dragged];
      return next;
    });
    setDragged(null);
  };

  const reset = () => setTiers({ S: [], A: [], B: [], C: [], D: [] });
  const copyShare = async () => {
    const summary = ROWS.map((row) => `${row.id}: ${tiers[row.id].map((p) => p.name).join(', ') || '—'}`).join('\n');
    await navigator.clipboard?.writeText(`Perps Tier List\n${summary}`);
  };

  return (
    <section className="tierlist-page">
      <div className="tierlist-hero">
        <div className="tierlist-hero-copy">
          <div className="tierlist-eyebrow"><Sparkles size={14} /> COMMUNITY RANKING</div>
          <h1>Perps <span>Tier List</span></h1>
          <p>Rank the perpetual exchanges shaping onchain markets.</p>
        </div>
        <div className="tierlist-hero-art" aria-hidden="true"><span>PERPS</span><b>↗</b></div>
        <div className="tierlist-actions">
          <button className="tl-button tl-button-quiet" onClick={reset}><RotateCcw size={15} /> Reset</button>
          <button className="tl-button tl-button-primary" onClick={copyShare}><Share2 size={15} /> Copy ranking</button>
        </div>
      </div>

      <div className="tierlist-board">
        <div className="tierlist-board-head">
          <div><span className="tl-overline">YOUR MARKET MAP</span><h2>Drag protocols into a tier</h2></div>
          <span className="tl-count">{Object.values(tiers).flat().length} / {projects.length} ranked</span>
        </div>
        <div className="tierlist-rows">
          {ROWS.map((row) => (
            <div className={`tier-row ${dragged ? 'tier-row-ready' : ''}`} key={row.id} onDragOver={(event) => event.preventDefault()} onDrop={() => moveProject(row.id)}>
              <div className="tier-label" style={{ '--tier-color': row.color }}><strong>{row.id}</strong><span>{row.name}</span></div>
              <div className="tier-dropzone">
                {tiers[row.id].length ? tiers[row.id].map((project) => (
                  <button className="tier-project" key={project.id} draggable onDragStart={() => setDragged(project)} onDragEnd={() => setDragged(null)} title={`Move ${project.name}`}>
                    <ProjectIcon name={project.name} index={project.index} size={30} /><span>{project.name}</span>
                  </button>
                )) : <span className="tier-placeholder">{row.hint} <span>Drop here</span></span>}
              </div>
            </div>
          ))}
        </div>
        <div className="tierlist-pool" onDragOver={(event) => event.preventDefault()} onDrop={() => moveProject('pool')}>
          <div className="pool-head"><div><span className="tl-overline">THE PROTOCOL POOL</span><h3>Unranked exchanges <span>{pool.length}</span></h3></div><label className="pool-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a protocol" /></label></div>
          <div className="pool-list">{pool.length ? pool.map((project) => (
            <button className="pool-project" key={project.id} draggable onDragStart={() => setDragged(project)} onDragEnd={() => setDragged(null)} title={`Drag ${project.name} into a tier`}>
              <ProjectIcon name={project.name} index={project.index} size={30} /><span>{project.name}</span><ArrowDownToLine size={14} className="pool-drag-icon" />
            </button>
          )) : <div className="pool-empty">{query ? 'No protocols match your search.' : 'All protocols are ranked. Drag one here to unrank it.'}</div>}</div>
          <div className="pool-tip">Drag and drop to build your ranking. Your changes stay in this session.</div>
        </div>
      </div>
    </section>
  );
}
