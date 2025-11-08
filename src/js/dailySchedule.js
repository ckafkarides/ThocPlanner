
// === Daily Inline Edit & Helpers ===
function getHighlightClass(act) {
  const t = (act || '').toUpperCase();
  // Highest priority: cancelled
  if (/(^|)(ΑΚ|ΑΚ2)(|$)/.test(t)) return 'highlight-cancelled';
  // Performance period
  if (/(^|)(ΠΕΡ|2ΠΕΡ|ΜΠΕΡ|2ΜΠΕΡ)(|$)/.test(t)) return 'highlight-perf-period';
  // Performance
  if (/(^|)(Π|2Π|ΜΠ|2ΜΠ)(|$)/.test(t)) return 'highlight-perf';
  // Rehearsal variants
  if (/(^|)(ΕΡ)(|$)/.test(t)) return 'highlight-rehearsal';
  if (/(^|)(Δ)(|$)/.test(t)) return 'highlight-drama';
  // Other events / rentals
  if (/(^|)(ΔΡ|ΕΝ)(|$)/.test(t)) return 'highlight-directing';
  return '';
}
function formatSpaceIndicator(spaceCode) {
  const code = (spaceCode || '').toUpperCase();
  try {
    const space = (state.SETTINGS.spaces || []).find(s => (s.code || '').toUpperCase() === code);
    const color = (space && space.color) ? space.color : '';
    return color ? `<span class="space-indicator" style="color:${color}">${code}</span>` : `<span class="space-indicator">${code}</span>`;
  } catch (e) {
    return `<span class="space-indicator">${code}</span>`;
  }
}


// === Highlighting & Space helpers (safe-local) ===

// js/dailySchedule.js
import * as state from './state.js';
import * as utils from './utils.js';
import { shouldShowEntry } from './highlightUtils.js';

export function renderDailySchedule() {
    const titleEl = document.getElementById('daily-schedule-title');
    const officialContainer = document.getElementById('official-schedule-container');
    const diaryTextarea = document.getElementById('personal-diary-textarea');
    if (!titleEl || !officialContainer || !diaryTextarea) return;

    titleEl.textContent = `Daily Schedule for ${utils.GREEK_DAYS[state.globalCurrentDate.getUTCDay()]}, ${state.globalCurrentDate.getUTCDate()} ${utils.GREEK_MONTHS[state.globalCurrentDate.getUTCMonth()]} ${state.globalCurrentDate.getUTCFullYear()}`;
    const dailyProdData = state.getProductionsForDate(state.globalCurrentDate);
    let eventsHtml = '';
    if (dailyProdData.length > 0) {
        dailyProdData.forEach(data => {
            if (!shouldShowEntry(data, state.globalCurrentDate)) return;
            const { prod, event, timeline } = data;
            const eventDetails = event ? `${event.activity} &bull; ${event.time || 'No time'} | ${formatSpaceIndicator(event.space)}` : 'Timeline Period';
            eventsHtml += `<div class="production-row ${getHighlightClass(event ? event.activity : '')} ${getHighlightClass(event ? event.activity : '') } p-1 text-sm rounded-md" style="background-color: ${utils.hexToRgba(timeline.color, 0.2)};"><div class="timeline-indicator rounded-l-md" style="background-color: ${timeline.color};"></div><div class="production-info"><div class="production-name font-bold">${prod.name}</div><div class="event-details truncate">${event ? `${event.activity || ""} • ${event.time || "—"} • ${formatSpaceIndicator(event.space)}` : "Timeline Period"}</div></div>
            <div class="actions ml-2"><button class="ds-edit px-2 py-1 border rounded text-xs" data-prod="${prod.id}" data-date="${utils.formatDateKey(state.globalCurrentDate)}">✎</button></div></div>`;
        });
    }
    officialContainer.innerHTML = eventsHtml || '<p class="text-gray-500">No official events for today.</p>';
    const diaryKey = `personal-diary-${utils.formatDate(state.globalCurrentDate)}`;
    diaryTextarea.value = localStorage.getItem(diaryKey) || '';
}

export function initializeDailySchedule() { 
    document.getElementById('personal-diary-textarea')?.addEventListener('blur', (e) => {
        const diaryKey = `personal-diary-${utils.formatDate(state.globalCurrentDate)}`;
        localStorage.setItem(diaryKey, e.target.value);
    });
    document.getElementById('print-daily-btn')?.addEventListener('click', () => window.print());
}

// === Daily Quick Editor Modal ===
import { updateAllViews } from './main.js';
import { getProdEventRef, updateProductionEvent } from './state.js';

function tp_openDailyEditor(prodId, dateKey) {
  const ref = getProdEventRef(prodId, dateKey);
  const event = ref.event || {};
  const spaces = (state.SETTINGS.spaces || []);
  const modal = document.createElement('div');
  modal.className = 'fixed inset-0 bg-black/30 flex items-center justify-center z-[9999]';
  modal.innerHTML = `
    <div class="bg-white p-4 rounded-lg w-[360px] shadow-xl">
      <div class="text-lg font-semibold mb-3">Quick Edit (${dateKey})</div>
      <label class="block text-sm mb-1">Activity/Status</label>
      <input id="de-activity" class="w-full p-2 border rounded mb-2" value="${(event.activity||'')}">
      <div class="text-xs text-gray-500 mb-2">Use ΑΚ/ΑΚ2 to cancel, or keep Π/ΠΕΡ/…</div>

      <label class="block text-sm mb-1">Time (HH:MM)</label>
      <input id="de-time" class="w-full p-2 border rounded mb-2" value="${(event.time||'')}">

      <label class="block text-sm mb-1">Space</label>
      <select id="de-space" class="w-full p-2 border rounded mb-4">
        ${spaces.map(s => `<option value="${s.code}" ${s.code === (event.space||'') ? 'selected' : ''}>${s.code} — ${s.name}</option>`).join('')}
      </select>

      <div class="flex justify-end gap-2">
        <button id="de-close" class="px-3 py-1 border rounded">Close</button>
        <button id="de-save" class="px-3 py-1 bg-indigo-600 text-white rounded">Save</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.querySelector('#de-close').onclick = close;
  modal.querySelector('#de-save').onclick = () => {
    const patch = {
      activity: modal.querySelector('#de-activity').value.trim(),
      time: modal.querySelector('#de-time').value.trim(),
      space: modal.querySelector('#de-space').value
    };
    updateProductionEvent({ prodId, date: dateKey, patch });
    close();
    updateAllViews(true);
  };
}



// === Daily Quick Editor Modal (reinjected) ===

// Bind once
(function ensureDailyEditListenerBound(){
  if (window.__tp_daily_edit_bound) return;
  window.__tp_daily_edit_bound = true;
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.ds-edit');
    if (!btn) return;
    const prodId = parseInt(btn.dataset.prod, 10);
    const dateKey = btn.dataset.date;
    tp_openDailyEditor(prodId, dateKey);
  }, true);
})();
