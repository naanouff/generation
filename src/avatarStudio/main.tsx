import { createRoot } from 'react-dom/client';
import { AvatarApp } from './AvatarApp';
import './avatarStudio.css';

createRoot(document.getElementById('avatar-root')!).render(<AvatarApp />);
