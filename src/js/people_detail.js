import * as state from './state.js';

function qs(id){ return document.getElementById(id); }
function readMap(){ try{ return JSON.parse(localStorage.getItem('theatrePeople')||'{}') }catch{ return {}; } }
function writeMap(m){ try{ localStorage.setItem('theatrePeople', JSON.stringify(m)); }catch{} }

function row(collabMode, item, idx){
  const base = collabMode ? 'collab' : 'actor';
  return `<tr data-index="${idx}">
    <td class="px-3 py-2"><input class="input" data-f="name" value="${item.name||''}" /></td>
    <td class="px-3 py-2"><input class="input" data-f="surname" value="${item.surname||''}" /></td>
    <td class="px-3 py-2"><input class="input" data-f="tel" value="${item.tel||''}" /></td>
    <td class="px-3 py-2"><input class="input" data-f="email" value="${item.email||''}" /></td>
    <td class="px-3 py-2"><input class="input" data-f="tel2" value="${item.tel2||''}" /></td>
    ${collabMode
      ? `<td class="px-3 py-2"><input class="input" data-f="job" placeholder="actor, dancer, designer, director..." value="${item.job||''}" /></td>
          <td class="px-3 py-2"><input class="input" data-f="notes" value="${item.notes||''}" /></td>`
      : `<td class="px-3 py-2"><input class="input" data-f="roles" placeholder="e.g. Hamlet" value="${item.roles||''}" /></td>
          <td class="px-3 py-2"><input class="input" data-f="notes" value="${item.notes||''}" /></td>`}
    <td class="px-3 py-2 text-right"><button class="btn danger" data-act="del">Delete</button></td>
  </tr>`;
}

function render(prod){
  const map = readMap();
  const rec = map[prod.id] || { collaborators:[], actors:[] };
  qs('prod-meta').textContent = `${prod.name} (${prod.code||'—'}) • Season: ${prod.season||'—'}`;
  const collabT = qs('tbl-collab');
  const actorsT = qs('tbl-actors');
  collabT.innerHTML = (rec.collaborators||[]).map((x,i)=> row(true, x, i)).join('');
  actorsT.innerHTML = (rec.actors||[]).map((x,i)=> row(false, x, i)).join('');

  // Handlers
  collabT.onclick = (e)=>{
    const tr = e.target.closest('tr');
    if (!tr) return;
    const idx = +tr.dataset.index;
    const rec2 = readMap()[prod.id] || { collaborators:[], actors:[] };
    if (e.target.dataset.act === 'del'){
      rec2.collaborators.splice(idx,1);
      const m = readMap(); m[prod.id] = rec2; writeMap(m); render(prod);
    }
  };
  collabT.oninput = (e)=>{
    const tr = e.target.closest('tr'); if(!tr) return;
    const idx = +tr.dataset.index; const f = e.target.dataset.f;
    const m = readMap(); const rec2 = m[prod.id] || { collaborators:[], actors:[] };
    rec2.collaborators[idx] = { ...(rec2.collaborators[idx]||{}), [f]: e.target.value };
    m[prod.id] = rec2; writeMap(m);
  };

  actorsT.onclick = (e)=>{
    const tr = e.target.closest('tr');
    if (!tr) return;
    const idx = +tr.dataset.index;
    const rec2 = readMap()[prod.id] || { collaborators:[], actors:[] };
    if (e.target.dataset.act === 'del'){
      rec2.actors.splice(idx,1);
      const m = readMap(); m[prod.id] = rec2; writeMap(m); render(prod);
    }
  };
  actorsT.oninput = (e)=>{
    const tr = e.target.closest('tr'); if(!tr) return;
    const idx = +tr.dataset.index; const f = e.target.dataset.f;
    const m = readMap(); const rec2 = m[prod.id] || { collaborators:[], actors:[] };
    rec2.actors[idx] = { ...(rec2.actors[idx]||{}), [f]: e.target.value };
    m[prod.id] = rec2; writeMap(m);
  };

  document.getElementById('add-collab').onclick = ()=>{
    const m = readMap(); const rec2 = m[prod.id] || { collaborators:[], actors:[] };
    rec2.collaborators.push({ name:'', surname:'', tel:'', email:'', tel2:'', job:'', notes:'' });
    m[prod.id] = rec2; writeMap(m); render(prod);
  };
  document.getElementById('add-actor').onclick = ()=>{
    const m = readMap(); const rec2 = m[prod.id] || { collaborators:[], actors:[] };
    rec2.actors.push({ name:'', surname:'', tel:'', email:'', tel2:'', roles:'', notes:'' });
    m[prod.id] = rec2; writeMap(m); render(prod);
  };

  document.getElementById('save').onclick = ()=> alert('Saved ✔'); // data is auto-saved on input
  document.getElementById('reset').onclick = ()=>{
    const m = readMap(); delete m[prod.id]; writeMap(m); render(prod);
  };
}

function init(){
  try{ state.loadAllData && state.loadAllData(); }catch{}
  // prod id from query
  const url = new URL(location.href);
  const id = +url.searchParams.get('prod');
  // find production
  const prods = state.getAllProductions ? state.getAllProductions() : (JSON.parse(localStorage.getItem('theatreGanttProductions')||'[]')||[]);
  const prod = (prods||[]).find(p=> p.id == id);
  if (!prod){ qs('prod-meta').textContent='Production not found'; return; }
  // back link to season list
  const back = document.getElementById('back-link');
  back.href = 'people_index.html';
  render(prod);
}
document.addEventListener('DOMContentLoaded', init);
