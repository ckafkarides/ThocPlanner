import * as state from '../state.js';

// Local storage helper
const KEYS = {
  manualProductions: 'theatreManualProductions',
  firstEstimation: 'theatreBudgetFirstEstimation',
  deptEstimates: 'theatreDeptEstimates',
  deptExpenses: 'theatreDeptExpenses',
  pettyCash: 'theatrePettyCash',
};

function readJSON(key, fallback){
  try{ const v = localStorage.getItem(key); return v? JSON.parse(v): (fallback??null);}catch{ return fallback??null;}
}
function writeJSON(key, obj){ try{ localStorage.setItem(key, JSON.stringify(obj)); }catch{} }

export function getManualProductions(){ return readJSON(KEYS.manualProductions, []) || []; }
export function setManualProductions(list){ writeJSON(KEYS.manualProductions, Array.isArray(list)? list : []); }

export function getFirstEstimation(){ return readJSON(KEYS.firstEstimation, {}) || {}; }
export function setFirstEstimation(obj){ writeJSON(KEYS.firstEstimation, obj || {}); }

export function getDeptEstimates(){ return readJSON(KEYS.deptEstimates, {}) || {}; }
export function setDeptEstimates(obj){ writeJSON(KEYS.deptEstimates, obj || {}); }

export function getDeptExpenses(){ return readJSON(KEYS.deptExpenses, {}) || {}; }
export function setDeptExpenses(obj){ writeJSON(KEYS.deptExpenses, obj || {}); }

export function getPettyCash(){ return readJSON(KEYS.pettyCash, {}) || {}; }
export function setPettyCash(obj){ writeJSON(KEYS.pettyCash, obj || {}); }

export function money(n){ const v = Number(n||0); return isFinite(v) ? v.toFixed(2) : '0.00'; }


// Unified source: prefer Gantt productions, fallback to manual
export function getUnifiedProductions(){
  try{
    if (state && state.getAllProductions){ const arr = state.getAllProductions(); if (Array.isArray(arr) && arr.length) return arr; }
  }catch{}
  // fallback to manual if gantt empty/unavailable
  try{ const v = localStorage.getItem('theatreGanttProductions'); const arr = v? JSON.parse(v): []; if (Array.isArray(arr) && arr.length) return arr; }catch{}
  return getManualProductions();
}
