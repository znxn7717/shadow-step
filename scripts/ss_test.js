// Automated gameplay test harness — runs inside the page via agent-browser eval (which awaits it:
// the server-level tests await native crypto). Each test returns a PASS/FAIL string.
(async function(){
  const R=[]; const T=(name,fn)=>{try{const r=fn();R.push((r?'PASS':'FAIL')+' '+name)}catch(e){R.push('ERR '+name+': '+e.message)}};
  const KD=(c)=>window.dispatchEvent(new KeyboardEvent('keydown',{code:c,bubbles:true}));
  const KU=(c)=>window.dispatchEvent(new KeyboardEvent('keyup',{code:c,bubbles:true}));
  const step=(n)=>{for(let i=0;i<n;i++){ /* advance frames via direct tick calls */ playerTick(); echoControlTick(); contactTick(); }};
  const wait=(sec)=>step(Math.round(sec*60));

  // --- L1: walk right and reach exit ---
  T('L1-start',()=>{startLevel(0);return G.state==='play'&&P.alive});
  T('L1-walk-right',()=>{keys.right=true;wait(1.0);keys.right=false;return P.x>300});
  T('L1-walk-left',()=>{keys.left=true;wait(0.5);keys.left=false;return P.x<400});
  // jump over gap between platforms toward exit
  T('L1-jump',()=>{keys.right=true;KD('Space');wait(0.4);KU('Space');wait(0.6);keys.right=false;return true});
  T('L1-exit-reach',()=>{ // teleport-free legit attempt: just verify exit zone works by stepping into it
    startLevel(0); keys.right=true; let j=0;
    for(let i=0;i<60*8;i++){ if(P.onGround&&j<4){KD('Space');KU('Space');j++;} playerTick();echoControlTick();contactTick(); if(G.state==='win')break; }
    keys.right=false; return G.state==='win'});

  // --- L2: lethal lag echo kills player if idle ---
  T('L2-echo-lethal',()=>{startLevel(1); wait(7.5); return !P.alive&&G.deaths===1});
  T('L2-restart-after-death',()=>{wait(2.2); return G.state==='play'&&P.alive&&G.deaths>=1});

  // --- L3: spikes kill ---
  T('L3-spike-death',()=>{startLevel(2); keys.right=true; const d0=G.deaths; wait(1.0); keys.right=false;
    return !P.alive&&G.deaths>d0});
  T('L3-restart',()=>{wait(2.2); return G.state==='play'&&P.alive});

  // --- L4: manual echo + button + door ---
  T('L4-record-echo',()=>{startLevel(3); recPressed=true; echoControlTick(); wait(0.6);
    recPressed=true; echoControlTick(); return G.manual.length===1});
  T('L4-door-opens-with-echo-on-button',()=>{ startLevel(3);
    // record a path that stands on the button: walk to button, wait, press E again
    recPressed=true; echoControlTick(); keys.right=true; wait(0.55); keys.right=false;
    wait(0.8); recPressed=true; echoControlTick();
    // echo replays loop: find a moment echo is on the button
    let opened=false;
    for(let i=0;i<60*6;i++){ playerTick();echoControlTick();contactTick();
      if(doorOpenT>0.9){opened=true;break;} if(!P.alive)break; }
    return opened});

  // --- L5: gems + exit lock ---
  T('L5-exit-locked-without-gems',()=>{startLevel(4);
    // stand at exit without gems
    P.x=LEVELS[4].exit[0];P.y=LEVELS[4].exit[1]; for(let i=0;i<3;i++){playerTick();echoControlTick();contactTick();}
    return G.state==='play'});
  T('L5-gem-collect',()=>{const g=LEVELS[4].gem[0];P.x=g[0];P.y=g[1];wait(0.1);return G.gemsGot===1});
  T('L5-win-with-gems',()=>{for(const g of LEVELS[4].gem){P.x=g[0];P.y=g[1];wait(0.05);}
    P.x=LEVELS[4].exit[0];P.y=LEVELS[4].exit[1]; wait(0.1); return G.state==='win'});

  // --- ghost & storage (ghost checked separately: needs a real rAF frame) ---
  T('best-run-saved',()=>{const b=lsGet('best',[]);return b[0]!==undefined&&b[0]>=0});

  // --- regression: old best-run ghost froze in place as a stuck dashed figure ---
  T('no-stuck-ghost',()=>{startLevel(1); G.bestRuns[1]=0.5; wait(2.5);
    return typeof G.ghost==='undefined';});

  // --- L6: saw kills ---
  T('L6-saw-lethal',()=>{startLevel(5); const s=LEVELS[5].saw[0];
    P.x=sawPos(s).x; P.y=641; contactTick(); return !P.alive;});
  T('hazard-motion',()=>{const s=LEVELS[5].saw[0]; const t0=G.t;
    G.t=0; const a=sawPos(s).x; G.t=1; const b=sawPos(s).x; G.t=t0;
    return a!==b;});

  // --- L7: crusher kills (frozen at its lowest point) ---
  T('L7-crusher-lethal',()=>{startLevel(6); const c=LEVELS[6].crush[0];
    G.t=c.range/c.v; // phase where the block is fully down
    P.x=c.x+c.w/2; P.y=641; contactTick(); return !P.alive;});

  // --- L8: laser kills when ON, safe when OFF ---
  T('L8-laser-lethal',()=>{startLevel(7); const l=LEVELS[7].laser[0];
    G.t=l.on/2; P.x=l.x+30; P.y=l.y+10; contactTick(); return !P.alive;});
  T('L8-laser-safe-when-off',()=>{startLevel(7); const l=LEVELS[7].laser[0];
    G.t=l.per-0.2; P.x=l.x+30; P.y=l.y+10; contactTick(); return P.alive;});

  // --- scoring: a clear saves the standing; totals sum in the HUD ---
  T('score-saved-and-summed',()=>{startLevel(0);G.t=10;G.deaths=0;win();
    const s=lsGet('score',{});const shown=parseInt(document.querySelector('#hudScore span').textContent,10);
    return s[0]===levelScore(0,10,0).total&&shown===totalScore();});

  // --- screen edges are solid walls (on wide windows they sit at the screen edge: EXT per
  //     side): no wrap, no death — but the void below still kills ---
  T('edge-block-left',()=>{startLevel(0);P.x=13-EXT-40;P.vx=-300;playerTick();
    return P.alive&&G.deaths===0&&P.x>=13-EXT-0.01;});
  T('edge-block-right',()=>{P.x=W+EXT+40;P.vx=300;playerTick();
    return P.alive&&P.x<=W+EXT-13+0.01;});
  T('edge-block-left-walk',()=>{startLevel(0);P.x=13-EXT+60;keys.left=true;wait(.6);keys.left=false;
    return P.alive&&Math.abs(P.x-(13-EXT))<0.5;});
  T('fall-void-kills',()=>{startLevel(2);P.y=H+200;playerTick();
    return !P.alive&&G.deaths===1;});
  T('edge-block-recorded',()=>{startLevel(1);P.x=13-EXT-40;P.vx=-300;playerTick();
    return G.run[G.run.length-3]===P.x&&P.x>=13-EXT;});

  // --- pause button (web + touch) and Esc still toggle pause ---
  T('pause-btn-pauses',()=>{startLevel(0);document.getElementById('btnPause').dispatchEvent(new Event('click'));return G.state==='pause';});
  T('pause-btn-resumes',()=>{document.getElementById('btnPause').dispatchEvent(new Event('click'));return G.state==='play';});
  T('esc-still-pauses',()=>{window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',bubbles:true}));return G.state==='pause';});

  // --- HUD is one compact row ---
  T('hud-one-row',()=>{const els=[...document.querySelectorAll('#hudBar .hItem')].filter(e=>e.offsetParent);
    const tops=els.map(e=>e.getBoundingClientRect().top);
    return els.length>=5&&tops.length===els.length&&(Math.max(...tops)-Math.min(...tops))<3;});

  // --- fixed 60 Hz simulation: one second of play after the level intro gives the same state at any refresh rate ---
  const runFrames=sec=>{last=1e6;acc=0;for(let i=1;i<=Math.round(60*sec);i++)simulate(1e6+i*1000/60);}; // 60 fps frames
  T('fixed-step-any-refresh-rate',()=>{
    const run=hz=>{startLevel(0);keys.right=true;last=1e6;acc=0;
      for(let i=1;i<=Math.round(hz*(INTRO_END+1));i++)simulate(1e6+i*1000/hz); // intro first, then 1 s of play
      keys.right=false;return [G.t,G.runTick,P.x];};
    const a=run(60);
    return [30,120,144].map(run).every(r=>Math.abs(Math.round(r[0]/TICK)-Math.round(a[0]/TICK))<=1&&Math.abs(r[1]-a[1])<=1&&Math.abs(r[2]-a[2])<8);});

  // --- level intro: title + hint on a dark veil (10% of the stage shows through); the run starts only once it has fully faded ---
  const pxAt=()=>ctx.getImageData(Math.round((OX+1154*K)*DPR),Math.round((OY+590*K)*DPR),1,1).data[0]; // EXIT outline pixel (world 1154,590)
  const veiled=(dim,bright)=>{const r=dim/bright;return r>.05&&r<.2;}; // ~10% of the original brightness is left
  T('intro-holds-the-run',()=>{startLevel(0);keys.right=true;runFrames(INTRO_END-.5);
    const held=G.introT<INTRO_END&&G.t===0&&G.runTick===0&&P.x===LEVELS[0].spawn[0];
    runFrames(1);keys.right=false;return held&&G.introT>=INTRO_END&&G.t>=TICK&&P.x>LEVELS[0].spawn[0];});
  T('intro-dims-the-stage',()=>{fit();startLevel(0);G.introT=1;render();
    const dim=pxAt();G.introT=INTRO_END;render();return veiled(dim,pxAt());});
  T('death-message-dims-the-stage',()=>{fit();startLevel(0);die('test');G.shake=0;render();
    const dim=pxAt();startLevel(0);render();return veiled(dim,pxAt())&&!document.getElementById('msg').classList.contains('show');});
  T('intro-discards-early-presses',()=>{startLevel(0);KD('Space');KU('Space');recPressed=true;runFrames(INTRO_END+.3);
    return P.vy===0&&P.y===LEVELS[0].spawn[1]&&recStart<0&&G.manual.length===0;});
  T('no-bottom-hint-at-level-start',()=>{startLevel(0);return !document.getElementById('hint').classList.contains('show');});

  // --- responsive stage: fills the window; wide windows stretch edge platforms to the walls ---
  T('stage-fills-window',()=>{fit();const st=document.getElementById('stage');
    return st.clientWidth===innerWidth&&st.clientHeight===innerHeight&&
      cv.width===Math.round(innerWidth*Math.min(2,devicePixelRatio||1))&&EXT>=0;});
  T('wide-window-stretches-edge-platforms',()=>{fit();const e=EXT;
    const inner=platRect([300,545,200,24]),floor=platRect([0,660,1280,60]),left=platRect([0,660,340,60]);
    return inner[0]===300&&inner[2]===200&&floor[0]===-e&&Math.abs(floor[2]-(W+2*e))<1e-6&&
      left[0]===-e&&left[2]===340+e;});

  // --- series 2 mechanics on synthetic stages: pendulum, sentry, falling spike, mine, rotor ---
  const synth=(i,extra)=>{const real=LEVELS[i];LEVELS[i]=Object.assign({name:'test',echoEvery:0,maxEcho:0,p:[[0,660,1280,60]],spawn:[70,641],exit:[1200,610]},extra);
    return ()=>{LEVELS[i]=real};};
  const withStage=(i,extra,fn)=>{const done=synth(i,extra);try{return fn();}finally{done();}};
  T('pendulum-lethal-at-lowest-point',()=>withStage(10,{pend:[{x:640,y:120,len:500,amp:.75,per:2,off:.3}]},()=>{
    startLevel(10);G.t=1-.3;P.x=640;P.y=641;contactTick();return !P.alive;}));
  T('pendulum-safe-at-swing-end',()=>withStage(10,{pend:[{x:640,y:120,len:500,amp:.75,per:2,off:.3}]},()=>{
    startLevel(10);G.t=.5-.3;P.x=640;P.y=641;contactTick();return P.alive;}));
  T('sentry-bolt-lethal-in-flight',()=>withStage(11,{shot:[{x:1270,y:641,dir:'l',per:1.2,len:1240,v:560,off:.2}]},()=>{
    startLevel(11);G.t=.2+.25;P.x=1270-560*.25;P.y=641;contactTick();return !P.alive;}));
  T('sentry-bolt-not-fired-yet',()=>withStage(11,{shot:[{x:1270,y:641,dir:'l',per:1.2,len:1240,v:560,off:.2}]},()=>{
    startLevel(11);G.t=.15;P.x=1130;P.y=641;contactTick();return P.alive;}));
  T('falling-spike-drops-on-player-below',()=>withStage(12,{drop:[{x:300,y:558}]},()=>{
    startLevel(12);P.x=300;P.y=641;wait(.5);return !P.alive&&LEVELS[12].drop[0].st===2;}));
  T('falling-spike-hangs-until-beneath',()=>withStage(12,{drop:[{x:300,y:558}]},()=>{
    startLevel(12);P.x=150;P.y=641;wait(.5);return P.alive&&LEVELS[12].drop[0].st===0;}));
  const tick=()=>{G.t+=TICK;playerTick();echoControlTick();contactTick();}; // one engine step (step() is shadowed above)
  const waitT=sec=>{for(let i=0;i<Math.round(sec*60);i++)tick();}; // like wait(), but on the level clock
  T('mine-arms-and-blasts',()=>withStage(13,{mine:[{x:300,y:652}]},()=>{
    startLevel(13);P.x=240;P.y=641;waitT(1.3);return !P.alive&&G.deaths===1;}));
  T('mine-idle-out-of-range',()=>withStage(13,{mine:[{x:300,y:652}]},()=>{
    startLevel(13);P.x=100;P.y=641;waitT(1.3);return P.alive&&LEVELS[13].mine[0].st===0;}));
  T('rotor-beam-lethal-pointing-down',()=>withStage(14,{rot:[{x:640,y:300,len:200,per:2}]},()=>{
    startLevel(14);G.t=.5;P.x=640;P.y=481;contactTick();return !P.alive;}));
  T('rotor-beam-safe-pointing-up',()=>withStage(14,{rot:[{x:640,y:300,len:200,per:2}]},()=>{
    startLevel(14);G.t=1.5;P.x=640;P.y=481;contactTick();return P.alive;}));

  // --- series 2: ten stages, named, worth more score each than the one before (as in series 1) ---
  T('series2-ten-levels-named',()=>LEVELS.length===20&&seriesName(1)==='Deeper Shadows'&&seriesRange(1).a===10&&seriesRange(1).b===20);
  T('score-rises-every-level',()=>LEVELS.every((_,i)=>i===0||levelScore(i,30,0).total>levelScore(i-1,30,0).total));
  // their data lives in the server database, not in the build: the public level components carry the names only
  T('series2-public-build-carries-names-only',()=>LEVELS.slice(10).every(l=>typeof l.name==='string'&&l.name&&l.spawn===undefined&&l.hint===undefined&&l.p===undefined));
  // run_tests.js hands the suite the real series 2 levels straight from server/shadowstep.sqlite for the replays below
  for(const k in window.__SS_DB)Object.assign(LEVELS[k-1],window.__SS_DB[k]); // DB ids are 1-based level numbers

  // --- series 2 stages are physically completable: frame-exact scripted runs reach the exit ---
  const S2_RUNS={10:'36r36R8l36r12R1r36R15r',11:'36L36r24R36J24R36r1R24r4L34r',12:'24R24L36r4R36r12.24R18l18R4r18R24r6R34J',13:'12R36r2R36.8J16.36R12l36r18.36R',14:'24r3R36r6.36r36.12l40R36r2R',15:'36r8R36r25R8L1J1L5.6L25.1J14.6r18L36r8R2r40R',16:'18R36.24R12J12l4.36r6R36r6.36r12R',17:'6R36r18.36r3R36J18L36r36.36r36R',18:'18R18L24r36.24r1R36.24R12.36r51R',19:'18R12L24r36.8J24r6.6r12R36.24J18R12.24r8R29r'};
  const replay=(lv,rle)=>{const ext=EXT;EXT=0;startLevel(lv); // runs were recorded on the designed 1280 grid
    try{let inp='';rle.replace(/(\d+)([.LRJlr])/g,(m,n,c)=>{inp+=c.repeat(+n);return m;});let pj=false;
      for(const ch of inp){const L=ch==='L'||ch==='l',R=ch==='R'||ch==='r',J=ch==='J'||ch==='l'||ch==='r';
        keys.left=L;keys.right=R;if(J&&!pj)jumpPressed=true;if(!J&&pj&&P.vy<0)P.vy*=.45;keys.jump=J;pj=J;tick();
        if(G.state==='win')return true;if(!P.alive)return false;}
      return G.state==='win';}finally{EXT=ext;}};
  LEVELS.slice(10).forEach((_,i)=>T('L'+(i+11)+'-completable',()=>replay(10+i,S2_RUNS[10+i])));

  // --- smart scoring: time, deaths and difficulty matter; every clear replaces the standing ---
  T('score-penalizes-deaths',()=>levelScore(0,10,0).total>levelScore(0,10,3).total);
  T('score-rewards-speed',()=>levelScore(0,5,0).total>levelScore(0,40,0).total);
  T('score-replaces-both-ways',()=>{const lv=9;G.scores[lv]=2000;lsSet('score',G.scores);
    startLevel(lv);G.t=60;G.deaths=9;win();const worse=G.scores[lv];
    startLevel(lv);G.t=25;G.deaths=0;win();const better=G.scores[lv];
    return worse===levelScore(lv,60,9).total&&worse<2000&&better===levelScore(lv,25,0).total&&better>worse;});
  T('score-can-go-negative',()=>{startLevel(0);G.t=90;G.deaths=8;win();
    return G.scores[0]===levelScore(0,90,8).total&&G.scores[0]<0;});

  // --- deaths hurt more: escalating penalty, harsher than the old flat 120 ---
  T('score-death-penalty-escalates',()=>{const p1=levelScore(0,25,1).pen,p2=levelScore(0,25,2).pen,p3=levelScore(0,25,3).pen;
    return p1>120&&p2>2*p1&&p3>2*p2;});

  // --- series menu: one card per 10 stages; it opens the stage list ---
  T('series-one-card',()=>{buildPacks();
    return document.querySelectorAll('#packGrid .packCard').length===Math.ceil(LEVELS.length/10);});
  T('series-card-shows-total',()=>{const c=document.querySelector('#packGrid .packCard'); // card total = its own series
    return c.textContent.includes(String(seriesScore(0)));});
  T('series-card-opens-list',()=>{document.querySelector('#packGrid .packCard').dispatchEvent(new Event('click'));
    return document.getElementById('levelsPanel').classList.contains('show')&&
      document.querySelectorAll('#stageGrid .lvCard').length===Math.min(LEVELS.length,10);});
  T('series-card-shows-name',()=>{buildPacks();
    return document.querySelector('#packGrid .packCard .n').textContent==='First Steps';});
  T('levels-title-shows-name',()=>{showLevels(0);
    return document.getElementById('levelsTitle').textContent==='LEVELS 1-10 \u00b7 FIRST STEPS';});
  T('stage-card-shows-score-not-time',()=>{const c0=[...document.querySelectorAll('#stageGrid .lvCard')][0];
    const txt=c0.querySelector('.b').textContent;
    return txt.includes(String(G.scores[0]))&&!txt.includes('s');});
  T('stage-card-negative-in-red',()=>{const c0=[...document.querySelectorAll('#stageGrid .lvCard')][0];
    return G.scores[0]<0?c0.querySelector('.b .chip').classList.contains('neg'):true;});
  T('stage-card-click-starts-level',()=>{[...document.querySelectorAll('#stageGrid .lvCard')][0].dispatchEvent(new Event('click'));
    return G.state==='play'&&G.lv===0;});
  T('levels-back-returns-title',()=>{showTitle();document.getElementById('btnBackTitle').dispatchEvent(new Event('click'));
    return document.getElementById('titleScreen').classList.contains('show')&&
      !document.getElementById('levelsPanel').classList.contains('show');});
  T('pause-levels-opens-list',()=>{startLevel(0);pause();document.getElementById('btnLevelsP').dispatchEvent(new Event('click'));
    const ok=document.getElementById('levelsPanel').classList.contains('show');showTitle();return ok;});

  // --- pause button: 10 px lower and further left than the HUD corner, a quarter bigger ---
  T('pause-btn-lower-left-bigger',()=>{const cs=getComputedStyle(document.getElementById('btnPause')),hud=document.getElementById('hud'),
    fs=parseFloat(getComputedStyle(hud).fontSize),row=hud.classList.contains('narrow')?2.75:.55;
    return Math.abs(parseFloat(cs.top)-(row*fs+10))<.5&&Math.abs(parseFloat(cs.right)-(.55*fs+10))<.5&&
      Math.abs(parseFloat(cs.width)-2.875*fs)<.5&&Math.abs(parseFloat(cs.height)-2.875*fs)<.5;});

  // --- touch layout editor (a menu option on touch builds only): defaults = the CSS; drag/resize every button; cache + server; reset ---
  const wasTouch=touchUI.classList.contains('on');touchUI.classList.add('on');fit(); // headless: pretend a touch device
  const tb=id=>{const r=document.getElementById(id).getBoundingClientRect();return {x:(r.left+r.width/2)/innerWidth,y:(r.top+r.height/2)/innerHeight,
    w:r.width,l:r.left,t:r.top,rt:r.right,b:r.bottom};};
  const PE=(el,t,id,x,y)=>el.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:x,clientY:y,bubbles:true,cancelable:true}));
  const syncThen=v=>({then:f=>syncThen(f(v)),catch:()=>syncThen(v)}); // a promise that settles at once: the sync logic stays testable
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b); // the cache is read back as a fresh object: compare by value
  const mockApi=res=>{const calls=[],real=window.fetch;SS_API='https://ss.example';SS_API_KEY='k1'; // fake server answers, at once
    window.fetch=(u,o)=>{calls.push([u,o.method,o.headers&&o.headers['X-API-Key'],o.body]);return syncThen({ok:true,json:()=>res});};
    return {calls,done:()=>{window.fetch=real;SS_API='';SS_API_KEY='';}};};
  T('layout-option-touch-only',()=>{const b=document.getElementById('btnLayoutP'),off=getComputedStyle(b).display;
    document.body.classList.add('touch');const on=getComputedStyle(b).display;
    document.body.classList.toggle('touch',TOUCH);return off==='none'&&on==='inline-block';});
  T('layout-defaults-are-the-css',()=>isDefaultLayout(layoutDefault())&&
    LAY_IDS.every(i=>{const r=tb(i),d=layoutDefault()[i];return Math.abs(r.x-d.x)<1e-3&&Math.abs(r.y-d.y)<1e-3&&Math.abs(r.w-DEF[i].w)<.5;})&&
    LAY_IDS.every(i=>!document.getElementById(i).classList.contains('custom')));
  T('layout-editor-freezes-the-stage',()=>{startLevel(0);pause();document.getElementById('btnLayoutP').onclick();
    const ok=G.state==='layout'&&touchUI.classList.contains('edit')&&document.getElementById('layoutUI').classList.contains('show')&&
      getComputedStyle(document.getElementById('hud')).display==='none'&&getComputedStyle(document.getElementById('tRec')).display==='flex'&&
      document.getElementById('btnLaySm').disabled;
    for(let i=0;i<5;i++)simulate(1e6+i*20);return ok&&G.t===0&&P.alive;});
  T('layout-drag-moves-a-button',()=>{const d=Object.assign({},layoutWork.tLeft),el=document.getElementById('tLeft'),r=tb('tLeft'),x=r.x*innerWidth,y=r.y*innerHeight,
    rest=JSON.stringify([layoutWork.tRight,layoutWork.tJump,layoutWork.tRec]);
    el.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true}));el.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,cancelable:true})); // game input stays inert here
    PE(el,'pointerdown',1,x,y);PE(el,'pointermove',1,x+80,y-40);PE(el,'pointerup',1,x+80,y-40);
    const n=layoutWork.tLeft,c=tb('tLeft');
    return layoutSel==='tLeft'&&!document.getElementById('btnLaySm').disabled&&Math.abs(n.x-(d.x+80/innerWidth))<1e-9&&Math.abs(n.y-(d.y-40/innerHeight))<1e-9&&
      Math.abs(c.x-n.x)<1e-4&&Math.abs(c.y-n.y)<1e-4&&rest===JSON.stringify([layoutWork.tRight,layoutWork.tJump,layoutWork.tRec])&&!keys.left;});
  T('layout-resize-toolbar-and-handle',()=>{document.getElementById('btnLayLg').onclick();const s1=layoutWork.tLeft.s,el=document.getElementById('tLeft'),
    c=tb('tLeft'),hd=el.querySelector('.hdl'),R=45;
    PE(hd,'pointerdown',2,c.x*innerWidth+20,c.y*innerHeight+20); // corner handle: its distance to the center (on the diagonal) is the new radius
    PE(hd,'pointermove',2,c.x*innerWidth+R,c.y*innerHeight+R);PE(hd,'pointerup',2,0,0);
    return Math.abs(s1-1.1)<1e-9&&getComputedStyle(hd).display==='block'&&Math.abs(layoutWork.tLeft.s-2*R/DEF.tLeft.w)<1e-3&&
      Math.abs(tb('tLeft').w-2*R)<.5&&document.getElementById('laySel').textContent===('LEFT \u00b7 '+Math.round(layoutWork.tLeft.s*100)+'%');});
  T('layout-pinch-resizes',()=>{const el=document.getElementById('tLeft'),c=tb('tLeft'),x=c.x*innerWidth,y=c.y*innerHeight,s0=layoutWork.tLeft.s;
    PE(el,'pointerdown',3,x-20,y);PE(el,'pointerdown',4,x+20,y);PE(el,'pointermove',3,x-30,y);PE(el,'pointermove',4,x+30,y);
    PE(el,'pointerup',3,x-30,y);PE(el,'pointerup',4,x+30,y);
    return Math.abs(layoutWork.tLeft.s-s0*1.5)<1e-9&&el._p.size===0&&el._d===null&&el._z===null;});
  T('layout-keeps-buttons-on-stage',()=>{const j=layoutWork.tJump;j.x=-5;j.y=5;j.s=LAY_MAX;clampBtn('tJump');applyLayout();const r=tb('tJump');
    const ok=r.l>=-.5&&r.t>=-.5&&r.rt<=innerWidth+.5&&r.b<=innerHeight+.5&&j.s===LAY_MAX,x=j.x,y=j.y;
    setBtnSize('tJump',99);return ok&&j.s===LAY_MAX&&j.x===x&&j.y===y;});
  T('layout-save-cache-and-server',()=>{const m=mockApi({device_id:'x',layout:null,ts:0});try{
    document.getElementById('btnLaySave').onclick();
    const L=lsGet('tlayout'),sent=m.calls[0]&&JSON.parse(m.calls[0][3]);
    return G.state==='pause'&&document.getElementById('pausePanel').classList.contains('show')&&!touchUI.classList.contains('edit')&&
      !document.getElementById('layoutUI').classList.contains('show')&&getComputedStyle(document.getElementById('hud')).display!=='none'&&
      m.calls.length===1&&m.calls[0][1]==='PUT'&&m.calls[0][2]==='k1'&&String(m.calls[0][0]).endsWith('/api/layout/'+lsGet('tdev'))&&
      L.b&&L.ts>0&&same(layoutCur,L.b)&&sent.ts===L.ts&&sent.layout.tJump.s===LAY_MAX&&Math.abs(sent.layout.tLeft.x-L.b.tLeft.x)<1e-9&&
      Math.abs(tb('tLeft').w-DEF.tLeft.w*L.b.tLeft.s)<.5;}finally{m.done();}});
  T('layout-cache-restores-without-server',()=>{const L=lsGet('tlayout');layoutCur=null;applyLayout(); // a new session without a server: the cache alone restores the layout
    const bare=Math.abs(tb('tJump').w-DEF.tJump.w)<.5;layoutInit();
    return bare&&apiBase()===''&&same(layoutCur,L.b)&&Math.abs(tb('tJump').w-DEF.tJump.w*LAY_MAX)<.5;});
  T('layout-sync-server-newer-wins',()=>{lsSet('tlayout',{ts:1,b:layoutDefault()});const m=mockApi({device_id:'x',layout:{tJump:{x:.5,y:.5,s:1.1}},ts:5});try{
    layoutInit();const L=lsGet('tlayout');return L.ts===5&&L.b.tJump.s===1.1&&same(layoutCur,L.b)&&m.calls.length===1&&m.calls[0][0].endsWith('/api/layout/'+lsGet('tdev'))&&
      Math.abs(tb('tJump').w-DEF.tJump.w*1.1)<.5;}finally{m.done();}});
  T('layout-sync-offline-edit-reuploads',()=>{const b=layoutDefault();b.tJump.s=1.4;lsSet('tlayout',{ts:9,b});const m=mockApi({device_id:'x',layout:null,ts:0});try{
    layoutInit();const put=m.calls.find(c=>c[1]==='PUT'),sent=JSON.parse(put[3]);return m.calls.length===2&&sent.ts===9&&sent.layout.tJump.s===1.4&&put[2]==='k1'&&same(layoutCur,lsGet('tlayout').b);}finally{m.done();}});
  T('layout-sync-reset-offline-deletes',()=>{lsSet('tlayout',{ts:9,b:null});const m=mockApi({device_id:'x',layout:{tJump:{x:.5,y:.5,s:2}},ts:3});try{
    layoutInit();return layoutCur===null&&m.calls.length===2&&m.calls[1][1]==='DELETE'&&lsGet('tlayout').b===null&&Math.abs(tb('tJump').w-DEF.tJump.w)<.5;}finally{m.done();}});
  T('layout-sync-skipped-without-server',()=>{const real=window.fetch;let n=0;window.fetch=()=>{n++;return Promise.resolve({ok:false})};try{
    return apiBase()===''&&apiFetch('/api/layout/x') instanceof Promise&&n===0;}finally{window.fetch=real;}});
  T('layout-reset-default',()=>{enterLayout('pause');const m=mockApi({device_id:'x',layout:null,ts:0});try{
    document.getElementById('btnLayReset').onclick();
    return G.state==='layout'&&isDefaultLayout(layoutWork)&&lsGet('tlayout').b===null&&lsGet('tlayout').ts>0&&layoutCur===null&&m.calls[0][1]==='DELETE'&&
      LAY_IDS.every(i=>Math.abs(tb(i).w-DEF[i].w)<.5);}finally{m.done();}});
  T('layout-back-cancels-edits',()=>{layoutWork.tJump.s=2;applyLayout();document.getElementById('btnLayBack').onclick();
    return G.state==='pause'&&document.getElementById('pausePanel').classList.contains('show')&&!touchUI.classList.contains('edit')&&
      Math.abs(tb('tJump').w-DEF.tJump.w)<.5;});
  T('layout-back-keeps-saved-layout',()=>{layoutCur={tJump:{x:.5,y:.5,s:1.5}};const saved=JSON.stringify(layoutCur);enterLayout('pause');
    layoutWork.tJump.s=2.5;layoutWork.tJump.x=.3;applyLayout();document.getElementById('btnLayBack').onclick();
    const ok=saved===JSON.stringify(layoutCur)&&Math.abs(tb('tJump').w-DEF.tJump.w*1.5)<.5;layoutCur=null;applyLayout();return ok;});
  T('layout-partial-layout-fills-defaults',()=>{layoutCur={tJump:{x:.5,y:.5,s:2}};applyLayout();
    const ok=Math.abs(tb('tJump').w-DEF.tJump.w*2)<.5&&Math.abs(tb('tLeft').w-DEF.tLeft.w)<.5&&!document.getElementById('tLeft').classList.contains('custom');
    layoutCur=null;applyLayout();return ok;});
  T('layout-from-title-preview-and-back',()=>{showTitle();const lv=G.lv;document.getElementById('btnLayoutTitle').onclick();
    const ok=G.state==='layout'&&G.lv===lv&&P.alive&&P.x===LEVELS[lv].spawn[0]&&G.t===0&&G.introT>=INTRO_END&&!document.getElementById('titleScreen').classList.contains('show');
    layoutWork.tLeft.s=1.5;applyLayout();document.getElementById('btnLayBack').onclick();
    return ok&&G.state==='title'&&document.getElementById('titleScreen').classList.contains('show')&&Math.abs(tb('tLeft').w-DEF.tLeft.w)<.5;});
  if(!wasTouch){touchUI.classList.remove('on');fit();} lsSet('tlayout',null);layoutCur=null;applyLayout();

  // --- series 2 stages are locked in the public build: their cards carry a lock and a click opens the payment page (one
  //     payment for the whole series: the QR and the recipient wallet of the payment — copyable — and the price in one light
  //     card, the payment status, the three rules) and requests nothing. The data path of an unlocked stage (lvStart) stays:
  //     the level arrives AES-GCM encrypted and is cached exactly as received, under a key the server hands out at run time
  //     and never stores ---
  const AT=async(name,fn)=>{try{R.push(((await fn())?'PASS':'FAIL')+' '+name)}catch(e){R.push('ERR '+name+': '+e.message)}}; // a test that awaits native crypto
  const until=async f=>{for(let i=0;i<400&&!f();i++)await new Promise(r=>setTimeout(r,5));return f();};
  const S2D={hint:'server-only hint',maxEcho:2,echoEvery:4,freeRec:false,lethalEcho:true,needGems:0,par:45,spawn:[70,641],exit:[1210,610],p:[[0,660,1280,60]]};
  const KEY=lvB64(new Uint8Array(32).fill(7)),OLD=lvB64(new Uint8Array(32).fill(9)); // two AES-256 keys, as the server hands them out
  const enc=(key,obj)=>{const iv=crypto.getRandomValues(new Uint8Array(12)); // the server's answer format: AES-256-GCM under a fresh iv
    return crypto.subtle.importKey('raw',key,'AES-GCM',false,['encrypt']).then(k=>
      crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(obj)))).then(buf=>({iv:lvB64(iv),ct:lvB64(new Uint8Array(buf))}));};
  const S2REC=await enc(lvUnb64(KEY),S2D);
  const stub=()=>{LEVELS[10]={name:'Pendulum Pass'};G.lv=0;}; // a fresh session: the name-only card stub, no data
  const mockLv=(key,rec)=>{const calls=[],real=window.fetch,api=SS_API;SS_API='https://ss.example'; // fake server answering key + encrypted level requests (real promises: the crypto they trigger is async)
    window.fetch=(u,o)=>{calls.push([String(u),o&&o.method]);return Promise.resolve({ok:true,json:()=>String(u).endsWith('/api/levels/key')?{key}:{id:11,iv:rec.iv,ct:rec.ct}})};
    return {calls,done:()=>{window.fetch=real;SS_API=api;lvKeyP=null;}};};
  const card0=()=>[...document.querySelectorAll('#stageGrid .lvCard')][0];
  const inLevel10=()=>G.state==='play'&&G.lv===10;
  const payShown=()=>document.getElementById('payPanel').classList.contains('show');
  const ADDR='0x05120b2bF9a11AadBd0267466Eb41E874A8E4be1',TOKEN='0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359'; // the recipient wallet, the USDC token contract on Polygon
  T('locked-stage-cards-carry-a-lock',()=>{stub();showLevels(1); // only the stub is locked here: the other stages carry the database data of this suite
    const locks=[...document.querySelectorAll('#stageGrid .lvCard')].map(c=>!!c.querySelector('.lock svg')&&c.classList.contains('locked'));
    const c=document.querySelector('#stageGrid .lvCard'),between=c.querySelector('.n').nextElementSibling.classList.contains('lock')&&c.querySelector('.t').previousElementSibling.classList.contains('lock'); // between the number and the name
    showLevels(0);const free=[...document.querySelectorAll('#stageGrid .lvCard')].some(c=>c.querySelector('.lock'));showTitle();
    return locks[0]&&locks.slice(1).every(l=>!l)&&!free&&between;});
  T('payment-page-shows-series-price-network-addresses-rules',()=>{stub();showPay(10);const p=document.getElementById('payPanel'),txt=p.textContent,
    btn=[...p.querySelectorAll('#payLines [data-copy]')],facts=[...p.querySelectorAll('.ppFact b')].map(b=>b.textContent),light=p.querySelector('.payCard');
    const ok=payShown()&&G.state==='title'&&document.getElementById('payTitle').textContent==='UNLOCK LEVELS 11-20'&&
      document.getElementById('payTag').textContent==='Deeper Shadows'&&
      light.classList.contains('inv')&&light.contains(p.querySelector('#payQr'))&&btn.length===1&&light.contains(btn[0])&& // one light card: the QR, the price and the wallet
      p.querySelector('.payAmount').textContent==='2 USDC (POLYGON)'&&(txt.match(/2 USDC/g)||[]).length===1&&!/SCAN TO PAY|ON POLYGON/.test(txt)&&
      btn[0].dataset.copy===ADDR&&p.querySelector('.payLine code').textContent===ADDR&&
      facts.join()==='TOKEN CONTRACT,CONFIRMATION,ALREADY PAID?'&&/confirmed in 5 blocks/i.test(txt)&&/lock of the series opens/i.test(txt)&&
      /open the game online and the lock opens/i.test(txt)&&p.querySelector('.payToken').textContent===TOKEN&&/USDC \(on Polygon\) only/i.test(txt)&&/another token cannot be detected/i.test(txt)&&
      !p.querySelector('.ppFact [data-copy]')&& // the token contract is an explanation only: nothing to copy
      p.querySelector('.payState').textContent.trim()==='WAITING FOR PAYMENT'&&
      p.querySelector('#payQr').src.startsWith('data:image/png;base64,');
    showPay(19);const any=document.getElementById('payTitle').textContent==='UNLOCK LEVELS 11-20'&&document.getElementById('payTag').textContent==='Deeper Shadows'; // any stage of the series: the same page
    showTitle();return ok&&any;});
  await AT('payment-qr-is-an-image',async()=>{const q=document.getElementById('payQr');return q.naturalWidth>0&&q.naturalWidth===q.naturalHeight;});
  await AT('payment-copy-icon-copies-the-wallet-and-reads-copied',async()=>{stub();showPay(10);let got=''; // a clipboard API as a page served over https has one
    Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{got=t;return Promise.resolve()}},configurable:true});
    const b=document.querySelector('#payLines [data-copy]'),shown=()=>b.classList.contains('done')&&getComputedStyle(b.querySelector('.iCheck')).display==='block'&&
      getComputedStyle(b.querySelector('.iCopy')).display==='none'&&getComputedStyle(b.querySelector('em')).display!=='none'&&b.querySelector('em').textContent==='COPIED';
    try{const idle=!shown()&&getComputedStyle(b.querySelector('.iCopy')).display==='block'; // the copy icon
      b.dispatchEvent(new Event('click',{bubbles:true}));
      const done=await until(shown)&&got===ADDR; // the tick + COPIED
      await new Promise(r=>setTimeout(r,2300));return idle&&done&&!shown();} // back to the copy icon after a moment
    finally{delete navigator.clipboard;showTitle();}});
  await AT('payment-copy-falls-back-to-selection',async()=>{stub();showPay(10);let got=''; // no clipboard API (a WebView): a hidden field + execCommand
    Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true});
    document.execCommand=c=>{const ta=document.querySelector('textarea');got=ta&&ta.value;return c==='copy'&&!!got;};
    try{const b=document.querySelector('#payLines [data-copy]');b.dispatchEvent(new Event('click',{bubbles:true}));
      const ok=await until(()=>b.classList.contains('done'))&&got===ADDR&&!document.querySelector('textarea');return ok;}
    finally{delete navigator.clipboard;delete document.execCommand;showTitle();}});
  T('payment-back-returns-to-the-stage-list',()=>{stub();showPay(12);document.getElementById('btnPayBack').dispatchEvent(new Event('click'));
    const ok=!payShown()&&document.getElementById('levelsPanel').classList.contains('show')&&
      document.getElementById('levelsTitle').textContent==='LEVELS 11-20 \u00b7 DEEPER SHADOWS'&&G.state==='title';showTitle();return ok;});
  T('unlocked-stage-starts-at-once-without-a-lock',()=>{Object.assign(LEVELS[10],S2D);showLevels(1); // data in the build (the private editions embed it): no lock, no payment page
    const bare=!card0().querySelector('.lock');card0().dispatchEvent(new Event('click'));const ok=bare&&inLevel10()&&!payShown();showTitle();return ok;});
  await AT('locked-stage-click-opens-the-payment-page',async()=>{stub();lsSet('lv2',{});showLevels(1);const m=mockLv(KEY,S2REC);try{
    card0().dispatchEvent(new Event('click'));await new Promise(r=>setTimeout(r,30)); // any request would have been made by now
    return payShown()&&!document.getElementById('levelsPanel').classList.contains('show')&&G.state==='title'&&G.lv===0&&
      LEVELS[10].spawn===undefined&&document.getElementById('lvStatus').textContent===''&&m.calls.length===0&&!lvCache()[10];}finally{m.done();showTitle();}});
  await AT('next-level-locked-opens-the-payment-page',async()=>{stub();lsSet('lv2',{});const m=mockLv(KEY,S2REC);try{
    startLevel(9);nextLevel();await new Promise(r=>setTimeout(r,30));
    return payShown()&&!inLevel10()&&LEVELS[10].spawn===undefined&&m.calls.length===0;}finally{m.done();showTitle();}});
  await AT('unlocked-server-level-loads-and-starts',async()=>{stub();lsSet('lv2',{});showLevels(1);const m=mockLv(KEY,S2REC);try{
    lvStart(10);const asked=document.getElementById('lvStatus').textContent==='LOADING\u2026';
    const playing=await until(inLevel10),cached=await until(()=>lvCache()[10]);
    return asked&&playing&&LEVELS[10].spawn[0]===70&&LEVELS[10].par===45&&document.getElementById('lvStatus').textContent===''&&
      m.calls.length===2&&m.calls.some(c=>c[0]==='https://ss.example/api/level/11')&&!!cached;}finally{m.done();showTitle();}});
  await AT('server-level-cache-is-encrypted-key-never-stored',async()=>{
    const c=lvCache()[10],raw=localStorage.getItem('ss_lv2')||'';
    return !!c&&typeof c.iv==='string'&&typeof c.ct==='string'&&raw.length>0&&!raw.includes('spawn')&&!raw.includes('server-only')&&
      !Object.keys(localStorage).some(k=>(localStorage.getItem(k)||'').includes(KEY));});
  await AT('server-level-cache-restores-with-the-server-key-only',async()=>{stub();const m=mockLv(KEY,S2REC);try{
    const ok=await lvLoad(10);
    return ok===true&&LEVELS[10].spawn[0]===70&&LEVELS[10].hint==='server-only hint'&&m.calls.length===1&&m.calls[0][0]==='https://ss.example/api/levels/key';}finally{m.done();showTitle();}});
  await AT('server-level-cache-is-useless-without-the-server',async()=>{stub();const real=window.fetch,api=SS_API;SS_API='';window.fetch=()=>Promise.resolve({ok:false});try{
    const ok=await lvLoad(10);
    return ok===false&&LEVELS[10].spawn===undefined&&!!lvCache()[10];}finally{window.fetch=real;SS_API=api;lvKeyP=null;showTitle();}});
  await AT('server-level-stale-cache-is-refetched',async()=>{stub();lsSet('lv2',{10:await enc(lvUnb64(OLD),S2D)});const old=lsGet('lv2',{})[10],m=mockLv(KEY,S2REC);try{
    const ok=await lvLoad(10);
    return ok===true&&LEVELS[10].spawn[0]===70&&m.calls.some(c=>c[0]==='https://ss.example/api/level/11')&&
      !!(await until(()=>lvCache()[10]&&lvCache()[10].ct!==old.ct));}finally{m.done();showTitle();}});
  await AT('server-level-unavailable-keeps-the-stage-list',async()=>{stub();lsSet('lv2',{});showLevels(1);const real=window.fetch,api=SS_API;SS_API='https://ss.example';
    window.fetch=()=>Promise.resolve({ok:false});try{
      lvStart(10);await until(()=>document.getElementById('lvStatus').textContent.includes('UNAVAILABLE'));
      return G.state==='title'&&document.getElementById('levelsPanel').classList.contains('show')&&LEVELS[10].spawn===undefined;}finally{window.fetch=real;SS_API=api;lvKeyP=null;showTitle();}});
  await AT('server-level-without-web-crypto-requests-nothing-in-plain',async()=>{stub();lsSet('lv2',{});const m=mockLv(KEY,S2REC),sub=crypto.subtle; // no AES-GCM: no request at all — the data is never asked for in plain text
    Object.defineProperty(window.crypto,'subtle',{value:undefined,configurable:true});try{
      const ok=await lvLoad(10);
      return ok===false&&LEVELS[10].spawn===undefined&&m.calls.length===0&&!lvCache()[10];}
    finally{Object.defineProperty(window.crypto,'subtle',{value:sub,configurable:true});m.done();showTitle();}});
  lsSet('lv2',{});lvKeyP=null;

  // --- ProPlay: a copy without a server address is told so — the internet is not the problem ---
  T('proplay-without-a-server-address-says-so',()=>{const real=apiBase;apiBase=()=>'';try{showPro();const i=document.getElementById('ppAddr'),b=document.getElementById('btnProRun');
    i.value=ADDR;ppRun();const e=document.getElementById('ppErr'),shown=e.classList.contains('show'),t=e.textContent;ppErr('');i.value='';showTitle();
    return shown&&/no ProPlay server/.test(t)&&!/internet/i.test(t)&&!b.disabled&&b.textContent==='RUN';}finally{apiBase=real;}});

  // --- ProPlay: a promoter's build reports its device; the page shows the record of the address, not the balance alone ---
  T('proplay-visit-reports-the-device-of-a-promoters-build',()=>{const ref=SS_REFERRER,m=mockApi({ok:true});try{SS_REFERRER=ADDR;ppVisit();const b=JSON.parse(m.calls[0][3]);
    return m.calls.length===1&&m.calls[0][1]==='POST'&&m.calls[0][2]==='k1'&&String(m.calls[0][0]).endsWith('/api/proplay/visit')&&b.device===lsGet('tdev')&&b.address===ADDR;
  }finally{SS_REFERRER=ref;m.done();}});
  T('proplay-downloads-carry-the-brand-marks',()=>{const m=mockApi({});try{lsSet('ppaddr',ADDR);showPro();const l=[...document.querySelectorAll('#ppLinks .ppDl')];
    return l.length===2&&l[0].textContent==='WEB VERSION (ZERO INSTALL)'&&l[1].textContent==='ANDROID (APK)'&&
      !!l[0].querySelector('svg[viewBox="0 0 32 32"] [fill="#e44f26"]')&&!!l[1].querySelector('svg[viewBox="0 0 32 32"] [fill="#8bc34a"]');
  }finally{m.done();lsSet('ppaddr','');showTitle();}});
  T('proplay-stats-show-the-record-of-the-address',()=>{const m=mockApi({address:ADDR,balance:1e6,share:60,referrals:3,online:1,purchased:4e6});try{lsSet('ppaddr',ADDR);showPro();
    const t=document.getElementById('ppStats').textContent;
    return t.includes('BALANCE 1.00 USDC')&&t.includes('SHARE 60%')&&t.includes('REFERRALS 3')&&t.includes('ONLINE NOW 1')&&t.includes('EARNED 4.00 USDC')&&
      String(m.calls[0][0]).endsWith('/api/proplay/stats/'+ADDR)&&lsGet('ppstats',{}).share===60;
  }finally{m.done();lsSet('ppaddr','');lsSet('ppstats',{});showTitle();}});
  T('proplay-statistics-card-is-the-third-fact',()=>{const f=[...document.querySelectorAll('#proPanel .ppFacts .ppFact')];
    return f.length===3&&f[2].classList.contains('inv')&&f[2].querySelector('b').textContent==='STATISTICS'&&/Enter your address/.test(f[2].textContent);});
  T('series-1-card-is-marked-free',()=>{buildPacks();const c=[...document.querySelectorAll('#packGrid .packCard')],n=c[0].querySelectorAll('.n');
    return n.length===2&&n[0].textContent==='First Steps'&&n[1].textContent==='(Free)'&&c[1].querySelectorAll('.n').length===1;});

  // --- the token logo (the second embedded bitmap, a data URI) sits beside the token name on both pages ---
  T('token-logo-beside-the-token-name',()=>{const logo=el=>!!el&&/^url\("data:image\/png;base64,/.test(getComputedStyle(el).backgroundImage);
    return logo(document.querySelector('#payPanel .payAmount .tok'))&&logo(document.querySelector('#proPanel .ppHint .tok'));});

  return R.join('\n');
})()
