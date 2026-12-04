import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/base.css';
import './styles/hw.css';
import { App } from './App';
import { applyTable, useSettings } from './core/settings';

applyTable(useSettings.getState().table);
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
