import { render } from 'preact';

const root = document.getElementById('app');
if (root === null) throw new Error('index.html has no #app element to render into.');
render(<h1>Bitscroll</h1>, root);
