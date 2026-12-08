import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { TrainerScreen } from './app/TrainerScreen';
import { initBridge } from './state/bridge';
import './styles.css';

initBridge();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <TrainerScreen />
  </StrictMode>,
);
