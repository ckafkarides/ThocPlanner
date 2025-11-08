
import { getUnifiedProductions, setManualProductions, getFirstEstimation, setFirstEstimation, getDeptEstimates, getDeptExpenses, money } from './store.js';

const seasonSelect = document.getElementById('season-select');
const tbody = document.getElementById('budgets-body');

const prodModal = document.getElementById('prod-editor-modal');
const prodTitle = document.getElementById('prod-editor-title');
const prodSeason = document.getElementById('prod-season');
const prodCode = document.getElementById('prod-code');
const prodName = document.getElementById('prod-name');
const prodSave = document.getElementById('prod-editor-save');
const prodClose = document.getElementById('prod-editor-close');

document.getElementById('add-production').addEventListener('click', ()=>{
  prodTitle.textContent = 'Νέα Παραγωγή';
  prodSeason.value = '';
  prodCode.value = '';
  prodName.value = '';
  prodModal.style.display = 'flex';
});
prodClose.addEventListener('click', ()=> prodModal.style.display='none');
prodSave.addEventListener('click', ()=>{
  const season = (prodSeason.value||'').trim();
  const code = (prodCode.value||'').trim();
  const name = (prodName.value||'').trim();
  if (!code || !name){ alert('Δώσε κωδικό και όνομα.'); return; }
  const list = getUnifiedProductions().slice();
  list.push({ id:'p-'+Date.now(), season, code, name });
  setManualProductions(list);
  prodModal.style.display='none';
  render();
});

// Categories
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

function proposedByCategory(prodId){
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
function costingByCategory(prodId){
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
function expensesByCategory(prodId){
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
function rowCellsEditable(prodId, map){
  return CATS.map(c=> {
    const val = Number(map[c]||0);
    if (['Α. Σκηνικά','Β. Αντικείμενα Σκηνής','Γ. Κοστούμια','Δ. Στούντιο','Ε. Ειδικές Ανάγκες','ΣΤ. Απρόβλεπτα'].includes(c)){
      return `<td class="num"><input class="input" type="number" step="0.01" min="0" value="${val}" data-proposed-input data-pid="${prodId}" data-cat="${c}"/></td>`;
    } else {
      return `<td class="num">${money(map[c]||0)}</td>`;
    }
  }).join('') + `<td class="num">${money((map['Ζ. Τεχνικό Σύνολο Παραγωγής']||0) + Number(map['ΣΤ. Απρόβλεπτα']||0))}</td>`;
}

function buildGroup(p){
  const link = `./budget_detail.html?prodId=${encodeURIComponent(p.id)}&name=${encodeURIComponent(p.code+' — '+p.name)}&season=${encodeURIComponent(p.season||'')}`;
  const row1 = proposedByCategory(p.id);
  const row2 = costingByCategory(p.id);
  const row3 = expensesByCategory(p.id);

  return `
  <tr class="prod-head" data-id="${p.id}">
    <td rowspan="3" style="vertical-align:top;">
      <div><a class="underline" href="${link}">${p.code||''} — ${p.name||''}</a></div>
      <div class="small">${p.season||''}</div>
      <div style="margin-top:8px;">
        <button class="btn danger" data-act="del" data-id="${p.id}">Διαγραφή</button>
      </div>
    </td>
    <td class="small"><strong>Προτεινόμενος</strong></td>
    ${rowCellsEditable(p.id, row1)}
  </tr>
  <tr>
    <td class="small"><strong>Κοστολόγηση Τμημάτων</strong></td>
    ${rowCells(row2)}
  </tr>
  <tr>
    <td class="small"><strong>Πληρωμένα</strong></td>
    ${rowCells(row3)}
  </tr>`;
}

function renderSeasons(){
  const list = getUnifiedProductions();
  const seasons = Array.from(new Set(list.map(p=> p.season||'').filter(Boolean)));
  const opts = ['<option value="">Όλες οι σεζόν</option>'].concat(seasons.map(s=> `<option value="${s}">${s}</option>`)).join('');
  seasonSelect.innerHTML = opts;
}

function render(){
  renderSeasons();
  const season = seasonSelect.value||'';
  const list = getUnifiedProductions().filter(p=> !season || (p.season||'')===season);
  tbody.innerHTML = list.map(buildGroup).join('') || `<tr><td class="small" colspan="10">Δεν υπάρχουν εγγραφές.</td></tr>`;
}
seasonSelect.addEventListener('change', render);

document.addEventListener('click', (e)=>{
  const btn = e.target.closest && e.target.closest('[data-act="del"]');
  if (!btn) return;
  const id = btn.dataset.id;
  if (!confirm('Διαγραφή παραγωγής;')) return;
  const list = getUnifiedProductions().filter(p=> p.id!==id);
  setManualProductions(list);
  render();
});

// Persist inline edits for "Προτεινόμενος"
document.addEventListener('input', (e)=>{
  const el = e.target.closest && e.target.closest('[data-proposed-input]');
  if (!el) return;
  const pid = el.dataset.pid;
  const cat = el.dataset.cat;
  const v = Number(el.value||0);
  const db = getFirstEstimation();
  db[pid] = db[pid] || {};
  const existing = db[pid][cat] || {};
  db[pid][cat] = { ...existing, total: v };
  setFirstEstimation(db);
  render();
});

// CSV export & print
document.getElementById('export-csv').addEventListener('click', ()=>{
  const rows = [['Κωδικός-Όνομα','Σεζόν','Α','Β','Γ','Δ','Ε','ΣΤ','Ζ','Γενικό']];
  (getUnifiedProductions()).forEach(p=>{
    const row1 = proposedByCategory(p.id);
    const total = Number(row1['Ζ. Τεχνικό Σύνολο Παραγωγής']||0) + Number(row1['ΣΤ. Απρόβλεπτα']||0);
    rows.push([`${p.code} — ${p.name}`, p.season||'', row1['Α. Σκηνικά']||0, row1['Β. Αντικείμενα Σκηνής']||0, row1['Γ. Κοστούμια']||0, row1['Δ. Στούντιο']||0, row1['Ε. Ειδικές Ανάγκες']||0, row1['ΣΤ. Απρόβλεπτα']||0, row1['Ζ. Τεχνικό Σύνολο Παραγωγής']||0, total]);
  });
  const csv = rows.map(r=> r.map(x=> `"${String(x).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href=url; a.download='budgets.csv'; a.click();
  URL.revokeObjectURL(url);
});
document.getElementById('print-table').addEventListener('click', ()=> window.print());

render();


// Auto-refresh season list when productions change globally
try{
  window.addEventListener('productions-changed', ()=> location.reload());
  window.addEventListener('storage', (e)=>{ if(e.key==='theatreGanttProductions') location.reload(); });
}catch{}
