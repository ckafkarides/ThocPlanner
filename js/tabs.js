// js/tabs.js
import * as state from './state.js';
import { updateAllViews } from './main.js';

export function initializeTabs() {
    document.getElementById('tab-nav-bar').addEventListener('click', (e) => {
        if (e.target.classList.contains('tab')) {
            const newTabId = e.target.dataset.tabId;
            state.setActiveTabId(newTabId);

            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('tab-content-active'));
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('tab-active'));
            
            document.getElementById(state.activeTabId).classList.add('tab-content-active');
            e.target.classList.add('tab-active');
            
            updateAllViews();
        }
    });
}