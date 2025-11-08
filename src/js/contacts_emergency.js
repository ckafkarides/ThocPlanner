import * as state from './state.js';
function qs(id){ return document.getElementById(id); }
function read(){ try{ return JSON.parse(localStorage.getItem('theatreContacts')||'{}') }catch{ return {}; } }
function write(m){ try{ localStorage.setItem('theatreContacts', JSON.stringify(m)); }catch{} }
const CYPRUS_PRESET=[
{ name:'European Emergency Number', phone:'112', role:'General emergency', notes:'Verify locally' },
{ name:'Police (CY)', phone:'112', role:'Police emergency', notes:'Verify locally' },
{ name:'Fire & Rescue (CY)', phone:'112', role:'Fire/Rescue', notes:'Verify locally' },
{ name:'Ambulance (CY)', phone:'112', role:'Ambulance', notes:'Verify locally' },
{ name:'Venue (example)', phone:'', role:'Main foyer desk', notes:'Add actual venue phone' },
{ name:'Local doctor (example)', phone:'', role:'Medical', notes:'Add clinic/hospital contact' }
];
function row(item, idx){ return `<tr data-index="${idx}"><td class="px-3 py-2"><input class="input" data-f="name" value="${item.name||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="phone" value="${item.phone||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="role" value="${item.role||''}"></td>
<td class="px-3 py-2"><input class="input" data-f="notes" value="${item.notes||''}"></td>
<td class="px-3 py-2 text-right"><button class="btn danger" data-act="del">Delete</button></td></tr>`; }
function render(prod){ const m=read(); const rec=m[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{}, emergency:[] }; const list=rec.emergency||[];
qs('pce-meta').textContent=`${prod.name} (${prod.code||'—'}) • Season: ${prod.season||'—'}`; const tbody=qs('pce-rows'); tbody.innerHTML=list.map((x,i)=>row(x,i)).join('');
tbody.onclick=e=>{ const tr=e.target.closest('tr'); if(!tr) return; const idx=+tr.dataset.index; if(e.target.dataset.act==='del'){ const M=read(); const R=M[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{}, emergency:[] }; R.emergency.splice(idx,1); M[prod.id]=R; write(M); render(prod);} };
tbody.oninput=e=>{ const tr=e.target.closest('tr'); if(!tr) return; const idx=+tr.dataset.index; const f=e.target.dataset.f; const M=read(); const R=M[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{}, emergency:[] };
R.emergency[idx]={ ...(R.emergency[idx]||{}), [f]: e.target.value }; M[prod.id]=R; write(M); };
qs('pce-add').onclick=()=>{ const M=read(); const R=M[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{}, emergency:[] }; R.emergency.push({ name:'', phone:'', role:'', notes:'' }); M[prod.id]=R; write(M); render(prod); };
qs('pce-save').onclick=()=> alert('Saved ✔'); qs('pce-reset').onclick=()=>{ const M=read(); const R=M[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{}, emergency:[] };
R.emergency=[]; M[prod.id]=R; write(M); render(prod); };
qs('pce-apply-cyprus').onclick=()=>{ const M=read(); const R=M[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{}, emergency:[] }; R.emergency=(R.emergency||[]).concat(CYPRUS_PRESET); M[prod.id]=R; write(M); render(prod); };
}
function init(){ try{ state.loadAllData&&state.loadAllData(); }catch{} const url=new URL(location.href); const id=+url.searchParams.get('prod');
const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]); const prod=(prods||[]).find(p=>p.id==id); if(!prod){ qs('pce-meta').textContent='Production not found'; return; }
render(prod); }
document.addEventListener('DOMContentLoaded', init);
