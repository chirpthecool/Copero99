// Builds the userscript players install: joins the parts in src/ in name order into dist/copero99.user.js.
// The parts all live inside one wrapper function (opened in 00-header.js, closed in 99-end.js), so they are
// simply glued together, unchanged. Usage: node build.js
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, 'src');
const out = path.join(__dirname, 'dist', 'copero99.user.js');
const parts = fs.readdirSync(src).filter(f => f.endsWith('.js')).sort();

const problems = [];
parts.slice(0, -1).forEach(f => {
    if (!fs.readFileSync(path.join(src, f), 'utf8').endsWith('\n')) problems.push(f + ' does not end with a line break');
});
// A line `@include <file>` is replaced by that file from src/ (the panel's CSS, the manager lists), so long styling and
// data can live in files of their own
const include = (text, part) => text.replace(/^[ \t]*@include ([\w./-]+)[ \t]*\r?\n/gm, (line, file) => {
    const full = path.join(src, file);
    if (!fs.existsSync(full)) {
        problems.push(part + ' includes ' + file + ', which is missing');
        return line;
    }
    const body = fs.readFileSync(full, 'utf8');
    return /\n$/.test(body) ? body : body + '\n';
});
const code = parts.map(f => include(fs.readFileSync(path.join(src, f), 'utf8'), f)).join('');
const header = (code.match(/@version\s+(\S+)/) || [])[1];
const inCode = (code.match(/const VERSION = '([^']+)'/) || [])[1];
if (header !== inCode) problems.push(`@version (${header}) and VERSION (${inCode}) differ`);
// Every c99… field the script adds to Copero's objects (or the page's) is listed, with what it means, in 05-career-state.js
const table = (code.match(/\/\/ C99 FIELDS\r?\n([\s\S]*?)\/\/ END C99 FIELDS/) || [])[1];
if (!table) problems.push('the C99 FIELDS table is missing');
else {
    const listed = new Set(table.match(/\bc99[A-Z]\w*/g));
    const unlisted = [...new Set(code.match(/\bc99[A-Z]\w*/g))].filter(name => !listed.has(name));
    if (unlisted.length) problems.push('c99 fields missing from the C99 FIELDS table (05-career-state.js): ' + unlisted.join(', '));
}
// The parts share one scope, so a second top-level function with the same name would silently replace the first
const names = (code.match(/^ {4}function (\w+)/gm) || []).map(line => line.trim().slice(9));
const twice = [...new Set(names.filter((name, i) => names.indexOf(name) !== i))];
if (twice.length) problems.push('functions defined twice: ' + twice.join(', '));
if (problems.length) {
    console.error('Build failed:\n- ' + problems.join('\n- '));
    process.exit(1);
}

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, code);
console.log(`Built ${path.relative(__dirname, out)} (version ${header}) from ${parts.length} parts.`);
