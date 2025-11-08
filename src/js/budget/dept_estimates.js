
import { getManualProductions, getDeptEstimates, setDeptEstimates, money } from './store.js';
import { getUnifiedProductions } from './store.js';

const prodSel = document.getElementById('prod');
const deptSel = document.getElementById('dept');
const linesWrap = document.getElementById('lines');
const totalEl = document.getElementById('total');
const saveBtn = document.getElementById('save');
const addLineBtn = document.getElementById('add-line');
const submissionsWrap = document.getElementById('submissions');
const openDeptBtn = document.getElementById('open-dept-page');

function renderProdOptions(){
  const list = getUnifiedProductions();
  prodSel.innerHTML = list.map(p=> `<option value="${p.id}">${p.code||''} — ${p.name||''}</option>`).join('');
}
function addLine(desc='', qty=1, unit=0){
  const row = document.createElement('div');
  row.className = 'grid'; row.style.gridTemplateColumns='2fr 1fr 1fr 1fr'; row.style.gap='8px'; row.style.margin='6px 0';
  row.innerHTML = `
    <input class="input" placeholder="Περιγραφή" value="${desc}"/>
    <input class="input" type="number" step="1" min="0" placeholder="Ποσότητα" value="${qty}"/>
    <input class="input" type="number" step="0.01" min="0" placeholder="Τιμή μονάδας" value="${unit}"/>
    <input class="input" type="text" readonly value="0.00"/>
  `;
  linesWrap.appendChild(row);
  recalc();
}
function recalc(){
  let sum = 0;
  Array.from(linesWrap.children).forEach(row=>{
    const [desc, qty, unit, sub] = row.querySelectorAll('input');
    const val = Number(qty.value||0)*Number(unit.value||0);
    sub.value = money(val);
    sum += val;
  });
  totalEl.textContent = money(sum);
}
linesWrap.addEventListener('input', recalc);
addLineBtn.addEventListener('click', ()=> addLine());

saveBtn.addEventListener('click', ()=>{
  const pid = prodSel.value; const dept = deptSel.value;
  if (!pid){ alert('Διάλεξε παραγωγή.'); return; }
  const lines = Array.from(linesWrap.children).map(row=>{
    const [desc, qty, unit, sub] = row.querySelectorAll('input');
    return { desc: desc.value, qty: Number(qty.value||0), unit: Number(unit.value||0), subtotal: Number(qty.value||0)*Number(unit.value||0) };
  });
  const db = getDeptEstimates();
  db[pid] = db[pid] || {};
  db[pid][dept] = db[pid][dept] || [];
  db[pid][dept].push({ ts: Date.now(), lines });
  setDeptEstimates(db);
  renderSubmissions();
  alert('Υποβλήθηκε.');
});

function renderSubmissions(){
  const pid = prodSel.value; const dept = deptSel.value;
  const arr = (getDeptEstimates()[pid]||{})[dept] || [];
  submissionsWrap.innerHTML = arr.map(sub => {
    const sum = (sub.lines||[]).reduce((a,l)=> a+Number(l.subtotal||0),0);
    const dt = new Date(sub.ts).toLocaleString();
    return `<div class="card" style="margin:6px 0;"><div class="small">${dt}</div><div><strong>${money(sum)}</strong></div></div>`;
  }).join('') || '<div class="small">Καμία υποβολή.</div>';
}

openDeptBtn.addEventListener('click', ()=>{
  const pid = prodSel.value;
  if (!pid){ alert('Διάλεξε παραγωγή.'); return; }
  const url = `./dept_detail.html?prodId=${encodeURIComponent(pid)}&name=${encodeURIComponent(prodSel.options[prodSel.selectedIndex].text)}`;
  location.href = url;
});

renderProdOptions();
addLine();
renderSubmissions();


// Auto-refresh when productions change in Gantt
try{
  window.addEventListener('productions-changed', ()=> location.reload());
  window.addEventListener('storage', (e)=>{ if(e.key==='theatreGanttProductions') location.reload(); });
}catch{}
