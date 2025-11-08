
import { getFirstEstimation, getDeptEstimates, money, getPettyCash, setPettyCash } from './store.js';

const q = new URLSearchParams(location.search);
const prodId = q.get('prodId');
const name = q.get('name') || '';

document.getElementById('title').textContent = `${name} — Ταμείο 5%`;
document.getElementById('back-link').href = `./budget_detail.html?prodId=${encodeURIComponent(prodId)}&name=${encodeURIComponent(name)}`;

const pettySummary = document.getElementById('petty-summary');
const pettyLines = document.getElementById('petty-lines');
const pettyTotal = document.getElementById('petty-total');
const addPetty = document.getElementById('add-petty');
const savePetty = document.getElementById('save-petty');

function computeFivePercent(){
  const first = getFirstEstimation()[prodId] || {};
  let proposed = Object.values(first).reduce((a,grp)=> a + (typeof grp==='object' ? (grp.total ?? 0) : Number(grp||0)), 0);
  if (!proposed){
    const est = getDeptEstimates()[prodId] || {};
    proposed = 0;
    Object.values(est).forEach(arr=> (arr||[]).forEach(sub=> (sub.lines||[]).forEach(l=> proposed+=Number(l.subtotal||0))));
  }
  return proposed * 0.05;
}
function renderSummary(){
  pettySummary.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:10px;">
    <div class="card"><div class="small">Όριο Ταμείου (5%)</div><div class="h2">${money(computeFivePercent())}</div></div>
  </div>`;
}
function addRow(date='', type='Ανάληψη', amount=0, note=''){
  const row = document.createElement('div');
  row.className='grid'; row.style.gridTemplateColumns='1fr 1fr 1fr 2fr'; row.style.gap='8px'; row.style.margin='6px 0';
  row.innerHTML = `
    <input class="input" type="date" value="${date}"/>
    <select class="select"><option ${type==='Ανάληψη'?'selected':''}>Ανάληψη</option><option ${type==='Απόδειξη'?'selected':''}>Απόδειξη</option></select>
    <input class="input" type="number" step="0.01" min="0" value="${amount}"/>
    <input class="input" placeholder="Σημείωση" value="${note}"/>
  `;
  pettyLines.appendChild(row); recalc();
}
function recalc(){
  let sum=0;
  Array.from(pettyLines.children).forEach(row=>{
    const inputs = row.querySelectorAll('input,select');
    sum += Number(inputs[2].value||0);
  });
  pettyTotal.textContent = money(sum);
}
addPetty.addEventListener('click', ()=> addRow());
pettyLines.addEventListener('input', recalc);
savePetty.addEventListener('click', ()=>{
  const db = getPettyCash();
  db[prodId] = Array.from(pettyLines.children).map(row=>{
    const inputs = row.querySelectorAll('input,select');
    return { date:inputs[0].value, type:inputs[1].value, amount:Number(inputs[2].value||0), note:inputs[3].value };
  });
  setPettyCash(db);
  alert('Αποθηκεύτηκε το ταμείο.');
});

renderSummary();
addRow();
