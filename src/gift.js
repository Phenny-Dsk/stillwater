/* ---------- gift touches ---------- */
function applyQueen(){const v=LS.get('tts.queen',null),q=v==='none'?null:(v||'queen.jpg?v=6');
  board.classList.toggle('qp',!!q);board.classList.toggle('kp',v!=='none');if(q)board.style.setProperty('--qimg',`url("${q}")`);else board.style.removeProperty('--qimg');
  const p=$('qPrev');if(p)p.style.backgroundImage=q?`url("${q}")`:''}
const crop={img:null,s:1,min:1,x:0,y:0,V:300};
function cropDraw(){const i=$('cropI'),c=crop,V=c.V,w=c.img.naturalWidth,h=c.img.naturalHeight;
  c.x=Math.min(0,Math.max(V-w*c.s,c.x));c.y=Math.min(0,Math.max(V-h*c.s,c.y));
  i.style.transform=`translate(${c.x}px,${c.y}px) scale(${c.s})`}
$('qFile').addEventListener('change',e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  const url=URL.createObjectURL(f),img=$('cropI');
  img.onload=()=>{crop.img=img;openSheet('shCrop');requestAnimationFrame(()=>{const V=$('cropV').clientWidth||300,w=img.naturalWidth,h=img.naturalHeight;
    crop.V=V;crop.min=crop.s=Math.max(V/w,V/h);crop.x=(V-w*crop.s)/2;crop.y=Math.max(V-h*crop.s,-(h*crop.s*.32-V/2));$('cropZ').value=1;cropDraw()})};
  img.onerror=()=>toast('That photo couldn’t be opened');img.src=url});
{let dr=null;const v=$('cropV');
  v.addEventListener('pointerdown',e=>{if(!crop.img)return;dr={x:e.clientX,y:e.clientY,ox:crop.x,oy:crop.y};try{v.setPointerCapture(e.pointerId)}catch(_){}});
  v.addEventListener('pointermove',e=>{if(!dr)return;crop.x=dr.ox+e.clientX-dr.x;crop.y=dr.oy+e.clientY-dr.y;cropDraw()});
  v.addEventListener('pointerup',()=>dr=null);v.addEventListener('pointercancel',()=>dr=null)}
$('cropZ').addEventListener('input',e=>{if(!crop.img)return;const c=crop,V=c.V,cx=(V/2-c.x)/c.s,cy=(V/2-c.y)/c.s;
  c.s=c.min*+e.target.value;c.x=V/2-cx*c.s;c.y=V/2-cy*c.s;cropDraw()});
$('cropOk').addEventListener('click',()=>{if(!crop.img)return;const c=crop,cv=document.createElement('canvas');cv.width=cv.height=360;
  cv.getContext('2d').drawImage(c.img,-c.x/c.s,-c.y/c.s,c.V/c.s,c.V/c.s,0,0,360,360);
  try{localStorage.setItem('tts.queen',JSON.stringify(cv.toDataURL('image/jpeg',.86)))}catch(e){toast('Not enough space to save the photo');return}
  applyQueen();closeSheets();toast('The queens have a new face')});
$('qRemove').addEventListener('click',()=>{LS.set('tts.queen','none');applyQueen();toast('Portraits removed')});
$('qReset').addEventListener('click',()=>{try{localStorage.removeItem('tts.queen')}catch(e){}applyQueen();toast('Back to the original portrait')});

function giftCheck(){const now=new Date(),yr=now.getFullYear();
  if(now.getMonth()===1&&now.getDate()===27&&LS.get('tts.bday',0)!==yr){LS.set('tts.bday',yr);LS.set('tts.gift',1);
    $('giftH').textContent='Happy birthday, Courtney';
    $('giftB').innerHTML='<p>It’s 2/27, the day this whole thing is named after.</p><p class="note">Today’s daily deal is your birthday deal. Go win it.</p>';
    $('giftGo').textContent='Play my birthday deal';$('giftGo').onclick=()=>setTimeout(()=>newGame({daily:dkey(new Date())}),50);
    openSheet('shGift');setTimeout(celebrate,400);return}
  if(!LS.get('tts.gift',0)){LS.set('tts.gift',1);
    $('giftB').innerHTML='<p>A solitaire game made just for you, named for your birthday.</p><p>Every deal can be won, so you’ll never need a joker. There’s a daily deal, stats for everything, and a <b>Together</b> button so we can race each other or share a pot.</p>';
    openSheet('shGift')}}
