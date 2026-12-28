/* 밝기: 한장목차(목차 · 장 · 가지표 · 액기스)와 나머지 화면을 따로. 첫 쪽 「화면 설정」이 localStorage 'sup-ui'에 적고, 모든 쪽의 머리에서 먼저 읽음. */
function LOOK(ui,toc){
  var dark=toc?ui.tocDark!==false:ui.restDark===true, m=document.querySelector('meta[name=theme-color]');
  document.documentElement.setAttribute('data-theme',dark?'dark':'light');
  if(m) m.content=dark?'#11151c':'#f5f7fb';
}
(function(){
  function set(){
    var ui={}, page=location.pathname.split('/').pop();
    try{ ui=JSON.parse(localStorage.getItem('sup-ui'))||{}; }catch(e){}
    LOOK(ui, page&&page!=='index.html'||location.hash==='#toc'||location.hash==='#lessons');
  }
  /* 첫 쪽은 새로고침하면 늘 홈. 북마크나 다른 데서 #toc로 바로 열어도 홈(장에서 「홈」 · 「← 목차」로 오면 그대로 한장목차) */
  var first=/\/(?:index\.html)?$/.test(location.pathname), how=((performance.getEntriesByType&&performance.getEntriesByType('navigation')[0])||{}).type;
  if(first&&location.hash&&(how==='reload'||how==='navigate'&&location.hash==='#toc'&&document.referrer.indexOf(location.origin+'/')!==0)){
    history.scrollRestoration='manual'; addEventListener('load',function(){ setTimeout(function(){ history.scrollRestoration='auto'; },0); });
    history.replaceState(null,'',location.pathname+location.search);
  }
  set(); addEventListener('pageshow',function(e){ if(e.persisted) set(); });
})();
