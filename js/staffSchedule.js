// js/staffSchedule.js
import * as state from './state.js';
import * as utils from './utils.js';

const CONFIG = { UNLOCK_CODE: '1201', OVERTIME_THRESHOLDS: { GROUP_A: (37 * 60) + 30, GROUP_B: 38 * 60 } };
let currentWeekData = null, staffSubView = 'planned', isPastWeekUnlocked = false, hasUnsavedChanges = false;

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
}

export function initializeWeeklyStaffSchedule() {
    document.getElementById('print-ws-btn')?.addEventListener('click', () => window.print());
    const contentArea = document.getElementById('ws-content-area');
    if (contentArea) {
        contentArea.addEventListener('input', (e) => {
            const target = e.target;
            if (target.tagName !== 'INPUT' || !target.closest('.ws-table')) return;

            const { empIndex, dayIndex, shiftIndex, field } = target.dataset;
            if (empIndex && dayIndex && shiftIndex && field) {
                currentWeekData.schedules[staffSubView][empIndex][dayIndex][shiftIndex][field] = target.value;
                hasUnsavedChanges = true;
                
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