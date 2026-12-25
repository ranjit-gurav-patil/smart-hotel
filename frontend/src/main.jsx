import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './index.css';

// Register PWA service worker for offline-aware tablet shifts
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('[PWA] Mejwani is ready for offline-aware shifts.');
  },
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
