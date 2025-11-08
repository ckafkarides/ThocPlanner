import * as state from './state.js'; import { parseDate } from './utils.js';
function uniqueSeasons(prods){ const set=new Set((prods||[]).map(p=>p.season||state.getSeasonFromDate?.(parseDate(p.rehearsalStart))||'')); return Array.from(set).filter(Boolean).sort(); }
function readContacts(){ try{ return JSON.parse(localStorage.getItem('theatreContacts')||'{}') }catch{ return {}; } }
function countsFor(rec){ const perf=rec?.performers||[]; const coll=rec?.collaborators||[]; return {perfCount:perf.length, collCount:coll.length}; }
function row(p, rec){ const id=p.id; const {perfCount,collCount}=countsFor(rec); const files=rec?.files||{}; const meta=rec?.meta||{};
const perfUrl=`production_contacts_detail.html?type=performers&prod=${encodeURIComponent(id)}`;
const collUrl=`production_contacts_detail.html?type=collaborators&prod=${encodeURIComponent(id)}`;
const fileUrl=`production_contacts_files.html?prod=${encodeURIComponent(id)}`;
const metaUrl=`production_contacts_meta.html?prod=${encodeURIComponent(id)}`;
const emergUrl=`production_contacts_emergency.html?prod=${encodeURIComponent(id)}`;
return `<tr class="border-b">
<td class="px-3 py-2">${p.code||'—'}</td><td class="px-3 py-2">${p.name||'—'}</td>
<td class="px-3 py-2"><a href="${perfUrl}" class="link">${perfCount}</a></td>
<td class="px-3 py-2"><a href="${collUrl}" class="link">${collCount}</a></td>
<td class="px-3 py-2"><a href="${files.scriptUrl||'#'}" class="link" target="_blank">${files.scriptUrl?'Open':'—'}</a> <a href="${fileUrl}" class="btn secondary small">Set</a></td>
<td class="px-3 py-2"><a href="${files.detailsUrl||'#'}" class="link" target="_blank">${files.detailsUrl?'Open':'—'}</a> <a href="${fileUrl}" class="btn secondary small">Set</a></td>
<td class="px-3 py-2"><a href="${metaUrl}" class="link">${meta.runtime||'Set'}</a></td>
<td class="px-3 py-2"><a href="${metaUrl}" class="link">${(meta.intervals??'')!==''?meta.intervals:'Set'}</a></td>
<td class="px-3 py-2">${meta.recommendations?meta.recommendations:'<a class="btn secondary small" href="'+metaUrl+'">Add</a>'}</td>
<td class="px-3 py-2"><a href="${meta.paUrl||'#'}" class="link" target="_blank">${meta.paUrl?'Open':'—'}</a> <a href="${metaUrl}" class="btn secondary small">Set</a></td>
<td class="px-3 py-2">${meta.notes?meta.notes:'<a class="btn secondary small" href="'+metaUrl+'">Add</a>'}</td>
<td class="px-3 py-2"><a href="${emergUrl}" class="btn">Open</a></td></tr>`;}
function render(){ const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]);
const contacts=readContacts(); const seasonSel=document.getElementById('pc-season'); const seasons=uniqueSeasons(prods);
seasonSel.innerHTML=seasons.map(s=>`<option value="${s}">${s}</option>`).join(''); function fill(){ const s=seasonSel.value;
const list=(prods||[]).filter(p=>(p.season||'')===s); document.getElementById('pc-rows').innerHTML=list.map(p=>row(p,contacts[p.id])).join(''); }
seasonSel.onchange=fill; fill(); }
function init(){ try{ state.loadAllData&&state.loadAllData(); }catch{} render(); }
document.addEventListener('DOMContentLoaded', init);
try{ window.addEventListener('productions-changed', ()=>location.reload()); window.addEventListener('storage', e=>{ if(e.key==='theatreGanttProductions'||e.key==='theatreContacts') location.reload(); }); }catch{}
