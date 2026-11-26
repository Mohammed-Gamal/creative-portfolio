import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initialTheme } from './lib/hooks';
import './index.css';

// Apply the stored theme before the first paint so there is no flash of the
// wrong colour scheme on a reload.
document.documentElement.dataset.theme = initialTheme();

const root = document.getElementById('root');
if (root) createRoot(root).render(<StrictMode><App /></StrictMode>);
