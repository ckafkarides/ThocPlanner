// src/js/weekly_entry.js
import * as state from './state.js';
import * as utils from './utils.js';
import { initializeWeeklyStaffSchedule, renderWeeklyStaffSchedule } from './staffSchedule.js';

function updateNavLabel() {
  const el = document.getElementById('nav-week-str');
  if (!el) return;
  const y = state.globalCurrentDate.getUTCFullYear();
  const w = utils.getWeekNumber(state.globalCurrentDate);
  el.textContent = `Έτος ${y} / Εβδομάδα ${w}`;
}

function rerender() {
  updateNavLabel();
  renderWeeklyStaffSchedule();
}

document.addEventListener('DOMContentLoaded', () => {
  state.loadAllData();
  state.setActiveTabId('workSchedule');

  const changeDate = (amount, unit) => {
    if (unit === 'day') {
      state.globalCurrentDate.setUTCDate(state.globalCurrentDate.getUTCDate() + amount);
    } else if (unit === 'week') {
      state.globalCurrentDate.setUTCDate(state.globalCurrentDate.getUTCDate() + (amount * 7));
    }
    rerender();
  };
  document.getElementById('nav-prev-week')?.addEventListener('click', () => changeDate(-1, 'week'));
  document.getElementById('nav-prev-day')?.addEventListener('click', () => changeDate(-1, 'day'));
  document.getElementById('nav-today')?.addEventListener('click', () => {
    const t = state.todayUTC;
    state.setGlobalCurrentDate(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())));
    rerender();
  });
  document.getElementById('nav-next-day')?.addEventListener('click', () => changeDate(1, 'day'));
  document.getElementById('nav-next-week')?.addEventListener('click', () => changeDate(1, 'week'));
  document.getElementById('nav-goto-btn')?.addEventListener('click', () => {
    const modal = document.getElementById('goto-modal');
    document.getElementById('goto-date-input').valueAsDate = state.globalCurrentDate;
    modal.classList.remove('hidden');
  });
  document.getElementById('cancel-goto-btn')?.addEventListener('click', () => document.getElementById('goto-modal').classList.add('hidden'));
  document.getElementById('submit-goto-btn')?.addEventListener('click', () => {
    const dateInput = document.getElementById('goto-date-input').value;
    if (dateInput) {
      const [year, month, day] = dateInput.split('-').map(Number);
      state.setGlobalCurrentDate(new Date(Date.UTC(year, month - 1, day)));
      document.getElementById('goto-modal').classList.add('hidden');
      rerender();
    }
  });

  initializeWeeklyStaffSchedule();
  rerender();
});
