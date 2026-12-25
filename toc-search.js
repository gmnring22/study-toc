(function(){
/* ── 검색: 처음 칠 때 각 장 파일을 읽어 줄 단위로 모음(그래서 장을 고치면 검색도 저절로 최신). 줄 번호 = find.js의 units() 순서 ── */
const NOTE = ['ut','uj','us'], SKIP = ['ux','um.html','uv.html'];
const $ = i => document.getElementById(i), fq = $('fq'), fx = $('fx'), fmsg = $('fmsg'), fres = $('fres');
const clean = s => s.replace(/\s+/g,' ').trim();
const text = (e, drop) => { const c = e.cloneNode(true); c.querySelectorAll(drop).forEach(n => n.remove()); c.querySelectorAll('.name,small,td,span.ex,span.note,p,summary,br').forEach(n => n.after(' ')); return clean(c.textContent); };
function rows(doc, file, name, num, note, ord){
  const out = []; let h = '';
  FIND.units(doc).forEach((e, i) => {
    let where = [], t, all, kind = 0;
    const sec = e.closest('.frame');
    if (e.tagName === 'DETAILS' || e.tagName === 'ARTICLE'){
      const top = e.querySelector('.t,h3'); t = clean(top ? top.textContent : ''); all = text(e, 'button'); kind = 1;
    } else {
      if (e.tagName === 'TR' && !e.querySelector('td')) return;
      if (e.classList.contains('fh')) h = '';
      if (sec && e.tagName === 'H3') h = text(e, 'small,button');
      t = text(e, 'li,tr,.ex,.note,button,.tg'); all = text(e, 'li,tr,button,.tg');
      e.querySelectorAll('[data-ex]').forEach(n => { if (n.closest('li,tr') === e || e.contains(n) && !['LI','TR'].includes(e.tagName)) all += ' ' + n.dataset.ex.replace(/\|/g,' ').replace(/&#x27;|&#39;/g,"'"); });
      if (sec){ const nm = sec.querySelector('.name'); if (nm && !e.classList.contains('fh')) where.push(clean(nm.textContent)); if (h && e.tagName !== 'H3') where.push(h); }
      else where.push(e.closest('.signals') ? '시험 신호' : e.closest('.board') ? '칠판판' : '핵심 규칙');
      if (e.tagName === 'H3' || e.classList.contains('fh')) kind = 2;
      if (e.tagName === 'P') { all = t || all; }
    }
    if (all) out.push({url: file + '#s-' + i, num, name, where, t: t || all, all, kind, note, low: !sec && !note, ord: ord * 1e4 + i});
  });
  return out;
}
let idx = null;
function load(){
  if (idx) return idx;
  const list = DATA.filter(d => !SKIP.includes(d[2])).map((d, i) => ({file: A(d[2]), name: d[1], num: SITE.num(d[2]), note: NOTE.includes(d[2]), ord: i}));
  let bad = 0;
  idx = Promise.all(list.map(p => fetch(p.file).then(r => { if (!r.ok) throw 0; return r.text(); })
    .then(h => rows(new DOMParser().parseFromString(h, 'text/html'), p.file, p.name, p.num, p.note, p.ord)).catch(() => { bad++; return []; })))
    .then(a => { const r = a.flat(); r.bad = bad; if (!r.length) idx = null; return r; });
  return idx;
}
/* 글자 사이의 점 · 물결 · 괄호 · 띄어쓰기는 무시: pp = p.p. / 가목적어 = 가 목적어 */
const esc = c => c.replace(/[\\^$.*+?()[\]{}|\/-]/g, '\\$&');
function rx(w){
  const c = [...w.replace(/[\s.~()·…+,/<>[\]"'’]/g, '')]; if (!c.length) return null;
  const lat = /[a-z]/i.test(c[0]);
  return new RegExp((lat ? '(^|[^a-z])' : '()') + '(' + c.map(esc).join("[\\s.~()·…+,/<>\\[\\]\"'’]*") + ')' + (lat && c.length < 4 ? '(?![a-z])' : ''), 'gi');
}
const hit = (r, s) => { r.lastIndex = 0; return r.test(s); };
const html = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function paintHit(s, rs){
  const on = new Array(s.length).fill(0);
  rs.forEach(r => { r.lastIndex = 0; let m; while ((m = r.exec(s))){ const a = m.index + m[1].length; for (let i = a; i < a + m[2].length; i++) on[i] = 1; if (r.lastIndex === m.index) r.lastIndex++; } });
  let o = '', k = 0; for (let i = 0; i < s.length; i++){ if (on[i] !== k){ o += k ? '</mark>' : '<mark>'; k = on[i]; } o += html(s[i]); }
  return o + (k ? '</mark>' : '');
}
function cut(s, rs, n){
  let p = -1; rs.forEach(r => { r.lastIndex = 0; const m = r.exec(s); if (m && (p < 0 || m.index < p)) p = m.index; });
  const a = Math.max(0, p - 30); return (a ? '…' : '') + s.slice(a, a + n) + (s.length > a + n ? '…' : '');
}
let more = 25, tick = 0;
async function run(){
  const q = fq.value.trim(), me = ++tick; fx.hidden = !q; $('tocGroups').hidden = !!q;
  try{ q ? sessionStorage.setItem('mokcha-q', q) : sessionStorage.removeItem('mokcha-q'); }catch(e){}
  const ws = q.split(/[\s/+,·~]+/).map(rx).filter(Boolean), ph = rx(q);
  if (!ws.length){ fmsg.hidden = true; fres.innerHTML = ''; return; }
  fmsg.hidden = false; if (!fres.children.length) fmsg.textContent = '찾는 중…';
  const all = await load(); if (me !== tick) return;
  if (!all.length){ fmsg.textContent = '장을 불러오지 못했어요. 새로고침한 뒤 다시 쳐 보세요.'; return; }
  let L = [];
  all.forEach(e => {
    const path = e.name + ' ' + e.where.join(' '), T = path + ' ' + e.t, F = T + ' ' + e.all;
    if (!ws.every(r => hit(r, F))) return;
    if (!ws.some(r => hit(r, e.all + ' ' + e.t))) return;
    const s = (hit(ph, e.t) ? 100 : ws.every(r => hit(r, e.t)) ? 70 : hit(ph, e.all) ? 55 : ws.every(r => hit(r, T)) ? 45 : 20) + (e.kind === 2 ? 12 : 0) - (e.low ? 15 : 0) - (e.note ? 25 : 0);
    L.push([s, e]);
  });
  L.sort((a, b) => b[0] - a[0] || a[1].ord - b[1].ord);
  const seen = new Set(); L = L.filter(([, e]) => { const k = e.name + '|' + e.where.join() + '|' + e.t; return seen.has(k) ? false : seen.add(k); });
  fmsg.textContent = (L.length ? L.length + '줄 찾음 · 누르면 그 줄로 가요' : '목차에 없어요. 짧게 줄이거나 다른 말로 쳐 보세요.') + (all.bad ? ' (못 읽은 장 ' + all.bad + '개)' : '');
  fres.innerHTML = L.slice(0, more).map(([, e]) => {
    const inT = ws.every(r => hit(r, e.t)), sn = inT || !ws.some(r => hit(r, e.all)) ? '' : cut(e.all.startsWith(e.t) ? e.all.slice(e.t.length).trim() : e.all, ws, 130);
    return '<li><a href="' + e.url + '"' + (e.note ? ' class="note"' : '') + '><small>' + html([e.num + ' ' + e.name].concat(e.where).join(' › ')) + '</small><span>' + paintHit(cut(e.t, ws, 150), ws) + '</span>' + (sn ? '<em>' + paintHit(sn, ws) + '</em>' : '') + '</a></li>';
  }).join('') + (L.length > more ? '<li><button type="button" class="tool" id="fmore">' + (L.length - more) + '줄 더 보기</button></li>' : '');
  const b = $('fmore'); if (b) b.onclick = () => { more += 50; run(); };
}
let wait; fq.addEventListener('input', () => { more = 25; clearTimeout(wait); wait = setTimeout(run, 120); });
fq.addEventListener('focus', load, {once: true});
fq.addEventListener('keydown', e => { if (e.isComposing) return; if (e.key === 'Enter'){ const a = fres.querySelector('a'); if (a) a.focus(); } else if (e.key === 'Escape') fx.click(); });
fx.addEventListener('click', () => { fq.value = ''; run(); fq.focus(); });
addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){ e.preventDefault(); SITE.go('toc'); fq.focus(); } });
try{ const q = sessionStorage.getItem('mokcha-q'); if (q){ fq.value = q; run(); } }catch(e){}
})();
