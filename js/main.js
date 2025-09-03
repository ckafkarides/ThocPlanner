// js/main.js

import * as state from './state.js';
import { initializeUniversalNav } from './navigation.js';
import { initializeTabs } from './tabs.js';
import { initializeGanttChart, renderGanttChart } from './gantt.js';
import { initializeMonthlyDiary, renderMonthlyDiary } from './diary.js';
import { initializeDailySchedule, renderDailySchedule } from './dailySchedule.js';
import { initializeWeeklyProductionSchedule, renderWeeklyProductionSchedule } from './prodSchedule.js';
import { initializeWeeklyStaffSchedule, renderWeeklyStaffSchedule } from './staffSchedule.js';
import { initializeSeasonOverview, renderSeasonOverview } from './seasonOverview.js';
import { initializeSettings, renderAllSettings } from './settings.js';
import { initializeSeasonSelectors } from './seasonSelectors.js';
import { initializeReplicator } from './replicator.js';

// Central function to refresh the UI
export function updateAllViews(force = false) {
    if (window.updateNavDisplay) window.updateNavDisplay();
    if (force || state.activeTabId === 'gantt') { renderGanttChart(); }
    if (force || state.activeTabId === 'diary') { renderMonthlyDiary(); }
    if (force || state.activeTabId === 'prodSchedule') { renderWeeklyProductionSchedule(); }
    if (force || state.activeTabId === 'workSchedule') { renderWeeklyStaffSchedule(); }
    if (force || state.activeTabId === 'settings') { renderAllSettings(); }
    if (force || state.activeTabId === 'seasonOverview') { renderSeasonOverview(); }
    if (force || state.activeTabId === 'dailySchedule') { renderDailySchedule(); }
}

// Main application startup logic
document.addEventListener('DOMContentLoaded', () => {
    state.loadAllData();
    initializeUniversalNav();
    initializeTabs();
    initializeSettings();
    initializeGanttChart();
    initializeSeasonSelectors();
    initializeSeasonOverview();
    initializeMonthlyDiary();
    initializeDailySchedule();
    initializeWeeklyProductionSchedule();
    initializeWeeklyStaffSchedule();
    initializeReplicator();
    updateAllViews(true);
});