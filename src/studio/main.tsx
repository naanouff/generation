import '@naanouff/w3dts-editor-ui/styles.css';
import { createRoot } from 'react-dom/client';
import { StudioApp } from './StudioApp';
import './studio.css';

createRoot(document.getElementById('studio-root')!).render(<StudioApp />);
