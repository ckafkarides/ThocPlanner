// src/js/leaveStore.js
const KEY = (year) => `leave:annual:${year}`;

export function loadYear(year) {
  try {
    const raw = localStorage.getItem(KEY(year));
    if (raw) return JSON.parse(raw);
  } catch {}
  return { staff: {}, meta: { updatedAt: null, updatedBy: '' } };
}

export function saveYear(year, data) {
  try {
    localStorage.setItem(KEY(year), JSON.stringify(data));
    return true;
  } catch (e) {
    console.error('Failed to save leave year', e);
    return false;
  }
}

export function listForStaff(staffId, year) {
  const data = loadYear(year);
  return (data.staff[staffId] || []);
}

export function addLeave({ staffId, year, from, to, type, halfDay=false, halfWhich=null, note='' }) {
  const data = loadYear(year);
  if (!data.staff[staffId]) data.staff[staffId] = [];
  data.staff[staffId].push({ from, to, type, halfDay, halfWhich, note });
  data.meta.updatedAt = new Date().toISOString();
  saveYear(year, data);
  return data;
}

export function removeLeave({ staffId, year, index }) {
  const data = loadYear(year);
  if (data.staff[staffId]) {
    data.staff[staffId].splice(index, 1);
    data.meta.updatedAt = new Date().toISOString();
    saveYear(year, data);
  }
  return data;
}


export function updateLeave({ staffId, year, index, changes }) {
  const data = loadYear(year);
  if (!data.staff[staffId]) return data;
  const item = data.staff[staffId][index];
  if (!item) return data;
  data.staff[staffId][index] = { ...item, ...changes };
  data.meta.updatedAt = new Date().toISOString();
  saveYear(year, data);
  return data;
}
export function isOnLeave({ staffId, date, year, shiftIndex=null }) {
  const dateISO = date.toISOString().slice(0,10);
  const list = listForStaff(staffId, year);
  for (const lv of list) {
    if (!lv.from || !lv.to) continue;
    if (dateISO >= lv.from && dateISO <= lv.to) {
      if (lv.halfDay && shiftIndex !== null) {
        if (lv.halfWhich === 'AM' && shiftIndex === 0) return { ...lv };
        if (lv.halfWhich === 'PM' && shiftIndex === 1) return { ...lv };
        continue;
      }
      return { ...lv };
    }
  }
  return null;
}

export function colorForType(type) {
  switch (type) {
    case 'Α': return '#22c55e'; // green
    case 'Μ': return '#86efac'; // light green
    case 'Ε': return '#fb923c'; // orange
    case 'ΑΙ': return '#ec4899'; // pink
    case 'Ι': return '#3b82f6'; // blue
    case 'Π': return '#93c5fd'; // light blue
    case 'ΑΠ': return '#ef4444'; // red
    case 'Σ': return '#92400e'; // brown
    default: return '#9ca3af'; // gray
  }
}
