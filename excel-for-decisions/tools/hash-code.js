// Scramble a new unlock code for src/worksheets.js.
// Usage:  node tools/hash-code.js NEWCODE
// Copy the printed value into codeHash (worksheet) or walkHash (walkthrough) for that worksheet, then run build.py.
const code = process.argv[2];
if (!code) { console.log('Usage: node tools/hash-code.js NEWCODE'); process.exit(1) }
let h = 5381; for (const ch of code.trim().toUpperCase()) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
console.log(`${code.trim().toUpperCase()} -> ${h.toString(36)}`);
