import * as state from './state.js';
import { parseDate } from './utils.js';

function uniqueSeasons(prods){
  const set = new Set((prods||[]).map(p => p.season || state.getSeasonFromDate?.(parseDate(p.rehearsalStart)) || ''));
  return Array.from(set).filter(Boolean).sort();
}

function getPeopleMap(){
  try{ return JSON.parse(localStorage.getItem('theatrePeople')||'{}') }catch{ return {}; }
}
function countsFor(prodId, map){
  const rec = map[prodId] || { collaborators:[], actors:[] };
  return { collab: (rec.collaborators||[]).length, actors:(rec.actors||[]).length };
}

function renderList(prods){
  const wrap = document.getElementById('pp-list');
  const map = getPeopleMap();
  wrap.innerHTML = (prods||[]).map(p=>{
    const c = countsFor(p.id, map);
    const url = `people_detail.html?prod=${encodeURIComponent(p.id)}`;
    return `<div class="py-3 flex items-center gap-3">
      <div class="flex-1">
        <div class="font-semibold">${p.name} <span class="text-gray-400">(${p.code||'—'})</span></div>
        <div class="text-xs text-gray-500">Season: ${p.season||'—'}</div>
      </div>
      <a href="${url}" class="btn">Collaborators: ${c.collab}</a>
      <a href="${url}" class="btn secondary">Actors: ${c.actors}</a>
    </div>`;
  }).join('');
}

function init(){
  try{ state.loadAllData && state.loadAllData(); }catch{}
  const prods = state.getAllProductions ? state.getAllProductions() : (JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]);
  const seasons = uniqueSeasons(prods);
  const seasonSel = document.getElementById('pp-season');
  seasonSel.innerHTML = seasons.map(s=>`<option value="${s}">${s}</option>`).join('');
  const bySeason = () => {
    const s = seasonSel.value;
    const list = (prods||[]).filter(p=> (p.season||'') === s);
    renderList(list);
  };
  seasonSel.addEventListener('change', bySeason);
  bySeason();
}
document.addEventListener('DOMContentLoaded', init);

// Refresh when productions change
try{
  window.addEventListener('productions-changed', ()=> location.reload());
  window.addEventListener('storage', (e)=>{ if(e.key==='theatreGanttProductions') location.reload(); });
}catch{}
