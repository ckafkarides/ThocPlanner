
import { getDeptEstimates, setDeptEstimates, getDeptExpenses, setDeptExpenses, money } from './store.js';

const q = new URLSearchParams(location.search);
const prodId = q.get('prodId');
const dept = q.get('dept') || 'Σκηνικά';
const name = q.get('name') || 'Τμήμα';

document.getElementById('title').textContent = `${dept} — ${name}`;
document.getElementById('back-link').href = `./budget_detail.html?prodId=${encodeURIComponent(prodId)}&name=${encodeURIComponent(name)}`;

// Costing
const costWrap = document.getElementById('costing-lines');
const costTotal = document.getElementById('costing-total');
const addCost = document.getElementById('add-cost-line');
const saveCost = document.getElementById('save-costing');

// Expenses
const expWrap = document.getElementById('expense-lines');
const expTotal = document.getElementById('expenses-total');
const addExp = document.getElementById('add-expense-line');
const saveExp = document.getElementById('save-expenses');

function lineCost(desc='', qty=1, unit=0){
  const row = document.createElement('div');
  row.className='grid'; row.style.gridTemplateColumns='2fr 1fr 1fr 1fr'; row.style.gap='8px'; row.style.margin='6px 0';
  row.innerHTML = `<input class="input" placeholder="Περιγραφή" value="${desc}"/>
  <input class="input" type="number" step="1" min="0" value="${qty}"/>
  <input class="input" type="number" step="0.01" min="0" value="${unit}"/>
  <input class="input" readonly value="0.00"/>`;
  costWrap.appendChild(row); recalcCost();
}
function recalcCost(){
  let sum=0;
  Array.from(costWrap.children).forEach(row=>{
    const [d,q,u,s] = row.querySelectorAll('input');
    const v = Number(q.value||0)*Number(u.value||0);
    s.value = money(v); sum+=v;
  });
  costTotal.textContent = money(sum);
}
costWrap.addEventListener('input', recalcCost);

function lineExp(no='', date='', signed=false, invoice='', vendor='', item='', qty=1, cost=0, notes=''){
  const row = document.createElement('div');
  row.className='grid'; row.style.gridTemplateColumns = '0.7fr 1fr 0.5fr 1fr 1.2fr 1.6fr 0.6fr 1fr 1.6fr'; row.style.gap='6px'; row.style.margin='6px 0';
  row.innerHTML = `
    <input class="input" placeholder="Αριθμός" value="${no}"/>
    <input class="input" type="date" value="${date}"/>
    <input class="input" type="checkbox" ${signed? 'checked':''} />
    <input class="input" placeholder="#Τιμολογίου" value="${invoice}"/>
    <input class="input" placeholder="Έμπορος" value="${vendor}"/>
    <input class="input" placeholder="Είδος" value="${item}"/>
    <input class="input" type="number" step="1" min="0" value="${qty}"/>
    <input class="input" type="number" step="0.01" min="0" value="${cost}"/>
    <input class="input" placeholder="Σημειώσεις" value="${notes}"/>
  `;
  expWrap.appendChild(row); recalcExp();
}
function recalcExp(){
  let sum=0;
  Array.from(expWrap.children).forEach(row=>{
    const inputs = row.querySelectorAll('input');
    const cost = Number(inputs[7].value||0);
    sum += cost;
  });
  expTotal.textContent = money(sum);
}
expWrap.addEventListener('input', recalcExp);

addCost.addEventListener('click', ()=> lineCost());
addExp.addEventListener('click', ()=> lineExp());

saveCost.addEventListener('click', ()=>{
  const db = getDeptEstimates();
  db[prodId] = db[prodId] || {};
  const lines = Array.from(costWrap.children).map(row=>{
    const [d,q,u,s] = row.querySelectorAll('input');
    return { desc:d.value, qty:Number(q.value||0), unit:Number(u.value||0), subtotal:Number(q.value||0)*Number(u.value||0) };
  });
  db[prodId][dept] = db[prodId][dept] || [];
  db[prodId][dept].push({ ts: Date.now(), lines });
  setDeptEstimates(db);
  alert('Αποθηκεύτηκε η κοστολόγηση.');
});
saveExp.addEventListener('click', ()=>{
  const db = getDeptExpenses();
  db[prodId] = db[prodId] || {};
  db[prodId][dept] = Array.from(expWrap.children).map(row=>{
    const i = row.querySelectorAll('input');
    return { number:i[0].value, date:i[1].value, signed:i[2].checked, invoice:i[3].value, vendor:i[4].value, item:i[5].value, qty:Number(i[6].value||0), cost:Number(i[7].value||0), notes:i[8].value };
  });
  setDeptExpenses(db);
  alert('Αποθηκεύτηκαν τα έξοδα.');
});

lineCost();
lineExp();
