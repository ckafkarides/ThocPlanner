// js/state.js
import { getSeasonForDate, parseDate, formatDateKey } from './utils.js';

// --- GLOBAL STATE & SETTINGS ---
export let SETTINGS = {};
export let productions = [];
export let activeTabId = 'gantt';
export const today = new Date();
export const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
export let globalCurrentDate = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
export let activeSeason = getSeasonForDate(todayUTC).toString();

// --- STATE MODIFIERS ---
export const setGlobalCurrentDate = (newDate) => { globalCurrentDate = newDate; };
export const setActiveSeason = (newSeason) => { activeSeason = newSeason; };
export const setActiveTabId = (newTabId) => { activeTabId = newTabId; };

// --- DATA PERSISTENCE ---
export function saveProductions() {
    localStorage.setItem('theatreGanttProductions', JSON.stringify(productions));
}

export function saveSettings() {
    localStorage.setItem('theatreAppSettings', JSON.stringify(SETTINGS));
}

export function loadAllData() {
    try {
        const savedSettings = localStorage.getItem('theatreAppSettings');
        if (savedSettings) SETTINGS = JSON.parse(savedSettings); else throw new Error();
    } catch (e) {
        SETTINGS = {
            spaces: [{ id: 1, code: "ΚΣ", name: "Κεντρική Σκηνή", color: "#3b82f6" }, { id: 2, code: "ΝΣ", name: "Νέα Σκηνή", color: "#10b981" }],
            staff: [{ id: 1, name: "ΧΑΡΗΣ ΚΑΥΚΑΡΙΔΗΣ", role: "ΤΕΧΝΙΚ. ΠΡΟΪΣΤ./ΣΥΝΤΟΝΙΣΤΗΣ", otGroup: 'GROUP_A' }],
            highlightingRules: [
                { id: 100, type: 'gantt', barType: 'rehearsal', color: '#A5D8FF' }, { id: 101, type: 'gantt', barType: 'tech', color: '#42A5F5' }, { id: 102, type: 'gantt', barType: 'perf', color: '#FFB74D' },
                { id: 20, type: 'cellText', text: 'Π,2Π,ΜΠ,2ΜΠ,ΟΠ,2ΟΠ,ΔΠ,ΓΠ', color: '#FFB74D' },
                { id: 40, type: 'cellText', text: 'ΑΚ,ΑΚ2', color: '#EF5350' },
                { id: 50, type: 'cellText', text: 'Δ', color: '#A5D8FF' },
                { id: 200, type: 'weekday', day: 1, color: '#f3f4f6' }, { id: 301, type: 'holiday', date: '01/01', color: '#E0E0E0' },
            ]
        };
    }
    try {
        const saved = localStorage.getItem('theatreGanttProductions');
        if (saved) productions = JSON.parse(saved);
        else {
            productions = [{
                id: Date.now(), season: '2025', code: 'A25-01', name: 'Sample Production',
                rehearsalStart: '01/09/2025', rehearsalEnd: '14/10/2025', techStart: '15/10/2025', techEnd: '24/10/2025', perfStart: '25/10/2025', perfEnd: '18/11/2025', premiere: '25/10/2025',
                comments: { '2025-09-01': { activity: 'Δ', time: '10:00-18:00', space: 'ΚΣ' }, '2025-10-25': { activity: 'Π', space: 'ΚΣ', time: '20:00-22:00' } },
                duration: 120, actors: 8, intervals: 1, ageSuitability: '12+'
            }];
            saveProductions();
        }
    } catch (e) {
        productions = [];
    }
}


// --- DATA ACCESS HELPERS ---
export const getGlobalHighlightColor = (date) => {
    for (const rule of (SETTINGS.highlightingRules || [])) {
        switch (rule.type) {
            case 'weekday': if (date.getUTCDay() === parseInt(rule.day)) return rule.color; break;
            case 'weekdayRange':
                const s = parseDate(rule.start), e = parseDate(rule.end);
                if (s && e && date >= s && date <= e && date.getUTCDay() === parseInt(rule.day)) return rule.color;
                break;
            case 'holiday':
                const [d, m] = (rule.date || '').split('/');
                if (date.getUTCDate() === parseInt(d, 10) && date.getUTCMonth() + 1 === parseInt(m, 10)) return rule.color;
                break;
            case 'specificDate':
                const ruleDate = parseDate(rule.date);
                if (ruleDate && date.getTime() === ruleDate.getTime()) return rule.color;
                break;
        }
    }
    return null;
};

export const getProductionsForDate = (date) => {
    const dateKey = formatDateKey(date);
    const activeProductions = [];
    productions.forEach(prod => {
        const event = prod.comments[dateKey];
        let timeline = null;
        const checkPeriod = (startStr, endStr, barType) => {
            const start = parseDate(startStr), end = parseDate(endStr);
            if (!timeline && date && start && end && date >= start && date <= end) {
                const rule = (SETTINGS.highlightingRules || []).find(r => r.type === 'gantt' && r.barType === barType);
                if (rule) timeline = { type: barType, color: rule.color };
            }
        };
        checkPeriod(prod.rehearsalStart, prod.rehearsalEnd, 'rehearsal');
        checkPeriod(prod.techStart, prod.techEnd, 'tech');
        checkPeriod(prod.perfStart, prod.perfEnd, 'perf');
        if (event || timeline) {
            activeProductions.push({ prod, event: event || null, timeline: timeline || { color: 'transparent', type: '' } });
        }
    });
    return activeProductions;
};

export const scrollToTodayInGantt = () => {
    const wrapper = document.getElementById('gantt-grid-wrapper');
    const todayCell = document.querySelector('.gantt-unified-grid .today-highlight');
    if (wrapper && todayCell) {
        const scrollPos = todayCell.offsetLeft - (wrapper.offsetWidth / 2) + (todayCell.offsetWidth / 2);
        wrapper.scrollLeft = scrollPos;
    }
};

// --- THIS IS THE NEW FUNCTION THAT FIXES THE PROBLEM ---
export function deleteProductionById(idToDelete) {
    const numericId = parseInt(idToDelete, 10);
    productions = productions.filter(p => p.id !== numericId);
}