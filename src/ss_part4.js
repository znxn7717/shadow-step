
/* ================= RENDER ================= */
function drawBG(){
  // plain solid backdrop over the whole canvas (device pixels, ignores the shake offset)
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);ctx.restore();
}
function drawPlatform(p){
  ctx.fillStyle='rgba(255,255,255,.05)';ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2;
  const r=platRect(p);roundRect(r[0],r[1],r[2],r[3],6);ctx.fill();ctx.stroke();
}
function roundRect(x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function drawSpikes(s){
  ctx.fillStyle='#ff2e63';
  const n=Math.floor(s[2]/16);
  ctx.beginPath();
  for(let i=0;i<n;i++){const x=s[0]+i*16;
    ctx.moveTo(x,s[1]+2);ctx.lineTo(x+8,s[1]-14);ctx.lineTo(x+16,s[1]+2);}
  ctx.fill();
}
function drawDoor(d){
  const open=doorOpenT;
  ctx.save();
  const hMax=d[3];
  // frame
  ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=3;
  roundRect(d[0]-6,d[1]-6,d[2]+12,hMax+12,6);ctx.stroke();
  // sliding panel rises as it opens
  const ph=hMax*(1-open);
  if(ph>2){ctx.fillStyle='rgba(255,255,255,.1)';ctx.fillRect(d[0],d[1],d[2],ph);
    ctx.strokeStyle='rgba(255,255,255,.75)';ctx.strokeRect(d[0],d[1],d[2],ph);}
  ctx.restore();
}
function drawButton(b){
  const held=isBtnHeld(b);
  ctx.save();
  const y=b[1]+(held?6:0);
  ctx.fillStyle=held?'#fff':'rgba(255,255,255,.35)';
  roundRect(b[0],y,44,10,4);ctx.fill();
  ctx.restore();
}
function isBtnHeld(b){
  const on=(px,py)=>px>b[0]-14&&px<b[0]+58&&py>b[1]-16&&py<b[1]+26;
  if(P.alive&&on(P.x,P.y+19))return true;
  for(const m of G.manual){const p=manualEchoPos(m);if(on(p.x,p.y+19))return true;}
  for(const e of lagEchoes())if(on(e.x,e.y+19))return true;
  return false;
}
function drawGem(g){
  if(g.got)return;
  const t=G.t*3, y=g[1]+Math.sin(t)*6;
  ctx.save();ctx.translate(g[0],y);ctx.rotate(Math.sin(t*.7)*.3);
  ctx.fillStyle='#fff';
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(11,0);ctx.lineTo(0,14);ctx.lineTo(-11,0);ctx.closePath();ctx.fill();
  ctx.restore();
}
function drawExit(ex){
  const locked=G.gemsGot<G.needGems;
  const col=locked?'#ff2e63':'#fff';
  ctx.save();
  ctx.strokeStyle=col;ctx.lineWidth=3;
  roundRect(ex[0]-26,ex[1]-46,52,66,8);ctx.stroke();
  ctx.restore();
  ctx.fillStyle=col;
  ctx.font='700 15px Arial,sans-serif';ctx.textAlign='center';
  if(!locked)ctx.fillText('EXIT',ex[0],ex[1]-58);
  else if(G.needGems)ctx.fillText('Need gems: '+faNum(G.gemsGot)+'/'+faNum(G.needGems),ex[0],ex[1]-58);
}
function drawRunner(x,y,face,sq,col,fillA){
  ctx.save();
  ctx.translate(x,y);ctx.scale(2-sq,sq);
  const bob=fillA?0:0;
  ctx.strokeStyle=col;ctx.lineWidth=3.2;ctx.lineCap='round';
  // body
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(0,6);ctx.stroke();
  // head
  ctx.beginPath();ctx.arc(0,-19,6,0,TAU);ctx.stroke();
  // legs (run cycle by vx or replay)
  const runPh=fillA===2?Math.sin(G.t*14)*.7:Math.abs(P.vx)>40?Math.sin(G.t*16)*.7:0;
  ctx.beginPath();
  ctx.moveTo(0,6);ctx.lineTo(7*face+Math.sin(runPh)*6,15);
  ctx.moveTo(0,6);ctx.lineTo(-7*face-Math.sin(runPh)*6,15);
  ctx.stroke();
  // arms
  ctx.beginPath();
  ctx.moveTo(0,-9);ctx.lineTo(9*face,-2+Math.cos(runPh)*4);
  ctx.moveTo(0,-9);ctx.lineTo(-9*face,-2-Math.cos(runPh)*4);
  ctx.stroke();
  ctx.restore();
}
function drawEcho(x,y,face,col,alpha){
  ctx.save();ctx.globalAlpha=alpha;
  drawRunner(x,y,face,1,col,1);
  ctx.restore();
}
/* moving hazards — flat red (lethal accent), no glow/gradients */
function drawSaw(s){
  const p=sawPos(s);
  drawBlade(p.x,p.y,22,G.t*4);
}
function drawBlade(x,y,r,rot){ // 8-tooth blade, shared by saw and pendulum
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);
  ctx.fillStyle='#ff2e63';
  ctx.beginPath();
  for(let i=0;i<8;i++){const a=i/8*TAU;
    ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    ctx.lineTo(Math.cos(a+TAU/16)*r*.45,Math.sin(a+TAU/16)*r*.45);}
  ctx.closePath();ctx.fill();
  ctx.restore();
}
function drawPend(p){
  const b=pendPos(p);
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  ctx.fillStyle='#fff';ctx.fillRect(p.x-4,p.y-4,8,8);
  drawBlade(b.x,b.y,24,G.t*4);
}
function drawRot(r){ // rotating beam: red, thin, flat
  const a=rotAngle(r);
  ctx.strokeStyle='#ff2e63';ctx.lineWidth=8;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.lineTo(r.x+Math.cos(a)*r.len,r.y+Math.sin(a)*r.len);ctx.stroke();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(r.x,r.y,7,0,TAU);ctx.fill();
}
function drawShot(s){ // sentry pad + live bolts
  ctx.fillStyle='rgba(255,255,255,.7)';ctx.fillRect(s.x-7,s.y-7,14,14);
  ctx.fillStyle='#ff2e63';ctx.fillRect(s.x-3,s.y-3,6,6);
  for(const b of liveShots(s))ctx.fillRect(b.x-5,b.y-5,10,10);
}
function drawDrop(d){ // hanging / falling spike (gone once shattered)
  if(d.st===2)return;
  ctx.fillStyle=d.st===1?'#ff2e63':'rgba(255,255,255,.85)';
  ctx.beginPath();ctx.moveTo(d.x-9,d.fy-28);ctx.lineTo(d.x+9,d.fy-28);ctx.lineTo(d.x,d.fy);ctx.closePath();ctx.fill();
}
function drawMine(m){
  if(m.st===3)return;
  if(m.st===2){ // blast: flat red disc
    ctx.fillStyle='rgba(255,46,99,.35)';ctx.strokeStyle='#ff2e63';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(m.x,m.y,m.rad,0,TAU);ctx.fill();ctx.stroke();return;}
  const blink=m.st===1&&Math.floor(G.t*14)%2===0; // armed: blinks until it blows
  ctx.fillStyle=blink?'#fff':'#ff2e63';
  ctx.beginPath();ctx.arc(m.x,m.y,8,0,TAU);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2;ctx.stroke();
}
function drawCrush(c){
  const cy=crushPos(c);
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(c.x+c.w/2,c.y);ctx.lineTo(c.x+c.w/2,cy);ctx.stroke();
  ctx.fillStyle='rgba(255,46,99,.15)';
  ctx.fillRect(c.x,cy,c.w,26);
  ctx.strokeStyle='#ff2e63';ctx.lineWidth=2.5;
  ctx.strokeRect(c.x,cy,c.w,26);
  ctx.fillStyle='#ff2e63';
  ctx.beginPath();
  const n=Math.floor(c.w/16);
  for(let i=0;i<n;i++){const x=c.x+i*(c.w/n);
    ctx.moveTo(x,cy+26);ctx.lineTo(x+(c.w/n)/2,cy+34);ctx.lineTo(x+(c.w/n),cy+26);}
  ctx.fill();
}
function drawLaser(l){
  const on=laserOn(l);
  const x2=l.vert?l.x:l.x+l.len, y2=l.vert?l.y+l.len:l.y;
  // emitter pads at both ends are always visible
  ctx.fillStyle='rgba(255,255,255,.7)';
  ctx.fillRect(l.x-6,l.y-6,12,12);ctx.fillRect(x2-6,y2-6,12,12);
  ctx.strokeStyle=on?'#ff2e63':'rgba(255,46,99,.25)';
  ctx.lineWidth=on?8:2;
  ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(x2,y2);ctx.stroke();
}
function drawSign(t){
  ctx.save();
  ctx.font='600 17px Arial,sans-serif';ctx.textAlign='center';
  ctx.fillStyle='rgba(255,255,255,.55)';
  // clamp inside the canvas so long hints never spill off-screen
  const half=ctx.measureText(t[2]).width/2;
  ctx.fillText(t[2],clamp(t[0],half+16,W-half-16),t[1]);
  ctx.restore();
}
/* level intro card: holds INTRO_HOLD s, then fades over INTRO_FADE s; the run starts only once it is fully gone */
const INTRO_HOLD=1.6, INTRO_FADE=.4, INTRO_END=INTRO_HOLD+INTRO_FADE;
const DIM=.9; // dark veil behind the intro card and the death message: 10% of the stage stays visible
function dimStage(a){ // whole canvas in device px, unaffected by the shake offset
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=a;
  ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);ctx.restore();
}
function drawReadyIntro(){
  if(G.introT>=INTRO_END)return;
  const a=clamp((INTRO_END-G.introT)/INTRO_FADE,0,1);
  ctx.save();ctx.globalAlpha=a;
  dimStage(DIM*a);
  ctx.fillStyle='#fff';ctx.textAlign='center';
  ctx.font='900 54px Arial,sans-serif';
  ctx.fillText('LEVEL '+faNum(G.lv+1)+': '+LEVELS[G.lv].name.toUpperCase(),W/2,H/2-10);
  ctx.font='500 22px Arial,sans-serif';ctx.fillStyle='rgba(255,255,255,.6)';
  ctx.fillText(LEVELS[G.lv].hint,W/2,H/2+34);
  ctx.restore();
}

/* ---------- HUD / panels ---------- */
function updateHUD(){
  const lvl=LEVELS[G.lv];
  document.querySelector('#hudLevel .lnum').textContent=faNum(G.lv+1);
  document.querySelector('#hudLevel .lname').textContent='· '+lvl.name;
  document.querySelector('#hudDeaths span').textContent=faNum(G.deaths);
  document.querySelector('#hudEchoes span').textContent=faNum(lvl.echoEvery?Math.min(lvl.maxEcho,Math.floor(G.runTick/(lvl.echoEvery*60))):G.manual.length);
  document.querySelector('#hudScore span').textContent=faNum(totalScore());
  document.getElementById('hudScore').classList.toggle('neg',totalScore()<0);
  const rec=document.getElementById('hudRec');
  if(recStart>=0){rec.style.display='flex';rec.classList.add('recOn');rec.querySelector('span').textContent='REC';}
  else if(lvl.freeRec){rec.style.display='flex';rec.classList.remove('recOn');rec.querySelector('span').textContent='Record shadow (E)';}
  else{rec.style.display='none';rec.classList.remove('recOn');}
  document.getElementById('tRec').classList.toggle('show',!!lvl.freeRec);
}
function updateTimer(){
  document.querySelector('#hudTimer span').textContent=fmtTime(G.t);
}
function showBig(t,sub,danger){
  const m=document.getElementById('msg');
  m.innerHTML=t+(sub?'<div class="sub">'+sub+'</div>':'');
  m.classList.add('show');
  m.classList.toggle('danger',!!danger);
}
function hideMsg(){document.getElementById('msg').classList.remove('show');}
function flashOn(){const f=document.getElementById('flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');}
function showHint(s,dur){
  const h=document.getElementById('hint');
  h.textContent=s;h.classList.add('show');
  clearTimeout(h._t);h._t=setTimeout(()=>h.classList.remove('show'),dur||2500);
}
function hideHint(){const h=document.getElementById('hint');clearTimeout(h._t);h.classList.remove('show');}
function showPanel(id){hidePanels();document.getElementById(id).classList.add('show');}
function hidePanels(){document.querySelectorAll('.panel').forEach(p=>p.classList.remove('show'));}
function pause(){G.state='pause';showPanel('pausePanel');SFX.btn();}
function resume(){if(G.state!=='pause')return;hidePanels();G.state='play';SFX.btn();ac();}
function toggleMute(){sndOn=!sndOn;lsSet('snd',sndOn);syncMuteBtns();if(sndOn)SFX.btn();}
function syncMuteBtns(){const t='Sound: '+(sndOn?'ON':'OFF');
  document.getElementById('btnMuteTitle').textContent=t;document.getElementById('btnMuteP').textContent=t;}
// full exit: native bridge (Android APK) or window.close (web/PWA)
function exitGame(){
  SFX.btn();
  if(window.ShadowBridge&&ShadowBridge.exitApp){ShadowBridge.exitApp();return;}
  window.close();
  setTimeout(()=>showHint('Close this tab to exit the game.'),400);
}

/* ---------- menus: series cards on the title, stage list in its own panel ---------- */
const SERIES=10; // stages per series — one title card per series keeps the menu compact
function seriesRange(si){const a=si*SERIES;return {a,b:Math.min(LEVELS.length,a+SERIES)};}
function seriesName(si){return SERIES_NAMES[si]||'';}
function seriesScore(si){const {a,b}=seriesRange(si);let s=0;
  for(let k=a;k<b;k++)if(typeof G.scores[k]==='number')s+=G.scores[k];return s;}
function scoreChip(v){ // trophy + latest standing score; red when negative
  return '<span class="chip'+(v<0?' neg':'')+'"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 3"/><path d="M17 6h3a3 3 0 0 1-3 3"/></svg>'+faNum(v)+'</span>';
}
function showTitle(){
  G.state='title';showPanel('titleScreen');buildPacks();
}
function buildPacks(){
  const grid=document.getElementById('packGrid'),done=lsGet('done',{});
  grid.innerHTML='';
  for(let si=0;si*SERIES<LEVELS.length;si++){
    const {a,b}=seriesRange(si), nm=seriesName(si);
    let all=true;for(let k=a;k<b;k++)if(!done[k])all=false;
    const d=document.createElement('div');
    d.className='packCard'+(all?' done':'');
    d.innerHTML='<div class="n">'+(nm||faNum(a+1)+'-'+faNum(b))+'</div>'+(SERIES_TAGS[si]?'<div class="n">'+SERIES_TAGS[si]+'</div>':'')+
      '<div class="t">SERIES '+faNum(si+1)+' · LEVELS '+faNum(a+1)+'-'+faNum(b)+'</div>'+
      '<div class="b">'+scoreChip(seriesScore(si))+'</div>';
    d.onclick=()=>{ac();showLevels(si)};
    grid.appendChild(d);
  }
}
function showLevels(si){
  const {a,b}=seriesRange(si), nm=seriesName(si);
  G.state='title'; // menu context: nothing to resume, Esc does nothing here
  document.getElementById('levelsTitle').textContent='LEVELS '+faNum(a+1)+'-'+faNum(b)+(nm?' · '+nm.toUpperCase():'');
  lvStatus('');
  buildGrid(si);
  showPanel('levelsPanel');
}
const LOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'; // a locked stage
function buildGrid(si){
  const grid=document.getElementById('stageGrid'),done=lsGet('done',{});
  grid.innerHTML='';
  const {a,b}=seriesRange(si||0);
  for(let i=a;i<b;i++){
    const d=document.createElement('div'),lock=!lvLoaded(i); // a locked stage (series 2 in the public build): the lock between its number and its name
    d.className='lvCard'+(done[i]?' done':'')+(lock?' locked':'');
    d.innerHTML='<div class="n">'+faNum(i+1)+'</div>'+(lock?'<div class="lock">'+LOCK+'</div>':'')+'<div class="t">'+LEVELS[i].name+'</div>'+
      '<div class="b">'+(typeof G.scores[i]==='number'?scoreChip(G.scores[i]):'')+'</div>';
    d.onclick=()=>{ac();openLevel(i)};
    grid.appendChild(d);
  }
}

/* ---------- main loop ---------- */
/* Fixed 60 Hz simulation: real time is accumulated and drained in TICK steps, so the
   level clock, physics, hazards and recordings stay in lock-step at real speed on any
   refresh rate (30..240 Hz) and across frame hiccups. */
let last=0, acc=0;
function frame(ts){requestAnimationFrame(frame);simulate(ts);}
function simulate(ts){
  const dt=Math.min(.05,(ts-last)/1000);last=ts;
  if(G.state!=='play'){acc=0;if(G.state==='win')G.winT+=dt;}
  else{
    const t0=G.t;
    acc+=dt;
    while(acc>=TICK&&G.state==='play'){
      if(G.introT<INTRO_END){G.introT+=TICK;acc-=TICK;jumpPressed=recPressed=false;} // run starts only once the intro card has fully faded
      else{step();acc-=TICK;}
    }
    if(G.t>t0&&Math.floor(t0)!==Math.floor(G.t))SFX.tick();
    updateTimer(); updateHUD();
  }
  render();
}
function step(){G.t+=TICK;playerTick();echoControlTick();contactTick();}
function render(){
  ctx.setTransform(K*DPR,0,0,K*DPR,OX*DPR,OY*DPR); // level grid -> screen
  ctx.save();
  if(G.shake>0){const m=G.shake*14;ctx.translate((Math.random()-.5)*m,(Math.random()-.5)*m);}
  drawBG();
  if(G.state==='title'){drawTitleScene();ctx.restore();return;}
  const lvl=LEVELS[G.lv];
  for(const t of (lvl.txt||[]))drawSign(t);
  for(const g of (lvl.gem||[]))drawGem(g);
  for(const p of lvl.p)drawPlatform(p);
  for(const s of (lvl.sp||[]))drawSpikes(s);
  if(lvl.saw)for(const s of lvl.saw)drawSaw(s);
  if(lvl.crush)for(const c of lvl.crush)drawCrush(c);
  if(lvl.laser)for(const l of lvl.laser)drawLaser(l);
  if(lvl.pend)for(const p of lvl.pend)drawPend(p);
  if(lvl.rot)for(const r of lvl.rot)drawRot(r);
  if(lvl.shot)for(const s of lvl.shot)drawShot(s);
  if(lvl.drop)for(const d of lvl.drop)drawDrop(d);
  if(lvl.mine)for(const m of lvl.mine)drawMine(m);
  if(lvl.b)for(const b of lvl.b)drawButton(b);
  if(lvl.d)for(const d of lvl.d)drawDoor(d);
  drawExit(lvl.exit);
  // lag echoes
  if(lvl.echoEvery)for(const e of lagEchoes())drawEcho(e.x,e.y,e.face,e.col,.75);
  // manual echoes
  for(const m of G.manual){const p=manualEchoPos(m);drawEcho(p.x,p.y,p.face,m.col,.85);}
  // player
  if(P.alive){
    drawRunner(P.x,P.y,P.face,P.sq,'#fff',0);
  } else {
    // death pose
    ctx.save();ctx.translate(P.x,P.y);ctx.rotate(G.deadT*4);
    drawRunner(0,0,1,1,'#ff2e63',0);ctx.restore();
  }
  if(G.state!=='layout'){ // the layout editor shows the bare stage: no death veil, no intro card
    if(!P.alive)dimStage(DIM); // darker, 10% see-through backdrop behind the death message
    drawReadyIntro();}
  ctx.restore();
}
function drawTitleScene(){
  // demo runner + its shadows looping
  const T=(performance.now()/1000)%9;
  for(let k=3;k>=1;k--){
    const p=titlePos(T-k*.7);
    drawEcho(p.x,p.y,1,ECHO_COLOR,.55);
  }
  const p=titlePos(T);drawRunner(p.x,p.y,1,1,'#fff',0);
}
function titlePos(t){
  // a simple looping patrol so the title screen shows the mechanic
  t=((t%9)+9)%9;
  const seg=Math.floor(t/3), u=(t%3)/3;
  const A={x:280,y:600},B={x:900,y:600};
  const pos=seg===0?{x:lerp(A.x,B.x,u),y:600-Math.sin(u*Math.PI)*140}
        :seg===1?{x:lerp(B.x,A.x,u),y:600-Math.sin(u*Math.PI)*140}
        :{x:A.x,y:600-Math.sin(u*Math.PI)*30};
  pos.face=(seg===0?1:-1)*(Math.cos(u*Math.PI)>0?1:1);
  return pos;
}

/* ---------- touch button layout: PUBG-style editor for size and position; cached, synced to the server ---------- */
/* A layout is {<button id>:{x,y,s}}: x,y = the button center as a fraction of the stage, s = its size × the CSS default. */
// SS_API / SS_API_KEY (server base URL of the sync and its optional X-API-Key) come from server/env.example (server/.env wins) through scripts/build.sh — never written here
//__SS_API__
let SS_REFERRER=''; // referral code of a personalized build (the promoter's wallet address, built by the server for ProPlay); '' = the public build
let layoutRec=null, layoutCur=null; // saved record {ts,b} (b=null: defaults restored at ts); the layout in use (null = CSS defaults)
let layoutWork=null, layoutFrom='title', layoutSel=null; // editor: the layout being edited, the panel it opened from, the selected button
let DEF={}; // default geometry per button, measured from the CSS by fit()
const LAY_IDS=['tLeft','tRight','tJump','tRec'], LAY_NAME={tLeft:'LEFT',tRight:'RIGHT',tJump:'JUMP',tRec:'RECORD'};
const LAY_MIN=.5, LAY_MAX=3;
function measureDefaults(){ // the bare CSS layout of every button, as fractions of the stage
  DEF={};if(!touchUI.classList.contains('on'))return;
  touchUI.classList.add('measure');
  for(const id of LAY_IDS){const el=document.getElementById(id);el.classList.remove('custom');el.style.cssText='';
    const r=el.getBoundingClientRect();DEF[id]={x:(r.left+r.width/2)/innerWidth,y:(r.top+r.height/2)/innerHeight,w:r.width};}
  touchUI.classList.remove('measure');
}
function layoutCopy(b){ // a private copy of every valid button, defaults for the rest
  const o={};for(const id of LAY_IDS)o[id]=layoutOk(b&&b[id])?{x:b[id].x,y:b[id].y,s:b[id].s}:{x:DEF[id].x,y:DEF[id].y,s:1};return o;}
const layoutDefault=()=>layoutCopy(null);
function layoutOk(g){return !!g&&[g.x,g.y,g.s].every(n=>typeof n==='number'&&isFinite(n));}
function isDefaultLayout(b){return !!b&&LAY_IDS.every(id=>{const g=b[id],d=DEF[id];return g&&d&&Math.abs(g.x-d.x)<1e-4&&Math.abs(g.y-d.y)<1e-4&&Math.abs(g.s-1)<1e-3});}
function applyLayout(){
  const b=G.state==='layout'?layoutWork:layoutCur;
  for(const id of LAY_IDS){const el=document.getElementById(id),g=b&&layoutOk(b[id])?b[id]:null;
    el.classList.toggle('custom',!!(g&&DEF[id]));el.style.cssText='';if(!g||!DEF[id])continue;
    el.style.left=g.x*100+'%';el.style.top=g.y*100+'%';el.style.width=el.style.height=DEF[id].w*g.s+'px';}
}
function clampBtn(id){ // the whole button stays on the stage
  const g=layoutWork[id],r=DEF[id].w*g.s/2;
  g.x=clamp(g.x,r/innerWidth,1-r/innerWidth);g.y=clamp(g.y,r/innerHeight,1-r/innerHeight);
}
function setBtnSize(id,s){layoutWork[id].s=clamp(s,LAY_MIN,LAY_MAX);clampBtn(id);applyLayout();syncLayoutUI();}
function syncLayoutUI(){
  const g=layoutSel&&layoutWork&&layoutWork[layoutSel];
  document.getElementById('laySel').textContent=g?LAY_NAME[layoutSel]+' · '+Math.round(g.s*100)+'%':'Tap a button to select it';
  document.getElementById('btnLaySm').disabled=document.getElementById('btnLayLg').disabled=!g;
  for(const id of LAY_IDS)document.getElementById(id).classList.toggle('sel',id===layoutSel);
}
/* the editor: the frozen stage behind the real buttons; layoutDone() returns to the panel it opened from */
function enterLayout(from){
  layoutFrom=from;layoutSel=null;
  if(from==='title'){startLevel(G.lv);G.introT=INTRO_END;}else SFX.btn();
  G.state='layout';G.shake=0;hidePanels();hideMsg();hideHint();
  layoutWork=layoutCopy(layoutCur);
  document.body.classList.add('laying');document.getElementById('layoutUI').classList.add('show');
  touchUI.classList.add('edit');applyLayout();syncLayoutUI();
}
function layoutDone(){
  layoutSel=null;layoutWork=null;syncLayoutUI();
  touchUI.classList.remove('edit');document.body.classList.remove('laying');
  document.getElementById('layoutUI').classList.remove('show');hideHint();
  if(layoutFrom==='pause'){G.state='pause';showPanel('pausePanel');}else showTitle();
  applyLayout();
}
/* store: cache (ss_tlayout) + server; b=null = the CSS defaults */
function layoutStore(b){b=b?layoutCopy(b):null;layoutRec={ts:Date.now(),b};layoutCur=b;lsSet('tlayout',layoutRec);layoutPush();}
function layoutSave(){layoutStore(isDefaultLayout(layoutWork)?null:layoutWork);SFX.btn();layoutDone();}
function layoutReset(){layoutWork=layoutDefault();applyLayout();syncLayoutUI();layoutStore(null);SFX.btn();showHint('Default buttons restored',1400);}
function layoutDev(){ // random id per device, kept in the cache
  let d=lsGet('tdev','');
  if(!/^[A-Za-z0-9_-]{16,128}$/.test(d)){
    try{d=[...crypto.getRandomValues(new Uint8Array(20))].map(v=>('0'+v.toString(16)).slice(-2)).join('')}
    catch(e){d=Date.now().toString(16)+Math.random().toString(36).slice(2).padEnd(10,'0')+Math.random().toString(36).slice(2).padEnd(10,'0')}
    lsSet('tdev',d);}
  return d;
}
function apiBase(){return SS_API||(/^https?:$/.test(location.protocol)?location.origin:'');}
function apiFetch(path,opt){ // best-effort: resolves null when offline, unconfigured or failing
  const base=apiBase();if(!base)return Promise.resolve(null);
  const o=Object.assign({},opt);o.headers=Object.assign({},opt&&opt.headers);if(SS_API_KEY)o.headers['X-API-Key']=SS_API_KEY;
  return fetch(base+path,o).then(r=>r.ok?r.json():null).catch(()=>null);
}
const layoutPath=()=>'/api/layout/'+layoutDev();
function layoutPush(){ // upload the record in use (DELETE = back to the defaults)
  const r=layoutRec;if(!r)return;
  apiFetch(layoutPath(),r.b?{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({layout:r.b,ts:r.ts})}:{method:'DELETE'});
}
function layoutInit(){ // cache first, then reconcile with the server copy: the newer record wins
  if(!touchUI.classList.contains('on'))return;
  layoutRec=lsGet('tlayout',null);layoutCur=layoutRec&&typeof layoutRec.b==='object'?layoutRec.b:null;applyLayout();
  apiFetch(layoutPath()).then(r=>{
    if(!r)return;const s=r.layout&&typeof r.layout==='object'?r.layout:null,c=layoutRec;
    if(s&&(!c||r.ts>c.ts)){layoutRec={ts:r.ts,b:s};layoutCur=s;lsSet('tlayout',layoutRec);if(G.state!=='layout')applyLayout();}
    else if(c&&c.ts>(s?r.ts:0))layoutPush();}); // edited offline: re-upload the newer cache record
}
/* editor pointer input: drag = move, two fingers on a button = pinch-resize, the corner handle = resize */
const ptr=e=>({x:e.clientX,y:e.clientY}),span=m=>{const v=[...m.values()];return Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y)};
function baseDrag(el,id){const p=[...el._p.values()][0],g=layoutWork[id];el._d={x0:g.x,y0:g.y,px:p.x,py:p.y};}
for(const id of LAY_IDS){
  const el=document.getElementById(id),hd=document.createElement('div');hd.className='hdl';el.appendChild(hd);
  el.addEventListener('pointerdown',e=>{if(G.state!=='layout')return;e.preventDefault();layoutSel=id;syncLayoutUI();
    try{el.setPointerCapture(e.pointerId)}catch(err){}
    (el._p||(el._p=new Map())).set(e.pointerId,ptr(e));el._z=null;el._d=null;
    el._p.size===1?baseDrag(el,id):(el._z={d:span(el._p),s:layoutWork[id].s});});
  el.addEventListener('pointermove',e=>{const m=el._p;if(G.state!=='layout'||!m||!m.has(e.pointerId))return;e.preventDefault();
    m.set(e.pointerId,ptr(e));const p=[...m.values()].pop(),g=layoutWork[id];
    if(m.size>=2&&el._z)setBtnSize(id,el._z.s*span(m)/el._z.d);
    else if(el._d){g.x=el._d.x0+(p.x-el._d.px)/innerWidth;g.y=el._d.y0+(p.y-el._d.py)/innerHeight;clampBtn(id);applyLayout();}});
  const up=e=>{const m=el._p;if(!m||!m.has(e.pointerId))return;m.delete(e.pointerId);el._z=null;el._d=null;if(m.size===1)baseDrag(el,id);};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);
  const pull=e=>{const g=layoutWork[id];setBtnSize(id,2*Math.hypot(e.clientX-g.x*innerWidth,e.clientY-g.y*innerHeight)/Math.SQRT2/DEF[id].w);};
  hd.addEventListener('pointerdown',e=>{if(G.state!=='layout')return;e.preventDefault();e.stopPropagation();hd._on=true;try{hd.setPointerCapture(e.pointerId)}catch(err){}pull(e);});
  hd.addEventListener('pointermove',e=>{if(hd._on){e.preventDefault();pull(e);}});
  const done=()=>hd._on=false;hd.addEventListener('pointerup',done);hd.addEventListener('pointercancel',done);hd.addEventListener('lostpointercapture',done);
}

/* ---------- server levels: series 2 keeps its data and build formula out of the public files ---------- */
/* A series 2 level file carries the level's name only (the stage card shows it). lvStart() loads the data of an unlocked
   stage from the server database (GET /api/level/<n>) into LEVELS[i] for this session. The data arrives AES-GCM encrypted
   and is cached exactly as received (ss_lv2): the key is handed out by the server at run time (GET /api/levels/key) and
   stays in memory, so neither the cache nor a captured answer alone can ever rebuild a level — the data is never
   requested, received or written in plain text. In the public build every series 2 stage is locked (see the payment page):
   a click opens that page, and lvStart() is the path the stage takes once the server confirms the payment. */
let lvKeyP=null; // this session's cache key (a promise of raw bytes); null = not requested (or to be requested again)
function lvKey(){ // a failed request is forgotten, so the next stage asks again
  if(!lvKeyP){
    const p=apiFetch('/api/levels/key').then(r=>r&&typeof r.key==='string'?lvUnb64(r.key):null);
    lvKeyP=p;p.then(k=>{if(!k&&lvKeyP===p)lvKeyP=null;});
  }
  return lvKeyP;
}
function lvCrypto(){return !!(window.crypto&&crypto.subtle&&typeof TextEncoder==='function');} // AES-GCM needs a secure context (https, localhost, file://)
function lvB64(u){let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s);}
function lvUnb64(s){const a=atob(s),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return u;}
function lvDec(key,rec){
  return crypto.subtle.importKey('raw',key,'AES-GCM',false,['decrypt']).then(k=>
    crypto.subtle.decrypt({name:'AES-GCM',iv:lvUnb64(rec.iv)},k,lvUnb64(rec.ct))).then(buf=>JSON.parse(new TextDecoder().decode(buf)));
}
const lvCache=()=>{const c=lsGet('lv2',null);return c&&typeof c==='object'?c:{};}; // ss_lv2: {<level index>:{iv,ct}}
const lvLoaded=i=>!!LEVELS[i].spawn; // a name-only stage card stub has no data yet
function lvUse(i,data){if(!data||typeof data!=='object'||!data.spawn)return false;Object.assign(LEVELS[i],data);return true;}
function lvOpen(rec){ // opens an encrypted record (the cache's or the server's answer) with the session key; null when there is none to open
  return rec&&typeof rec.ct==='string'&&lvCrypto()?lvKey().then(k=>k?lvDec(k,rec).catch(()=>null):null):Promise.resolve(null);
}
function lvKeep(i,rec){const all=lvCache();all[i]=rec;lsSet('lv2',all);} // the cache is the server's encrypted record itself — never plain text
function lvRead(i){ // the cache first (a record under an old key simply fails to decrypt), then the server; without AES-GCM nothing is requested
  if(!lvCrypto())return Promise.resolve(false);
  return lvOpen(lvCache()[i]).then(d=>d&&lvUse(i,d)?true:apiFetch('/api/level/'+(i+1)).then(r=>lvOpen(r).then(d=>{
    if(!d||!lvUse(i,d))return false;lvKeep(i,r);return true;})));
}
const lvBusy={}; // the load in flight, per level
function lvLoad(i){ // resolves true once LEVELS[i] carries its data, false when the server cannot provide it
  if(lvLoaded(i))return Promise.resolve(true);
  if(lvBusy[i])return lvBusy[i];
  const p=lvBusy[i]=lvRead(i); // registered first: whatever settles it clears the slot
  return p.then(d=>{delete lvBusy[i];return d;},()=>{delete lvBusy[i];return false;});
}
let lvWant=0; // the stage asked for last: an older, slower load must not start its level afterwards
function lvStatus(s){document.getElementById('lvStatus').textContent=s;}
function lvFail(i){showLevels(Math.floor(i/SERIES));lvStatus('LEVEL '+faNum(i+1)+': DATA UNAVAILABLE \u2014 CHECK YOUR INTERNET CONNECTION');}
function lvStart(i){ // an unlocked server level: its data loads (cache, then server) and the level starts
  const w=++lvWant;lvStatus('LOADING\u2026');
  lvLoad(i).then(ok=>{if(w!==lvWant)return;if(ok){lvStatus('');startLevel(i);}else lvFail(i);});
}
function openLevel(i){ // starts level i: with its data at once (the private editions embed it); a locked stage opens the payment page instead
  if(lvLoaded(i)){startLevel(i);return;}
  showPay(i);
}

/* ---------- ProPlay: promote the game and earn ---------- */
/* A promoter enters an EVM wallet address and presses RUN: the server registers the address (it is the referral code of
   that promoter's personalized builds), builds the public web and Android versions with it embedded as SS_REFERRER, and
   the page lists both downloads. A promoter's build reports its device to the server while it is open — a referral of
   that promoter, online as long as it keeps reporting — and the record of the saved wallet (ss_ppaddr), kept for the
   next visit in ss_ppstats, comes from the server: balance, share, referrals, the ones online now, what it earned. */
const PP_RE=/^0x[0-9a-fA-F]{40}$/,
  PP_WEB='<svg viewBox="0 0 32 32"><path fill="#e44f26" d="M5.902 27.201L3.655 2h24.69l-2.25 25.197L15.985 30z"/><path fill="#f1662a" d="m16 27.858l8.17-2.265l1.922-21.532H16z"/><path fill="#ebebeb" d="M16 13.407h-4.09l-.282-3.165H16V7.151H8.25l.074.83l.759 8.517H16zm0 8.027l-.014.004l-3.442-.929l-.22-2.465H9.221l.433 4.852l6.332 1.758l.014-.004z"/><path fill="#fff" d="M15.989 13.407v3.091h3.806l-.358 4.009l-3.448.93v3.216l6.337-1.757l.046-.522l.726-8.137s.076-.83zm0-6.256v3.091h7.466l.062-.694l.141-1.567l.074-.83z"/></svg>',
  PP_APK='<svg viewBox="0 0 32 32"><rect width="4" height="10" x="2" y="12" fill="#8bc34a" rx="2"/><rect width="4" height="10" x="26" y="12" fill="#8bc34a" rx="2"/><path fill="#8bc34a" d="M8 12h16v12H8zm2 12h4v4a2 2 0 0 1-2 2a2 2 0 0 1-2-2zm8 0h4v4a2 2 0 0 1-2 2a2 2 0 0 1-2-2zm3.545-19.759l2.12-2.12A1 1 0 0 0 22.251.707l-2.326 2.326a7.97 7.97 0 0 0-7.85 0L9.75.707a1 1 0 1 0-1.414 1.414l2.12 2.12A7.97 7.97 0 0 0 8 10h16a7.97 7.97 0 0 0-2.455-5.759M14 8h-2V6h2Zm6 0h-2V6h2Z"/></svg>'; // the brand marks of the two downloads: HTML5 and Android
let ppBusy=false; // a build request is in flight
const ppAddr=()=>lsGet('ppaddr','');
const ppValid=a=>PP_RE.test(a); // the server also checks the EIP-55 checksum of mixed-case input
const ppUsd=m=>(Math.floor((Number(m)||0)/1e4)/100).toFixed(2); // micro-USDC as 2 decimals, never rounded up past the real figure
function ppVisit(){ // a promoter's build reports its device — a referral of that promoter — now and every minute while open
  apiFetch('/api/proplay/visit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device:layoutDev(),address:SS_REFERRER})});
}
if(SS_REFERRER){ppVisit();setInterval(ppVisit,60000);} // the public build ('') has no promoter to report to
function ppStatLines(s){ // the record of a wallet: its amounts (micro-USDC) as USDC, the rest as they are
  return [['BALANCE',ppUsd(s.balance)+' USDC'],['SHARE',(s.share||0)+'%'],['REFERRALS',s.referrals||0],['ONLINE NOW',s.online||0],['EARNED',ppUsd(s.purchased)+' USDC']]
    .map(x=>'<span>'+x[0]+' <b>'+x[1]+'</b></span>').join('');
}
function ppStats(a){ // the record of the address from the server, in place of the balance alone
  if(!ppValid(a))return;
  apiFetch('/api/proplay/stats/'+a).then(r=>{
    if(!r||typeof r.referrals!=='number')return;lsSet('ppstats',r);
    const el=document.getElementById('ppStats');if(el)el.innerHTML=ppStatLines(r);});
}
function ppErr(s){ // '' clears it
  const e=document.getElementById('ppErr');e.textContent=s;e.classList.toggle('show',!!s);
  document.getElementById('ppAddr').classList.toggle('bad',!!s);
}
function ppLinks(a){ // the downloads of the saved wallet's builds (the server builds a missing one on demand) and its record
  const box=document.getElementById('ppLinks');
  if(!ppValid(a)){box.classList.remove('show');box.innerHTML='';return;}
  const base=apiBase()+'/api/proplay/file/'+a+'/';
  box.innerHTML='<div class="ppLbl">YOUR BUILDS &#183; DOWNLOAD &amp; SHARE</div>'+
    '<a class="btnSub ppDl" href="'+base+'web">'+PP_WEB+'WEB VERSION (ZERO INSTALL)</a>'+
    '<a class="btnSub ppDl" href="'+base+'apk">'+PP_APK+'ANDROID (APK)</a>'+
    '<div class="ppBal" id="ppStats">'+ppStatLines(lsGet('ppstats',{})||{})+'</div>';
  box.classList.add('show');
}
function showPro(){
  G.state='title';showPanel('proPanel');SFX.btn();
  const a=ppAddr();document.getElementById('ppAddr').value=a;ppErr('');ppLinks(a);ppStats(a);
}
function ppRun(){
  const i=document.getElementById('ppAddr'),b=document.getElementById('btnProRun'),a=i.value.trim();
  if(ppBusy)return;
  if(!ppValid(a)){ppErr('That is not a valid EVM address \u2014 check it and try again.');return;}
  if(!apiBase()){ppErr('This copy of the game has no ProPlay server \u2014 use the official web or Android version.');return;} // no server address is built into this copy (a local file without SS_API): the internet is not the problem
  const done=()=>{ppBusy=false;b.disabled=false;b.textContent='RUN';};
  ppErr('');ppStats(a);ppBusy=true;b.disabled=true;b.textContent='BUILDING\u2026';
  const o={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({address:a})};
  if(SS_API_KEY)o.headers['X-API-Key']=SS_API_KEY;
  fetch(apiBase()+'/api/proplay/run',o) // unlike apiFetch: the server's reason for a refusal is shown
    .then(r=>r.json().then(d=>{if(r.ok)return d;throw d&&typeof d.detail==='string'?d.detail:'error';}))
    .then(r=>{
      if(typeof r.address!=='string'||!ppValid(r.address)){done();ppErr('The server could not build your versions \u2014 try again in a moment.');return;}
      lsSet('ppaddr',r.address);i.value=r.address;ppLinks(r.address);
      done();SFX.win();},
      e=>{done();ppErr(/invalid/i.test(e)?'That is not a valid EVM address \u2014 check it and try again.':
        /too many/i.test(e)?'Too many builds in a row \u2014 try again in a minute.':'The server could not build your versions \u2014 try again in a moment.');});
}

/* ---------- payment page: a locked stage opens it ---------- */
/* Every series 2 stage of the public build is locked: its card carries a lock and a click opens this page — one payment
   unlocks the whole series of that stage. The page shows the QR and the recipient wallet of the payment (copyable), the
   payment status and the rules. The server-side payment check is not built yet: the page verifies nothing (lvStart() is
   the path an unlocked stage takes). */
const PAY={to:'0x05120b2bF9a11AadBd0267466Eb41E874A8E4be1'}; // the recipient wallet
const PAY_ICONS='<svg class="iCopy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><svg class="iCheck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'; // the copy icon and the tick that replaces it
let payLv=0; // the locked stage the page was opened for
function payLines(){ // the recipient wallet: the label with the copy icon at its right end, the address under it
  document.getElementById('payLines').innerHTML='<div class="payLine"><div class="ppLbl">SEND TO</div><code>'+PAY.to+'</code><button class="payCopy" data-copy="'+PAY.to+'" aria-label="Copy the payment address">'+PAY_ICONS+'<em>COPIED</em></button></div>';
}
function copyText(t){ // the clipboard API where the page may use it, the selection fallback elsewhere (a WebView)
  const sel=()=>{const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:-100px;opacity:0';
    document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}document.body.removeChild(ta);return ok;};
  return navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t).then(()=>true,()=>sel()):Promise.resolve(sel());
}
function showPay(i){ // one payment unlocks the whole series of the locked stage: any of its stages opens the same page
  const si=Math.floor(i/SERIES),{a,b}=seriesRange(si);
  payLv=i;G.state='title';SFX.btn();
  document.getElementById('payTitle').textContent='UNLOCK LEVELS '+faNum(a+1)+'-'+faNum(b);
  document.getElementById('payTag').textContent=seriesName(si);
  showPanel('payPanel');
}

/* ---------- stage fitting ---------- */
/* The 1280x720 level grid is scaled uniformly to the window (K px per unit) and anchored
   bottom-center, so it always fills the screen: a window wider than 16:9 gets extra floor
   width (EXT per side — the screen edges stay the walls), a taller one gets extra sky above.
   The canvas renders at the device resolution, so nothing is ever upscaled. */
let K=1, DPR=1, OX=0, OY=0, VIEW={x0:0,y0:0,x1:W,y1:H}; // VIEW: world rect on screen
function fit(){
  const vw=innerWidth, vh=innerHeight;
  K=Math.min(vw/W,vh/H); DPR=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(vw*DPR); cv.height=Math.round(vh*DPR);
  EXT=Math.max(0,vw/K/2-W/2);
  OX=(vw-W*K)/2; OY=vh-H*K; // screen position of world (0,0) in CSS px
  VIEW={x0:-OX/K,y0:-OY/K,x1:(vw-OX)/K,y1:(vh-OY)/K};
  // one-row HUD + pause scale with the game; menus keep 16px up to 1280x720, grow on
  // bigger windows and shrink only when the window cannot hold the title card
  const hud=document.getElementById('hud');
  hud.style.fontSize=Math.round(Math.min(15,Math.max(9,16*K)))+'px';
  hud.classList.toggle('narrow',vw<760);
  document.documentElement.style.setProperty('--menu',
    clamp(12,Math.min(16*Math.max(1,K),vh/42,vw/27),22)+'px');
  measureDefaults();applyLayout(); // touch buttons: re-measure the CSS defaults, re-apply the layout in use
}
addEventListener('resize',fit);fit();
layoutInit();

/* ---------- wire buttons ---------- */
document.getElementById('btnPlay').onclick=()=>{ac();startLevel(0);};
document.getElementById('btnNext').onclick=()=>{SFX.btn();nextLevel();};
document.getElementById('btnAgain').onclick=()=>{SFX.btn();startLevel(G.lv);};
document.getElementById('btnLevels').onclick=()=>{SFX.btn();showLevels(Math.floor(G.lv/SERIES));};
document.getElementById('btnResume').onclick=()=>resume();
document.getElementById('btnRestartP').onclick=()=>startLevel(G.lv);
document.getElementById('btnLevelsP').onclick=()=>{SFX.btn();showLevels(Math.floor(G.lv/SERIES));};
document.getElementById('btnBackTitle').onclick=()=>{SFX.btn();showTitle();};
document.getElementById('btnMuteTitle').onclick=()=>toggleMute();
document.getElementById('btnMuteP').onclick=()=>toggleMute();
document.getElementById('btnExitP').onclick=()=>exitGame();
document.getElementById('btnExitTitle').onclick=()=>exitGame();
/* touch layout editor (touch builds only) */
document.getElementById('btnLayoutTitle').onclick=()=>{ac();enterLayout('title')};
document.getElementById('btnLayoutP').onclick=()=>{ac();enterLayout('pause')};
document.getElementById('btnLaySave').onclick=()=>layoutSave();
document.getElementById('btnLayReset').onclick=()=>layoutReset();
document.getElementById('btnLayBack').onclick=()=>{SFX.btn();layoutDone();};
document.getElementById('btnLaySm').onclick=()=>setBtnSize(layoutSel,layoutWork[layoutSel].s-.1);
document.getElementById('btnLayLg').onclick=()=>setBtnSize(layoutSel,layoutWork[layoutSel].s+.1);
/* ProPlay */
document.getElementById('btnProPlay').onclick=()=>showPro();
document.getElementById('btnProBack').onclick=()=>{SFX.btn();showTitle();};
document.getElementById('btnProRun').onclick=()=>{ac();ppRun();};
document.getElementById('ppAddr').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();ppRun();}});
document.getElementById('ppAddr').addEventListener('input',()=>ppErr(''));
/* payment page */
payLines();
document.getElementById('btnPayBack').onclick=()=>{SFX.btn();showLevels(Math.floor(payLv/SERIES));}; // back to the stage list the click came from
document.getElementById('payLines').addEventListener('click',e=>{ // the copy icon turns into the tick + COPIED for a moment
  const b=e.target.closest('[data-copy]');if(!b)return;
  copyText(b.dataset.copy).then(ok=>{if(!ok)return;b.classList.add('done');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('done'),2000);});
});

syncMuteBtns();
showTitle();
requestAnimationFrame(frame);
