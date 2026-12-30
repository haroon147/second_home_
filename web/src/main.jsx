import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { LangProvider } from './i18n';
import { LiveProvider } from './lib/live';
import App from './App';
import './lib/firebase'; // Firebase app + Analytics
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <LangProvider>
        <LiveProvider>
          <App />
        </LiveProvider>
      </LangProvider>
    </BrowserRouter>
  </React.StrictMode>
);
