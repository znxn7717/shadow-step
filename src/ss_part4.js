
/* ================= RENDER ================= */
function drawBG(){
  // deep gradient + parallax grid + drifting shadow silhouettes
  const g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#0a1024');g.addColorStop(.55,'#070b16');g.addColorStop(1,'#04060d');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='rgba(35,48,82,.35)';ctx.lineWidth=1;
  const off=(G.t*12)%80;
  ctx.beginPath();
  for(let x=-80+off;x<W;x+=80){ctx.moveTo(x,0);ctx.lineTo(x,H);}
  for(let y=(off*.6)%80;y<H;y+=80){ctx.moveTo(0,y);ctx.lineTo(W,y);}
  ctx.stroke();
  // giant slow "shadow crowd" silhouettes
  ctx.fillStyle='rgba(124,92,255,.05)';
  for(let i=0;i<6;i++){
    const bx=((i*260- G.t*8)%1600+1600)%1600-160, by=430+Math.sin(G.t*.3+i)*10;
    ctx.beginPath();ctx.ellipse(bx,by,70,120,0,0,TAU);ctx.fill();
  }
}
function drawPlatform(p){
  ctx.save();
  ctx.shadowColor='rgba(25,227,255,.55)';ctx.shadowBlur=14;
  ctx.fillStyle='#0e1830';ctx.strokeStyle='rgba(25,227,255,.8)';ctx.lineWidth=2;
  roundRect(p[0],p[1],p[2],p[3],6);ctx.fill();ctx.stroke();
  ctx.restore();
  // top glow line
  const gr=ctx.createLinearGradient(p[0],p[1],p[0]+p[2],p[1]);
  gr.addColorStop(0,'rgba(25,227,255,0)');gr.addColorStop(.5,'rgba(25,227,255,.9)');gr.addColorStop(1,'rgba(25,227,255,0)');
  ctx.fillStyle=gr;ctx.fillRect(p[0]+4,p[1]-1,p[2]-8,3);
}
function roundRect(x,y,w,h,r){
  r=Math.min(r,w/2,h/2);
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function drawSpikes(s){
  ctx.save();ctx.shadowColor='rgba(255,46,99,.7)';ctx.shadowBlur=10;
  ctx.fillStyle='#ff2e63';
  const n=Math.floor(s[2]/16);
  ctx.beginPath();
  for(let i=0;i<n;i++){const x=s[0]+i*16;
    ctx.moveTo(x,s[1]+2);ctx.lineTo(x+8,s[1]-14);ctx.lineTo(x+16,s[1]+2);}
  ctx.fill();ctx.restore();
}
function drawDoor(d){
  const open=doorOpenT;
  ctx.save();
  const hMax=d[3];
  // frame
  ctx.strokeStyle='rgba(255,209,102,.7)';ctx.lineWidth=3;
  ctx.shadowColor='rgba(255,209,102,.6)';ctx.shadowBlur=12;
  roundRect(d[0]-6,d[1]-6,d[2]+12,hMax+12,6);ctx.stroke();
  // sliding panel rises as it opens
  const ph=hMax*(1-open);
  if(ph>2){ctx.fillStyle='rgba(255,209,102,.25)';ctx.fillRect(d[0],d[1],d[2],ph);
    ctx.strokeStyle='#ffd166';ctx.strokeRect(d[0],d[1],d[2],ph);}
  ctx.restore();
}
function drawButton(b){
  const held=isBtnHeld(b);
  ctx.save();
  const y=b[1]+(held?6:0);
  ctx.fillStyle=held?'#3ef0a0':'#ff4d6d';
  ctx.shadowColor=held?'rgba(62,240,160,.8)':'rgba(255,77,109,.6)';ctx.shadowBlur=12;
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
  ctx.shadowColor='rgba(255,209,102,.9)';ctx.shadowBlur=16;
  ctx.fillStyle='#ffd166';
  ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(11,0);ctx.lineTo(0,14);ctx.lineTo(-11,0);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.5)';ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(5,-2);ctx.lineTo(0,3);ctx.lineTo(-5,-2);ctx.closePath();ctx.fill();
  ctx.restore();
}
function drawExit(ex){
  const locked=G.gemsGot<G.needGems;
  const col=locked?'#ff4d6d':'#3ef0a0';
  ctx.save();
  ctx.strokeStyle=col;ctx.lineWidth=3;ctx.shadowColor=col;ctx.shadowBlur=18;
  roundRect(ex[0]-26,ex[1]-46,52,66,8);ctx.stroke();
  // portal swirl
  ctx.globalAlpha=.9;
  for(let i=0;i<3;i++){
    ctx.beginPath();ctx.arc(ex[0],ex[1]-14,10+i*6+Math.sin(G.t*4+i)*2,0,TAU);
    ctx.strokeStyle=col;ctx.globalAlpha=.5-i*.14;ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle=locked?'#ffb3c1':'#b8f7d8';
  ctx.font='700 15px Arial,sans-serif';ctx.textAlign='center';
  if(!locked)ctx.fillText('EXIT',ex[0],ex[1]-58);
  else if(G.needGems)ctx.fillText('Need gems: '+faNum(G.gemsGot)+'/'+faNum(G.needGems),ex[0],ex[1]-58);
}
function drawRunner(x,y,face,sq,col,glow,trail,fillA){
  ctx.save();
  ctx.translate(x,y);ctx.scale(2-sq,sq);
  const bob=fillA?0:0;
  // glow
  ctx.shadowColor=col;ctx.shadowBlur=16;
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
  // ghost aura
  const gr=ctx.createRadialGradient(x,y,2,x,y,26);
  gr.addColorStop(0,col+'55');gr.addColorStop(1,col+'00');
  ctx.fillStyle=gr;ctx.fillRect(x-26,y-26,52,52);
  drawRunner(x,y,face,1,col,true,0,1);
  ctx.restore();
}
function drawGhost(){
  if(!G.ghost||!G.ghostOn||!P.alive)return;
  const f=G.bestRuns[G.lv];if(typeof f!=='number')return;
  const idx=Math.min(G.runTick-1,Math.floor(f*60));
  if(idx<0)return;
  drawEchoNoAura(G.ghost.x,G.ghost.y,'#9db8d8',.25);
}
function drawEchoNoAura(x,y,col,a){
  ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.lineCap='round';
  ctx.setLineDash([5,4]);
  ctx.beginPath();ctx.moveTo(x,y-26);ctx.lineTo(x,y+2);ctx.stroke();
  ctx.beginPath();ctx.arc(x,y-31,5,0,TAU);ctx.stroke();
  ctx.restore();
}
function drawSign(t){
  ctx.save();
  ctx.font='600 17px Arial,sans-serif';ctx.textAlign='center';
  ctx.fillStyle='rgba(159,184,216,.85)';
  ctx.shadowColor='rgba(0,0,0,.8)';ctx.shadowBlur=6;
  // clamp inside the canvas so long hints never spill off-screen
  const half=ctx.measureText(t[2]).width/2;
  ctx.fillText(t[2],clamp(t[0],half+16,W-half-16),t[1]);
  ctx.restore();
}
function drawReadyIntro(){
  // level name splash at run start
  if(G.t>1.6)return;
  const a=clamp(1.4-G.t,0,1);
  ctx.save();ctx.globalAlpha=a;
  ctx.fillStyle='rgba(4,6,13,.6)';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#19e3ff';ctx.textAlign='center';
  ctx.font='900 54px Arial,sans-serif';
  ctx.shadowColor='rgba(25,227,255,.7)';ctx.shadowBlur=30;
  ctx.fillText('LEVEL '+faNum(G.lv+1)+': '+LEVELS[G.lv].name.toUpperCase(),W/2,H/2-10);
  ctx.font='500 22px Arial,sans-serif';ctx.fillStyle='#9db8d8';ctx.shadowBlur=0;
  ctx.fillText(LEVELS[G.lv].hint,W/2,H/2+34);
  ctx.restore();
}

/* ---------- HUD / panels ---------- */
function updateHUD(){
  const lvl=LEVELS[G.lv];
  document.querySelector('#hudLevel span').textContent='Level '+faNum(G.lv+1)+': '+lvl.name;
  document.querySelector('#hudDeaths span').textContent=faNum(G.deaths);
  document.querySelector('#hudDeaths small').textContent=lvl.echoEvery?faNum(lvl.echoEvery)+'s shadow delay':(lvl.freeRec?'free recording (E)':'');
  document.querySelector('#hudEchoes span').textContent='Shadows: '+faNum(lvl.echoEvery?Math.min(lvl.maxEcho,Math.floor(G.runTick/(lvl.echoEvery*60))):G.manual.length);
  const rec=document.getElementById('hudRec');
  if(recStart>=0){rec.style.display='flex';document.querySelector('#hudRec span').textContent='RECORDING... (E to finish)';}
  else if(LEVELS[G.lv].freeRec){rec.style.display='flex';document.querySelector('#hudRec span').textContent='Record shadow (E)';}
  else rec.style.display='none';
  document.getElementById('tRec').classList.toggle('show',!!LEVELS[G.lv].freeRec);
}
function updateTimer(){
  document.querySelector('#hudTimer span').textContent=fmtTime(G.t);
}
function showBig(t,sub){
  const m=document.getElementById('msg');
  m.innerHTML=t+(sub?'<div class="sub">'+sub+'</div>':'');
  m.classList.add('show');
}
function hideMsg(){document.getElementById('msg').classList.remove('show');}
function flashOn(){const f=document.getElementById('flash');f.classList.remove('on');void f.offsetWidth;f.classList.add('on');}
function showHint(s,dur){
  const h=document.getElementById('hint');
  h.textContent=s;h.classList.add('show');
  clearTimeout(h._t);h._t=setTimeout(()=>h.classList.remove('show'),dur||2500);
}
function showPanel(id){hidePanels();document.getElementById(id).classList.add('show');}
function hidePanels(){document.querySelectorAll('.panel').forEach(p=>p.classList.remove('show'));}
function pause(){G.state='pause';showPanel('pausePanel');SFX.btn();}
function resume(){if(G.state!=='pause')return;hidePanels();G.state='play';SFX.btn();ac();}
function toggleMute(){sndOn=!sndOn;lsSet('snd',sndOn);syncMuteBtns();if(sndOn)SFX.btn();}
function syncMuteBtns(){const t='Sound: '+(sndOn?'ON':'OFF');
  document.getElementById('btnMuteTitle').textContent=t;document.getElementById('btnMuteP').textContent=t;
  document.getElementById('btnGhostP').textContent='Ghost: '+(G.ghostOn?'ON':'OFF');}
function toggleGhost(){G.ghostOn=!G.ghostOn;lsSet('ghost',G.ghostOn);syncMuteBtns();}

/* ---------- title screen level grid ---------- */
function showTitle(){
  G.state='title';showPanel('titleScreen');buildGrid();
}
function buildGrid(){
  const grid=document.getElementById('lvGrid'),done=lsGet('done',{});
  grid.innerHTML='';
  LEVELS.forEach((l,i)=>{
    const d=document.createElement('div');
    const best=G.bestRuns[i];
    d.className='lvCard'+(done[i]?' done':'');
    d.innerHTML='<div class="n">'+faNum(i+1)+'</div><div class="t">'+l.name+'</div>'+
      '<div class="b">'+((typeof best==='number')
        ?'<svg width="11" height="11" viewBox="0 0 24 24" fill="#ffd166" stroke="none"><path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 16.9 5.9 20.4l1.5-6.8L2.2 9l6.9-.7z"/></svg>'+fmtTime(best)
        :'')+'</div>';
    d.onclick=()=>{ac();startLevel(i)};
    grid.appendChild(d);
  });
}

/* ---------- main loop ---------- */
let last=0;
function frame(ts){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(ts-last)/1000);last=ts;
  if(G.state==='play'){
    G.t+=dt;
    playerTick(); echoControlTick(); contactTick();
    updateTimer(); updateHUD();
    if(G.t%1<dt)SFX.tick();
    G.ghost=null;
    if(G.ghostOn){const f=G.bestRuns[G.lv];
      if(typeof f==='number'&&G.runTick>0){const idx=Math.min(G.runTick-1,Math.floor(f*60));
        if(idx*3+2<G.run.length)G.ghost={x:G.run[idx*3+0],y:G.run[idx*3+1]};}}
  } else if(G.state==='win'){G.winT+=dt;}
  render();
}
function render(){
  ctx.save();
  if(G.shake>0){const m=G.shake*14;ctx.translate((Math.random()-.5)*m,(Math.random()-.5)*m);}
  drawBG();
  if(G.state==='title'){drawTitleScene();ctx.restore();return;}
  const lvl=LEVELS[G.lv];
  for(const t of (lvl.txt||[]))drawSign(t);
  for(const g of (lvl.gem||[]))drawGem(g);
  for(const p of lvl.p)drawPlatform(p);
  for(const s of (lvl.sp||[]))drawSpikes(s);
  if(lvl.b)for(const b of lvl.b)drawButton(b);
  if(lvl.d)for(const d of lvl.d)drawDoor(d);
  drawExit(lvl.exit);
  drawGhost();
  // lag echoes
  if(lvl.echoEvery)for(const e of lagEchoes())drawEcho(e.x,e.y,e.face,e.col,.75);
  // manual echoes
  for(const m of G.manual){const p=manualEchoPos(m);drawEcho(p.x,p.y,p.face,m.col,.85);}
  // player
  if(P.alive){
    // motion trail
    for(let i=6;i<Math.min(18,G.runTick);i+=6){
      const idx=G.runTick-1-i;if(idx<0)break;
      ctx.globalAlpha=.25-i*.01;
      drawRunner(G.run[idx*3],G.run[idx*3+1],G.run[idx*3+2],1,'#19e3ff',false,0,1);
      ctx.globalAlpha=1;
    }
    drawRunner(P.x,P.y,P.face,P.sq,'#19e3ff',true,0,0);
  } else {
    // death pose
    ctx.save();ctx.translate(P.x,P.y);ctx.rotate(G.deadT*4);
    drawRunner(0,0,1,1,'#ff4d6d',true,0,0);ctx.restore();
  }
  drawReadyIntro();
  ctx.restore();
}
function drawTitleScene(){
  // demo runner + its shadows looping
  const T=(performance.now()/1000)%9;
  for(let k=3;k>=1;k--){
    const p=titlePos(T-k*.7);
    drawEcho(p.x,p.y,1,ECHO_COLORS[(k-1)%ECHO_COLORS.length],.55);
  }
  const p=titlePos(T);drawRunner(p.x,p.y,1,1,'#19e3ff',true,0,0);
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

/* ---------- stage scaling ---------- */
function fit(){
  const s=Math.min(innerWidth/W,innerHeight/H);
  const st=document.getElementById('stage');
  st.style.width=(W*s)+'px';st.style.height=(H*s)+'px';
}
addEventListener('resize',fit);fit();

/* ---------- wire buttons ---------- */
document.getElementById('btnPlay').onclick=()=>{ac();startLevel(0);};
document.getElementById('btnNext').onclick=()=>{SFX.btn();nextLevel();};
document.getElementById('btnAgain').onclick=()=>{SFX.btn();startLevel(G.lv);};
document.getElementById('btnLevels').onclick=()=>{SFX.btn();showTitle();};
document.getElementById('btnResume').onclick=()=>resume();
document.getElementById('btnRestartP').onclick=()=>startLevel(G.lv);
document.getElementById('btnLevelsP').onclick=()=>{SFX.btn();showTitle();};
document.getElementById('btnMuteTitle').onclick=()=>toggleMute();
document.getElementById('btnMuteP').onclick=()=>toggleMute();
document.getElementById('btnGhostP').onclick=()=>toggleGhost();

syncMuteBtns();
showTitle();
requestAnimationFrame(frame);
