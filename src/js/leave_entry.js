// src/js/leave_entry.js
import * as state from './state.js';
import * as leaveStore from './leaveStore.js';
import { parseOcrText } from './leave_parser.js';

const $ = (id) => document.getElementById(id);

function populateYears() {
  const sel = $('lv-year');
  const nowY = new Date().getUTCFullYear();
  [nowY-1, nowY, nowY+1].forEach(y => {
    const o = document.createElement('option');
    o.value = y; o.textContent = y; if (y === nowY) o.selected = true;
    sel.appendChild(o);
  });
}

function populateStaff() {
  const sel = $('lv-staff');
  const arr = state.SETTINGS.staff || [];
  sel.innerHTML = arr.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
}

function countLeaveDaysInMonth(staffId, year, mi) {
  const list = leaveStore.listForStaff(staffId, year);
  if (!list.length) return 0;
  const daysInMonth = new Date(Date.UTC(year, mi+1, 0)).getUTCDate();
  let cnt = 0;
  for (const lv of list) {
    const from = new Date(lv.from+'T00:00:00Z');
    const to = new Date(lv.to+'T00:00:00Z');
    for (let d=1; d<=daysInMonth; d++) {
      const cur = new Date(Date.UTC(year, mi, d));
      if (cur >= from && cur <= to) cnt++;
    }
  }
  return cnt;
}

function buildGrid() {
  const year = parseInt($('lv-year').value,10);
  const grid = $('lv-grid');
  const staffList = state.SETTINGS.staff || [];
  const search = (($('lv-search').value)||'').toUpperCase();
  const months = [...Array(12)].map((_,i)=>i);

  let html = '<table class="min-w-full border ws-table"><thead><tr><th class="px-2 py-1 text-left">Staff</th>';
  months.forEach(m => html += `<th class="px-2 py-1 text-center">${m+1}</th>`);
  html += '</tr></thead><tbody>';

  staffList.forEach(s => {
    if (search && !(`${s.name} ${s.role||''}`.toUpperCase().includes(search))) return;
    html += `<tr data-staff-id="${s.id}"><td class="px-2 py-1 text-sm"><a class="text-blue-600 hover:underline" target="_blank" href="leave_employee.html?staffId=${s.id}&year=${year}">${s.name}</a></td>`;
    months.forEach(m => {
      const days = countLeaveDaysInMonth(s.id, year, m);
      const chip = days>0 ? `<span class="text-xs px-2 py-1 rounded" style="background:#e5e7eb;border:1px solid #d1d5db">${days}</span>` : '';
      html += `<td class="px-2 py-1 text-center">${chip}</td>`;
    });
    html += '</tr>';
  });

  html += '</tbody></table>';
  grid.innerHTML = html;
}

function saveCurrentForm() {
  const year = parseInt($('lv-year').value,10);
  const staffId = $('lv-staff').value;
  const type = $('lv-type').value;
  const from = $('lv-from').value;
  const to = $('lv-to').value || from;
  const halfDay = $('lv-half').checked;
  const halfWhich = halfDay ? $('lv-half-which').value : null;
  const note = $('lv-note').value.trim();

  if (!staffId || !from) { alert('Επιλέξτε υπάλληλο και ημερομηνία'); return; }
  leaveStore.addLeave({ staffId, year, from, to, type, halfDay, halfWhich, note });
  buildGrid();
  alert('Η άδεια καταχωρήθηκε.');
}

function clearForm() {
  $('lv-type').value = 'Α';
  $('lv-from').value = '';
  $('lv-to').value = '';
  $('lv-half').checked = false;
  $('lv-note').value = '';
}

async function runOcr() {
  const file = $('lv-file').files[0];
  if (!file) { alert('Επιλέξτε αρχείο'); return; }
  const status = $('lv-ocr-status');
  status.textContent = 'Ανάλυση...';
  try {
    const { data } = await Tesseract.recognize(file, 'ell+eng');
    const parsed = parseOcrText(data.text || '');
    let staffId = null;
    if (parsed.staffGuess) {
      const guess = parsed.staffGuess.replace(/\s+/g,' ').trim();
      const hit = (state.SETTINGS.staff||[]).find(s => (s.name||'').toUpperCase().includes(guess));
      if (hit) staffId = hit.id;
    }
    if (staffId) $('lv-staff').value = staffId;
    if (parsed.type) $('lv-type').value = parsed.type;
    if (parsed.from) $('lv-from').value = parsed.from;
    if (parsed.to) $('lv-to').value = parsed.to;
    if (parsed.halfDay) { $('lv-half').checked = true; $('lv-half-which').value = parsed.halfWhich || 'AM'; }
    status.textContent = 'Η ανάλυση ολοκληρώθηκε. Ελέγξτε και αποθηκεύστε.';
  } catch (e) {
    console.error(e);
    status.textContent = 'Σφάλμα OCR';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  state.loadAllData();
  populateYears();
  populateStaff();
  buildGrid();
  $('lv-year').addEventListener('change', buildGrid);
  $('lv-search').addEventListener('input', buildGrid);
  $('lv-save').addEventListener('click', saveCurrentForm);
  $('lv-clear').addEventListener('click', clearForm);
  $('lv-ocr').addEventListener('click', runOcr);
  $('lv-print').addEventListener('click', ()=>window.print());
  $('lv-export').addEventListener('click', ()=>exportCsv());
});

function exportCsv() {
  const year = parseInt($('lv-year').value,10);
  const staffList = state.SETTINGS.staff || [];
  const rows = [['staffId','name','from','to','type','halfDay','halfWhich','note']];
  staffList.forEach(s => {
    const list = leaveStore.listForStaff(s.id, year);
    list.forEach(lv => rows.push([s.id, s.name, lv.from, lv.to, lv.type, lv.halfDay?'1':'0', lv.halfWhich||'', (lv.note||'').replaceAll(',',' ')]));
  });
  const csv = rows.map(r=>r.join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `leave_${year}.csv`; a.click();
  URL.revokeObjectURL(url);
}
