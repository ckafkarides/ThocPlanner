// src/js/book.js
import * as state from './state.js';
import { parseDate } from './utils.js';

function uniqueSeasons(prods){
  const set = new Set((prods||[]).map(p => p.season || state.getSeasonFromDate?.(parseDate(p.rehearsalStart)) || ''));
  return Array.from(set).filter(Boolean).sort();
}
function fmt(d){ if(!d) return ''; const dt=(typeof d==='string')?parseDate(d):d; if(!dt) return ''; const pad=n=>String(n).padStart(2,'0'); return `${pad(dt.getUTCDate())}/${pad(dt.getUTCMonth()+1)}/${dt.getUTCFullYear()}`; }
function renderProduction(prod){
  const titleEl=document.getElementById('pb-title'); const metaEl=document.getElementById('pb-meta'); const rowsEl=document.getElementById('pb-rows');
  if(!prod){ titleEl.textContent='—'; metaEl.innerHTML=''; rowsEl.innerHTML=''; return; }
  titleEl.textContent = `${prod.name} (${prod.code || '—'})`;
  const meta=[['Season', prod.season||'—'],['Premiere', fmt(prod.premiere)],['Rehearsals', `${fmt(prod.rehearsalStart)} → ${fmt(prod.rehearsalEnd)}`],['Tech', `${fmt(prod.techStart)} → ${fmt(prod.techEnd)}`],['Performances', `${fmt(prod.perfStart)} → ${fmt(prod.perfEnd)}`],['Duration (min)', prod.duration ?? '—'],['Actors', prod.actors ?? '—'],['Intervals', prod.intervals ?? '—'],['Age', prod.ageSuitability ?? '—']];
  metaEl.innerHTML = meta.map(([k,v])=>`<div class="bg-gray-50 rounded-xl p-3 border"><div class="text-xs text-gray-500">${k}</div><div class="font-medium">${v||'—'}</div></div>`).join('');
  const entries = Object.entries(prod.comments||{}).map(([iso,c])=>{ const dt=parseDate(iso)||new Date(iso); return {date:dt,iso,...c}; }).filter(e=>e.date).sort((a,b)=>a.date-b.date);
  rowsEl.innerHTML = entries.map(e=>`<tr class="border-b"><td class="px-3 py-2 whitespace-nowrap">${fmt(e.date)}</td><td class="px-3 py-2">${e.activity||''}</td><td class="px-3 py-2">${e.space||''}</td><td class="px-3 py-2">${e.time||''}</td><td class="px-3 py-2">${e.note||''}</td></tr>`).join('');
}
function init(){
  try { state.loadAllData && state.loadAllData(); } catch(e) {}
  const prods = state.getAllProductions ? state.getAllProductions() : (JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]'));
  const seasons = uniqueSeasons(prods); const seasonSel=document.getElementById('pb-season'); seasonSel.innerHTML = seasons.map(s=>`<option value="${s}">${s}</option>`).join('');
  const prodSel=document.getElementById('pb-production');
  function refillProd(){ const season=seasonSel.value; const list=(prods||[]).filter(p=>(p.season||'')===season); prodSel.innerHTML=list.map(p=>`<option value="${p.id}">${p.name}</option>`).join(''); renderProduction(list[0]); }
  seasonSel.addEventListener('change', refillProd);
  prodSel.addEventListener('change', ()=>{ const id=+prodSel.value; const p=(prods||[]).find(x=>x.id==id); renderProduction(p); });
  refillProd();
}
document.addEventListener('DOMContentLoaded', init);


// Auto-refresh when productions change elsewhere
try {
  window.addEventListener('productions-changed', () => location.reload());
  window.addEventListener('storage', (e) => {
    if (e.key === 'theatreGanttProductions') location.reload();
  });
} catch(e) {}
