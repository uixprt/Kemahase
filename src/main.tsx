import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { DebugErrorToast } from './components/DebugErrorToast.tsx';
import { installGlobalErrorListeners } from './utils/errorReporter.ts';
import './index.css';

installGlobalErrorListeners();

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <DebugErrorToast />
  </>
);
