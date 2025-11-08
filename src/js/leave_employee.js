// src/js/leave_employee.js
import * as state from './state.js';
import * as leaveStore from './leaveStore.js';

const $ = (id) => document.getElementById(id);
const qp = new URLSearchParams(location.search);
const staffId = parseInt(qp.get('staffId')||'0',10);
const initialYear = parseInt(qp.get('year')||new Date().getUTCFullYear(),10);

function populateYears(selId) {
  const sel = $(selId);
  const nowY = new Date().getUTCFullYear();
  [nowY-1, nowY, nowY+1].forEach(y => {
    const o = document.createElement('option');
    o.value = y; o.textContent = y; if (y === initialYear) o.selected = true;
    sel.appendChild(o);
  });
}

function countDays(from, to, halfDay) {
  if (!from || !to) return 0;
  const a = new Date(from);
  const b = new Date(to);
  const ms = (b - a) / (1000*60*60*24) + 1;
  const days = Math.max(0, Math.floor(ms));
  return halfDay ? (days - 0.5) : days;
}

function rowHTML(idx, lv) {
  const half = lv.halfDay ? (lv.halfWhich||'') : '';
  const col = leaveStore.colorForType(lv.type||'');
  return `<tr>
    <td class="px-2 py-1">${lv.from||''}</td>
    <td class="px-2 py-1">${lv.to||''}</td>
    <td class="px-2 py-1"><span class="px-2 py-0.5 rounded" style="background:${col}22;border:1px solid ${col}">${lv.type||''}</span></td>
    <td class="px-2 py-1">${half}</td>
    <td class="px-2 py-1">${(lv.note||'')}</td>
    <td class="px-2 py-1 text-right">
      <button class="edit text-blue-700 hover:underline" data-index="${idx}">Επεξεργασία</button>
      <button class="delete ml-3 text-red-700 hover:underline" data-index="${idx}">Διαγραφή</button>
    </td>
  </tr>`;
}

function renderTable() {
  const year = parseInt($('ef-year').value,10);
  const list = leaveStore.listForStaff(staffId, year);
  $('ef-tbody').innerHTML = list.map((lv, i)=>rowHTML(i, lv)).join('');
  const total = list.reduce((acc, lv) => acc + countDays(lv.from, lv.to, lv.halfDay), 0);
  $('ef-total').textContent = `${total} ημέρες συνολικά το ${year}`;

  $('ef-tbody').querySelectorAll('button.edit').forEach(btn => {
    btn.addEventListener('click', () => openEditor(parseInt(btn.dataset.index,10)));
  });
  $('ef-tbody').querySelectorAll('button.delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.index,10);
      if (confirm('Διαγραφή άδειας;')) {
        leaveStore.removeLeave({ staffId, year, index: idx });
        renderTable();
      }
    });
  });
}

function openEditor(index=null) {
  const year = parseInt($('ef-year').value,10);
  const list = leaveStore.listForStaff(staffId, year);
  const item = index!=null ? list[index] : { from:'', to:'', type:'Α', halfDay:false, halfWhich:'', note:'' };

  const dlg = document.createElement('div');
  dlg.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/30';
  dlg.innerHTML = `
    <div class="bg-white rounded-xl shadow-xl w-[90vw] max-w-xl p-4">
      <div class="text-lg font-semibold mb-2">${index!=null ? 'Επεξεργασία Άδειας' : 'Νέα Άδεια'}</div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="text-xs">Από</label>
          <input id="efr-from" type="date" class="border rounded p-2 w-full" value="${item.from||''}"/>
        </div>
        <div>
          <label class="text-xs">Έως</label>
          <input id="efr-to" type="date" class="border rounded p-2 w-full" value="${item.to||item.from||''}"/>
        </div>
        <div>
          <label class="text-xs">Τύπος</label>
          <select id="efr-type" class="border rounded p-2 w-full">
            ${['Α','Μ','Ε','ΑΙ','Ι','Π','ΑΠ','Σ'].map(t=>`<option ${t===item.type?'selected':''}>${t}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="text-xs">Μισή μέρα</label>
          <select id="efr-half" class="border rounded p-2 w-full">
            <option value="no" ${!item.halfDay?'selected':''}>Όχι</option>
            <option value="am" ${item.halfDay && item.halfWhich==='AM'?'selected':''}>Πρωί (AM)</option>
            <option value="pm" ${item.halfDay && item.halfWhich==='PM'?'selected':''}>Απόγ. (PM)</option>
          </select>
        </div>
        <div class="col-span-2">
          <label class="text-xs">Σχόλιο</label>
          <input id="efr-note" class="border rounded p-2 w-full" value="${(item.note||'').replace(/"/g,'&quot;')}" />
        </div>
      </div>
      <div class="mt-4 flex justify-end gap-2">
        <button id="efr-cancel" class="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300">Ακύρωση</button>
        <button id="efr-save" class="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Αποθήκευση</button>
      </div>
    </div>
  `;
  document.body.appendChild(dlg);

  dlg.querySelector('#efr-cancel').addEventListener('click', ()=> dlg.remove());
  dlg.querySelector('#efr-save').addEventListener('click', ()=> {
    const from = dlg.querySelector('#efr-from').value;
    const to = dlg.querySelector('#efr-to').value || from;
    const type = dlg.querySelector('#efr-type').value;
    const halfSel = dlg.querySelector('#efr-half').value;
    const note = dlg.querySelector('#efr-note').value.trim();
    const changes = {
      from, to, type,
      halfDay: halfSel!=='no',
      halfWhich: halfSel==='am' ? 'AM' : (halfSel==='pm' ? 'PM' : null),
      note
    };
    if (index!=null) {
      leaveStore.updateLeave({ staffId, year, index, changes });
    } else {
      leaveStore.addLeave({ staffId, year, ...changes });
    }
    dlg.remove();
    renderTable();
  });
}

function exportCSV() {
  const year = parseInt($('ef-year').value,10);
  const list = leaveStore.listForStaff(staffId, year);
  const staff = state.SETTINGS.staff.find(s => s.id === staffId);
  const rows = [['staffId','name','from','to','type','halfDay','halfWhich','note']];
  list.forEach(lv => rows.push([staffId, staff?.name||'', lv.from, lv.to, lv.type||'', lv.halfDay?'1':'0', lv.halfWhich||'', (lv.note||'').replaceAll(',',' ')]));
  const csv = rows.map(r=>r.join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `leave_${staffId}_${year}.csv`; a.click();
  URL.revokeObjectURL(url);
}

function init() {
  state.loadAllData?.(); // fall back-safe
  // show staff info
  const s = (state.SETTINGS.staff||[]).find(x => x.id === staffId);
  if (!s) {
    alert('Δεν βρέθηκε εργαζόμενος.');
    location.href = 'leave.html';
    return;
  }
  $('emp-name').textContent = s.name;
  $('emp-role').textContent = s.role || '';

  populateYears('ef-year');
  $('ef-year').addEventListener('change', renderTable);
  $('ef-add').addEventListener('click', ()=> openEditor(null));
  $('ef-export').addEventListener('click', exportCSV);

  renderTable();
}

document.addEventListener('DOMContentLoaded', init);
