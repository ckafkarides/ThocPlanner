import * as state from './state.js';
function qs(id){ return document.getElementById(id); }
function readAbs(){ try{ return JSON.parse(localStorage.getItem('theatreAbsences')||'[]') }catch{ return []; } }
function writeAbs(a){ try{ localStorage.setItem('theatreAbsences', JSON.stringify(a)); }catch{} }
function init(){ try{ state.loadAllData&&state.loadAllData(); }catch{} const url=new URL(location.href);
const prodId=+url.searchParams.get('prod'); const name=url.searchParams.get('name')||''; const surname=url.searchParams.get('surname')||'';
const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]); const prod=(prods||[]).find(p=>p.id==prodId);
const prodName=prod?`${prod.name} (${prod.code||'—'})`:'—'; qs('af-name').value=name; qs('lt-name').textContent=name; qs('lt-name-en').textContent=name;
qs('af-surname').value=surname; qs('lt-surname').textContent=surname; qs('lt-surname-en').textContent=surname; qs('af-prod').value=prodName;
const sync=()=>{ const f=qs('af-from').value||'[από]'; const t=qs('af-to').value||'[μέχρι]'; qs('st-from').textContent=f; qs('st-to').textContent=t;
qs('st-prod').textContent=prod?prod.name:'—'; qs('st-from-en').textContent=f; qs('st-to-en').textContent=t; qs('st-prod-en').textContent=prod?prod.name:'—';
qs('lt-from').textContent=f; qs('lt-to').textContent=t; qs('lt-prod').textContent=prod?prod.name:'—'; qs('lt-from-en').textContent=f; qs('lt-to-en').textContent=t; qs('lt-prod-en').textContent=prod?prod.name:'—'; };
qs('af-from').addEventListener('input', sync); qs('af-to').addEventListener('input', sync); sync();
qs('af-submit').onclick=()=>{ const entry={ ts:Date.now(), name:qs('af-name').value.trim(), surname:qs('af-surname').value.trim(), prodId, prodName, from:qs('af-from').value, to:qs('af-to').value, type:qs('af-type').value };
const arr=readAbs(); arr.push(entry); writeAbs(arr); alert('Submitted ✔ The request has been recorded for admin review.'); location.href='collaborators.html'; };
}
document.addEventListener('DOMContentLoaded', init);
