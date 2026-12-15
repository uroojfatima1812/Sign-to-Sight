import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/main.css';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { LangProvider } from './context/LangContext.jsx';
import { STORAGE_KEYS, safeStorage } from './constants/storageKeys.js';
import { applyTheme, getTheme } from './utils/theme.js';
import { registerServiceWorker } from './utils/offline.js';

applyTheme(getTheme());
registerServiceWorker();

// Apply the last known role theme immediately so a refresh does not flash the default colours
if (safeStorage.get(STORAGE_KEYS.token)) document.documentElement.dataset.role = safeStorage.get(STORAGE_KEYS.role) || 'guest';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <LangProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LangProvider>
    </BrowserRouter>
  </React.StrictMode>
);
