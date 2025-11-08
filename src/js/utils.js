// js/utils.js

export const GREEK_MONTHS = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
export const GREEK_DAYS = ["Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"];
export const GREEK_DAYS_MONDAY_FIRST = ["Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο", "Κυριακή"];

export const getWeekNumber = d => { d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); return Math.ceil((((d - new Date(Date.UTC(d.getUTCFullYear(), 0, 1))) / 86400000) + 1) / 7); };
export const getDateOfISOWeek = (w, y) => { const d = new Date(Date.UTC(y, 0, 1 + (w - 1) * 7)); const day = d.getUTCDay(); d.setUTCDate(d.getUTCDate() + (day <= 4 ? 1 - day : 8 - day)); return d; };
export const daysBetween = (d1, d2) => Math.round((d2 - d1) / (1000 * 60 * 60 * 24));

export const parseDate = (s) => {
    if (!s || typeof s !== 'string') return null;
    const parts = s.split('/');
    if (parts.length !== 3) return null;
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    if (isNaN(day) || isNaN(month) || isNaN(year) || year < 1000 || month < 1 || month > 12) return null;
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day) return d;
    return null;
};

export const formatDate = (d) => d ? `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}` : '';
export const formatDateKey = (d) => d ? `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}` : '';
export const getTextColorForBg = (hex) => { if (!hex || !hex.startsWith('#')) return '#000000'; hex = hex.replace('#',''); const r = parseInt(hex.substring(0,2), 16); const g = parseInt(hex.substring(2,4), 16); const b = parseInt(hex.substring(4,6), 16); return (((r*299)+(g*587)+(b*114))/1000 >= 128) ? '#000000' : '#ffffff'; };
export const hexToRgba = (hex, alpha = 1) => { if (!hex || !hex.startsWith('#')) return hex; const [r, g, b] = hex.match(/\w\w/g).map(x => parseInt(x, 16)); return `rgba(${r},${g},${b},${alpha})`; };

export function getSeasonForDate(date) {
    if (!date) return null;
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    if (month > 7 || (month === 7 && date.getUTCDate() >= 15)) {
        return year;
    } else {
        return year - 1;
    }
};

export const addMinutesToTime = (timeStr, minutes) => {
    if (!timeStr || !timeStr.includes(':')) return '';
    const [hours, mins] = timeStr.split(':').map(Number);
    if (isNaN(hours) || isNaN(mins) || !Number.isInteger(minutes)) return '';
    const date = new Date();
    date.setHours(hours, mins + minutes, 0);
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

// Count working days between two UTC dates (inclusive).
// excludeWeekdays: 0=Sun,1=Mon,...6=Sat; holidays: array of 'YYYY-MM-DD'
export function countWorkingDaysUTC(start, end, { excludeWeekdays = [0, 1], holidays = [] } = {}) {
  if (!(start instanceof Date) || !(end instanceof Date)) return NaN;
  if (end < start) return 0;
  const holidaySet = new Set(holidays);
  let d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()));
  const endUTC = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  let count = 0;
  while (d <= endUTC) {
    const wd = d.getUTCDay();
    const key = formatDateKey(d);
    if (!excludeWeekdays.includes(wd) && !holidaySet.has(key)) count++;
    d.setUTCDate(d.getUTCDate()+1);
  }
  return count;
}
