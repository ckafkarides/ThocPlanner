
import * as state from './state.js';
import * as utils from './utils.js';
import { renderMobileHeader } from './m_common.js';

function collectEventsForDate(d){
  const key = utils.formatDateKey(d);
  const out = [];
  (state.productions || []).forEach(p => {
    const ev = p && p.comments && p.comments[key];
    if (ev) out.push({ prod: p, ev });
  });
  return out;
}

function renderMonth(){
  state.loadAllData?.();
  renderMobileHeader('month');
  const now = state.globalCurrentDate instanceof Date ? new Date(state.globalCurrentDate) : new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const header = document.getElementById('m-month-header');
  const grid = document.getElementById('m-month-grid');
  if (!grid || !header) return;
  header.textContent = `${utils.GREEK_MONTHS[month]} ${year}`;
  const firstOfMonth = new Date(Date.UTC(year, month, 1));
  const lastOfMonth = new Date(Date.UTC(year, month + 1, 0));
  const dow = (firstOfMonth.getUTCDay() + 6) % 7;
  const daysInMonth = lastOfMonth.getUTCDate();
  const cells = [];
  for (let i = 0; i < dow; i++) cells.push({ blank: true });
  for (let day = 1; day <= daysInMonth; day++){
    const d = new Date(Date.UTC(year, month, day));
    const events = collectEventsForDate(d);
    cells.push({ d, events });
  }
  grid.innerHTML = cells.map(c => {
    if (c.blank) return `<div class="h-16"></div>`;
    const label = c.d.getUTCDate();
    const evs = (c.events || []).slice(0, 3).map(({ prod, ev }) => {
      const time = (ev.time || '').trim();
      const space = (ev.space || '').trim();
      const act = (ev.activity || '').trim();
      const badge = act ? `<span class="text-[10px] px-1 py-[1px] border rounded">${act}</span>` : '';
      const line = [time, space, prod?.code || ''].filter(Boolean).join(' • ');
      return `<div class="text-[10px] leading-tight truncate">${badge} ${line}</div>`;
    }).join('');
    return `<div class="h-16 border border-gray-200 rounded px-1 py-1">
      <div class="text-[11px] font-semibold mb-1">${label}</div>
      ${evs || ''}
    </div>`;
  }).join('');
}
document.addEventListener('DOMContentLoaded', renderMonth);
