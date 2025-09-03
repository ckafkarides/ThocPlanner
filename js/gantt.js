// js/gantt.js
import * as state from './state.js';
import * as utils from './utils.js';
import { updateAllViews } from './main.js';

let unsavedChanges = {};

export function renderGanttChart() {
    const ganttGridWrapper = document.getElementById('gantt-grid-wrapper');
    const titleEl = document.getElementById('gantt-view-title');
    if (!ganttGridWrapper || !titleEl) return;
    
    const year = parseInt(state.activeSeason);
    const viewStartDate = new Date(Date.UTC(year, 7, 15));
    const viewEndDate = new Date(Date.UTC(year + 1, 7, 14));
    titleEl.textContent = `Viewing Season ${year}-${year+1}`;
    
    const totalDaysInView = utils.daysBetween(viewStartDate, viewEndDate) + 1;
    
    const productionsToDisplay = state.productions.filter(p => {
        const prodSeason = utils.getSeasonForDate(utils.parseDate(p.rehearsalStart));
        return prodSeason == state.activeSeason;
    });

    ganttGridWrapper.innerHTML = '';
    const unifiedGrid = document.createElement('div');
    unifiedGrid.className = 'gantt-unified-grid';
    
    let headerHtml = `<div class="gantt-top-left"><button id="add-production-btn" class="text-sm bg-indigo-600 text-white py-1 px-3 rounded-md hover:bg-indigo-700">+ Add</button></div>`;
    headerHtml += `<div class="gantt-timeline-header-container"><div class="grid" style="grid-template-columns: repeat(${totalDaysInView}, 20px);">`;
    let currentMonth = -1;
    for(let i=0; i < totalDaysInView; i++) {
        const date = new Date(viewStartDate);
        date.setUTCDate(date.getUTCDate() + i);
        if (date.getUTCMonth() !== currentMonth) {
            const daysInMonth = new Date(date.getUTCFullYear(), date.getUTCMonth() + 1, 0).getUTCDate();
            const remainingDaysInMonth = daysInMonth - date.getUTCDate() + 1;
            const colWidth = Math.min(remainingDaysInMonth, totalDaysInView - i);
            headerHtml += `<div style="grid-column: ${i+1} / span ${colWidth};" class="h-8 border-b border-r text-center font-medium text-sm p-1 flex items-center justify-center">${utils.GREEK_MONTHS[date.getUTCMonth()].substring(0,3)}</div>`;
            currentMonth = date.getUTCMonth();
        }
        
        const globalColor = state.getGlobalHighlightColor(date);
        const highlightStyle = globalColor ? `background-color: ${utils.hexToRgba(globalColor, 0.3)};` : '';
        const todayClass = date.getTime() === state.todayUTC.getTime() ? 'today-highlight' : '';
        
        headerHtml += `<div style="grid-column: ${i+1}; grid-row: 2; ${highlightStyle}" class="h-8 border-b border-r text-center text-xs flex items-center justify-center font-semibold ${todayClass}">${utils.GREEK_DAYS[date.getUTCDay()][0]}</div>`;
        headerHtml += `<div style="grid-column: ${i+1}; grid-row: 3; ${highlightStyle}" class="h-8 border-b border-r text-center text-xs flex items-center justify-center ${todayClass}">${date.getUTCDate()}</div>`;
    }
    headerHtml += `</div></div>`;
    
    const productionsContainer = document.createElement('div');
    productionsContainer.className = 'gantt-productions-container';
    const timelineBodyContainer = document.createElement('div');
    timelineBodyContainer.className = 'gantt-timeline-body-container';
    let productionsHtml = '';
    let timelineHtml = '<div>';
    
    const dataRows = [
        [{label: 'Code', key: 'code'}, {label: 'Name', key: 'name'}], 
        [{label: 'RS', key: 'rehearsalStart'}, {label: 'PS', key: 'perfStart'}],
        [{label: 'TS', key: 'techStart'}, {label: 'PE', key: 'perfEnd'}], 
        [{label: 'RE', key: 'rehearsalEnd'}, {label: 'TE', key: 'techEnd'}],
        [{label: 'Premiere', key: 'premiere', full: true}], 
        [{type: 'applyButton'}]
    ];

    const getHighlightColor = (date, prod) => {
        const dateKey = utils.formatDateKey(date);
        if (prod.comments[dateKey]?.activity) {
            const text = (prod.comments[dateKey].activity).toUpperCase();
            const rule = (state.SETTINGS.highlightingRules || []).find(r => r.type === 'cellText' && (r.text || '').toUpperCase().split(',').includes(text));
            if (rule) return rule.color;
        }
        return 'transparent';
    };
    
    const createTimelineRow = (prod, rowIndex, isLast = false, extraClass = '') => {
        let rowHtml = `<div class="grid ${extraClass}" style="grid-template-columns: repeat(${totalDaysInView}, 20px);">`;
        for (let i = 0; i < totalDaysInView; i++) {
            const date = new Date(viewStartDate);
            date.setUTCDate(date.getUTCDate() + i);
            const dateKey = utils.formatDateKey(date);
            
            let text = '';
            const event = prod.comments[dateKey];
            if (event) {
                if (rowIndex === 2) text = event.activity || '';
                if (rowIndex === 3) text = event.space || '';
                if (rowIndex === 4) text = event.time || '';
            }

            const eventBgColor = getHighlightColor(date, prod);
            const globalHighlightColor = state.getGlobalHighlightColor(date);
            let finalCellBgColor = 'transparent';

            if (globalHighlightColor) {
                finalCellBgColor = utils.hexToRgba(globalHighlightColor, 0.3);
            }
            if (eventBgColor !== 'transparent') {
                finalCellBgColor = eventBgColor;
            }

            const todayClass = date.getTime() === state.todayUTC.getTime() ? 'today-highlight' : '';
            const fontWeightClass = eventBgColor !== 'transparent' ? 'font-bold' : '';
            
            rowHtml += `<div style="background-color: ${finalCellBgColor};" data-date-key="${dateKey}" data-row-index="${rowIndex}" data-prod-id="${prod.id}" contenteditable="true" tabindex="0" class="comment-cell ${fontWeightClass} h-8 border-b border-r ${isLast ? 'border-b-4 border-gray-300' : ''} ${todayClass}">${text}</div>`;
        }
        rowHtml += '</div>';
        return rowHtml;
    };
    
    productionsToDisplay.forEach(prod => {
        productionsHtml += `<div class="h-10 flex items-center p-2 border-b-2 border-gray-300 bg-gray-200 prod-header" data-prod-id="${prod.id}"><span class="toggle-arrow mr-2 text-gray-500">▼</span><h3 class="text-sm font-bold truncate flex-grow">${prod.code || ''} - ${prod.name || ''}</h3><button class="delete-production-btn text-red-500 text-xs" data-id="${prod.id}">X</button></div>`;
        timelineHtml += `<div class="h-10 border-b-2 border-gray-300 relative bar-container" data-prod-id="${prod.id}"></div>`;
        
        dataRows.forEach((rowDef, i) => {
            let rowContent = '';
            if (rowDef[0].type === 'applyButton') {
                rowContent = `<div class="flex items-center justify-end h-full gap-2"><button class="replicate-btn bg-gray-600 text-white text-xs px-3 py-1 rounded hover:bg-gray-700" data-prod-id="${prod.id}">Replicate...</button><button class="apply-prod-changes-btn bg-blue-600 text-white text-xs px-3 py-1 rounded hover:bg-blue-700" data-prod-id="${prod.id}">Apply</button></div>`;
            } else {
                const createInput = item => {
                    const dateFields = ['rehearsalStart', 'perfStart', 'techStart', 'perfEnd', 'rehearsalEnd', 'techEnd', 'premiere'];
                    const placeholder = dateFields.includes(item.key) ? 'placeholder="DD/MM/YYYY"' : '';
                    return `<div class="flex items-center gap-1"><label class="font-medium text-gray-500 w-12 text-right shrink-0">${item.label}</label><input type="text" id="prod-${prod.id}-${item.key}" data-field="${item.key}" value="${prod[item.key] || ''}" ${placeholder} class="w-full p-1 border text-xs prod-input"></div>`;
                };
                rowContent = `<div class="grid ${rowDef[0].full ? 'grid-cols-1' : 'grid-cols-2'} gap-2">${createInput(rowDef[0])}${rowDef.length > 1 ? createInput(rowDef[1]) : ''}</div>`;
            }
            productionsHtml += `<div class="h-8 p-1 border-b prod-details-${prod.id}">${rowContent}</div>`;
            timelineHtml += createTimelineRow(prod, i + 2, i === dataRows.length - 1, `prod-details-${prod.id}`);
        });
    });
    timelineHtml += '</div>';

    productionsContainer.innerHTML = productionsHtml;
    timelineBodyContainer.innerHTML = timelineHtml;
    unifiedGrid.innerHTML = headerHtml;
    unifiedGrid.appendChild(productionsContainer);
    unifiedGrid.appendChild(timelineBodyContainer);
    ganttGridWrapper.appendChild(unifiedGrid);
    
    // --- THIS SECTION HAS BEEN REWRITTEN FOR THE FIX ---
    const renderActivityMarkers = (prod, viewStartDate) => {
        let markersHtml = '';
        const pipRules = (state.SETTINGS.highlightingRules || []).filter(r => r.type === 'activityPip');
        if (pipRules.length === 0) return '';

        Object.keys(prod.comments).forEach(dateKey => {
            const commentDate = new Date(Date.parse(dateKey + 'T00:00:00.000Z'));
            const dayIndex = utils.daysBetween(viewStartDate, commentDate);

            if (dayIndex >= 0) {
                const activityText = prod.comments[dateKey].activity || '';
                if (!activityText) return;

                for (const rule of pipRules) {
                    const triggers = (rule.text || '').toUpperCase().split(',');
                    if (triggers.includes(activityText.toUpperCase())) {
                        const leftPos = dayIndex * 20;
                        const bgColor = rule.color;
                        const textColor = utils.getTextColorForBg(bgColor);
                        markersHtml += `<div class="activity-marker" style="top: 12px; left:${leftPos}px; background-color:${bgColor}; color:${textColor};" title="${activityText}">${activityText.substring(0,2)}</div>`;
                        break;
                    }
                }
            }
        });
        return markersHtml;
    };
    
    productionsToDisplay.forEach((prod) => {
        const barContainer = timelineBodyContainer.querySelector(`.bar-container[data-prod-id="${prod.id}"]`);
        if (!barContainer) return;

        let barsAndMarkersHtml = '';

        // This function is now completely rewritten to draw the bar day by day
        const createBar = (startStr, endStr, barType) => {
            const start = utils.parseDate(startStr), end = utils.parseDate(endStr);
            if (!start || !end || end < viewStartDate || start > viewEndDate) return '';
            
            const barColor = (state.SETTINGS.highlightingRules.find(r => r.type === 'gantt' && r.barType === barType) || {}).color || '#ccc';
            const barStart = start < viewStartDate ? viewStartDate : start;
            const barEnd = end > viewEndDate ? viewEndDate : end;
            const startDayIndex = utils.daysBetween(viewStartDate, barStart);
            const duration = utils.daysBetween(barStart, barEnd) + 1;
            if (duration <= 0) return '';

            let segmentsHtml = '';
            for (let i = 0; i < duration; i++) {
                const date = new Date(barStart);
                date.setUTCDate(date.getUTCDate() + i);
                const globalColor = state.getGlobalHighlightColor(date);
                
                let finalBgStyle = `background-color: ${utils.hexToRgba(barColor, 0.7)};`;
                if (globalColor) {
                    const globalBg = utils.hexToRgba(globalColor, 0.3);
                    const barBg = utils.hexToRgba(barColor, 0.7);
                    // This CSS layers the translucent global color ON TOP of the bar color
                    finalBgStyle = `background-image: linear-gradient(${globalBg}, ${globalBg}), linear-gradient(${barBg}, ${barBg});`;
                }

                segmentsHtml += `<div style="position:absolute; top: 0; left:${i * 20}px; width:20px; height: 24px; ${finalBgStyle}"></div>`;
            }

            // A single container for the tooltip, with individual segments inside
            return `<div class="gantt-bar tooltip-container rounded h-6" style="position:absolute; top: 7px; left:${startDayIndex * 20}px; width:${duration * 20}px;">
                        <span class="tooltip">${startStr} - ${endStr}</span>
                        ${segmentsHtml}
                    </div>`;
        };
        
        barsAndMarkersHtml += createBar(prod.rehearsalStart, prod.rehearsalEnd, 'rehearsal');
        barsAndMarkersHtml += createBar(prod.techStart, prod.techEnd, 'tech');
        barsAndMarkersHtml += createBar(prod.perfStart, prod.perfEnd, 'perf');
        barsAndMarkersHtml += renderActivityMarkers(prod, viewStartDate);
        
        barContainer.innerHTML = barsAndMarkersHtml;
    });
}

export function initializeGanttChart() {
    const ganttGridWrapper = document.getElementById('gantt-grid-wrapper');
    if (!ganttGridWrapper) return;

    ganttGridWrapper.addEventListener('click', (e) => {
        if (e.target.id === 'add-production-btn') {
            const newProd = { 
                id: Date.now(), 
                code: '', 
                name: 'New Production', 
                season: state.activeSeason, 
                comments: {},
                rehearsalStart: `15/08/${state.activeSeason}`
            };
            state.productions.push(newProd);
            state.saveProductions();
            updateAllViews(true);
        }
        if(e.target.classList.contains('delete-production-btn')) {
            if (confirm('Delete production?')) {
                state.deleteProductionById(e.target.dataset.id);
                state.saveProductions();
                updateAllViews(true);
            }
        }
        if(e.target.classList.contains('replicate-btn')) {
            document.getElementById('replicate-modal').classList.remove('hidden');
            document.getElementById('replicate-modal').dataset.prodId = e.target.dataset.prodId;
        }
        const header = e.target.closest('.prod-header');
        if (header && !e.target.classList.contains('delete-production-btn')) {
            const prodId = header.dataset.prodId;
            const isCollapsed = header.dataset.collapsed === 'true';
            document.querySelectorAll(`.prod-details-${prodId}`).forEach(row => row.classList.toggle('hidden', !isCollapsed));
            header.dataset.collapsed = !isCollapsed;
            header.querySelector('.toggle-arrow').textContent = !isCollapsed ? '►' : '▼';
        }
    });

    ganttGridWrapper.addEventListener('input', (e) => {
        if(e.target.classList.contains('prod-input')) {
            const prodId = e.target.id.split('-')[1];
            const field = e.target.dataset.field;
            if (!unsavedChanges[prodId]) unsavedChanges[prodId] = {};
            unsavedChanges[prodId][field] = e.target.value;
        }
    });

    ganttGridWrapper.addEventListener('click', e => {
        if (e.target.classList.contains('apply-prod-changes-btn')) {
            const prodId = e.target.dataset.prodId;
            const prod = state.productions.find(p => p.id == prodId);
            if (prod && unsavedChanges[prodId]) {
                Object.assign(prod, unsavedChanges[prodId]);
                delete unsavedChanges[prodId];
                state.saveProductions();
                alert('Production updated!');
                updateAllViews(true);
            }
        }
    });

    ganttGridWrapper.addEventListener('blur', (e) => {
        const cell = e.target;
        if (cell.isContentEditable) {
            const { prodId, dateKey, rowIndex } = cell.dataset;
            const prod = state.productions.find(p => p.id == prodId);
            const text = cell.textContent.trim();
            if(prod){
                if (!text && prod.comments[dateKey]) {
                    if (rowIndex == 2) delete prod.comments[dateKey].activity;
                    if (rowIndex == 3) delete prod.comments[dateKey].space;
                    if (rowIndex == 4) delete prod.comments[dateKey].time;
                    if (Object.keys(prod.comments[dateKey]).length === 0) {
                        delete prod.comments[dateKey];
                    }
                } else if (text) {
                    if (!prod.comments[dateKey]) prod.comments[dateKey] = {};
                    if (rowIndex == 2) prod.comments[dateKey].activity = text;
                    if (rowIndex == 3) prod.comments[dateKey].space = text;
                    if (rowIndex == 4) prod.comments[dateKey].time = text;
                }
                state.saveProductions();
                updateAllViews(true);
            }
        }
    }, true);
}