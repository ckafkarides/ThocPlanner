import * as state from './state.js'; import { parseDate } from './utils.js';
function readContacts(){ try{ return JSON.parse(localStorage.getItem('theatreContacts')||'{}') }catch{ return {}; } }
function uniqueSeasons(prods){ const set=new Set((prods||[]).map(p=>p.season||state.getSeasonFromDate?.(parseDate(p.rehearsalStart))||'')); return Array.from(set).filter(Boolean).sort(); }
function buildRows(season){ const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]);
const contacts=readContacts(); const rows=[]; (prods||[]).filter(p=>(p.season||'')===season).forEach(p=>{
const rec=contacts[p.id]||{ performers:[], collaborators:[], files:{}, meta:{}, emergency:[] };
(rec.performers||[]).forEach((x,i)=>{ rows.push({ code:p.code||'', prod:p.name||'', type:'performer', role:x.role||'', characters:x.characters||'', name:x.name||'', surname:x.surname||'', prodId:p.id, index:i }); });
(rec.collaborators||[]).forEach((x,i)=>{ rows.push({ code:p.code||'', prod:p.name||'', type:'collaborator', role:x.role||'', characters:x.characters||'', name:x.name||'', surname:x.surname||'', prodId:p.id, index:i }); });
}); rows.sort((a,b)=>(a.code||'').localeCompare(b.code||'')||(a.prod||'').localeCompare(b.prod||'')||(a.surname||'').localeCompare(b.surname||'')||(a.name||'').localeCompare(b.name||'')); return rows; }
function rowHtml(r){ const typeLabel=r.type==='performer'?'Ερμηνευτής':'Συνεργάτης';
const leave=`absence_form.html?prod=${encodeURIComponent(r.prodId)}&type=${encodeURIComponent(r.type)}&index=${encodeURIComponent(r.index)}&name=${encodeURIComponent(r.name)}&surname=${encodeURIComponent(r.surname)}`;
const staff=`staff_report.html?prod=${encodeURIComponent(r.prodId)}&type=${encodeURIComponent(r.type)}&index=${encodeURIComponent(r.index)}&name=${encodeURIComponent(r.name)}&surname=${encodeURIComponent(r.surname)}`;
return `<tr class="border-b"><td class="px-3 py-2">${r.code}</td><td class="px-3 py-2">${r.prod}</td><td class="px-3 py-2">${r.name}</td><td class="px-3 py-2">${r.surname}</td><td class="px-3 py-2">${typeLabel}</td><td class="px-3 py-2">${[r.role,r.characters].filter(Boolean).join(' / ')}</td><td class="px-3 py-2"><a class="btn" href="${leave}">Αίτηση / Apply</a></td><td class="px-3 py-2"><a class="btn secondary" href="${staff}">Report</a></td></tr>`; }
function render(){ try{ state.loadAllData&&state.loadAllData(); }catch{} const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]);
const seasonSel=document.getElementById('col-season'); const seasons=uniqueSeasons(prods); seasonSel.innerHTML=seasons.map(s=>`<option value="${s}">${s}</option>`).join('');
const filterSel=document.getElementById('col-type'); const fill=()=>{ const season=seasonSel.value; const type=filterSel.value;
const rows=buildRows(season).filter(r=> type==='all'? True : r.type===type.slice(0,-1)); document.getElementById('col-rows').innerHTML=rows.map(rowHtml).join(''); };
seasonSel.onchange=fill; filterSel.onchange=fill; fill(); }
document.addEventListener('DOMContentLoaded', render);
