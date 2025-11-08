function readAbs(){ try{ return JSON.parse(localStorage.getItem('theatreAbsences')||'[]') }catch{ return []; } }
function writeAbs(a){ try{ localStorage.setItem('theatreAbsences', JSON.stringify(a)); }catch{} }
function getCode(){ try{ return localStorage.getItem('absencesAdminCode') || '1234'; }catch{ return '1234'; } }
function row(a){ const dt=new Date(a.ts||Date.now()).toLocaleString(); return `<tr class="border-b"><td class="px-3 py-2">${dt}</td><td class="px-3 py-2">${a.name||''}</td><td class="px-3 py-2">${a.surname||''}</td><td class="px-3 py-2">${a.prodName||''}</td><td class="px-3 py-2">${a.from||''}</td><td class="px-3 py-2">${a.to||''}</td><td class="px-3 py-2">${a.type||''}</td></tr>`; }
function render(){ const rows=readAbs(); document.getElementById('adm-rows').innerHTML=rows.map(row).join(''); }
function readSR(){ try{ return JSON.parse(localStorage.getItem('theatreStaffReports')||'[]') }catch{ return []; } }
function writeSR(a){ try{ localStorage.setItem('theatreStaffReports', JSON.stringify(a)); }catch{} }
function rowSR(a){ const dt=new Date(a.ts||Date.now()).toLocaleString(); return `<tr class="border-b"><td class="px-3 py-2">${dt}</td><td class="px-3 py-2">${a.name||''}</td><td class="px-3 py-2">${a.surname||''}</td><td class="px-3 py-2">${a.prodName||''}</td><td class="px-3 py-2">${a.date||''}</td><td class="px-3 py-2">${a.time||''}</td><td class="px-3 py-2">${a.type||''}</td><td class="px-3 py-2">${a.reporter||''}</td><td class="px-3 py-2">${a.notes||''}</td></tr>`; }
function renderSR(){ const rows=readSR(); document.getElementById('adm-sr-rows').innerHTML=rows.map(rowSR).join(''); }
function init(){ const area=document.getElementById('adm-area'); const lock=document.getElementById('lock'); const btn=document.getElementById('adm-enter');
btn.onclick=()=>{ const code=document.getElementById('adm-code').value.trim(); if(code===getCode()){ lock.style.display='none'; area.style.display='block'; render(); renderSR(); } else { alert('Wrong code'); } };
document.getElementById('adm-export').onclick=()=>{ const data=JSON.stringify(readAbs(), null, 2); const blob=new Blob([data],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='absences.json'; a.click(); URL.revokeObjectURL(url); };
document.getElementById('adm-clear').onclick=()=>{ if(confirm('Clear all leave requests?')){ writeAbs([]); render(); } };
document.getElementById('adm-sr-export').onclick=()=>{ const data=JSON.stringify(readSR(), null, 2); const blob=new Blob([data],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='staff_reports.json'; a.click(); URL.revokeObjectURL(url); };
document.getElementById('adm-sr-clear').onclick=()=>{ if(confirm('Clear all staff reports?')){ writeSR([]); renderSR(); } };
}
document.addEventListener('DOMContentLoaded', init);
