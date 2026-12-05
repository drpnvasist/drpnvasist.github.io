// Worksheet content: sample data, steps, answer keys, prompt builders, decisions.
const WS = (() => {
  let seed = 20261204; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const CITIES = ['Kochi', 'Bengaluru', 'Chennai', 'Hyderabad', 'Pune'];
  const CATS = ['Phones', 'Laptops', 'Audio', 'Accessories'];
  const PRICE = { Phones: 18000, Laptops: 52000, Audio: 4500, Accessories: 1200 };
  const MONTHS = ['Jan', 'Feb', 'Mar'];

  // ---- Orders (shared by worksheets 1 and 5) ----
  const orders = [['Order ID', 'Month', 'City', 'Category', 'Units', 'Revenue', 'Returned', 'Fulfilment days']];
  const cityW = { Kochi: 11, Bengaluru: 15, Chennai: 13, Hyderabad: 11, Pune: 10 };
  const cityBag = Object.entries(cityW).flatMap(([c, n]) => Array(n).fill(c));
  for (let i = cityBag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1));[cityBag[i], cityBag[j]] = [cityBag[j], cityBag[i]] }
  const seen = {};
  cityBag.forEach((city, i) => {
    const cat = i % 7 === 3 && city === 'Chennai' ? 'Laptops' : pick(city === 'Pune' ? ['Accessories', 'Audio', 'Accessories', 'Phones'] : city === 'Bengaluru' ? ['Phones', 'Phones', 'Laptops', 'Audio', 'Accessories'] : CATS);
    const units = cat === 'Laptops' ? 1 + Math.floor(rnd() * 3) : cat === 'Phones' ? 1 + Math.floor(rnd() * 4) : 2 + Math.floor(rnd() * 8);
    const rev = Math.round(units * PRICE[cat] * (0.9 + rnd() * 0.2) / 10) * 10;
    seen[city] = (seen[city] || 0) + 1; const k = seen[city];
    const ret = city === 'Chennai' ? ((cat === 'Laptops' ? k % 3 !== 0 : k % 6 === 0) ? 'Yes' : 'No') : city === 'Hyderabad' ? (k % 5 === 2 ? 'Yes' : 'No') : city === 'Bengaluru' ? (k % 7 === 3 ? 'Yes' : 'No') : (k % 9 === 4 ? 'Yes' : 'No');
    const fd = city === 'Chennai' ? (cat === 'Laptops' ? 7 + Math.floor(rnd() * 3) : 4 + Math.floor(rnd() * 3)) : city === 'Pune' ? 3 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 3);
    orders.push(['ORD-' + (1001 + i), MONTHS[Math.floor(i / 20)], city, cat, units, rev, ret, fd]);
  });
  const N = orders.length; // 61 incl header

  const team = [['Employee', 'Region code', 'Target', 'Achieved', 'Orders', 'Attainment', 'Band', 'Bonus', 'Region', 'Avg order value', '', 'Total bonus', 'Bonus budget'],
  ['Amit', 'N', 100000, 120000, 24], ['Riya', 'S', 90000, 95000, 19], ['Kunal', 'E', 80000, 78000, 16], ['Sara', 'W', 120000, 135000, 27],
  ['Dev', 'N', 70000, 60000, 12], ['Meena', 'S', 100000, 99500, 20], ['Tara', 'E', 60000, 50000, 0], ['Arun', 'W', 90000, 98000, 21],
  ['Sneha', 'N', 130000, 145000, 30], ['Vikram', 'X', 75000, 70000, 14], ['Farah', 'S', 110000, 98000, 22], ['Joseph', 'E', 95000, 95000, 19]];

  const stores = [['Store', 'Manager', 'Extension'], ['KOC-01', 'Anil Menon', 4101], ['KOC-02', 'Divya Nair', 4102], ['BLR-01', 'Rahul Rao', 4201], ['BLR-02', 'Shruti Iyer', 4202], ['CHN-01', 'Karthik Raman', 4301], ['HYD-01', 'Fatima Begum', 4401], ['PUN-01', 'Nikhil Joshi', 4501], ['PUN-02', 'Pooja Kulkarni', 4502]];
  const complaints = [['Complaint ID', 'Store', 'City', 'Priority', 'Status', 'Days open']];
  const storeCity = { KOC: 'Kochi', BLR: 'Bengaluru', CHN: 'Chennai', HYD: 'Hyderabad', PUN: 'Pune' };
  const fixedHigh = [['KOC-02', 'High', 'Open', 9], ['CHN-01', 'High', 'Open', 14], ['KOC-01', 'High', 'Open', 6], ['BLR-01', 'High', 'Open', 11], ['PUN-02', 'High', 'Open', 3], ['KOC-02', 'High', 'Open', 12], ['HYD-01', 'High', 'Open', 5], ['CHN-01', 'High', 'Open', 8]];
  for (let i = 0; i < 36; i++) {
    let st, pri, sta, days;
    if (i % 4 === 1 && fixedHigh.length) { [st, pri, sta, days] = fixedHigh.shift() }
    else { st = pick(stores.slice(1)).at(0); pri = pick(['Low', 'Medium', 'Medium', 'High']); sta = pick(['Closed', 'Closed', 'Open']); if (pri === 'High' && sta === 'Open') sta = 'Closed'; days = 1 + Math.floor(rnd() * 10) }
    complaints.push(['C-' + (201 + i), st, storeCity[st.slice(0, 3)], pri, sta, days]);
  }
  const NC = complaints.length;

  const first = ['Amit', 'Riya', 'Kunal', 'Sara', 'Dev', 'Meena', 'Tara', 'Arun', 'Sneha', 'Vikram', 'Farah', 'Joseph', 'Lakshmi', 'Rohan', 'Ishaan', 'Nandita', 'Gopal', 'Leela', 'Harish', 'Zoya'];
  const last = ['Sharma', 'Kapoor', 'Mehta', 'Ali', 'Patel', 'Joshi', 'Singh', 'Das', 'Reddy', 'Pillai', 'Khan', 'Thomas', 'Iyer', 'Bose', 'Varma', 'Rao', 'Naidu', 'George', 'Shetty', 'Mirza'];
  const pref = { Phones: ['PHN', 'MOB'], Laptops: ['LTP', 'NBK'], Audio: ['AUD', 'SPK'], Accessories: ['ACC', 'CBL'] };
  const legacy = [['Raw record', 'Supplier contact', 'Product code', 'Category', 'City', 'Prefix', 'Number', 'Contact short name', '', 'Category list', 'SKUs']];
  const legCats = ['Accessories', 'Audio', 'Accessories', 'Phones', 'Laptops', 'Accessories', 'Audio', 'Phones', 'Accessories', 'Accessories', 'Laptops', 'Audio', 'Phones', 'Accessories', 'Audio', 'Accessories', 'Laptops', 'Phones', 'Accessories', 'Audio'];
  legCats.forEach((cat, i) => { const code = pick(pref[cat]) + '-' + (1000 + Math.floor(rnd() * 9000)); legacy.push([`${code} | ${cat} | ${CITIES[i % 5] === 'Bengaluru' ? 'Bengaluru' : CITIES[i % 5]}`, first[i] + ' ' + last[i]]) });

  const board = [['City', 'Revenue', 'Return rate', 'Net revenue']];

  // range helper: column by header on a sheet's data
  const DATA = { Orders: orders, Team: team, Complaints: complaints, Stores: stores, Legacy: legacy };
  const L = c => String.fromCharCode(64 + c);
  function R(tab, header, abs = true) {
    const d = DATA[tab]; const col = L(d[0].indexOf(header) + 1), n = d.length;
    return abs ? `${tab}!$${col}$2:$${col}$${n}` : `${tab}!${col}2:${col}${n}`;
  }
  const A = (tab, h) => R(tab, h, true), Rl = (tab, h) => R(tab, h, false);

  // fill board with derived city revenue and return rate (given data for worksheet 5)
  CITIES.forEach(city => { const rows = orders.slice(1).filter(o => o[2] === city); const rev = rows.reduce((s, o) => s + o[5], 0); const rr = rows.filter(o => o[6] === 'Yes').length / rows.length; board.push([city, rev, Math.round(rr * 1000) / 1000]) });

  // ---------- layouts: every step has a GenAI column and an Excel column ----------

  const OC = A('Orders', 'City'), OD = A('Orders', 'Category'), OE = A('Orders', 'Units'), OF = A('Orders', 'Revenue'), OG = A('Orders', 'Returned');
  const rel = h => Rl('Orders', h);
  const CITY_ORDER = ['Chennai', 'Hyderabad', 'Kochi', 'Pune', 'Bengaluru'];
  const bench1 = [['City', 'Revenue (AI)', 'Revenue (Excel)', 'Orders (AI)', 'Orders (Excel)', 'Returns (AI)', 'Returns (Excel)', 'Return rate (AI)', 'Return rate (Excel)'], ...CITY_ORDER.map(c => [c]), [], ['', 'AI', 'Excel'], ['Kochi laptop revenue']];

  team[0] = ['Employee', 'Region code', 'Target', 'Achieved', 'Orders', 'Attainment (AI)', 'Attainment (Excel)', 'Band (AI)', 'Band (Excel)', 'Bonus (AI)', 'Bonus (Excel)', 'Region (AI)', 'Region (Excel)', 'Avg order value (AI)', 'Avg order value (Excel)'];
  team[13] = []; team[14] = ['', 'AI', 'Excel']; team[15] = ['Total bonus']; team[16] = ['Bonus budget', 75000];

  const C = (col) => `Complaints!${col}2:${col}${NC}`;
  const HI = `(${C('D')}="High")*(${C('E')}="Open")`;
  const FILT = `FILTER(Complaints!A2:F${NC},${HI})`;
  const bench3 = Array.from({ length: 40 }, () => []);
  bench3[0] = ['Open high-priority complaints (AI)', '', '', '', '', '', '', 'Open high-priority complaints (Excel)', '', '', '', '', '', '', 'Key figure', 'AI', 'Excel'];
  bench3[1][14] = 'Kochi complaint IDs'; bench3[2][14] = 'Manager to call first'; bench3[3][14] = 'Manager extension';
  bench3[38] = ['Sorted by days open, longest first (AI)', '', '', '', '', '', '', 'Sorted by days open, longest first (Excel)'];

  legacy[0] = ['Raw record', 'Supplier contact', 'Code (AI)', 'Category (AI)', 'City (AI)', 'Code (Excel)', 'Category (Excel)', 'City (Excel)', 'Prefix (AI)', 'Prefix (Excel)', 'Number (AI)', 'Number (Excel)', 'Short name (AI)', 'Short name (Excel)', 'Categories (AI)', 'Categories (Excel)', 'Category', 'SKUs (AI)', 'SKUs (Excel)'];
  ['Audio', 'Laptops', 'Accessories', 'Phones'].forEach((c, i) => { legacy[i + 1][16] = c });
  board[0] = ['City', 'Revenue', 'Return rate', 'Net revenue (AI)', 'Net revenue (Excel)'];

  const PIV = (rows, cols, agg, val, ff = '', fv = '') => ({ rows, cols, agg, val, ff, fv });
  const pdesc = p => `Rows: ${p.rows}. Columns: ${p.cols || 'none'}. Values: ${p.agg} of ${p.val}.${p.ff ? ` Filter: ${p.ff} = ${p.fv}.` : ''}`;

  const WS = [
    {
      id: 'w1', title: 'Returns audit', codeHash: '15iddys', walkHash: '3vdxyl',
      problem: 'UrbanCart sells electronics in five cities. Operations can afford one returns audit next quarter, and it should go where customers send back the largest share of their orders.',
      tabs: { Orders: { data: orders, fmt: { F: 'inr' } }, Workbench: { data: bench1, fmt: { B: 'inr', C: 'inr', H: 'pct', I: 'pct' } } },
      start: 'Workbench',
      fns: ['SUMIF', 'SUMIFS', 'COUNTIF', 'COUNTIFS', 'AVERAGEIF', 'SUM', 'COUNTA', 'IFERROR', 'VLOOKUP', 'UNIQUE'],
      steps: [
        { id: 's1', title: 'Revenue by city', tab: 'Workbench', ai: 'B2', xl: 'C2', fill: 6, task: 'Find the total revenue for each city listed in column A.', key: `=SUMIF(${OC},$A2,${OF})`,
          prompt: { text: 'Write an Excel formula that adds up {val} on the Orders tab for rows where {col} matches the city in A2. Use {ref} references so it can be filled down.', blanks: { val: ['Revenue', 'Units', 'Fulfilment days'], col: ['City', 'Category', 'Month'], ref: ['absolute', 'relative'] }, build: s => `=SUMIF(${R('Orders', s.col, s.ref === 'absolute')},${s.ref === 'absolute' ? '$A2' : 'A2'},${R('Orders', s.val, s.ref === 'absolute')})` },
          cands: [`=SUMIF(${OC},$A2,${OF})`, `=SUMIF(${rel('City')},A2,${rel('Revenue')})`, `=SUMIF(${OC},$A2,${OE})`, `=SUMIF(${OD},$A2,${OF})`, `=SUMIF(${OF},$A2,${OC})`, `=SUMIF(${OC},"$A2",${OF})`, `=SUMIF(${OC},$A2)`, `=SUMIF(${OC},"Kochi",${OF})`, `=SUMIFS(${OF},${OC},$A2)`, `=SUMIFS(${OC},${OF},$A2)`, `=SUMIFS(${OF},${OC},"<>"&$A2)`, `=COUNTIF(${OC},$A2)`, `=SUM(${OF})`, `=AVERAGEIF(${OC},$A2,${OF})`] },
        { id: 's2', title: 'Orders by city', tab: 'Workbench', ai: 'D2', xl: 'E2', fill: 6, task: 'Count how many orders each city placed.', key: `=COUNTIF(${OC},$A2)`,
          prompt: { text: 'Write an Excel formula that {op} the rows on the Orders tab where City matches A2, using absolute references.', blanks: { op: ['counts', 'adds up the Units in', 'averages the Revenue of'] }, build: s => s.op === 'counts' ? `=COUNTIF(${OC},$A2)` : s.op === 'adds up the Units in' ? `=SUMIF(${OC},$A2,${OE})` : `=AVERAGEIF(${OC},$A2,${OF})` },
          cands: [`=COUNTIF(${OC},$A2)`, `=COUNTIF(${rel('City')},A2)`, `=COUNTIF(${OD},$A2)`, `=COUNTIF(${OC},"$A2")`, `=COUNTIF(${OC},"Kochi")`, `=COUNTIF(${OC},"<>"&$A2)`, `=COUNTIFS(${OC},$A2)`, `=COUNTIFS(${OC},$A2,${OG},"Yes")`, `=COUNTA(${OC})`, `=SUMIF(${OC},$A2,${OE})`, `=AVERAGEIF(${OC},$A2,${OF})`] },
        { id: 's3', title: 'Returned orders by city', tab: 'Workbench', ai: 'F2', xl: 'G2', fill: 6, task: 'Count how many of each city\u2019s orders were returned.', key: `=COUNTIFS(${OC},$A2,${OG},"Yes")`,
          prompt: { text: 'Write an Excel formula that counts Orders rows where City matches A2 {and} Returned equals {ret}, using absolute ranges.', blanks: { and: ['and', 'or'], ret: ['"Yes"', '"No"'] }, build: s => s.and === 'and' ? `=COUNTIFS(${OC},$A2,${OG},${s.ret})` : `=COUNTIF(${OC},$A2)+COUNTIF(${OG},${s.ret})` },
          cands: [`=COUNTIFS(${OC},$A2,${OG},"Yes")`, `=COUNTIFS(${OC},$A2,${OG},"No")`, `=COUNTIFS(${OC},$A2,${OG},Yes)`, `=COUNTIFS(${OC},$A2)`, `=COUNTIFS(${OG},"Yes")`, `=COUNTIFS(${OC},$A2,${OD},"Yes")`, `=COUNTIFS(${OC},"Yes",${OG},$A2)`, `=COUNTIF(${OC},$A2)+COUNTIF(${OG},"Yes")`, `=COUNTIF(${OG},"Yes")`, `=SUMIFS(${OE},${OC},$A2,${OG},"Yes")`] },
        { id: 's4', title: 'Return rate', tab: 'Workbench', ai: 'H2', xl: 'I2', fill: 6, task: 'Work out each city\u2019s return rate: returned orders divided by all its orders.', key: `=COUNTIFS(${OC},$A2,${OG},"Yes")/COUNTIF(${OC},$A2)`,
          prompt: { text: 'Write an Excel formula that divides the number of {top} by the number of {bottom}.', blanks: { top: ['returned orders for the city in A2', 'orders for the city in A2', 'returned orders in all cities'], bottom: ['orders for the city in A2', 'orders in all cities', 'returned orders in all cities'] }, build: s => { const T = { 'returned orders for the city in A2': `COUNTIFS(${OC},$A2,${OG},"Yes")`, 'orders for the city in A2': `COUNTIF(${OC},$A2)`, 'returned orders in all cities': `COUNTIF(${OG},"Yes")`, 'orders in all cities': `COUNTA(${OC})` }; return `=${T[s.top]}/${T[s.bottom]}` } },
          cands: [`=COUNTIFS(${OC},$A2,${OG},"Yes")/COUNTIF(${OC},$A2)`, `=COUNTIF(${OC},$A2)/COUNTIFS(${OC},$A2,${OG},"Yes")`, `=COUNTIFS(${OC},$A2,${OG},"Yes")/COUNTA(${OC})`, `=COUNTIFS(${OC},$A2,${OG},"No")/COUNTIF(${OC},$A2)`, `=COUNTIFS(${OG},"Yes")/COUNTIF(${OC},$A2)`, `=COUNTIFS(${OC},$A2,${OG},"Yes")/COUNTIFS(${OG},"Yes")`, `=COUNTIFS(${OC},$A2,${OG},"Yes")/COUNTIF(${OC},$A2)*100`, `=IFERROR(COUNTIFS(${OC},$A2,${OG},"Yes")/COUNTIF(${OC},$A2),0)`, `=IFERROR(COUNTIF(${OG},"Yes")/60,0)`, `=COUNTIF(${OG},"Yes")/COUNTIF(${OC},$A2)`] },
        { id: 's5', title: 'Kochi laptop revenue', tab: 'Workbench', ai: 'B9', xl: 'C9', task: 'Find one number for the CFO: revenue from Laptops sold in Kochi.', key: `=SUMIFS(${OF},${OC},"Kochi",${OD},"Laptops")`,
          prompt: { text: 'Write an Excel formula that adds up {val} on the Orders tab where City is {city} and Category is {cat}.', blanks: { val: ['Revenue', 'Units'], city: ['"Kochi"', '"Chennai"'], cat: ['"Laptops"', '"Phones"'] }, build: s => `=SUMIFS(${A('Orders', s.val)},${OC},${s.city},${OD},${s.cat})` },
          cands: [`=SUMIFS(${OF},${OC},"Kochi",${OD},"Laptops")`, `=SUMIFS(${OF},${OC},"Kochi",${OD},"Phones")`, `=SUMIFS(${OE},${OC},"Kochi",${OD},"Laptops")`, `=SUMIFS(${OF},${OC},"Kochi")`, `=SUMIFS(${OF},${OD},"Kochi",${OC},"Laptops")`, `=SUMIFS(${OF},${OC},"Kochi",${OD},"Laptop")`, `=SUMIFS(${OF},${OC},"Chennai",${OD},"Laptops")`, `=SUMIF(${OC},"Kochi",${OF})`, `=SUMIF(${OD},"Laptops",${OF})`, `=SUMIF(${OC},"Kochi",${OF})+SUMIF(${OD},"Laptops",${OF})`, `=COUNTIFS(${OC},"Kochi",${OD},"Laptops")`] },
      ],
      decision: { q: 'Operations can fund one returns audit next quarter. Which city should it go to?', options: () => CITIES.slice(), correct: k => { const r = [2, 3, 4, 5, 6].map(i => k('Workbench', 'I' + i)); return CITIES.indexOf(CITY_ORDER[r.indexOf(Math.max(...r))]) }, why: 'The audit belongs where the return rate is highest: Chennai, where more than half of all orders came back. Here the city with the most returns also has the highest rate, but always decide on the rate, because a busy city can have more returns simply because it sells more.' }
    },
    {
      id: 'w2', title: 'Incentive payouts', codeHash: '1sna8vi', walkHash: '3roi53',
      problem: 'The sales head must sign off quarterly bonuses today. People at or above target earn 10% of what they achieved, people at 90% of target or more earn 4%, and everyone else earns nothing. Finance has set the bonus budget at \u20b975,000 (cell B17 of the Team sheet).',
      tabs: { Team: { data: team, fmt: { C: 'inr', D: 'inr', F: 'pct', G: 'pct', J: 'inr', K: 'inr', N: 'inr', O: 'inr', B: 'inr', } } },
      start: 'Team',
      fns: ['IF', 'IFS', 'SWITCH', 'IFERROR', 'ROUND', 'SUM', 'SUMIF', 'AND', 'MAX', 'COUNTIF'],
      steps: [
        { id: 's1', title: 'Attainment', tab: 'Team', ai: 'F2', xl: 'G2', fill: 13, task: 'Work out each person\u2019s attainment: Achieved divided by Target.', key: '=$D2/$C2',
          prompt: { text: 'Write an Excel formula that divides {top} by {bottom}.', blanks: { top: ['Achieved ($D2)', 'Target ($C2)'], bottom: ['Target ($C2)', 'Achieved ($D2)'] }, build: s => `=${s.top.match(/\((.*)\)/)[1]}/${s.bottom.match(/\((.*)\)/)[1]}` },
          cands: ['=$D2/$C2', '=$C2/$D2', '=$D2-$C2', '=$D2/$C$2', '=$D$2/$C2', '=ROUND($D2/$C2,3)', '=ROUND($C2/$D2,3)', '=ROUND($D2/$C2,0)', '=ROUND($D2/$C2*100,3)', '=IFERROR($D2/$C2,0)', '=MAX($D2/$C2,1)'] },
        { id: 's2', title: 'Performance band', tab: 'Team', ai: 'H2', xl: 'I2', fill: 13, task: 'Label each person "Exceeded" (100% of target or more), "Close" (90% up to 100%) or "Below" (under 90%).', key: '=IFS($D2/$C2>=1,"Exceeded",$D2/$C2>=0.9,"Close",TRUE,"Below")',
          prompt: { text: 'Write an Excel formula that returns "Exceeded" if $D2/$C2 is at least {t1}, "Close" if it is at least {t2}, and "Below" otherwise. Check the conditions {order}.', blanks: { t1: ['1', '100'], t2: ['0.9', '90'], order: ['from highest to lowest', 'from lowest to highest'] }, build: s => s.order === 'from highest to lowest' ? `=IFS($D2/$C2>=${s.t1},"Exceeded",$D2/$C2>=${s.t2},"Close",TRUE,"Below")` : `=IFS($D2/$C2>=${s.t2},"Close",$D2/$C2>=${s.t1},"Exceeded",TRUE,"Below")` },
          cands: ['=IFS($D2/$C2>=1,"Exceeded",$D2/$C2>=0.9,"Close",TRUE,"Below")', '=IFS($D2/$C2>=0.9,"Close",$D2/$C2>=1,"Exceeded",TRUE,"Below")', '=IFS($D2/$C2>=100,"Exceeded",$D2/$C2>=90,"Close",TRUE,"Below")', '=IFS($D2/$C2>=1,"Exceeded",$D2/$C2>=0.9,"Close")', '=IFS($D2/$C2>1,"Exceeded",$D2/$C2>0.9,"Close",TRUE,"Below")', '=IFS($D2>=$C2,"Exceeded",$D2>=0.9*$C2,"Close",TRUE,"Below")', '=IFS($C2/$D2>=1,"Exceeded",$C2/$D2>=0.9,"Close",TRUE,"Below")', '=IF($D2>=$C2,"Exceeded",IF($D2>=0.9*$C2,"Close","Below"))', '=IF($D2>=$C2,"Exceeded","Below")', '=IF($D2>=0.9*$C2,"Close",IF($D2>=$C2,"Exceeded","Below"))', '=SWITCH(TRUE,$D2>=$C2,"Exceeded",$D2>=0.9*$C2,"Close","Below")'] },
        { id: 's3', title: 'Bonus', tab: 'Team', ai: 'J2', xl: 'K2', fill: 13, task: 'Work out each bonus: 10% of Achieved at or above target, 4% of Achieved from 90% of target, nothing below that.', key: '=IF($D2>=$C2,$D2*0.1,IF($D2>=0.9*$C2,$D2*0.04,0))',
          prompt: { text: 'Write an Excel formula: if Achieved ($D2) is at least Target ($C2), return 10% of $D2; otherwise, if $D2 is {range}, return 4% of $D2; otherwise return 0.', blanks: { range: ['at least 90% of $C2', 'between 90% and 99% of $C2'] }, build: s => s.range === 'at least 90% of $C2' ? '=IF($D2>=$C2,$D2*0.1,IF($D2>=0.9*$C2,$D2*0.04,0))' : '=IF($D2>=$C2,$D2*0.1,IF(AND($D2>=$C2*0.9,$D2<=$C2*0.99),$D2*0.04,0))' },
          cands: ['=IF($D2>=$C2,$D2*0.1,IF($D2>=0.9*$C2,$D2*0.04,0))', '=IF($D2>=$C2,$D2*0.1,IF(AND($D2>=$C2*0.9,$D2<=$C2*0.99),$D2*0.04,0))', '=IF($D2>=$C2,$D2*0.1,IF($D2>=0.9*$C2,$D2*0.04))', '=IF($D2>$C2,$D2*0.1,IF($D2>0.9*$C2,$D2*0.04,0))', '=IF($D2>=$C2,$C2*0.1,IF($D2>=0.9*$C2,$C2*0.04,0))', '=IF($D2>=$C2,$D2*10%,IF($D2>=90%*$C2,$D2*4%,0))', '=IF($D2>=0.9*$C2,$D2*0.04,IF($D2>=$C2,$D2*0.1,0))', '=IF($D2>=$C2,$D2*0.1,0)', '=IFS($D2>=$C2,$D2*0.1,$D2>=0.9*$C2,$D2*0.04,TRUE,0)', '=IFS($D2>=0.9*$C2,$D2*0.04,$D2>=$C2,$D2*0.1,TRUE,0)', '=AND($D2>=$C2,$D2*0.1)'] },
        { id: 's4', title: 'Region name', tab: 'Team', ai: 'L2', xl: 'M2', fill: 13, task: 'Turn each region code into a name: N North, S South, E East, W West, anything else "Unknown".', key: '=SWITCH($B2,"N","North","S","South","E","East","W","West","Unknown")',
          prompt: { text: 'Write an Excel formula that converts the code in $B2: N to North, S to South, E to East, W to West, and {dflt} for any other code.', blanks: { dflt: ['"Unknown"', 'nothing'] }, build: s => s.dflt === 'nothing' ? '=SWITCH($B2,"N","North","S","South","E","East","W","West")' : '=SWITCH($B2,"N","North","S","South","E","East","W","West","Unknown")' },
          cands: ['=SWITCH($B2,"N","North","S","South","E","East","W","West","Unknown")', '=SWITCH($B2,"N","North","S","South","E","East","W","West")', '=SWITCH($B2,"North","N","South","S","East","E","West","W","Unknown")', '=SWITCH($A2,"N","North","S","South","E","East","W","West","Unknown")', '=SWITCH($B2,"N","North","S","South","E","West","W","East","Unknown")', '=SWITCH($B2,"N","North","S","South","E","East","W","West","")', '=IFS($B2="N","North",$B2="S","South",$B2="E","East",$B2="W","West",TRUE,"Unknown")', '=IFS($B2="N","North",$B2="S","South",$B2="E","East",$B2="W","West")', '=IF($B2="N","North",IF($B2="S","South",IF($B2="E","East","West")))', '=IF($B2="N","North","Unknown")'] },
        { id: 's5', title: 'Average order value', tab: 'Team', ai: 'N2', xl: 'O2', fill: 13, task: 'Work out average order value: Achieved divided by Orders, showing "No orders" where there are none.', key: '=IFERROR($D2/$E2,"No orders")',
          prompt: { text: 'Write an Excel formula that divides $D2 by $E2 and, if that gives an error, shows {txt}.', blanks: { txt: ['"No orders"', '0', 'nothing'] }, build: s => s.txt === 'nothing' ? '=$D2/$E2' : `=IFERROR($D2/$E2,${s.txt})` },
          cands: ['=IFERROR($D2/$E2,"No orders")', '=IFERROR($E2/$D2,"No orders")', '=IFERROR($D2/$E2,0)', '=IFERROR($D2,$E2)', '=IFERROR($D2/$E2,"")', '=IF($E2=0,"No orders",$D2/$E2)', '=IF($E2=0,$D2/$E2,"No orders")', '=IF($D2=0,"No orders",$D2/$E2)', '=ROUND($D2/$E2,0)', '=$D2/$E2'] },
        { id: 's6', title: 'Total payout', tab: 'Team', ai: 'B16', xl: 'C16', task: 'Add up your checked Excel bonus column (K) to get the total payout.', key: '=SUM(K2:K13)',
          prompt: { text: 'Write an Excel formula that adds up {rng}.', blanks: { rng: ['the bonuses in K2:K13', 'the achieved amounts in D2:D13', 'the bonuses in K2:K12'] }, build: s => `=SUM(${s.rng.split(' ').pop()})` },
          cands: ['=SUM(K2:K13)', '=SUM(D2:D13)', '=SUM(K2:K12)', '=SUM(K3:K13)', '=SUM(C2:C13)*0.1', '=SUM(K2,K13)', '=SUMIF(K2:K13,">0")', '=SUMIF(I2:I13,"Exceeded",K2:K13)', '=MAX(K2:K13)', '=COUNTIF(K2:K13,">0")'] },
      ],
      decision: { q: 'Does the bonus payout fit within the \u20b975,000 budget?', options: () => ['The payout fits within the budget', 'The payout is over budget by less than ₹10,000', 'The payout is over budget by more than ₹10,000'], correct: k => { const d = k('Team', 'C16') - 75000; return d <= 0 ? 0 : d < 10000 ? 1 : 2 }, why: 'The payout comes to ₹78,700, which is ₹3,700 over. A formula that only pays 4% "between 90% and 99%" pays Meena nothing at 99.5% of target, and the payout then looks within budget.' }
    },
    {
      id: 'w3', title: 'Complaint escalation', codeHash: '1eyd9ob', walkHash: '3ra0os',
      problem: 'The customer experience head wants to clear open high-priority complaints this week: pull them out, rank them by how long they have been open, list the Kochi ones for an escalation email, and call the right store manager first.',
      tabs: { Complaints: { data: complaints }, Stores: { data: stores }, Workbench: { data: bench3 } },
      start: 'Workbench',
      fns: ['FILTER', 'SORT', 'SORTBY', 'TEXTJOIN', 'XLOOKUP', 'VLOOKUP', 'INDEX', 'MATCH', 'UNIQUE', 'CONCAT'],
      steps: [
        { id: 's1', title: 'Open high-priority complaints', tab: 'Workbench', ai: 'A2', xl: 'H2', task: 'List every complaint that is High priority and still Open, with all six columns from the Complaints tab.', key: `=${FILT}`,
          prompt: { text: 'Write an Excel formula that returns the rows of Complaints!A2:F37 where Priority is {pri} {join} Status is {sta}.', blanks: { pri: ['"High"', '"Medium"'], join: ['and', 'or'], sta: ['"Open"', '"Closed"'] }, build: s => `=FILTER(Complaints!A2:F${NC},(${C('D')}=${s.pri})${s.join === 'and' ? '*' : '+'}(${C('E')}=${s.sta}))` },
          cands: [`=${FILT}`, `=FILTER(Complaints!A2:F${NC},(${C('D')}="High")+(${C('E')}="Open"))`, `=FILTER(Complaints!A2:F${NC},(${C('D')}="Medium")*(${C('E')}="Open"))`, `=FILTER(Complaints!A2:F${NC},(${C('D')}="High")*(${C('E')}="Closed"))`, `=FILTER(Complaints!A2:A${NC},${HI})`, `=FILTER(Complaints!A2:F${NC},${C('D')}="High")`, `=FILTER(Complaints!A2:F${NC},${HI},"None")`, `=FILTER(Complaints!A2:F${NC},AND(${C('D')}="High",${C('E')}="Open"))`, `=FILTER(Complaints!A2:F${NC},(${C('D')}="High")*(${C('F')}>5))`, `=SORT(${FILT},6,-1)`, `=UNIQUE(${C('D')})`] },
        { id: 's2', title: 'Longest open first', tab: 'Workbench', ai: 'A40', xl: 'H40', task: 'Sort that list so the complaint open longest comes first. H2# means everything your Excel formula in H2 returned.', key: `=SORT(${FILT},6,-1)`,
          prompt: { text: 'Write an Excel formula that sorts the list in H2# by column {col} in {ord} order.', blanks: { col: ['6 (Days open)', '1 (Complaint ID)', '2 (Store)'], ord: ['descending', 'ascending'] }, build: s => `=SORT(H2#,${parseInt(s.col)},${s.ord === 'descending' ? -1 : 1})` },
          cands: ['=SORT(H2#,6,-1)', `=SORT(${FILT},6,-1)`, '=SORT(H2#,6,1)', '=SORT(H2#,1,-1)', '=SORT(H2#,-1,6)', '=SORT(H2#,6)', '=SORT(H2:M9,6,-1)', `=SORT(Complaints!A2:F${NC},6,-1)`, '=SORTBY(H2:M9,M2:M9,-1)', '=SORTBY(H2:M9,M2:M9,1)', '=FILTER(H2:M9,M2:M9>5)'] },
        { id: 's3', title: 'Kochi escalation list', tab: 'Workbench', ai: 'P2', xl: 'Q2', task: 'Join the IDs of open high-priority Kochi complaints into one cell, separated by a comma and a space.', key: `=TEXTJOIN(", ",TRUE,FILTER(${C('A')},(${C('C')}="Kochi")*${HI}))`,
          prompt: { text: 'Write an Excel formula that joins, with {sep} between them, the {what} of complaints where City is "Kochi", Priority is "High" and Status is "Open".', blanks: { sep: ['", "', '","'], what: ['Complaint IDs', 'Stores'] }, build: s => `=TEXTJOIN(${s.sep},TRUE,FILTER(${C(s.what === 'Stores' ? 'B' : 'A')},(${C('C')}="Kochi")*${HI}))` },
          cands: [`=TEXTJOIN(", ",TRUE,FILTER(${C('A')},(${C('C')}="Kochi")*${HI}))`, `=TEXTJOIN(",",TRUE,FILTER(${C('A')},(${C('C')}="Kochi")*${HI}))`, `=TEXTJOIN("; ",TRUE,FILTER(${C('A')},(${C('C')}="Kochi")*${HI}))`, `=TEXTJOIN(", ",TRUE,FILTER(${C('A')},${C('C')}="Kochi"))`, `=TEXTJOIN(", ",TRUE,FILTER(${C('B')},(${C('C')}="Kochi")*${HI}))`, `=TEXTJOIN(", ",TRUE,${C('A')})`, '=TEXTJOIN(", ",TRUE,FILTER(H2:H9,J2:J9="Kochi"))', `=CONCAT(FILTER(${C('A')},(${C('C')}="Kochi")*${HI}))`, `=FILTER(${C('A')},(${C('C')}="Kochi")*${HI})`, '=CONCAT(H2:H9)'] },
        { id: 's4', title: 'Manager to call', tab: 'Workbench', ai: 'P3', xl: 'Q3', task: 'Find the manager of the store at the top of your sorted Excel list. The store code is in I40.', key: '=XLOOKUP(I40,Stores!A2:A9,Stores!B2:B9)',
          prompt: { text: 'Write an Excel formula that looks up {val} in Stores!A2:A9 and returns the matching value from {ret}.', blanks: { val: ['I40 (top store)', 'H40 (top complaint ID)'], ret: ['Stores!B2:B9 (Manager)', 'Stores!C2:C9 (Extension)'] }, build: s => `=XLOOKUP(${s.val.split(' ')[0]},Stores!A2:A9,${s.ret.split(' ')[0]})` },
          cands: ['=XLOOKUP(I40,Stores!A2:A9,Stores!B2:B9)', '=XLOOKUP(H40,Stores!A2:A9,Stores!B2:B9)', '=XLOOKUP(I40,Stores!A2:A9,Stores!C2:C9)', '=XLOOKUP(I40,Stores!B2:B9,Stores!A2:A9)', '=XLOOKUP(I41,Stores!A2:A9,Stores!B2:B9)', '=VLOOKUP(I40,Stores!A2:C9,2,FALSE)', '=VLOOKUP(I40,Stores!A2:C9,3,FALSE)', '=VLOOKUP(I40,Stores!B2:C9,2,FALSE)', '=INDEX(Stores!B2:B9,MATCH(I40,Stores!A2:A9,0))', '=INDEX(Stores!A2:A9,MATCH(I40,Stores!A2:A9,0))', '=MATCH(I40,Stores!A2:A9,0)'] },
        { id: 's5', title: 'Extension', tab: 'Workbench', ai: 'P4', xl: 'Q4', task: 'Find that manager\u2019s phone extension.', key: '=XLOOKUP(I40,Stores!A2:A9,Stores!C2:C9)',
          prompt: { text: 'Write an Excel formula that uses VLOOKUP, with an exact match, to find {val} in Stores!A2:C9 and return column {col}.', blanks: { val: ['I40 (top store)', 'H40 (top complaint ID)'], col: ['3 (Extension)', '2 (Manager)'] }, build: s => `=VLOOKUP(${s.val.split(' ')[0]},Stores!A2:C9,${parseInt(s.col)},FALSE)` },
          cands: ['=XLOOKUP(I40,Stores!A2:A9,Stores!C2:C9)', '=XLOOKUP(I40,Stores!A2:A9,Stores!B2:B9)', '=XLOOKUP(Q3,Stores!B2:B9,Stores!C2:C9)', '=XLOOKUP(H40,Stores!A2:A9,Stores!C2:C9)', '=VLOOKUP(I40,Stores!A2:C9,3,FALSE)', '=VLOOKUP(I40,Stores!A2:C9,2,FALSE)', '=VLOOKUP(I40,Stores!A2:C9,4,FALSE)', '=INDEX(Stores!C2:C9,MATCH(I40,Stores!A2:A9,0))', '=MATCH(I40,Stores!A2:A9,0)'] },
      ],
      decision: { q: 'Whom do you call first?', options: () => stores.slice(1).map(s => s[1]), correct: k => stores.slice(1).map(s => s[1]).indexOf(k('Workbench', 'Q3')), why: 'The complaint that has waited longest sets the order of calls. Sorting first, then looking up, gives you a name and a number in two formulas.' }
    },
    {
      id: 'w4', title: 'Product master clean-up', codeHash: '1rxpaw0', walkHash: '3kx2u5',
      problem: 'An old warehouse system exports each product as one long text string. Before migrating, the IT head wants the records split into columns, supplier contacts shortened, and a count of products per category, to decide which category to migrate first.',
      tabs: { Legacy: { data: legacy } },
      start: 'Legacy',
      fns: ['TEXTSPLIT', 'TEXTBEFORE', 'TEXTAFTER', 'LEFT', 'RIGHT', 'MID', 'VALUE', 'REGEXEXTRACT', 'CONCAT', 'UNIQUE', 'COUNTIF'],
      steps: [
        { id: 's1', title: 'Split the record', tab: 'Legacy', ai: 'C2', xl: 'F2', fill: 21, task: 'Split each raw record in column A into product code, category and city, one per column.', key: '=TEXTSPLIT($A2," | ")',
          prompt: { text: 'Write an Excel formula that splits $A2 into columns wherever it finds {sep}.', blanks: { sep: ['" | "', '"|"', '"-"'] }, build: s => `=TEXTSPLIT($A2,${s.sep})` },
          cands: ['=TEXTSPLIT($A2," | ")', '=TEXTSPLIT($A2,"|")', '=TEXTSPLIT($A2,"-")', '=TEXTSPLIT($B2," | ")', '=TEXTSPLIT($A2," |")', '=TEXTBEFORE($A2," | ")', '=TEXTAFTER($A2," | ")', '=TEXTAFTER($A2," | ",2)', '=LEFT($A2,8)', '=MID($A2,12,20)'] },
        { id: 's2', title: 'Prefix', tab: 'Legacy', ai: 'I2', xl: 'J2', fill: 21, task: 'Pull out the prefix: the letters before the hyphen.', key: '=TEXTBEFORE($A2,"-")',
          prompt: { text: 'Write an Excel formula that returns the text in $A2 {where} the first hyphen.', blanks: { where: ['before', 'after'] }, build: s => s.where === 'before' ? '=TEXTBEFORE($A2,"-")' : '=TEXTAFTER($A2,"-")' },
          cands: ['=TEXTBEFORE($A2,"-")', '=TEXTBEFORE($A2," ")', '=TEXTBEFORE($A2,"-",2)', '=TEXTBEFORE($B2,"-")', '=TEXTAFTER($A2,"-")', '=LEFT($A2,3)', '=LEFT($A2,4)', '=LEFT($A2,FIND("-",$A2))', '=LEFT($A2,FIND("-",$A2)-1)', '=RIGHT($A2,3)', '=MID($A2,1,3)', '=MID($A2,2,3)'] },
        { id: 's3', title: 'Number', tab: 'Legacy', ai: 'K2', xl: 'L2', fill: 21, task: 'Pull out the four digits after the hyphen, as a number.', key: '=VALUE(MID($A2,5,4))',
          prompt: { text: 'Write an Excel formula that extracts {what} from the product code in $F2 and converts it to a number.', blanks: { what: ['the text after the hyphen', 'the first three characters', 'the text before the hyphen'] }, build: s => s.what === 'the text after the hyphen' ? '=VALUE(TEXTAFTER($F2,"-"))' : s.what === 'the first three characters' ? '=VALUE(LEFT($F2,3))' : '=VALUE(TEXTBEFORE($F2,"-"))' },
          cands: ['=VALUE(TEXTAFTER($F2,"-"))', '=VALUE(TEXTAFTER($A2,"-"))', '=VALUE(MID($A2,5,4))', '=VALUE(MID($A2,4,4))', '=VALUE(LEFT($A2,3))', '=VALUE(RIGHT($F2,4))', '=VALUE(RIGHT($A2,4))', '=VALUE(TEXTBEFORE(TEXTAFTER($A2,"-")," "))', '=TEXTAFTER($F2,"-")+0', '=REGEXEXTRACT($A2,"[A-Z]+")', '=MID($F2,5,3)'] },
        { id: 's4', title: 'Contact short name', tab: 'Legacy', ai: 'M2', xl: 'N2', fill: 21, task: 'Shorten each supplier contact in column B to first name plus last initial, for example "Amit S.".', key: '=TEXTBEFORE($B2," ")&" "&LEFT(TEXTAFTER($B2," "),1)&"."',
          prompt: { text: 'Write an Excel formula that returns the first name from $B2, a space, the {which} letter of the last name, and {end}.', blanks: { which: ['first', 'last'], end: ['a full stop', 'nothing else'] }, build: s => `=TEXTBEFORE($B2," ")&" "&${s.which === 'first' ? 'LEFT(TEXTAFTER($B2," "),1)' : 'RIGHT($B2,1)'}${s.end === 'a full stop' ? '&"."' : ''}` },
          cands: ['=TEXTBEFORE($B2," ")&" "&LEFT(TEXTAFTER($B2," "),1)&"."', '=TEXTBEFORE($B2," ")&" "&RIGHT($B2,1)&"."', '=TEXTBEFORE($B2," ")&" "&LEFT(TEXTAFTER($B2," "),1)', '=TEXTBEFORE($B2," ")&LEFT(TEXTAFTER($B2," "),1)&"."', '=TEXTAFTER($B2," ")&" "&LEFT(TEXTBEFORE($B2," "),1)&"."', '=LEFT($B2,FIND(" ",$B2))&MID($B2,FIND(" ",$B2)+1,1)&"."', '=LEFT($B2,4)&" "&MID($B2,6,1)&"."', '=CONCAT(TEXTBEFORE($B2," ")," ",LEFT(TEXTAFTER($B2," "),1),".")', '=CONCAT(TEXTBEFORE($B2," "),LEFT(TEXTAFTER($B2," "),1))', '=TEXTAFTER($B2," ")'] },
        { id: 's5', title: 'Category list', tab: 'Legacy', ai: 'O2', xl: 'P2', task: 'List each category once, using your checked Excel category column (G).', key: '=UNIQUE($G$2:$G$21)',
          prompt: { text: 'Write an Excel formula that lists each distinct value in {rng}.', blanks: { rng: ['$G$2:$G$21 (categories)', '$H$2:$H$21 (cities)', '$F$2:$F$21 (codes)'] }, build: s => `=UNIQUE(${s.rng.split(' ')[0]})` },
          cands: ['=UNIQUE($G$2:$G$21)', '=UNIQUE($H$2:$H$21)', '=UNIQUE($F$2:$F$21)', '=UNIQUE($A$2:$A$21)', '=UNIQUE($G$2:$G$5)', '=SORT(UNIQUE($G$2:$G$21))', '=COUNTA(UNIQUE($G$2:$G$21))', '=COUNTIF($G$2:$G$21,$G$2:$G$21)', '=TEXTJOIN(", ",TRUE,UNIQUE($G$2:$G$21))'] },
        { id: 's6', title: 'Products per category', tab: 'Legacy', ai: 'R2', xl: 'S2', fill: 5, task: 'Count the products in each category listed in column Q.', key: '=COUNTIF($G$2:$G$21,$Q2)',
          prompt: { text: 'Write an Excel formula that counts the cells in {rng} equal to $Q2.', blanks: { rng: ['$G$2:$G$21', 'G2:G21', '$Q$2:$Q$5'] }, build: s => `=COUNTIF(${s.rng},$Q2)` },
          cands: ['=COUNTIF($G$2:$G$21,$Q2)', '=COUNTIF(G2:G21,$Q2)', '=COUNTIF($G$2:$G$21,"$Q2")', '=COUNTIF($H$2:$H$21,$Q2)', '=COUNTIF($A$2:$A$21,$Q2)', '=COUNTIF($A$2:$A$21,"*"&$Q2&"*")', '=COUNTIF($Q$2:$Q$5,$Q2)', '=COUNTIFS($G$2:$G$21,$Q2)', '=COUNTA($G$2:$G$21)', '=UNIQUE($G$2:$G$21)'] },
      ],
      decision: { q: 'The IT head will migrate the largest category first. Which one?', options: () => CATS.slice(), correct: k => { const cs = ['Audio', 'Laptops', 'Accessories', 'Phones'], n = [2, 3, 4, 5].map(i => k('Legacy', 'S' + i)); return CATS.indexOf(cs[n.indexOf(Math.max(...n))]) }, why: 'Migrating the largest category first clears the most records for the effort of one mapping exercise.' }
    },
    {
      id: 'w5', title: 'Board pack', codeHash: '18l4y21', walkHash: '3wsfhc',
      problem: 'The CEO wants one recommendation for next quarter: where to expand, fix or exit. Build the views a board would ask for, work out net revenue after returns, and make the call.',
      tabs: { Orders: { data: orders, fmt: { F: 'inr' } }, Board: { data: board, fmt: { B: 'inr', C: 'pct', D: 'inr', E: 'inr' } } },
      start: 'Pivot',
      fns: ['LET', 'LAMBDA', 'ROUND', 'SUM', 'SUMIFS', 'AVERAGEIFS', 'COUNTIFS', 'MAXIFS', 'XLOOKUP', 'IFERROR'],
      steps: [
        { id: 's1', kind: 'pivot', title: 'Revenue by city and category', task: 'Build a pivot of the Orders tab: City in rows, Category in columns, sum of Revenue.', key: PIV('City', 'Category', 'Sum', 'Revenue'),
          prompt: { text: 'Build a pivot from the Orders tab with {rows} in rows, {cols} in columns, showing the {agg} of {val}.', blanks: { rows: ['City', 'Category', 'Month'], cols: ['Category', 'City', '(none)'], agg: ['Sum', 'Average', 'Count'], val: ['Revenue', 'Units', 'Fulfilment days'] }, build: s => PIV(s.rows, s.cols === '(none)' ? '' : s.cols, s.agg, s.val) },
          pcands: [PIV('City', 'Category', 'Sum', 'Revenue'), PIV('Category', 'City', 'Sum', 'Revenue'), PIV('City', 'Category', 'Sum', 'Units'), PIV('City', 'Category', 'Average', 'Revenue'), PIV('City', 'Category', 'Count', 'Order ID'), PIV('City', '', 'Sum', 'Revenue'), PIV('Month', 'Category', 'Sum', 'Revenue'), PIV('City', 'Category', 'Sum', 'Revenue', 'Returned', 'No')] },
        { id: 's2', kind: 'pivot', title: 'Delivery speed by city', task: 'Build a pivot of the Orders tab: City in rows, no columns, average of Fulfilment days.', key: PIV('City', '', 'Average', 'Fulfilment days'),
          prompt: { text: 'Build a pivot from the Orders tab with {rows} in rows and no columns, showing the {agg} of {val}.', blanks: { rows: ['City', 'Category'], agg: ['Average', 'Sum'], val: ['Fulfilment days', 'Revenue'] }, build: s => PIV(s.rows, '', s.agg, s.val) },
          pcands: [PIV('City', '', 'Average', 'Fulfilment days'), PIV('City', '', 'Sum', 'Fulfilment days'), PIV('City', '', 'Average', 'Revenue'), PIV('Category', '', 'Average', 'Fulfilment days'), PIV('City', 'Category', 'Average', 'Fulfilment days'), PIV('City', '', 'Count', 'Fulfilment days'), PIV('Month', '', 'Average', 'Fulfilment days'), PIV('City', '', 'Average', 'Units')] },
        { id: 's3', kind: 'pivot', title: 'Returns by city and category', task: 'Build a pivot of the Orders tab: City in rows, Category in columns, count of Order ID, filtered to Returned = Yes.', key: PIV('City', 'Category', 'Count', 'Order ID', 'Returned', 'Yes'),
          prompt: { text: 'Build a pivot from the Orders tab with City in rows and Category in columns, showing the count of Order ID, filtered to {ff} = {fv}.', blanks: { ff: ['Returned', 'Month'], fv: ['Yes', 'No', 'Jan'] }, build: s => PIV('City', 'Category', 'Count', 'Order ID', s.ff, s.fv) },
          pcands: [PIV('City', 'Category', 'Count', 'Order ID', 'Returned', 'Yes'), PIV('City', 'Category', 'Count', 'Order ID', 'Returned', 'No'), PIV('City', 'Category', 'Count', 'Order ID'), PIV('City', 'Category', 'Sum', 'Units', 'Returned', 'Yes'), PIV('Category', 'City', 'Count', 'Order ID', 'Returned', 'Yes'), PIV('City', '', 'Count', 'Order ID', 'Returned', 'Yes'), PIV('City', 'Category', 'Sum', 'Revenue', 'Returned', 'Yes'), PIV('City', 'Returned', 'Count', 'Order ID')] },
        { id: 's4', title: 'Net revenue after returns', tab: 'Board', ai: 'D2', xl: 'E2', fill: 6, task: 'Work out each city\u2019s revenue after returns: revenue \u00d7 (1 \u2212 return rate).', key: '=$B2*(1-$C2)',
          prompt: { text: 'Write an Excel formula that multiplies the revenue in $B2 by {factor}.', blanks: { factor: ['(1 − the return rate in $C2)', 'the return rate in $C2', '(1 + the return rate in $C2)'] }, build: s => s.factor.startsWith('(1 −') ? '=$B2*(1-$C2)' : s.factor.startsWith('the') ? '=$B2*$C2' : '=$B2*(1+$C2)' },
          cands: ['=$B2*(1-$C2)', '=$B2*$C2', '=$B2-$C2', '=$B2*(1+$C2)', '=$B2*1-$C2', '=ROUND($B2*(1-$C2),2)', '=ROUND($B2*$C2,2)', '=LET(rev,$B2,rate,$C2,rev*(1-rate))', '=LET(rev,$B2,rate,$C2,rev*rate)', '=LAMBDA(rev,rate,rev*(1-rate))($B2,$C2)', '=LAMBDA(rev,rate,rev*(1-rate))($C2,$B2)', '=SUM($B2,-$C2)'] },
      ],
      decision: { q: 'What is your recommendation to the board?', options: () => ['Fix Chennai: the second-highest revenue, but the slowest deliveries and the most returns, concentrated in laptops', 'Exit Chennai: the slowest deliveries and the lowest revenue', 'Expand Pune: the fastest deliveries and the highest revenue', 'Exit Kochi: the most returns of any city'], correct: () => 0, why: 'Chennai earns too much to walk away from, and its problem is specific: slow, frequently returned laptop orders. That is an operations fix, not an exit.' }
    },
  ];
  const hash = s => { let h = 5381; for (const ch of String(s).trim().toUpperCase()) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return h.toString(36) };
  
  return { WS, hash, CITIES, CATS, pdesc };
})();
if (typeof module !== 'undefined') module.exports = WS;
