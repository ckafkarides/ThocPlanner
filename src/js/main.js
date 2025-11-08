
// === Global Highlighter (non-intrusive DOM pass) ===
function __tp_getHighlightClassFromText(t) {
    const txt = (t || '').toUpperCase();
    if (/(^|\b)(Π|2Π|ΜΠ|2ΜΠ)(\b|$)/.test(txt)) return 'highlight-perf';
    if (/(^|\b)(ΠΕΡ|2ΠΕΡ|ΜΠΕΡ|2ΜΠΕΡ)(\b|$)/.test(txt)) return 'highlight-perf-period';
    if (/(^|\b)(ΕΡ)(\b|$)/.test(txt)) return 'highlight-rehearsal';
    return '';
}

// Build a space color map from state.SETTINGS.spaces
function __tp_getSpaceColorMap() {
    try {
        const arr = (window.__tp_spaceCache && window.__tp_spaceCache.length) ? window.__tp_spaceCache : ( (window.state && window.state.SETTINGS && window.state.SETTINGS.spaces) || [] );
        const map = {};
        (arr || []).forEach(s => { if (s && s.code) map[s.code.toUpperCase()] = s.color || '#000'; });
        window.__tp_spaceCache = arr;
        return map;
    } catch (e) {
        return {};
    }
}

function applyGlobalHighlights() {
    // Highlight rows by event code
    const rows = document.querySelectorAll('.production-row');
    rows.forEach(row => {
        const txt = row.textContent || '';
        const cls = __tp_getHighlightClassFromText(txt);
        if (cls) row.classList.add(cls);
    });

    // Space indicators: wrap known codes in bold + color
    const spaceMap = __tp_getSpaceColorMap();
    if (Object.keys(spaceMap).length) {
        rows.forEach(row => {
            if (row.querySelector('.space-indicator')) return; // already formatted
            let html = row.innerHTML;
            Object.entries(spaceMap).forEach(([code, color]) => {
                // replace standalone code tokens (avoid inside tags by simple guard)
                const pattern = new RegExp(`(>[^<]*)\b(${code})\b`, 'g');
                html = html.replace(pattern, (m, pre, token) => {
                    return `${pre}<span class="space-indicator" style="color:${color}">${token}</span>`;
                });
            });
            row.innerHTML = html;
        });
    }
}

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
    applyGlobalHighlights();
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