import { drawIllustration, drawSpace, rgba } from './bingoArt.js';

export const posterSize = 1600;
export const cardSlots = [
  [118, 500], [590, 500], [1062, 500],
  [354, 955], [826, 955],
];
const cardWidth = 420, cardHeight = 410;
function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
function words(ctx, text, maxWidth) {
  const lines=[]; let line='';
  for(const word of text.split(' ')) {
    const next=line?line+' '+word:word;
    if(line && ctx.measureText(next).width>maxWidth){lines.push(line);line=word;}else line=next;
  }
  if(line)lines.push(line);
  return lines;
}
export function fitTitle(ctx, title, maxWidth) {
  for(let size=43;size>=30;size--) {
    ctx.font=`700 ${size}px Arial, sans-serif`;
    const lines=words(ctx,title,maxWidth);
    if(lines.length<=3 && lines.every(l=>ctx.measureText(l).width<=maxWidth))return {lines,size};
  }
  return {lines:words(ctx,title,maxWidth),size:30};
}
function spacedText(ctx, text, x, y, spacing) {
  const letters=[...text];const width=letters.reduce((w,l)=>w+ctx.measureText(l).width,0)+(letters.length-1)*spacing;
  ctx.textAlign='left';let left=x-width/2;
  for(const letter of letters){ctx.fillText(letter,left,y);left+=ctx.measureText(letter).width+spacing;}
  ctx.textAlign='center';
}
function drawCard(ctx, prediction, x, y, accent, assets) {
  const w=cardWidth,h=cardHeight;
  ctx.save();
  rounded(ctx,x,y,w,h,27);
  const bg=ctx.createLinearGradient(x,y,x+w,y+h);
  bg.addColorStop(0,'#25243cf5');bg.addColorStop(.46,'#111222f7');bg.addColorStop(1,'#090a17fa');
  ctx.fillStyle=bg;ctx.shadowColor='#000';ctx.shadowBlur=30;ctx.shadowOffsetY=12;ctx.fill();
  ctx.shadowOffsetY=0;ctx.shadowColor=accent;ctx.shadowBlur=prediction?18:0;ctx.strokeStyle=rgba(accent,prediction ? .8 : .28);ctx.lineWidth=prediction?2.8:1.6;ctx.stroke();
  ctx.shadowBlur=0;
  rounded(ctx,x+7,y+7,w-14,h-14,20);ctx.strokeStyle='rgba(255,255,255,.09)';ctx.lineWidth=1;ctx.stroke();
  const top=ctx.createLinearGradient(x,y,x+w,y);top.addColorStop(0,rgba(accent,0));top.addColorStop(.5,rgba(accent,.86));top.addColorStop(1,rgba(accent,0));
  ctx.fillStyle=top;ctx.fillRect(x+35,y+1,w-70,2);
  ctx.textAlign='center';ctx.textBaseline='middle';
  if (!prediction) {
    ctx.strokeStyle=rgba(accent,.32);ctx.setLineDash([7,8]);ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+w/2,y+161,55,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    ctx.font='300 85px Arial';ctx.fillStyle=rgba(accent,.5);ctx.fillText('+',x+w/2,y+161);
    ctx.font='600 30px Arial';ctx.fillStyle='#a6a5bc';ctx.fillText('Choose a prediction',x+w/2,y+277);
    ctx.restore();return;
  }
  const light=ctx.createRadialGradient(x+w/2,y+137,0,x+w/2,y+137,176);
  light.addColorStop(0,rgba(accent,.13));light.addColorStop(1,rgba(accent,0));ctx.fillStyle=light;ctx.fillRect(x+10,y+12,w-20,280);
  drawIllustration(ctx,prediction.imageKey,x+w/2,y+112,195,assets);
  ctx.fillStyle='#f5f5ff';
  const {lines,size}=fitTitle(ctx,prediction.title,w-48);
  ctx.font=`700 ${size}px Arial, sans-serif`;
  const start=y+277-(lines.length-1)*(size*1.08)/2;
  lines.forEach((line,i)=>ctx.fillText(line,x+w/2,start+i*size*1.08));
  const label=prediction.category.toUpperCase();
  ctx.font='600 19px Arial';ctx.fillStyle=rgba(accent,.95);spacedText(ctx,label,x+w/2,y+365,1.1);
  if (prediction.polymarketSlug && Number.isFinite(prediction.probability) && prediction.probability>=0 && prediction.probability<=100) {
    ctx.font='600 20px Arial';ctx.fillStyle='#c6c8da';ctx.fillText(`${Math.round(prediction.probability)}% · Polymarket`,x+w/2,y+390);
  }
  ctx.restore();
}
export function renderBingo(canvas, predictions, theme, assets={}) {
  if(canvas.width!==posterSize)canvas.width=posterSize;
  if(canvas.height!==posterSize)canvas.height=posterSize;
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Canvas is not supported.');
  const accent=theme.accent;
  drawSpace(ctx,accent,assets.backdrop);
  const shade=ctx.createLinearGradient(0,110,0,510);shade.addColorStop(0,'#05050d00');shade.addColorStop(.45,'#05050d92');shade.addColorStop(1,'#05050d00');ctx.fillStyle=shade;ctx.fillRect(0,110,1600,400);
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='600 30px Arial';ctx.fillStyle='#f4efff';spacedText(ctx,'MY PICKS',800,196,12);
  ctx.font='900 130px Arial Black, Arial, sans-serif';
  const parts=[['CRYPTO ','#F7F5FF'],['BINGO',accent],[" '27",'#F7F5FF']];
  let titleWidth=parts.reduce((sum,[t])=>sum+ctx.measureText(t).width,0);
  if(titleWidth>1420){ctx.font=`900 ${Math.floor(130*1420/titleWidth)}px Arial Black, Arial, sans-serif`;titleWidth=parts.reduce((sum,[t])=>sum+ctx.measureText(t).width,0);}
  let x=(1600-titleWidth)/2;
  ctx.textAlign='left';
  for (const [word,color] of parts) {
    ctx.shadowColor=color===accent?accent:'#000';ctx.shadowBlur=color===accent?25:16;ctx.fillStyle=color;ctx.fillText(word,x,309);x+=ctx.measureText(word).width;
  }
  ctx.shadowBlur=0;ctx.textAlign='center';ctx.font='600 28px Arial';ctx.fillStyle='#e0dcec';spacedText(ctx,'5 PREDICTIONS FOR 2027',800,411,5);
  ctx.strokeStyle=rgba(accent,.5);ctx.lineWidth=1.5;
  for(const [a,b] of [[315,465],[1135,1285]]){ctx.beginPath();ctx.moveTo(a,411);ctx.lineTo(b,411);ctx.stroke();}
  cardSlots.forEach(([cx,cy],i)=>drawCard(ctx,predictions[i],cx,cy,accent,assets));
  ctx.font='500 31px Arial';ctx.fillStyle='#e5e4ec';ctx.textAlign='center';ctx.fillText('ZigAnalytics',800,1526);
}
