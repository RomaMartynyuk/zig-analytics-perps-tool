// Original deterministic Canvas artwork. All rendering happens locally.
const TAU = 2 * Math.PI;
export function random(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}
export function rgba(hex, alpha) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
}
function poly(ctx, points, fill, stroke, width = 2) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function ellipse(ctx, x, y, rx, ry, fill, stroke, width = 2) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}
function gradient(ctx, x1, y1, x2, y2, stops) {
  const g = ctx.createLinearGradient(x1, y1, x2, y2); stops.forEach(([p, c]) => g.addColorStop(p, c)); return g;
}
function glow(ctx, x, y, radius, color, opacity = .35) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba(color, opacity)); g.addColorStop(.42, rgba(color, opacity * .27)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
const palette = {
  bitcoin: '#FFB34A', ethereum: '#92A8FF', hyperliquid: '#79EDCE', solana: '#AC85FF', satoshi: '#F7B15C',
  shield: '#6CB9FF', chart: '#76F2C3', rwa: '#E2C180', bank: '#B0BFE4', base: '#5688FF',
  fox: '#FF8D45', token: '#B29AFF', stable: '#67D4AF', broken: '#FF807A', rocket: '#71BCFF', gem: '#E2A2FF',
};
function medal(ctx, color, label) {
  const gold = color === palette.bitcoin || color === palette.satoshi;
  const dark = gold ? '#75421A' : '#27334D';
  const rim = gradient(ctx, -70, -75, 80, 75, [[0, '#fff5d8'], [.22, color], [.48, dark], [.7, color], [1, '#f9f4dd']]);
  ellipse(ctx, 8, 8, 76, 77, dark, color, 3);
  ellipse(ctx, 0, 0, 77, 77, rim);
  ellipse(ctx, 0, 0, 67, 67, gradient(ctx, -50, -60, 50, 67, [[0, color], [.47, dark], [1, color]]), '#fff0c7', 2);
  ellipse(ctx, 0, 0, 59, 59, null, rgba(color, .9), 2);
  for (let i = 0; i < 48; i++) {
    const a = i * TAU / 48;
    ctx.beginPath(); ctx.moveTo(Math.cos(a)*68, Math.sin(a)*68); ctx.lineTo(Math.cos(a)*74, Math.sin(a)*74); ctx.strokeStyle = '#1f1929aa'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.font = 'bold 78px Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#171421aa'; ctx.fillText(label, 3, 6);
  ctx.fillStyle = '#fff5d6'; ctx.fillText(label, 0, 1);
}
export function drawIllustration(ctx, key, x, y, size, assets = {}) {
  const color = palette[key] || '#B29AFF';
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 200, size / 200);
  glow(ctx, 0, 0, 100, color, .35);
  ellipse(ctx, 0, 78, 69, 12, rgba(color, .08), rgba(color, .28), 1);
  const metal = gradient(ctx, -85, -90, 78, 90, [[0, '#ffffff'], [.26, color], [.55, '#27334c'], [.78, color], [1, '#141522']]);
  const shine = gradient(ctx, -75, -75, 75, 75, [[0, '#ffffff'], [.5, color], [1, '#34405e']]);
  ctx.shadowColor = rgba(color, .48); ctx.shadowBlur = 12;
  if (key === 'bitcoin' || key === 'token' || key === 'stable') {
    ctx.rotate(-.12); medal(ctx, color, key === 'bitcoin' ? '₿' : key === 'stable' ? '$' : '✦');
  } else if (key === 'ethereum' || key === 'gem') {
    const top = key === 'gem' ? -63 : -91;
    poly(ctx, [[0, top], [-55, 10], [0, 39], [55, 10]], metal, '#eff4ff', 1.5);
    poly(ctx, [[0, top], [0, 39], [55, 10]], '#3e4b81', color, 1.5);
    poly(ctx, [[0, top], [-55, 10], [0, 0]], '#c6d4ff', '#e5eeff', 1);
    poly(ctx, [[-55, 20], [0, 50], [55, 20], [0, 91]], metal, color, 1.5);
    poly(ctx, [[0, 50], [55, 20], [0, 91]], '#536398');
  } else if (key === 'hyperliquid' && assets.hyperliquid) {
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 73, 0, TAU); ctx.clip();
    ctx.drawImage(assets.hyperliquid, -73, -73, 146, 146); ctx.restore();
    ellipse(ctx, 0, 0, 74, 74, null, '#9affdc', 3);
  } else if (key === 'solana') {
    const colors = ['#69F6C3', '#A79DFF', '#9A64FA'];
    for (let i = 0; i < 3; i++) {
      const yy = -50 + i * 39;
      poly(ctx, [[-58, yy], [74, yy], [52, yy+23], [-78, yy+23]], gradient(ctx, -70, yy, 70, yy+23, [[0, '#f0faff'], [.3, colors[i]], [1, '#5637ab']]), colors[i], 1);
    }
  } else if (key === 'base') {
    ellipse(ctx, 0, 0, 73, 73, gradient(ctx,-60,-60,65,65,[[0,'#80a9ff'],[.35,'#184cff'],[1,'#071e85']]), '#b6ccff', 2);
    ctx.fillStyle = '#f8fbff'; ctx.fillRect(-72, -5, 90, 10);
  } else if (key === 'fox') {
    poly(ctx, [[-68,-75],[-38,-38],[38,-38],[68,-75],[78,19],[40,64],[0,43],[-40,64],[-78,19]], metal, '#ffd7a4');
    poly(ctx, [[-68,-75],[-38,-38],[-9,12],[-78,19]], '#d66b25');
    poly(ctx, [[68,-75],[38,-38],[9,12],[78,19]], '#e78d3c');
    poly(ctx, [[-78,19],[-9,12],[0,43],[-40,64]], '#ffe1b3');
    poly(ctx, [[78,19],[9,12],[0,43],[40,64]], '#ffe1b3');
    poly(ctx, [[-9,12],[9,12],[0,43]], '#49232c');
    poly(ctx, [[-56,6],[-24,16],[-37,24]], '#271e24'); poly(ctx, [[56,6],[24,16],[37,24]], '#271e24');
  } else if (key === 'shield') {
    poly(ctx, [[0,-82],[67,-52],[59,19],[37,53],[0,80],[-37,53],[-59,19],[-67,-52]], metal, '#e4faff', 2);
    poly(ctx, [[0,-64],[49,-42],[43,16],[24,42],[0,58],[-24,42],[-43,16],[-49,-42]], '#0b1a36', color, 2);
    ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-35, -1); ctx.lineTo(-8, 24); ctx.lineTo(34, -28); ctx.stroke();
  } else if (key === 'rocket') {
    ctx.rotate(.4);
    poly(ctx, [[-15,38],[0,94],[15,38]], gradient(ctx,0,40,0,94,[[0,'#fff9d2'],[.4,'#ffaf58'],[1,'#17206600']]));
    poly(ctx, [[-26,-4],[-57,52],[-22,42],[22,42],[57,52],[26,-4]], metal, color);
    ctx.beginPath(); ctx.moveTo(0,-88); ctx.bezierCurveTo(-35,-55,-39,-9,-24,45); ctx.lineTo(24,45); ctx.bezierCurveTo(39,-9,35,-55,0,-88); ctx.fillStyle = shine; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke();
    ellipse(ctx, 0, -27, 15, 15, '#0d203e', '#a1eaff', 3);
  } else if (key === 'satoshi') {
    medal(ctx, color, '₿');
    // A tiny anonymous silhouette inside the coin, not a foreground character.
    ctx.shadowBlur = 0; ellipse(ctx, 0, -12, 26, 30, '#211929');
    ctx.beginPath(); ctx.moveTo(-46, 49); ctx.quadraticCurveTo(-42, 12, 0, 13); ctx.quadraticCurveTo(42,12,46,49); ctx.fillStyle='#211929'; ctx.fill();
    ctx.font='bold 36px Arial';ctx.fillStyle='#ffe3a3';ctx.textAlign='center';ctx.fillText('?',0,-2);
  } else if (key === 'rwa' || key === 'bank') {
    poly(ctx, [[-79,-39],[0,-84],[79,-39]], shine, color);
    ctx.fillStyle = metal; ctx.fillRect(-77,-36,154,9); ctx.fillRect(-76,48,152,13); ctx.fillRect(-86,62,172,10);
    for (let i=0;i<4;i++) { ctx.fillStyle=shine;ctx.fillRect(-59+i*37,-24,14,70); ctx.fillStyle='#202446';ctx.fillRect(-45+i*37,-24,5,70); }
    if (key === 'rwa') { ctx.save();ctx.translate(46,39);ctx.scale(.54,.54);medal(ctx,'#E2C180','$');ctx.restore(); }
  } else if (key === 'chart' || key === 'broken') {
    const values = key === 'chart' ? [38,65,51,108] : [108,72,86,32];
    values.forEach((h,i) => {
      const xx = -72+i*39; ctx.fillStyle = metal; ctx.fillRect(xx, 55-h, 25, h);
      poly(ctx, [[xx,55-h],[xx+9,47-h],[xx+34,47-h],[xx+25,55-h]], shine);
      poly(ctx, [[xx+25,55-h],[xx+34,47-h],[xx+34,47],[xx+25,55]], '#27334c');
    });
    ctx.strokeStyle = color;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-73, key === 'chart' ? 0:-71);ctx.lineTo(-30,key==='chart'?-38:-25);ctx.lineTo(7,key==='chart'?-22:-40);ctx.lineTo(72,key==='chart'?-80:36);ctx.stroke();
  } else medal(ctx,color,'✦');
  ctx.restore();
}
function loadLocalImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}
export async function loadIllustrationAssets() {
  const [hyperliquid, backdrop] = await Promise.all([
    loadLocalImage('/logos/hyperliquid.png'),
    loadLocalImage('/bingo/lunar-landscape-v2.jpg'),
  ]);
  return { hyperliquid, backdrop };
}
export function makeThumbnail(key, assets) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 96;
  drawIllustration(canvas.getContext('2d'), key, 48, 48, 92, assets);
  return canvas.toDataURL('image/png');
}

function moon(ctx, accent) {
  const r = 309, cx = 800, cy = 252;
  glow(ctx, cx, cy, 600, accent, .64);
  // A shaded lunar surface with deterministic craters and texture.
  const surface = document.createElement('canvas'); surface.width = surface.height = 620;
  const mc = surface.getContext('2d');
  const rand = random(2067);
  const rgb = [1,3,5].map(i => parseInt(accent.slice(i,i+2),16));
  const pixels = mc.createImageData(620,620);
  const craters = Array.from({length: 78}, () => [rand()*620, rand()*620, 7+rand()**2*68, rand()*.5+.25]);
  for (let y=0;y<620;y++) for(let x=0;x<620;x++) {
    const dx=(x-310)/310,dy=(y-310)/310, d=dx*dx+dy*dy;
    if(d>1) continue;
    const z=Math.sqrt(1-d);
    let terrain=.5+ .10*Math.sin(x*.042+y*.028)+.09*Math.cos(y*.082-x*.03)+.08*Math.sin(x*.21)*Math.cos(y*.17)+(rand()-.5)*.18;
    for(const [px,py,rad,depth] of craters) {
      if(Math.abs(px-x)>rad*1.14 || Math.abs(py-y)>rad*1.14)continue;
      const q=Math.hypot(x-px,y-py)/rad;
      if(q<.92)terrain-=depth*.28*(1-q*.5);
      else if(q<1.12)terrain+=depth*.19*(1-Math.abs(q-1)/.12);
    }
    const light=Math.max(.015, -.42*dx-.57*dy+.63*z);
    const rim=Math.pow(1-z,5)*Math.max(0,-dx*.4-dy*.6+.2);
    const brightness=Math.max(0, terrain*light*.9+rim*.53);
    const i=(y*620+x)*4;
    for(let k=0;k<3;k++)pixels.data[i+k]=Math.min(255, 7+rgb[k]*brightness*.88+brightness*54);
    pixels.data[i+3]=255;
  }
  mc.putImageData(pixels,0,0);
  ctx.save();ctx.shadowColor=accent;ctx.shadowBlur=35;
  ellipse(ctx,cx,cy,r,r,'#100e1b',rgba(accent,.8),3);
  ctx.restore();
  ctx.drawImage(surface,cx-r,cy-r,r*2,r*2);
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,r-.8,2.8,5.7);ctx.strokeStyle=rgba(accent,.94);ctx.lineWidth=3;ctx.shadowColor=accent;ctx.shadowBlur=16;ctx.stroke();ctx.restore();
}
function mountainLayer(ctx, accent, seed, base, amplitude, tint) {
  const rand=random(seed);
  const pts=[[0,base]];
  for(let x=0;x<=1600;x+=32) {
    const envelope=.40+.60*Math.sin((x+100)*.0024)**2;
    pts.push([x,base-(rand()*.65+.35)*amplitude*envelope]);
  }
  pts.push([1600,base]);
  poly(ctx,[...pts,[1600,1600],[0,1600]],gradient(ctx,0,base-amplitude,0,1600,[[0,rgba(accent,tint)],[.18,'#171225'],[.75,'#060611'],[1,'#04040b']]));
  for(let i=1;i<pts.length-2;i++) {
    const [x,y]=pts[i], [nx,ny]=pts[i+1];
    poly(ctx,[[x,y],[nx,ny],[nx+35, Math.min(1600,ny+170+rand()*110)]],rgba(accent,rand()*tint*.55));
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(nx,ny);ctx.strokeStyle=rgba(accent,tint*.8);ctx.lineWidth=1.8;ctx.stroke();
  }
}
let backgroundCache;
// Relight the neutral photographic plate by region. Color blending retains
// the original lunar geology, atmospheric depth and natural mountain contour.
function renderLandscape(c, backdrop, accent) {
  c.drawImage(backdrop, 0, 0, 1600, 1600);
  c.save();

  // Stronger color on the moon; gradually fade to neutral stars at the edges.
  c.globalCompositeOperation = 'color';
  const lunar = c.createRadialGradient(800, 260, 90, 800, 260, 720);
  lunar.addColorStop(0, rgba(accent, .94));
  lunar.addColorStop(.45, rgba(accent, .92));
  lunar.addColorStop(.75, rgba(accent, .4));
  lunar.addColorStop(1, rgba(accent, 0));
  c.fillStyle = lunar;
  c.fillRect(0, 0, 1600, 1050);

  // Grade only the horizon and mountain surfaces rather than the whole image.
  const horizon = c.createLinearGradient(0, 950, 0, 1600);
  horizon.addColorStop(0, rgba(accent, 0));
  horizon.addColorStop(.45, rgba(accent, .52));
  horizon.addColorStop(.75, rgba(accent, .75));
  horizon.addColorStop(1, rgba(accent, .18));
  c.fillStyle = horizon;
  c.fillRect(0, 950, 1600, 650);
  c.globalCompositeOperation = 'screen';
  glow(c, 800, 190, 720, accent, .17);
  glow(c, 120, 870, 620, accent, .07);
  glow(c, 1480, 890, 620, accent, .08);
  glow(c, 800, 1360, 560, accent, .10);
  c.restore();

  // Keep the text areas quiet and the small brand label legible.
  c.fillStyle = gradient(c,0,1360,0,1600,[[0,'#03040b00'],[.75,'#03040b55'],[1,'#03040bb8']]);
  c.fillRect(0,1360,1600,240);
}

export function drawSpace(ctx, accent, backdrop = null) {
  if (backgroundCache?.accent === accent && backgroundCache.backdrop === backdrop) { ctx.drawImage(backgroundCache.canvas,0,0); return; }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1600;
  const c=canvas.getContext('2d');
  if (backdrop) {
    renderLandscape(c, backdrop, accent);
    backgroundCache = { accent, backdrop, canvas };
    ctx.drawImage(canvas, 0, 0);
    return;
  }
  // Network-independent emergency fallback if the bundled image cannot load.
  c.fillStyle=gradient(c,0,0,1200,1600,[[0,'#05050e'],[.46,'#101021'],[1,'#04040b']]);c.fillRect(0,0,1600,1600);
  const rand=random(2027);
  for(let i=0;i<38;i++)glow(c,rand()*1600,rand()*1400,120+rand()*420,accent,.015+rand()*.045);
  glow(c,800,370,920,accent,.2);glow(c,1200,1180,640,accent,.18);glow(c,280,1350,540,accent,.18);
  moon(c,accent);
  for(let i=0;i<680;i++){
    const x=rand()*1600,y=rand()*1530;
    if(Math.hypot(x-800,y-252)<314)continue;
    const r=rand()**3*2.1+.25;
    ellipse(c,x,y,r,r,rand()>.85?rgba(accent,.85):`rgba(235,240,255,${.14+rand()*.64})`);
    if(r>2.05){glow(c,x,y,12,accent,.45);c.strokeStyle='#f3ecffc0';c.lineWidth=.8;c.beginPath();c.moveTo(x-6,y);c.lineTo(x+6,y);c.moveTo(x,y-6);c.lineTo(x,y+6);c.stroke();}
  }
  mountainLayer(c,accent,674,1460,300,.24);
  mountainLayer(c,accent,146,1550,250,.19);
  mountainLayer(c,accent,835,1630,180,.13);
  c.fillStyle=gradient(c,0,1440,0,1600,[[0,'#05050b00'],[1,'#04040bf2']]);c.fillRect(0,1440,1600,160);
  backgroundCache={accent,backdrop,canvas};ctx.drawImage(canvas,0,0);
}
