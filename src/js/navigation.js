// js/navigation.js
import * as state from './state.js';
import * as utils from './utils.js';
import { updateAllViews } from './main.js';

// Tabs that should use season-based navigation (Prev/Next Season)
function isSeasonScopedTab() {
    return state.activeTabId === 'gantt' || state.activeTabId === 'seasonOverview';
}


function updateNavDisplay() {
    const navDateStr = document.getElementById('nav-date-str');
    const navWeekStr = document.getElementById('nav-week-str');
    const isSeasonView = (isSeasonScopedTab()) && state.activeSeason !== 'all';
    document.getElementById('nav-prev-week').innerHTML = isSeasonView ? '&#9664; Prev Season' : '&lt;&lt;';
    document.getElementById('nav-next-week').innerHTML = isSeasonView ? 'Next Season &#9654;' : '&gt;&gt;';
    document.getElementById('nav-prev-day').style.display = isSeasonView ? 'none' : 'inline-flex';
    document.getElementById('nav-next-day').style.display = isSeasonView ? 'none' : 'inline-flex';
    navDateStr.textContent = `${utils.GREEK_DAYS[state.globalCurrentDate.getUTCDay()]}, ${state.globalCurrentDate.getUTCDate()} ${utils.GREEK_MONTHS[state.globalCurrentDate.getUTCMonth()]} ${state.globalCurrentDate.getUTCFullYear()}`;
    navWeekStr.textContent = `Έτος ${state.globalCurrentDate.getUTCFullYear()} / Εβδομάδα ${utils.getWeekNumber(state.globalCurrentDate)}`;
}

export function initializeUniversalNav() {
    window.updateNavDisplay = updateNavDisplay; // Make it globally accessible for updateAllViews

    const changeDate = (amount, unit) => {
        const isSeasonView = (isSeasonScopedTab()) && state.activeSeason !== 'all';
        if (isSeasonView && unit === 'week') {
            const newSeason = (parseInt(state.activeSeason) + amount).toString();
            state.setActiveSeason(newSeason);
            document.getElementById('season-selector').value = newSeason;
            state.setGlobalCurrentDate(new Date(Date.UTC(parseInt(newSeason), 7, 15)));
        } else if (unit === 'day') {
            state.globalCurrentDate.setUTCDate(state.globalCurrentDate.getUTCDate() + amount);
        } else if (unit === 'week') {
            state.globalCurrentDate.setUTCDate(state.globalCurrentDate.getUTCDate() + (amount * 7));
        }
        updateAllViews(true);
    };

    document.getElementById('nav-prev-week').addEventListener('click', () => changeDate(-1, 'week'));
    document.getElementById('nav-prev-day').addEventListener('click', () => changeDate(-1, 'day'));
    document.getElementById('nav-today').addEventListener('click', () => {
        state.setGlobalCurrentDate(new Date(Date.UTC(state.today.getFullYear(), state.today.getMonth(), state.today.getDate())));
        state.setActiveSeason(utils.getSeasonForDate(state.globalCurrentDate).toString());
        updateAllViews(true);
        if (state.activeTabId === 'gantt') setTimeout(state.scrollToTodayInGantt, 100);
    });
    document.getElementById('nav-next-day').addEventListener('click', () => changeDate(1, 'day'));
    document.getElementById('nav-next-week').addEventListener('click', () => changeDate(1, 'week'));
    
    const gotoModal = document.getElementById('goto-modal');
    document.getElementById('nav-goto-btn').addEventListener('click', () => {
        document.getElementById('goto-date-input').valueAsDate = state.globalCurrentDate;
        gotoModal.classList.remove('hidden');
    });
    document.getElementById('cancel-goto-btn').addEventListener('click', () => gotoModal.classList.add('hidden'));
    document.getElementById('submit-goto-btn').addEventListener('click', () => {
        const dateInput = document.getElementById('goto-date-input').value;
        if (dateInput) {
            const [year, month, day] = dateInput.split('-').map(Number);
            state.setGlobalCurrentDate(new Date(Date.UTC(year, month - 1, day)));
            state.setActiveSeason(utils.getSeasonForDate(state.globalCurrentDate).toString());
            updateAllViews(true);
            gotoModal.classList.add('hidden');
        }
    });
}