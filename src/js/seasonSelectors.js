// js/seasonSelectors.js
import * as state from './state.js';
import { updateAllViews } from './main.js';

export function initializeSeasonSelectors() {
    const seasonSelector = document.getElementById('season-selector');
    if (!seasonSelector) return;

    const populateSelector = (selector) => {
        selector.innerHTML = '<option value="all">All Seasons</option>';
        const startYear = 2024;
        for(let i = 0; i < 15; i++) {
            const year = startYear + i;
            selector.innerHTML += `<option value="${year}">Season ${year}-${year + 1}</option>`;
        }
        selector.value = state.activeSeason;
    };
    populateSelector(seasonSelector);

    seasonSelector.addEventListener('change', (e) => {
        state.setActiveSeason(e.target.value);
        if(state.activeSeason !== 'all') {
            state.setGlobalCurrentDate(new Date(Date.UTC(parseInt(state.activeSeason), 7, 15)));
        }
        updateAllViews(true);
    });
}