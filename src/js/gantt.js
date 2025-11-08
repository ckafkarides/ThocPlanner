// js/gantt.js
import * as state from './state.js';
import * as utils from './utils.js';
import { updateAllViews } from './main.js';

let unsavedChanges = {};

// --- Stats helpers & durations (injected) ---
function parseActTokens(actRaw) {
  if (!actRaw) return [];
  const s = (actRaw + '').toUpperCase().replace(/\s+/g, '');
  if (!s) return [];
  return s.split(/[,​]+/).filter(Boolean);
}
function tokenIs(t, base) {
  const re = new RegExp('^(2)?' + base + '(2)?$','u');
  return re.test(t);
}
function computeProdCounts(prod) {
  const counts = { tour1:0,tour2:0, regular1:0,regular2:0, student1:0,student2:0, other1:0,other2:0, cancelled:0 };
  const comments = (prod && prod.comments) ? prod.comments : {};
  for (const v of Object.values(comments)) {
    const tokens = parseActTokens(v.activity);
    for (const t of tokens) {
      const isDouble = t.startsWith('2') || t.endsWith('2');
      if (tokenIs(t,'ΠΕΡ')) { isDouble ? counts.tour2++ : counts.tour1++; }
      else if (tokenIs(t,'Π')) { isDouble ? counts.regular2++ : counts.regular1++; }
      else if (tokenIs(t,'ΜΠ')) { isDouble ? counts.student2++ : counts.student1++; }
      else if (tokenIs(t,'ΟΠ')) { isDouble ? counts.other2++ : counts.other1++; }
      else if (tokenIs(t,'ΑΚ')) { counts.cancelled++; }
    }
  }
  const totalShows = (counts.tour1 + 2*counts.tour2 +
                      counts.regular1 + 2*counts.regular2 +
                      counts.student1 + 2*counts.student2 +
                      counts.other1 + 2*counts.other2);
  return { ...counts, totalShows };
}
function fmt(n) { return Number.isFinite(n) ? String(n) : '—'; }
function dayDiff(a, b) {
  if (!(a instanceof Date) || !(b instanceof Date)) return NaN;
  const ms = b.getTime() - a.getTime();
  return Math.floor(ms / 86400000) + 1;
}
function monthApprox(days) { if (!Number.isFinite(days)) return NaN; return +(days / 30.44).toFixed(1); }
function computeContractDurations(prod) {
  const rs = utils.parseDate(prod && prod.rehearsalStart);
  const re = utils.parseDate(prod && prod.rehearsalEnd);
  const ts = utils.parseDate(prod && prod.techStart);
  const te = utils.parseDate(prod && prod.techEnd);
  const ps = utils.parseDate(prod && prod.perfStart);
  const pe = utils.parseDate(prod && prod.perfEnd);

  const contractDays = (rs && pe) ? dayDiff(rs, pe) : NaN;
  const rehearsalInclTechEnd = te || re || ps || rs || null;
  const rehearsalDaysInclTech = (rs && rehearsalInclTechEnd) ? dayDiff(rs, rehearsalInclTechEnd) : NaN;

  const excludeWeekdays = (state.SETTINGS && Array.isArray(state.SETTINGS.workingDayExclusions)) ? state.SETTINGS.workingDayExclusions : [0,1];
  const holidays = (state.SETTINGS && Array.isArray(state.SETTINGS.holidays)) ? state.SETTINGS.holidays : [];

  const contractWorkingDays = (rs && pe) ? utils.countWorkingDaysUTC(rs, pe, { excludeWeekdays, holidays }) : NaN;
  const rehearsalWorkingDaysInclTech = (rs && rehearsalInclTechEnd) ? utils.countWorkingDaysUTC(rs, rehearsalInclTechEnd, { excludeWeekdays, holidays }) : NaN;
  const rehearsalWorkingHoursInclTech = Number.isFinite(rehearsalWorkingDaysInclTech) ? rehearsalWorkingDaysInclTech * 6 : NaN;

  return {
    contractDays,
    contractMonths: monthApprox(contractDays),
    rehearsalDaysInclTech,
    contractWorkingDays,
    rehearsalWorkingDaysInclTech,
    rehearsalWorkingHoursInclTech,
    datesUsed: { rs, re, ts, te, ps, pe }
  };
}
function showProdStatsModal(prod) {
  const counts = computeProdCounts(prod);
  const durations = computeContractDurations(prod);
  const fields = {
    duration: prod?.duration || '—',
    actors: prod?.actors || prod?.numActors || '—',
    intervals: prod?.intervals || '—',
    age: prod?.ageSuitability || '—',
    cancelled: counts.cancelled
  };
  const id = 'prod-stats-modal';
  let modal = document.getElementById(id);
  if (!modal) {
    modal = document.createElement('div');
    modal.id = id;
    modal.className = 'fixed inset-0 z-[1000] hidden';
    modal.innerHTML = `
      <div class="absolute inset-0 bg-black/40"></div>
      <div class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-xl shadow-xl w-[min(90vw,700px)] max-h-[80vh] overflow-auto p-4">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-base font-semibold">Στατιστικά Παραγωγής</h3>
          <button class="px-2 py-1 text-sm rounded bg-gray-200 hover:bg-gray-300" data-close>Κλείσιμο</button>
        </div>
        <div id="prod-stats-content" class="space-y-3 text-sm"></div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target.hasAttribute('data-close') || e.target === modal.firstElementChild) {
        modal.classList.add('hidden');
      }
    });
  }
  const c = modal.querySelector('#prod-stats-content');
  c.innerHTML = `
    <div class="grid grid-cols-2 gap-3">
      <div>
        <div class="text-xs text-gray-500">Παραγωγή</div>
        <div class="font-medium">${prod?.code || ''} — ${prod?.name || ''}</div>
      </div>
      <div>
        <div class="text-xs text-gray-500">Σεζόν</div>
        <div>${state.activeSeason}</div>
      </div>
    </div>
    <hr class="my-2"/>
    <div class="grid grid-cols-4 gap-3">
      <div><div class="text-xs text-gray-500">Διάρκεια</div><div>${fields.duration}</div></div>
      <div><div class="text-xs text-gray-500">Ηθοποιοί</div><div>${fields.actors}</div></div>
      <div><div class="text-xs text-gray-500">Διαλείμματα</div><div>${fields.intervals}</div></div>
      <div><div class="text-xs text-gray-500">Ηλικίες</div><div>${fields.age}</div></div>
    </div>
    <hr class="my-2"/>
    <div>
      <div class="font-medium mb-1">Μετρητές Παραστάσεων</div>
      <div class="grid grid-cols-2 gap-2">
        <div>ΠΕΡ</div><div class="text-right">${fmt(counts.tour1)}</div>
        <div>ΠΕΡ2</div><div class="text-right">${fmt(counts.tour2)}</div>
        <div>Π</div><div class="text-right">${fmt(counts.regular1)}</div>
        <div>Π2</div><div class="text-right">${fmt(counts.regular2)}</div>
        <div>ΜΠ</div><div class="text-right">${fmt(counts.student1)}</div>
        <div>ΜΠ2</div><div class="text-right">${fmt(counts.student2)}</div>
        <div>ΟΠ</div><div class="text-right">${fmt(counts.other1)}</div>
        <div>ΟΠ2</div><div class="text-right">${fmt(counts.other2)}</div>
        <div class="font-semibold">Σύνολο</div><div class="text-right font-semibold">${fmt(counts.totalShows)}</div>
        <div class="text-red-600">Ακυρώσεις (ΑΚ)</div><div class="text-right text-red-600">${fmt(fields.cancelled)}</div>
      </div>
    </div>
    <hr class="my-2"/>
    <div>
      <div class="font-medium mb-1">Χρονικά Διαστήματα</div>
      <div class="grid grid-cols-2 gap-2">
        <div>Πρόβες → Τέλος παραστάσεων</div>
        <div class="text-right">${fmt(durations.contractDays)} ημέρες (~${fmt(durations.contractMonths)} μήνες)</div>
        <div>Ημέρες Προβών (μαζί με Τεχνικές)</div>
        <div class="text-right">${fmt(durations.rehearsalDaysInclTech)} ημέρες</div>
      </div>
      <div class="grid grid-cols-2 gap-2 mt-2">
        <div>Εργάσιμες ημέρες συμβολαίου (εκτός Κυρ/Δευ & αργιών)</div>
        <div class="text-right">${fmt(durations.contractWorkingDays)} ημέρες</div>
        <div>Εργάσιμες πρόβες (incl. Τεχνικές)</div>
        <div class="text-right">${fmt(durations.rehearsalWorkingDaysInclTech)} ημέρες</div>
        <div>Εργάσιμες ώρες πρόβας (incl. Τεχνικές)</div>
        <div class="text-right">${fmt(durations.rehearsalWorkingHoursInclTech)} ώρες</div>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
}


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
    
    let headerHtml = `<div class="gantt-top-left"><button id="add-production" class="btn py-1 px-3 rounded-md hover:bg-indigo-700">+ Add</button></div>`;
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
        productionsHtml += `<div class="h-10 flex items-center p-2 border-b-2 border-gray-300 bg-gray-200 prod-header" data-prod-id="${prod.id}"><span class="toggle-arrow mr-2 text-gray-500">▼</span><h3 class="text-sm font-bold truncate flex-grow">${prod.code || ''} - ${prod.name || ''}</h3><button class="del-btn btn text-red-500 text-xs" data-id="${prod.id}">X</button></div>`;
        timelineHtml += `<div class="h-10 border-b-2 border-gray-300 relative bar-container" data-prod-id="${prod.id}"></div>`;
        
        dataRows.forEach((rowDef, i) => {
            let rowContent = '';
            
if (rowDef[0].type === 'applyButton') {
  rowContent = `<div class="flex items-center justify-start gap-2">
    <button class="apply-prod-changes-btn px-2 py-1 rounded bg-blue-600 text-white text-xs hover:bg-blue-700" data-prod-id="${prod.id}">Apply</button>
    <button class="replicate-prod-dates-btn px-2 py-1 rounded bg-emerald-600 text-white text-xs hover:bg-emerald-700" data-prod-id="${prod.id}">Replicate</button>
    <button class="prod-stats-btn px-2 py-1 rounded bg-gray-700 text-white text-xs hover:bg-gray-800" title="Στατιστικά" data-prod-id="${prod.id}">?</button>
  </div>`;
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
    // Ensure Add button has stable id/class even if template string is malformed
    try {
      const topBtn = unifiedGrid.querySelector('.gantt-top-left button');
      if (topBtn) {
        if (!topBtn.id) topBtn.id = 'add-production-btn';
        topBtn.classList.add('add-production-btn');
      }
    } catch(_) {}

    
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
  // Handle ADD production button (robust selector)
  let addBtn = (e.target.closest && e.target.closest('#add-production-btn')) || null;
  if (!addBtn) {
    const btn = e.target.closest && e.target.closest('.gantt-top-left button');
    if (btn) {
      const txt = (btn.textContent || '').trim().toLowerCase();
      if (txt.includes('add')) addBtn = btn;
    }
  }
  if (addBtn) {
    const now = Date.now();
    const season = (state.activeSeason || new Date().getUTCFullYear().toString());
    const seq = ((state.productions||[]).length + 1);
    const codeSuffix = String(seq).padStart(2,'0');
    const code = `${season.slice(-2)}-${codeSuffix}`;
    const newProd = {
      id: now, season, code, name: 'New Production',
      rehearsalStart: `15/09/${season}`, rehearsalEnd: '', techStart: '', techEnd: '',
      perfStart: '', perfEnd: '', premiere: '',
      comments: {}, duration: 0, actors: 0, intervals: 0, ageSuitability: ''
    };
    state.productions.push(newProd);
    state.saveProductions();
    updateAllViews(true);
    return;
  }

  // Handle DELETE production (X) button
  const delBtn = (e.target.closest && e.target.closest('.delete-production-btn')) || null;
  if (delBtn) {
    const prodId = delBtn.dataset.id || delBtn.dataset.prodId;
    const idx = state.productions.findIndex(p => String(p.id) === String(prodId));
    if (idx > -1 && confirm('Delete this production?')) {
      state.productions.splice(idx, 1);
      state.saveProductions();
      updateAllViews(true);
    }
    return;
  }

  const statsBtn = (e.target.closest && e.target.closest('.prod-stats-btn')) || null;
  const replBtn = (e.target.closest && e.target.closest('.replicate-prod-dates-btn')) || null;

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
    return;
  }

  if (statsBtn) {
    const prodId = statsBtn.dataset.prodId || statsBtn.getAttribute('data-prod-id');
    const prod = state.productions.find(p => p.id == prodId);
    if (prod) showProdStatsModal(prod);
    return;
  }

  if (replBtn) {
    const prodId = replBtn.dataset.prodId || replBtn.getAttribute('data-prod-id');
    const modal = document.getElementById('replicate-modal');
    if (!modal) return;
    modal.dataset.prodId = prodId;
    const activityInput = modal.querySelector('#replicate-activity');
    const startInput = modal.querySelector('#replicate-start-date');
    const endInput = modal.querySelector('#replicate-end-date');
    if (activityInput) activityInput.value = '';
    if (startInput) startInput.value = '';
    if (endInput) endInput.value = '';
    modal.querySelectorAll('input[type="checkbox"]').forEach(box => box.checked = false);
    modal.querySelectorAll('.day-details').forEach(d => d.classList.add('hidden'));
    modal.querySelectorAll('.day-details input').forEach(i => i.value = '');
    modal.classList.remove('hidden');
    return;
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



/* === Universal Add/Delete Handlers (Gantt is source of truth) === */
document.addEventListener('click', (e) => {
    const addBtn = e.target.closest('#add-production');
    if (addBtn) {
        const name = prompt('Production name?');
        if (!name) return;
        const code = prompt('Code (optional)?') || '';
        const season = (window.state && state.activeSeason) || '';
        const today = new Date();
        const todayUtc = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
        const prod = {
            id: null,
            name, code, season,
            rehearsalStart: `${String(todayUtc.getUTCDate()).padStart(2,'0')}/${String(todayUtc.getUTCMonth()+1).padStart(2,'0')}/${todayUtc.getUTCFullYear()}`,
            premiere: '',
            comments: {}
        };
        state.addProduction(prod);
        updateAllViews(true);
        alert('Production added.');
    }
    const delBtn = e.target.closest('.del-btn');
    if (delBtn && delBtn.dataset.id) {
        if (!confirm('Delete this production everywhere? This cannot be undone.')) return;
        state.deleteProductionById(delBtn.dataset.id);
        updateAllViews(true);
        alert('Production deleted.');
    }
});
