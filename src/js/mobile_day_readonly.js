
import * as state from './state.js';
import * as utils from './utils.js';
import { renderMobileHeader } from './m_common.js';
import { setCurrentDate, clampToThisAndNextWeek } from './m_state.js';

function collectEventsForDate(d){
  const key = utils.formatDateKey(d);
  const out = [];
  (state.productions || []).forEach(p => {
    const ev = p && p.comments && p.comments[key];
    if (ev) out.push({ prod: p, ev });
  });
  return out;
}

function go(deltaDays){
  const base = state.globalCurrentDate instanceof Date ? new Date(state.globalCurrentDate) : new Date();
  const next = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + deltaDays));
  setCurrentDate(next);
  state.setGlobalCurrentDate?.(next);
  renderDay();
}

function renderDay(){
  state.loadAllData?.();
  renderMobileHeader('day');
  const base = state.globalCurrentDate instanceof Date ? new Date(state.globalCurrentDate) : new Date();
  const d = clampToThisAndNextWeek(base);
  const title = document.getElementById('d-title');
  const list = document.getElementById('d-list');
  const prev = document.getElementById('d-prev');
  const next = document.getElementById('d-next');
  if (!title || !list) return;
  if (prev) prev.onclick = () => go(-1);
  if (next) next.onclick = () => go(+1);
  title.textContent = `${utils.GREEK_DAYS[d.getUTCDay()]} • ${utils.formatDate(d)}`;
  const events = collectEventsForDate(d);
  if (!events.length){
    list.innerHTML = `<div class="text-sm text-gray-500 italic">Δεν υπάρχουν καταχωρημένα συμβάντα.</div>`;
    return;
  }
  list.innerHTML = events.map(({ prod, ev }) => {
    const name = `${prod?.code || ''} — ${prod?.name || ''}`.trim();
    const time = ev.time || '';
    const space = ev.space || '';
    const act = ev.activity || '';
    return `<div class="border rounded p-2">
      <div class="text-[12px] font-semibold">${name}</div>
      <div class="text-[12px]">${time} ${space ? ('• ' + space) : ''} ${act ? ('• ' + act) : ''}</div>
    </div>`;
  }).join('');
}
document.addEventListener('DOMContentLoaded', renderDay);
