import { Platform } from 'react-native';

// A computer's browser draws a grey scroll bar beside every scrolling screen, which a phone
// never shows. Hide it on the web so the app looks like it does on a phone. Scrolling with
// the mouse wheel, trackpad, keyboard and touch all keep working.
const CSS = `
* { scrollbar-width: none; -ms-overflow-style: none; }
*::-webkit-scrollbar { display: none; width: 0; height: 0; }
`;

if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('hide-scrollbars')) {
  const style = document.createElement('style');
  style.id = 'hide-scrollbars';
  style.textContent = CSS;
  document.head.appendChild(style);
}
