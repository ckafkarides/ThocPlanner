// Minimal tab switcher
function activateTab(id){
  document.querySelectorAll('.tab').forEach(b => b.classList.remove('tab-active'));
  const btn = document.querySelector(`.tab[data-tab-id="${id}"]`);
  if (btn) btn.classList.add('tab-active');
  document.querySelectorAll('.tab-content').forEach(p => p.classList.remove('tab-content-active'));
  const panel = document.getElementById(id);
  if (panel) panel.classList.add('tab-content-active');
  try { localStorage.setItem('staff_programs:last_tab', id); } catch(e){}
}
function initTabs(){
  const bar = document.getElementById('tab-nav-bar');
  if(!bar) return;
  bar.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tabId));
  });
  const params = new URLSearchParams(location.search);
  const q = params.get('tab');
  let initial = q;
  if(!initial){ try { initial = localStorage.getItem('staff_programs:last_tab'); } catch(e){} }
  if(!initial) initial = 'workSchedule';
  activateTab(initial);
}
document.addEventListener('DOMContentLoaded', initTabs);
