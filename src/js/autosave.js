
// src/js/autosave.js
// Lightweight global autosave across the app.
// Saves SETTINGS + productions via saveAllData(), without touching Staff autosave (which has its own flow).

import { saveAllData } from './state.js';

let tpAutosaveEnabled = true;
try {
  // default ON unless explicitly disabled
  const v = localStorage.getItem('tp-autosave-enabled');
  if (v === '0') tpAutosaveEnabled = false;
} catch {}

let dirty = false;
let t = null;
const DEBOUNCE_MS = 1200;

function schedule() {
  if (!tpAutosaveEnabled) return;
  dirty = true;
  if (t) clearTimeout(t);
  t = setTimeout(() => {
    try {
      saveAllData();
      localStorage.setItem('tp-last-save', new Date().toISOString());
      dirty = false;
    } catch (e) {
      console.warn('Global autosave failed', e);
    }
  }, DEBOUNCE_MS);
}

// General heuristics for changes across tabs
function onPotentialChange(e) {
  const target = e.target;
  if (!target) return;
  // Ignore changes inside printable clones or hidden modals without data changes
  if (target.closest && target.closest('.print-only')) return;
  // Only react to meaningful inputs
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
    schedule();
  }
}
document.addEventListener('change', onPotentialChange, true);
document.addEventListener('input', (e) => {
  // keystroke-heavy -> debounce
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') schedule();
}, true);

// Save when tab is hidden (user switches app)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && tpAutosaveEnabled && dirty) {
    try { saveAllData(); dirty = false; } catch {}
  }
});

// Warn on exit if there are pending unsaved changes
window.addEventListener('beforeunload', (e) => {
  if (!tpAutosaveEnabled) return;
  if (dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// Simple API to toggle autosave via console if needed:
//   localStorage.setItem('tp-autosave-enabled','0'|'1'); location.reload();
