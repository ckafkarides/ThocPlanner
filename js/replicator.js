// js/replicator.js
import * as state from './state.js';
import * as utils from './utils.js';
import { updateAllViews } from './main.js';

export function initializeReplicator() { 
    const modal = document.getElementById('replicate-modal');
    if (!modal) return;

    const daysContainer = document.getElementById('replicate-days-container');
    const activityInput = document.getElementById('replicate-activity');
    const startDateInput = document.getElementById('replicate-start-date');
    const endDateInput = document.getElementById('replicate-end-date');

    const resetForm = () => {
        activityInput.value = '';
        startDateInput.value = '';
        endDateInput.value = '';
        daysContainer.querySelectorAll('input[type="checkbox"]').forEach(box => box.checked = false);
        daysContainer.querySelectorAll('.day-details').forEach(d => d.classList.add('hidden'));
        daysContainer.querySelectorAll('.day-details input').forEach(i => i.value = '');
    };

    daysContainer.innerHTML = utils.GREEK_DAYS_MONDAY_FIRST.map((dayName, index) => {
        const dayIndex = (index + 1) % 7;
        return `<div class="day-row flex items-center gap-4 p-2 border-b">
            <label class="w-28 flex items-center text-sm font-medium">
                <input type="checkbox" class="h-4 w-4 mr-2" data-day-index="${dayIndex}"> ${dayName}
            </label>
            <div class="day-details hidden flex-grow items-center gap-2">
                <input type="text" placeholder="Time(s), e.g., 20:00-22:00" class="p-1 border rounded w-full">
                <input type="text" placeholder="Space, e.g., ΚΣ" class="p-1 border rounded w-24">
            </div>
        </div>`;
    }).join('');

    daysContainer.addEventListener('change', (e) => {
        if (e.target.type === 'checkbox') {
            const detailsDiv = e.target.closest('.day-row').querySelector('.day-details');
            if (detailsDiv) {
                detailsDiv.classList.toggle('hidden', !e.target.checked);
            }
        }
    });
    
    document.getElementById('replicate-cancel-btn').addEventListener('click', () => {
        modal.classList.add('hidden');
        resetForm();
    });

    document.getElementById('replicate-apply-btn').addEventListener('click', () => {
        const prodId = parseInt(modal.dataset.prodId, 10);
        const activity = activityInput.value.trim();
        const startDate = utils.parseDate(startDateInput.value);
        const endDate = utils.parseDate(endDateInput.value);
        const prodIndex = state.productions.findIndex(p => p.id === prodId);

        if (prodIndex === -1 || !activity || !startDate || !endDate) {
            alert('Please select a production and enter a valid Activity Code and Date Range.');
            return;
        }
        
        const dayConfigs = {};
        daysContainer.querySelectorAll('input[type="checkbox"]:checked').forEach(box => {
            const dayIndex = box.dataset.dayIndex;
            const inputs = box.closest('.day-row').querySelectorAll('.day-details input');
            dayConfigs[dayIndex] = {
                time: inputs[0] ? inputs[0].value.trim() : '',
                space: inputs[1] ? inputs[1].value.trim() : ''
            };
        });

        if (Object.keys(dayConfigs).length === 0) {
            alert('Please check at least one day to apply a pattern.');
            return;
        }
        
        for (let d = new Date(startDate); d <= endDate; d.setUTCDate(d.getUTCDate() + 1)) {
            const dayOfWeek = d.getUTCDay();
            if (dayConfigs[dayOfWeek]) {
                const dateKey = utils.formatDateKey(d);
                state.productions[prodIndex].comments[dateKey] = { 
                    activity, 
                    time: dayConfigs[dayOfWeek].time,
                    space: dayConfigs[dayOfWeek].space
                };
            }
        }
        state.saveProductions();
        modal.classList.add('hidden');
        resetForm();
        updateAllViews(true);
        alert('Schedule has been updated with the selected pattern!');
    });
}