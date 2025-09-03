// js/diary.js
import * as state from './state.js';
import * as utils from './utils.js';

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
                const { prod, event, timeline } = data;
                const eventDetails = event ? `${event.activity || ''} | ${event.time || ''} | ${event.space || ''}` : 'Timeline Period';
                productionsHtml += `<div class="production-row"><div class="timeline-indicator" style="background-color: ${timeline.color};" title="Production: ${prod.name}\nPhase: ${timeline.type || 'N/A'}"></div><div class="production-info"><div class="production-name truncate">${prod.name}</div><div class="event-details truncate">${eventDetails}</div></div></div>`;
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