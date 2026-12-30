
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
const DIM=.7; // dark veil behind the intro card and the death message: 30% of the stage stays visible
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
    d.innerHTML='<div class="n">'+(nm||faNum(a+1)+'-'+faNum(b))+'</div>'+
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
  buildGrid(si);
  showPanel('levelsPanel');
}
function buildGrid(si){
  const grid=document.getElementById('stageGrid'),done=lsGet('done',{});
  grid.innerHTML='';
  const {a,b}=seriesRange(si||0);
  for(let i=a;i<b;i++){
    const d=document.createElement('div');
    d.className='lvCard'+(done[i]?' done':'');
    d.innerHTML='<div class="n">'+faNum(i+1)+'</div><div class="t">'+LEVELS[i].name+'</div>'+
      '<div class="b">'+(typeof G.scores[i]==='number'?scoreChip(G.scores[i]):'')+'</div>';
    d.onclick=()=>{ac();startLevel(i)};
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
  if(!P.alive)dimStage(DIM); // darker, 30% see-through backdrop behind the death message
  drawReadyIntro();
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
}
addEventListener('resize',fit);fit();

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

syncMuteBtns();
showTitle();
requestAnimationFrame(frame);
