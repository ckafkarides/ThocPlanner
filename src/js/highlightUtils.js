// src/js/highlightUtils.js
import * as state from './state.js';
import * as utils from './utils.js';

/** Returns true if date matches a weekday/weekdayRange/holiday highlight rule */
export function isManagedDay(date){
  try {
    const rules = (state.SETTINGS && state.SETTINGS.highlightingRules) || [];
    if (!Array.isArray(rules)) return false;
    const dow = date.getUTCDay();
    for (const r of rules){
      if (!r || !r.type) continue;
      if (r.type === 'weekday'){
        const d = Number(r.day);
        if (!Number.isNaN(d) && d === dow) return true;
      } else if (r.type === 'weekdayRange'){
        const start = utils.parseDate(r.start);
        const end = utils.parseDate(r.end);
        const d = Number(r.day);
        if (start && end && !Number.isNaN(d) && d === dow && date >= start && date <= end) return true;
      } else if (r.type === 'holiday'){
        const str = String(r.date || '');
        const parts = str.split('/');
        if (parts.length === 2){
          const dd = parseInt(parts[0],10);
          const mm = parseInt(parts[1],10);
          if (date.getUTCDate() === dd && (date.getUTCMonth()+1) === mm) return true;
        }
      }
    }
  } catch(e){ console.warn('isManagedDay failed', e); }
  return false;
}

function hasTimeAndSpace(e){
  if (!e) return false;
  const time = (e.time || '').trim();
  const space = (e.space || '').trim();
  return !!time && !!space;
}

/**
 * Only hide timeline items on managed days when they lack BOTH time and space.
 * Never hides real event rows; never affects non-managed days.
 */
export function shouldShowEntry(entry, date){
  if (!entry) return true;
  if (!isManagedDay(date)) return true;
  if (!entry.timeline) return true; // only filter timeline-only items
  if (hasTimeAndSpace(entry.event)) return true;
  return false;
}
