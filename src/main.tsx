import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Gracefully handle browser DOMExceptions from pointer lock lifecycle
window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  if (
    reason &&
    (reason.name === 'SecurityError' ||
      reason.name === 'DOMException' ||
      (typeof reason.message === 'string' &&
        (reason.message.includes('pointer') ||
          reason.message.includes('lock') ||
          reason.message.includes('exited the lock'))))
  ) {
    event.preventDefault();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
