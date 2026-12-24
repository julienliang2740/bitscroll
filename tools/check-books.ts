import { BOOKS, readBookFolder } from './book-folder.ts';

const { problems, files } = readBookFolder(process.argv[2] ?? BOOKS);
for (const problem of problems) console.error(problem);
console.log(`${files} ${files === 1 ? 'file' : 'files'} checked, ${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}.`);
process.exitCode = problems.length === 0 ? 0 : 1;
