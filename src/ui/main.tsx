import listings from 'virtual:book-index';
import { render } from 'preact';
import { start } from '../core/reader.ts';
import { App } from './app.tsx';
import { loadPrefs } from './platform/saved-prefs.ts';
import { isWide } from './platform/screen.ts';
import './styles/index.css';

const root = document.getElementById('app');
if (root === null) throw new Error('index.html has no #app element to render into.');
const reader = start({ listings, address: location.hash.slice(1), prefs: loadPrefs(), wide: isWide() });
render(<App start={reader} />, root);
