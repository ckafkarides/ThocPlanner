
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

// js/diary.js
import * as state from './state.js';
import * as utils from './utils.js';
import { shouldShowEntry } from './highlightUtils.js';

export function renderMonthlyDiary() {
    const monthYearEl = document.getElementById('md-month-year');
    const gridEl = document.getElementById('monthly-diary-grid');
    if (!monthYearEl || !gridEl) return;
    
    const currentMonth = state.globalCurrentDate.getUTCMonth();
    const currentYear = state.globalCurrentDate.getUTCFullYear();
    gridEl.innerHTML = '';
    monthYearEl.textContent = `${utils.GREEK_MONTHS[currentMonth]} ${currentYear}`;
    const firstDayOfMonth = new Date(Date.UTC(currentYear, currentMonth, 1));
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getUTCDate();
    
    let startDayOfWeek = firstDayOfMonth.getUTCDay();
    startDayOfWeek = (startDayOfWeek === 0) ? 6 : startDayOfWeek - 1;

    gridEl.innerHTML = utils.GREEK_DAYS_MONDAY_FIRST.map(name => `<div class="diary-header-cell">${name}</div>`).join('');

    for (let i = 0; i < startDayOfWeek; i++) { gridEl.innerHTML += `<div class="diary-day-cell other-month"></div>`; }
    
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(Date.UTC(currentYear, currentMonth, day));
        const dailyProdData = state.getProductionsForDate(date);
        let productionsHtml = '';
        if (dailyProdData.length > 0) {
            productionsHtml = '<div class="diary-events space-y-1 mt-1">';
            dailyProdData.forEach(data => {
                if (!shouldShowEntry(data, date)) return;
                const { prod, event, timeline } = data;
                const eventDetails = event ? `${event.activity || ''} | ${event.time || ''} | ${formatSpaceIndicator(event.space)}` : 'Timeline Period';
                productionsHtml += `<div class="production-row ${getHighlightClass(event ? event.activity : '')} ${getHighlightClass(event ? event.activity : '') }"><div class="timeline-indicator" style="background-color: ${timeline.color};" title="Production: ${prod.name}\nPhase: ${timeline.type || 'N/A'}"></div><div class="production-info"><div class="production-name truncate">${prod.name}</div><div class="event-details truncate">${eventDetails}</div></div></div>`;
            });
            productionsHtml += '</div>';
        }
        const globalColor = state.getGlobalHighlightColor(date);
        const highlightStyle = globalColor ? `background-color: ${utils.hexToRgba(globalColor, 0.3)};` : '';
        gridEl.innerHTML += `<div class="diary-day-cell ${date.getTime() === state.todayUTC.getTime() ? 'today-highlight' : ''}" style="${highlightStyle}"><div class="diary-day-header">${day}</div>${productionsHtml}</div>`;
    }
}

export function initializeMonthlyDiary() {
    // This module currently only has a render function,
    // so the initialize function is empty.
    // If you add buttons or interactive elements to the diary, their listeners go here.
}