// src/js/leave_parser.js
export function parseOcrText(txt) {
  const out = { staffGuess: null, type: null, halfDay: false, halfWhich: null, from: null, to: null, note: '' };
  if (!txt) return out;
  const T = txt.toUpperCase();

  const typeMap = [
    { re: /(ΚΑΝΟΝΙΚΗ|ΑΔΕΙΑ\s*ΚΑΝΟΝΙΚΗ|\bΑ\b)/, type: 'Α' },
    { re: /(ΑΙΤΗΜΑ|\(ΑΙ\)|REQUEST|\bΑΙ\b)/, type: 'ΑΙ' },
    { re: /(ΜΙΣΗ|ΜΙΣΗΣ|ΗΜΕΡΑΣ|HALF)/, type: 'Μ' },
    { re: /(ΕΚΚΡΕΜΕΙ|ΠΙΣΤΟΠ|ΒΕΒΑΙΩΣΗ|PENDING|CERT)/, type: 'Ε' },
    { re: /(ΙΑΤΡΙΚ|ΑΣΘΕΝ|SICK|MEDICAL|\bΙ\b)/, type: 'Ι' },
    { re: /(ΠΡΟΣΩΠΙΚ|PERSONAL|\bΠ\b)/, type: 'Π' },
    { re: /(ΑΔΙΚΑΙΟΛ|UNJUST|ABSENCE|NO\s*SHOW|\bΑΠ\b)/, type: 'ΑΠ' },
    { re: /(ΣΤΡΑΤ|ARMY|\bΣ\b)/, type: 'Σ' },
  ];
  for (const m of typeMap) { if (m.re.test(T)) { out.type = m.type; break; } }

  if (/ΠΡΩΙ|AM|ΠΡΩΙΝ|MORNING/.test(T)) { out.halfDay = true; out.halfWhich = 'AM'; }
  if (/ΑΠΟΓΕΥΜ|PM|ΕΣΠΕΡ/.test(T)) { out.halfDay = true; out.halfWhich = 'PM'; }

  const iso = T.match(/(20\d{2})[-\/](\d{1,2})[-\/](\d{1,2})/g) || [];
  const ddmmyy = T.match(/(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/g) || [];

  const parsedDates = [];
  const pushISO = (s) => {
    const [Y,M,D] = s.split(/[-\/]/).map(n=>parseInt(n,10));
    if (Y && M && D) parsedDates.push(new Date(Date.UTC(Y,M-1,D)));
  };
  const pushDMY = (s) => {
    const parts = s.split(/[-\/.]/);
    let D = parseInt(parts[0],10), M = parseInt(parts[1],10), Y = parseInt(parts[2],10);
    if (Y < 100) Y += 2000;
    if (Y && M && D) parsedDates.push(new Date(Date.UTC(Y,M-1,D)));
  };
  iso.slice(0,4).forEach(pushISO);
  ddmmyy.slice(0,4).forEach(pushDMY);

  if (parsedDates.length >= 1) {
    parsedDates.sort((a,b)=>a-b);
    const from = parsedDates[0];
    const to = parsedDates[parsedDates.length-1];
    out.from = from.toISOString().slice(0,10);
    out.to = to.toISOString().slice(0,10);
  }

  const staffMatch = T.match(/(ΟΝΟΜΑ|EMPLOYEE|STAFF|NAME)[:\s]+([A-ZΑ-Ω\s]{4,})/);
  if (staffMatch) {
    out.staffGuess = staffMatch[2].trim().replace(/\s+/g,' ');
  }

  return out;
}
