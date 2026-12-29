
/* ================= GAME STATE ================= */
const G={state:'title', lv:0, deaths:0, t:0, runTick:0, run:[],
  manual:[], bestRuns:[], scores:{},
  gemsGot:0, needGems:0, shake:0, winT:0, deadT:0, hintT:0};
const P={x:0,y:0,vx:0,vy:0,w:26,h:38,onGround:false,coyote:0,jbuf:0,
  face:1, sq:1, alive:true};
let doorOpenT=0; // 0..1 animation

/* ---------- physics constants ---------- */
const GRAV=2500, MOVE=430, ACC=2600, FRICT=1900, JUMPV=-830, MAXFALL=1500;

/* ---------- storage ---------- */
function lsGet(k,d){try{const v=localStorage.getItem('ss_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem('ss_'+k,JSON.stringify(v))}catch(e){}}
G.bestRuns=lsGet('best',{}); G.scores=lsGet('score',{}); sndOn=lsGet('snd',true);

/* ---------- scoring ---------- */
// smart score: difficulty base + speed vs par + flawless bonus - death penalty.
// Deaths escalate: 150, 500, 1050, 1800... so repeat deaths bite ever harder.
// No floor: a bad enough run scores below zero (and drags the total down).
function levelScore(lv,t,deaths){
  const par=LEVELS[lv].par||25;
  const base=500+lv*150;                                // harder level = bigger base
  const speed=Math.max(0,Math.round(1200*par/(par+t))); // t=par -> 600, faster = more
  const flawless=deaths===0?500:0;                      // never died = bonus
  const pen=100*deaths*deaths+50*deaths;                // escalating death cost
  return {base,speed,flawless,pen,par,total:base+speed+flawless-pen};
}
function totalScore(){let s=0;for(const k in G.scores)s+=G.scores[k];return s;}

/* ---------- level lifecycle ---------- */
function startLevel(i){
  startLevelKeep(i,false);
}
function startLevelKeep(i,keepDeaths){
  G.lv=i; const lvl=LEVELS[i];
  G.state='play'; G.t=0; G.runTick=0; G.run=[]; G.manual=[];
  G.gemsGot=0; G.needGems=lvl.needGems||0; if(!keepDeaths)G.deaths=0;
  G.shake=0; G.winT=0; G.deadT=0;
  if(lvl.gem)for(const g of lvl.gem)g.got=false;
  P.x=lvl.spawn[0];P.y=lvl.spawn[1];P.vx=0;P.vy=0;P.alive=true;P.sq=1;P.face=1;
  doorOpenT=0; recStart=-1;
  keys.left=keys.right=keys.jump=false; jumpPressed=false; // reset stuck inputs
  hidePanels(); hideMsg();
  showHint(lvl.hint,4200);
  SFX.btn(); updateHUD();
}
function nextLevel(){
  if(G.lv+1<LEVELS.length)startLevel(G.lv+1);
  else {G.state='title';showTitle();}
}

/* ---------- player tick ---------- */
function playerTick(){
  if(!P.alive){G.deadT+=TICK; if(G.deadT>1.7)startLevelKeep(G.lv,true); return;}
  const dir=(keys.right?1:0)-(keys.left?1:0);
  if(dir!==0){P.vx+=dir*ACC*TICK;P.face=dir;}
  else{const s=Math.sign(P.vx);P.vx-=s*FRICT*TICK;if(Math.sign(P.vx)!==s)P.vx=0;}
  P.vx=clamp(P.vx,-MOVE,MOVE);
  if(jumpPressed){P.jbuf=.12;jumpPressed=false;}
  if(P.jbuf>0)P.jbuf-=TICK;
  if(P.onGround)P.coyote=.1;else P.coyote-=TICK;
  if(P.jbuf>0&&P.coyote>0){P.vy=JUMPV;P.jbuf=0;P.coyote=0;SFX.jump();}
  P.vy=Math.min(P.vy+GRAV*TICK,MAXFALL);
  moveAndCollide();
  const tgt=!P.onGround?1.1:(Math.abs(P.vx)>60?.93:1);
  P.sq=lerp(P.sq,tgt,.22);
  // record this run (for lag-echoes + best-run ghost)
  G.run.push(P.x,P.y,P.face);G.runTick++;
  if(G.shake>0)G.shake-=TICK;
}

function solids(){
  const lvl=LEVELS[G.lv], list=lvl.p.map(platRect);
  if(lvl.d&&doorOpenT<0.95)for(const d of lvl.d)list.push([d[0],d[1],d[2],d[3]]);
  return list;
}
/* a platform touching the designed 1280 edge stretches to the screen edge on wide windows */
function platRect(p){
  const l=p[0]===0?EXT:0, r=p[0]+p[2]===W?EXT:0;
  return [p[0]-l,p[1],p[2]+l+r,p[3]];
}
function rectsHit(a,b){
  const bx=Array.isArray(b)?b[0]:b.x, by=Array.isArray(b)?b[1]:b.y,
        bw=Array.isArray(b)?b[2]:b.w, bh=Array.isArray(b)?b[3]:b.h;
  return a.x<bx+bw&&a.x+a.w>bx&&a.y<by+bh&&a.y+a.h>by;
}
function wallXYWH(w){return Array.isArray(w)?[w[0],w[1],w[2],w[3]]:[w.x,w.y,w.w,w.h];}
function moveAndCollide(){
  const walls=solids();
  P.x+=P.vx*TICK;
  let box={x:P.x-13,y:P.y-19,w:26,h:38};
  for(const w0 of walls){const w=wallXYWH(w0);if(rectsHit(box,w)){
    if(P.vx>0)P.x=w[0]-13; else if(P.vx<0)P.x=w[0]+w[2]+13; P.vx=0;
    box={x:P.x-13,y:P.y-19,w:26,h:38};
  }}
  P.y+=P.vy*TICK;P.onGround=false;
  box={x:P.x-13,y:P.y-19,w:26,h:38};
  for(const w0 of walls){const w=wallXYWH(w0);if(rectsHit(box,w)){
    if(P.vy>0){P.y=w[1]-19;P.onGround=true;if(P.vy>600)SFX.land();}
    else if(P.vy<0)P.y=w[1]+w[3]+19;
    P.vy=0;box={x:P.x-13,y:P.y-19,w:26,h:38};
  }}
  // left and right screen edges are solid walls: the player can never leave
  // the screen sideways — nothing happens there (no wrap, no death)
  const L=13-EXT, R=W+EXT-13;
  if(P.x<L)P.x=L; else if(P.x>R)P.x=R;
  if(P.y>H+120){die('fell into the void');return;}
  if(spikeHit(P.x,P.y))die('spikes');
  // if a closing door overlaps the player, push them out horizontally (no cheese, no stuck)
  const lvl0=LEVELS[G.lv];
  if(lvl0.d)for(const d of lvl0.d){
    const dw={x:d[0],y:d[1],w:d[2],h:d[3]};
    if(doorOpenT<0.55&&rectsHit({x:P.x-13,y:P.y-19,w:26,h:38},dw)){
      const cx=d[0]+d[2]/2;
      P.x=(P.x<cx)?d[0]-14:d[0]+d[2]+14; // shove to nearer side
    }
  }
}

function spikeHit(px,py){
  const lvl=LEVELS[G.lv];
  for(const s of (lvl.sp||[])){
    if(rectsHit({x:px-10,y:py-16,w:20,h:30},{x:s[0]+5,y:s[1]-13,w:s[2]-10,h:15}))return true;
  }
  return false;
}

/* ---------- moving hazards: saw / crusher / blinking laser ---------- */
/* saw {x,y,range,v,vert?}: patrols range px at v px/s (triangle wave from t) */
function triWave(d,range){return d<range?d:2*range-d;}
function sawPos(s){
  const d=(G.t*s.v)%(2*s.range), off=triWave(d,s.range);
  return {x:s.vert?s.x:s.x+off, y:s.vert?s.y+off:s.y};
}
/* crush {x,y,w,range,v}: block head at y, slams down range px */
function crushPos(c){const d=(G.t*c.v)%(2*c.range);return c.y+triWave(d,c.range);}
/* laser {x,y,len,per,on,vert?}: ON for `on` s of every `per` s cycle */
function laserOn(l){return (G.t%l.per)<l.on;}
function hazardHit(){
  const lvl=LEVELS[G.lv], box={x:P.x-13,y:P.y-19,w:26,h:38};
  for(const s of (lvl.saw||[])){const p=sawPos(s);
    if(rectsHit(box,{x:p.x-15,y:p.y-15,w:30,h:30}))return 'the saw blade';}
  for(const c of (lvl.crush||[])){const cy=crushPos(c);
    if(rectsHit(box,{x:c.x,y:cy,w:c.w,h:26}))return 'the crusher';}
  for(const l of (lvl.laser||[])){if(!laserOn(l))continue;
    const r=l.vert?{x:l.x-4,y:l.y,w:8,h:l.len}:{x:l.x,y:l.y-4,w:l.len,h:8};
    if(rectsHit(box,r))return 'the laser';}
  return null;
}

/* ---------- echoes ---------- */
/* lag echoes: i-th = player's own path (i*echoEvery) seconds ago; lethal if lethalEcho */
function lagEchoes(){
  const lvl=LEVELS[G.lv], out=[];
  if(!lvl.echoEvery)return out;
  const per=lvl.echoEvery*60;
  for(let i=1;i<=lvl.maxEcho;i++){
    const idx=G.runTick-1-i*per;
    if(idx<0)continue;
    out.push({x:G.run[idx*3],y:G.run[idx*3+1],face:G.run[idx*3+2],
      col:ECHO_COLOR,born:G.runTick-i*per});
  }
  return out;
}
/* manual record with E (freeRec levels): loop-replay echo */
let recStart=-1;
function echoControlTick(){
  const lvl=LEVELS[G.lv];
  if(recPressed){
    recPressed=false;
    if(!lvl.freeRec){showHint('No free recording in this level',900);return;}
    if(recStart<0){recStart=G.runTick;SFX.rec();showHint('Recording... press E again to create the shadow',1500);}
    else{
      const frames=G.run.slice(recStart*3);
      if(frames.length>=30){
        G.manual.push({frames,tick:0,col:ECHO_COLOR});
        SFX.echoIn();showHint('Shadow created — replaying your path!',1200);
        if(G.manual.length>lvl.maxEcho)G.manual.shift();
      } else showHint('Recording too short',900);
      recStart=-1;
    }
  }
  for(const m of G.manual)m.tick++;
  if(recStart>=0&&P.alive){/* recording happens via G.run automatically */}
}
function manualEchoPos(m){
  const n=m.frames.length/3;
  const idx=Math.floor(m.tick/1)%n;
  return {x:m.frames[idx*3],y:m.frames[idx*3+1],face:m.frames[idx*3+2]};
}

/* ---------- deadly contact + mechanics ---------- */
function contactTick(){
  const lvl=LEVELS[G.lv];
  if(!P.alive)return;
  const hz=hazardHit();
  if(hz)return die(hz);
  if(lvl.lethalEcho){
    for(const e of lagEchoes()){
      const dx=P.x-e.x,dy=P.y-e.y;
      if(dx*dx+dy*dy<24*24){die('your shadow caught you');return;}
    }
    for(const m of G.manual){
      const p=manualEchoPos(m),dx=P.x-p.x,dy=P.y-p.y;
      if(dx*dx+dy*dy<24*24){die('collided with your teammate');return;}
    }
  }
  // buttons & doors
  if(lvl.b){
    let held=false;
    for(const b of lvl.b){
      const on=(px,py)=>px>b[0]-14&&px<b[0]+58&&py>b[1]-16&&py<b[1]+26;
      if(P.alive&&on(P.x,P.y+19))held=true;
      for(const m of G.manual){const p=manualEchoPos(m);if(on(p.x,p.y+19))held=true;}
      for(const e of lagEchoes())if(on(e.x,e.y+19))held=true;
    }
    doorOpenT=lerp(doorOpenT,held?1:0,.3);
  } else doorOpenT=1;
  // gems
  if(lvl.gem)for(const g of lvl.gem){
    if(!g.got&&Math.abs(P.x-g[0])<32&&Math.abs(P.y-g[1])<44){g.got=true;G.gemsGot++;SFX.coin();updateHUD();}
  }
  // exit
  const ex=lvl.exit;
  const locked=G.gemsGot<G.needGems;
  if(P.alive&&Math.abs(P.x-ex[0])<38&&Math.abs(P.y-ex[1])<52&&!locked)win();
}

/* ---------- death / win ---------- */
function die(reason){
  if(!P.alive)return;
  P.alive=false;G.deadT=0;G.deaths++;G.shake=.5;
  SFX.death();
  showBig('YOU KILLED YOURSELF',reason+' • '+QUIP(QUIPS_DIE),true);
  flashOn(); updateHUD();
}
function win(){
  G.state='win';G.winT=0;SFX.win();
  const lvl=LEVELS[G.lv];
  const t=G.t, prev=G.bestRuns[G.lv], rec=!(prev>=0)||t<prev;
  if(rec)G.bestRuns[G.lv]=t;
  lsSet('best',G.bestRuns);
  // score: every clear REPLACES the level's standing — play better to raise
  // it, play worse to lower it (even below zero); the total follows along
  const sc=levelScore(G.lv,t,G.deaths), scPrev=G.scores[G.lv];
  G.scores[G.lv]=sc.total;
  lsSet('score',G.scores);
  const done=lsGet('done',{});done[G.lv]=true;lsSet('done',done);
  showBig('LEVEL CLEAR!',QUIP(QUIPS_WIN));
  updateHUD();
  setTimeout(()=>{
    document.getElementById('winStats').innerHTML=
      'Time: <span class="v">'+fmtTime(t)+'</span>'+(rec?' <span class="newRec">NEW RECORD! ✦</span>':((typeof prev==='number')?' (best: '+fmtTime(prev)+')':''))+
      '<br>Deaths: <span class="v">'+faNum(G.deaths)+'</span>'+
      '<br>Score: <span class="v">'+faNum(sc.total)+'</span>'+
      (typeof scPrev!=='number'?'':
        sc.total>scPrev?' <span class="newRec">▲ better (was '+faNum(scPrev)+') ✦</span>':
        sc.total<scPrev?' <span class="sub2">▼ worse (was '+faNum(scPrev)+')</span>':' (unchanged)')+
      '<br><span class="sub2">base '+sc.base+' · speed +'+sc.speed+' (par '+sc.par+'s)'+(sc.flawless?' · flawless +'+sc.flawless:'')+(sc.pen?' · deaths -'+sc.pen:'')+'</span>'+
      (G.needGems?'<br>Gems: <span class="v">'+faNum(G.gemsGot)+'/'+faNum(G.needGems)+'</span>':'');
    document.getElementById('winQuip').textContent=G.lv===LEVELS.length-1
      ?'End of the free levels! If you liked it, this was only 10 of 30 levels of the full version.'
      :QUIP(QUIPS_WIN);
    document.getElementById('btnNext').style.display=G.lv===LEVELS.length-1?'none':'';
    showPanel('winPanel');
  },900);
}
