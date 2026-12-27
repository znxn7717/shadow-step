// Analyzes gameplay screenshots (not Read tool) — pixel sanity via pure Node (no deps).
// Reads PNG chunks manually? Too complex — instead re-run in-page canvas sampling per level.
const {execSync}=require('child_process');
function ev(js){return execSync(`agent-browser eval "${js.replace(/"/g,'\\"')}"`,{encoding:'utf8',timeout:60000}).trim();}
const PX=`(()=>{const c=document.getElementById('cv');const x=c.getContext('2d');
const d=x.getImageData(0,0,c.width,c.height).data;let bright=0,total=0,cyan=0,pink=0,gold=0,green=0,purple=0;
for(let i=0;i<d.length;i+=32){const r=d[i],g=d[i+1],b=d[i+2];total++;
const lum=.2126*r+.7152*g+.0722*b; if(lum>80)bright++;
if(b>150&&g>150&&r<110)cyan++; if(r>180&&g<120)pink++; if(r>200&&g>160&&b<110)gold++;
if(g>170&&r<170&&b<200)green++; if(r>90&&b>190&&g<130)purple++;}
return JSON.stringify({bright:+(bright/total).toFixed(4),cyan:+(cyan/total).toFixed(4),pink:+(pink/total).toFixed(4),gold:+(gold/total).toFixed(4),green:+(green/total).toFixed(4),purple:+(purple/total).toFixed(4)})})()`;

const out=[];
// title
agent: out.push('TITLE '+ev(PX));
// L1
ev('startLevel(0)');
execSync('sleep 1.5'); out.push('L1 '+ev(PX));
// L2 — echoes visible
ev('startLevel(1)');
execSync('sleep 4.5'); out.push('L2 '+ev(PX));
// L4 — gold door + red button
ev('startLevel(3)');
execSync('sleep 1.0'); out.push('L4 '+ev(PX));
// L5 — gems (gold)
ev('startLevel(4)');
execSync('sleep 1.0'); out.push('L5 '+ev(PX));
console.log(out.join('\n'));
