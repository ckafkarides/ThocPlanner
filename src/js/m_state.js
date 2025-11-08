// src/js/m_state.js
import * as state from './state.js';
import * as utils from './utils.js';

// Local date for mobile pages (do not mutate imported bindings)
export let currentDate = (state.globalCurrentDate instanceof Date) ? new Date(state.globalCurrentDate) : new Date();

export function setCurrentDate(d) {
  if (d instanceof Date) currentDate = d;
}

export function startOfISOWeek(d) {
  const week = utils.getWeekNumber(d);
  const year = d.getUTCFullYear();
  return utils.getDateOfISOWeek(week, year);
}
export function endOfISOWeek(d) {
  const s = startOfISOWeek(d); const e = new Date(s); e.setUTCDate(e.getUTCDate()+6); return e;
}

export function clampToThisAndNextWeek(d) {
  // Allowed interval: [startOf(thisWeek) .. endOf(nextWeek)]
  const today = new Date();
  const thisStart = startOfISOWeek(today);
  const thisEnd = endOfISOWeek(today);
  const nextStart = new Date(thisStart); nextStart.setUTCDate(nextStart.getUTCDate()+7);
  const nextEnd = endOfISOWeek(nextStart);
  const min = thisStart.getTime();
  const max = nextEnd.getTime();
  const t = Math.min(Math.max(d.getTime(), min), max);
  return new Date(t);
}

export function clampToThisWeek(d) {
  const s = startOfISOWeek(new Date());
  const e = endOfISOWeek(new Date());
  if (d < s) return s;
  if (d > e) return e;
  return d;
}

export function weekLabelFor(d) {
  const s = startOfISOWeek(d);
  const e = endOfISOWeek(d);
  const w = utils.getWeekNumber(d);
  return `Εβδομάδα ${w} • ${utils.formatDate(s)} – ${utils.formatDate(e)}`;
}
