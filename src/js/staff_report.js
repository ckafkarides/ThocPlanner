import * as state from './state.js';
function qs(id){ return document.getElementById(id); }
function getCode(){ try{ return localStorage.getItem('staffReportCode') || '2468'; }catch{ return '2468'; } }
function readReports(){ try{ return JSON.parse(localStorage.getItem('theatreStaffReports')||'[]') }catch{ return []; } }
function writeReports(a){ try{ localStorage.setItem('theatreStaffReports', JSON.stringify(a)); }catch{} }
function init(){ try{ state.loadAllData&&state.loadAllData(); }catch{} const url=new URL(location.href); const prodId=+url.searchParams.get('prod'); const name=url.searchParams.get('name')||''; const surname=url.searchParams.get('surname')||'';
const prods=state.getAllProductions?state.getAllProductions():(JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]); const prod=(prods||[]).find(p=>p.id==prodId); const prodName=prod?`${prod.name} (${prod.code||'—'})`:'—';
qs('sr-name').value=name; qs('sr-surname').value=surname; qs('sr-prod').value=prodName;
qs('sr-enter').onclick=()=>{ const code=(qs('sr-code').value||'').trim(); if(code===getCode()){ qs('gate').style.display='none'; qs('sr-form-wrap').style.display='block'; } else { alert('Λάθος κωδικός / Wrong code'); } };
qs('sr-submit').onclick=()=>{ const entry={ ts:Date.now(), prodId, prodName, name, surname, date:qs('sr-date').value, time:qs('sr-time').value, type:qs('sr-type').value, reporter:qs('sr-reporter').value.trim(), notes:qs('sr-notes').value.trim() };
const arr=readReports(); arr.push(entry); writeReports(arr); alert('Καταχωρήθηκε / Saved ✔'); window.location.href='collaborators.html'; };
}
document.addEventListener('DOMContentLoaded', init);
