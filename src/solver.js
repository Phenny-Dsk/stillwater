function solverModule(self){
  const RED=[0,1,0,1];
  const S=c=>(c/13)|0, R=c=>c%13;
  function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  function dealState(seed){const r=rng(seed);const d=[];for(let i=0;i<52;i++)d.push(i);
    for(let i=51;i>0;i--){const j=Math.floor(r()*(i+1));const x=d[i];d[i]=d[j];d[j]=x}
    const tab=[],down=[];let p=0;for(let i=0;i<7;i++){tab.push(d.slice(p,p+i+1));p+=i+1;down.push(i)}
    return {tab,down,found:[0,0,0,0],stock:d.slice(p),waste:[]}}
  const str=a=>{let s='';for(let i=0;i<a.length;i++)s+=String.fromCharCode(48+a[i]);return s};
  function key(s){const c=new Array(7);for(let i=0;i<7;i++)c[i]=s.down[i]+str(s.tab[i]);c.sort();return c.join(',')+'|'+str(s.stock)+'|'+str(s.waste)}
  function clone(s){return{tab:s.tab.map(a=>a.slice()),down:s.down.slice(),found:s.found.slice(),stock:s.stock,waste:s.waste}}
  const canF=(s,c)=>s.found[S(c)]===R(c);
  const fits=(c,t)=>t>=0&&RED[S(c)]!==RED[S(t)]&&R(c)===R(t)-1;
  function safe(s,c){const r=R(c);if(r<=1)return true;const rd=RED[S(c)];for(let k=0;k<4;k++)if(RED[k]!==rd&&s.found[k]<r)return false;return true}
  function fix(s,i){if(s.down[i]>0&&s.tab[i].length===s.down[i])s.down[i]--}
  function autoSafe(s,out){let ch=true;while(ch){ch=false;
    for(let i=0;i<7;i++){const a=s.tab[i];if(a.length>s.down[i]){const c=a[a.length-1];if(canF(s,c)&&safe(s,c)){a.pop();s.found[S(c)]++;fix(s,i);out.push({k:'tf',i});ch=true}}}
    const w=s.waste;if(w.length){const c=w[w.length-1];if(canF(s,c)&&safe(s,c)){s.waste=w.slice(0,-1);s.found[S(c)]++;out.push({k:'wf',d:0});ch=true}}}}
  function talon(s,draw){const out=[];let st=s.stock.slice(),w=s.waste.slice(),d=0,rec=0;const s0=st.length;
    if(w.length)out.push({d:0,st:st.slice(),w:w.slice()});
    for(let g=0;g<400;g++){
      if(!st.length){if(!w.length)break;rec++;if(rec>=2)break;st=w.reverse();w=[];d++;continue}
      const n=Math.min(draw,st.length);for(let k=0;k<n;k++)w.push(st.pop());d++;
      if(rec>=1&&st.length===s0)break;
      out.push({d,st:st.slice(),w:w.slice()})}
    return out}
  function gen(s,draw){const mv=[],tops=[];let empty=-1;
    for(let i=0;i<7;i++){const a=s.tab[i];tops.push(a.length?a[a.length-1]:-1);if(!a.length&&empty<0)empty=i}
    for(let i=0;i<7;i++)if(tops[i]>=0&&canF(s,tops[i]))mv.push({k:'tf',i,p:100});
    for(const t of talon(s,draw)){const c=t.w[t.w.length-1];
      if(canF(s,c))mv.push({k:'wf',d:t.d,t,p:90-t.d*.01});
      if(R(c)===12){if(empty>=0)mv.push({k:'wt',d:t.d,j:empty,t,p:45-t.d*.01})}
      else for(let j=0;j<7;j++)if(fits(c,tops[j]))mv.push({k:'wt',d:t.d,j,t,p:50-t.d*.01})}
    for(let i=0;i<7;i++){const a=s.tab[i],dn=s.down[i];
      for(let b=dn;b<a.length;b++){const c=a[b],n=a.length-b;let p;
        if(b>dn){if(!canF(s,a[b-1]))continue;p=60}
        else if(dn>0)p=80+dn;
        else{if(R(c)===12)continue;p=30}
        if(R(c)===12){if(empty>=0)mv.push({k:'tt',i,n,j:empty,p});continue}
        for(let j=0;j<7;j++)if(j!==i&&fits(c,tops[j]))mv.push({k:'tt',i,n,j,p})}}
    for(let su=0;su<4;su++){const f=s.found[su];if(f<2)continue;const c=su*13+f-1;
      for(let j=0;j<7;j++)if(fits(c,tops[j]))mv.push({k:'ft',s:su,j,p:5})}
    mv.sort((a,b)=>b.p-a.p);return mv}
  function apply(s,m){const n=clone(s);
    if(m.k==='tf'){const c=n.tab[m.i].pop();n.found[S(c)]++;fix(n,m.i)}
    else if(m.k==='wf'||m.k==='wt'){const w=m.t.w.slice();const c=w.pop();n.stock=m.t.st;n.waste=w;if(m.k==='wf')n.found[S(c)]++;else n.tab[m.j].push(c)}
    else if(m.k==='tt'){const a=n.tab[m.i];const x=a.splice(a.length-m.n);for(const c of x)n.tab[m.j].push(c);fix(n,m.i)}
    else{n.found[m.s]--;n.tab[m.j].push(m.s*13+n.found[m.s])}
    return n}
  // Human-style player: sees only face-up cards, makes the obvious move, draws when stuck.
  // With rng it makes different reasonable choices (which column, which target) each playthrough.
  function natural(st,draw,rng){
    const mix=a=>{if(rng)for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));const x=a[i];a[i]=a[j];a[j]=x}return a};
    const tab=st.tab.map(a=>a.slice()),down=st.down.slice(),found=st.found.slice();let stock=st.stock.slice(),waste=st.waste.slice();
    const top=i=>tab[i].length?tab[i][tab[i].length-1]:-1,fx=i=>{if(down[i]>0&&tab[i].length===down[i])down[i]--};
    let first=null;const note=m=>{if(!first)first=m};
    function step(){
      for(const i of mix([0,1,2,3,4,5,6])){const t=top(i);if(t>=0&&tab[i].length>down[i]&&canF({found},t)){note({k:'tf',i});tab[i].pop();found[S(t)]++;fx(i);return true}}
      if(waste.length&&canF({found},waste[waste.length-1])){note({k:'wf',d:0});found[S(waste.pop())]++;return true}
      const order=rng?mix([0,1,2,3,4,5,6]):[0,1,2,3,4,5,6].sort((a,b)=>down[b]-down[a]);
      for(const i of order){if(!down[i]||tab[i].length===down[i])continue;const c=tab[i][down[i]];
        for(const j of mix([0,1,2,3,4,5,6])){if(j===i)continue;const t=top(j);
          if((t<0&&R(c)===12)||fits(c,t)){note({k:'tt',i,n:tab[i].length-down[i],j});for(const x of tab[i].splice(down[i]))tab[j].push(x);fx(i);return true}}}
      for(let i=0;i<7;i++){for(let b=down[i]+1;b<tab[i].length;b++){if(!canF({found},tab[i][b-1]))continue;const c=tab[i][b];
        for(let j=0;j<7;j++){if(j!==i&&fits(c,top(j))){note({k:'tt',i,n:tab[i].length-b,j});for(const x of tab[i].splice(b))tab[j].push(x);return true}}}}
      if(waste.length){const c=waste[waste.length-1];
        for(const j of mix([0,1,2,3,4,5,6])){const t=top(j);if((t<0&&R(c)===12)||fits(c,t)){note({k:'wt',d:0,j});tab[j].push(waste.pop());return true}}}
      const kingWaiting=(waste.length&&R(waste[waste.length-1])===12)||tab.some((a,i)=>down[i]>0&&a.length>down[i]&&R(a[down[i]])===12);
      if(kingWaiting&&!tab.some(a=>!a.length))for(let i=0;i<7;i++){if(down[i]||!tab[i].length||R(tab[i][0])===12)continue;
        for(let j=0;j<7;j++){if(j!==i&&fits(tab[i][0],top(j))){note({k:'tt',i,n:tab[i].length,j});for(const x of tab[i].splice(0))tab[j].push(x);return true}}}
      return false}
    let idle=0,guard=0;
    while(guard++<3000){
      if(found[0]+found[1]+found[2]+found[3]===52)return{won:true,first};
      if(step()){idle=0;continue}
      if(!stock.length&&!waste.length)break;
      note({k:'wt',d:1});
      if(!stock.length){stock=waste.reverse();waste=[]}
      else{const n=Math.min(draw,stock.length);for(let k=0;k<n;k++)waste.push(stock.pop())}
      if(++idle>(stock.length+waste.length)/draw+3)break}
    return{won:false,first}}
  // A deal is natural if the plain human-style player, or one of 8 varied playthroughs, wins it.
  function naturalWin(st,draw,seed){const a=natural(st,draw,null);if(a.won)return a;
    for(let k=1;k<=8;k++){const b=natural(st,draw,rng((seed>>>0)*977+k));if(b.won)return b}return null}
  function solve(st,draw,limit,ms){const seen=new Set();let nodes=0,abort=false;const t0=Date.now();
    function dfs(s){if(abort)return null;
      if(++nodes>limit||(ms&&(nodes&511)===0&&Date.now()-t0>ms)){abort=true;return null}
      const auto=[];autoSafe(s,auto);
      if(s.found[0]+s.found[1]+s.found[2]+s.found[3]===52)return auto;
      const k=key(s);if(seen.has(k))return null;seen.add(k);
      for(const m of gen(s,draw)){const r=dfs(apply(s,m));
        if(r){auto.push({k:m.k,i:m.i,n:m.n,j:m.j,d:m.d,s:m.s});return auto.concat(r)}
        if(abort)return null}
      return null}
    const s0=clone(st);s0.stock=st.stock.slice();s0.waste=st.waste.slice();
    const r=dfs(s0);return{status:r?'win':abort?'limit':'lose',moves:r||[],nodes}}
  function handle(m){
    if(m.type==='solve')return Object.assign({id:m.id},solve(m.st,m.draw,m.limit,m.ms));
    if(m.type==='hint'){const n=naturalWin(m.st,m.draw,m.seed||1);if(n&&n.first)return{id:m.id,status:'win',moves:[n.first],natural:true};
      return Object.assign({id:m.id},solve(m.st,m.draw,m.limit,m.ms))}
    if(m.type==='find'){const nat=m.level!=='expert';for(let k=0;k<(nat?600:(m.tries||40));k++){const seed=(m.start+k)>>>0;
        if(nat?naturalWin(dealState(seed),m.draw,seed):solve(dealState(seed),m.draw,m.limit,m.ms).status==='win')return{id:m.id,seed,ok:true}}
      return{id:m.id,seed:m.start>>>0,ok:false}}
    if(m.type==='rewind'){const t0=Date.now();for(let i=0;i<m.states.length;i++){if(Date.now()-t0>m.total)break;
        if(solve(m.states[i],m.draw,m.limit,m.ms).status==='win')return{id:m.id,index:i}}
      return{id:m.id,index:-1}}
    return{id:m.id}}
  if(self)self.onmessage=e=>self.postMessage(handle(e.data));
  return{dealState,solve,handle,natural,naturalWin};
}
