import * as state from './state.js';
function qs(id){ return document.getElementById(id); }
function read(){ try{ return JSON.parse(localStorage.getItem('theatreContacts')||'{}') }catch{ return {}; } }
function write(m){ try{ localStorage.setItem('theatreContacts', JSON.stringify(m)); }catch{} }
function row(item, idx){ return `<tr data-index="${idx}"><td class="px-3 py-2"><input class="input" data-f="name" value="${item.name||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="surname" value="${item.surname||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="tel" value="${item.tel||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="tel2" value="${item.tel2||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="email" value="${item.email||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="role" placeholder="actor, musician, extra / director, designer, lights..." value="${item.role||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="characters" placeholder="e.g. Hamlet" value="${item.characters||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="other" value="${item.other||''}"></td>
<td class="px-3 py-2 text-right"><button class="btn danger" data-act="del">Delete</button></td></tr>`; }
function summarize(list, type){ const buckets={Actors:0, Musicians:0, Extras:0, Other:0}; (list||[]).forEach(x=>{ const r=(x.role||'').toLowerCase();
if(r.startsWith('actor')) buckets.Actors++; else if(r.startsWith('musician')) buckets.Musicians++; else if(r.startsWith('extra')) buckets.Extras++; else buckets.Other++; });
const total=(list||[]).length; const label=type==='performers'?'Performers':'Collaborators'; return `${label} total: <strong>${total}</strong> — Actors: ${buckets.Actors}, Musicians: ${buckets.Musicians}, Extras: ${buckets.Extras}, Other: ${buckets.Other}`; }
function render(prod, type){ const m=read(); const rec=m[prod.id]||{performers:[], collaborators:[], files:{}, meta:{}}; const list=(type==='performers')?(rec.performers||[]):(rec.collaborators||[]);
qs('pcd-meta').textContent=`${prod.name} (${prod.code||'—'}) • Season: ${prod.season||'—'}`; qs('pcd-sub').textContent=type==='performers'?'Performers':'Collaborators';
const tbody=qs('pcd-rows'); tbody.innerHTML=list.map((x,i)=>row(x,i)).join(''); qs('pcd-summary').innerHTML=summarize(list, type);
tbody.onclick=e=>{ const tr=e.target.closest('tr'); if(!tr) return; const idx=+tr.dataset.index; if(e.target.dataset.act==='del'){ const _m=read(); const _rec=_m[prod.id]||{performers:[], collaborators:[], files:{}, meta:{}};
(type==='performers'?_rec.performers:_rec.collaborators).splice(idx,1); _m[prod.id]=_rec; write(_m); render(prod, type);} };
tbody.oninput=e=>{ const tr=e.target.closest('tr'); if(!tr) return; const idx=+tr.dataset.index; const f=e.target.dataset.f; const _m=read(); const _rec=_m[prod.id]||{performers:[], collaborators:[], files:{}, meta:{}};
const list2=(type==='performers')?_rec.performers:_rec.collaborators; list2[idx]={...(list2[idx]||{}), [f]: e.target.value}; _m[prod.id]=_rec; write(_m); qs('pcd-summary').innerHTML=summarize(list2, type); };
qs('pcd-add').onclick=()=>{ const _m=read(); const _rec=_m[prod.id]||{performers:[], collaborators:[], files:{}, meta:{}}; const list2=(type==='performers')?_rec.performers:_rec.collaborators;
list2.push({ name:'', surname:'', tel:'', tel2:'', email:'', role:'', characters:'', other:'' }); _m[prod.id]=_rec; write(_m); render(prod, type); };
qs('pcd-save').onclick=()=>alert('Saved ✔'); qs('pcd-reset').onclick=()=>{ const _m=read(); const _rec=_m[prod.id]||{performers:[], collaborators:[], files:{}, meta:{}};
if(type==='performers') _rec.performers=[]; else _rec.collaborators=[]; _m[prod.id]=_rec; write(_m); render(prod, type); }; }
function init(){ try{ state.loadAllData&&state.loadAllData(); }catch{} const url=new URL(location.href); const id=+url.searchParams.get('prod'); const type=(url.searchParams.get('type')||'performers').toLowerCase();
const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]); const prod=(prods||[]).find(p=>p.id==id);
if(!prod){ document.getElementById('pcd-meta').textContent='Production not found'; return;} render(prod, type); }
document.addEventListener('DOMContentLoaded', init);
