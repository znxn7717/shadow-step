// Automated gameplay test harness — runs inside the page via agent-browser eval
// Each test returns a PASS/FAIL string.
(function(){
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

  // --- level intro: title + hint on a dark veil (30% of the stage shows through); the run starts only once it has fully faded ---
  const pxAt=()=>ctx.getImageData(Math.round((OX+1154*K)*DPR),Math.round((OY+590*K)*DPR),1,1).data[0]; // EXIT outline pixel (world 1154,590)
  const veiled=(dim,bright)=>{const r=dim/bright;return r>.2&&r<.4;}; // ~30% of the original brightness is left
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

  return R.join('\n');
})()
