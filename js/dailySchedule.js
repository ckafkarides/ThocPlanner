// js/dailySchedule.js
import * as state from './state.js';
import * as utils from './utils.js';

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
            const { prod, event, timeline } = data;
            const eventDetails = event ? `${event.activity} &bull; ${event.time || 'No time'} | ${event.space || 'No space'}` : 'Timeline Period';
            eventsHtml += `<div class="production-row p-1 text-sm rounded-md" style="background-color: ${utils.hexToRgba(timeline.color, 0.2)};"><div class="timeline-indicator rounded-l-md" style="background-color: ${timeline.color};"></div><div class="production-info"><div class="production-name font-bold">${prod.name}</div><div class="event-details text-xs">${eventDetails}</div></div></div>`;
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