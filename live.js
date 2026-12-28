/* 서포터 로그인: 한 번 해 두면 부스터를 안 켜도 서버에서 기록을 바로 읽음.
   서버 주소 · 이메일 · 기출 문제 글은 부스터가 이 탭을 열 때 이 브라우저에만 넣어 줌(sup-kit · 받는 곳 = find.js). 이 저장소에는 없음.
   비밀번호는 안 남기고 로그인 표(sup-auth)만 남음. 읽은 것 = sup-live, 화면이 쓰는 한 벌 = sup-data(site.js 맨 위의 꼴).
   읽기만 함. 적는 것은 복습노트에서 고른 답(번호와 시각) 하나.
   로그인해 있으면 서버 기록이 기준. 부스터가 건넨 것(sup-boost)에서는 아직 서버에 안 올라간 방금 답만 더함. 서버를 못 읽으면 마지막에 받은 것을 그대로 둠. */
window.LIVE=(()=>{
const DAY=864e5,KST=324e5,START='2026-12-26',$=id=>document.getElementById(id);
const get=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}},drop=(...k)=>k.forEach(x=>localStorage.removeItem(x));
const dayOf=ms=>new Date(ms+KST).toISOString().slice(0,10),nextDay=d=>dayOf(Date.parse(d+'T12:00:00+09:00')+DAY);
const kit=()=>{const k=get('sup-kit');return k?.v===1&&k.url&&k.key?k:null;},auth=()=>get('sup-auth'),on=()=>{const k=kit(),a=auth();return !!(k&&a?.r&&a.uid===k.uid);};
let fail=false,syn=null;

/* ---- 서버 ---- */
const ask=async(path,{token,body,head,method}={})=>{
  const k=kit(),stop=new AbortController(),t=setTimeout(()=>stop.abort(),12e3);
  try{const r=await fetch(k.url+path,{method:method||(body?'POST':'GET'),signal:stop.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',headers:{apikey:k.key,...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{}),...head},...(body?{body:JSON.stringify(body)}:{})});
    const text=await r.text();let v=null;try{v=text?JSON.parse(text):null;}catch{}if(!r.ok)throw Object.assign(Error(v?.msg||v?.message||v?.error_description||'HTTP '+r.status),{status:r.status,code:v?.error_code||v?.code||''});return v;
  }finally{clearTimeout(t);}};
const keep=v=>{if(!v?.access_token||!v.refresh_token||!v.user?.id)throw Error('shape');const a={a:v.access_token,r:v.refresh_token,e:Date.now()+(v.expires_in||3600)*1e3,uid:v.user.id};put('sup-auth',a);return a;};
/* 로그인 표는 쓰면 새것으로 바뀜: 두 탭이 같이 바꾸지 않게 한 번에 하나씩 */
const lock=f=>navigator.locks?navigator.locks.request('sup-auth',f):f();
const token=()=>lock(async()=>{const a=auth();if(!a?.r)throw Error('login');if(a.a&&a.e-Date.now()>6e4)return a.a;
  try{return keep(await ask('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:a.r}})).a;}
  catch(e){if(e.status>=400&&e.status<500&&e.status!==408&&e.status!==429){drop('sup-auth');draw();}throw e;}});

/* ---- 읽기 ---- */
const blank=uid=>({v:1,uid,seq:0,g:[],s:[],cut:[],set:null,t:null,a:null,n:null,at:0,tAt:0});
const mine=()=>{const l=get('sup-live'),uid=auth()?.uid;return l?.v===1&&l.uid===uid?l:blank(uid);};
function take(l,rows){
  const cut=new Set(l.cut);
  for(const {seq,body:b} of rows){l.seq=Math.max(l.seq,seq);if(!b||b.v!==1)continue;
    if(b.kind==='calendar'){const v=b.calendar?.value;if(v?.v===1&&v.min>0)l.set={min:v.min,mins:Array.isArray(v.mins)?v.mins:[]};continue;}
    if(b.kind==='cancel'){cut.add(b.target);l.g=l.g.filter(x=>x[4]!==b.target);l.s=l.s.filter(x=>x[3]!==b.target);continue;}
    const op=b.local?.op||String(b.id).replace(/#\d+$/,''),key=String(b.key),at=Date.parse(b.at);if(b.kind!=='gram'||cut.has(op)||!Number.isFinite(at))continue;
    if(key.startsWith('exam:gram:')){if(!l.g.some(x=>x[4]===op))l.g.push([new Date(at).toISOString(),key.slice(10),b.local?.pick||0,b.result==='know'?1:0,op]);}
    else if(key.startsWith('exam:syn:')&&!l.s.some(x=>x[3]===op))l.s.push([new Date(at).toISOString(),key.slice(9),b.local?.look?'look':b.local?.rating===4&&b.result==='know'?'easy':b.result,op]);}
  l.cut=[...cut];const by=(a,b)=>Date.parse(a[0])-Date.parse(b[0]);l.g.sort(by);l.s.sort(by);
}
async function events(l,tk){
  const q='&or='+encodeURIComponent('(op_id.like.*gram-exam-*,op_id.like.*gram-syn-*,body->calendar->>scope.eq."setting:gichul")')+'&order=seq.asc&limit=1000';
  for(;;){const rows=await ask('/rest/v1/word_events?select=seq,body&seq=gt.'+l.seq+q,{token:tk});if(!Array.isArray(rows))throw Error('shape');take(l,rows);if(rows.length<1000)return;}
}
/* 같은 날 쓴 노트가 여럿이고 제목이 하나도 안 겹치면 = 뒤에 추가한 것 → 앞 노트에 이어 붙임(칸마다 제 노트 nid · 제 자리 ni). 겹치면 = 새로 쓴 것 → 마지막 것만 */
function note(rows){
  const x=rows[0];if(!x)return null;const list=[],seen=new Set(),same=r=>r.day===x.day&&dayOf(Date.parse(r.created_at))===dayOf(Date.parse(x.created_at));
  for(const r of rows){const h=(Array.isArray(r.items)?r.items:[]).map(i=>i?.h);if(!same(r)||h.some(t=>seen.has(t)))break;h.forEach(t=>seen.add(t));list.unshift(r);}
  const items=[],marks=[];for(const r of list){const from=items.length;(r.items||[]).forEach((it,i)=>items.push({...it,nid:r.id,ni:i}));for(const m of r.study_note_marks||[])marks.push([from+m.item,m.pick,m.at]);}
  return {id:list[0].id,day:x.day,at:x.created_at,by:x.source,items,marks};
}
async function rest(l,tk){
  const g=p=>ask('/rest/v1/'+p,{token:tk}),jobs=[
    g('study_guides?select=source,body,created_at&order=id.desc&limit=1').then(r=>{const x=r[0];l.a=x?{...x.body,at:x.created_at,by:x.source}:null;}),
    g('study_notes?select=id,day,source,items,created_at,study_note_marks(item,pick,at)&order=id.desc&limit=5').then(r=>{l.n=note(r);})];
  if(Date.now()-l.tAt>=6e4){const n=Math.floor((Date.now()+KST)/DAY),key=i=>new Date(i*DAY).toISOString().slice(0,10);
    jobs.push(Promise.all([ask('/rest/v1/rpc/study_segments_v1',{token:tk,body:{p_from:key(n-(n+3)%7-28),p_to:key(n)}}),g('subject_catalog?select=id,name,color'),g('week_schedules?select=body&limit=1')]).then(([segs,subs,week])=>{
      l.t={at:new Date().toISOString(),segs:segs.map(x=>[x.study_day,x.subject_id,Date.parse(x.started_at),Date.parse(x.ended_at),x.kind==='other'?1:0]),subs:Object.fromEntries((subs||[]).map(x=>[x.id,[x.name,x.color]])),week:week?.[0]?.body||null};l.tAt=Date.now();}));}
  const r=await Promise.allSettled(jobs);for(const x of r)if(x.status==='rejected')console.warn('live',x.reason?.message);return r.every(x=>x.status==='fulfilled');
}
/* 복습노트에서 고른 답: 서버에 더하고, 적힌 것만 모아 둔 데서 뺌. 같은 답을 또 보내도 한 줄 */
async function marks(tk){
  const all=get('sup-marks');if(!Array.isArray(all)||!all.length)return;const done=new Set();
  for(const id of new Set(all.map(x=>x[0]))){const l=all.filter(x=>x[0]===id).slice(0,200);
    try{await ask('/rest/v1/study_note_marks?on_conflict=note_id,item,at',{token:tk,head:{prefer:'resolution=ignore-duplicates,return=minimal'},body:l.map(([note_id,item,pick,at])=>({note_id,item,pick,at}))});}
    catch(e){if(e.code!=='23503'&&!/row-level security/.test(e.message)){console.warn('live marks',e.code||e.message);continue;}}   // 없어진 노트의 답은 그만 보냄
    l.forEach(x=>done.add(x.join(' ')));}
  if(done.size)put('sup-marks',(get('sup-marks')||[]).filter(x=>!done.has(x.join(' '))));
}

/* ---- 화면이 쓰는 한 벌로 ---- */
function plan(log,set){
  const today=dayOf(Date.now()),by=new Map(),mins=set.mins||[],minAt=d=>{let m=mins.length?mins[0][1]:set.min;for(const [k,n] of mins)if(k<=d)m=n;return m;};
  for(const x of log){const d=dayOf(Date.parse(x[0]));by.set(d,(by.get(d)||0)+1);}
  let owe=0;for(let d=START;d<today;d=nextDay(d))owe=Math.max(0,owe+minAt(d)-(by.get(d)||0));
  const n=by.get(today)||0;return {min:set.min,n,left:Math.max(0,set.min+owe-n),late:Math.max(0,owe-Math.max(0,n-set.min))};
}
/* 부스터가 건넨 것 가운데 서버에 아직 없는 방금 답. 30초보다 먼저 한 답이 서버에 없으면 취소한 것 */
const extra=(have,log,at)=>{const seen=new Set(have.map(x=>x[1]+' '+Date.parse(x[0])));return (log||[]).filter(x=>Date.parse(x[0])>at-3e4&&!seen.has(x[1]+' '+Date.parse(x[0])));};
async function build(){
  const k=kit(),l=mine(),b=get('sup-boost'),bAt=Date.parse(b?.at)||0,old=get('sup-data');if(!l.at&&!b)return;
  if(!l.at||fail&&bAt>l.at)return write({...b,a:b.a===undefined?old?.a??l.a:b.a,n:l.n||b.n||null,t:b.t||l.t});   // 서버를 못 읽는 동안 부스터가 더 새로우면 그것
  if(!syn)syn=await fetch('syntax.json').then(r=>r.json()).then(f=>new Map(f.rows.map(r=>[r.id,r]))).catch(()=>null);
  const set=bAt>l.at&&b.g?{min:b.g.min,mins:b.g.mins||[]}:l.set||k.set||{min:10,mins:[]},p={},sp={};
  const g=l.g.map(([at,id,pick,ok])=>[at,id,k.p[id]?k.p[id].o.indexOf(pick-1):-1,ok]).concat(extra(l.g,b?.g?.log,l.at)),s=l.s.map(x=>x.slice(0,3)).concat(extra(l.s,b?.s?.log,l.at));
  for(const [,id] of g)if(k.p[id]){const {o,...x}=k.p[id];p[id]=x;}else if(b?.g?.p?.[id])p[id]=b.g.p[id];
  for(const [,id] of s){const r=syn?.get(id)||b?.s?.p?.[id]||old?.s?.p?.[id];if(r)sp[id]={en:r.en,ko:r.ko,why:r.why,toc:r.toc,file:r.file};}
  write({v:1,at:new Date(l.at).toISOString(),g:{...plan(g,set),total:k.meta.length,log:g,p,meta:k.meta},s:{total:syn?.size||old?.s?.total||0,log:s,p:sp},t:l.t||b?.t||null,a:l.a||null,n:l.n||null});
}
function write(d){const old=get('sup-data'),same=x=>JSON.stringify({...x,at:0,t:x?.t&&{...x.t,at:0}});const news=same(old)!==same(d);put('sup-data',d);if(news)dispatchEvent(new Event('sup-data'));draw();}

/* 부스터가 다른 계정으로 바뀌면 여기 로그인도 끝남 */
/* ---- 언제: 열 때 · 돌아올 때, 15초에 한 번까지 ---- */
let last=0,busy=null;
const run=(force=false)=>{if(!on()){draw();return Promise.resolve(false);}if(busy)return busy;if(!force&&Date.now()-last<15e3)return Promise.resolve(false);last=Date.now();
  return busy=(async()=>{const l=mine(),uid=l.uid;
    try{const at=Date.now(),tk=await token();await marks(tk);await events(l,tk);const all=await rest(l,tk);if(auth()?.uid!==uid)return false;l.at=at;fail=!all;put('sup-live',l);}
    catch(e){fail=true;console.warn('live',e.message);}
    if(on())await build();else draw();return !fail;
  })().finally(()=>{busy=null;});};
const back=()=>{if(!document.hidden)run();};
addEventListener('focus',back);document.addEventListener('visibilitychange',back);addEventListener('pageshow',e=>{if(e.persisted)back();});addEventListener('online',()=>run(true));
addEventListener('sup-boost',()=>{if(auth()&&kit()&&!on()){drop('sup-auth','sup-live');const b=get('sup-boost');if(b)write(b);}draw();if(on())build();});addEventListener('storage',e=>{if(e.key==='sup-auth'||e.key==='sup-kit')draw();});

/* ---- 로그인 자리 ---- */
const pop=o=>{$('loginModal').classList.toggle('show',o);if(o){$('loginSay').textContent='';$('loginMail').value||=kit()?.mail||'';($('loginMail').value?$('loginPass'):$('loginMail')).focus();}else $('loginPass').value='';};
function draw(){$('loginBtn').hidden=!kit()||on();$('logoutBtn').hidden=!on();window.SITE?.got();}
$('loginBtn').onclick=()=>pop(true);
$('loginModal').addEventListener('click',e=>{if(e.target===$('loginModal')||e.target.closest('[data-close]'))pop(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape')pop(false);});
$('loginForm').onsubmit=async e=>{e.preventDefault();const b=$('loginGo'),say=t=>{$('loginSay').textContent=t;};if(b.disabled)return;b.disabled=true;say('');
  try{const v=await ask('/auth/v1/token?grant_type=password',{body:{email:$('loginMail').value.trim(),password:$('loginPass').value}});
    if(v?.user?.id!==kit().uid){ask('/auth/v1/logout?scope=local',{token:v?.access_token,method:'POST'}).catch(()=>{});return say('부스터에 로그인한 계정과 달라요');}
    await lock(async()=>keep(v));pop(false);last=0;await run(true);window.SITE?.toast(fail?'로그인했어요. 기록은 다시 열 때 받을게요':'로그인했어요. 이제 부스터 없이도 열려요');
  }catch(x){say(x.code==='invalid_credentials'||/invalid login/i.test(x.message)?'이메일이나 비밀번호가 달라요':x.status===429?'잠깐 뒤에 다시 해 주세요':'서버에 못 닿았어요. 인터넷을 확인해 주세요');}
  finally{b.disabled=false;$('loginPass').value='';}};
$('logoutBtn').onclick=()=>{const a=auth();drop('sup-auth','sup-live');$('displaySettingsModal').classList.remove('show');draw();   // 이 탭의 로그인만 끝냄(부스터 · 폰은 그대로)
  if(a?.a)ask('/auth/v1/logout?scope=local',{token:a.a,method:'POST'}).catch(()=>{});window.SITE?.toast('로그아웃했어요');};
draw();run(true);
return {on,run,failed:()=>on()&&fail,marks:()=>token().then(marks).catch(e=>console.warn('live marks',e.message))};
})();
