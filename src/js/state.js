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


// --- UNIVERSAL PRODUCTIONS API (single source of truth) ---
export function getAllProductions() {
    return Array.isArray(productions) ? productions : [];
}
export function addProduction(prod) {
    if (!prod) return;
    if (prod.id == null) {
        // Create an auto-increment id
        const maxId = (productions || []).reduce((m,p)=>Math.max(m, Number(p.id||0)), 0);
        prod.id = maxId + 1;
    }
    productions.push(prod);
    saveProductions();
    broadcastProductionsChanged();
}

export function broadcastProductionsChanged() {
    try {
        window.dispatchEvent(new CustomEvent('productions-changed', { detail: { at: Date.now() } }));
    } catch (e) { /* ignore if window not present */ }
}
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
            departments: [
                { code: "ΤΕΧ", name: "Τεχνικό", passcode: "1111" },
                { code: "ΦΩΤ", name: "Φωτισμός", passcode: "2222" },
                { code: "ΗΧ",  name: "Ήχος",    passcode: "3333" },
                { code: "ΣΚΗ", name: "Σκηνικά/Κοστούμια", passcode: "4444" },
                { code: "ΔΙΟ", name: "Διοίκηση/Παραγωγή", passcode: "5555" }
            ],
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
    // Evaluate all rules and return the color with the highest priority.
    // Priority comes from rule.priority (higher wins). If missing, we fallback:
    // specificDate: 400, holiday: 300, weekdayRange: 200, weekday: 100
    const rules = (SETTINGS.highlightingRules || []);
    let best = { prio: -Infinity, color: null };

    const defaultPrio = (t) => ({
        specificDate: 400,
        holiday: 300,
        weekdayRange: 200,
        weekday: 100,
    }[t] ?? 0);

    // Accept both "DD/MM/YYYY" and ISO "YYYY-MM-DD"
    const parseFlex = (s) => {
        if (!s) return null;
        // Try DD/MM/YYYY via utils.parseDate
        const dd = parseDate(s);
        if (dd) return dd;
        // Try ISO YYYY-MM-DD
        const m = /^\s*(\d{4})-(\d{2})-(\d{2})\s*$/.exec(s);
        if (m) {
            const [_, Y, M, D] = m;
            return new Date(Date.UTC(parseInt(Y,10), parseInt(M,10)-1, parseInt(D,10)));
        }
        return null;
    };

    for (const rule of rules) {
        if (!rule || !rule.type) continue;
        const prio = Number.isFinite(rule.priority) ? rule.priority : defaultPrio(rule.type);
        switch (rule.type) {
            case 'specificDate': {
                const rd = parseFlex(rule.date);
                if (rd && date.getTime() === rd.getTime()) {
                    if (prio > best.prio) best = { prio, color: rule.color };
                }
                break;
            }
            case 'holiday': {
                const [d, m] = (rule.date || '').split('/');
                const dd = parseInt(d, 10), mm = parseInt(m, 10);
                if (!isNaN(dd) && !isNaN(mm)) {
                    if (date.getUTCDate() === dd && (date.getUTCMonth() + 1) === mm) {
                        if (prio > best.prio) best = { prio, color: rule.color };
                    }
                }
                break;
            }
            case 'weekdayRange': {
                const s = parseFlex(rule.start), e = parseFlex(rule.end);
                const dayIdx = parseInt(rule.day, 10);
                if (s && e && !isNaN(dayIdx)) {
                    if (date >= s && date <= e && date.getUTCDay() === dayIdx) {
                        if (prio > best.prio) best = { prio, color: rule.color };
                    }
                }
                break;
            }
            case 'weekday': {
                const dayIdx = parseInt(rule.day, 10);
                if (!isNaN(dayIdx) && date.getUTCDay() === dayIdx) {
                    if (prio > best.prio) best = { prio, color: rule.color };
                }
                break;
            }
            default:
                break;
        }
    }
    return best.color;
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

// Unified delete that also persists and broadcasts
export function deleteProductionById(idToDelete) {
    const numericId = parseInt(idToDelete, 10);
    productions = (productions || []).filter(p => Number(p.id) != numericId);
    saveProductions();
    broadcastProductionsChanged();
}

// === Persistence ===
export function saveAllData() {
  try {
    localStorage.setItem('theatreAppSettings', JSON.stringify(SETTINGS));
  } catch (e) { console.warn('Failed to save settings', e); }
  try {
    localStorage.setItem('theatreAppProductions', JSON.stringify(productions));
  } catch (e) { console.warn('Failed to save productions', e); }
}


// === Load productions from localStorage if present ===
try {
  const _p = localStorage.getItem('theatreAppProductions');
  if (_p) productions = JSON.parse(_p);
} catch (e) { console.warn('Failed to load productions', e); }
// === Event update helpers ===
export function getProdEventRef(prodId, date) {
  const dateKey = typeof date === 'string' ? date : formatDateKey(date);
  const prod = productions.find(p => p.id === prodId);
  if (!prod) return { prod: null, dateKey, event: null };
  const event = (prod.comments && prod.comments[dateKey]) ? prod.comments[dateKey] : null;
  return { prod, dateKey, event };
}
export function updateProductionEvent({ prodId, date, patch }) {
  const { prod, dateKey } = getProdEventRef(prodId, date);
  if (!prod) return false;
  if (!prod.comments) prod.comments = {};
  const current = prod.comments[dateKey] || {};
  prod.comments[dateKey] = { ...current, ...patch };
  saveAllData();
  return true;
}
export function cancelProductionEvent({ prodId, date, reasonCode = 'ΑΚ' }) {
  return updateProductionEvent({ prodId, date, patch: { activity: reasonCode } });
}
export function changeEventSpace({ prodId, date, spaceCode }) {
  return updateProductionEvent({ prodId, date, patch: { space: spaceCode } });
}
export function changeEventTime({ prodId, date, time }) {
  return updateProductionEvent({ prodId, date, patch: { time } });
}


// Ensure every staff member has a deptCode; fallback to first department or 'ΔΙΟ'
function __ws_hydrateStaffDept() {
    try {
        const depts = (SETTINGS.departments || []);
        const fallback = (depts[0] && depts[0].code) || 'ΔΙΟ';
        (SETTINGS.staff || []).forEach(s => {
            if (!s.deptCode) s.deptCode = fallback;
        });
    } catch {}
}
try { __ws_hydrateStaffDept(); } catch {}
