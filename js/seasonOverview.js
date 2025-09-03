// js/seasonOverview.js
import * as state from './state.js';
import * as utils from './utils.js';

export function renderSeasonOverview() {
    const tableBody = document.getElementById('so-table-body');
    const titleEl = document.getElementById('so-title');
    if (!tableBody || !titleEl) return;
    titleEl.textContent = state.activeSeason === 'all' ? 'All Productions' : `Season ${state.activeSeason}-${parseInt(state.activeSeason) + 1}`;
    const prods = state.productions.filter(p => state.activeSeason === 'all' || utils.getSeasonForDate(utils.parseDate(p.rehearsalStart)) == state.activeSeason);
    tableBody.innerHTML = prods.map(prod => {
        const counts = Object.values(prod.comments).reduce((acc, val) => {
            const act = (val.activity || '').toUpperCase();
            if (['Π', '2Π'].includes(act)) acc.total++;
            if (['ΑΚ', 'ΑΚ2'].includes(act)) acc.cancelled++;
            return acc;
        }, { total: 0, cancelled: 0 });
        return `<tr><td class="px-4 py-4">${prod.name}</td><td><input class="so-input" value="${prod.code || ''}"></td><td><input class="so-input" value="${prod.duration || ''}"></td><td><input class="so-input" value="${prod.actors || ''}"></td><td><input class="so-input" value="${prod.intervals || ''}"></td><td><input class="so-input" value="${prod.ageSuitability || ''}"></td><td>${counts.total}</td><td>${counts.cancelled}</td></tr>`;
    }).join('');
}

export function initializeSeasonOverview() {
    // No event listeners needed for this module yet
}