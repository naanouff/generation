import '@naanouff/w3dts-editor-ui/styles.css';
import { createRoot } from 'react-dom/client';
import { AvatarApp } from './AvatarApp';
import '../studio/studio.css';
import './avatarStudio.css';

createRoot(document.getElementById('studio-root')!).render(<AvatarApp />);
