import * as state from './state.js';
function qs(id){ return document.getElementById(id); }
function read(){ try{ return JSON.parse(localStorage.getItem('theatreContacts')||'{}') }catch{ return {}; } }
function write(m){ try{ localStorage.setItem('theatreContacts', JSON.stringify(m)); }catch{} }
function init(){ try{ state.loadAllData&&state.loadAllData(); }catch{} const url=new URL(location.href); const id=+url.searchParams.get('prod');
const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]); const prod=(prods||[]).find(p=>p.id==id);
if(!prod){ qs('pcf-meta').textContent='Production not found'; return;} qs('pcf-meta').textContent=`${prod.name} (${prod.code||'—'}) • Season: ${prod.season||'—'}`;
const m=read(); const rec=m[prod.id]||{performers:[], collaborators:[], files:{}}; const files=rec.files||{}; const s=qs('pcf-script'); const d=qs('pcf-details'); s.value=files.scriptUrl||''; d.value=files.detailsUrl||'';
qs('pcf-save').onclick=()=>{ const M=read(); const R=M[prod.id]||{performers:[], collaborators:[], files:{}}; R.files={ scriptUrl:s.value.trim(), detailsUrl:d.value.trim() }; M[prod.id]=R; write(M); alert('Saved ✔'); };
qs('pcf-reset').onclick=()=>{ const M=read(); const R=M[prod.id]||{performers:[], collaborators:[], files:{}}; R.files={ scriptUrl:'', detailsUrl:'' }; M[prod.id]=R; write(M); s.value=''; d.value=''; };
}
document.addEventListener('DOMContentLoaded', init);
