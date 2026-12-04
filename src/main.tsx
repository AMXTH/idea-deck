import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css';
import './styles/hw.css';
import { App } from './App';
import { applyTable, useSettings } from './core/settings';

applyTable(useSettings.getState().table);

// When a new version takes over, reload once so the phone never keeps running an old copy.
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
