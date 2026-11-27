import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/atkinson-hyperlegible-next';
import '@fontsource-variable/atkinson-hyperlegible-mono';
import './styles.css';
import App from './App';
import PatrolApp from './PatrolApp';

// The patrol console is the product. The earlier sea console stays at ?sea.
const Root = new URLSearchParams(window.location.search).has('sea') ? App : PatrolApp;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
