// js/staffSchedule.js
import * as state from './state.js';
import * as utils from './utils.js';
import * as leaveStore from './leaveStore.js';

const CONFIG = { UNLOCK_CODE: '1201', OVERTIME_THRESHOLDS: { GROUP_A: (37 * 60) + 30, GROUP_B: 38 * 60 } };
let currentWeekData = null, staffSubView = 'planned', isPastWeekUnlocked = false, hasUnsavedChanges = false;
let activeDeptCode = null, deptUnlocked = false;
const WS_DEPT_TAG_ONLY = true;

function __applyLeaveTintsAndLocks() {
    try {
        const year = state.globalCurrentDate.getUTCFullYear();
        const week = utils.getWeekNumber(state.globalCurrentDate);
        const weekStartDate = utils.getDateOfISOWeek(week, year);
        const staffList = (state.SETTINGS.staff || []);
        const inputs = document.querySelectorAll('.ws-table input[data-emp-index][data-day-index][data-shift-index]');
        inputs.forEach(inp => {
            const empIndex = parseInt(inp.dataset.empIndex, 10);
            const dayIndex = parseInt(inp.dataset.dayIndex, 10);
            const shiftIndex = parseInt(inp.dataset.shiftIndex, 10);
            const staff = staffList[empIndex];
            if (!staff) return;
            const cellDate = new Date(weekStartDate); cellDate.setUTCDate(cellDate.getUTCDate() + dayIndex);
            const lv = leaveStore.isOnLeave({ staffId: staff.id, date: cellDate, year, shiftIndex });
            const td = inp.closest('td') || inp.parentElement;
            if (lv && td) {
                const color = leaveStore.colorForType(lv.type);
                td.style.background = color + '22';
                td.title = `ΑΔΕΙΑ: ${lv.type}${lv.halfDay?` (${lv.halfWhich||''})`:''}${lv.note?` — ${lv.note}`:''}`;
                if (!deptUnlocked) {
                    inp.setAttribute('readonly','readonly');
                    inp.classList.add('opacity-60','cursor-not-allowed');
                }
            } else if (td) {
                td.style.background = '';
                td.title = '';
                inp.removeAttribute('readonly');
                inp.classList.remove('opacity-60','cursor-not-allowed');
            }
        });
    } catch (e) { console.warn('leave tint apply failed', e); }
}

const formatMinutes = totalMinutes => { if (totalMinutes <= 0) return "0:00"; const h = Math.floor(totalMinutes / 60); const m = totalMinutes % 60; return `${h}:${m.toString().padStart(2, '0')}`; };
const calculateMinutes = (timeRange) => { if (!timeRange || !timeRange.includes('-')) return 0; const [startStr, endStr] = timeRange.split('-'); const [startH, startM] = startStr.split(':').map(Number); const [endH, endM] = endStr.split(':').map(Number); if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return 0; let start = new Date(2000, 0, 1, startH, startM); let end = new Date(2000, 0, 1, endH, endM); if (end < start) end.setDate(end.getDate() + 1); return (end - start) / 60000; };
const calculateWeeklyTotalMinutes = schedule => (schedule || []).flat().reduce((total, shift) => total + calculateMinutes(shift.time), 0);

const calculateAfterHoursMinutes = (timeRange) => {
    if (!timeRange || !timeRange.includes('-')) return 0;
    const [startStr, endStr] = timeRange.split('-');
    const [startH, startM] = startStr.split(':').map(Number);
    const [endH, endM] = endStr.split(':').map(Number);
    if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return 0;
    let start = new Date(2000, 0, 1, startH, startM);
    let end = new Date(2000, 0, 1, endH, endM);
    if (end < start) end.setDate(end.getDate() + 1);
    let afterHoursStart = new Date(2000, 0, 1, 18, 0);
    if (end <= afterHoursStart) return 0;
    if (start >= afterHoursStart) return (end - start) / 60000;
    return (end - afterHoursStart) / 60000;
};
const calculateWeeklyAfterHours = schedule => (schedule || []).flat().reduce((total, shift) => total + calculateAfterHoursMinutes(shift.time), 0);

export function renderWeeklyStaffSchedule() {
    const contentArea = document.getElementById('ws-content-area');
    const mainTitle = document.getElementById('ws-main-title');
    const mainSubtitle = document.getElementById('ws-main-subtitle');
    if(!contentArea || !mainTitle || !mainSubtitle) return;

    isPastWeekUnlocked = false;
    const year = state.globalCurrentDate.getUTCFullYear();
    const week = utils.getWeekNumber(state.globalCurrentDate);
    const weekKey = `schedule-${year}-W${week}`;
    const weekStartDate = utils.getDateOfISOWeek(week, year);
    const weekEndDate = new Date(weekStartDate); weekEndDate.setUTCDate(weekEndDate.getUTCDate() + 6);
    
    mainTitle.textContent = 'Weekly Staff Schedule';
    mainSubtitle.textContent = `Week ${week} (${utils.formatDate(weekStartDate)} - ${utils.formatDate(weekEndDate)})`;
    try {
        const stamp = document.getElementById('ws-last-updated');
        if (stamp) {
            const ts = (currentWeekData && currentWeekData.updatedAt) ? new Date(currentWeekData.updatedAt) : null;
            const dept = (currentWeekData && currentWeekData.updatedByDept) ? ` • ${currentWeekData.updatedByDept}` : '';
            stamp.textContent = ts ? `(Last saved: ${ts.toLocaleString('el-GR')}${dept})` : '';
        }
    } catch {}

    
    const weekDays = Array.from({length: 7}, (_, i) => { const d = new Date(weekStartDate); d.setUTCDate(d.getUTCDate() + i); return d; });
    currentWeekData = JSON.parse(localStorage.getItem(weekKey));
    
    if (!currentWeekData || (state.SETTINGS.staff || []).length !== (currentWeekData.schedules.planned || []).length) {
        const blankSchedule = (state.SETTINGS.staff || []).map(() => Array(7).fill(0).map(() => [{ time: "", loc: "" }, { time: "", loc: "" }]));
        currentWeekData = { key: weekKey, schedules: { planned: blankSchedule, modified: JSON.parse(JSON.stringify(blankSchedule)) } };
    }
    
    const schedules = currentWeekData.schedules[staffSubView];
    const plannedSchedules = currentWeekData.schedules.planned;
    
    const tableHeader = `<thead class="bg-gray-50"><tr><th rowspan="2">Role</th><th rowspan="2">Name</th>${weekDays.map((day, i) => `<th class="${i % 2 !== 0 ? 'day-col-alt' : ''} ${day.getTime() === state.todayUTC.getTime() ? 'today-highlight' : ''}">${utils.GREEK_DAYS[day.getUTCDay()]}<br>${day.getUTCDate()}/${day.getUTCMonth()+1}</th>`).join('')}<th rowspan="2">Total</th><th rowspan="2">Overtime</th><th rowspan="2">After Hours</th></tr><tr>${weekDays.map((_, i) => `<th class="${i % 2 !== 0 ? 'day-col-alt' : ''} ${weekDays[i].getTime() === state.todayUTC.getTime() ? 'today-highlight' : ''}">Time/Loc</th>`).join('')}</tr></thead>`;
    
    let tableBody = (state.SETTINGS.staff || []).map((employee, index) => {
        const weeklySchedule = schedules[index];
        const plannedSchedule = plannedSchedules[index];
        if (!weeklySchedule) return '';
        
        const totalMinutes = calculateWeeklyTotalMinutes(weeklySchedule);
        const overtimeThreshold = CONFIG.OVERTIME_THRESHOLDS[employee.otGroup];
        const overtimeMinutes = totalMinutes > overtimeThreshold ? totalMinutes - overtimeThreshold : 0;
        const afterHoursMinutes = calculateWeeklyAfterHours(weeklySchedule);

        const createShiftInput = (shiftData, shiftIndex, dayIndex) => {
            const isDifferent = staffSubView === 'modified' && (shiftData.time !== plannedSchedule[dayIndex][shiftIndex].time || shiftData.loc !== plannedSchedule[dayIndex][shiftIndex].loc);
            return `<div class="flex"><input value="${shiftData.time}" class="time-input bg-transparent ${isDifferent ? 'changed-cell' : ''}" data-emp-index="${index}" data-day-index="${dayIndex}" data-shift-index="${shiftIndex}" data-field="time"><input value="${shiftData.loc}" class="location-input ${dayIndex % 2 !== 0 ? 'day-col-alt' : ''} ${isDifferent ? 'changed-cell' : ''}" data-emp-index="${index}" data-day-index="${dayIndex}" data-shift-index="${shiftIndex}" data-field="loc"></div>`;
        };
        
        const firstShiftRow = weeklySchedule.map((day, dayIndex) => `<td class="p-0">${createShiftInput(day[0], 0, dayIndex)}</td>`).join('');
        const secondShiftRow = weeklySchedule.map((day, dayIndex) => `<td class="p-0">${createShiftInput(day[1], 1, dayIndex)}</td>`).join('');
        
        return `<tr class="employee-row"><td rowspan="2">${employee.role}</td><td rowspan="2">${employee.name}</td>${firstShiftRow}<td rowspan="2">${formatMinutes(totalMinutes)}</td><td rowspan="2">${formatMinutes(overtimeMinutes)}</td><td rowspan="2">${formatMinutes(afterHoursMinutes)}</td></tr><tr class="employee-row border-b">${secondShiftRow}</tr>`;
    }).join('');
    
    contentArea.innerHTML = `<div class="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200"><div class="ws-table-container"><table class="ws-table">${tableHeader}<tbody>${tableBody}</tbody></table></div></div>`;
    __applyLeaveTintsAndLocks();
try { __ws_renderDeptControls(); __tp_applyStaffDisabledStates(); } catch {}
}

export function initializeWeeklyStaffSchedule() {
    try {
        const tgl = document.getElementById('ws-autosave-toggle');
        if (tgl) tgl.checked = wsGetAutosaveEnabled();
    } catch {}

    document.getElementById('print-ws-btn')?.addEventListener('click', () => window.print());
    const contentArea = document.getElementById('ws-content-area');
    if (contentArea) {
        contentArea.addEventListener('input', (e) => {
            const target = e.target;
            if (target.tagName !== 'INPUT' || !target.closest('.ws-table')) return;

            const { empIndex, dayIndex, shiftIndex, field } = target.dataset;
            if (empIndex && dayIndex && shiftIndex && field) {
                if (!deptUnlocked) { return; }
                currentWeekData.lastChangeDept = activeDeptCode || '';
                currentWeekData.lastChangeAt = new Date().toISOString();

                currentWeekData.schedules[staffSubView][empIndex][dayIndex][shiftIndex][field] = target.value;
                hasUnsavedChanges = true;
                
                
                wsScheduleAutosave();
const employeeRow = Array.from(target.closest('tbody').querySelectorAll('.employee-row')).find(row => row.querySelector(`[data-emp-index="${empIndex}"]`));
                if(employeeRow){
                    const scheduleForEmployee = currentWeekData.schedules[staffSubView][empIndex];
                    const totalMinutes = calculateWeeklyTotalMinutes(scheduleForEmployee);
                    const afterHoursMinutes = calculateWeeklyAfterHours(scheduleForEmployee);
                    const employee = (state.SETTINGS.staff || [])[empIndex];
                    if (employee) {
                        const overtimeThreshold = CONFIG.OVERTIME_THRESHOLDS[employee.otGroup];
                        const overtimeMinutes = totalMinutes > overtimeThreshold ? totalMinutes - overtimeThreshold : 0;
                        const totalCells = employeeRow.querySelectorAll('td');
                        if (totalCells.length > 11) {
                            totalCells[9].textContent = formatMinutes(totalMinutes);
                            totalCells[10].textContent = formatMinutes(overtimeMinutes);
                            totalCells[11].textContent = formatMinutes(afterHoursMinutes);
                        }
                    }
                }
            }
        });
    }
}

// --- Added by ws_save_fix ---
export function saveWeeklyStaffSchedule() {
    try {
        if (!currentWeekData || !currentWeekData.key) {
            console.warn('[WS Save] No currentWeekData to save.');
            return;
        }
        currentWeekData.updatedAt = new Date().toISOString();
        currentWeekData.updatedByDept = activeDeptCode || currentWeekData.updatedByDept || '';
        localStorage.setItem(currentWeekData.key, JSON.stringify(currentWeekData));
        hasUnsavedChanges = false;

        const btn = document.getElementById('ws-save-btn');
        if (btn) {
            const old = btn.textContent;
            btn.textContent = 'Saved ✔';
            btn.disabled = true;
            setTimeout(() => { btn.textContent = old; btn.disabled = false; }, 1200);
        }

        // Update subtitle stamp
        try {
            const sub = document.getElementById('ws-main-subtitle');
            if (sub) {
                let stamp = document.getElementById('ws-last-updated');
                if (!stamp) {
                    stamp = document.createElement('span');
                    stamp.id = 'ws-last-updated';
                    stamp.style.marginLeft = '0.5rem';
                    stamp.style.fontSize = '0.85em';
                    stamp.style.color = '#6b7280';
                    sub.appendChild(stamp);
                }
                {
                    const dt = new Date(currentWeekData.updatedAt);
                    const dept = currentWeekData.updatedByDept ? ` • ${currentWeekData.updatedByDept}` : '';
                    stamp.textContent = `(Last saved: ${dt.toLocaleString('el-GR')}${dept})`;
                }
            }
        } catch (e) {
            console.warn('[WS Save] Could not update last-saved label', e);
        }
        console.log('[WS Save] Saved', currentWeekData.key);
    } catch (err) {
        console.error('[WS Save] Failed to save:', err);
        alert('Δεν μπόρεσα να αποθηκεύσω. Δοκιμάστε ξανά.');
    }
}

// Attach delegated click handler so it survives re-renders
document.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest && ev.target.closest('#ws-save-btn');
    if (btn) {
        saveWeeklyStaffSchedule();
    }
});

// Warn before closing if there are unsaved changes
window.addEventListener('beforeunload', (e) => {
    try {
        if (hasUnsavedChanges) { e.preventDefault(); e.returnValue = ''; }
    } catch {}
});
// --- end ws_save_fix ---


// --- ws_autosave helpers ---
let autosaveTimer = null;
function wsGetAutosaveEnabled() {
    try { return localStorage.getItem('ws-autosave-enabled') === '1'; } catch { return false; }
}
function wsSetAutosaveEnabled(on) {
    try { localStorage.setItem('ws-autosave-enabled', on ? '1' : '0'); } catch {}
}
function wsScheduleAutosave() {
    if (!wsGetAutosaveEnabled()) return;
    if (autosaveTimer) clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(() => {
        if (hasUnsavedChanges) saveWeeklyStaffSchedule();
    }, 1200);
}


function __ws_renderDeptControls() {
    try {
        const sel = document.getElementById('ws-dept-select');
        const status = document.getElementById('ws-dept-status');
        if (!sel) return;
        const depts = (state.SETTINGS && state.SETTINGS.departments) || [];
        sel.innerHTML = (depts || []).map(d => `<option value="${d.code}">${d.code} — ${d.name}</option>`).join('');
        if (!activeDeptCode && depts[0]) activeDeptCode = depts[0].code;
        if (sel.value !== activeDeptCode) sel.value = activeDeptCode;
        if (status) status.textContent = deptUnlocked ? `Unlocked (tagging): ${activeDeptCode}` : `Locked`;
    } catch (e) { console.warn('dept controls', e); }
}

function __ws_canEditEmployee(empIndex) {
    // Tag-only mode: when unlocked, allow edits for all rows (we only tag changes)
    return !!deptUnlocked;
}

// Department controls (delegated listeners)
document.addEventListener('change', (ev) => {
    const sel = ev.target && ev.target.closest && ev.target.closest('#ws-dept-select');
    if (sel) {
        activeDeptCode = sel.value;
        const st = document.getElementById('ws-dept-status');
        if (st) st.textContent = deptUnlocked ? `Unlocked (tagging): ${activeDeptCode}` : 'Locked';
    }
});

document.addEventListener('click', (ev) => {
    const btn = ev.target && ev.target.closest && ev.target.closest('#ws-dept-unlock');
    if (btn) {
        try {
            const code = (document.getElementById('ws-dept-pass') || {}).value || '';
            const depts = (state.SETTINGS && state.SETTINGS.departments) || [];
            const d = (depts || []).find(x => (x.code||'').toUpperCase() === (activeDeptCode||'').toUpperCase());
            if (d && String(d.passcode) === String(code)) {
                deptUnlocked = true;
                const st = document.getElementById('ws-dept-status');
                if (st) st.textContent = `Unlocked (tagging): ${activeDeptCode}`;
                const inp = document.getElementById('ws-dept-pass'); if (inp) inp.value='';
                try { __tp_applyStaffDisabledStates(); } catch {}
            } else {
                alert('Λάθος κωδικός τμήματος.');
            }
        } catch (e) { alert('Σφάλμα ελέγχου κωδικού.'); }
    }
});

function __tp_applyStaffDisabledStates() {
    try {
        const inputs = document.querySelectorAll('.ws-table input[type="text"]');
        inputs.forEach(inp => { inp.disabled = !deptUnlocked; });
        const hdrInputs = document.querySelectorAll('.ws-table thead input[type="text"]');
        hdrInputs.forEach(inp => { inp.disabled = !deptUnlocked; });
    } catch (e) { console.warn('apply disabled states failed', e); }
}
