import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles.css';
import { restoreCachedTokensSynchronously } from '@/theme-engine/tokenApplier';
import { DashboardApp } from '@/dashboard/DashboardApp';

// Synchronously apply cached adaptive tokens before React mounts to eliminate theme flash
restoreCachedTokensSynchronously();

const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <React.StrictMode>
      <DashboardApp />
    </React.StrictMode>
  );
}
