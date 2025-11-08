import * as state from './state.js';
function qs(id){ return document.getElementById(id); }
function read(){ try{ return JSON.parse(localStorage.getItem('theatreContacts')||'{}') }catch{ return {}; } }
function write(m){ try{ localStorage.setItem('theatreContacts', JSON.stringify(m)); }catch{} }
function init(){ try{ state.loadAllData&&state.loadAllData(); }catch{} const url=new URL(location.href); const id=+url.searchParams.get('prod');
const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]); const prod=(prods||[]).find(p=>p.id==id);
if(!prod){ qs('pcm-meta').textContent='Production not found'; return;} qs('pcm-meta').textContent=`${prod.name} (${prod.code||'—'}) • Season: ${prod.season||'—'}`;
const m=read(); const rec=m[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{} }; const meta=rec.meta||{};
const rt=qs('pcm-runtime'); const it=qs('pcm-intervals'); const rc=qs('pcm-reco'); const pa=qs('pcm-pa'); const no=qs('pcm-notes');
rt.value=meta.runtime||''; it.value=meta.intervals??''; rc.value=meta.recommendations||''; pa.value=meta.paUrl||''; no.value=meta.notes||'';
qs('pcm-save').onclick=()=>{ const M=read(); const R=M[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{} };
R.meta={ runtime:rt.value.trim(), intervals:it.value!==''?Number(it.value):'', recommendations:rc.value.trim(), paUrl:pa.value.trim(), notes:no.value.trim() }; M[prod.id]=R; write(M); alert('Saved ✔'); };
qs('pcm-reset').onclick=()=>{ const M=read(); const R=M[prod.id]||{ performers:[], collaborators:[], files:{}, meta:{} }; R.meta={}; M[prod.id]=R; write(M);
rt.value=''; it.value=''; rc.value=''; pa.value=''; no.value=''; };
}
document.addEventListener('DOMContentLoaded', init);
