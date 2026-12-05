// Excel-syntax formula engine: tokenizer, parser, evaluator, spills, fill-down shifting.
const Eng = (() => {
  class Err { constructor(e) { this.e = e } }
  class Arr { constructor(a) { this.a = a } }
  class Rng { constructor(sh, r1, c1, r2, c2) { Object.assign(this, { sh, r1, c1, r2, c2 }) } }
  class Lam { constructor(params, body, env) { Object.assign(this, { params, body, env }) } }
  const E = s => new Err(s);
  const isErr = v => v instanceof Err;
  const colNum = s => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n };
  const colStr = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - m - 1) / 26 } return s };
  const addr = (r, c) => colStr(c) + r;
  const parseAddr = a => { const m = /^\$?([A-Z]+)\$?(\d+)$/i.exec(a); return m ? { r: +m[2], c: colNum(m[1]) } : null };

  // ---------- tokenizer ----------
  const REF = /^((?:'[^']+'|[A-Za-z_][A-Za-z0-9_]*)!)?(?:(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?::(\$?)([A-Za-z]{1,3})(\$?)(\d+))?|(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3}))(#)?/;
  function tokenize(src) {
    const t = []; let i = 0;
    while (i < src.length) {
      const ch = src[i], rest = src.slice(i);
      if (/\s/.test(ch)) { i++; continue }
      if (ch === '"') { let j = i + 1, s = ''; for (; ;) { if (j >= src.length) throw 'Missing closing quote'; if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue } break } s += src[j++] } t.push({ k: 'str', v: s }); i = j + 1; continue }
      let m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(rest);
      if (m && !/[A-Za-z_]/.test(rest[m[0].length] || '')) { t.push({ k: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue }
      m = REF.exec(rest);
      if (m && !/[A-Za-z0-9_(.]/.test(rest[m[0].length] || '')) {
        let sh = m[1] ? m[1].slice(0, -1).replace(/^'|'$/g, '') : null;
        if (m[11]) t.push({ k: 'ref', sh, full: true, c1: colNum(m[11]), c2: colNum(m[13]) });
        else {
          const r = { k: 'ref', sh, r1: +m[5], c1: colNum(m[3]) };
          if (m[9]) { r.r2 = +m[9]; r.c2 = colNum(m[7]) }
          if (m[14]) r.spill = true;
          t.push(r);
        }
        i += m[0].length; continue;
      }
      m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(rest);
      if (m) { t.push({ k: 'id', v: m[0] }); i += m[0].length; continue }
      m = /^(<=|>=|<>|[-+*\/^&=<>%(),])/.exec(rest);
      if (m) { t.push({ k: 'op', v: m[0] }); i += m[0].length; continue }
      if (ch === ';') { t.push({ k: 'op', v: ',' }); i++; continue }
      throw `Unexpected character "${ch}"`;
    }
    return t;
  }

  // ---------- parser ----------
  function parse(formula) {
    const src = formula.replace(/^=/, '');
    const t = tokenize(src); let p = 0;
    const peek = () => t[p], isOp = v => t[p] && t[p].k === 'op' && t[p].v === v;
    const need = v => { if (!isOp(v)) throw `Expected "${v}"`; p++ };
    function cmp() { let l = cat(); while (t[p] && t[p].k === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(t[p].v)) { const o = t[p++].v; l = { n: 'bin', o, l, r: cat() } } return l }
    function cat() { let l = add(); while (isOp('&')) { p++; l = { n: 'bin', o: '&', l, r: add() } } return l }
    function add() { let l = mul(); while (isOp('+') || isOp('-')) { const o = t[p++].v; l = { n: 'bin', o, l, r: mul() } } return l }
    function mul() { let l = pow(); while (isOp('*') || isOp('/')) { const o = t[p++].v; l = { n: 'bin', o, l, r: pow() } } return l }
    function pow() { let l = un(); while (isOp('^')) { p++; l = { n: 'bin', o: '^', l, r: un() } } return l }
    function un() { if (isOp('-')) { p++; return { n: 'neg', x: un() } } if (isOp('+')) { p++; return un() } return post() }
    function post() { let x = prim(); for (; ;) { if (isOp('%')) { p++; x = { n: 'pct', x } } else if (isOp('(') && (x.n === 'call' || x.n === 'name' || x.n === 'invoke')) { x = { n: 'invoke', f: x, args: argl() } } else break } return x }
    function argl() { need('('); const a = []; if (isOp(')')) { p++; return a } for (; ;) { if (isOp(',') ) { a.push({ n: 'blank' }); p++; continue } if (isOp(')')) { a.push({ n: 'blank' }); p++; return a } a.push(cmp()); if (isOp(',')) { p++; if (isOp(')')) { a.push({ n: 'blank' }); p++; return a } continue } need(')'); return a } }
    function prim() {
      const k = peek(); if (!k) throw 'Formula ends too early';
      if (k.k === 'num') { p++; return { n: 'lit', v: k.v } }
      if (k.k === 'str') { p++; return { n: 'lit', v: k.v } }
      if (k.k === 'ref') { p++; return { n: 'ref', ...k } }
      if (k.k === 'id') {
        p++; const u = k.v.toUpperCase();
        if (isOp('(')) return { n: 'call', f: u, args: argl() };
        if (u === 'TRUE') return { n: 'lit', v: true };
        if (u === 'FALSE') return { n: 'lit', v: false };
        return { n: 'name', v: u };
      }
      if (k.k === 'op' && k.v === '(') { p++; const x = cmp(); need(')'); return x }
      throw `Unexpected "${k.v}"`;
    }
    const ast = cmp(); if (p < t.length) throw `Unexpected "${t[p].v ?? t[p].k}"`; return ast;
  }

  // ---------- value helpers ----------
  const num = v => {
    if (v instanceof Arr) v = v.a[0][0];
    if (isErr(v)) return v; if (v == null || v === '') return 0; if (typeof v === 'boolean') return v ? 1 : 0; if (typeof v === 'number') return v;
    const s = String(v).trim().replace(/,/g, ''); if (s !== '' && !isNaN(+s)) return +s; return E('#VALUE!');
  };
  const str = v => { if (v instanceof Arr) v = v.a[0][0]; if (isErr(v)) return v; if (v == null) return ''; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; if (typeof v === 'number') return fmtNumRaw(v); return String(v) };
  const fmtNumRaw = n => Number.isInteger(n) ? String(n) : String(+n.toPrecision(15));
  const bool = v => { if (v instanceof Arr) v = v.a[0][0]; if (isErr(v)) return v; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v == null || v === '') return false; const s = String(v).toUpperCase(); if (s === 'TRUE') return true; if (s === 'FALSE') return false; return E('#VALUE!') };
  const shape = v => v instanceof Arr ? [v.a.length, v.a[0].length] : [1, 1];
  const grid = v => v instanceof Arr ? v.a : [[v]];
  const flat = v => v instanceof Arr ? v.a.flat() : [v];
  const mk = a => (a.length === 1 && a[0].length === 1) ? a[0][0] : new Arr(a);
  function lift(fn, ...args) { // elementwise over array args
    if (!args.some(x => x instanceof Arr)) return fn(...args);
    let R = 1, C = 1; for (const x of args) { const [r, c] = shape(x); R = Math.max(R, r); C = Math.max(C, c) }
    const out = []; for (let i = 0; i < R; i++) { const row = []; for (let j = 0; j < C; j++) row.push(fn(...args.map(x => { if (!(x instanceof Arr)) return x; const [r, c] = shape(x); return x.a[r === 1 ? 0 : i]?.[c === 1 ? 0 : j] ?? E('#N/A') }))); out.push(row) } return new Arr(out);
  }
  function compare(a, b) { // -1,0,1 Excel style
    const t = x => x == null ? 'n' : typeof x === 'number' ? 'num' : typeof x === 'boolean' ? 'bool' : 'str';
    let ta = t(a), tb = t(b);
    if (ta === 'n') { a = tb === 'str' ? '' : tb === 'bool' ? false : 0; ta = t(a) }
    if (tb === 'n') { b = ta === 'str' ? '' : ta === 'bool' ? false : 0; tb = t(b) }
    const rank = { num: 0, str: 1, bool: 2 };
    if (ta !== tb) return rank[ta] < rank[tb] ? -1 : 1;
    if (ta === 'str') { a = a.toLowerCase(); b = b.toLowerCase() }
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function binop(o, a, b) {
    return lift((x, y) => {
      if (isErr(x)) return x; if (isErr(y)) return y;
      if (o === '&') { return str(x) + str(y) }
      if (['=', '<>', '<', '>', '<=', '>='].includes(o)) { const c = compare(x, y); return { '=': c === 0, '<>': c !== 0, '<': c < 0, '>': c > 0, '<=': c <= 0, '>=': c >= 0 }[o] }
      x = num(x); y = num(y); if (isErr(x)) return x; if (isErr(y)) return y;
      if (o === '+') return x + y; if (o === '-') return x - y; if (o === '*') return x * y;
      if (o === '/') return y === 0 ? E('#DIV/0!') : x / y; if (o === '^') return Math.pow(x, y);
    }, a, b);
  }
  function wildRe(s) { return new RegExp('^' + s.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/~\*/g, '\u0001').replace(/\*/g, '.*').replace(/\?/g, '.').replace(/\u0001/g, '\\*') + '$', 'i') }
  function crit(c) {
    if (c instanceof Arr) c = c.a[0][0];
    if (typeof c === 'number') return v => typeof num(v) === 'number' && v !== '' && v != null && num(v) === c;
    if (typeof c === 'boolean') return v => v === c;
    const m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(c == null ? '' : String(c)); const op = m[1] || '=', rhs = m[2];
    const isN = rhs.trim() !== '' && !isNaN(+rhs);
    if (isN) { const n = +rhs; return v => { if (typeof v !== 'number') { if (op === '<>') return true; return false } return { '=': v === n, '<>': v !== n, '<': v < n, '>': v > n, '<=': v <= n, '>=': v >= n }[op] } }
    if (op === '=' || op === '<>') { const re = rhs === '' ? null : wildRe(rhs); const f = v => re ? (v != null && re.test(String(v))) : (v == null || v === ''); return op === '=' ? f : v => !f(v) }
    return v => { if (typeof v !== 'string') return false; const c2 = compare(v, rhs); return { '<': c2 < 0, '>': c2 > 0, '<=': c2 <= 0, '>=': c2 >= 0 }[op] };
  }

  // ---------- workbook ----------
  // wb = {sheets:{name:{data:[[...]], f:{'A1':'=..'}, out:Map, spill:Map}}, names:{NAME:'=..'}}
  function sheetOf(wb, name) { const k = Object.keys(wb.sheets).find(s => s.toLowerCase() === String(name).toLowerCase()); return k ? wb.sheets[k] : null }
  function given(sh, r, c) { const row = sh.data[r - 1]; return row ? row[c - 1] : undefined }
  function maxRow(sh) { let m = sh.data.length; for (const a in sh.f) m = Math.max(m, parseAddr(a).r); for (const k of (sh.spillFrom || new Map()).keys()) m = Math.max(m, +k.split(',')[0]); return m }

  function getCell(ctx, shName, r, c) {
    const wb = ctx.wb, sh = sheetOf(wb, shName); if (!sh) return E('#REF!');
    const g = given(sh, r, c); if (g !== undefined && g !== null && g !== '') return g;
    const a = addr(r, c);
    if (sh.f[a] != null) { const res = evalCell(ctx, sh, r, c); return res instanceof Arr ? res.a[0][0] : res }
    const key = r + ',' + c;
    if (sh.spillCur.has(key)) return sh.spillCur.get(key);
    if (sh.spillPrev && sh.spillPrev.has(key)) {
      const [ar, ac] = sh.spillPrevOwner.get(key); if (sh.f[addr(ar, ac)] != null) { const res = evalCell(ctx, sh, ar, ac); if (res instanceof Arr) { const v = res.a[r - ar]?.[c - ac]; if (v !== undefined) return v } }
    }
    return null;
  }
  function evalCell(ctx, sh, r, c) {
    const key = r + ',' + c;
    if (sh.res.has(key)) return sh.res.get(key);
    if (sh.busy.has(key)) return E('#CIRC!');
    sh.busy.add(key);
    let v; const f = sh.f[addr(r, c)];
    if (/^=/.test(f)) { try { v = evaluate(parseCached(f), { wb: ctx.wb, sh: sh.name, r, c, env: new Map() }) } catch (e) { v = E(typeof e === 'string' ? '#ERROR!' : '#ERROR!'); v.msg = String(e) } }
    else v = constVal(f);
    v = toVal(ctx, v);
    if (v instanceof Lam) v = E('#CALC!');
    // spill
    if (v instanceof Arr) {
      const [R, C] = shape(v); let blocked = false;
      for (let i = 0; i < R && !blocked; i++) for (let j = 0; j < C; j++) { if (!i && !j) continue; const rr = r + i, cc = c + j, g = given(sh, rr, cc); if ((g !== undefined && g !== null && g !== '') || sh.f[addr(rr, cc)] != null || (sh.spillOwnerCur.has(rr + ',' + cc) && sh.spillOwnerCur.get(rr + ',' + cc).join() !== [r, c].join())) { blocked = true; break } }
      if (blocked) v = E('#SPILL!');
      else for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { if (!i && !j) continue; const k2 = (r + i) + ',' + (c + j); sh.spillCur.set(k2, v.a[i][j]); sh.spillOwnerCur.set(k2, [r, c]) }
    }
    sh.busy.delete(key); sh.res.set(key, v); return v;
  }
  function constVal(s) { if (s == null) return null; const t = String(s).trim(); if (t === '') return null; if (!isNaN(+t)) return +t; if (/^true$/i.test(t)) return true; if (/^false$/i.test(t)) return false; return String(s) }
  const pc = new Map(); function parseCached(f) { if (!pc.has(f)) pc.set(f, parse(f)); return pc.get(f) }

  function recalc(wb) {
    for (const [name, sh] of Object.entries(wb.sheets)) { sh.name = name; sh.spillPrev = null; sh.spillPrevOwner = null }
    let prevSig = '';
    for (let pass = 0; pass < 4; pass++) {
      for (const sh of Object.values(wb.sheets)) { sh.res = new Map(); sh.busy = new Set(); sh.spillCur = new Map(); sh.spillOwnerCur = new Map() }
      const ctx = { wb };
      for (const sh of Object.values(wb.sheets)) for (const a in sh.f) { const { r, c } = parseAddr(a); evalCell(ctx, sh, r, c) }
      const sig = Object.values(wb.sheets).map(sh => [...sh.spillOwnerCur.keys()].sort().join(';')).join('|');
      for (const sh of Object.values(wb.sheets)) { sh.spillPrev = sh.spillCur; sh.spillPrevOwner = sh.spillOwnerCur }
      if (sig === prevSig) break; prevSig = sig;
    }
    for (const sh of Object.values(wb.sheets)) sh.spillFrom = sh.spillOwnerCur;
  }
  // value at a cell after recalc (display)
  function cellValue(wb, shName, r, c) {
    const sh = sheetOf(wb, shName); const g = given(sh, r, c); if (g !== undefined && g !== null && g !== '') return g;
    const key = r + ',' + c; if (sh.res && sh.res.has(key)) { const v = sh.res.get(key); return v instanceof Arr ? v.a[0][0] : v }
    if (sh.spillCur && sh.spillCur.has(key)) return sh.spillCur.get(key);
    return null;
  }
  function evalStandalone(wb, shName, r, c, formula) { // evaluate formula as if at (r,c), without writing
    const v = evaluate(parse(formula), { wb, sh: shName, r, c, env: new Map() });
    return toVal({ wb }, v);
  }

  // ---------- evaluator ----------
  function toVal(ctx, v) {
    if (v instanceof Rng) {
      const out = []; for (let r = v.r1; r <= v.r2; r++) { const row = []; for (let c = v.c1; c <= v.c2; c++) row.push(getCell(ctx, v.sh, r, c)); out.push(row) }
      return mk(out);
    }
    return v;
  }
  function evaluate(n, ctx) {
    switch (n.n) {
      case 'lit': return n.v;
      case 'blank': return null;
      case 'ref': {
        const sh = n.sh || ctx.sh; const s = sheetOf(ctx.wb, sh); if (!s) return E('#REF!');
        if (n.full) return new Rng(s.name, 1, Math.min(n.c1, n.c2), maxRow(s), Math.max(n.c1, n.c2));
        if (n.spill) { const res = s.f[addr(n.r1, n.c1)] != null ? evalCell(ctx, s, n.r1, n.c1) : E('#REF!'); return res }
        if (n.r2 == null) return new Rng(s.name, n.r1, n.c1, n.r1, n.c1);
        return new Rng(s.name, Math.min(n.r1, n.r2), Math.min(n.c1, n.c2), Math.max(n.r1, n.r2), Math.max(n.c1, n.c2));
      }
      case 'neg': return lift(x => { x = num(x); return isErr(x) ? x : -x }, toVal(ctx, evaluate(n.x, ctx)));
      case 'pct': return lift(x => { x = num(x); return isErr(x) ? x : x / 100 }, toVal(ctx, evaluate(n.x, ctx)));
      case 'bin': return binop(n.o, toVal(ctx, evaluate(n.l, ctx)), toVal(ctx, evaluate(n.r, ctx)));
      case 'name': {
        if (ctx.env.has(n.v)) return ctx.env.get(n.v);
        const nm = ctx.wb.names && Object.keys(ctx.wb.names).find(k => k.toUpperCase() === n.v);
        if (nm) { try { return evaluate(parseCached(ctx.wb.names[nm]), { ...ctx, env: new Map() }) } catch (e) { return E('#NAME?') } }
        const e = E('#NAME?'); e.msg = `"${n.v}" is not a known name`; return e;
      }
      case 'invoke': { const f = evaluate(n.f, ctx); return callLam(f, n.args.map(a => toVal(ctx, evaluate(a, ctx))), ctx) }
      case 'call': {
        if (n.f === 'LET') { const env = new Map(ctx.env); const c2 = { ...ctx, env }; for (let i = 0; i + 1 < n.args.length; i += 2) { if (n.args[i].n !== 'name') return E('#NAME?'); env.set(n.args[i].v, toVal(c2, evaluate(n.args[i + 1], c2))) } return evaluate(n.args[n.args.length - 1], c2) }
        if (n.f === 'LAMBDA') { const ps = n.args.slice(0, -1); if (ps.some(x => x.n !== 'name')) return E('#VALUE!'); return new Lam(ps.map(x => x.v), n.args[n.args.length - 1], ctx.env) }
        const fn = F[n.f];
        if (!fn) {
          const target = ctx.env.has(n.f) ? ctx.env.get(n.f) : (ctx.wb.names && Object.keys(ctx.wb.names).find(k => k.toUpperCase() === n.f)) ? evaluate({ n: 'name', v: n.f }, ctx) : null;
          if (target instanceof Lam) return callLam(target, n.args.map(a => toVal(ctx, evaluate(a, ctx))), ctx);
          const e = E('#NAME?'); e.msg = `${n.f} is not a function this workbook knows`; return e;
        }
        const raw = n.args.map(a => evaluate(a, ctx));
        return fn(raw, ctx);
      }
    }
    return E('#VALUE!');
  }
  function callLam(f, args, ctx) {
    if (!(f instanceof Lam)) return E('#VALUE!');
    if (args.length !== f.params.length) return E('#VALUE!');
    const env = new Map(f.env); f.params.forEach((p, i) => env.set(p, args[i]));
    return toVal(ctx, evaluate(f.body, { ...ctx, env }));
  }

  // ---------- functions ----------
  const V = (ctx, x) => toVal(ctx, x);
  const nums = (ctx, args) => { const out = []; for (const a of args) { if (a instanceof Rng || a instanceof Arr) { for (const v of flat(V(ctx, a))) { if (isErr(v)) return v; if (typeof v === 'number') out.push(v) } } else { const v = num(a); if (isErr(v)) return v; out.push(v) } } return out };
  const arr2 = (ctx, x) => grid(V(ctx, x));
  function ifsCore(ctx, ranges, crits) {
    const G = ranges.map(r => arr2(ctx, r).flat()); const n = G[0].length; if (G.some(g => g.length !== n)) return E('#VALUE!');
    const fs = crits.map(c => crit(V(ctx, c))); const ok = []; for (let i = 0; i < n; i++) ok.push(fs.every((f, k) => f(G[k][i]))); return ok;
  }
  function ifsLift(ctx, ranges, crits, fin) { const cv = crits.map(x => V(ctx, x)); return lift((...cs) => { const bad = cs.find(isErr); if (bad) return bad; const ok = ifsCore(ctx, ranges, cs); return isErr(ok) ? ok : fin(ok) }, ...cv) }
  const F = {
    SUM: (a, c) => { const v = nums(c, a); return isErr(v) ? v : v.reduce((s, x) => s + x, 0) },
    AVERAGE: (a, c) => { const v = nums(c, a); return isErr(v) ? v : v.length ? v.reduce((s, x) => s + x, 0) / v.length : E('#DIV/0!') },
    MIN: (a, c) => { const v = nums(c, a); return isErr(v) ? v : v.length ? Math.min(...v) : 0 },
    MAX: (a, c) => { const v = nums(c, a); return isErr(v) ? v : v.length ? Math.max(...v) : 0 },
    COUNT: (a, c) => a.reduce((s, x) => s + flat(V(c, x)).filter(v => typeof v === 'number').length, 0),
    COUNTA: (a, c) => a.reduce((s, x) => s + flat(V(c, x)).filter(v => v != null && v !== '').length, 0),
    ROUND: (a, c) => lift((x, d) => { x = num(x); d = num(d); if (isErr(x)) return x; const m = Math.pow(10, d); return Math.round(x * m + (x >= 0 ? 1e-9 : -1e-9)) / m }, V(c, a[0]), V(c, a[1] ?? 0)),
    ABS: (a, c) => lift(x => { x = num(x); return isErr(x) ? x : Math.abs(x) }, V(c, a[0])),
    SUMIF: (a, c) => { const r = arr2(c, a[0]).flat(), s = a[2] ? arr2(c, a[2]).flat() : r; return lift(cv => { if (isErr(cv)) return cv; const f = crit(cv); let t = 0; r.forEach((v, i) => { if (f(v) && typeof s[i] === 'number') t += s[i] }); return t }, V(c, a[1])) },
    COUNTIF: (a, c) => { const cr = V(c, a[1]); return lift(cv => { if (isErr(cv)) return cv; const f = crit(cv); return arr2(c, a[0]).flat().filter(f).length }, cr) },
    AVERAGEIF: (a, c) => { const r = arr2(c, a[0]).flat(), s = a[2] ? arr2(c, a[2]).flat() : r; return lift(cv => { if (isErr(cv)) return cv; const f = crit(cv); const v = []; r.forEach((x, i) => { if (f(x) && typeof s[i] === 'number') v.push(s[i]) }); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : E('#DIV/0!') }, V(c, a[1])) },
    SUMIFS: (a, c) => { const s = arr2(c, a[0]).flat(); return ifsLift(c, a.filter((_, i) => i % 2 === 1), a.filter((_, i) => i > 1 && i % 2 === 0), ok => ok.length !== s.length ? E('#VALUE!') : s.reduce((t, v, i) => t + (ok[i] && typeof v === 'number' ? v : 0), 0)) },
    COUNTIFS: (a, c) => ifsLift(c, a.filter((_, i) => i % 2 === 0), a.filter((_, i) => i % 2 === 1), ok => ok.filter(Boolean).length),
    AVERAGEIFS: (a, c) => { const s = arr2(c, a[0]).flat(); return ifsLift(c, a.filter((_, i) => i % 2 === 1), a.filter((_, i) => i > 1 && i % 2 === 0), ok => { const v = s.filter((x, i) => ok[i] && typeof x === 'number'); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : E('#DIV/0!') }) },
    MAXIFS: (a, c) => { const s = arr2(c, a[0]).flat(); const ok = ifsCore(c, a.filter((_, i) => i % 2 === 1), a.filter((_, i) => i > 1 && i % 2 === 0)); if (isErr(ok)) return ok; const v = s.filter((x, i) => ok[i] && typeof x === 'number'); return v.length ? Math.max(...v) : 0 },
    MINIFS: (a, c) => { const s = arr2(c, a[0]).flat(); const ok = ifsCore(c, a.filter((_, i) => i % 2 === 1), a.filter((_, i) => i > 1 && i % 2 === 0)); if (isErr(ok)) return ok; const v = s.filter((x, i) => ok[i] && typeof x === 'number'); return v.length ? Math.min(...v) : 0 },
    IF: (a, c) => lift((t, x, y) => { const b = bool(t); if (isErr(b)) return b; return b ? x : y }, V(c, a[0]), V(c, a[1] ?? true), a.length > 2 ? V(c, a[2]) : false),
    IFS: (a, c) => { const vals = a.map(x => V(c, x)); return lift((...v) => { for (let i = 0; i + 1 < v.length; i += 2) { const b = bool(v[i]); if (isErr(b)) return b; if (b) return v[i + 1] } return E('#N/A') }, ...vals) },
    IFERROR: (a, c) => lift((x, y) => isErr(x) ? y : x, V(c, a[0]), V(c, a[1])),
    IFNA: (a, c) => lift((x, y) => isErr(x) && x.e === '#N/A' ? y : x, V(c, a[0]), V(c, a[1])),
    SWITCH: (a, c) => { const vals = a.map(x => V(c, x)); return lift((x, ...r) => { if (isErr(x)) return x; for (let i = 0; i + 1 < r.length; i += 2) if (compare(x, r[i]) === 0) return r[i + 1]; return r.length % 2 ? r[r.length - 1] : E('#N/A') }, ...vals) },
    AND: (a, c) => { for (const x of a) for (const v of flat(V(c, x))) { const b = bool(v); if (isErr(b)) return b; if (!b) return false } return true },
    OR: (a, c) => { for (const x of a) for (const v of flat(V(c, x))) { const b = bool(v); if (isErr(b)) return b; if (b) return true } return false },
    NOT: (a, c) => lift(x => { const b = bool(x); return isErr(b) ? b : !b }, V(c, a[0])),
    LEFT: (a, c) => lift((s, n) => { s = str(s); n = num(n ?? 1); if (isErr(s)) return s; if (isErr(n)) return n; return s.slice(0, n) }, V(c, a[0]), a.length > 1 ? V(c, a[1]) : 1),
    RIGHT: (a, c) => lift((s, n) => { s = str(s); n = num(n ?? 1); if (isErr(s)) return s; if (isErr(n)) return n; return n <= 0 ? '' : s.slice(-n) }, V(c, a[0]), a.length > 1 ? V(c, a[1]) : 1),
    MID: (a, c) => lift((s, st, n) => { s = str(s); st = num(st); n = num(n); if (isErr(s)) return s; if (isErr(st) || st < 1) return E('#VALUE!'); return s.substr(st - 1, n) }, V(c, a[0]), V(c, a[1]), V(c, a[2])),
    LEN: (a, c) => lift(s => { s = str(s); return isErr(s) ? s : s.length }, V(c, a[0])),
    FIND: (a, c) => lift((f, s, st) => { f = str(f); s = str(s); st = num(st ?? 1); if (isErr(s)) return s; const i = s.indexOf(f, st - 1); return i < 0 ? E('#VALUE!') : i + 1 }, V(c, a[0]), V(c, a[1]), a.length > 2 ? V(c, a[2]) : 1),
    SEARCH: (a, c) => lift((f, s, st) => { f = str(f).toLowerCase(); s = str(s).toLowerCase(); st = num(st ?? 1); const i = s.indexOf(f, st - 1); return i < 0 ? E('#VALUE!') : i + 1 }, V(c, a[0]), V(c, a[1]), a.length > 2 ? V(c, a[2]) : 1),
    TRIM: (a, c) => lift(s => { s = str(s); return isErr(s) ? s : s.replace(/ +/g, ' ').trim() }, V(c, a[0])),
    UPPER: (a, c) => lift(s => { s = str(s); return isErr(s) ? s : s.toUpperCase() }, V(c, a[0])),
    LOWER: (a, c) => lift(s => { s = str(s); return isErr(s) ? s : s.toLowerCase() }, V(c, a[0])),
    PROPER: (a, c) => lift(s => { s = str(s); return isErr(s) ? s : s.toLowerCase().replace(/(^|[^a-z])([a-z])/g, (m, p, q) => p + q.toUpperCase()) }, V(c, a[0])),
    VALUE: (a, c) => lift(s => { if (typeof s === 'number') return s; s = str(s); if (isErr(s)) return s; const t = s.trim().replace(/,/g, ''); return t !== '' && !isNaN(+t) ? +t : E('#VALUE!') }, V(c, a[0])),
    CONCAT: (a, c) => a.map(x => flat(V(c, x)).map(str).join('')).join(''),
    TEXTJOIN: (a, c) => { const d = str(V(c, a[0])), ig = bool(V(c, a[1])); const parts = []; for (const x of a.slice(2)) for (const v of flat(V(c, x))) { if (isErr(v)) return v; const s = str(v); if (ig && s === '') continue; parts.push(s) } return parts.join(d) },
    TEXTBEFORE: (a, c) => lift((s, d, n) => { s = str(s); d = str(d); n = num(n ?? 1); if (isErr(s)) return s; let i = -1, from = 0; for (let k = 0; k < n; k++) { i = s.indexOf(d, from); if (i < 0) return E('#N/A'); from = i + d.length } return s.slice(0, i) }, V(c, a[0]), V(c, a[1]), a.length > 2 ? V(c, a[2]) : 1),
    TEXTAFTER: (a, c) => lift((s, d, n) => { s = str(s); d = str(d); n = num(n ?? 1); if (isErr(s)) return s; let i = -1, from = 0; for (let k = 0; k < n; k++) { i = s.indexOf(d, from); if (i < 0) return E('#N/A'); from = i + d.length } return s.slice(i + d.length) }, V(c, a[0]), V(c, a[1]), a.length > 2 ? V(c, a[2]) : 1),
    TEXTSPLIT: (a, c) => { const s = str(V(c, a[0])); if (isErr(s)) return s; const cd = str(V(c, a[1])); const rd = a[2] && a[2] !== null ? str(V(c, a[2])) : ''; const ig = a[3] != null ? bool(V(c, a[3])) : false; let rows = rd ? s.split(rd) : [s]; let g = rows.map(r => cd ? r.split(cd) : [r]); if (ig) g = g.map(r => r.filter(x => x !== '')); const w = Math.max(...g.map(r => r.length)); return mk(g.map(r => { const x = r.slice(); while (x.length < w) x.push(E('#N/A')); return x })) },
    REGEXEXTRACT: (a, c) => { const s = str(V(c, a[0])), p = str(V(c, a[1])), mode = a.length > 2 ? num(V(c, a[2])) : 0; let re; try { re = new RegExp(p, mode === 1 ? 'g' : '') } catch (e) { return E('#VALUE!') } if (mode === 1) { const m = s.match(re); return m ? mk([m]) : E('#N/A') } const m = re.exec(s); if (!m) return E('#N/A'); if (mode === 2) return mk([m.slice(1)]); return m[0] },
    UNIQUE: (a, c) => { const g = arr2(c, a[0]); const seen = new Set(), out = []; for (const row of g) { const k = row.map(v => typeof v === 'string' ? v.toLowerCase() : String(v)).join('\u0001'); if (!seen.has(k)) { seen.add(k); out.push(row) } } return mk(out) },
    FILTER: (a, c) => { const g = arr2(c, a[0]); const inc = arr2(c, a[1]).flat(); if (inc.length !== g.length) return E('#VALUE!'); const out = []; for (let i = 0; i < g.length; i++) { const b = bool(inc[i]); if (isErr(b)) return b; if (b) out.push(g[i]) } if (!out.length) return a.length > 2 ? V(c, a[2]) : E('#CALC!'); return mk(out) },
    SORT: (a, c) => { const g = arr2(c, a[0]).map(r => r.slice()); const idx = a[1] != null ? num(V(c, a[1])) : 1; const ord = a[2] != null ? num(V(c, a[2])) : 1; if (idx < 1 || idx > g[0].length) return E('#VALUE!'); const s = g.map((r, i) => [r, i]).sort((x, y) => (compare(x[0][idx - 1], y[0][idx - 1]) * (ord < 0 ? -1 : 1)) || (x[1] - y[1])); return mk(s.map(x => x[0])) },
    SORTBY: (a, c) => { const g = arr2(c, a[0]); const by = arr2(c, a[1]).flat(); const ord = a[2] != null ? num(V(c, a[2])) : 1; const s = g.map((r, i) => [r, by[i], i]).sort((x, y) => (compare(x[1], y[1]) * (ord < 0 ? -1 : 1)) || (x[2] - y[2])); return mk(s.map(x => x[0])) },
    XLOOKUP: (a, c) => { const keys = arr2(c, a[1]); const ret = arr2(c, a[2]); const vertical = keys[0].length === 1; const kl = keys.flat(); const nf = a.length > 3 && a[3] !== null ? V(c, a[3]) : E('#N/A'); return lift(lv => { const i = kl.findIndex(k => compare(k, lv) === 0 && !(k == null && lv !== null && lv !== '')); if (i < 0) return nf; return vertical ? mk([ret[i]]) : mk(ret.map(r => [r[i]])) }, V(c, a[0])) },
    VLOOKUP: (a, c) => { const t = arr2(c, a[1]); const col = num(V(c, a[2])); const approx = a.length > 3 ? bool(V(c, a[3])) : true; if (col < 1 || col > t[0].length) return E('#REF!'); return lift(lv => { if (!approx) { const i = t.findIndex(r => compare(r[0], lv) === 0); return i < 0 ? E('#N/A') : t[i][col - 1] } let best = -1; for (let i = 0; i < t.length; i++) { if (compare(t[i][0], lv) <= 0) best = i; else break } return best < 0 ? E('#N/A') : t[best][col - 1] }, V(c, a[0])) },
    INDEX: (a, c) => { const g = arr2(c, a[0]); let r = num(V(c, a[1])); let cc = a.length > 2 ? num(V(c, a[2])) : (g[0].length === 1 ? 1 : 0); if (g.length === 1 && a.length === 2) { cc = r; r = 1 } if (isErr(r) || isErr(cc)) return E('#VALUE!'); if (r > g.length || cc > g[0].length || r < 0 || cc < 0) return E('#REF!'); if (r === 0) return mk(g.map(x => [x[cc - 1]])); if (cc === 0) return mk([g[r - 1]]); return g[r - 1][cc - 1] },
    MATCH: (a, c) => { const l = arr2(c, a[1]).flat(); const t = a.length > 2 ? num(V(c, a[2])) : 1; return lift(v => { if (t === 0) { const re = typeof v === 'string' && /[*?]/.test(v) ? wildRe(v) : null; const i = l.findIndex(x => re ? re.test(str(x)) : compare(x, v) === 0); return i < 0 ? E('#N/A') : i + 1 } let best = -1; for (let i = 0; i < l.length; i++) { const k = compare(l[i], v); if (t > 0 ? k <= 0 : k >= 0) best = i; else break } return best < 0 ? E('#N/A') : best + 1 }, V(c, a[0])) },
    ROWS: (a, c) => shape(V(c, a[0]))[0],
    COLUMNS: (a, c) => shape(V(c, a[0]))[1],
    CHOOSE: (a, c) => { const i = num(V(c, a[0])); return i >= 1 && i < a.length ? V(c, a[i]) : E('#VALUE!') },
    TAKE: (a, c) => { const g = arr2(c, a[0]); const r = a[1] != null ? num(V(c, a[1])) : g.length; const k = a.length > 2 && a[2] != null ? num(V(c, a[2])) : g[0].length; const rows = r >= 0 ? g.slice(0, r) : g.slice(r); return mk(rows.map(x => k >= 0 ? x.slice(0, k) : x.slice(k))) },
    HSTACK: (a, c) => { const gs = a.map(x => arr2(c, x)); const R = Math.max(...gs.map(g => g.length)); return mk(Array.from({ length: R }, (_, i) => gs.flatMap(g => g[i] || g[0].map(() => E('#N/A'))))) },
    VSTACK: (a, c) => { const gs = a.map(x => arr2(c, x)); const C = Math.max(...gs.map(g => g[0].length)); return mk(gs.flatMap(g => g.map(r => { const x = r.slice(); while (x.length < C) x.push(E('#N/A')); return x }))) },
  };

  // ---------- fill-down / copy: shift relative references ----------
  function shiftFormula(f, dr, dc) {
    if (!/^=/.test(f)) return f;
    return f.split('"').map((seg, i) => i % 2 ? seg : seg.replace(/(^|[^A-Za-z0-9_.!$])((?:'[^']+'|[A-Za-z_][A-Za-z0-9_]*)!)?(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/g,
      (m, pre, sh, ac, col, ar, row) => pre + (sh || '') + ac + (ac ? col : colStr(Math.max(1, colNum(col) + dc))) + ar + (ar ? row : Math.max(1, +row + dr))
    )).join('"');
  }

  function display(v) {
    if (v == null) return '';
    if (v instanceof Err) return v.e;
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    return v;
  }
  function functionsUsed(f) { try { const s = new Set(); (function walk(n) { if (!n || typeof n !== 'object') return; if (n.n === 'call') s.add(n.f); for (const k in n) { const x = n[k]; if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object' && x.n) walk(x) } })(parse(f)); return [...s] } catch (e) { return [] } }

  return { parse, tokenize, recalc, cellValue, evalStandalone, shiftFormula, colNum, colStr, addr, parseAddr, Err, Arr, Lam, isErr, display, F, sheetOf, functionsUsed, compare };
})();
if (typeof module !== 'undefined') module.exports = Eng;
