{
const { WS: SHEETS, pdesc } = WS;
const LOCKS_ON = true; // each worksheet, and its walkthrough, needs the instructor's code
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TICK = '<svg class="tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
const LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const STORE = 'gaa-s2-genai-excel-v4';
const saved = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {} } catch (e) { return {} } })();
const persist = () => { try { localStorage.setItem(STORE, JSON.stringify({ cur: S.cur, unlocked: [...S.unlocked], name: S.name, seen: [...S.seen], walkOpen: [...S.walkOpen], w: S.w.map(x => ({ ai: x.ai, xl: x.xl, psel: x.psel, aiSel: x.aiSel, dec: x.dec, step: x.step, tries: x.tries, first: x.first, decTries: x.decTries, demo: x.demo, filled: x.filled })) })) } catch (e) { } };
const NOFN = 'No function';
const firstFn = f => (/^=\s*([A-Z][A-Z0-9.]*)\(/i.exec(f) || [])[1]?.toUpperCase() || NOFN;
const pivEq = (a, b) => a && b && a.rows === b.rows && (a.cols || '') === (b.cols || '') && a.agg === b.agg && (a.agg === 'Count' || a.val === b.val) && (a.ff || '') === (b.ff || '') && (a.ff ? String(a.fv) === String(b.fv) : true);

// ---------- workbook ----------
function newWb(w) { const wb = { sheets: {}, names: {} }; for (const [n, t] of Object.entries(w.tabs)) wb.sheets[n] = { data: t.data.map(r => r.slice()), f: {} }; return wb }
function place(wb, s, side, f) { const { r, c } = Eng.parseAddr(s[side]); const end = s.fill || r; for (let rr = r; rr <= end; rr++) wb.sheets[s.tab].f[Eng.addr(rr, c)] = Eng.shiftFormula(f, rr - r, 0) }
function build(i) { const w = SHEETS[i], x = S.w[i]; const wb = newWb(w); for (const s of w.steps) { if (s.kind) continue; if (x.ai[s.id]) place(wb, s, 'ai', x.ai[s.id]); if (x.xl[s.id]) place(wb, s, 'xl', x.xl[s.id]) } Eng.recalc(wb); x.wb = wb }
function keyBuild(w) { const wb = newWb(w); for (const s of w.steps) if (!s.kind) { place(wb, s, 'ai', s.key); place(wb, s, 'xl', s.key) } Eng.recalc(wb); return wb }
function box(wb, s, side) { const sh = Eng.sheetOf(wb, s.tab), { r, c } = Eng.parseAddr(s[side]); const end = s.fill || r; let R2 = end, C2 = c; for (const [k, o] of sh.spillFrom || []) { const [ar, ac] = o; if (ac === c && ar >= r && ar <= end) { const [kr, kc] = k.split(',').map(Number); R2 = Math.max(R2, kr); C2 = Math.max(C2, kc) } } return { r1: r, c1: c, r2: R2, c2: C2 } }

const S = { name: saved.name || '', seen: new Set(saved.seen || []), walkOpen: new Set(saved.walkOpen || []), cur: saved.cur || 0, unlocked: new Set(LOCKS_ON ? (saved.unlocked || []) : SHEETS.map((_, i) => i)), w: [] };
SHEETS.forEach((w, i) => {
  const sv = (saved.w || [])[i] || {};
  const kw = keyBuild(w), exp = {};
  for (const s of w.steps) if (!s.kind) { const b = box(kw, s, 'xl'); const v = []; for (let r = b.r1; r <= b.r2; r++) for (let c = b.c1; c <= b.c2; c++) v.push(Eng.cellValue(kw, s.tab, r, c)); exp[s.id] = { h: b.r2 - b.r1 + 1, w: b.c2 - b.c1 + 1, v } }
  S.w.push({ ai: sv.ai || {}, xl: sv.xl || {}, psel: sv.psel || {}, aiSel: sv.aiSel || {}, tries: sv.tries || {}, first: sv.first || {}, decTries: sv.decTries || 0, demo: !!sv.demo, filled: !!sv.filled, dec: sv.dec ?? null, step: sv.step || 0, fn: {}, msg: {}, kw, exp, tab: null, sel: null });
  build(i);
});
if (!S.unlocked.has(S.cur) && S.unlocked.size) S.cur = Math.min(...S.unlocked);
const W = () => SHEETS[S.cur], X = () => S.w[S.cur];
const kfn = i => (tab, a) => { const p = Eng.parseAddr(a); return Eng.cellValue(S.w[i].kw, tab, p.r, p.c) };
const isDecide = () => X().step >= W().steps.length;

// ---------- checking ----------
function same(a, b) {
  const bl = v => v == null || v === ''; if (bl(a) && bl(b)) return true; if (bl(a) || bl(b)) return false;
  if (a instanceof Eng.Err || b instanceof Eng.Err) return a instanceof Eng.Err && b instanceof Eng.Err && a.e === b.e;
  if (typeof a !== typeof b) return false;
  if (typeof a === 'number') return Math.abs(a - b) < 0.005 || Math.abs(a - b) <= 1e-9 * Math.abs(b);
  return a === b;
}
function cells(i, s, side) { const x = S.w[i], e = x.exp[s.id], { r, c } = Eng.parseAddr(s[side]); const out = []; for (let a = 0; a < e.h; a++) { const row = []; for (let b = 0; b < e.w; b++) row.push(Eng.cellValue(x.wb, s.tab, r + a, c + b)); out.push(row) } return out }
function grade(i, s, side) {
  const x = S.w[i];
  if (s.kind === 'pivot') { const p = x[side][s.id]; return { set: !!p, ok: !!p && pivEq(p, s.key) } }
  if (!x[side][s.id]) return { set: false, ok: false };
  const e = x.exp[s.id], g = cells(i, s, side).flat(); let match = 0, err = null;
  const sb = box(x.wb, s, side), extentOk = (sb.r2 - sb.r1 + 1) === e.h && (sb.c2 - sb.c1 + 1) === e.w;
  g.forEach((v, k) => { if (v instanceof Eng.Err && !err) err = v; if (same(v, e.v[k])) match++ });
  return { set: true, ok: match === e.v.length && extentOk, match, total: e.v.length, err, extentOk };
}
const stepDone = (i, s) => grade(i, s, 'ai').ok && grade(i, s, 'xl').ok;
const wsDone = i => SHEETS[i].steps.every(s => stepDone(i, s));
const errHelp = e => ({ '#NAME?': 'Something in it is not a known function or name.', '#SPILL!': 'The result needs empty cells below or to the right.', '#DIV/0!': 'Something is divided by zero.', '#VALUE!': 'An argument is the wrong type, or the ranges are different sizes.', '#N/A': 'A lookup or split found no match.', '#CALC!': 'FILTER found no matching rows.', '#REF!': 'It points to a range that does not exist.', '#ERROR!': 'The formula could not be read.' }[e] || '');
function verdict(s) {
  const a = grade(S.cur, s, 'ai'), x = grade(S.cur, s, 'xl');
  if (!a.set && !x.set) return { t: 'Start with step 1: complete the prompt and run it.', c: 'info' };
  if (!x.set) return { t: 'The AI has answered. Now do step 2: work out the same thing with Excel, so you can see whether the AI got it right. Its answer goes in the blue column next to the AI\u2019s.', c: 'info' };
  if (!x.ok) { const why = s.kind ? '' : x.err ? ` It returns ${x.err.e}. ${errHelp(x.err.e)}` : x.total > 1 ? ` ${x.match} of ${x.total} values are right.` : ''; return { t: `Your Excel answer is not right yet.${why} Pick a different ${s.kind ? 'set of pivot settings' : 'formula'} in step 2.`, c: 'bad' } }
  if (!a.set) return { t: 'Your Excel answer is right. Now run the AI prompt in step 1 and see whether it agrees.', c: 'info' };
  if (!a.ok) return { t: 'Your Excel answer is right, so the AI answer is wrong. Look at the prompt in step 1, change your choices and run it again. Compare the orange and blue columns in the spreadsheet below.', c: 'bad' };
  return { t: s.kind ? 'Verified: the AI and Excel agree, and both are right.' : 'Verified: the orange (AI) and blue (Excel) columns below match, and both are right.', c: 'ok' };
}

// ---------- formatting ----------
const inr = n => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
function fmt(v, tab, c) {
  if (v == null) return ''; if (v instanceof Eng.Err) return v.e; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'number') { const f = (W().tabs[tab]?.fmt || {})[Eng.colStr(c)]; if (f === 'pct') return (v * 100).toFixed(1) + '%'; if (f === 'inr') return inr(Math.round(v * 100) / 100); return Number.isInteger(v) ? String(v) : v.toLocaleString('en-IN', { maximumFractionDigits: 3 }) }
  return String(v);
}
function shuffle(a, key) { let h = 7; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) % 2147483647; const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { h = h * 16807 % 2147483647; const j = h % (i + 1);[o[i], o[j]] = [o[j], o[i]] } return o }

// ---------- page ----------
function renderNav() { $('#wsnav').innerHTML = SHEETS.map((w, i) => `<button data-ws="${i}" aria-current="${i === S.cur}"><span class="n">${i + 1}</span>${esc(w.title)}${S.unlocked.has(i) ? (wsDone(i) && S.w[i].dec === w.decision.correct(kfn(i)) ? TICK : '') : LOCK}</button>`).join('') }
$('#wsnav').addEventListener('click', e => { const b = e.target.closest('[data-ws]'); if (!b) return; endWalk(); S.cur = +b.dataset.ws; persist(); renderAll(); if (S.unlocked.has(S.cur)) showInstructions() });

function renderAll() {
  renderNav(); const app = $('#app');
  if (!S.unlocked.has(S.cur)) {
    app.innerHTML = `<div class="lock"><h2>Worksheet ${S.cur + 1} is locked</h2><p style="margin:0">Enter the code your instructor gives you when the class is ready for <b>${esc(W().title)}</b>.</p><form id="unl"><input id="code" autocomplete="off" aria-label="Unlock code" placeholder="Code"><button class="btn pri" type="submit">Unlock</button></form><div id="unlmsg" class="hint" role="status"></div><p class="lockcontact">If you are interested in using this in your class, reach out to me at <a href="mailto:drpnvasist@gmail.com?subject=Messy%20Data%20Challenge">drpnvasist@gmail.com</a>.</p></div>`;
    $('#unl').addEventListener('submit', e => { e.preventDefault(); if (WS.hash($('#code').value) === W().codeHash) { S.unlocked.add(S.cur); persist(); renderAll(); showInstructions() } else $('#unlmsg').textContent = 'That code does not open this worksheet.' });
    return;
  }
  app.innerHTML = `<section class="intro" id="intro"></section><section class="work" id="work" aria-live="polite"></section><section class="sheetbox" id="sheetbox"><div class="sbhead"><h2>The spreadsheet</h2><p>The AI's answers land in the <span class="key a">orange</span> columns and your Excel answers in the <span class="key x">blue</span> columns. Click a coloured cell to jump to its task.</p></div><div class="bar" style="grid-template-columns:70px auto minmax(0,1fr)"><div class="addr" id="addr"></div><div class="fx">fx</div><input id="fxin" readonly aria-label="Formula in the selected cell"></div><div class="tabs" id="tabs" role="tablist"></div><div class="gwrap" id="gwrap"></div></section>`;
  renderIntro(); renderWork(); syncSheetTab(); renderTabs(); renderGrid(); renderBar();
}
const refresh = () => { renderIntro(); renderWork(); renderGrid(); renderBar(); renderNav() };

function renderIntro() {
  const w = W(), x = X(), n = w.steps.length, all = wsDone(S.cur);
  const pills = w.steps.map((s, i) => `<button class="pill${i === x.step ? ' on' : ''}${stepDone(S.cur, s) ? ' done' : ''}" data-step="${i}"><span class="pn">${stepDone(S.cur, s) ? '✓' : i + 1}</span>${esc(s.title)}</button>`).join('') + `<button class="pill dpill${isDecide() ? ' on' : ''}${x.dec != null && x.dec === w.decision.correct(kfn(S.cur)) ? ' done' : ''}" data-step="${n}"><span class="pn">${all ? '★' : LOCK}</span>Decide</button>`;
  $('#intro').innerHTML = `<div class="introgrid"><div class="q"><div class="lbl2">The business question</div><h2>${esc(w.decision.q)}</h2><p>${esc(w.problem)}</p></div><aside class="how"><div class="lbl2">How each task works</div><ol><li><span class="sw a"></span>Step 1: ask the AI</li><li><span class="sw x"></span>Step 2: check it with Excel</li><li><span class="sw c"></span>Both right: go to the next task</li></ol><div class="btns hb"><button class="btn pri walk" data-walk><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l9 5-9 5z" fill="currentColor"/></svg>Walk me through it</button><button class="btn small" id="reset">${x.confirmReset ? 'Click again to clear' : 'Start again'}</button></div>${S.cur > 0 ? `<button class="btn small fillprev" data-fillprev>${prevLabel()}</button>` : ''}${typeof DL !== 'undefined' && DL[w.id] ? `<div class="dlrow"><div class="lbl2">Work offline</div><div class="dlbtns"><button class="btn small" data-dl="xlsx"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v7M3 5.5 6 8.5 9 5.5M1.5 10.5h9" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>Excel file</button><button class="btn small" data-dl="pdf"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1v7M3 5.5 6 8.5 9 5.5M1.5 10.5h9" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>Instructions (PDF)</button></div><p class="dlnote">The same tabs and steps, to do in your own Excel.</p></div>` : ''}</aside></div><nav class="stepper" aria-label="Tasks">${pills}</nav>`;
}

function renderWork() {
  const w = W(), x = X();
  if (isDecide()) { renderDecide(); return }
  const s = w.steps[x.step], n = w.steps.length;
  const a = grade(S.cur, s, 'ai'), g = grade(S.cur, s, 'xl'), v = verdict(s), m = x.msg[s.id];
  // box 1
  const sel = x.psel[s.id] || (x.psel[s.id] = {}); let txt = esc(s.prompt.text);
  for (const [k, opts] of Object.entries(s.prompt.blanks)) txt = txt.replace(`{${k}}`, `<select data-blank="${k}" aria-label="Fill in the blank"><option value="">choose…</option>${shuffle(opts, s.id + k).map(o => `<option ${sel[k] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`);
  const got = x.ai[s.id];
  const box1 = `<article class="box b1"><h3>Step 1: Ask the AI</h3><p class="sub">Complete the prompt by choosing an option in each blank, then run it.</p><p class="prompt">${txt}</p><div class="btns"><button class="btn pri" data-act="run" ${runOff(s) ? 'disabled' : ''}>Run the prompt</button></div>${got ? `<p class="aiwrote">The AI ${s.kind ? 'built this pivot: ' + esc(pdesc(got)) : `wrote this formula: <code>${esc(got)}</code>`}</p>` : ''}</article>`;
  // box 2
  let inner;
  if (s.kind === 'pivot') {
    const cur = x.xl[s.id];
    inner = `<p class="sub">Which pivot settings answer the task? Pick one.</p><div class="cands">${shuffle(s.pcands.map((_, i) => i), s.id).map(i => `<label><input type="radio" name="pc" value="${i}" ${cur && JSON.stringify(cur) === JSON.stringify(s.pcands[i]) ? 'checked' : ''}><span style="font-family:Inter">${esc(pdesc(s.pcands[i]))}</span></label>`).join('')}</div><div class="btns"><button class="btn pri" data-act="applyp" disabled>Use these settings</button></div>`;
  } else {
    const groups = {}; s.cands.forEach(f => (groups[firstFn(f)] ||= []).push(f));
    const chips = [...new Set([...w.fns, ...Object.keys(groups)])].sort((p, q) => p === NOFN ? 1 : q === NOFN ? -1 : 0);
    const fn = x.fn[s.id];
    inner = `<p class="sub"><b>a.</b> Which function does this need?</p><div class="fchips">${chips.map(c => `<button data-fn="${esc(c)}" aria-pressed="${c === fn}">${esc(c)}</button>`).join('')}</div>`;
    if (fn) {
      const f = FN[fn], list = groups[fn] || [];
      if (f) inner += `<details class="fhelp"><summary><b class="mono">${fn}</b>: ${esc(f.what)}</summary><div class="syn mono">${esc(f.syn)}</div><dl>${f.args.map(([p, q]) => `<dt class="mono">${esc(p)}</dt><dd>${esc(q)}</dd>`).join('')}</dl><p><b>Example</b> <code>${esc(f.ex)}</code></p><p><b>Watch out</b> ${esc(f.watch)}</p><p><b>Google Sheets</b> ${esc(f.gs)}</p></details>`;
      inner += list.length ? `<p class="sub"><b>b.</b> Which of these formulas gives the right answer? Pick one.</p><div class="cands">${shuffle(list, s.id + fn).map(fo => `<label><input type="radio" name="fc" value="${esc(fo)}" ${x.xl[s.id] === fo ? 'checked' : ''}><span>${esc(fo)}</span></label>`).join('')}</div><div class="btns"><button class="btn pri" data-act="apply" disabled>Use this formula</button></div>` : `<p class="msg info">No formula for this step starts with ${esc(fn)}. Read the task again: is it adding, counting, looking up, filtering or splitting text?</p>`;
    }
  }
  const box2 = `<article class="box b2"><h3>Step 2: Check with Excel</h3>${inner}</article>`;
  const next = stepDone(S.cur, s) ? `<button class="btn pri" data-step="${x.step + 1}">${x.step + 1 < n ? 'Next task' : 'Next: make the decision'}</button>` : '';
  const status = `<div class="status msg ${m ? m.c : v.c}" role="status"><span>${esc(m ? m.t : v.t)}</span>${next}</div>`;
  const piv = s.kind === 'pivot' ? `<article class="box b3"><h3>The two pivots</h3>${compareView(s)}</article>` : '';
  $('#work').innerHTML = `<div class="stephead"><div class="lbl2">Task ${x.step + 1} of ${n}</div><h2>${esc(s.task)}</h2></div><div class="pair">${box1}${box2}</div>${status}${piv}`;
  syncApply();
}
function compareView(s) {
  const x = X();
  if (s.kind === 'pivot') {
    const a = x.ai[s.id], b = x.xl[s.id];
    return `<div class="pv2"><div><h4><span class="sw a"></span>The AI's pivot (step 1)</h4>${a ? pivotTable(a) : '<p class="hint">Run the prompt in step 1.</p>'}</div><div><h4><span class="sw x"></span>Your Excel pivot (step 2)</h4>${b ? pivotTable(b) : '<p class="hint">Choose settings in step 2.</p>'}</div></div>`;
  }
  const A = x.ai[s.id] ? cells(S.cur, s, 'ai') : null, B = x.xl[s.id] ? cells(S.cur, s, 'xl') : null, e = x.exp[s.id];
  const { r, c } = Eng.parseAddr(s.ai);
  const label = i => { if (e.h === 1) return ''; const lab = s.fill && c > 1 ? Eng.cellValue(x.wb, s.tab, r + i, 1) : null; return lab != null && lab !== '' ? String(lab) : `Row ${i + 1}` };
  const show = (row, cc) => row ? row.map((v, j) => fmt(v, s.tab, cc + j)).filter(t => t !== '').join(', ') : '';
  const rows = Array.from({ length: e.h }, (_, i) => i).slice(0, 12);
  const xc = Eng.parseAddr(s.xl).c;
  const body = rows.map(i => { const av = A && A[i], bv = B && B[i]; const both = av && bv; const agree = both && av.every((v, j) => same(v, bv[j])); return `<tr>${label(i) ? `<td class="lab">${esc(label(i))}</td>` : ''}<td>${esc(show(av, c)) || '<span class="hint">–</span>'}</td><td>${esc(show(bv, xc)) || '<span class="hint">–</span>'}</td><td class="m">${both ? (agree ? '<span class="y">same</span>' : '<span class="n">different</span>') : ''}</td></tr>` }).join('');
  const more = e.h > 12 ? `<p class="hint">Showing 12 of ${e.h} rows. The spreadsheet below has them all.</p>` : '';
  return `<div class="scroll"><table class="cmp"><thead><tr>${label(0) ? '<th></th>' : ''}<th><span class="sw a"></span> AI answer</th><th><span class="sw x"></span> Excel answer</th><th></th></tr></thead><tbody>${body}</tbody></table></div>${more}`;
}
function renderDecide() {
  const w = W(), x = X(), dec = w.decision, all = wsDone(S.cur), ci = dec.correct(kfn(S.cur));
  const left = w.steps.filter(s => !stepDone(S.cur, s)).map(s => s.title);
  $('#work').innerHTML = `<div class="stephead"><div class="lbl2">Last step</div><h2>Make the decision</h2></div><article class="box b3 decide"><p class="sub">You have checked every number. Now use them to answer the business question, as you would in a note to the manager.</p><h3 class="dq">${esc(dec.q)}</h3>${all ? `<form id="decf">${dec.options().map((o, i) => `<label><input type="radio" name="dec" value="${i}" ${x.dec === i ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}<div class="btns"><button class="btn pri" type="submit">Submit my decision</button></div></form>${x.dec != null ? (x.dec === ci ? `<div class="msg ok">Right call. ${esc(dec.why)}</div>` : '<div class="msg bad">Not quite. Look at the numbers you verified in the tasks and try again.</div>') + '<div class="btns"><button class="btn" id="showres">See my result card</button></div>' : ''}` : `<p class="msg info">This opens once every task is verified. Still to do: ${esc(left.join(', '))}.</p>`}</article>`;
}

// ---------- events ----------
const runOff = s => { const sel = X().psel[s.id] || {}; return Object.keys(s.prompt.blanks).some(k => !sel[k]) || (X().aiSel[s.id] === JSON.stringify(sel) && !!X().ai[s.id]) };
function syncApply() {
  const x = X(), s = W().steps[x.step]; if (!s) return;
  const r = document.querySelector('#work input[name=fc]:checked'), b = document.querySelector('#work [data-act=apply]'); if (b) b.disabled = !r || r.value === x.xl[s.id];
  const p = document.querySelector('#work input[name=pc]:checked'), bp = document.querySelector('#work [data-act=applyp]'); if (bp) bp.disabled = !p || JSON.stringify(s.pcands[+p.value]) === JSON.stringify(x.xl[s.id]);
  const br = document.querySelector('#work [data-act=run]'); if (br) br.disabled = runOff(s);
}
function syncSheetTab() { const x = X(), s = W().steps[x.step]; x.tab = s && !s.kind ? s.tab : (x.tab && W().tabs[x.tab] ? x.tab : Object.keys(W().tabs).slice(-1)[0]) }
function goStep(i) { const x = X(); x.step = Math.max(0, Math.min(i, W().steps.length)); syncSheetTab(); persist(); renderIntro(); renderWork(); renderTabs(); renderGrid(); renderBar(); $('#intro').scrollIntoView({ block: 'nearest' }) }
document.addEventListener('click', e => {
  if (!e.target.closest('#intro,#work')) return;
  const x = X(), s = W().steps[x.step];
  const st = e.target.closest('[data-step]'); if (st) { goStep(+st.dataset.step); return }
  if (e.target.id === 'reset') { if (!x.confirmReset) { x.confirmReset = true; renderIntro(); return } Object.assign(x, { ai: {}, xl: {}, psel: {}, aiSel: {}, tries: {}, first: {}, decTries: 0, demo: false, filled: false, dec: null, step: 0, fn: {}, msg: {}, confirmReset: false }); build(S.cur); persist(); renderAll(); return }
  const fb = e.target.closest('[data-fn]'); if (fb && s) { x.fn[s.id] = fb.dataset.fn; renderWork(); return }
  const act = e.target.closest('[data-act]')?.dataset.act; if (!act || !s) return;
  if (act === 'run') { const sel = x.psel[s.id] || {}; x.ai[s.id] = s.prompt.build(sel); x.aiSel[s.id] = JSON.stringify(sel); delete x.msg[s.id]; build(S.cur); track(s, 'ai'); persist(); refresh(); return }
  if (act === 'apply') { const r = document.querySelector('#work input[name=fc]:checked'); if (!r) return; x.xl[s.id] = r.value; build(S.cur); track(s, 'xl'); persist(); refresh(); return }
  if (act === 'applyp') { const r = document.querySelector('#work input[name=pc]:checked'); if (!r) return; x.xl[s.id] = s.pcands[+r.value]; track(s, 'xl'); persist(); refresh(); return }
});
document.addEventListener('change', e => {
  if (e.target.closest('#work input[type=radio]')) { syncApply(); return }
  const sel = e.target.closest('#work select[data-blank]'); if (!sel) return; const s = W().steps[X().step]; (X().psel[s.id] ||= {})[sel.dataset.blank] = sel.value; persist(); syncApply();
});
document.addEventListener('submit', e => { if (e.target.id !== 'decf') return; e.preventDefault(); const v = new FormData(e.target).get('dec'); if (v == null) return; X().dec = +v; X().decTries = (X().decTries || 0) + 1; persist(); renderWork(); renderIntro(); renderNav(); showResult() });

// ---------- spreadsheet ----------
function renderTabs() { $('#tabs').innerHTML = Object.keys(W().tabs).map(n => `<button role="tab" data-tab="${n}" aria-selected="${n === X().tab}">${n}</button>`).join('') }
document.addEventListener('click', e => { const b = e.target.closest('#tabs [data-tab]'); if (!b) return; X().tab = b.dataset.tab; renderTabs(); renderGrid(); renderBar() });
function regions(tab) { const out = []; W().steps.forEach((s, i) => { if (s.kind || s.tab !== tab) return; const e = X().exp[s.id]; for (const side of ['ai', 'xl']) { const { r, c } = Eng.parseAddr(s[side]); out.push({ i, side, r1: r, c1: c, r2: r + e.h - 1, c2: c + e.w - 1 }) } }); return out }
function renderGrid() {
  const x = X(), tab = x.tab, gw = $('#gwrap'); const sh = x.wb.sheets[tab], d = sh.data, regs = regions(tab);
  let R = Math.max(d.length, 10), C = Math.max(...d.map(r => r.length), 6);
  for (const g of regs) { R = Math.max(R, g.r2); C = Math.max(C, g.c2) }
  for (const k of (sh.spillFrom || new Map()).keys()) { const [r, c] = k.split(',').map(Number); R = Math.max(R, r); C = Math.max(C, c) }
  R += 1; C = Math.min(C, 30);
  const wt = []; for (let c = 1; c <= C; c++) { let m = 4; for (let r = 1; r <= R; r++) { const t = fmt(Eng.cellValue(x.wb, tab, r, c), tab, c), k = fmt(Eng.cellValue(x.kw, tab, r, c), tab, c), L = Math.max(t.length, k.length); const num = typeof Eng.cellValue(x.kw, tab, r, c) === 'number' || typeof Eng.cellValue(x.wb, tab, r, c) === 'number'; m = Math.max(m, r === 1 ? Math.min(L, 7) : num ? L + 1 : Math.min(L, 14)) } wt.push(m) }
  const tot = wt.reduce((p, q) => p + q, 0);
  let h = '<table class="g fit"><colgroup><col style="width:34px">' + wt.map(v => `<col style="width:${(v / tot * 100).toFixed(2)}%">`).join('') + '</colgroup><thead><tr><th></th>' + Array.from({ length: C }, (_, i) => `<th>${Eng.colStr(i + 1)}</th>`).join('') + '</tr></thead><tbody>';
  for (let r = 1; r <= R; r++) {
    h += `<tr${r === 1 ? ' class="h"' : ''}><th>${r}</th>`;
    for (let c = 1; c <= C; c++) {
      const v = Eng.cellValue(x.wb, tab, r, c), g = d[r - 1]?.[c - 1], hasG = g !== undefined && g !== null && g !== '';
      const rg = regs.find(q => r >= q.r1 && r <= q.r2 && c >= q.c1 && c <= q.c2), act = rg && rg.i === x.step;
      const cls = [hasG ? 'gv' : '', rg ? (rg.side === 'ai' ? 'ca' : 'cx') : '', act ? 'act' : '', typeof v === 'number' ? 'n' : '', v instanceof Eng.Err ? 'e' : '', x.sel && x.sel.r === r && x.sel.c === c ? 's' : ''].filter(Boolean).join(' ');
      const tx = fmt(v, tab, c); h += `<td data-r="${r}" data-c="${c}" class="${cls}"${tx.length > 8 ? ` title="${esc(tx)}"` : ''}>${esc(tx)}</td>`;
    }
    h += '</tr>';
  }
  gw.innerHTML = h + '</tbody></table>';
  const a = gw.querySelector('td.act'); if (a) { const top = a.offsetTop - 40; if (top > gw.clientHeight - 60 || top < gw.scrollTop) gw.scrollTop = Math.max(0, top) }
}
document.addEventListener('click', e => {
  const td = e.target.closest('#gwrap td[data-r]'); if (!td) return; const x = X(), r = +td.dataset.r, c = +td.dataset.c; x.sel = { r, c };
  const rg = regions(x.tab).find(q => r >= q.r1 && r <= q.r2 && c >= q.c1 && c <= q.c2);
  if (rg && rg.i !== x.step) { x.step = rg.i; persist(); renderIntro(); renderWork() }
  renderGrid(); renderBar();
});
function renderBar() {
  const x = X(); if (!x.sel) { $('#addr').textContent = ''; $('#fxin').value = 'Click a cell to see its formula'; return }
  const a = Eng.addr(x.sel.r, x.sel.c), sh = x.wb.sheets[x.tab]; $('#addr').textContent = a;
  const f = sh.f[a], v = Eng.cellValue(x.wb, x.tab, x.sel.r, x.sel.c), own = (sh.spillFrom || new Map()).get(x.sel.r + ',' + x.sel.c);
  $('#fxin').value = f != null ? f : own ? `(spilled from ${Eng.addr(own[0], own[1])})` : v == null ? '' : String(v instanceof Eng.Err ? v.e : v);
}

// ---------- pivots ----------
function pivotTable(p) {
  const d = W().tabs.Orders.data, hd = d[0], ix = h => hd.indexOf(h); let rows = d.slice(1);
  if (p.ff && p.fv) rows = rows.filter(r => String(r[ix(p.ff)]) === p.fv);
  const rk = [...new Set(rows.map(r => r[ix(p.rows)]))].sort(), ck = p.cols ? [...new Set(rows.map(r => r[ix(p.cols)]))].sort() : [];
  const agg = list => { if (p.agg === 'Count') return list.length || ''; const n = list.map(r => r[ix(p.val)]).filter(v => typeof v === 'number'); if (!n.length) return ''; const s = n.reduce((a, b) => a + b, 0); return p.agg === 'Sum' ? s : s / n.length };
  const f = v => v === '' ? '' : p.agg === 'Average' ? v.toFixed(2) : p.agg === 'Count' ? v : p.val === 'Revenue' ? inr(v) : v.toLocaleString('en-IN');
  const cell = (rv, cv) => f(agg(rows.filter(r => (rv == null || r[ix(p.rows)] === rv) && (cv == null || r[ix(p.cols)] === cv))));
  let h = `<div class="ptab"><table><thead><tr><th>${esc(p.agg)} of ${esc(p.val)}${p.ff ? ` (${esc(p.ff)} = ${esc(p.fv)})` : ''}</th>${ck.map(c => `<th>${esc(c)}</th>`).join('')}<th>${p.cols ? 'Total' : 'Value'}</th></tr></thead><tbody>`;
  for (const rv of rk) h += `<tr><td>${esc(rv)}</td>${ck.map(cv => `<td>${cell(rv, cv)}</td>`).join('')}<td>${cell(rv, null)}</td></tr>`;
  return h + `<tr class="tot"><td>Total</td>${ck.map(cv => `<td>${cell(null, cv)}</td>`).join('')}<td>${cell(null, null)}</td></tr></tbody></table></div>`;
}

function track(s, side) { const x = X(); const t = (x.tries[s.id] ||= { ai: 0, xl: 0 }); t[side]++; if (t[side] === 1) (x.first[s.id] ||= {})[side] = grade(S.cur, s, side).ok }

// ---------- modals ----------
function modal(html, cls = '') {
  closeModal();
  const back = document.createElement('div'); back.className = 'mback'; back.id = 'mback';
  back.innerHTML = `<div class="mdl ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(back);
  back.addEventListener('mousedown', e => { if (e.target === back) closeModal() });
  back.querySelector('[data-close]')?.focus();
}
function closeModal() { document.getElementById('mback')?.remove() }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('mback')) closeModal() });
// Offline copies of the current worksheet (shown only once it is unlocked)
function download(kind) {
  const f = DL[W().id] && DL[W().id][kind]; if (!f) return;
  const bin = atob(f.b64), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const type = kind === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const blob = new Blob([buf], { type });
  // Inside the claude.ai artifact viewer, files must go through its downloads capability; everywhere else, a normal browser download.
  if (window.claude && typeof window.claude.use === 'function') {
    window.claude.use('downloads').then(d => d ? d.save({ filename: f.name, data: blob }).catch(() => { }) : plainSave(blob, f.name)).catch(() => plainSave(blob, f.name));
    return;
  }
  plainSave(blob, f.name);
}
function plainSave(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-dl]'); if (b && S.unlocked.has(S.cur)) download(b.dataset.dl) });
document.addEventListener('click', e => { if (e.target.id === 'showres') showResult(); if (e.target.closest('[data-close]')) closeModal(); if (e.target.closest('[data-instr]') && S.unlocked.has(S.cur)) showInstructions() });

function showInstructions() {
  const w = W(); S.seen.add(w.id); persist();
  const tasks = w.steps.map(s => `<li><b>${esc(s.title)}.</b> ${esc(s.task)}</li>`).join('');
  modal(`<div class="mhead"><div class="lbl2">Worksheet ${S.cur + 1} instructions</div><h2>${esc(w.title)}</h2></div>
  <section><h3>The situation</h3><p>${esc(w.problem)}</p><p><b>The question you will answer:</b> ${esc(w.decision.q)}</p></section>
  <section><h3>What you need to do</h3><p>Work through these ${w.steps.length} tasks in order, using the task buttons near the top of the page:</p><ol class="ilist">${tasks}</ol></section>
  <section><h3>How to do each task</h3><ol class="ilist"><li><b>Step 1: ask the AI.</b> Choose an option in each blank of the prompt and run it. The AI’s answer goes into the orange column of the spreadsheet${w.steps.some(s => s.kind === 'pivot') ? ' (for the pivot tasks, the two pivots appear side by side under the boxes instead)' : ''}.</li><li><b>Step 2: check it with Excel.</b> Pick the function the task needs, then pick the formula that gives the right answer. It goes into the blue column, next to the AI’s.</li><li><b>Read the status line.</b> It tells you whether your Excel answer is right and whether the AI got it right. If the AI is wrong, fix the prompt and run it again. The task gets a tick when both are right.</li></ol></section>
  <section><h3>Finish</h3><p>When every task has a tick, open <b>Decide</b>, choose your answer to the business question and submit it. You will get a result card that you can copy as an image.</p></section>
  <section><h3>Stuck?</h3><p>Press <b>Walk me through it</b>. It fills in the whole worksheet one click at a time and explains each move. It opens with a code from your instructor. Afterwards, clear it and try it yourself.</p></section>${S.cur > 0 ? `<section><h3>Earlier work missing?</h3><p>If your work on the earlier worksheets is not there, for example because you are on a different computer, press <b>${esc(prevLabel())}</b>. It fills in their tasks so you can review them. You do not need them for this worksheet: each worksheet stands on its own.</p></section>` : ''}
  <div class="btns mfoot"><span class="hint">Click outside this box to close it. The Instructions button at the top brings it back.</span><button class="btn pri" data-close>Start the worksheet</button></div>`, 'instr');
}

function evalData() {
  const w = W(), x = X(), n = w.steps.length;
  const ver = w.steps.filter(s => stepDone(S.cur, s)).length;
  const aiF = w.steps.filter(s => x.first[s.id]?.ai).length, xlF = w.steps.filter(s => x.first[s.id]?.xl).length;
  const ok = x.dec === w.decision.correct(kfn(S.cur));
  const score = Math.round(((ok ? (x.decTries <= 1 ? 40 : 25) : 0) + 30 * ver / n + 15 * aiF / n + 15 * xlF / n));
  if (x.demo || x.filled) return { w, n, ver, aiF, xlF, ok, score: 0, band: x.demo ? 'Walkthrough' : 'Filled in', how: x.demo ? 'Guided walkthrough' : 'Filled in automatically', demo: true, tries: x.decTries || 0, when: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) };
  const band = score >= 85 ? 'Excellent' : score >= 65 ? 'Good' : score >= 45 ? 'Fair' : 'Keep practising';
  return { w, n, ver, aiF, xlF, ok, score, band, tries: x.decTries || 0, when: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) };
}
function showResult() {
  const d = evalData();
  modal(`<div class="mhead"><div class="lbl2">Worksheet ${S.cur + 1} result</div><h2>How you did</h2></div>
  <label class="nm1">Your name for the card <input id="ename" value="${esc(S.name)}" placeholder="Type your name" autocomplete="name"></label>
  <div class="ecard-wrap"><canvas id="ecv" width="1200" height="760" aria-label="Result card"></canvas></div>
  <div class="btns mfoot"><span class="hint" id="cpmsg" role="status"></span><button class="btn" data-close>Close</button><button class="btn pri" id="cpimg">Copy as image</button></div>`, 'res');
  drawCard(d);
  document.getElementById('ename').addEventListener('input', e => { S.name = e.target.value.slice(0, 60); persist(); drawCard(evalData()) });
  document.getElementById('cpimg').addEventListener('click', copyCard);
}
function drawCard(d) {
  const cv = document.getElementById('ecv'); if (!cv) return; const g = cv.getContext('2d'), Wd = cv.width, H = cv.height;
  const F = (s, wt = 500, fam = 'Inter, Arial, sans-serif') => `${wt} ${s}px ${fam}`;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, Wd, H);
  g.fillStyle = '#4fb3e8'; g.fillRect(0, 0, Wd, 150);
  g.fillStyle = '#0b2236'; g.font = F(26, 600); g.fillText('Excel for Decisions', 56, 58);
  g.font = F(44, 700, 'Outfit, Inter, Arial, sans-serif'); g.fillText(`Worksheet ${S.cur + 1}: ${d.w.title}`, 56, 116);
  g.fillStyle = '#10223a'; g.font = F(30, 600); g.fillText(S.name.trim() || 'Name not given', 56, 212);
  g.fillStyle = '#4b5d73'; g.font = F(22, 400); g.fillText(d.when, 56, 248);
  // score circle
  const cx = Wd - 170, cy = 250, rr = 92; g.lineWidth = 18; g.strokeStyle = '#e3edf5'; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = d.score >= 65 ? '#12805c' : d.score >= 45 ? '#ff7a1a' : '#b42318'; g.beginPath(); g.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * d.score / 100); g.stroke();
  g.fillStyle = '#10223a'; g.textAlign = 'center'; g.font = F(56, 700, 'Outfit, Inter, Arial, sans-serif'); g.fillText(d.demo ? '\u2013' : String(d.score), cx, cy + 14); g.font = F(20, 500); g.fillStyle = '#4b5d73'; g.fillText(d.demo ? 'not scored' : 'out of 100', cx, cy + 44); g.fillStyle = '#10223a'; g.font = F(26, 600); g.fillText(d.band, cx, cy + rr + 50); g.textAlign = 'left';
  const rows = [
    ...(d.demo ? [['How it was done', d.how, true]] : []),
    ['Business decision', d.ok ? (d.tries <= 1 ? 'Right, first time' : `Right, after ${d.tries} tries`) : 'Not right yet', d.ok],
    ['Tasks verified', `${d.ver} of ${d.n}`, d.ver === d.n],
    ['AI prompts right first time', `${d.aiF} of ${d.n}`, d.aiF === d.n],
    ['Excel answers right first time', `${d.xlF} of ${d.n}`, d.xlF === d.n],
  ];
  if (d.demo) rows.length = 3;
  let y = 330; rows.forEach(([k, v, good]) => { g.fillStyle = '#f2f7fb'; g.fillRect(56, y, 760, 74); g.fillStyle = good ? '#12805c' : '#ff7a1a'; g.fillRect(56, y, 8, 74); g.fillStyle = '#4b5d73'; g.font = F(22, 500); g.fillText(k, 84, y + 46); g.fillStyle = '#10223a'; g.font = F(26, 700); g.textAlign = 'right'; g.fillText(v, 796, y + 47); g.textAlign = 'left'; y += 88 });
  g.fillStyle = '#4b5d73'; g.font = F(19, 400); g.fillText('GenAI-Augmented Analytics. Sample data; AI answers simulated on the page.', 56, H - 34);
}
async function copyCard() {
  const cv = document.getElementById('ecv'), msg = document.getElementById('cpmsg');
  try {
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    msg.textContent = 'Copied. Paste it where your instructor asked.';
  } catch (err) {
    const img = new Image(); img.src = cv.toDataURL('image/png'); img.alt = 'Result card'; img.className = 'ecard-img';
    cv.replaceWith(img); msg.textContent = 'Your browser blocked automatic copying. Right-click the card and choose Copy image.';
  }
}

// ---------- walkthrough ----------
let WK = null;
function walkPlan() {
  const w = W(), q = [];
  w.steps.forEach((s, i) => { q.push({ t: 'ai', s, i }); q.push({ t: 'xl', s, i }); q.push({ t: 'ok', s, i }) });
  q.push({ t: 'dec' }); return q;
}
function startWalk(force) {
  const x = X();
  if (!force && (Object.keys(x.ai).length || Object.keys(x.xl).length || x.dec != null) && !x.demo) {
    modal(`<div class="mhead"><h2>Walk through this worksheet?</h2></div><p style="margin:0">The walkthrough fills in every answer, one click at a time, and explains each move. It replaces the work you have already done on this worksheet, and its result card is not scored.</p><div class="btns mfoot"><button class="btn" data-close>Cancel</button><button class="btn pri" id="walkgo">Start the walkthrough</button></div>`);
    return;
  }
  closeModal(); tour(-1);
  Object.assign(x, { ai: {}, xl: {}, psel: {}, aiSel: {}, tries: {}, first: {}, decTries: 0, dec: null, fn: {}, msg: {}, demo: true, filled: false }); build(S.cur); persist();
  WK = { ws: S.cur, q: walkPlan(), i: -1 }; goStep(0); renderNav(); walkCard('Here is how this worksheet is done. Each click on Next does one move and explains it. You can stop at any time.', null);
}
function walkNext() {
  if (!WK || WK.ws !== S.cur) { endWalk(); return }
  WK.i++; const a = WK.q[WK.i], x = X(), w = W(); if (!a) { endWalk(); return }
  const n = WK.q.length;
  if (a.t === 'ai') {
    const s = a.s; if (x.step !== a.i) goStep(a.i);
    const sel = Object.fromEntries(Object.entries(s.prompt.blanks).map(([k, v]) => [k, v[0]]));
    x.psel[s.id] = sel; x.ai[s.id] = s.prompt.build(sel); x.aiSel[s.id] = JSON.stringify(sel); build(S.cur); persist(); refresh();
    walkCard(`<b>Task ${a.i + 1}, step 1: ask the AI.</b> The blanks are filled with <b>${Object.values(sel).map(esc).join('</b>, <b>')}</b> and the prompt is run. ${s.kind ? 'The AI builds its pivot.' : 'The AI’s answer appears in the orange column of the spreadsheet.'}`, '#work .b1');
  } else if (a.t === 'xl') {
    const s = a.s;
    if (s.kind === 'pivot') { x.xl[s.id] = s.pcands[0]; persist(); refresh(); walkCard(`<b>Task ${a.i + 1}, step 2: check with Excel.</b> The right pivot settings are: ${esc(pdesc(s.pcands[0]))}`, '#work .b2') }
    else { const f = s.cands[0], fn = firstFn(f); x.fn[s.id] = fn; x.xl[s.id] = f; build(S.cur); persist(); refresh(); const card = FN[fn]; walkCard(`<b>Task ${a.i + 1}, step 2: check with Excel.</b> This needs <b class="mono">${esc(fn === NOFN ? 'plain arithmetic' : fn)}</b>${card ? `, which ${esc(card.what.charAt(0).toLowerCase() + card.what.slice(1))}` : '.'} The right formula is <code>${esc(f)}</code>. It fills the blue column.`, '#work .b2') }
  } else if (a.t === 'ok') {
    walkCard(`<b>Task ${a.i + 1} verified.</b> The AI’s answer and the Excel answer match, and both are right, so the task gets a tick. ${a.i + 1 < w.steps.length ? 'Next comes task ' + (a.i + 2) + '.' : 'All tasks are done, so the decision opens.'}`, s => document.querySelector('#work .status'));
  } else if (a.t === 'dec') {
    goStep(w.steps.length); const ci = w.decision.correct(kfn(S.cur)); x.dec = ci; x.decTries = 1; persist(); renderWork(); renderIntro(); renderNav();
    walkCard(`<b>The decision.</b> The verified numbers point to: <b>${esc(w.decision.options()[ci])}</b>. ${esc(w.decision.why)}`, '#work .decide', true);
  }
}
function walkCard(html, target, last) {
  document.getElementById('wkcard')?.remove();
  const c = document.createElement('div'); c.id = 'wkcard'; c.className = 'wkcard'; c.setAttribute('role', 'status');
  const n = WK.q.length, i = Math.max(0, WK.i + 1);
  c.innerHTML = `<div class="wkhead"><span class="lbl2">Walkthrough ${i} of ${n}</span><div class="wkbar"><span style="width:${(i / n * 100).toFixed(1)}%"></span></div></div><p>${html}</p><div class="btns"><button class="btn" data-wk="exit">${last ? 'Close' : 'Stop'}</button><span style="flex:1"></span>${last ? '<button class="btn" data-wk="clear">Clear it and try it myself</button>' : '<button class="btn pri" data-wk="next">Next</button>'}</div>`;
  document.body.appendChild(c);
  const el = typeof target === 'function' ? target() : target ? document.querySelector(target) : null;
  if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash') }
  c.querySelector('[data-wk=next],[data-wk=clear]')?.focus();
}
function askWalkCode() {
  modal(`<div class="mhead"><div class="lbl2">Walk me through it</div><h2>Enter the walkthrough code</h2></div><p style="margin:0">The walkthrough fills in every answer for you, so it opens with a code your instructor gives you. Try the worksheet yourself first.</p><form id="wkf" class="lockf"><input id="wkcode" autocomplete="off" aria-label="Walkthrough code" placeholder="Code"><button class="btn pri" type="submit" id="wkcodego">Unlock the walkthrough</button></form><div id="wkcodemsg" class="hint" role="status"></div><div class="btns mfoot"><button class="btn" data-close>Cancel</button></div>`);
  document.getElementById('wkf').addEventListener('submit', e => e.preventDefault());
  document.getElementById('wkcode').focus();
}
function endWalk() { WK = null; document.getElementById('wkcard')?.remove() }
document.addEventListener('click', e => {
  if (e.target.closest('[data-walk]')) { if (!W().walkHash || S.walkOpen.has(W().id)) startWalk(false); else askWalkCode(); return }
  if (e.target.id === 'wkcodego') { const v = document.getElementById('wkcode').value; if (WS.hash(v) === W().walkHash) { S.walkOpen.add(W().id); persist(); closeModal(); startWalk(false) } else document.getElementById('wkcodemsg').textContent = 'That code does not open the walkthrough for this worksheet.'; return }
  if (e.target.id === 'walkgo') { startWalk(true); return }
  const b = e.target.closest('[data-wk]'); if (!b) return;
  const a = b.dataset.wk;
  if (a === 'next') walkNext();
  else if (a === 'exit') endWalk();
  else if (a === 'clear') { endWalk(); const x = X(); Object.assign(x, { ai: {}, xl: {}, psel: {}, aiSel: {}, tries: {}, first: {}, decTries: 0, dec: null, fn: {}, msg: {}, demo: false, filled: false }); build(S.cur); persist(); renderAll(); }
});
document.addEventListener('keydown', e => { if (WK && e.key === 'ArrowRight' && !e.target.matches('input,select,textarea')) walkNext() });

// ---------- fill earlier worksheets ----------
function prevList() { const n = S.cur; return n === 1 ? 'worksheet 1' : n === 2 ? 'worksheets 1 and 2' : `worksheets 1 to ${n}` }
function prevLabel() { return 'Fill in ' + prevList() }
function askFillPrev() {
  modal(`<div class="mhead"><h2>${esc(prevLabel())}?</h2></div><p style="margin:0">This fills every task in ${esc(prevList())} with the right AI prompt and the right Excel formula, so you can see that work again if it was lost, for example because you are on a different computer or the browser’s data was cleared. Tasks you have already completed stay as they are. The decision questions are left for you to answer, and the result cards of those worksheets are not scored.</p><div class="btns mfoot"><button class="btn" data-close>Cancel</button><button class="btn pri" id="fillgo">Fill them in</button></div>`);
}
function fillPrev() {
  const done = [];
  for (let j = 0; j < S.cur; j++) {
    const w = SHEETS[j], x = S.w[j]; let changed = false;
    for (const s of w.steps) {
      if (stepDone(j, s)) continue;
      const sel = Object.fromEntries(Object.entries(s.prompt.blanks).map(([k, v]) => [k, v[0]]));
      x.psel[s.id] = sel; x.ai[s.id] = s.prompt.build(sel); x.aiSel[s.id] = JSON.stringify(sel);
      if (s.kind === 'pivot') x.xl[s.id] = s.pcands[0]; else { x.xl[s.id] = s.cands[0]; x.fn[s.id] = firstFn(s.cands[0]) }
      delete x.msg[s.id]; changed = true;
    }
    build(j);
    if (changed) { x.filled = true; x.step = w.steps.length }
    S.unlocked.add(j); done.push(j + 1);
  }
  persist(); closeModal(); renderNav();
  modal(`<div class="mhead"><h2>Done</h2></div><p style="margin:0">${esc(prevList().charAt(0).toUpperCase() + prevList().slice(1))} ${S.cur === 1 ? 'is' : 'are'} now filled in. Open ${S.cur === 1 ? 'it' : 'them'} from the worksheet tabs at the top to review the work or answer the decision question.</p><div class="btns mfoot"><button class="btn pri" data-close>Continue</button></div>`);
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-fillprev]')) { askFillPrev(); return }
  if (e.target.id === 'fillgo') { fillPrev(); return }
});

// ---------- tour ----------
const TOUR = [
  { sel: '#wsnav', t: 'Five worksheets', p: 'Each worksheet is one business problem. Work through them in order, as the class reaches each one.' },
  { sel: '#intro .q', t: 'The business question', p: 'This is what the manager wants to know. Every task on this worksheet collects one piece of evidence for it.' },
  { sel: '#intro .stepper', t: 'The tasks', p: 'Work through the tasks from left to right. A tick means the task is verified. The last one, Decide, opens when all the others are done.', pre: () => goStep(0) },
  { sel: '#work .b1', t: 'Step 1: Ask the AI', p: 'Complete the prompt by choosing an option in each blank, then run it. The AI answers in the orange column of the spreadsheet. A careless prompt gives a wrong answer, just as with a real AI tool.' },
  { sel: '#work .b2', t: 'Step 2: Check with Excel', p: 'Work out the same thing yourself. First pick the function the task needs and read what it does. Then pick the one formula that gives the right answer. It fills the blue column.' },
  { sel: '#work .status', t: 'Did the AI get it right?', p: 'This line tells you. If your Excel answer is right and the AI disagrees, the AI was wrong: go back to step 1 and fix the prompt.' },
  { sel: '#sheetbox', t: 'The spreadsheet', p: 'The AI answers land in the orange columns and your Excel answers in the blue columns, side by side, so you can compare them. Click any cell to see the formula behind it.' },
  { sel: '#intro .walk', t: 'Stuck? Walk me through it', p: 'This button fills in the whole worksheet one click at a time and explains each move, so you can see how it is done. Then clear it and try it yourself.' },
  { sel: '#intro .dpill', t: 'Decide', p: 'When every task is verified, answer the business question using the numbers you checked.' },
];
let tourAt = -1;
function tour(i) {
  closeModal();
  if (i >= 0 && !S.unlocked.has(S.cur)) { document.querySelectorAll('.tour-spot,.tour-card,.tour-block').forEach(n => n.remove()); tourAt = -1; document.getElementById('code')?.focus(); return }
  document.querySelectorAll('.tour-spot,.tour-card,.tour-block').forEach(n => n.remove());
  if (i < 0 || i >= TOUR.length) { tourAt = -1; return }
  tourAt = i; const st = TOUR[i]; st.pre && st.pre();
  const el = document.querySelector(st.sel); if (!el) { tour(i + 1); return }
  el.scrollIntoView({ block: 'center', inline: 'nearest' });
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect(), pad = 6;
    const blk = document.createElement('div'); blk.className = 'tour-block'; document.body.appendChild(blk);
    const sp = document.createElement('div'); sp.className = 'tour-spot';
    const top = Math.max(4, r.top - pad), left = Math.max(4, r.left - pad), bot = Math.min(innerHeight - 4, r.bottom + pad), right = Math.min(innerWidth - 4, r.right + pad);
    Object.assign(sp.style, { top: top + 'px', left: left + 'px', width: (right - left) + 'px', height: (bot - top) + 'px' }); document.body.appendChild(sp);
    const c = document.createElement('div'); c.className = 'tour-card'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Tour');
    c.innerHTML = `<div class="lbl2">${i + 1} of ${TOUR.length}</div><h3>${esc(st.t)}</h3><p>${esc(st.p)}</p><div class="btns"><button class="btn" data-tour="end">Close</button><span style="flex:1"></span>${i ? '<button class="btn" data-tour="back">Back</button>' : ''}<button class="btn pri" data-tour="next">${i === TOUR.length - 1 ? 'Finish' : 'Next'}</button></div>`;
    document.body.appendChild(c);
    const cw = Math.min(360, innerWidth - 24); c.style.width = cw + 'px'; const ch = c.offsetHeight;
    let y = bot + 10 + ch < innerHeight ? bot + 10 : top - 10 - ch >= 0 ? top - 10 - ch : innerHeight - ch - 12;
    let x0 = Math.min(Math.max(12, left), innerWidth - cw - 12);
    Object.assign(c.style, { top: y + 'px', left: x0 + 'px' });
    c.querySelector('[data-tour=next]').focus();
  });
}
document.addEventListener('click', e => { const t = e.target.closest('[data-tour]'); if (t) { const a = t.dataset.tour; tour(a === 'next' ? tourAt + 1 : a === 'back' ? tourAt - 1 : -1); return } if (e.target.closest('#tourbtn')) tour(0) });
document.addEventListener('keydown', e => { if (tourAt < 0) return; if (e.key === 'Escape') tour(-1); else if (e.key === 'ArrowRight') tour(tourAt + 1); else if (e.key === 'ArrowLeft') tour(tourAt - 1) });
addEventListener('resize', () => { if (tourAt >= 0) tour(tourAt) });

renderAll();
if (S.unlocked.has(S.cur) && !S.seen.has(W().id)) showInstructions();
}
