const WSM = require(require('path').join(__dirname, '..', 'src', 'worksheets.js'));
function shuffle(a, key) { let h = 7; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 2147483647; const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { h = h * 16807 % 2147483647; const j = h % (i + 1);[o[i], o[j]] = [o[j], o[i]] } return o }
const out = WSM.WS.map(w => ({
  id: w.id, title: w.title, problem: w.problem, start: w.start,
  tabs: Object.fromEntries(Object.entries(w.tabs).map(([k, t]) => [k, { data: t.data, fmt: t.fmt || {} }])),
  steps: w.steps.map(s => ({ id: s.id, kind: s.kind || 'formula', title: s.title, tab: s.tab, ai: s.ai, xl: s.xl, fill: s.fill, task: s.task,
    prompt: s.prompt ? { text: s.prompt.text, blanks: Object.fromEntries(Object.entries(s.prompt.blanks).map(([k, o]) => [k, shuffle(o, s.id + k)])) } : null })),
  decision: { q: w.decision.q, options: w.decision.options() },
}));
require('fs').writeFileSync(process.argv[2] || 'ws.json', JSON.stringify(out, null, 1));
console.log(out.map(w => w.id + ' ' + Object.keys(w.tabs).join(',') + ' steps=' + w.steps.length).join('\n'));
