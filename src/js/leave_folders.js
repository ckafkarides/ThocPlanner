// src/js/leave_folders.js
import * as state from './state.js';
import * as leaveStore from './leaveStore.js';

const $ = (id) => document.getElementById(id);

function populateYears() {
  const sel = $('lf-year');
  const nowY = new Date().getUTCFullYear();
  [nowY-1, nowY, nowY+1].forEach(y => {
    const o = document.createElement('option');
    o.value = y; o.textContent = y; if (y === nowY) o.selected = true;
    sel.appendChild(o);
  });
}

function renderFolders() {
  const year = parseInt($('lf-year').value,10);
  const search = ($('lf-search').value || '').toUpperCase();
  const wrap = $('lf-folders');
  const staffList = (state.SETTINGS.staff || []).filter(s => 
    !search || (`${s.name} ${s.role||''}`.toUpperCase().includes(search))
  );

  if (staffList.length === 0) {
    wrap.innerHTML = '<div class="p-4 bg-white rounded shadow text-sm text-gray-500">Δεν βρέθηκε προσωπικό.</div>';
    return;
  }

  wrap.innerHTML = staffList.map(s => {
    const list = leaveStore.listForStaff(s.id, year);
    const totalDays = list.reduce((acc, lv) => acc + countDays(lv.from, lv.to, lv.halfDay), 0);
    return `
    <div class="bg-white rounded-lg shadow">
      <button class="w-full flex items-center justify-between p-3 text-left border-b toggle" data-staff="${s.id}">
        <div>
          <div class="font-semibold">${s.name}</div>
          <div class="text-xs text-gray-500">${s.role||''}</div>
        </div>
        <div class="text-sm"><span class="px-2 py-1 rounded bg-gray-100 border">${totalDays} ημέρες</span></div>
      </button>
      <div class="content p-3 hidden" id="folder-${s.id}">
        <div class="mb-3">
          <button class="add px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700" data-staff="${s.id}">+ Προσθήκη Άδειας</button>
        </div>
        <div class="overflow-auto">
          <table class="min-w-full border ws-table text-sm">
            <thead>
              <tr>
                <th class="px-2 py-1">Από</th>
                <th class="px-2 py-1">Έως</th>
                <th class="px-2 py-1">Τύπος</th>
                <th class="px-2 py-1">Μισή</th>
                <th class="px-2 py-1">Σχόλιο</th>
                <th class="px-2 py-1 text-right">Ενέργειες</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((lv,idx)=>rowHTML(s.id, idx, lv)).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
  }).join('');

  // Bind expand/collapse and buttons
  wrap.querySelectorAll('button.toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.staff;
      const el = document.getElementById('folder-'+id);
      el.classList.toggle('hidden');
    });
  });

  wrap.querySelectorAll('button.add').forEach(btn => {
    btn.addEventListener('click', () => openEditor({ staffId: parseInt(btn.dataset.staff,10), index: null }));
  });

  wrap.querySelectorAll('button.edit').forEach(btn => {
    btn.addEventListener('click', () => openEditor({
      staffId: parseInt(btn.dataset.staff,10),
      index: parseInt(btn.dataset.index,10)
    }));
  });

  wrap.querySelectorAll('button.delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const staffId = parseInt(btn.dataset.staff,10);
      const index = parseInt(btn.dataset.index,10);
      const year = parseInt($('lf-year').value,10);
      if (confirm('Διαγραφή άδειας;')) {
        leaveStore.removeLeave({ staffId, year, index });
        renderFolders();
      }
    });
  });
}

function rowHTML(staffId, idx, lv) {
  const half = lv.halfDay ? (lv.halfWhich||'') : '';
  return `<tr>
    <td class="px-2 py-1">${lv.from||''}</td>
    <td class="px-2 py-1">${lv.to||''}</td>
    <td class="px-2 py-1"><span class="px-2 py-0.5 rounded" style="background:${leaveStore.colorForType(lv.type)}22;border:1px solid ${leaveStore.colorForType(lv.type)}">${lv.type||''}</span></td>
    <td class="px-2 py-1">${half}</td>
    <td class="px-2 py-1">${(lv.note||'')}</td>
    <td class="px-2 py-1 text-right">
      <button class="edit text-blue-700 hover:underline" data-staff="${staffId}" data-index="${idx}">Επεξεργασία</button>
      <button class="delete ml-3 text-red-700 hover:underline" data-staff="${staffId}" data-index="${idx}">Διαγραφή</button>
    </td>
  </tr>`;
}

function countDays(from, to, halfDay) {
  if (!from || !to) return 0;
  const a = new Date(from);
  const b = new Date(to);
  const ms = (b - a) / (1000*60*60*24) + 1;
  const days = Math.max(0, Math.floor(ms));
  return halfDay ? (days - 0.5) : days;
}

function openEditor({ staffId, index }) {
  const year = parseInt($('lf-year').value,10);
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
          <input id="ef-from" type="date" class="border rounded p-2 w-full" value="${item.from||''}"/>
        </div>
        <div>
          <label class="text-xs">Έως</label>
          <input id="ef-to" type="date" class="border rounded p-2 w-full" value="${item.to||item.from||''}"/>
        </div>
        <div>
          <label class="text-xs">Τύπος</label>
          <select id="ef-type" class="border rounded p-2 w-full">
            ${['Α','Μ','Ε','ΑΙ','Ι','Π','ΑΠ','Σ'].map(t=>`<option ${t===item.type?'selected':''}>${t}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="text-xs">Μισή μέρα</label>
          <select id="ef-half" class="border rounded p-2 w-full">
            <option value="no" ${!item.halfDay?'selected':''}>Όχι</option>
            <option value="am" ${item.halfDay && item.halfWhich==='AM'?'selected':''}>Πρωί (AM)</option>
            <option value="pm" ${item.halfDay && item.halfWhich==='PM'?'selected':''}>Απόγ. (PM)</option>
          </select>
        </div>
        <div class="col-span-2">
          <label class="text-xs">Σχόλιο</label>
          <input id="ef-note" class="border rounded p-2 w-full" value="${(item.note||'').replace(/"/g,'&quot;')}" />
        </div>
      </div>
      <div class="mt-4 flex justify-end gap-2">
        <button id="ef-cancel" class="px-3 py-2 bg-gray-200 rounded hover:bg-gray-300">Ακύρωση</button>
        <button id="ef-save" class="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Αποθήκευση</button>
      </div>
    </div>
  `;
  document.body.appendChild(dlg);

  dlg.querySelector('#ef-cancel').addEventListener('click', ()=> dlg.remove());
  dlg.querySelector('#ef-save').addEventListener('click', ()=> {
    const from = dlg.querySelector('#ef-from').value;
    const to = dlg.querySelector('#ef-to').value || from;
    const type = dlg.querySelector('#ef-type').value;
    const halfSel = dlg.querySelector('#ef-half').value;
    const note = dlg.querySelector('#ef-note').value.trim();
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
    renderFolders();
  });
}

function bindHeader() {
  $('lf-expand-all').addEventListener('click', () => {
    document.querySelectorAll('#lf-folders .content').forEach(el => el.classList.remove('hidden'));
  });
  $('lf-collapse-all').addEventListener('click', () => {
    document.querySelectorAll('#lf-folders .content').forEach(el => el.classList.add('hidden'));
  });
  $('lf-year').addEventListener('change', renderFolders);
  $('lf-search').addEventListener('input', () => {
    // debounce not necessary here
    renderFolders();
  });
}

function init() {
  state.loadSettings();
  populateYears();
  bindHeader();
  renderFolders();
}

document.addEventListener('DOMContentLoaded', init);
