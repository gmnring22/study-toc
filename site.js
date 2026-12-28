/* 서포터 첫 쪽: 홈 · 한장목차 · 오답노트 · 독해 · 대학 · 시간표.
   기록은 이 저장소에 없음. 부스터가 이 탭을 열 때 브라우저 안에서만 건네고(받는 곳 = find.js), 로그인해 두면 서버에서 바로 읽어(live.js) localStorage 'sup-data'에 한 벌만 남음. 여기서는 읽기만 함.
   받는 것 = {v:1, at,
     g:{min, start, n 오늘 푼 수, left, late, total, log:[[시각, 문제 id, 고른 보기(0부터 · 모르면 -1), 맞음 1/0], …], p:{id:{t,s,c,a,w,f,k,u,toc,src}} 푼 문제만, meta:[[대학, 연도, 장 파일], …]},
     s:{total, log:[[시각, 문장 id, easy·know·unsure·unknown·look], …], p:{id:{en,ko,why,toc,file}}},
     n:{id, day 되돌아보는 날, at, by, items:[{from:ask·miss·lec·add·again, h 제목, k 기준, e 예문, toc, q 문제, ask, o:[보기], a 정답 자리, nid · ni 추가로 붙은 노트의 번호와 자리}, …], marks:[[칸, 고른 보기, 시각], …]} 복습노트 또는 없음,
     t:{at, segs:[[날짜, 과목 id, 시작 ms, 끝 ms, 공부 아님 1/0], …], subs:{id:[이름, 색]}, week:폰 week.plan.v1} 또는 없음} */
window.SITE=(()=>{
const $=id=>document.getElementById(id),$$=q=>[...document.querySelectorAll(q)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}};
const DAY=864e5,KST=324e5,dayNo=ms=>Math.floor((ms+KST)/DAY),keyOf=n=>new Date(n*DAY).toISOString().slice(0,10),noOf=k=>Math.round(Date.parse(k+'T00:00:00Z')/DAY),wday=n=>(n+3)%7,W='월화수목금토일';
const now=()=>Date.now(),today=()=>dayNo(now()),md=n=>{const k=keyOf(n);return Number(k.slice(5,7))+'/'+Number(k.slice(8));},ago=n=>{const d=today()-n;return d===0?'오늘':d===1?'어제':md(n);};
const pct=(a,b)=>b?Math.round(a/b*100):0,num=n=>n.toLocaleString('ko-KR'),hm=m=>{m=Math.round(m);return [m>=60?Math.floor(m/60)+'시간':'',m%60?m%60+'분':''].filter(Boolean).join(' ')||'0분';},clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const soft=c=>`color-mix(in srgb,${c} 15%,var(--surface))`,raf2=f=>moving()?requestAnimationFrame(()=>requestAnimationFrame(f)):f();

/* ---- 9월 원본에서 온 아이콘 · 숫자 움직임 ---- */
const svg=p=>`<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2">${p}</svg>`;
const ICON={grammar:svg('<path d="M4 6h16"/><path d="M4 12h10"/><path d="M4 18h7"/>'),syntax:svg('<circle cx="5" cy="12" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 12h4l6-6"/><path d="M11 12h4l2 6"/>'),toc:svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.500 6h.01M4.500 12h.01M4.500 18h.01" stroke-width="3" stroke-linecap="round"/>'),logic:svg('<path d="M9 18h6"/><path d="M10 22h4"/><path d="M8.5 13.5A6 6 0 1 1 15.5 13.5C14.6 14.2 14 15 14 16h-4c0-1-.6-1.8-1.5-2.5Z"/>'),reading:svg('<path d="M3 5.5A3.5 3.5 0 0 1 6.5 2H11v17H6.5A3.5 3.5 0 0 0 3 22V5.5Z"/><path d="M21 5.5A3.5 3.5 0 0 0 17.5 2H13v17h4.5A3.5 3.5 0 0 1 21 22V5.5Z"/>')};
const moving=()=>ui.motion&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
function animateValue(el,from,to,duration=700){
  if(!moving()){el.textContent=num(to);return;}
  const start=performance.now(),run=el.run=Symbol();
  (function step(t){if(el.run!==run)return;const p=Math.min(1,Math.max(0,t-start)/duration);el.textContent=num(Math.round(from+(to-from)*(1-Math.pow(1-p,3))));if(p<1)requestAnimationFrame(step);})(start);
}
const slow=ms=>moving()?ms*({minimal:.65,rich:1.18}[ui.level]||1):0;

/* ---- 목차 목록에서 ---- */
const PLAIN={ub:'★',ut:'✎',uj:'진',us:'수',ux:'▶','um.html':'◐','uv.html':'↗',up:'V',uq:'Q'},GN={g0:'0부 · 기초',g1:'1부 · 문장과 동사',g2:'2부 · 품사',g3:'3부 · 잇기와 비교',g4:'4부 · 문장 전체'},GC={g0:'#7b8fb2',g1:'#5b7cfa',g2:'#20c576',g3:'#8a63ed',g4:'#f3ab3d'};
const UNITS=[];{let n=0;for(const [g,name,id,pages,tag,gist,extra] of DATA)UNITS.push({g,name,id,pages,tag,gist,extra,file:A(id),no:PLAIN[id]||String(n++)});}
const TOC=UNITS.filter(u=>GN[u.g]);
const unitOf=file=>UNITS.find(u=>u.file===file),numOf=id=>UNITS.find(u=>u.id===id)?.no||'';
/* 한 줄의 자리: "u15.html#q=칸%20›%20줄" → {file, unit, line, path, href} */
const place=href=>{const [file,q='']=String(href||'').split('#q=');if(!/^u\w+\.html$/.test(file))return null;let path=q;try{path=decodeURIComponent(q);}catch{}const u=unitOf(file),steps=path.split(' › ');return {file,unit:u?.name||'',line:steps.at(-1).split(' — ')[0]||u?.name||'',path,href:file+(q?'#q='+encodeURIComponent(path):'')};};
/* AI가 적은 한 장 목차 줄 이름 "수동태 › 동사 나무 › …"(맨 앞 = 단원 이름, 단원만도 됨) → 자리. 모르는 단원이면 null */
const placeOf=t=>{const x=String(t||''),p=x.split(x.includes(' › ')?' › ':' > ').map(x=>x.trim()).filter(Boolean),u=UNITS.find(u=>u.name===p[0]&&/^u\w+\.html$/.test(u.file));return u?place(u.file+(p.length>1?'#q='+encodeURIComponent(p.slice(1).join(' › ')):'')):null;};
const ROUNDS='mokcha-rounds',rounds=()=>store.get(ROUNDS,{})||{};

/* ---- 받은 기록에서 셈 ---- */
let ui={tocDark:true,restDark:false,planner:true,studyTime:true,motion:true,level:'default',...store.get('sup-ui',{})},D=null,cur='overview',det='grammar',wf='all',ug='all',school='',paper='',weekAt=0,M=null;
const good=g=>g==='easy'||g==='know';
function read(){
  const raw=store.get('sup-data',null);D=raw?.v===1?raw:null;const t=today(),d=D||{},g=d.g||{log:[],p:{},meta:[]},s=d.s||{log:[],p:{}};
  M={g:[],s:[],time:null,meta:g.meta||[]};
  for(const [at,id,pick,ok] of g.log||[]){const p=g.p?.[id];if(p)M.g.push({at:Date.parse(at),day:dayNo(Date.parse(at)),id,pick,ok:!!ok,p,to:place(p.toc),kind:'grammar'});}
  for(const [at,id,grade] of s.log||[]){const p=s.p?.[id];if(p&&grade!=='look')M.s.push({at:Date.parse(at),day:dayNo(Date.parse(at)),id,grade,ok:good(grade),p,to:place(p.file+'#q='+encodeURIComponent(String(p.toc).split(' › ').slice(1).join(' › '))),kind:'syntax'});}
  M.g.sort((a,b)=>a.at-b.at);M.s.sort((a,b)=>a.at-b.at);
  M.last=new Map();for(const x of M.s)M.last.set(x.id,x);
  /* 오답노트: 문법 = 틀린 문제(같은 꼴을 뒤에 맞히면 고친 것) · 구문 = 마지막이 애매 · 모름(앎이 되면 고친 것) */
  M.bad=[];for(const x of M.g)if(!x.ok)M.bad.push({...x,fixed:M.g.some(y=>y.at>x.at&&y.ok&&y.p.u===x.p.u)});
  for(const [id,x] of M.last){if(!x.ok)M.bad.push({...x,fixed:false});else{const miss=M.s.findLast(y=>y.id===id&&!y.ok);if(miss)M.bad.push({...miss,fixed:true});}}
  M.bad.sort((a,b)=>b.at-a.at);M.open=M.bad.filter(x=>!x.fixed);
  /* 약한 줄: 줄마다 마지막 10번 가운데 막힌 수 */
  const lines=new Map();for(const x of [...M.g,...M.s].sort((a,b)=>a.at-b.at)){if(!x.to)continue;const l=lines.get(x.to.href)||{to:x.to,all:[],kinds:new Set()};l.all.push(x);l.kinds.add(x.kind);lines.set(x.to.href,l);}
  M.weak=[...lines.values()].map(l=>{const a=l.all.slice(-10);return {to:l.to,kinds:l.kinds,n:a.length,miss:a.filter(x=>!x.ok).length,at:a.at(-1).at};}).filter(l=>l.miss).sort((a,b)=>b.miss-a.miss||b.miss/b.n-a.miss/a.n||b.at-a.at);
  /* 공부 시간 · 시간표 */
  if(d.t){const T=d.t,by=new Map(),segs=(T.segs||[]).filter(x=>!x[4]);for(const [day,sub,a,b] of segs){const n=noOf(day),x=by.get(n)||{sum:0,sub:new Map()};const m=(b-a)/6e4;x.sum+=m;x.sub.set(sub,(x.sub.get(sub)||0)+m);by.set(n,x);}
    M.time={by,segs,subs:T.subs||{},week:T.week&&typeof T.week==='object'?T.week:null,name:id=>T.subs?.[id]?.[0]||'기타',color:id=>T.subs?.[id]?.[1]||'#7b8fb2'};}
  M.t=t;readNote();
}
/* 폰의 시간표(WeekSchedule.swift와 같은 셈): 그날 고침이 있으면 그것, 없으면 그 주(없으면 가장 가까운 앞 주)의 틀 */
const HEX={blue:'#4f80f0',amber:'#e0a43a',green:'#3fae6a',purple:'#8b6cf0',pink:'#e86a9a',teal:'#2fb3b3',slate:'#7d8aa6',brown:'#b07d4f'};
function blocks(n){
  const w=M.time?.week;if(!w)return [];const key=keyOf(n),mon=keyOf(n-wday(n)),weeks=w.weeks||{};
  const own=weeks[mon]||weeks[Object.keys(weeks).filter(k=>k<mon).sort().at(-1)]||[],tpl=(w.templates||[]).find(t=>t.id===own[wday(n)]);
  return (w.edits?.[key]||tpl?.blocks||[]).slice().sort((a,b)=>a.start-b.start).map(b=>({...b,study:b.kind==='study',hex:b.kind==='study'?HEX[b.color]||HEX[tpl?.color]||'#5b7cfa':HEX[b.color]||'#7b8fb2'}));
}
const doneIn=(n,b)=>{const lo=n*DAY-KST+b.start*6e4,hi=n*DAY-KST+b.end*6e4;return (M.time?.segs||[]).reduce((m,x)=>m+Math.max(0,Math.min(hi,x[3])-Math.max(lo,x[2])),0)/6e4;};
const planOf=n=>blocks(n).filter(b=>b.study).reduce((m,b)=>m+b.end-b.start,0),timeOf=n=>M.time?.by.get(n)?.sum||0;

/* 단계: 0 · 100 · 200 · 400 … 문제 / 과목 막대 */
const ROAD=[0,100,200,400,600,800,1000],step=(n,road)=>{const b=road.find(x=>x>n)||road.at(-1),a=road.filter(x=>x<=n&&x<b).pop()||0;return {a,b,p:Math.min(100,Math.round((n-a)/(b-a)*100))};};
const before=(l,n=7)=>l.filter(x=>x.day<=M.t-n);
function subjects(){
  const g=M.g.length,s=M.last.size,r=rounds(),done=TOC.filter(u=>r[u.id]?.[1]),week=now()-7*DAY,total=D?.g?.total||1000,road=roadOf(total);
  const okS=[...M.last.values()].filter(x=>!x.ok).length,sAll=D?.s?.total||178,was=new Set(before(M.s).map(x=>x.id)).size,wasT=done.filter(u=>!(Date.parse(r[u.id].d1)>week)).length;
  return [
    {key:'grammar',name:'문법 기출',en:'문법',color:'#5b7cfa',n:g,prev:before(M.g).length,all:num(total)+'문제',pct:step(g,road).p,pre:step(before(M.g).length,road),left:`다음 <b>${step(g,road).b}문제</b>`,right:g>=total?'끝':'-'+(step(g,road).b-g)},
    {key:'syntax',name:'구문 예문',en:'구문',color:'#8a63ed',n:s,prev:was,all:num(sAll)+'문장',pct:pct(s,sAll),left:okS?`애매 · 모름 <b>${okS}</b>`:'본 문장',right:pct(s,sAll)+'%'},
    {key:'toc',name:'한장목차',en:'목차',color:'#20c576',n:done.length,prev:wasT,all:TOC.length+'장',pct:pct(done.length,TOC.length),left:'한 번 끝낸 장',right:pct(done.length,TOC.length)+'%'},
    {key:'reading',name:'독해',color:'#f0646d',off:true},{key:'logic',name:'논리',color:'#f3ab3d',off:true}];
}
const roadOf=total=>[...ROAD.filter(x=>x<total),total];

/* ---- 화면 ---- */
const NAV=[['overview','홈','<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'],['toc','한장목차','<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.500 6h.01M4.500 12h.01M4.500 18h.01" stroke-width="3" stroke-linecap="round"/>'],['notes','복습노트','<path d="M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3V3Z"/><path d="M5 18a3 3 0 0 1 3-3h11"/><path d="M9.500 8h5"/>'],['lessons','수업노트','<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M7 8.500h6M7 11.500h4"/><path d="m9 20 3-4 3 4"/>'],['wrongs','오답노트','<path d="M6 3h9l4 4v14H6z"/><path d="m10 11 5 5M15 11l-5 5"/>'],['reading','독해','<path d="M3 5.500A3.500 3.500 0 0 1 6.500 2H11v17H6.500A3.500 3.500 0 0 0 3 22V5.500Z"/><path d="M21 5.500A3.500 3.500 0 0 0 17.500 2H13v17h4.500A3.500 3.500 0 0 1 21 22V5.500Z"/>'],['universities','대학','<path d="m3 10 9-5 9 5-9 5-9-5Z"/><path d="M6 12.500V17l6 3 6-3v-4.500"/><path d="M21 10v6"/>'],['planner','시간표','<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 14h3M13 14h3M8 17h3"/>']];
const dayName=n=>{const k=keyOf(n);return `${Number(k.slice(5,7))}월 ${Number(k.slice(8))}일 ${W[wday(n)]}요일`;};
/* 홈 인사: 처음 열 때(새로고침도) 그 시간대에서 하나, 바로 앞에 나온 것은 빼고. 다른 화면에 갔다 오면 기본 인사. 홈에 있는 채로 시간대가 바뀌면 새로.
   말투 = 친근하게. 쉬어도 된다 · 내일 해도 된다 · 수고했다 같은 말은 안 씀 */
const HELLO={
  새벽:['조용해서 집중하기 좋은 시간이에요','새벽에도 왔네요, 반가워요','물 한 잔 마시고 시작할까요?','새벽 공부, 같이 달려 봐요','틀린 것부터 같이 잡아 볼까요?','한 단원 끝내고 갈까요?','오늘은 어디부터 끝내 볼까요?'],
  아침:['좋은 아침이에요','아침부터 왔네요, 좋아요','커피 한 잔 하고 시작할까요?','어제 틀린 것부터 볼까요?','머리가 제일 맑은 시간이에요','오늘도 와 줘서 반가워요','첫 문제, 같이 풀어 볼까요?'],
  낮:['오후도 가 볼까요?','밥은 먹었어요?','지금 한 문제, 어때요?','오늘 어디까지 왔는지 볼까요?','한 단원만 집중해 볼까요?','다시 왔네요, 이어서 가요','약한 단원, 지금 끝내 볼까요?'],
  저녁:['저녁은 먹었어요?','저녁 공부, 시작해 볼까요?','오늘 남은 것 끝내러 가요','한 단원 더 볼까요?','오늘 틀린 것, 같이 잡아요','기다리고 있었어요','어디까지 했는지 볼까요?'],
  밤:['오늘 틀린 것, 다 잡고 가요','한 단원 더 볼까요?','오늘 본 것 한 번 더 훑어볼까요?','아까 막힌 줄, 다시 뚫어 봐요','밤에도 왔네요, 반가워요','남은 것 같이 끝내요','오늘 몫, 거의 다 왔는지 볼까요?']};
const HI='오늘은 뭐부터 볼까요?';
let hi=['',''],away=false;
try{away=!!sessionStorage.getItem('sup-away')&&performance.getEntriesByType('navigation')[0]?.type!=='reload';sessionStorage.removeItem('sup-away');}catch{}
addEventListener('pagehide',()=>{try{sessionStorage.setItem('sup-away','1');}catch{}});
addEventListener('pageshow',e=>{if(e.persisted){try{sessionStorage.removeItem('sup-away');}catch{}away=true;if(cur==='overview')$('topTitle').textContent=hello();}});
function hello(){
  const h=new Date(now()+KST).getUTCHours(),k=h<5?'새벽':h<11?'아침':h<17?'낮':h<22?'저녁':'밤';
  if(away){away=false;hi=[k,HI];}
  else if(hi[0]!==k){const was=store.get('sup-hello',''),l=HELLO[k].filter(x=>x!==was);hi=[k,l[Math.floor(Math.random()*l.length)]];store.set('sup-hello',hi[1]);}
  return hi[1];
}
const TITLE={overview:()=>[dayName(M.t),hello()],subjectDetail:()=>['과목별 진도',subjects().find(s=>s.key===det).name],toc:()=>['문법 한 장씩','한장목차'],notes:()=>[M.note?`${[0,1].includes(M.t-M.note.day)?ago(M.note.day)+' · ':''}${md(M.note.day)} ${W[wday(M.note.day)]}요일에 만난 것`:'어제 공부 다시 떠올리기','복습노트'],lessons:()=>['강사별로 수업마다 정리한 것','수업노트'],wrongs:()=>['틀린 문제와 애매 · 모름 문장','오답노트'],reading:()=>['지문과 문제','독해'],universities:()=>['대학별 기출','대학'],planner:()=>['계획과 실제','시간표']};
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('show'),1700);}

const RING=2*Math.PI*60;
const ring=p=>{$('readinessRing').style.strokeDasharray=RING*p/100+' '+RING;};
const track=(els,w)=>{for(const e of els)e.style.width='0%';raf2(()=>{for(const e of els)e.style.width=(w?w(e):e.dataset.w)+'%';});};
const unitRate=(l,k=x=>x.to?.unit||'그 밖')=>{const m=new Map();for(const x of l){const u=k(x),r=m.get(u)||{n:0,ok:0};r.n++;if(x.ok)r.ok++;m.set(u,r);}return m;};

function overview(){
  const total=D?.g?.total||1000,road=roadOf(total),n=M.g.length,ok=M.g.filter(x=>x.ok).length,st=step(n,road),up=n-before(M.g).length,min=D?.g?.min||10;
  $('firstCard').hidden=!!D;$('solvedOf').textContent=`/ ${num(total)}문제`;
  $('nextLeft').innerHTML=n>=total?'끝까지 풀었어요':`${num(st.b)}문제까지 ${st.b-n}문제<small>하루 ${min}문제면 ${Math.ceil((st.b-n)/min)}일</small>`;
  $('heroLine').innerHTML=`<div>맞음<b>${n?pct(ok,n)+'%':'–'}</b></div><div>최근 7일<b>+${up}</b></div>`;
  $('roadTitle').textContent=`기출 ${num(total)}문제`;$('roadNow').textContent=`${num(n)}문제 · ${pct(n,total)}%`;$('roadEndName').textContent=`하루 ${min}문제로 끝나는 날`;{const e=M.t+Math.ceil((total-n)/min),k=keyOf(e);$('roadEnd').textContent=`${k.slice(0,4)}년 ${Number(k.slice(5,7))}월 ${Number(k.slice(8))}일`;}
  const at=road.findLastIndex(x=>x<=n);$('overallRankRoad').innerHTML=road.map((t,i)=>`<div class="rank-road-step ${i<=at?'done':i===at+1?'current':i===road.length-1?'target':''}"><div class="rank-road-dot"></div><span>${num(t)}</span></div>`).join('');
  guide(min);drawDue();
  $('subjectGrid').innerHTML=subjects().map(s=>`<article class="card subject-card interactive${s.off?' off':''}" data-key="${s.key}" role="button" tabindex="0" aria-label="${s.name}" style="--accent:${s.color};--soft-accent:${soft(s.color)}"><div class="subject-top"><div class="subject-icon">${ICON[s.key]}</div><div class="trend ${s.n-s.prev>0?'':'flat'}">${s.n-s.prev>0?`+${s.n-s.prev} ↑`:'→'}</div></div><div class="growth-float">+${s.n-s.prev||0}</div><h4>${s.name}</h4><div class="score-line"><div class="score">${s.off?'–':num(s.n)}</div><small>${s.off?'':'/ '+s.all}</small></div><div class="subject-bar"><i data-w="${s.pct||0}"></i></div><div class="subject-meta"><span>${s.off?'자료가 오면 열려요':s.left}</span><span>${s.right||''}</span></div></article>`).join('');
  $('gapList').innerHTML=M.weak.slice(0,5).map(w=>`<a class="gap-row" href="${esc(w.to.href)}"><div class="gap-label"><b>${esc(w.to.line)}</b><span>${esc([w.to.unit,...w.to.path.split(' › ').slice(0,-1)].join(' › '))}</span></div><div class="gap-track"><i data-w="${w.miss/w.n*100}"></i></div><div class="gap-value">${w.n}번 중 ${w.miss}</div></a>`).join('')||'<div class="empty small"><span>막힌 줄이 아직 없어요</span></div>';
  recent();if(M.time)time();
}
const GI={down:'<svg class="dn" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',see:`<svg viewBox="0 0 24 24" fill="none"><g><path d="M 11 4.189 C 8.289 2.842 4.793 2.662 1.725 3.539 C 1.296 3.661 1 4.054 1 4.5 V 18.5 C 1 18.814 1.147 19.11 1.398 19.299 C 1.648 19.488 1.973 19.548 2.275 19.462 C 5.549 18.526 9.191 19.033 11.375 20.781 C 11.741 21.073 12.259 21.073 12.625 20.781 C 14.809 19.033 18.451 18.526 21.725 19.462 C 22.027 19.548 22.352 19.488 22.602 19.299 C 22.853 19.11 23 18.814 23 18.5 V 4.5 C 23 4.054 22.704 3.661 22.275 3.539 C 19.207 2.662 15.711 2.842 13 4.189 V 15 C 13 15.552 12.552 16 12 16 C 11.448 16 11 15.552 11 15 L 11 4.189 Z" fill="currentColor"/></g></svg>`,solve:`<svg viewBox="0 0 24 24" fill="none"><g><g><path d="M 14.224 2.974 C 14.91 2.288 16.002 1.953 17.008 2.41 C 18.963 3.3 20.431 4.81 21.439 6.857 C 21.943 7.881 21.642 9.04 20.909 9.774 L 18.735 11.95 L 11.999 5.195 L 14.224 2.974 Z" fill="currentColor"/><path d="M 10.583 6.608 L 2.991 14.188 C 2.485 14.694 2.2 15.38 2.2 16.096 V 20.842 C 2.2 21.337 2.601 21.738 3.096 21.738 H 7.838 C 8.553 21.738 9.239 21.454 9.745 20.948 L 17.322 13.364 L 10.583 6.608 Z" fill="currentColor"/></g></g></svg>`,again:`<svg viewBox="0 0 24 24" fill="none"><g><path d="M 12.146 1.55 C 6.309 1.55 1.55 6.208 1.55 12 C 1.55 17.791 6.309 22.45 12.146 22.45 C 17.076 22.45 21.229 19.136 22.411 14.618 C 22.579 13.977 22.195 13.321 21.554 13.154 C 20.913 12.986 20.257 13.37 20.089 14.011 C 19.183 17.475 15.982 20.05 12.146 20.05 C 7.599 20.05 3.95 16.431 3.95 12 C 3.95 7.569 7.599 3.95 12.146 3.95 C 14.942 3.95 17.397 5.316 18.878 7.4 H 16.4 C 15.737 7.4 15.2 7.938 15.2 8.6 C 15.2 9.263 15.737 9.8 16.4 9.8 H 21.4 C 22.063 9.8 22.6 9.263 22.6 8.6 V 3.6 C 22.6 2.938 22.063 2.4 21.4 2.4 C 20.737 2.4 20.2 2.938 20.2 3.6 V 5.204 C 18.255 2.965 15.37 1.55 12.146 1.55 Z" fill="currentColor"/></g></svg>`,go:`<svg viewBox="0 0 24 24" fill="none"><g><path fill-rule="evenodd" clip-rule="evenodd" d="M 8.276 2.761 C 7.895 3.16 7.91 3.793 8.31 4.174 L 16.55 12.022 L 8.31 19.869 C 7.91 20.25 7.895 20.883 8.276 21.283 C 8.657 21.683 9.29 21.698 9.69 21.317 L 18.69 12.746 C 18.888 12.558 19 12.296 19 12.022 C 19 11.749 18.888 11.487 18.69 11.298 L 9.69 2.726 C 9.29 2.345 8.657 2.361 8.276 2.761 Z" fill="currentColor"/></g></svg>`,ok:`<svg viewBox="0 0 24 24" fill="none"><g><path d="M 22.552 3.164 C 21.814 2.583 20.745 2.711 20.164 3.448 L 9.563 16.912 L 3.727 10.823 C 3.078 10.146 2.001 10.123 1.324 10.773 C 0.646 11.422 0.623 12.498 1.273 13.176 L 8.462 20.676 C 8.803 21.032 9.28 21.222 9.772 21.198 C 10.263 21.174 10.72 20.938 11.025 20.552 L 22.836 5.552 C 23.416 4.814 23.289 3.745 22.552 3.164 Z" fill="currentColor"/></g></svg>`};
/* 길라잡이 글(AI): 자정마다 Claude가, 또는 사용자가 지피티 · 클로드에 부탁했을 때 새로 씀. 오늘 쓴 글만 보이고, 없으면 아래 guide()가 스스로 고름.
   글은 AI 것 · 문제 수와 끝남 표시는 지금 기록으로 다시 셈 */
function aiGuide(left,wrong,syn){
  const a=D?.a;if(!a||typeof a.title!=='string'||typeof a.why!=='string'||!Array.isArray(a.steps)||!a.steps.length)return false;
  /* 아침 6시에 새 글이 오므로 7시 전까지는 어제 글을 그대로 둠 */
  const old=M.t-dayNo(Date.parse(a.at));if(old!==0&&!(old===1&&(now()+KST)%DAY<7*36e5))return false;
  let first=null;
  const more=x=>{const m=x.more,s=v=>typeof v==='string'?v.trim():'';return m&&(s(m.why)||s(m.how))?[s(m.why),s(m.how)]:null;};
  const rows=a.steps.slice(0,4).filter(x=>x&&typeof x.text==='string').map(x=>{const r=stepRow(x);r[6]=more(x);return r;});
  function stepRow(x){const k=x.kind,to=k==='toc'?placeOf(x.toc):null,s=typeof x.note==='string'?x.note:'';if(to)first||=to;
    if(k==='toc')return to?['see',`<a href="${esc(to.href)}"`,x.text,s||`${to.unit} 한장목차`,'','a']:['see','<div',x.text,s,'','div'];
    if(k==='quiz')return left?['solve','<div',x.text,s||'부스터에서',left+'문제','div']:['solve done','<div',x.text,'오늘 몫을 다 풀었어요','','div'];
    if(k==='wrong')return wrong?['again','<button data-bad="grammar"',x.text,s||'오답노트에서',wrong+'문제','button']:['again done','<div',x.text,'다 고쳤어요','','div'];
    if(k==='syntax')return syn?['again','<button data-bad="syntax"',x.text,s||'애매 · 모름',syn+'문장','button']:['again done','<div',x.text,'다 고쳤어요','','div'];
    return [k==='word'?'solve word':'solve etc','<div',x.text,s||(k==='word'?'부스터에서':''),'','div'];}
  /* 어제 막힌 것 하나 = 오늘 순서 맨 위. 없으면 안 보임 */
  const q=a.stuck;if(q&&typeof q.text==='string'&&typeof q.rule==='string'){const to=placeOf(q.toc);first||=to;rows.unshift(['stuck',to?`<a href="${esc(to.href)}"`:'<div',q.text,q.rule,'',to?'a':'div']);}
  const k=new Date(Date.parse(a.at)+KST).toISOString();
  return {title:a.title,why:esc(a.why),to:first,rows,by:`${a.by==='chatgpt'?'지피티':'클로드'} · ${old?'어제 ':''}${k.slice(11,16)}`};
}
/* 길라잡이: 최근 7일에 가장 많이 틀린 단원 → 그 안에서 가장 많이 막힌 줄 → 오늘 몫 → 다시 볼 것 */
function guide(min){
  const g=D?.g||{},top=m=>[...m].sort((a,b)=>(b[1].n-b[1].ok)-(a[1].n-a[1].ok)||a[1].ok/a[1].n-b[1].ok/b[1].n)[0];
  /* 날이 바뀐 뒤 아직 새로 안 받았으면 오늘 몫을 다시 셈 */
  const same=D&&dayNo(Date.parse(D.at))===M.t,late=same?g.late:(g.left||0),left=same?g.left:min+(g.left||0);
  const week=M.g.filter(x=>x.to&&x.day>M.t-7),pool=week.some(x=>!x.ok)?week:M.g.filter(x=>x.to).slice(-30),u=top(unitRate(pool,x=>x.to.unit)),miss=u?u[1].n-u[1].ok:0,mine=miss?pool.filter(x=>!x.ok&&x.to.unit===u[0]):[];
  const line=mine.length&&top(unitRate(mine,x=>x.to.href)),to=line&&mine.find(x=>x.to.href===line[0]).to,stuck=line?line[1].n:0,name=to&&(to.line===to.unit?to.unit:to.line.length>16?to.line.split(' : ')[0]:to.line);
  const wrong=M.open.filter(x=>x.kind==='grammar').length,syn=[...M.last.values()].filter(x=>!x.ok).length,rows=[];
  if(to)rows.push(['see',`<a href="${esc(to.href)}"`,name,to.line===to.unit?'한장목차에서 먼저 보기':`${to.unit} 한장목차에서 먼저 보기`,'','a']);
  rows.push(left?['solve','<div','기출 문법',late?`오늘 ${Math.max(0,left-late)} + 밀림 ${late} · 부스터에서`:'오늘 몫 · 부스터에서',left+'문제','div']:['solve done','<div','기출 문법','오늘 몫을 다 풀었어요','','div']);
  if(wrong)rows.push(['again','<button data-bad="grammar"','틀린 기출 다시',syn?`구문 예문 ${syn}문장도 있어요`:'아직 안 고친 것',wrong+'문제','button']);
  else if(syn)rows.push(['again','<button data-bad="syntax"','구문 예문 다시','애매 · 모름',syn+'문장','button']);
  const ai=aiGuide(left,wrong,syn);$('gdBy').textContent=ai?ai.by:'';if(ai)return drawGuide(ai);
  drawGuide({to,rows,title:to?`${to.unit}부터 잡고 가요`:left?'오늘 몫부터 풀어 봐요':'오늘 할 건 다 했어요',
    why:to?`${pool===week?'최근 7일 동안':'최근에'} <b>${esc(to.unit)} ${u[1].n}문제 중 ${miss}문제</b>를 틀렸어요. ${to.line===to.unit?'한장목차를':`<b>「${esc(name)}」</b> 줄을`} 먼저 보고 풀면 훨씬 쉬워요.`:'푼 기록이 쌓이면 약한 곳부터 골라 드릴게요.'});
}
/* 다가오는 일정: 길라잡이 글에 같이 온 날짜(글이 어제 것이어도 날짜는 그대로 씀) · 지난 것은 빼고 가까운 셋 · 없으면 칸을 숨기고 이번 주 공부를 크게 */
function drawDue(){
  const L=(Array.isArray(D?.a?.due)?D.a.due:[]).filter(x=>x&&typeof x.text==='string'&&/^\d{4}-\d\d-\d\d$/.test(x.date)).map(x=>({text:x.text,n:noOf(x.date)-M.t,k:x.date})).filter(x=>x.n>=0).sort((x,y)=>x.n-y.n).slice(0,3);
  $('dueRows').innerHTML=L.map((x,i)=>`<div class="due-row${x.n<3?' near':i?'':' next'}"><b>${x.n?'D-'+x.n:'오늘'}</b><span title="${esc(x.text)}">${esc(x.text)}</span><em>${Number(x.k.slice(5,7))}월 ${Number(x.k.slice(8))}일</em></div>`).join('');
  $('dueCard').hidden=!L.length;$('dueCard').parentNode.classList.toggle('has-due',!!L.length);heroFit();
}
function heroFit(){document.querySelector('.hero-grid').style.gridTemplateColumns=M.time&&ui.studyTime||!$('dueCard').hidden?'':'1fr';}
function drawGuide({title,why,to,rows}){
  noteHome(rows);$('gdTitle').textContent=title;$('gdWhy').innerHTML=why;
  const last=to?M.g.filter(x=>x.to?.unit===to.unit).slice(-7):[];$('gdDots').innerHTML=last.length>1?`<span>${esc(to.unit)} 최근 ${last.length}문제</span><div>${last.map(x=>`<i class="${x.ok?'o':'x'}" title="${ago(x.day)} · ${x.ok?'맞음':'틀림'}">${x.ok?GI.ok:'✕'}</i>`).join('')}</div>`:'';
  const go=$('gdGo');go.hidden=!to;if(to){go.href=to.href;go.firstElementChild.textContent='지금 보러 가기';}
  const at=blocks(M.t).find(b=>b.study&&/문법/.test(b.name)&&b.end>Math.floor((now()+KST)%DAY/6e4));$('gdWhen').textContent=at?`문법 시간 ${clock(at.start)}`:'';
  const was=$('gdSteps').querySelector('.guide-item.open .guide-step b')?.textContent;   // 기록이 새로 와서 다시 그려도 열어 둔 칸은 그대로
  $('gdSteps').innerHTML=rows.map(([k,tag,b,s,n,end,more],i)=>{
    /* 자세한 글이 있는 칸 = 누르면 그 자리에서 펼침(하나씩). 원래 어디로 가던 칸이면 그 길은 펼친 글 밑에 */
    const go=more&&end!=='div'?`${tag} class="gd-to">${end==='a'?'한장목차 보기':'오답노트 열기'}${GI.go}</${end}>`:'';if(more){tag=`<button type="button" aria-expanded="false" aria-controls="gdMore${i}"`;end='button';}
    const row=`${tag} class="guide-step ${k}"><i>${/done/.test(k)?GI.ok:/word|stuck/.test(k)?GI.see:/etc/.test(k)?GI.go:GI[k]}</i><span>${/stuck/.test(k)?`<small class="cap">${/note/.test(k)?ago(M.note.day)+' 복습노트':'어제 막힌 것'}</small>`:''}<b>${esc(b)}</b>${s?`<small>${esc(s)}</small>`:''}</span><em>${n}</em>${more?GI.down:end==='div'?'<span></span>':GI.go}</${end}>`;
    return more?`<div class="guide-item">${row}<div class="gd-more" id="gdMore${i}" inert><div>${more.map((x,j)=>x?`<p><small>${j?'이렇게':'근거'}</small>${esc(x)}</p>`:'').join('')}${go}</div></div></div>`:row;}).join('');
  if(was)for(const x of $('gdSteps').querySelectorAll('.guide-item'))if(x.querySelector('b').textContent===was)openStep(x.firstElementChild,true);
}
function openStep(b,on){for(const x of $('gdSteps').querySelectorAll('button[aria-controls]')){const o=x===b&&on;x.setAttribute('aria-expanded',o);x.parentElement.classList.toggle('open',o);x.nextElementSibling.inert=!o;}}
$('gdSteps').addEventListener('click',e=>{const b=e.target.closest('button[aria-controls]');if(b)openStep(b,b.getAttribute('aria-expanded')!=='true');});
function recent(){
  const m=new Map();for(const x of [...M.g,...M.s]){const k=x.day+x.kind,r=m.get(k)||{day:x.day,kind:x.kind,l:[]};r.l.push(x);m.set(k,r);}
  $('recentStrip').innerHTML=[...m.values()].sort((a,b)=>b.day-a.day||(a.kind<b.kind?-1:1)).slice(0,3).map(r=>{const bad=r.l.filter(x=>!x.ok);return `<article class="card goal-card ${r.kind==='grammar'?'course':'vocab'}"><div class="goal-dot">${r.l.length}</div><div class="goal-copy"><span>${ago(r.day)}</span><b>${r.kind==='grammar'?`기출 문법 ${r.l.length}문제`:`구문 예문 ${r.l.length}문장`}</b><small>${r.kind==='grammar'?`맞음 ${r.l.length-bad.length} · 틀림 ${bad.length}`:`애매 ${bad.filter(x=>x.grade==='unsure').length} · 모름 ${bad.filter(x=>x.grade==='unknown').length}`}</small></div></article>`;}).join('');
}
const WEEK_GOAL=[56,60];
function time(){
  const t=M.t,T=M.time,l=blocks(t),done=timeOf(t),plan=planOf(t),min=Math.floor((now()+KST)%DAY/6e4),next=l.find(b=>b.study&&b.start>min);
  $('todayKicker').textContent='TODAY · '+md(t);$('tdPlan').textContent=plan?hm(plan):'없음';$('tdDone').textContent=hm(done);$('tdNext').textContent=next?`${next.name} · ${clock(next.start)}`:'없음';
  $('todayTimeline').innerHTML=l.map(b=>{const d=doneIn(t,b),at=b.end<=min?'done':b.start<=min?'active':'';return `<div class="timeline-event ${at}"><div class="timeline-time">${clock(b.start)}</div><div class="timeline-rail"><i></i></div><div class="timeline-card"><div><span class="event-type ${b.study?'personal':'free'}">${b.study?'공부':'자유'}</span><b>${esc(b.name)}</b><small>${b.study?`계획 ${hm(b.end-b.start)}${d>=1?` · 실제 ${hm(d)}`:''}`:`${clock(b.start)}–${clock(b.end)}`}</small></div><span class="event-state">${at==='done'?(b.study&&d<1?'지나감':'✓'):at?'지금':''}</span></div></div>`;}).join('')||'<div class="empty small"><span>오늘 시간표가 비어 있어요</span></div>';
  {const box=$('todayTimeline'),e=box.querySelector('.active')||box.querySelector('.timeline-event:not(.done)');box.scrollTop=e?Math.max(0,e.offsetTop-box.offsetTop-80):0;}
  $('stDay').textContent=dayName(t);$('stPct').innerHTML=plan?`계획의 <b>${pct(done,plan)}%</b>`:'';$('stPlan').textContent=plan?`계획 ${hm(plan)}`:'오늘 계획 없음';$('dayBar').dataset.w=Math.min(100,pct(done,plan));
  $('stBy').innerHTML=[...(T.by.get(t)?.sub||[])].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([s,m])=>`<div><span>${esc(T.name(s))}</span><b>${hm(m)}</b></div>`).join('')||'<div><span>오늘</span><b>아직 없음</b></div>';
  const mon=t-wday(t),w=Array.from({length:7},(_,i)=>timeOf(mon+i)),top=Math.max(...w,1);$('days').innerHTML=w.map((m,i)=>`<div class="${mon+i===t?'t':''}" title="${hm(m)}"><i data-h="${m/top*100}"></i>${W[i]}</div>`).join('');
  const sum=w.reduce((a,b)=>a+b,0),upto=wday(t)+1,was=Array.from({length:7},(_,i)=>timeOf(mon-7+i)).slice(0,upto).reduce((a,b)=>a+b,0),days=w.filter(m=>m>0).length,gap=Math.round(sum-was);
  $('wkSum').textContent=hm(sum);$('wkVs').textContent=was?`${gap<0?'-':'+'}${hm(Math.abs(gap))}`:'–';$('wkAvg').textContent=hm(days?sum/days:0);
  /* 맨 위 막대: 끝 = 기본 60시간 · 세로줄 = 하한 56시간 */
  {const m=Math.round(sum),[lo,hi]=WEEK_GOAL,to=m<lo*60?lo:m<hi*60?hi:0;$('wbSum').textContent=hm(sum);$('wbLeft').textContent=to?`${to}까지 ${hm(to*60-m)}`:`${hi} 넘음`;const all=Math.max(m,hi*60);$('wbDays').style.setProperty('--lo',lo*6000/all+'%');$('wbDays').innerHTML=w.map((x,i)=>x>=1?`<span class="${mon+i===t?'t':''}" data-w="${x/all*100}" title="${W[i]} ${hm(x)}"><i></i>${x/all>.02?W[i]:''}</span>`:'').join('');}
  const by=new Map();for(let i=0;i<7;i++)for(const [s,m] of T.by.get(mon+i)?.sub||[])by.set(s,(by.get(s)||0)+m);const rows=[...by].sort((a,b)=>b[1]-a[1]).slice(0,5);
  /* 과목마다 색 칸 하나. 아주 작은 과목은 원에서는 빼고 아래 줄에만 */
  {const L=2*Math.PI*66,all=rows.reduce((n,x)=>n+x[1],0)||1,gap=rows.filter(x=>x[1]/all>.01).length>1?3:0;let p=0;$('wkRing').innerHTML=rows.map(([s,m])=>{const l=m/all*L,at=p;p+=l;return m/all>.01?`<circle cx="80" cy="80" r="66" stroke="${esc(T.color(s))}" stroke-dashoffset="${-at-gap/2}" data-l="${Math.max(2,l-gap)}"/>`:'';}).join('');}
  $('weekBars').innerHTML=rows.map(([s,m])=>`<div><i style="background:${esc(T.color(s))}"></i><span>${esc(T.name(s))}</span><b>${hm(m)}</b></div>`).join('')||'<div class="empty small"><span>이번 주 기록이 아직 없어요</span></div>';
}
function fillOverview(){
  const p=step(M.g.length,roadOf(D?.g?.total||1000)).p;ring(0);animateValue($('solved'),0,M.g.length);track($$('#gapList i,#subjectGrid .subject-bar i,#dayBar,#wbDays span'));$$('#days i').forEach(i=>i.style.height='0');
  const arc=l=>l+' '+2*Math.PI*66;$$('#wkRing circle').forEach(c=>c.style.strokeDasharray=arc(0));
  raf2(()=>{$$('#wkRing circle').forEach(c=>c.style.strokeDasharray=arc(c.dataset.l));ring(p);$$('#days i').forEach(i=>i.style.height=i.dataset.h*1.4+'px');if(M.time){const m=Math.round(timeOf(M.t));animateValue($('tH'),0,Math.floor(m/60));animateValue($('tM'),0,m%60);}});
}

/* ---- 과목 자세히 ---- */
const lv=v=>[0,50,60,70,80,90,100].filter(x=>x<=v).pop(),nx=v=>[50,60,70,80,90,100].find(x=>x>v)||100,seg=v=>v>=100?100:Math.round((v-lv(v))/(nx(v)-lv(v))*100);
let rows=[];
function detail(){
  const l=subjects(),s=l.find(x=>x.key===det),g=det==='grammar',log=g?M.g:det==='syntax'?M.s:[],r=rounds(),e1=$('subjectScoreCard');
  for(const e of [e1,$('subjectDetail')]){e.style.setProperty('--subject-accent',s.color);e.style.setProperty('--subject-soft',soft(s.color));}
  $('dIcon').innerHTML=ICON[det];$('dEn').textContent=s.en;$('dName').textContent=s.name;$('dSub').textContent={grammar:'부스터에서 푼 기출',syntax:'부스터 구문 예문',toc:'1회를 누른 장'}[det];$('dMain').textContent=num(s.n);$('dOf').textContent='/ '+s.all;
  const bad=det==='toc'?M.weak.length:g?M.g.filter(x=>!x.ok).length:[...M.last.values()].filter(x=>!x.ok).length,up=s.n-s.prev,right=g?pct(log.filter(x=>x.ok).length,log.length):pct([...M.last.values()].filter(x=>x.ok).length,M.last.size),part=TOC.filter(u=>r[u.id]?.[2]).length;
  if(g){const st=step(s.n,roadOf(D?.g?.total||1000));$('dNext').textContent=`${num(st.b)}문제 · ${st.b-s.n}문제 남음`;}else $('dNext').textContent=`${s.all} · ${parseInt(s.all)-s.n} 남음`;
  $('dStats').innerHTML=[['최근 7일',up>0?`+${up} ↑`:'그대로',up>0?'up':''],det==='toc'?['두 번 끝낸 장',part,'']:[g?'맞음':'쉬움 · 앎',right+'%',''],[g?'틀린 문제':det==='toc'?'약한 줄':'애매 · 모름',bad,'warn']].map(x=>`<div class="mini-stat"><span>${x[0]}</span><b class="${x[2]}">${x[1]}</b></div>`).join('');
  const weak=M.weak.filter(w=>det==='toc'||w.kinds.has(det)).slice(0,4);
  $('dText').innerHTML=weak.length?`<b>${esc(weak[0].to.unit)}</b>의 「${esc(weak[0].to.line)}」에서 ${weak[0].n}번 중 ${weak[0].miss}번 막혔어요.`:'막힌 줄이 아직 없어요.';$('dPrompt').innerHTML=weak.map(w=>`<a class="prompt-chip" href="${esc(w.to.href)}">${esc(w.to.line)}</a>`).join('');
  $('dMetricTitle').textContent={grammar:'단원마다 맞은 비율',syntax:'단원마다 바로 읽은 비율',toc:'부마다 끝낸 장'}[det];
  if(det==='toc'){const wk=now()-7*DAY;rows=Object.keys(GN).map(k=>{const u=UNITS.filter(x=>x.g===k);return [GN[k],u.length+'장',pct(u.filter(x=>r[x.id]?.[1]).length,u.length),pct(u.filter(x=>r[x.id]?.[1]&&!(Date.parse(r[x.id].d1)>wk)).length,u.length)];});}
  else{const old=unitRate(before(log));rows=[...unitRate(log)].sort((a,b)=>a[1].ok/a[1].n-b[1].ok/b[1].n||b[1].n-a[1].n).map(([u,x])=>{const o=old.get(u);return [u,x.n+(g?'문제':'번'),pct(x.ok,x.n),o?pct(o.ok,o.n):0,!o];});}
  $('detailMetricList').innerHTML=rows.map(m=>`<div class="metric-row"><div class="metric-label"><b>${esc(m[0])}</b><span>${m[1]}</span></div><div class="metric-rail-wrap"><div class="metric-rankline"><b>${lv(m[2])}%</b><span>${m[2]>=100?'끝':'다음 '+nx(m[2])+'%'}</span></div><div class="metric-progress-track"><i class="metric-progress-fill" style="width:0%"></i><span class="metric-current-pin" aria-hidden="true">▼</span><span class="metric-next-pin" aria-hidden="true"></span></div><div class="metric-target-rail"><div class="metric-target-inner"><div class="metric-target-content"><div class="metric-target-label"><span>${m[4]?'이번 주에 처음':'지난주 → 지금'}</span><span>${m[4]?'':m[3]+'% → '}${m[2]}%</span></div><div class="metric-target-absolute"><i class="metric-target-from"></i><span class="metric-abs-current"></span><span class="metric-abs-target"></span></div></div></div></div></div><div class="metric-gap"><b>${m[2]}%</b>${m[4]?'새로':m[2]===m[3]?'그대로':(m[2]>m[3]?'+':'')+(m[2]-m[3])}</div></div>`).join('')||'<div class="empty small"><span>기록이 쌓이면 나와요</span></div>';
  const by=new Map();for(const x of log){const d=by.get(x.day)||{n:0,ok:0};d.n++;if(x.ok)d.ok++;by.set(x.day,d);}
  const seen=det==='toc'?UNITS.flatMap(u=>[1,2,3].filter(i=>r[u.id]?.['d'+i]).map(i=>[r[u.id]['d'+i],u.name,i+'회'])).sort((a,b)=>a[0]<b[0]?1:-1).slice(0,6).map(x=>[ago(dayNo(Date.parse(x[0]))),x[1],x[2]]):[...by].sort((a,b)=>b[0]-a[0]).slice(0,6).map(([d,x])=>[ago(d),g?`기출 ${x.n}문제`:`구문 ${x.n}문장`,g?`맞음 ${x.ok}`:x.n-x.ok?`막힘 ${x.n-x.ok}`:'모두 앎']);
  $('dRecent').innerHTML=seen.map(x=>`<div class="recent-item"><div class="recent-date">${x[0]}</div><div class="recent-main"><b>${esc(x[1])}</b></div><div class="recent-score">${x[2]}</div></div>`).join('')||'<div class="empty small"><span>아직 없어요</span></div>';
  $('dWrong').innerHTML=M.open.filter(x=>det==='toc'||x.kind===det).slice(0,3).map(x=>`<button class="academy-item rowbtn" data-bad="${x.kind}" data-id="${esc(x.id)}"><span>${[ago(x.day),x.p.src].filter(Boolean).map(esc).join(' · ')}</span><b>${esc(plain(x))}</b></button>`).join('')||'<div class="empty small"><span>틀린 것이 없어요</span></div>';
  const last=store.get('sup-last',null),to=last&&place(last.href);$('dLast').textContent=to?to.unit||'한장목차':'아직 없음';$('dLastSub').textContent=to?to.path:'장을 열면 여기에 남아요';const go=$('dLastGo');go.href=to?to.href:'#toc';
  $('metricTargetBtn').textContent='지난주와 비교';const bar=$('dBar');bar.style.transition='none';bar.style.width='0%';
  raf2(()=>{bar.style.transition='width .85s cubic-bezier(.2,.75,.2,1)';bar.style.width=s.pct+'%';$$('#detailMetricList .metric-row').forEach((e,i)=>setM(e,seg(rows[i][2])));});
}
const setM=(r,p)=>{r.querySelector('.metric-progress-fill').style.width=r.querySelector('.metric-current-pin').style.left=p+'%';};
function compare(){
  const rails=$$('.metric-target-rail');if(!rails.length)return;const open=!rails[0].classList.contains('show');$('metricTargetBtn').textContent=open?'비교 닫기':'지난주와 비교';
  $$('#detailMetricList .metric-row').forEach((r,i)=>{const m=rows[i];r.querySelector('.metric-target-rail').classList.toggle('show',open);if(!open)return;const f=r.querySelector('.metric-target-from'),a=r.querySelector('.metric-abs-current'),b=r.querySelector('.metric-abs-target');f.style.width='0%';a.style.left=b.style.left=m[3]+'%';setTimeout(()=>{f.style.width=m[2]+'%';b.style.left=m[2]+'%';},80);});
}
/* 원본 승급 연출 그대로: 핀이 끝에 닿으면 단계가 오르고 막대가 새로 시작 */

/* ---- 한장목차 ---- */
const GROUP_NOTE={g0:'<a href="tree.html#k">★ 영어의 기본 구조</a> · <a href="tree.html#p">가지표로 한눈에 보기</a> · <a href="tree.html#t">용어 가지표</a>',g1:'문법 4–57 · 구문 Ch01–02',g2:'문법 58–85',g3:'문법 86–102 · 구문 Ch03–04',g4:'종합 · 1–3부를 다 본 뒤'};
/* 수업노트: 줄 목록은 강사 노트 쪽(uj · us)의 section.day에서 읽어 옴 → 노트에 수업을 더하면 여기도 저절로 늘어남 */
const WHO=[['uj','이진희','기초반','#8a63ed'],['us','이수민','선행반','#18a6a1']],LS=new Map();let who=WHO.find(w=>w[0]===store.get('sup-who',''))?.[0]||'uj';
const lsOf=f=>LS.get(f)||LS.set(f,fetch(f).then(r=>r.ok?r.text():Promise.reject()).then(t=>[...new DOMParser().parseFromString(t,'text/html').querySelectorAll('section.day[id]')].map(s=>{const h=s.querySelector('h2'),m=h.querySelector('small')?.textContent.trim()||'';h.querySelectorAll('small,a').forEach(x=>x.remove());return {id:s.id,name:h.textContent.trim(),sub:m,n:s.querySelectorAll('details').length,star:[...s.querySelectorAll('.t')].filter(x=>x.textContent.includes('⭐')).length};}))).get(f);
async function lessons(){
  const [id,,,c]=WHO.find(w=>w[0]===who),u=UNITS.find(x=>x.id===id),k=rounds()[id]||{};
  $('lsWho').innerHTML=WHO.map(w=>`<button class="univ-filter ${w[0]===who?'active':''}" data-who="${w[0]}">${w[1]} · ${w[2]}</button>`).join('');
  let l;try{l=await lsOf(u.file);}catch{LS.delete(u.file);l=[];}if(who!==id)return;const days=/^\d+\/\d+$/.test(l[0]?.name),r=days?[...l].reverse():l;
  $('lsBody').innerHTML=`<div class="unit-list" style="--accent:${c};--soft-accent:${soft(c)}"><article class="card unit-row ls-top" data-unit="${id}"><a class="cover" href="${u.file}" aria-label="${esc(u.name)}"></a><div class="unit-main"><h4>${days?'다음 시간 시작점':'노트 전체 보기'}</h4><p>${esc(days?'미리 볼 것 · 숙제 · 강사가 여러 번 강조한 말':u.gist)}</p></div><span class="rnd" role="group" aria-label="복습 회차">${[1,2,3].map(i=>`<button type="button" data-round="${i}" aria-pressed="${!!k[i]}" title="${i}회">${i}</button>`).join('')}</span></article>
  ${r.map((x,i)=>{const p=x.sub.split(' · '),a=days&&p[0].length===1?p.shift():'';return `<article class="card unit-row ls-row"><a class="cover" href="${u.file}#${x.id}" aria-label="${esc(x.name)}"></a><div class="ls-day${days?'':' no'}"><b>${days?esc(x.name):i+1}</b>${a?`<span>${esc(a)}요일</span>`:''}</div><div class="unit-main"><h4>${esc(days?p.join(' · '):x.name)}</h4>${days?'':`<p>${esc(p.join(' · '))}</p>`}</div><div class="ls-n">${x.star?`<b>⭐ ${x.star}</b>`:''}<span>${x.n}줄</span></div></article>`;}).join('')}</div>`;
}
function toc(){
  const r=rounds(),weak=new Map(),all=new Map(),did=new Map();for(const w of M.weak)weak.set(w.to.file,(weak.get(w.to.file)||0)+w.miss);
  for(const x of M.meta)if(x[2])all.set(x[2],(all.get(x[2])||0)+1);for(const x of M.g)if(x.to)did.set(x.to.file,(did.get(x.to.file)||0)+1);
  $('tocGroups').innerHTML=Object.keys(GN).map(g=>{const l=UNITS.filter(u=>u.g===g);return `<section class="unit-group"><div class="section-title"><h3>${GN[g]}</h3><span>${GROUP_NOTE[g]||l.length+'장'}</span></div><div class="unit-list">${l.map(u=>{const tot=all.get(u.file)||0,n=did.get(u.file)||0,k=r[u.id]||{},w=weak.get(u.file);
    return `<article class="card unit-row${k[1]?' done':''}" data-unit="${esc(u.id)}" style="--accent:${GC[g]};--soft-accent:${soft(GC[g])}"><a class="cover" href="${esc(u.file)}" aria-label="${esc(u.name)}"></a><div class="subject-icon">${u.no}</div>
    <div class="unit-main"><h4>${esc(u.name)}${w?`<span class="bad">막힘 ${w}</span>`:''}</h4><p><span class="tag ${u.tag}">${{t:'강사 반영',x:'튜터 보강'}[u.tag]||'교재 기준'}</span>${esc(u.pages)} · ${esc(u.gist)}</p></div>
    ${tot?`<div class="unit-exam"><span>기출 <b>${n}</b> / ${tot}</span><div class="subject-bar"><i data-w="${pct(n,tot)}"></i></div></div>`:''}
    <div class="unit-links">${TREE[u.id]?`<a href="tree.html#${TREE[u.id]}">가지표</a>`:''}${ESS[u.id]?`<a href="ex.html#${ESS[u.id]}">액기스</a>`:''}${u.extra?`<a href="${esc(A(u.extra[1]))}">연습판</a>`:''}</div>
    <span class="rnd" role="group" aria-label="복습 회차">${[1,2,3].map(i=>`<button type="button" data-round="${i}" aria-pressed="${!!k[i]}" title="${i}회">${i}</button>`).join('')}</span></article>`;}).join('')}</div></section>`;}).join('');
  track($$('#tocGroups .subject-bar i'));
}
function round(b){
  const card=b.closest('[data-unit]'),id=card.dataset.unit,i=b.dataset.round,r=rounds(),k=r[id]=r[id]||{},on=!k[i];k[i]=on;if(on)k['d'+i]=new Date().toISOString();else delete k['d'+i];store.set(ROUNDS,r);
  b.setAttribute('aria-pressed',on);card.classList.toggle('done',!!k[1]);nav();
}

/* ---- 문제 한 칸: 푼 문제와 표시한 문장만 여기 들어옴 ---- */
const CI='①②③④⑤',plain=x=>x.kind==='syntax'?x.p.en:(x.p.s||x.p.c[x.p.a]).replace(/[①-⑤]\[([^\]]*)\]/g,'$1');
const stem=x=>{const p=x.p;if(x.kind==='syntax')return esc(p.en);if(p.t!=='u')return esc(plain(x));
  return esc(p.s).replace(/([①-⑤])\[([^\]]*)\]/g,(m,c,t)=>{const i=CI.indexOf(c),k=i===p.a?'good':i===x.pick?'bad':'';return `<u class="${k}">${c} ${t}</u>${i===p.a&&p.f!=null?`<em>→ ${p.f?esc(p.f):'지움'}</em>`:''}`;});};
function item(x,open){
  const g=x.kind==='grammar',p=x.p,opts=g&&p.t!=='u'?`<div class="quick-options${p.c.some(c=>c.length>26)?' one':''}">${p.c.map((o,j)=>`<div class="quick-option ${j===p.a?'good':j===x.pick&&!x.ok?'bad':''}">${CI[j]} ${esc(o)}</div>`).join('')}</div>`:'';
  const why=g?`<p>${esc(p.w)}</p>`:`<p class="ko">${esc(p.ko)}</p>${p.why.map(t=>`<p>${esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}</p>`).join('')}`;
  return `<div class="wrong ${open?'open':''}" data-item="${esc(x.id)}" style="--c:${g?'#5b7cfa':'#8a63ed'}"><button aria-expanded="${!!open}"><span class="d">${md(x.day)}</span><span class="k">${g?'문법':'구문'}</span><span class="q">${stem(x)}</span><span class="r ${x.ok?'o':x.grade==='unsure'?'u':''}">${g?x.ok?'맞음':'틀림':{unsure:'애매',unknown:'모름'}[x.grade]||'앎'}</span><span class="chev">⌄</span></button><div class="fold"><div><div class="in">${opts}${why}<div class="to">${x.to?`<a class="btn" href="${esc(x.to.href)}">한장목차 · ${esc(x.to.unit)} › ${esc(x.to.line)}</a>`:''}${p.src?`<span class="src">${esc(p.src)}</span>`:''}</div></div></div></div></div>`;
}
let more=40;
function wrongs(open){
  const F=[['all','전체',M.open],['grammar','문법',M.open.filter(x=>x.kind==='grammar')],['syntax','구문',M.open.filter(x=>x.kind==='syntax')],['fixed','고친 것',M.bad.filter(x=>x.fixed)]],l=F.find(f=>f[0]===wf)[2];
  $('wrongFilter').innerHTML=F.map(f=>`<button class="univ-filter ${f[0]===wf?'active':''}" data-wf="${f[0]}">${f[1]} ${f[2].length}</button>`).join('');
  $('wrongList').innerHTML=l.slice(0,more).map((x,i)=>item(x,open?x.id===open:!i)).join('')+(l.length>more?`<button class="btn more" data-more>${l.length-more}개 더 보기</button>`:'')||`<article class="card page-card"><div class="empty"><b>${D?wf==='fixed'?'아직 고친 것이 없어요':'틀린 것이 없어요':'아직 받은 기록이 없어요'}</b><span>${D?wf==='fixed'?'틀린 꼴을 다음에 맞히거나 막힌 문장이 앎이 되면 여기로 옮겨 와요.':'부스터에서 틀리면 여기에 저절로 모여요.':'부스터에서 「서포터」를 누르면 와요.'}</span></div></article>`;
}

/* ---- 대학 ---- */
const SCHOOL={세종대:['#E96C5C','<path d="m16 5 2.3 6.3 6.7.2-5.3 4.1 1.9 6.4-5.6-3.8-5.6 3.8 1.9-6.4L7 11.5l6.7-.2L16 5Z"/><circle cx="16" cy="16" r="3" fill="currentColor" stroke="none"/>'],단국대:['#A96F49','<path d="M9 6v20h6.2c6.8 0 10.8-3.8 10.8-10S22 6 15.2 6H9Z"/><path d="M14 11v10M14 16h8"/>'],홍익대:['#D95C8A','<path d="M6 10h20M9 10v16M23 10v16M9 17h14"/><path d="m12 6 4-2 4 2"/>'],한국외대:['#18A6A1','<circle cx="16" cy="16" r="10"/><path d="M6 16h20M16 6c3 3.2 4.2 6.6 4.2 10S19 22.8 16 26c-3-3.2-4.2-6.6-4.2-10S13 9.2 16 6Z"/><path d="M9.2 10.2h13.6M9.2 21.8h13.6"/>'],중앙대:['#4F7CFF','<path d="M23.5 9.2a9.8 9.8 0 1 0 0 13.6"/><circle cx="16" cy="16" r="3.2" fill="currentColor" stroke="none"/><path d="M24.5 12.5h3M24.5 19.5h3"/>'],경희대:['#8A63ED','<path d="M16 6c2.4 3 3 5.1 0 8-3-2.9-2.4-5 0-8Z"/><path d="M26 13c-3 .2-5.1 1.1-6 5 3.9.5 5.5-.9 6-5Z"/><path d="M22.2 25c-1.2-2.7-2.6-4.5-6.2-3.7.8 3.8 2.7 4.7 6.2 3.7Z"/><path d="M9.8 25c1.2-2.7 2.6-4.5 6.2-3.7-.8 3.8-2.7 4.7-6.2 3.7Z"/><path d="M6 13c3 .2 5.1 1.1 6 5-3.9.5-5.5-.9-6-5Z"/><circle cx="16" cy="17.2" r="2.4" fill="currentColor" stroke="none"/>'],성균관대:['#5E5AD6','<path d="M16 5 21 10 16 15 11 10 16 5Z"/><path d="M9 12 14 17 9 22 4 17 9 12Z"/><path d="M23 12 28 17 23 22 18 17 23 12Z"/><path d="M16 19 21 24 16 29 11 24 16 19Z"/>'],서강대:['#D85C72','<path d="M23.5 8.5c-1.8-2-4.4-3-7-3-4.5 0-7.5 2.2-7.5 5.2 0 7.1 14.7 2.7 14.7 10.1 0 3.4-3.1 5.7-7.7 5.7-3.2 0-6-1.1-8-3.3"/><circle cx="23.7" cy="7" r="1.8" fill="currentColor" stroke="none"/>'],국민대:['#D2A126','<path d="M16 4 26 9v7c0 6-4.2 10.5-10 12-5.8-1.5-10-6-10-12V9l10-5Z"/><path d="M11 10v12M11 16l9-6M11 16l9 6"/>'],동국대:['#E48B3D','<path d="M16 7c2.6 3 3.2 5.6 0 8.3C12.8 12.6 13.4 10 16 7Z"/><path d="M8.5 11.5c4 .6 6.1 2.3 5.8 6-3.9.5-6.1-1.3-5.8-6Z"/><path d="M23.5 11.5c-4 .6-6.1 2.3-5.8 6 3.9.5 6.1-1.3 5.8-6Z"/><path d="M7 20c3.9-.8 6.5 0 8 3.3-3.3 2.1-6 1.1-8-3.3Z"/><path d="M25 20c-3.9-.8-6.5 0-8 3.3 3.3 2.1 6 1.1 8-3.3Z"/>'],숭실대:['#4962A9','<path d="M23 8.5c-2-2-4.5-3-7.2-3-4.2 0-7.3 2.1-7.3 5.1 0 6.6 14.8 2.5 14.8 9.7 0 3.6-3.2 6.1-7.9 6.1-3.2 0-6.2-1.2-8.4-3.5"/><path d="M6 16h20" opacity=".45"/>'],건국대:['#20B56E','<path d="M5 12 16 5l11 7"/><path d="M8 12v14M24 12v14M8 26h16"/><path d="M13 12v14M13 19l8-7M13 19l8 7"/>'],한양대:['#2D9CDB','<path d="M8 7v18M24 7v18M8 16h16"/><path d="m5 7 3-3 3 3M21 7l3-3 3 3"/>']};
const GR={top:['서강대','성균관대','한양대'],middle:['중앙대','경희대','한국외대','시립대','서울시립대'],uppermid:['건국대','동국대','홍익대'],mid:['국민대','숭실대','세종대','단국대']},GL={all:'전체',top:'서성한',middle:'중경외시',uppermid:'건동홍',mid:'국숭세단',etc:'그 밖'};
const grp=n=>Object.keys(GR).find(g=>GR[g].includes(n))||'etc',tone=n=>SCHOOL[n]?.[0]||'#8d97aa';
const sym=(n,c='')=>`<span class="univ-symbol ${c}" style="--school:${tone(n)};--school-soft:${soft(tone(n))}" aria-hidden="true">${SCHOOL[n]?`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${SCHOOL[n][1]}</svg>`:`<span class="univ-letter">${esc(n[0])}</span>`}</span>`;
let schools=[];
function univs(){
  const m=new Map();for(const [h,y,f] of M.meta){if(!h)continue;const u=m.get(h)||{name:h,n:0,a:9999,b:0,units:new Map(),log:[]};u.n++;if(y){u.a=Math.min(u.a,y);u.b=Math.max(u.b,y);}const k=unitOf(f)?.name;if(k)u.units.set(k,(u.units.get(k)||0)+1);m.set(h,u);}
  for(const x of M.g)m.get(x.p.h)?.log.push(x);schools=[...m.values()].sort((a,b)=>b.n-a.n);for(const u of schools){u.units=[...u.units].sort((a,b)=>b[1]-a[1]).slice(0,7);u.years=u.b?(u.a===u.b?u.a:u.a+'–'+u.b)+'년':'';}
  if(!schools.some(u=>u.name===school))school=schools.find(u=>u.name===ui.school)?.name||schools.find(u=>u.name==='중앙대')?.name||schools[0]?.name||'';
  $('univEmpty').hidden=!!schools.length;document.querySelector('.univ-shell').hidden=!schools.length;if(schools.length){univList();univDetail(true);}
}
function univList(){
  $('univFilterRow').innerHTML=Object.keys(GL).map(g=>`<button class="univ-filter ${g===ug?'active':''}" data-ug="${g}">${GL[g]}</button>`).join('');
  $('univList').innerHTML=schools.filter(u=>ug==='all'||grp(u.name)===ug).map(u=>`<button class="univ-row ${u.name===school?'active':''}" data-school="${esc(u.name)}" style="--school:${tone(u.name)};--school-soft:${soft(tone(u.name))}">${sym(u.name)}<div class="univ-row-copy"><b>${esc(u.name)}</b><span>${[u.years,u.units[0]&&u.units[0][0]+' 가장 많음'].filter(Boolean).join(' · ')}</span></div><div class="univ-row-side"><b>${u.n}문제</b><span>${u.log.length} 풀었음</span></div></button>`).join('')||'<div class="empty small"><span>가진 기출이 없어요</span></div>';
}
function univDetail(anim){
  const u=schools.find(x=>x.name===school),h=$('univHeroCard'),p=pct(u.log.length,u.n),ok=u.log.filter(x=>x.ok).length,mx=u.units[0]?.[1]||1,c=tone(school);
  for(const e of [h,$('univSubjectList'),$('univStyleBars')]){e.style.setProperty('--school',c);e.style.setProperty('--school-soft',soft(c));}
  $('univMark').innerHTML=sym(school,'large'+(anim?' hero-pop':''));$('univGroupLabel').textContent=GL[grp(school)];$('univName').textContent=school;$('univHeroMeta').textContent=`문법 기출 ${u.n}문제`;
  $('univDone').textContent=u.log.length+'문제';$('univRight').textContent=u.log.length?`맞음 ${ok} · 틀림 ${u.log.length-ok}`:'아직 안 풀었어요';$('univAll').textContent=u.n+'문제';$('univYears').textContent=u.years;$('univPct').textContent=p+'%';$('pathAll').textContent=u.log.length+'문제';$('pathBad').textContent=u.log.length-ok+'문제';
  const f=$('univProgressFill'),pin=document.querySelector('.univ-current-pin');f.style.width=pin.style.left='0%';raf2(()=>{f.style.width=pin.style.left=p+'%';});
  if(anim){h.classList.remove('univ-enter');void h.offsetWidth;h.classList.add('univ-enter');}
  $('univSubjectList').innerHTML=u.units.map(x=>`<div class="univ-subject-row"><div class="univ-subject-label"><b>${esc(x[0])}</b></div><div class="univ-subject-track"><i class="current" style="width:0%"></i></div><div class="univ-subject-side">${x[1]}문제</div></div>`).join('');
  $$('#univSubjectList .current').forEach((e,i)=>setTimeout(()=>e.style.width=u.units[i][1]/mx*100+'%',70+i*70));
  $('univStyleBars').innerHTML=['어휘','문법','논리','독해'].map(x=>`<div class="style-row"><span>${x}</span><div class="style-track"><i></i></div><b>–</b></div>`).join('');papers();
}
function papers(){const u=schools.find(x=>x.name===school),l=paper?u.log.filter(x=>paper==='all'||!x.ok).slice().reverse():[];$$('[data-paper]').forEach(b=>b.classList.toggle('on',b.dataset.paper===paper));$('paperList').innerHTML=!paper?'':l.map(x=>item(x)).join('')||'<div class="empty small"><span>아직 없어요</span></div>';}

/* ---- 시간표 ---- */
function planner(){
  const T=M.time;$('planEmpty').hidden=!!T;if(!T)return;const mon=M.t-wday(M.t)+weekAt*7,days=Array.from({length:7},(_,i)=>mon+i),L=days.map(blocks);
  $('weekName').textContent=`${md(mon).replace('/','월 ')}일 – ${md(mon+6).replace('/','월 ')}일`;$('weekTitle').textContent={'-1':'지난주',0:'이번 주',1:'다음 주'}[weekAt]||`${md(mon)} 주`;
  const names=new Map();for(const b of L.flat())if(b.study&&!names.has(b.name))names.set(b.name,b.hex);$('legend').innerHTML=[...names].slice(0,6).map(([n,c])=>`<span><i style="background:${c}"></i>${esc(n)}</span>`).join('');
  $('weekGrid').innerHTML=days.map((n,i)=>`<div class="week-col ${n===M.t?'active':''}"><b>${W[i]}</b><span>${md(n)}</span>${L[i].map(b=>{const r=b.study?Math.min(100,pct(doneIn(n,b),b.end-b.start)):0;return `<div class="week-block ${b.study?'study':'free'}" style="--c:${b.hex}"><small>${clock(b.start)}</small><strong>${esc(b.name)}</strong><em>${hm(b.end-b.start)}</em>${b.study?`<span class="did"><i data-w="${r}"></i></span>`:''}</div>`;}).join('')||'<small class="none">비어 있음</small>'}</div>`).join('');
  track($$('#weekGrid .did i'));
  const cls=days.flatMap((n,i)=>L[i].filter(b=>b.icon==='school'||/학원|수업|강의/.test(b.name)).map(b=>[W[i],b.name,clock(b.start)+'–'+clock(b.end)]));$('classCard').hidden=!cls.length;$('classList').innerHTML=cls.map(c=>`<div><span>${c[0]}</span><b>${esc(c[1])}</b><small>${c[2]}</small></div>`).join('');
  $('pva').innerHTML=days.map((n,i)=>{const p=planOf(n),d=timeOf(n);return `<div><span>${W[i]}</span><b>${p?hm(p):'계획 없음'} → ${n>M.t?'–':hm(d)}</b><i style="--p:${Math.min(100,p?pct(d,p):d?100:0)}%"></i></div>`;}).join('');
}

/* ---- 복습노트: 어제 만난 것을 문제로 먼저 떠올리고(고르면 맞든 틀리든 정답과 기준을 보이고, 「다음」을 눌러야 넘어감), 다 풀면 필기노트로 바뀜. 글 = 아침에 AI가 씀(D.n).
   고른 답은 이 브라우저(sup-note)에 두고, 부스터가 서버에 적었다고 할 때까지 sup-marks에 모아 둠(부스터가 닫혀 있어도 안 잃음) ---- */
const NOTE='sup-note',MARKS='sup-marks',FROM={miss:['틀렸던 것','--nMiss'],ask:['물어본 것','--c3t'],lec:['수업에서 짚은 것','--nLec'],add:['내가 추가한 것','--c2t'],again:['며칠 전 틀린 것','--gdFg']};
let from='',resume=false,run=null,open=new Set();   // run = 지금 푸는 한 바퀴 {ids, at, pick:{칸:답}, some 틀린 것만, first 첫 바퀴} · 없으면 필기노트
function readNote(){
  const n=D?.n,s=v=>typeof v==='string'&&v.trim();M.note=null;if(!n||!(n.id>0)||!Array.isArray(n.items)||!/^\d{4}-\d\d-\d\d$/.test(n.day))return;
  const items=n.items.map((x,i)=>x&&s(x.h)&&s(x.k)?{...x,i,q:s(x.q)&&Array.isArray(x.o)&&x.o.length>1&&x.o[x.a]!==undefined?x.q:''}:null).filter(Boolean);if(!items.length)return;
  let st=store.get(NOTE,null);if(st?.id!==n.id)st={id:n.id,seen:false,m:[]};
  const all=new Map();for(const [i,p,at] of [...(Array.isArray(n.marks)?n.marks:[]),...st.m])all.set(i+' '+Date.parse(at),[i,p,at]);
  st.m=[...all.values()].sort((a,b)=>Date.parse(a[2])-Date.parse(b[2]));
  const old=M.t-dayNo(Date.parse(n.at));   // 길라잡이 글과 같음: 오늘 쓴 것, 아침 7시 전까지는 어제 쓴 것도
  M.note={id:n.id,day:noOf(n.day),items,qs:items.filter(x=>x.q),st,now:old===0||old===1&&(now()+KST)%DAY<7*36e5};
}
const itemOf=i=>M.note.items.find(x=>x.i===i),pickOf=i=>M.note.st.m.findLast(x=>x[0]===i)?.[1],leftQ=()=>M.note.qs.filter(x=>pickOf(x.i)===undefined),badQ=()=>M.note.qs.filter(x=>pickOf(x.i)!==undefined&&pickOf(x.i)!==x.a);
const keepNote=()=>store.set(NOTE,M.note.st);
/* 홈: 오늘 순서에는 단어 다음 · 문법 앞에 한 줄, 「지금 보러 가기」 옆 버튼은 문제를 다 풀 때까지(문제가 없는 노트는 열어 볼 때까지) */
function noteHome(rows){
  const n=M.note,b=$('gdNote'),left=n?leftQ().length:0,todo=!!n?.now&&(n.qs.length?left>0:!n.st.seen);b.hidden=!todo;
  if(todo)b.firstElementChild.textContent=`${ago(n.day)} 복습노트${left&&left<n.qs.length?` · ${left}문제 남음`:''}`;
  if(!n?.now)return;const s=rows.findIndex(r=>r[0]==='stuck');if(s>=0)rows.splice(s,1);
  const w=rows.findIndex(r=>!/word/.test(r[0])),x=n.qs[0]||n.items[0];
  rows.splice(w<0?rows.length:w,0,['stuck note'+(todo?'':' done'),'<button type="button" data-go="notes" data-rest',x.h,todo?'문법 시작 전에 어제 것부터':n.qs.length?'다 풀었어요':'다 봤어요',todo&&left?left+'문제':'','button']);
}
function sendMarks(){const q=store.get(MARKS,[]);if(q.length&&window.LIVE?.on()){window.LIVE.marks();return;}if(q.length&&window.opener)try{window.opener.postMessage({sup:'marks',marks:q.slice(0,200)},'*');}catch{}}
addEventListener('sup-data',sendMarks);
addEventListener('message',e=>{
  if(!window.opener||e.source!==window.opener||!/^(null|file:\/\/|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/.test(e.origin)||e.data?.sup!=='marked'||!Array.isArray(e.data.marks))return;
  const ok=new Set(e.data.marks.map(x=>x.join(' ')));store.set(MARKS,store.get(MARKS,[]).filter(x=>!ok.has(x.join(' '))));
});
const noteOpen=()=>{run=null;open=new Set(badQ().map(x=>x.i));if(!M.note.st.seen){M.note.st.seen=true;keepNote();}};
const noteRun=(l,some)=>{open.clear();run={id:M.note.id,ids:l.map(x=>x.i),at:0,pick:{},some};};
function noteEnter(){
  const n=M.note,left=leftQ();
  if(!left.length||n.st.seen&&!resume)noteOpen();
  else{noteRun(n.qs);run.first=true;for(const x of n.qs)if(pickOf(x.i)!==undefined)run.pick[x.i]=pickOf(x.i);run.at=run.ids.indexOf(left[0].i);}
  resume=false;
}
const chev='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function noteQuiz(){
  const x=itemOf(run.ids[run.at]),g=run.pick[x.i],d=g!==undefined,no=d&&g!==x.a,last=run.ids.every(i=>run.pick[i]!==undefined);
  return `<section class="rn-quiz"><div class="rn-top"><b>${run.some?'틀린 것만 다시 ':''}${run.at+1} / ${run.ids.length}</b><div class="rn-segs">${run.ids.map((i,k)=>`<i class="${run.pick[i]!==undefined?run.pick[i]===itemOf(i).a?'ok':'no':k===run.at?'now':''}"></i>`).join('')}</div></div>
  <div class="rn-one"><div><h2 class="rn-q" tabindex="-1" lang="en">${esc(x.q).replace(/_{2,}(?:\s*([.,!?;:]))?/g,(m,c='')=>`<span class="gap"><u></u>${c}</span>`)}</h2>${x.ask?`<p class="rn-ask">${esc(x.ask)}</p>`:''}</div>
  <div class="rn-ops">${x.o.map((o,j)=>`<button type="button" class="rn-op ${d?j===x.a?'ok':j===g?'no':'':''}" data-rn="pick" data-j="${j}" ${d?'disabled':''}><kbd>${j+1}</kbd><span>${esc(o)}</span>${d&&j===x.a?'<em>정답</em>':d&&j===g?'<em>내 답</em>':''}</button>`).join('')}</div></div>
  <div class="rn-foot"><div class="rn-why" role="status">${d?`<b class="${no?'no':'ok'}">${no?'틀림':'맞음'}</b><p>정답 <strong lang="en">${esc(x.o[x.a])}</strong></p><p>${esc(x.k)}</p>`:''}</div>${d?`<button type="button" class="rn-btn main" data-rn="next">${last?'필기노트 보기':'다음'}</button>`:'<button type="button" class="rn-btn quiet" data-rn="early">여기까지 풀고 노트 보기</button>'}</div></section>`;
}
function noteRow(x){
  const g=pickOf(x.i),d=x.q&&g!==undefined,no=d&&g!==x.a,to=placeOf(x.toc),o=open.has(x.i);
  return `<div class="rn-row${o?' open':''}"><button type="button" data-rn="row" data-i="${x.i}" aria-expanded="${o}"><span>${esc(x.h)}</span>${!x.q?'':!d?'<em>안 풂</em>':no?'<em class="no">틀림</em>':'<em class="ok">맞음</em>'}${chev}</button><div class="rn-fold"><div>${no?`<p class="mine">내가 고른 답 ${esc(x.o[g]??'')} → ${esc(x.o[x.a])}</p>`:''}<p>${esc(x.k)}</p>${x.e?`<p class="en" lang="en">${esc(x.e)}</p>`:''}${to?`<p><a class="to" href="${esc(to.href)}">${esc(to.line===to.unit?to.unit:to.unit+' › '+to.line)} 보기</a></p>`:''}</div></div></div>`;
}
function noteBook(){
  const n=M.note,left=leftQ().length,bad=badQ(),did=n.qs.length-left,b=(k,t,c='')=>`<button type="button" class="rn-btn ${c}" data-rn="${k}">${t}</button>`;
  const sec=(name,c,l,w)=>l.length?`<section class="rn-sec${w?' wide':''}" style="--c:var(${c})"><h3>${name} <span>${l.length}</span></h3>${l.map(noteRow).join('')}</section>`:'';
  return `<header class="rn-head"><div><h2 tabindex="-1">필기노트</h2><p>${!n.qs.length?`${n.items.length}개 정리했어요`:did?`${n.qs.length}문제 중 ${did}개 풀고 ${did-bad.length}개 맞음`:'문제는 아직 안 풀었어요'}${bad.length?' · 틀린 것은 열어 뒀어요':''}</p></div><div class="rn-bar">${left?b('rest',did?`남은 ${left}문제 풀기`:`${left}문제 풀기`,'main'):''}${b('all',open.size===n.items.length?'다 닫기':'다 열기')}${did?b('again','다시 풀기'):''}${bad.length?b('wrong','틀린 것만 다시 '+bad.length,'red'):''}</div></header>
  <div class="rn-secs">${sec('다시 볼 것','--gdXt',bad,1)}${Object.entries(FROM).map(([k,[name,c]])=>sec(name,c,n.items.filter(x=>x.from===k&&!bad.includes(x)))).join('')}</div>`;
}
function notes(){
  if(!M.note){run=null;notes.h='';$('notes').innerHTML=`<div class="empty"><b>아직 노트가 없어요</b><span>${D?'물어본 것이나 틀린 것이 있으면 다음 날 아침 여기에 나와요':'부스터에서 서포터를 열면 받아 와요'}</span></div>`;return;}
  if(from!=='notes'||run&&run.id!==M.note.id||notes.id!==M.note.id||run?.first&&run.ids.some(i=>run.pick[i]===undefined&&pickOf(i)!==undefined))noteEnter();notes.id=M.note.id;
  if(run?.first)for(const x of M.note.qs)if(!run.ids.includes(x.i))run.ids.push(x.i);   // 푸는 사이에 문제가 추가됨
  const h=run?noteQuiz():noteBook();if(h!==notes.h)$('notes').innerHTML=notes.h=h;   // 같은 화면이면 그대로(누르던 자리가 안 풀리게)
}
const noteDraw=()=>{if(cur!=='notes')return;from='notes';notes();$('notes').querySelector('h2')?.focus({preventScroll:true});scrollTo({top:0,behavior:'instant'});};
function noteNext(){if(!run)return;const i=run.ids.findIndex((x,k)=>k>run.at&&run.pick[x]===undefined),j=i<0?run.ids.findIndex(x=>run.pick[x]===undefined):i;if(j<0)noteOpen();else run.at=j;noteDraw();}
function notePick(j){
  const x=run&&itemOf(run.ids[run.at]);if(!x||run.pick[x.i]!==undefined||x.o[j]===undefined)return;
  const at=new Date(now()).toISOString();run.pick[x.i]=j;M.note.st.m.push([x.i,j,at]);keepNote();store.set(MARKS,[...store.get(MARKS,[]),[x.nid||M.note.id,x.ni??x.i,j,at]].slice(-500));sendMarks();
  from='notes';notes();$('notes').querySelector('[data-rn=next]').focus({preventScroll:true});
}
function noteClick(b){
  const k=b.dataset.rn,n=M.note;if(!n)return;
  if(k==='pick')notePick(+b.dataset.j);else if(k==='next')noteNext();else if(k==='early'){noteOpen();noteDraw();}
  else if(k==='rest'){resume=true;noteEnter();noteDraw();}else if(k==='again'){noteRun(n.qs);noteDraw();}else if(k==='wrong'){noteRun(badQ(),true);noteDraw();}
  else{const all=k==='all',o=all?open.size!==n.items.length:!open.has(+b.dataset.i);
    for(const x of all?$$('#notes .rn-row>button'):[b]){const i=+x.dataset.i;o?open.add(i):open.delete(i);x.parentElement.classList.toggle('open',o);x.setAttribute('aria-expanded',o);}
    $('notes').querySelector('[data-rn=all]').textContent=open.size===n.items.length?'다 닫기':'다 열기';}
}
/* 키: 1~4 = 답 · 스페이스(엔터) = 다음 · esc = 여기까지 풀고 노트 */
document.addEventListener('keydown',e=>{
  if(cur!=='notes'||!run||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target.closest?.('input,textarea,select')||document.querySelector('#displaySettingsModal.show,#loginModal.show'))return;
  const x=itemOf(run.ids[run.at]),done=x&&run.pick[x.i]!==undefined,btn=e.target.closest?.('button,a');
  if(/^[1-4]$/.test(e.key)){e.preventDefault();notePick(+e.key-1);}
  else if(e.key==='Escape'){e.preventDefault();noteOpen();noteDraw();}
  else if(e.key===' '&&(done||!btn)||e.key==='Enter'&&done&&(!btn||btn.dataset.rn==='next')){e.preventDefault();if(done&&!e.repeat)noteNext();}
});

/* ---- 오가기: 주소의 #이름이 화면. 뒤로 가기가 그대로 먹음 ---- */
const VIEWS={overview(){overview();fillOverview();},subjectDetail:detail,toc,notes,lessons,wrongs:()=>wrongs(),reading(){},universities:univs,planner};
const hashOf=()=>cur==='overview'?'':cur==='subjectDetail'?'#'+(det==='toc'?'toc-progress':det):'#'+cur;
function show(id,top=true){
  from=cur;cur=id;if(id!=='overview')away=true;$$('.view').forEach(v=>v.classList.toggle('active',v.id===id));const n=id==='subjectDetail'?'overview':id;$$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===n));
  const [eye,title]=TITLE[id]();$('topEye').textContent=eye;$('topTitle').textContent=title;document.title=id==='overview'?'SUPPORTER':'서포터 - '+title;LOOK(ui,id==='toc'||id==='lessons');$('weekBar').hidden=id!=='overview'||!M.time||!ui.studyTime;
  VIEWS[id]();if(top)scrollTo({top:0,behavior:'instant'});
}
/* 막대가 차는 움직임 = 메뉴를 눌렀을 때와 새로고침(새로 엶)에만. 다른 탭에 갔다 와서 기록이 새로 오거나 뒤로 왔을 때는 바로 그 값으로(still) */
let playing=0;const play=()=>{playing=performance.now()+1500;};
function still(f){const m=ui.motion,b=document.body;ui.motion=false;b.classList.add('still');try{f();}finally{ui.motion=m;void b.offsetWidth;b.classList.remove('still');}}
function go(id){play();const was=hashOf();if(id==='planner'&&cur!=='planner')weekAt=0;show(id);if(hashOf()!==was)history.pushState(null,'',hashOf()||location.pathname+location.search);}
function route(top){const h=location.hash.slice(1);if(['grammar','syntax','toc-progress'].includes(h)){det=h==='toc-progress'?'toc':h;return show('subjectDetail',top);}show(VIEWS[h]&&h!=='subjectDetail'?h:'overview',top);}
function nav(){const n=M.open.length;$('nav').innerHTML=NAV.map(x=>`<button data-view="${x[0]}" class="${x[0]===(cur==='subjectDetail'?'overview':cur)?'active':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor">${x[2]}</svg><span>${x[1]}</span>${x[0]==='wrongs'&&n?`<i>${n}</i>`:''}</button>`).join('');}
function applyUi(){
  LOOK(ui,cur==='toc'||cur==='lessons');document.body.classList.toggle('motion-off',!ui.motion);document.body.dataset.motion=ui.level;
  $$('[data-need],[data-feature]').forEach(e=>e.hidden=e.dataset.need==='data'&&!D||e.dataset.need==='time'&&!M.time||!!e.dataset.feature&&!ui[e.dataset.feature]);
  document.querySelector('.today-live-grid').style.gridTemplateColumns=ui.planner&&ui.studyTime?'':'1fr';heroFit();$('weekBar').hidden=cur!=='overview'||!M.time||!ui.studyTime;
}
function got(){const at=store.get('sup-data',null)?.at||D?.at;if(!at)return;const t=Date.parse(at),k=new Date(t+KST).toISOString();$('gotAt').textContent='저장됨 '+(dayNo(t)===today()?'':md(dayNo(t))+' ')+k.slice(11,16)+(window.LIVE?.failed()?' · 새로 못 받음':'');}
function refresh(top){read();nav();got();applyUi();route(top);}

document.addEventListener('click',e=>{
  const b=e.target.closest('button'),d=b?.dataset;
  if(b?.dataset.round)return round(b);
  if(e.target.closest('a'))return;
  if(!b){const c=e.target.closest('[data-key]');if(c){const k=c.dataset.key;if(k==='reading')return go('reading');if(k==='logic')return toast('논리는 자료가 오면 열려요');det=k;return go('subjectDetail');}
    if(e.target.id==='displaySettingsModal')e.target.classList.remove('show');return;}
  const w=b.parentElement;
  if(w.matches('.wrong')){const o=!w.classList.contains('open');w.parentElement.querySelectorAll('.wrong.open').forEach(x=>{x.classList.remove('open');x.firstElementChild.setAttribute('aria-expanded','false');});w.classList.toggle('open',o);b.setAttribute('aria-expanded',o);}
  else if(d.view)go(d.view);else if(d.who){who=d.who;store.set('sup-who',who);lessons();}else if(d.go){resume='rest' in d;go(d.go);}else if(d.rn)noteClick(b);else if(d.bad){wf=d.bad;more=40;go('wrongs');if(d.id)wrongs(d.id);}else if(d.wf){wf=d.wf;more=40;wrongs();}else if('more' in d){more+=60;wrongs();}
  else if(d.ug){ug=d.ug;univList();}else if(d.school){school=ui.school=d.school;store.set('sup-ui',ui);paper='';const y=$('univList').scrollTop;univList();$('univList').scrollTop=y;univDetail(true);}else if(d.paper){paper=paper===d.paper?'':d.paper;papers();}
  else if(d.week){weekAt+=+d.week;planner();}else if(d.toast)toast(d.toast);else if('close' in d)$('displaySettingsModal').classList.remove('show');
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('displaySettingsModal').classList.remove('show');if((e.key==='Enter'||e.key===' ')&&e.target.dataset?.key){e.preventDefault();e.target.click();}});
$('metricTargetBtn').onclick=compare;
$('overallTargetToggle').onclick=()=>{const b=$('overallTargetToggle'),o=$('overallTargetShell').classList.toggle('open');b.classList.toggle('open',o);b.firstElementChild.textContent=o?'전체 단계 접기':'전체 단계 보기';};
$('displaySettingsBtn').onclick=()=>{$('tocDarkToggle').checked=ui.tocDark;$('restDarkToggle').checked=ui.restDark;$('motionEnabledToggle').checked=ui.motion;$('motionIntensitySelect').value=ui.level;$$('[data-feature-toggle]').forEach(x=>x.checked=ui[x.dataset.featureToggle]);$('displaySettingsModal').classList.add('show');};
$('saveDisplaySettings').onclick=()=>{ui.tocDark=$('tocDarkToggle').checked;ui.restDark=$('restDarkToggle').checked;$$('[data-feature-toggle]').forEach(x=>ui[x.dataset.featureToggle]=x.checked);ui.motion=$('motionEnabledToggle').checked;ui.level=$('motionIntensitySelect').value;store.set('sup-ui',ui);applyUi();$('displaySettingsModal').classList.remove('show');toast('화면 설정을 바꿨어요');};
$('mnav').innerHTML=NAV.map(n=>`<button data-view="${n[0]}">${n[1]}</button>`).join('');
addEventListener('popstate',()=>still(()=>route(false)));
/* 기록이 새로 왔을 때(find.js가 알림): 보던 자리에서 숫자만 새로 */
{let later=0;const redraw=()=>{const y=scrollY,open=document.querySelector('#'+cur+' .wrong.open')?.dataset.item,first=!D;read();nav();got();applyUi();if(first){play();show(cur,false);}else still(()=>show(cur,false));if(cur==='wrongs'&&open)wrongs(open);scrollTo({top:y,behavior:'instant'});};
addEventListener('sup-data',()=>{clearTimeout(later);const wait=D?playing-performance.now():0;if(wait>0)later=setTimeout(redraw,wait);else redraw();});}
{let day=today();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&day!==today()){day=today();read();nav();got();applyUi();still(()=>route(false));}});}
/* 장에서 「← 목차」로 돌아오면 홈이 아니라 한장목차 */
if(!location.hash&&performance.getEntriesByType('navigation')[0]?.type==='navigate'){let from='';try{const u=new URL(document.referrer);if(u.origin===location.origin)from=u.pathname.split('/').pop();}catch{}if(/^(?:u\w+|tree|ex)\.html$/.test(from))history.replaceState(null,'',/^u[js]\./.test(from)?'#lessons':'#toc');}
if(performance.getEntriesByType('navigation')[0]?.type==='back_forward'){read();nav();got();applyUi();still(()=>route(false));}else{play();refresh(false);}
return {go,num:numOf,got,toast};
})();
