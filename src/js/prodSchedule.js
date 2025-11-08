
// === Highlighting & Space helpers (safe-local) ===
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

// js/prodSchedule.js
import * as state from './state.js';
import * as utils from './utils.js';
import { shouldShowEntry } from './highlightUtils.js';

export function renderWeeklyProductionSchedule() {
    const gridEl = document.getElementById('ps-schedule-grid');
    if(!gridEl) return;
    gridEl.innerHTML = '';
    let dayOfWeek = state.globalCurrentDate.getUTCDay();
    let weekStartDate = new Date(state.globalCurrentDate);
    weekStartDate.setUTCDate(state.globalCurrentDate.getUTCDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    for (let i = 0; i < 7; i++) {
        const date = new Date(weekStartDate);
        date.setUTCDate(date.getUTCDate() + i);
        const dailyProdData = state.getProductionsForDate(date);
        let dailyEventsHtml = '';
        if (dailyProdData.length > 0) {
            dailyProdData.forEach(data => {
                if (!shouldShowEntry(data, date)) return;
                const { prod, event, timeline } = data;
                const eventDetails = event ? `${event.activity || ''} | ${event.time || ''} | ${formatSpaceIndicator(event.space)}` : 'Timeline Period';
                dailyEventsHtml += `<div class="production-row ${getHighlightClass(event ? event.activity : '')} ${getHighlightClass(event ? event.activity : '') }"><div class="timeline-indicator" style="background-color: ${timeline.color};"></div><div class="production-info"><div class="production-name truncate">${prod.name}</div><div class="event-details truncate">${eventDetails}</div></div></div>`;
            });
        }
        gridEl.innerHTML += `<div class="ps-day-col"><div class="ps-day-col-header"><div class="font-bold">${utils.GREEK_DAYS[date.getUTCDay()]}</div><div class="text-sm">${date.toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit' })}</div></div><div class="ps-day-col-body">${dailyEventsHtml || '<div class="text-sm text-gray-400">No activities.</div>'}</div></div>`;
    }
}

export function initializeWeeklyProductionSchedule() {
    document.getElementById('print-ps-btn')?.addEventListener('click', () => window.print());
}