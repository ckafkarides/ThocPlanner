
import * as state from './state.js';
import * as utils from './utils.js';
import { renderMobileHeader } from './m_common.js';
import { startOfISOWeek, endOfISOWeek, weekLabelFor } from './m_state.js';

function collectEventsForDate(d){
  const key = utils.formatDateKey(d);
  const out = [];
  (state.productions || []).forEach(p => {
    const ev = p && p.comments && p.comments[key];
    if (ev) out.push({ prod: p, ev });
  });
  return out;
}

function renderWeek(){
  state.loadAllData?.();
  renderMobileHeader('week');
  const base = state.globalCurrentDate instanceof Date ? new Date(state.globalCurrentDate) : new Date();
  const s = startOfISOWeek(base);
  const title = document.getElementById('w-title');
  const days = document.getElementById('w-days');
  const prev = document.getElementById('w-prev');
  const next = document.getElementById('w-next');
  if (!title || !days) return;
  title.textContent = weekLabelFor(base);
  if (prev) prev.onclick = () => {
    const n = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() - 7));
    state.setGlobalCurrentDate?.(n);
    renderWeek();
  };
  if (next) next.onclick = () => {
    const n = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + 7));
    state.setGlobalCurrentDate?.(n);
    renderWeek();
  };
  const items = [];
  for (let i = 0; i < 7; i++){
    const d = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate() + i));
    const evs = collectEventsForDate(d);
    const evHtml = evs.map(({ prod, ev }) => {
      const time = ev.time || '';
      const space = ev.space || '';
      const act = ev.activity || '';
      const code = prod?.code || '';
      return `<div class="text-[12px] leading-tight truncate">• ${time} ${space ? ('• ' + space) : ''} ${code} ${act ? ('• ' + act) : ''}</div>`;
    }).join('');
    items.push(`<div class="border rounded p-2">
      <div class="text-[12px] font-semibold mb-1">${utils.GREEK_DAYS[d.getUTCDay()]} ${utils.formatDate(d)}</div>
      ${evHtml || '<div class="text-[12px] text-gray-500 italic">—</div>'}
    </div>`);
  }
  days.innerHTML = items.join('');
}
document.addEventListener('DOMContentLoaded', renderWeek);
