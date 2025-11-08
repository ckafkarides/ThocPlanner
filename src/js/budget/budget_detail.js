
import { getFirstEstimation, setFirstEstimation, getDeptEstimates, getDeptExpenses, money } from './store.js';

const params = new URLSearchParams(location.search);
const prodId = params.get('prodId');
const name = params.get('name') || 'Λεπτομέρειες Προϋπολογισμού';
const season = params.get('season') || '';

document.getElementById('title').textContent = `${name} ${season? '— '+season:''}`;

const CATS = ['Α. Σκηνικά','Β. Αντικείμενα Σκηνής','Γ. Κοστούμια','Δ. Στούντιο','Ε. Ειδικές Ανάγκες','ΣΤ. Απρόβλεπτα','Ζ. Τεχνικό Σύνολο Παραγωγής'];
const DEPT_TO_CAT = {
  'Σκηνικά':'Α. Σκηνικά',
  'Αντικείμενα Σκηνής':'Β. Αντικείμενα Σκηνής',
  'Κοστούμια':'Γ. Κοστούμια',
  'Μακιγιάζ':'Γ. Κοστούμια',
  'Ειδικά Εφέ':'Ε. Ειδικές Ανάγκες',
};

function sumObjectNumbers(obj){
  let s=0;
  if (!obj) return 0;
  for (const k in obj){
    if (k==='total') continue;
    const v = obj[k];
    if (typeof v==='number') s+=v;
    else if (typeof v==='string' && v.trim() && !isNaN(v)) s+=Number(v);
  }
  return s;
}

function proposedByCategory(){
  const first = getFirstEstimation()[prodId] || {};
  const out = {}; CATS.forEach(c=> out[c]=0);
  for (const c of CATS){
    if (first[c]){
      const v = typeof first[c]==='object' ? (first[c].total ?? sumObjectNumbers(first[c])) : Number(first[c]||0);
      out[c] = Number(v||0);
    }
  }
  out['Ζ. Τεχνικό Σύνολο Παραγωγής'] = (out['Α. Σκηνικά']+out['Β. Αντικείμενα Σκηνής']+out['Γ. Κοστούμια']+out['Δ. Στούντιο']+out['Ε. Ειδικές Ανάγκες']);
  return out;
}
function latestDeptSubmissionTotal(linesArr){
  if (!Array.isArray(linesArr) || !linesArr.length) return 0;
  const last = linesArr.reduce((m,x)=> (m?.ts||0) > (x?.ts||0) ? m : x, null);
  if (!last) return 0;
  return (last.lines||[]).reduce((a,l)=> a + Number(l.subtotal||0), 0);
}
function costingByCategory(){
  const d = getDeptEstimates()[prodId] || {};
  const out = {}; CATS.forEach(c=> out[c]=0);
  for (const dept in d){
    const cat = DEPT_TO_CAT[dept];
    if (!cat) continue;
    out[cat] += latestDeptSubmissionTotal(d[dept]);
  }
  out['Ζ. Τεχνικό Σύνολο Παραγωγής'] = (out['Α. Σκηνικά']+out['Β. Αντικείμενα Σκηνής']+out['Γ. Κοστούμια']+out['Δ. Στούντιο']+out['Ε. Ειδικές Ανάγκες']);
  return out;
}
function expensesByCategory(){
  const ex = getDeptExpenses()[prodId] || {};
  const out = {}; CATS.forEach(c=> out[c]=0);
  for (const dept in ex){
    const cat = DEPT_TO_CAT[dept];
    if (!cat) continue;
    const sum = (ex[dept]||[]).reduce((a,l)=> a + Number(l.cost||0), 0);
    out[cat] += sum;
  }
  out['Ζ. Τεχνικό Σύνολο Παραγωγής'] = (out['Α. Σκηνικά']+out['Β. Αντικείμενα Σκηνής']+out['Γ. Κοστούμια']+out['Δ. Στούντιο']+out['Ε. Ειδικές Ανάγκες']);
  return out;
}

function rowCells(map){
  const cells = CATS.map(c=> `<td class="num">${money(map[c]||0)}</td>`).join('');
  const total = Number(map['Ζ. Τεχνικό Σύνολο Παραγωγής']||0) + Number(map['ΣΤ. Απρόβλεπτα']||0);
  return cells + `<td class="num">${money(total)}</td>`;
}
function rowCellsEditable(map){
  return CATS.map(c=> {
    const val = Number(map[c]||0);
    if (['Α. Σκηνικά','Β. Αντικείμενα Σκηνής','Γ. Κοστούμια','Δ. Στούντιο','Ε. Ειδικές Ανάγκες','ΣΤ. Απρόβλεπτα'].includes(c)){
      return `<td class="num"><input class="input" type="number" step="0.01" min="0" value="${val}" data-proposed-input data-cat="${c}"/></td>`;
    } else {
      return `<td class="num">${money(map[c]||0)}</td>`;
    }
  }).join('') + `<td class="num">${money((map['Ζ. Τεχνικό Σύνολο Παραγωγής']||0) + Number(map['ΣΤ. Απρόβλεπτα']||0))}</td>`;
}

function renderOverviewTable(){
  const wrap = document.getElementById('totals');
  const p = proposedByCategory();
  const c = costingByCategory();
  const e = expensesByCategory();
  const header = `<thead><tr>
    <th style="min-width:240px;">Τύπος</th>
    <th>Α. Σκηνικά</th>
    <th>Β. Αντικείμενα Σκηνής</th>
    <th>Γ. Κοστούμια</th>
    <th>Δ. Στούντιο</th>
    <th>Ε. Ειδικές Ανάγκες</th>
    <th>ΣΤ. Απρόβλεπτα</th>
    <th>Ζ. Τεχνικό Σύνολο Παραγωγής</th>
    <th>Γενικό Σύνολο</th>
  </tr></thead>`;
  const rows = `
    <tr><td class="small"><strong>Προτεινόμενος</strong></td>${rowCellsEditable(p)}</tr>
    <tr><td class="small"><strong>Κοστολόγηση Τμημάτων</strong></td>${rowCells(c)}</tr>
    <tr><td class="small"><strong>Πληρωμένα</strong></td>${rowCells(e)}</tr>
  `;
  wrap.innerHTML = `<div style="overflow:auto;"><table class="table">${header}<tbody>${rows}</tbody></table></div>`;
}

// Persist inline edits
document.addEventListener('input', (e)=>{
  const el = e.target.closest && e.target.closest('[data-proposed-input]');
  if (!el) return;
  const cat = el.dataset.cat;
  const v = Number(el.value||0);
  const db = getFirstEstimation();
  db[prodId] = db[prodId] || {};
  const existing = db[prodId][cat] || {};
  db[prodId][cat] = { ...existing, total: v };
  setFirstEstimation(db);
  renderOverviewTable();
});

renderOverviewTable();

// Links to department and petty cash
const links = {
  'link-σκηνικά': 'Σκηνικά',
  'link-αντικείμενα': 'Αντικείμενα Σκηνής',
  'link-κοστούμια': 'Κοστούμια',
  'link-μακιγιάζ': 'Μακιγιάζ',
  'link-εφε': 'Ειδικά Εφέ',
  'link-ταμείο': 'PETTY'
};
Object.entries(links).forEach(([id,label])=>{
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('click', ()=>{
    if (label==='PETTY'){
      location.href = `./petty_cash.html?prodId=${encodeURIComponent(prodId)}&name=${encodeURIComponent(name)}`;
    }else{
      location.href = `./dept_detail.html?prodId=${encodeURIComponent(prodId)}&name=${encodeURIComponent(name)}&dept=${encodeURIComponent(label)}`;
    }
  });
});
