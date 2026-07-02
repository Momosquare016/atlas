import React from 'react';
import ReactDOM from 'react-dom/client';
import PanelApp from './PanelApp';
import './styles/global.css';
import './styles/hud.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PanelApp />
  </React.StrictMode>
);
