import * as state from './state.js';
import * as utils from './utils.js';
import { initializeWeeklyProductionSchedule, renderWeeklyProductionSchedule } from './prodSchedule.js';

function updateNavLabels() {
  const dateStr = document.getElementById('nav-date-str');
  const weekStr = document.getElementById('nav-week-str');
  if (dateStr) dateStr.textContent = state.globalCurrentDate.toISOString().slice(0,10);
  if (weekStr) weekStr.textContent = `Έτος ${state.globalCurrentDate.getUTCFullYear()} / Εβδομάδα ${utils.getWeekNumber(state.globalCurrentDate)}`;
}

function rerender() {
  updateNavLabels();
  renderWeeklyProductionSchedule();
}

function changeDate(amount, unit) {
  if (unit === 'day') state.globalCurrentDate.setUTCDate(state.globalCurrentDate.getUTCDate() + amount);
  if (unit === 'week') state.globalCurrentDate.setUTCDate(state.globalCurrentDate.getUTCDate() + (amount*7));
  rerender();
}

document.addEventListener('DOMContentLoaded', () => {
  state.loadAllData();
  initializeWeeklyProductionSchedule();
  document.getElementById('nav-prev-week')?.addEventListener('click', () => changeDate(-1,'week'));
  document.getElementById('nav-prev-day')?.addEventListener('click', () => changeDate(-1,'day'));
  document.getElementById('nav-today')?.addEventListener('click', () => {
    const t = state.todayUTC || new Date();
    state.setGlobalCurrentDate(new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())));
    rerender();
  });
  document.getElementById('nav-next-day')?.addEventListener('click', () => changeDate(1,'day'));
  document.getElementById('nav-next-week')?.addEventListener('click', () => changeDate(1,'week'));
  document.getElementById('nav-goto-btn')?.addEventListener('click', () => {
    document.getElementById('goto-date-input').valueAsDate = state.globalCurrentDate;
    document.getElementById('goto-modal').classList.remove('hidden');
  });
  document.getElementById('cancel-goto-btn')?.addEventListener('click', () => document.getElementById('goto-modal').classList.add('hidden'));
  document.getElementById('submit-goto-btn')?.addEventListener('click', () => {
    const v = document.getElementById('goto-date-input').value;
    if (v) {
      const [y,m,d] = v.split('-').map(Number);
      state.setGlobalCurrentDate(new Date(Date.UTC(y,m-1,d)));
      document.getElementById('goto-modal').classList.add('hidden');
      rerender();
    }
  });
  rerender();
});
