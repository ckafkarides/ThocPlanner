// js/settings.js
import * as state from './state.js';
import * as utils from './utils.js';
import { updateAllViews } from './main.js';

export function renderAllSettings() {
    document.getElementById('settings-spaces-table').innerHTML = (state.SETTINGS.spaces || []).map(s => `<tr><td class="p-2"><input data-id="${s.id}" data-category="spaces" data-field="code" value="${s.code}" class="w-full p-1 border"></td><td class="p-2"><input data-id="${s.id}" data-category="spaces" data-field="name" value="${s.name}" class="w-full p-1 border"></td><td class="p-2"><input type="color" data-id="${s.id}" data-category="spaces" data-field="color" value="${s.color}"></td><td class="p-2 text-right"><button class="delete-btn text-red-600" data-id="${s.id}" data-category="spaces">Delete</button></td></tr>`).join('');
    document.getElementById('settings-staff-table').innerHTML = (state.SETTINGS.staff || []).map(s => `<tr><td class="p-2"><input data-id="${s.id}" data-category="staff" data-field="name" value="${s.name}" class="w-full p-1 border"></td><td class="p-2"><input data-id="${s.id}" data-category="staff" data-field="role" value="${s.role}" class="w-full p-1 border"></td><td class="p-2"><select data-id="${s.id}" data-category="staff" data-field="otGroup" class="w-full p-1 border"><option value="GROUP_A" ${s.otGroup === 'GROUP_A' ? 'selected' : ''}>A</option><option value="GROUP_B" ${s.otGroup === 'GROUP_B' ? 'selected' : ''}>B</option></select></td><td class="p-2 text-right"><button class="delete-btn text-red-600" data-id="${s.id}" data-category="staff">Delete</button></td></tr>`).join('');
}

const __defaultRulePriority = (t) => ({
    specificDate: 400,
    holiday: 300,
    weekdayRange: 200,
    weekday: 100,
}[t] ?? 0);

export function initializeSettings() {
    const saveSettings = () => { state.saveSettings(); updateAllViews(true); };
    
    const renderHighlightingModal = (rulesToRender) => {
        const container = document.getElementById('rules-container');
        if (!container) return;
        container.innerHTML = (rulesToRender || []).map(rule => {
            const toInputDate = dStr => {
                if (!dStr) return '';
                const parts = dStr.split('/');
                if (parts.length === 3) return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
                return '';
            };
            let fields = '';
            switch (rule.type) {
                case 'gantt': fields = `<input class="rule-input" placeholder="Bar Type" data-id="${rule.id}" data-field="barType" value="${rule.barType || ''}">`; break;
                case 'startDay': fields = `<input class="rule-input" placeholder="Start Type" data-id="${rule.id}" data-field="startType" value="${rule.startType || ''}">`; break;
                case 'cellText': case 'activityPip': fields = `<input class="rule-input flex-grow" placeholder="Comma-separated text" data-id="${rule.id}" data-field="text" value="${rule.text || ''}">`; break;
                case 'weekdayRange': fields = `<select class="rule-input" data-id="${rule.id}" data-field="day">${utils.GREEK_DAYS.map((d, i) => `<option value="${i}" ${rule.day == i ? 'selected' : ''}>${d}</option>`).join('')}</select> <input type="date" class="rule-input" data-id="${rule.id}" data-field="start" data-is-date="true" value="${toInputDate(rule.start)}"> <input type="date" class="rule-input" data-id="${rule.id}" data-field="end" data-is-date="true" value="${toInputDate(rule.end)}">`; break;
                case 'holiday': fields = `<input class="rule-input" placeholder="DD/MM" data-id="${rule.id}" data-field="date" value="${rule.date || ''}">`; break;
                case 'weekday': fields = `<select class="rule-input" data-id="${rule.id}" data-field="day">${utils.GREEK_DAYS.map((d, i) => `<option value="${i}" ${rule.day == i ? 'selected' : ''}>${d}</option>`).join('')}</select>`; break;
                case 'specificDate': fields = `<input type="date" class="rule-input" data-id="${rule.id}" data-field="date" data-is-date="true" value="${toInputDate(rule.date)}">`; break;
            }
            return `<div class="p-3 border rounded-md bg-gray-50 space-y-2"><div class="flex items-center gap-2"><input class="rule-input flex-grow" placeholder="Rule Name" data-id="${rule.id}" data-field="name" value="${rule.name}"><input type="color" class="h-8 w-12 p-1 border rounded" data-id="${rule.id}" data-field="color" value="${rule.color}"><button class="delete-rule-btn text-red-600" data-id="${rule.id}">X</button></div><div class="flex items-center gap-2 text-sm"><strong>Type:</strong> ${rule.type} ${fields}<div class="mt-2"><label class="text-xs font-semibold mr-2">Priority</label><input type="number" class="rule-input w-24" data-id="${rule.id}" data-field="priority" value="${(typeof rule.priority !== 'undefined' ? rule.priority : __defaultRulePriority(rule.type))}"></div></div></div>`;
        }).join('');
    };

    const settingsTab = document.getElementById('settings');
    settingsTab.addEventListener('change', (e) => {
        const { id, category, field } = e.target.dataset;
        if (!id || !category || !field || !state.SETTINGS[category]) return;
        const item = state.SETTINGS[category].find(i => i.id == id);
        if (item) { item[field] = e.target.value; saveSettings(); }
    });
    settingsTab.addEventListener('click', (e) => {
        const { id, category } = e.target.dataset;
        if (e.target.classList.contains('delete-btn') && id && category && state.SETTINGS[category]) {
            if (confirm('Are you sure?')) {
                state.SETTINGS[category] = state.SETTINGS[category].filter(i => i.id != id);
                saveSettings();
            }
        } else if (e.target.id === 'settings-add-space') {
            if (!state.SETTINGS.spaces) state.SETTINGS.spaces = [];
            state.SETTINGS.spaces.push({ id: Date.now(), code: "NEW", name: "New Space", color: "#cccccc" });
            saveSettings();
        } else if (e.target.id === 'settings-add-staff') {
            if (!state.SETTINGS.staff) state.SETTINGS.staff = [];
            state.SETTINGS.staff.push({ id: Date.now(), name: "New Member", role: "Role", otGroup: "GROUP_A" });
            saveSettings();
        }
    });

    const highlightModal = document.getElementById('highlighting-modal');
    let tempHighlightingRules = [];
    if (highlightModal) {
        document.getElementById('manage-highlighting-btn-settings').addEventListener('click', () => { 
            tempHighlightingRules = JSON.parse(JSON.stringify(state.SETTINGS.highlightingRules || []));
            tempHighlightingRules.forEach(r => { if (r && typeof r.priority === 'undefined') r.priority = __defaultRulePriority(r.type); });
            renderHighlightingModal(tempHighlightingRules); 
            highlightModal.classList.remove('hidden'); 
        });
        document.getElementById('close-highlight-modal-btn').addEventListener('click', () => highlightModal.classList.add('hidden'));
        document.getElementById('save-highlight-rules-btn').addEventListener('click', () => {
            state.SETTINGS.highlightingRules = tempHighlightingRules;
            saveSettings();
            highlightModal.classList.add('hidden');
            alert('Highlighting rules saved!');
        });
        highlightModal.addEventListener('change', (e) => {
            const { id, field, isDate } = e.target.dataset;
            if (!id || !field) return;
            const rule = tempHighlightingRules.find(r => r.id == id);
            if (rule) {
                let value = e.target.value;
                if (field === 'priority') { const n = parseInt(value, 10); value = Number.isFinite(n) ? n : 0; }
                if (field === 'priority') { const n = parseInt(value, 10); value = Number.isFinite(n) ? n : 0; }
                if (isDate && value) {
                    const [year, month, day] = value.split('-').map(Number);
                    value = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
                }
                rule[field] = value;
            }
        });
        highlightModal.addEventListener('click', (e) => {
            const target = e.target;
            const { id } = target.dataset;
            if (target.classList.contains('delete-rule-btn') && id) {
                if (confirm('Are you sure you want to delete this rule?')) {
                    tempHighlightingRules = tempHighlightingRules.filter(rule => rule.id != id);
                    renderHighlightingModal(tempHighlightingRules);
                }
            } else if (target.id === 'add-rule-btn') {
                const validTypes = ['gantt', 'cellText', 'activityPip', 'startDay', 'weekday', 'weekdayRange', 'holiday', 'specificDate'];
                const type = prompt(`Enter new rule type: ${validTypes.join(', ')}`);
                if (type && validTypes.includes(type)) {
                    tempHighlightingRules.push({ id: Date.now(), type, name: 'New Rule', color: '#cccccc', priority: __defaultRulePriority(type) });
                    renderHighlightingModal(tempHighlightingRules);
                } else if (type) {
                    alert("Invalid rule type.");
                }
            }
        });
    }
}