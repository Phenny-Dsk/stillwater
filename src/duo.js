/* ---------- play together ---------- */
const duo={st:'idle',host:false,code:'',conn:null,peer:null,oppName:'',mode:'race',draw:3,undo:true,level:'natural',bo:1,ser:{h:0,g:0,n:0},pending:null,opp:{f:0,mv:0,t:0,stuck:false,done:false},stuck:false,firstDone:null,ended:false,retry:0,lastStart:null,lastEnd:null,heard:0,
  send(m){try{if(this.conn&&this.conn.open!==false)this.conn.send(m)}catch(e){}}};
let SOLO=null,reqN=0;
const CODECH='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const mkCode=()=>{let s='';for(let i=0;i<5;i++)s+=CODECH[rand32()%CODECH.length];return s};
const myName=()=>(S.name||'').trim().slice(0,20)||'Player';
const OPP=()=>ME==='h'?'g':'h';
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const PID=c=>'twotwentyseven-'+c;

/* the match is saved on both phones so closing the app never loses it */
const MKEY='tts.match',MGKEY='tts.mgame';
function saveMatch(){if(duo.st==='idle'||duo.st==='joining'){try{localStorage.removeItem(MKEY);localStorage.removeItem(MGKEY)}catch(e){}return}
  LS.set(MKEY,{v:1,t:Date.now(),host:duo.host,code:duo.code,st:duo.st,oppName:duo.oppName,mode:duo.mode,draw:duo.draw,undo:duo.undo,level:duo.level,bo:duo.bo,ser:duo.ser,ended:duo.ended,stuck:duo.stuck,firstDone:duo.firstDone,opp:duo.opp,pot:POT,lastStart:duo.lastStart,lastEnd:duo.lastEnd});
  if(G&&G.mp)LS.set(MGKEY,Object.assign({},G,{hist:G.hist.slice(-80)}))}
function resumeMatch(){const m=LS.get(MKEY,null);if(!m||Date.now()-m.t>12*3600e3||!['match','lobby','waiting'].includes(m.st))return false;
  let g=null;if(m.st==='match'){g=LS.get(MGKEY,null);if(!g||!g.tab)return false}
  Object.assign(duo,{host:!!m.host,code:m.code,st:m.st,oppName:m.oppName||'',mode:m.mode,draw:m.draw,undo:m.undo!==false,level:m.level,bo:m.bo||1,ser:m.ser||{h:0,g:0,n:0},ended:!!m.ended,stuck:!!m.stuck,firstDone:m.firstDone||null,opp:m.opp||duo.opp,lastStart:m.lastStart||null,lastEnd:m.lastEnd||null,resumed:true});
  ME=duo.host?'h':'g';if(Array.isArray(m.pot)&&m.pot.length===8)POT=m.pot;
  if(g){G=g;$('opp').hidden=false;layout();prevKey.fill('');render(true);hud();oppBar();updFinish();connState();
    if(duo.ended&&duo.lastEnd){const le=duo.lastEnd;setTimeout(()=>{if(duo.ended&&duo.lastEnd===le){duo.ended=false;showEnd(le,true)}},300)}}
  connect();return g?'match':'lobby'}

/* transport: PeerJS between phones; BroadcastChannel between tabs when ?bc=1 (testing) */
const useBC=/[?&]bc=1/.test(location.search);
function wrapBC(code,role){const ch=new BroadcastChannel('sw-'+code);const c={open:true,_h:{},on(ev,fn){this._h[ev]=fn},send(m){ch.postMessage({r:role,m})},close(){ch.close();this.open=false}};
  ch.onmessage=e=>{if(e.data.r!==role&&c._h.data)c._h.data(e.data.m)};return c}
function hostOpen(){duo.host=true;ME='h';duo.code=mkCode();duo.st='waiting';duo.resumed=false;renderDuo();saveMatch();connect()}
function guestJoin(code){code=(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length<4){toast('Enter the 5-letter code');return}
  duo.host=false;ME='g';duo.code=code;duo.st='joining';duo.resumed=false;renderDuo();connect()}
function connect(){if(duo.st==='idle')return;
  if(useBC){if(!duo._bc){const c=wrapBC(duo.code,ME);duo._bc=c;c.on('data',m=>{if(!duo.conn)duo.conn=c;onMsg(m)})}
    if(!duo.host){duo.conn=duo._bc;sendHello()}else duo._bc.send({type:'who'});return}
  if(typeof Peer==='undefined'){if(duo.st==='joining'||duo.st==='waiting')duoErr('Play together needs an internet connection.');return}
  duo.host?hostPeer():guestConnect()}
function hostPeer(){const p=duo.peer;
  if(p&&!p.destroyed){if(p.disconnected){try{p.reconnect()}catch(e){}}return}
  const peer=new Peer(PID(duo.code),{debug:0});duo.peer=peer;
  peer.on('error',e=>{if(duo.peer!==peer)return;
    if(e.type==='unavailable-id'){try{peer.destroy()}catch(_){}duo.peer=null;
      if(duo.st==='waiting'&&!duo.resumed){duo.code=mkCode();renderDuo();saveMatch()}   // new game: pick another code
      setTimeout(hostPeer,3000)}                                                     // resuming: keep our code, it frees up shortly
    else if(e.type!=='peer-unavailable'){setTimeout(()=>{if(duo.peer===peer&&peer.disconnected&&!peer.destroyed){try{peer.reconnect()}catch(_){}}},3000)}});
  peer.on('disconnected',()=>setTimeout(()=>{if(duo.peer===peer&&peer.disconnected&&!peer.destroyed){try{peer.reconnect()}catch(_){}}},1500));
  peer.on('close',()=>{if(duo.peer===peer){duo.peer=null;if(duo.st!=='idle')setTimeout(hostPeer,2000)}});
  peer.on('connection',c=>{c.on('open',()=>{if(duo.conn&&duo.conn!==c){try{duo.conn.close()}catch(e){}}duo.conn=c;duo.heard=Date.now();bindConn(c);connState()})})}
function guestConnect(){if(duo.st==='idle'||duo.host)return;clearTimeout(duo._rt);
  let p=duo.peer;
  if(!p||p.destroyed){p=duo.peer=new Peer({debug:0});
    p.on('error',e=>{if(duo.peer!==p)return;if(e.type==='peer-unavailable'&&duo.st==='joining'&&!duo.resumed){duoErr('No game found with that code. Check it and try again.');return}rejoinSoon()});
    p.on('disconnected',()=>setTimeout(()=>{if(duo.peer===p&&p.disconnected&&!p.destroyed){try{p.reconnect()}catch(_){}}},1000))}
  const go=()=>{if(duo.conn&&duo.conn.open&&Date.now()-duo.heard<9000)return;
    const c=p.connect(PID(duo.code),{reliable:true});
    const to=setTimeout(()=>{if(duo.conn!==c){try{c.close()}catch(_){}rejoinSoon()}},9000);
    c.on('open',()=>{clearTimeout(to);if(duo.conn&&duo.conn!==c){try{duo.conn.close()}catch(_){}}duo.conn=c;duo.heard=Date.now();duo.retry=0;bindConn(c);sendHello();connState()});
    c.on('error',()=>{clearTimeout(to);rejoinSoon()})};
  if(p.open)go();else{if(p.disconnected&&!p.destroyed){try{p.reconnect()}catch(_){}}p.once('open',go)}}
function rejoinSoon(){if(duo.host||duo.st==='idle')return;clearTimeout(duo._rt);duo._rt=setTimeout(guestConnect,Math.min(8000,1200+duo.retry++*600))}
function bindConn(c){c.on('data',onMsg);c.on('close',()=>{if(duo.conn===c){duo.conn=null;connState();rejoinSoon()}})}
function dropConn(){const c=duo.conn;duo.conn=null;try{if(c&&c.close&&!useBC)c.close()}catch(e){}connState();rejoinSoon()}
function sendHello(){duo.send({type:'hello',name:myName(),resume:duo.st==='match'||duo.st==='lobby',n:duo.ser.n||0,ended:duo.ended,
  prog:G&&G.mp?{f:fCount(),mv:G.moves,t:Math.round(G.time/1000),stuck:duo.stuck,done:fCount()===52}:null})}
function duoErr(msg){toast(msg,null,5000);leave(true)}
function connState(){const on=!!duo.conn;$('oDot').classList.toggle('off',!on);if(duo.st==='match'&&!on)$('oInfo').textContent='reconnecting…';else if(on)oppBar()}

/* heartbeat: notice a dead link within ~10s and reconnect, and again the moment the app comes back */
setInterval(()=>{if(duo.st==='idle')return;if(duo.conn){duo.send({type:'ping'});if(Date.now()-duo.heard>10000)dropConn()}
  else if(!useBC){if(duo.host)hostPeer();else if(!duo._rt)rejoinSoon()}},3000);
document.addEventListener('visibilitychange',()=>{if(duo.st==='idle')return;
  if(document.hidden){saveMatch();return}
  if(useBC){connect();return}
  if(duo.host){hostPeer();duo.send({type:'ping'})}
  else{if(!duo.conn||Date.now()-duo.heard>4000){dropConn();clearTimeout(duo._rt);guestConnect()}else duo.send({type:'ping'})}});
addEventListener('pagehide',()=>{if(duo.st!=='idle')saveMatch()});

/* messages */
function onMsg(m){if(!m||typeof m!=='object')return;duo.heard=Date.now();if(!duo.conn&&duo._bc)duo.conn=duo._bc;
  switch(m.type){
    case 'ping':duo.send({type:'pong'});break;
    case 'pong':break;
    case 'who':if(!duo.host)sendHello();break;
    case 'hello':duo.oppName=String(m.name||'Player').slice(0,20);
      if(duo.host){duo.send({type:'welcome',name:myName(),st:duo.st});
        if(duo.st==='match'){
          if(duo.lastStart&&(m.n||0)<duo.ser.n)duo.send(duo.lastStart);           // they missed the start of this game
          else if(duo.ended&&duo.lastEnd)duo.send(duo.lastEnd);                   // they missed how it ended
          else{duo.send({type:'pot',pot:POT});if(m.prog)onMsg(Object.assign({type:'prog'},m.prog));
            if(m.prog&&m.prog.done&&G&&G.mp==='race'&&!duo.ended)onMsg({type:'done',t:m.prog.t,mv:m.prog.mv})}}
        else if(duo.st==='waiting')duo.st='lobby'}
      connState();renderDuo();saveMatch();break;
    case 'welcome':duo.oppName=String(m.name||'Player').slice(0,20);if(duo.st==='joining')duo.st='lobby';connState();renderDuo();saveMatch();break;
    case 'start':if(duo.st==='match'&&m.ser&&duo.ser.n===+m.ser.n&&!duo.ended&&G&&G.mp)break;startMatch(m);break;
    case 'prog':duo.opp=Object.assign(duo.opp,{f:+m.f||0,mv:+m.mv||0,t:+m.t||0,stuck:!!m.stuck,done:!!m.done});oppBar();if(duo.host)checkEnd();break;
    case 'req':if(duo.host)hostReq(m);break;
    case 'acc':if(duo.pending&&duo.pending.id===m.id){const p=duo.pending;duo.pending=null;commitPot(p.from,()=>{POT=m.pot})}break;
    case 'rej':if(duo.pending&&duo.pending.id===m.id){const p=duo.pending;duo.pending=null;render();shake([p.c]);toast('Too slow, that spot was just taken')}break;
    case 'pot':if(Array.isArray(m.pot)&&m.pot.length===8){POT=m.pot;render();oppBar();hud();saveMatch()}break;
    case 'done':if(duo.host){duo.opp.t=+m.t||duo.opp.t;duo.opp.mv=+m.mv||duo.opp.mv;duo.opp.f=52;duo.opp.done=true;hostRaceDone('g')}break;
    case 'concede':if(duo.host)endMatch(G.mp==='race'?'h':null);break;
    case 'end':showEnd(m);break;
    case 'rematch':if(duo.host){if(!serOver()&&duo.bo>1&&duo.ended)toast(duo.oppName+' is ready for the next game');else hostStart(false)}break;
    case 'bye':toast(duo.oppName+' left the match',null,4000);leave(true);break}}

/* match flow */
const need=()=>Math.ceil((duo.bo||1)/2),serOver=()=>duo.ser.h>=need()||duo.ser.g>=need();
async function hostStart(fresh){if(!duo.host||!duo.conn||busy)return;
  if(fresh||serOver()||!duo.ser.n)duo.ser={h:0,g:0,n:0};duo.ser.n++;
  busy=true;toast('Shuffling winnable deals…',null,9000);
  try{const a=await findSeed(duo.draw,duo.level),b=duo.mode==='pot'?await findSeed(duo.draw,duo.level):a;
    const m={type:'start',mode:duo.mode,draw:duo.draw,undo:duo.undo,level:duo.level,bo:duo.bo,ser:duo.ser,seeds:{h:a.seed,g:b.seed},ok:a.ok&&b.ok};duo.lastStart=m;duo.send(m);busy=false;startMatch(m)}
  finally{busy=false;hideToast()}}
function startMatch(m){closeSheets();duo.lastStart=m;duo.lastEnd=null;if(G&&!G.mp&&!SOLO){SOLO=G;saveGame()}
  duo.st='match';duo.mode=m.mode;duo.draw=+m.draw||3;duo.bo=[1,3,5].includes(+m.bo)?+m.bo:1;if(m.ser)duo.ser={h:+m.ser.h||0,g:+m.ser.g||0,n:+m.ser.n||1};duo.ended=false;duo.stuck=false;duo.firstDone=null;duo.pending=null;duo.opp={f:0,mv:0,t:0,stuck:false,done:false};
  POT=[[],[],[],[],[],[],[],[]];
  const seed=m.seeds[ME];G=null;deal(seed,duo.draw,null,!!m.ok,m.mode);G.lvl=m.level==='expert'?'expert':'natural';duo.undo=m.undo!==false;G.noUndo=!duo.undo;layout();hud();oppBar();
  $('opp').hidden=false;saveMatch();busy=true;const ct=$('count');let n=3;ct.hidden=false;ct.textContent=n;
  const tick=setInterval(()=>{n--;if(n>0)ct.textContent=n;else{clearInterval(tick);ct.textContent='Go';setTimeout(()=>ct.hidden=true,500);busy=false;G.started=true;G.t0=Date.now();duoProg()}},800)}
let progT=0,mqT=0;const queueMatch=()=>{clearTimeout(mqT);mqT=setTimeout(saveMatch,250)};
function duoProg(){if(!G||!G.mp)return;oppBar();queueMatch();clearTimeout(progT);progT=setTimeout(()=>duo.send({type:'prog',f:fCount(),mv:G.moves,t:Math.round(G.time/1000),stuck:duo.stuck,done:fCount()===52}),120)}
setInterval(()=>{if(G&&G.mp&&duo.st==='match'){duoProg()}},2500);
function oppBar(){if(!G||!G.mp)return;const me=fCount(),o=duo.opp;
  $('oName').textContent=duo.oppName||'Partner';$('oMe').style.width=me/52*100+'%';$('oThem').style.width=o.f/52*100+'%';
  $('oInfo').textContent=!duo.conn?'reconnecting…':G.mp==='pot'?`You ${me} · ${o.f}${o.done?' · done':o.stuck?' · stuck':''}`:`${o.f}/52 · ${fmt(o.t)}${o.done?' · finished':''}`}

/* shared pot: the host settles every play */
function potPlay(from,pile){if(!G||G.won||duo.ended)return false;const cards=cardsAt(from);if(cards.length!==1)return false;const c=cards[0];
  if(pile==null||!potFits(c,pile))pile=potTarget(c);if(pile<0)return false;
  if(duo.host){commitPot(from,()=>POT[pile].push({o:'h',c}));duo.send({type:'pot',pot:POT});checkEnd();return true}
  if(!duo.conn){toast('Waiting for the connection…');return false}
  duo.pending={id:++reqN,from,c};duo.send({type:'req',id:reqN,c});
  setTimeout(()=>{if(duo.pending&&duo.pending.id===reqN){duo.pending=null;render();toast('No answer, try again')}},4000);return true}
function commitPot(from,mut){const c0=cardsAt(from)[0];if(c0!=null)SND.play('home',rank(c0));act(()=>{mut();removeFrom(from);G.score+=10;return true});G.hist=[];if(duo.stuck){duo.stuck=false}hud();duoProg()}
function hostReq(m){const c=+m.c;if(!(c>=0&&c<52)||POT.some(p=>p.some(o=>o.o==='g'&&o.c===c))){duo.send({type:'rej',id:m.id});return}
  const i=potTarget(c);if(i<0){duo.send({type:'rej',id:m.id});return}
  POT[i].push({o:'g',c});duo.send({type:'acc',id:m.id,pot:POT});render();oppBar();
  if(potHome('g')===52&&!duo.firstDone)duo.firstDone='g';checkEnd()}
function potDone(){G.won=true;hud();celebrate();if(duo.host&&!duo.firstDone)duo.firstDone='h';duoProg();toast('Your board is clear!');if(duo.host)checkEnd()}
function setStuck(v){duo.stuck=v;duoProg();renderDuo();if(duo.host)setTimeout(checkEnd,200)}
function checkEnd(){if(!duo.host||duo.ended||!G||G.mp!=='pot')return;
  const meDone=potHome('h')===52,themDone=potHome('g')===52;
  if((meDone||duo.stuck)&&(themDone||duo.opp.stuck))endMatch()}

/* race */
function raceDone(){duoProg();if(duo.host)hostRaceDone('h');else duo.send({type:'done',t:Math.round(G.time/1000),mv:G.moves})}
function hostRaceDone(who){if(duo.ended)return;endMatch(who)}

function stat(o){if(o===ME)return{f:fCount(),t:Math.round(G.time/1000),mv:G.moves,done:fCount()===52,name:myName()};return{f:duo.opp.f,t:duo.opp.t,mv:duo.opp.mv,done:duo.opp.done,name:duo.oppName}}
function endMatch(winner){if(!duo.host||duo.ended)return;
  const h=stat('h'),g=stat('g');
  if(G.mp==='pot'){h.f=potHome('h');g.f=potHome('g');const sh=h.f+(duo.firstDone==='h'?5:0),sg=g.f+(duo.firstDone==='g'?5:0);h.pts=sh;g.pts=sg;winner=sh>sg?'h':sg>sh?'g':'tie'}
  else if(winner==='g'){g.done=true}
  if(winner==='h'||winner==='g')duo.ser[winner]++;
  const m={type:'end',mode:G.mp,winner,h,g,first:duo.firstDone,bo:duo.bo,ser:duo.ser};duo.lastEnd=m;duo.send(m);showEnd(m)}
function showEnd(m,replay){if(duo.ended)return;duo.ended=true;duo.lastEnd=m;if(G)G.won=true;if(m.ser)duo.ser={h:+m.ser.h||0,g:+m.ser.g||0,n:+m.ser.n||1};hud();
  const me=m[ME],op=m[OPP()],w=m.winner===ME?1:m.winner==='tie'?.5:0;
  if(!replay)ST.duo.push({e:Date.now(),mode:m.mode,w,opp:duo.oppName,me:{f:me.f,t:me.t,mv:me.mv,done:!!me.done},op:{f:op.f,t:op.t,mv:op.mv,done:!!op.done}});saveStats();
  const who=duo.oppName||'Your partner';
  const bo=duo.bo||1,sm=duo.ser[ME],so=duo.ser[OPP()],over=bo===1||serOver();
  if(bo>1&&over){const won=sm>so;ST.series=ST.series||[];if(!replay)ST.series.push({e:Date.now(),mode:m.mode,bo,w:won?1:0,me:sm,op:so,opp:duo.oppName});saveStats();
    $('resH').textContent=won?'You won the series':who+' won the series'}
  else $('resH').textContent=(w===1?'You won':w===.5?'It’s a tie':who+' won')+(bo>1?` game ${duo.ser.n}`:'');
  const serLine=bo>1?`<p style="font-size:20px;margin:6px 0 0"><b>${sm}–${so}</b> <span class="note">${over?'final, best of '+bo:'in the best of '+bo+', first to '+need()}${w===.5&&!over?' · ties don’t count':''}</span></p>`:'';
  const line=(n,x)=>m.mode==='race'?`<div><span>${esc(n)}</span><b>${x.done?fmt(x.t):x.f+' home'}</b><i>${x.mv} moves</i></div>`:`<div><span>${esc(n)}</span><b>${x.pts!=null?x.pts:x.f}</b><i>${x.f} card${x.f===1?'':'s'} in pot</i></div>`;
  $('resBody').innerHTML=serLine+`<p class="note" style="font-size:15px">${m.mode==='race'?(w===1?'You finished first.':w===0?esc(who)+' finished first.':''):'Most cards in the shared pot wins. Clearing your whole board first is worth 5 extra.'}</p>
   <div class="kv" style="margin-top:14px">${line('You',me)}${line(who,op)}</div>`;
  $('resAgain').textContent=!over?(duo.host?'Next game':'Ready for the next game'):duo.host?(bo>1?'New series':'Rematch'):(bo>1?'Ask for a new series':'Ask for a rematch');
  saveMatch();if(w===1&&!RM&&!replay)celebrate();setTimeout(()=>openSheet('shRes'),replay?100:700)}
$('resAgain').addEventListener('click',()=>{if(!duo.conn){toast('Not connected');return}if(duo.host)hostStart(false);else{duo.send({type:'rematch'});toast(serOver()||duo.bo===1?'Asked '+duo.oppName+' for a rematch':'Told '+duo.oppName+' you’re ready')}});
$('resLeave').addEventListener('click',()=>leave());

function leave(quiet){if(!quiet)duo.send({type:'bye'});
  try{if(duo._bc)duo._bc.close()}catch(e){}try{if(duo.conn&&duo.conn!==duo._bc)duo.conn.close()}catch(e){}try{if(duo.peer)duo.peer.destroy()}catch(e){}clearTimeout(duo._rt);
  const was=G&&G.mp;Object.assign(duo,{st:'idle',conn:null,peer:null,_bc:null,_rt:0,pending:null,ended:false,oppName:'',lastStart:null,lastEnd:null,resumed:false,retry:0});saveMatch();
  $('opp').hidden=true;closeSheets();
  if(was){G=SOLO||LS.get('sw1.game',null);SOLO=null;if(G&&G.tab&&!G.won&&!G.mp){layout();prevKey.fill('');render(true);hud();updFinish()}else{G=null;layout();newGame()}}
  else renderDuo()}

/* lobby */
function renderDuo(){const b=$('duoBody');if(!b)return;const st=duo.st;
  const modeSeg=`<span class="lab">Game</span><div class="seg" id="dMode"><button data-v="race" class="${duo.mode==='race'?'on':''}">Race, same deal</button><button data-v="pot" class="${duo.mode==='pot'?'on':''}">Shared pot</button></div>
    <p class="note">${duo.mode==='race'?'You both get the identical winnable deal. First to clear it wins.':'You each get your own deck and play onto 8 shared foundations. Most cards in the pot wins; clearing your board first adds 5.'}</p>
    <span class="lab">Cards per draw</span><div class="seg" id="dDraw"><button data-v="1" class="${duo.draw===1?'on':''}">Draw 1</button><button data-v="3" class="${duo.draw===3?'on':''}">Draw 3</button></div>
    <span class="lab">Deals</span><div class="seg" id="dLevel"><button data-v="natural" class="${duo.level!=='expert'?'on':''}">Natural</button><button data-v="expert" class="${duo.level==='expert'?'on':''}">Expert</button></div>
    <p class="note">${duo.level==='expert'?'Winnable, but may need an unusual line.':'Winnable by sensible, natural play.'}</p>
    <span class="lab">Match</span><div class="seg" id="dBo"><button data-v="1" class="${duo.bo===1?'on':''}">Single game</button><button data-v="3" class="${duo.bo===3?'on':''}">Best of 3</button><button data-v="5" class="${duo.bo===5?'on':''}">Best of 5</button></div>
    <div class="tg"><label for="dUndo">Allow undo<small>${duo.mode==='pot'?'You can undo moves in your own deck, but never take back a card from the pot':'For both players'}</small></label><input type="checkbox" class="sw" id="dUndo" ${duo.undo?'checked':''}></div>`;
  if(st==='idle'){duo.draw=S.draw;
    b.innerHTML=`<p class="note" style="font-size:15px">Connect two phones and play live. One of you hosts, the other joins with the code.</p>
    <label class="lab" for="dName">Your name</label><input class="txt" id="dName" maxlength="20" autocomplete="off" value="${esc(S.name||'')}" placeholder="Shown to your partner">
    ${modeSeg}
    <div class="row"><button class="btn p" id="dHost">Host a game</button></div>
    <label class="lab" for="dCode">Or join with a code</label><div class="row" style="margin-top:0;flex-wrap:nowrap"><input class="txt cd" id="dCode" maxlength="5" autocomplete="off" value="${esc(duo.prefill||'')}" placeholder="ABCDE"><button class="btn p" id="dJoin">Join</button></div>`}
  else if(st==='waiting')b.innerHTML=`<p class="note" style="font-size:15px">Send this code to your partner. They tap Together, then Join.</p><div class="code">${duo.code}</div>
    <div class="row"><button class="btn p" id="dShare">Copy invite link</button><button class="btn" id="dCancel">Cancel</button></div>${modeSeg}`;
  else if(st==='joining')b.innerHTML=`<p class="note" style="font-size:15px">Connecting to game ${esc(duo.code)}…</p><div class="row"><button class="btn" id="dCancel">Cancel</button></div>`;
  else if(st==='lobby')b.innerHTML=duo.host?`<p style="font-size:17px">Connected to <b>${esc(duo.oppName)}</b>.</p>${modeSeg}<div class="row"><button class="btn p" id="dStart">Start match</button><button class="btn" id="dCancel">Leave</button></div>`
    :`<p style="font-size:17px">Connected to <b>${esc(duo.oppName)}</b>.</p><p class="note">Waiting for them to pick a game and start…</p><div class="row"><button class="btn" id="dCancel">Leave</button></div>`;
  else b.innerHTML=`<p style="font-size:17px">${duo.mode==='race'?'Racing':'Sharing a pot with'} <b>${esc(duo.oppName)}</b>${duo.conn?'':' (reconnecting…)'}</p><p class="note">Undo is ${duo.undo?'on':'off'} for this match.</p>
    <div class="row">${duo.mode==='pot'?`<button class="btn ${duo.stuck?'p':''}" id="dStuck">${duo.stuck?'I can move again':'I’m stuck'}</button>`:`<button class="btn" id="dConcede">Concede</button>`}<button class="btn" id="dCancel">Leave match</button></div>
    <p class="note">${duo.mode==='pot'?'The game ends once both of you are stuck or done. Playing a card into the pot clears your stuck flag.':'Conceding gives the race to your partner.'}</p>`;
  const on=(id,fn)=>{const e=$(id);if(e)e.addEventListener('click',fn)};
  const segs=(id,k,num)=>{const e=$(id);if(e)e.addEventListener('click',ev=>{const x=ev.target.closest('button');if(x){duo[k]=num?+x.dataset.v:x.dataset.v;renderDuo()}})};
  segs('dMode','mode');segs('dDraw','draw',true);segs('dLevel','level');segs('dBo','bo',true);
  const du=$('dUndo');if(du)du.addEventListener('change',()=>{duo.undo=du.checked});
  const nm=$('dName');if(nm)nm.addEventListener('input',()=>{S.name=nm.value;saveSet()});
  on('dHost',()=>{if(!myName()||myName()==='Player'){}hostOpen()});
  on('dJoin',()=>guestJoin($('dCode').value));
  on('dShare',async()=>{const u=location.origin+location.pathname+'#join-'+duo.code;try{await navigator.clipboard.writeText(u);toast('Invite link copied')}catch(e){toast(u,null,8000)}});
  on('dCancel',()=>leave());on('dStart',()=>hostStart(true));
  on('dStuck',()=>setStuck(!duo.stuck));on('dConcede',()=>{if(duo.host)endMatch('g');else duo.send({type:'concede'})})}
function checkJoinHash(){const m=/^#join-([A-Za-z0-9]{4,6})$/.exec(location.hash);if(!m)return;duo.prefill=m[1].toUpperCase();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}openSheet('shDuo')}
addEventListener('hashchange',checkJoinHash);
