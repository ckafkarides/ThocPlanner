// src/js/m_common.js
// Renders a small sticky header with 4 nav buttons (Greek) across all mobile pages.

export function renderMobileHeader(active = '') {
  const el = document.getElementById('m-header');
  if (!el) return;
  el.innerHTML = `<div class="sticky top-0 z-30 bg-white border-b border-gray-200 dark:bg-[#0b0f19] dark:border-[#111827]">  <div class="max-w-screen-sm mx-auto px-3 py-2" style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif;">    <div class="flex items-center justify-between text-[12px] gap-2">      <div class="flex items-center gap-2">        <a class="px-2 py-1 rounded ${active==='month'?'bg-black text-white':'bg-gray-200 dark:bg-[#374151] dark:text-white'}" href="mobile_month.html">Μήνας</a>        <a class="px-2 py-1 rounded ${active==='week'?'bg-black text-white':'bg-gray-200 dark:bg-[#374151] dark:text-white'}" href="mobile_week.html">Εβδομάδα</a>        <a class="px-2 py-1 rounded ${active==='day'?'bg-black text-white':'bg-gray-200 dark:bg-[#374151] dark:text-white'}" href="mobile_day.html">Ημέρα</a>        <a class="px-2 py-1 rounded ${active==='staff'?'bg-black text-white':'bg-gray-200 dark:bg-[#374151] dark:text-white'}" href="mobile_staff.html">Πρ. Τ. Πρ.</a>      </div>      <a id="m-home-link" href="index.html" title="Αρχική" class="px-2 py-1 text-blue-600 hover:text-blue-700 hover:underline">Αρχική</a>    </div>  </div></div>`;
}
