/* 한 장 목차 검색 — 목차(index)와 각 장이 같이 쓰는 파일.
   #q=<칸 › (소제목) › 줄> : 글자로 그 줄을 찾아감(구문 예문 페이지의 버튼). 줄이 늘어도 글자만 같으면 맞게 감.
   units(doc): 검색 단위(줄)를 문서 순서대로. 링크 #s-<번호>는 이 순서의 번호라서, 두 쪽이 같은 함수를 써야 함. */
(function(){
  var SEL='.frame .fh,.frame h3,.frame li,.frame tr,.frame p,.band .r,.board li,.board tr,.signals li';
  function units(doc){
    var m=doc.querySelector('main')||doc.body, a;
    if(m.querySelector('.frame')) a=m.querySelectorAll(SEL);
    else a=m.querySelectorAll('details').length&&!m.querySelector('article')?m.querySelectorAll('details'):m.querySelectorAll('article');
    return [].filter.call(a,function(e){return !e.classList.contains('vexrow')&&!(e.closest&&e.closest('.vexrow,.vex'));});
  }
  /* 글자로 줄 찾기: path = [칸, (소제목…), 줄]. 못 찾으면 칸, 그것도 없으면 null. */
  function locate(doc, units, path){
    var N=function(s){return (s||'').replace(/[\s▸▾]+/g,'').toLowerCase();};
    var T=function(e){var c=e.cloneNode(true);[].forEach.call(c.querySelectorAll('.h,.tg,.fold'),function(x){x.remove();});return N(c.textContent);};
    var own=function(e){var c=e.cloneNode(true);[].forEach.call(c.querySelectorAll('.h,.tg,.fold,li,tr,ul,ol,table'),function(x){x.remove();});return N(c.textContent);};
    if(!path.length) return null;
    var frames=[].slice.call(doc.querySelectorAll('.frame')), k=N(path[0]), fr=null;
    frames.forEach(function(f){var n=f.querySelector('.name');if(!fr&&n&&N(n.textContent)===k)fr=f;});
    if(!fr) frames.forEach(function(f){var n=f.querySelector('.name');if(!fr&&n&&(N(n.textContent).indexOf(k)===0||k.indexOf(N(n.textContent))===0))fr=f;});
    if(path.length===1) return fr?{el:fr.querySelector('.fh')||fr,how:'칸'}:null;
    var pool=units.filter(function(e){return fr?fr.contains(e):true;});
    var mids=path.slice(1,-1).map(N), L=N(path[path.length-1]);
    // 소제목 구역: h3가 나오면 그 뒤 줄들은 그 소제목 아래
    var cur='', sec=pool.map(function(e){ if(e.tagName==='H3') cur=own(e); if(e.classList&&e.classList.contains('fh')) cur=''; return cur; });
    var best=null,bs=0;
    var V=function(e,drop){var c=e.cloneNode(true);[].forEach.call(c.querySelectorAll(drop),function(x){x.remove();});return N(c.textContent);};
    pool.forEach(function(e,i){
      var s=0;
      [T(e),own(e),V(e,'.h,.tg,.fold,small'),V(e,'.h,.tg,.fold,small,li,tr,ul,ol,table,.ex,.note')].forEach(function(o){
        var x=0; if(o===L) x=100; else if(o.indexOf(L)===0) x=80; else if(L.length>=4&&o.indexOf(L)>=0) x=55; else if(o.length>=6&&L.indexOf(o)===0) x=40;
        if(x>s) s=x; });
      if(s<60&&e.tagName==='TR'&&[].some.call(e.children,function(c){return T(c)===L;})) s=60;   // 표의 한 칸이 딱 그 글자(「to V」처럼 짧아도)
      if(!s) return;
      if(mids.length){ var m=mids[mids.length-1]; if(sec[i]&&(sec[i]===m||sec[i].indexOf(m)===0||m.indexOf(sec[i])===0)) s+=15; else if(e.tagName==='H3'&&(o===m)) s+=5; }
      if(e.tagName==='LI'||e.tagName==='TR') s+=3;
      if(s>bs){bs=s;best=e;}
    });
    if(best) return {el:best,how:bs>=95?'줄':bs>=75?'줄(앞부분)':'줄(일부)',score:bs};
    // 뒤에 단 보기만 바뀐 줄(「비교급 강조 : much · …」): 「 : 」 앞 이름으로 한 번 더
    var cut=path[path.length-1].split(' : ');
    if(cut.length>1&&N(cut[0]).length>=4){ var again=locate(doc,units,path.slice(0,-1).concat(cut[0])); if(again&&again.score) return again; }
    if(mids.length){ var h=null; pool.forEach(function(e){ if(!h&&e.tagName==='H3'&&(own(e)===mids[mids.length-1]||own(e).indexOf(mids[mids.length-1])===0)) h=e; }); if(h) return {el:h,how:'소제목'}; }
    return fr?{el:fr.querySelector('.fh')||fr,how:'칸'}:null;
  }
  window.FIND={units:units,locate:locate};
  function go(){
    var h=/^#s-(\d+)$/.exec(location.hash), q=/^#q=(.+)$/.exec(location.hash), el=null;
    if(h) el=units(document)[+h[1]];
    else if(q){ var p=q[1]; try{p=decodeURIComponent(p);}catch(e){} var r=locate(document,units(document),p.split(' \u203a ')); el=r&&r.el; }
    if(!el) return;
    for(var d=el.closest('details');d;d=d.parentElement&&d.parentElement.closest('details')) d.open=true;
    if(el.classList.contains('fx')) el.classList.add('open');
    el.style.outline='3px solid #f59e0b'; el.style.outlineOffset='3px'; el.style.background='rgba(245,158,11,.14)';
    setTimeout(function(){el.scrollIntoView({block:'center'});},80);
    setTimeout(function(){el.style.outline=el.style.outlineOffset=el.style.background='';},5000);
  }
  /* 이 탭에서 목차 안을 돌아다닌 길을 적어 둠(sessionStorage). 앞에 본 쪽이 있으면 true. */
  var seen=(function(){
    try{
      var K='hj-nav', s=JSON.parse(sessionStorage.getItem(K)||'null'), here=location.pathname.split('/').pop()||'index.html';
      var t=((performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{}).type;
      if(!s||!s.st||history.length<s.base) s={base:history.length,st:[]};
      var i=s.st.lastIndexOf(here), top=s.st[s.st.length-1];
      if(t==='back_forward'&&i>=0) s.st.length=i+1; else if(top!==here) s.st.push(here);
      sessionStorage.setItem(K,JSON.stringify(s));
      return s.st.length>1;
    }catch(e){ return history.length>1; }
  })();
  /* 부스터에서 연 탭이면 공부 기록을 받아 둠(이 브라우저의 localStorage 'sup-data' 한 벌 · 저장소나 서버에는 안 감). 연 창이 보낸 것, 그것도 부스터가 있는 자리(내 컴퓨터의 파일)일 때만 받음. */
  (function(){
    var up=window.opener; if(!up) return;
    /* kit = 로그인에 쓰는 한 벌(서버 주소 · 이메일 · 기출 글). 가진 것의 도장을 같이 보내 바뀌었을 때만 받음 */
    var have=function(){ try{ return (JSON.parse(localStorage.getItem('sup-kit')||'null')||{}).id||''; }catch(e){ return ''; } };
    var ask=function(){ if(!document.hidden) try{ up.postMessage({sup:'hello',kit:have()},'*'); }catch(e){} };
    addEventListener('message',function(e){
      if(e.source!==up||!/^(null|file:\/\/|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/.test(e.origin)) return;
      var d=e.data; if(!d||d.sup!=='data'||!d.data||d.data.v!==1) return;
      try{ if(d.kit&&d.kit.v===1) localStorage.setItem('sup-kit',JSON.stringify(d.kit)); }catch(x){}
      /* 로그인해 있으면 서버 기록이 기준(live.js): 부스터 것은 옆에 두기만 */
      try{ if(localStorage.getItem('sup-auth')){ localStorage.setItem('sup-boost',JSON.stringify(d.data)); dispatchEvent(new Event('sup-boost')); return; } }catch(x){}
      /* a = AI가 쓴 길라잡이 글. 부스터가 아직 안 읽었으면(undefined) 받아 둔 것을 그대로 */
      try{ if(d.data.a===undefined) d.data.a=(JSON.parse(localStorage.getItem('sup-data')||'null')||{}).a||null; }catch(x){}
      /* n = AI가 쓴 복습노트. 같은 꼴 */
      try{ if(d.data.n===undefined) d.data.n=(JSON.parse(localStorage.getItem('sup-data')||'null')||{}).n||null; }catch(x){}
      try{ localStorage.setItem('sup-data',JSON.stringify(d.data)); }catch(x){ return; }
      dispatchEvent(new Event('sup-data')); dispatchEvent(new Event('sup-boost'));
    });
    document.addEventListener('visibilitychange',ask); addEventListener('focus',ask); ask();
  })();
  /* 마지막에 본 자리(첫 쪽의 「이어 보기」) */
  try{ if(/\/u\w+\.html$/.test(location.pathname)) localStorage.setItem('sup-last',JSON.stringify({href:location.pathname.split('/').pop()+(/^#q=/.test(location.hash)?location.hash:''),at:Date.now()})); }catch(e){}
  /* 화면 아래에 떠 있는 뒤로 버튼(+ 맨 위 홈 버튼): 앞에 본 쪽이 있으면 방금 보던 곳으로, 처음 연 쪽이면 목차로. (목차 자신에는 없음) */
  function backBtn(){
    if(document.getElementById('findbox')||document.getElementById('fbk')) return;
    var same=seen;
    var a=document.createElement('a'); a.id='fbk'; a.href='index.html'; a.textContent=same?'\u2190 뒤로':'\u2190 목차';
    a.setAttribute('aria-label',same?'방금 보던 곳으로 돌아가기':'목차로 가기');
    a.style.cssText='position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:60;font:600 13px/1 "IBM Plex Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif;color:var(--mute,#8a94a5);background:var(--card,var(--paper,transparent));border:1px solid var(--edge,transparent);border-radius:999px;padding:9px 13px;text-decoration:none';
    if(same) a.addEventListener('click',function(e){e.preventDefault();history.back();});
    document.body.appendChild(a);
    /* 맨 위 왼쪽의 홈 버튼: 한장목차 목록으로(강사 필기노트 uj · us는 수업노트로). 옆에 빈자리가 있는 넓은 화면에서는 떠서 따라오고, 좁으면 쪽 맨 위 한 줄 */
    var h=document.createElement('a'); h.id='fhm'; var ls=/\/u[js]\.html$/.test(location.pathname); h.href='index.html#'+(ls?'lessons':'toc'); h.setAttribute('aria-label',(ls?'수업노트':'한장목차')+' 목록으로 가기');
    h.innerHTML='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11 12 4l8.500 7"/><path d="M6 9.500V20h12V9.500"/></svg>홈';
    document.body.insertBefore(h,document.body.firstChild);
    var st=document.createElement('style'); st.textContent='#fbk{opacity:.6;transition:opacity .15s}#fbk:hover,#fbk:focus-visible{opacity:1}'+
      '#fhm{display:flex;width:max-content;align-items:center;gap:5px;margin:14px 0 -8px max(14px,env(safe-area-inset-left));font:600 13px/1 "IBM Plex Sans KR",-apple-system,"Apple SD Gothic Neo",sans-serif;color:var(--mute,#8a94a5);background:var(--card,var(--paper,transparent));border:1px solid var(--edge,transparent);border-radius:999px;padding:8px 13px 8px 10px;text-decoration:none;opacity:.8;transition:opacity .15s}#fhm:hover,#fhm:focus-visible{opacity:1}'+
      '@media (min-width:1400px){#fhm{position:fixed;left:14px;top:14px;margin:0;z-index:60}}@media print{#fbk,#fhm{display:none}}'; document.head.appendChild(st);
  }
  if(document.body) backBtn(); else addEventListener('DOMContentLoaded',backBtn);
  if(document.getElementById('findbox')) return;
  addEventListener('hashchange',go);
  if(document.readyState==='complete') go(); else addEventListener('load',go);
})();
