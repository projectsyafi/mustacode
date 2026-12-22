/* =====================================================================
   MUSTACODE · Build 1
   A courseware website: lessons, 4 minigames, and a class "party mode".
   No accounts, nothing is saved. Plain HTML + CSS + JavaScript.
   ===================================================================== */
'use strict';

/* ---------- tiny helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rnd = n => { try { const u = new Uint32Array(1); crypto.getRandomValues(u); return Math.floor(u[0] / 4294967296 * n); } catch (e) { return Math.floor(Math.random() * n); } };
const int = (a, b) => a + rnd(b - a + 1);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, k) => shuffle(a).slice(0, k);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const uid = () => Math.random().toString(36).slice(2, 10);
const clone = o => JSON.parse(JSON.stringify(o));
const LETTERS = 'ABCDEFGH';

/* ---------- tiny syntax highlighter (html / css / js) ---------- */
const HL = {
  html: [/(<!--[\s\S]*?-->)|(<\/?[A-Za-z][\w-]*|\/?>)|("[^"]*"|'[^']*')|([A-Za-z-]+)(?==)/g, ['c', 't', 's', 'a']],
  css: [/(\/\*[\s\S]*?\*\/)|("[^"]*"|'[^']*')|(#[0-9a-fA-F]{3,8}\b)|(\b\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw|s)?)|([A-Za-z-]+)(?=\s*:)|([.#]?[A-Za-z][\w-]*)(?=\s*[{,(\[])/g, ['c', 's', 'n', 'n', 'p', 't']],
  js: [/(\/\/.*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`[^`]*`)|\b(let|const|var|function|return|if|else|for|while|of|in|new|true|false|null|undefined|typeof)\b|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(?=\()/g, ['c', 's', 'k', 'n', 'f']]
};
function hl(code, lang) {
  const spec = HL[lang]; if (!spec) return esc(code);
  const re = new RegExp(spec[0].source, 'g'); let out = '', last = 0, m;
  while ((m = re.exec(code))) {
    if (m[0] === '') { re.lastIndex++; continue; }
    out += esc(code.slice(last, m.index));
    let g = 1; while (m[g] === undefined) g++;
    out += `<span class="tk-${spec[1][g - 1]}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(code.slice(last));
}
const LANGNAME = { html: 'HTML', css: 'CSS', js: 'JavaScript' };
function codeBlock(lines, lang, opt = {}) {
  return `<div class="code ${opt.cls || ''}">` + lines.map((ln, i) =>
    `<div class="ln${opt.hi === i ? ' hi' : ''}" data-ln="${i}"><span class="no">${i + 1}</span><span class="tx">${hl(ln, lang) || '&nbsp;'}</span></div>`).join('') + '</div>';
}

/* ---------- run JavaScript snippets we generated ourselves ---------- */
const fmtVal = v => typeof v === 'string' ? v : Array.isArray(v) ? '[' + v.map(x => typeof x === 'string' ? `"${x}"` : fmtVal(x)).join(', ') + ']' : String(v);
function runJS(code) {
  const logs = [], fake = { log: (...a) => logs.push(a.map(fmtVal).join(' ')) };
  try { new Function('console', code)(fake); } catch (e) { logs.push('Error: ' + e.message); }
  return logs;
}

/* ---------- word banks ---------- */
const WORDS = ['apple', 'mango', 'grape', 'lemon', 'peach', 'melon', 'berry', 'plum', 'kiwi', 'pear'];
const NAMES = ['Ana', 'Ben', 'Chen', 'Dina', 'Eli', 'Farah', 'Gus', 'Hana', 'Iman', 'Jun'];
const COLORS = ['red', 'blue', 'green', 'orange', 'purple', 'teal', 'pink', 'brown', 'navy', 'gold'];
const ordinal = n => ['first', 'second', 'third', 'fourth', 'fifth'][n] || (n + 1) + 'th';

/* =====================================================================
   QUESTION GENERATORS
   Every call builds a brand-new question from random values, so levels
   never repeat. Level = difficulty only (1 easy, 2 medium, 3 hard).
   ===================================================================== */

/* ---- Guess the Output ---- */
function perturb(s) {
  const ms = [...s.matchAll(/\d+/g)];
  if (ms.length) {
    const m = pick(ms), d = pick([-3, -2, -1, 1, 2, 3, 10]);
    return s.slice(0, m.index) + Math.abs(+m[0] + d) + s.slice(m.index + m[0].length);
  }
  if (/true|false/.test(s)) return s.replace(/true|false/, x => x === 'true' ? 'false' : 'true');
  const w = s.split(' ');
  return pick([() => w.slice().reverse().join(' '), () => s + '!', () => w.length > 1 ? w.slice(0, -1).join(' ') : s + 's', () => s.toUpperCase() === s ? s.toLowerCase() : s.toUpperCase(),
    () => w.length > 1 ? [w[w.length - 1], ...w.slice(1, -1), w[0]].join(' ') : s.split('').reverse().join(''), () => s.replace(/\s/g, ''), () => s.slice(1)])();
}
const OUT_PROMPTS = ['What does this code print?', 'What will appear in the console?', 'What is the output of this program?', 'What does the console show after this runs?'];
function mkGTO(o) {
  const ans = String(o.answer), wr = new Set();
  (o.wrong || []).forEach(w => { if (String(w) !== ans) wr.add(String(w)); });
  let t = 0; while (wr.size < 3 && t++ < 200) { const p = perturb(ans); if (p !== ans) wr.add(p); }
  const opts = shuffle([ans, ...[...wr].slice(0, 3)]);
  return { pub: { type: 'gto', lang: o.lang, code: o.code, prompt: o.prompt || pick(OUT_PROMPTS), options: opts }, ans: opts.indexOf(ans), why: o.why };
}
const jsq = (code, why, wrong, prompt) => mkGTO({ lang: 'js', code, prompt, answer: runJS(code).join('\n'), wrong, why });
const htq = (code, prompt, answer, wrong, why) => mkGTO({ lang: 'html', code, prompt, answer, wrong, why });
const csq = (code, prompt, answer, wrong, why) => mkGTO({ lang: 'css', code, prompt, answer, wrong, why });
const q2 = a => a.map(x => `"${x}"`).join(', ');

const GTO = {
  js: {
    1: [
      () => { const a = int(2, 9), b = int(2, 9), op = pick(['+', '-', '*']); return jsq(`let a = ${a};\nlet b = ${b};\nconsole.log(a ${op} b);`, `a is ${a} and b is ${b}, so a ${op} b is worked out and printed.`); },
      () => { const n = int(2, 9), s = pick(['5', '7', '3', '10']); return jsq(`let a = "${s}";\nlet b = ${n};\nconsole.log(a + b);`, 'When one side of + is a string, JavaScript joins the values together instead of adding them.', [String(+s + n)]); },
      () => { const age = int(10, 25); return jsq(`let age = ${age};\n\nif (age >= 18) {\n  console.log("adult");\n} else {\n  console.log("minor");\n}`, `age is ${age}, so the test age >= 18 is ${age >= 18}.`, ['adult', 'minor', 'undefined', 'error']); },
      () => { const n = pick(NAMES), w = pick(WORDS); return jsq(`let name = "${n}";\nlet fruit = "${w}";\nconsole.log(name + " likes " + fruit);`, 'The + signs join the pieces of text, including the spaces inside the quotes.'); }
    ],
    2: [
      () => { const s = int(1, 3), e = int(4, 7); return jsq(`let total = 0;\nfor (let i = ${s}; i <= ${e}; i++) {\n  total += i;\n}\nconsole.log(total);`, `The loop adds every whole number from ${s} to ${e}.`); },
      () => { const f = sample(WORDS, 4), k = rnd(4); return jsq(`let fruits = [${q2(f)}];\nconsole.log(fruits[${k}]);\nconsole.log(fruits.length);`, `Arrays start counting at 0, so index ${k} is the ${ordinal(k)} item. length counts all 4 items.`, [`${f[(k + 1) % 4]}\n4`, `${f[k]}\n3`, `${f[(k + 3) % 4]}\n4`]); },
      () => { const n = int(5, 9), st = pick([2, 3]); return jsq(`let n = ${n};\nwhile (n > 0) {\n  console.log(n);\n  n -= ${st};\n}`, `n starts at ${n} and drops by ${st} each time, until it is no longer above 0.`); },
      () => { const x = int(3, 9), a = int(2, 6), m = int(2, 4); return jsq(`let x = ${x};\nx += ${a};\nx *= ${m};\nconsole.log(x);`, `${x} + ${a} = ${x + a}, then ${x + a} × ${m} = ${(x + a) * m}.`); }
    ],
    3: [
      () => { const k = int(1, 5), a = int(2, 4), b = int(2, 4); return jsq(`function calc(n) {\n  return n * n + ${k};\n}\n\nconsole.log(calc(${a}) + calc(${b}));`, `calc(${a}) = ${a * a + k} and calc(${b}) = ${b * b + k}. Their sum is printed.`); },
      () => { const nums = shuffle([...Array.from({ length: 5 }, () => int(1, 12)), 8, 10]), op = pick([['filter(n => n % 2 === 0)', 'even numbers'], ['filter(n => n > 6)', 'numbers bigger than 6']]), m = int(2, 3);
        return jsq(`let nums = [${nums.join(', ')}];\nlet result = nums\n  .${op[0]}\n  .map(n => n * ${m});\n\nconsole.log(result.join(", "));`, `filter keeps only the ${op[1]}; map then multiplies each one by ${m}.`); },
      () => { const n = int(1, 9); return jsq(`console.log(${n} == "${n}");\nconsole.log(${n} === "${n}");`, '== compares the values loosely (the text is converted to a number). === also compares the type, so number vs text is false.', ['true\ntrue', 'false\nfalse', 'false\ntrue']); },
      () => { const w = pick(['JavaScript', 'Browser', 'Keyboard', 'Variable']), n = int(2, 4); return jsq(`let s = "${w}";\nconsole.log(s.toUpperCase().slice(0, ${n}));\nconsole.log(s.length);`, `toUpperCase() makes capitals and slice(0, ${n}) keeps the first ${n} characters. length counts every character.`, [`${w.toLowerCase().slice(0, n)}\n${w.length}`, `${w.toUpperCase().slice(n)}\n${w.length}`]); }
    ]
  },
  html: {
    1: [
      () => { const t = sample(['Welcome', 'Our Menu', 'Contact Us', 'About Me', 'News', 'Gallery'], 2); return htq(`<h1>${t[0]}</h1>\n<p>${t[1]}</p>`, 'Which text is shown as the main heading?', t[0], [t[1], '<h1>', 'Both texts look the same'], '<h1> is the biggest heading. <p> is normal paragraph text.'); },
      () => { const n = int(3, 6), it = sample(WORDS, n); return htq(`<ul>\n${it.map(x => `  <li>${x}</li>`).join('\n')}\n</ul>`, 'How many bullet points does this list show?', n, [n + 1, n - 1, n + 2], 'Each <li> inside the list is one bullet point.'); },
      () => { const nm = pick(NAMES); return htq(`<p>Hello <b>${nm}</b>!</p>`, 'Which word is shown in bold?', nm, ['Hello', '!', `Hello ${nm}`], '<b> makes only the text between its tags bold.'); }
    ],
    2: [
      () => { const it = sample(WORDS, 4), k = int(2, 4); return htq(`<ol>\n${it.map(x => `  <li>${x}</li>`).join('\n')}\n</ol>`, `What text is shown next to the number ${k}?`, it[k - 1], it.filter((_, i) => i !== k - 1), '<ol> numbers its <li> items in order, starting from 1.'); },
      () => { const w = sample(WORDS, 4), hid = sample([0, 1, 2, 3], int(1, 2)), vis = 4 - hid.length;
        return htq(w.map((x, i) => hid.includes(i) ? `<!-- <p>${x}</p> -->` : `<p>${x}</p>`).join('\n'), 'How many paragraphs are visible on the page?', vis, [vis + 1, vis - 1, 4], 'Anything inside <!-- --> is a comment. The browser ignores it.'); },
      () => { const tx = pick(['Home', 'Read more', 'Contact', 'Download']), u = pick(['page', 'about', 'menu']) + '.html'; return htq(`<a href="${u}">${tx}</a>`, 'What text will the visitor see on the page?', tx, [u, `<a>${tx}</a>`, 'href'], 'The href is where the link goes. Only the text between the tags is shown.'); }
    ],
    3: [
      () => { const R = int(2, 3), C = int(2, 4), cells = Array.from({ length: C }, (_, i) => `<td>${i + 1}</td>`).join('');
        return htq(`<table>\n${Array.from({ length: R }, () => `  <tr>${cells}</tr>`).join('\n')}\n</table>`, 'How many cells (<td>) does this table have?', R * C, [R + C, R * C + 1, R * C - 1], `${R} rows × ${C} cells in each row = ${R * C}.`); },
      () => { const a = pick(['Good', 'Nice']), b = pick(['very', 'really']), c = pick(['morning', 'evening']); return htq(`<p>${a} <span hidden>${b} </span>${c}</p>`, 'What text does the visitor see?', `${a} ${c}`, [`${a} ${b} ${c}`, b, a], 'The hidden attribute stops an element from being displayed.'); },
      () => { const f = pick(['cat', 'dog', 'sun']) + '-photo.png', alt = pick(['A sleepy cat', 'A happy dog', 'The bright sun']); return htq(`<img src="${f}" alt="${alt}">`, 'The image file is missing. What shows in its place?', alt, [f, 'Nothing at all', 'A broken-image error message'], 'When an image cannot load, browsers show its alt text instead.'); }
    ]
  },
  css: {
    1: [
      () => { const c = pick(COLORS); return csq(`p {\n  color: ${c};\n}`, 'What colour is the paragraph text?', c, sample(COLORS.filter(x => x !== c), 3), 'The color property sets the colour of the text.'); },
      () => { const names = ['One', 'Two', 'Three'], h = rnd(3), vis = names.filter((_, i) => i !== h).join(' and ');
        return csq(`/* <p>One</p>\n   <p>Two</p>\n   <p>Three</p> */\n\np:nth-child(${h + 1}) {\n  display: none;\n}`, 'Which paragraphs are still visible?', vis, [names.filter((_, i) => i === h).join(''), 'All three', 'None of them'], 'display: none removes an element completely. The other paragraphs stay.'); }
    ],
    2: [
      () => { const [a, b] = sample(COLORS, 2); return csq(`/* <p class="intro">Hi</p> */\n\np {\n  color: ${a};\n}\n\n.intro {\n  color: ${b};\n}`, 'What colour is the text?', b, [a, 'black', 'Both colours mixed'], 'A class selector is more specific than an element selector, so .intro wins.'); },
      () => { const [a, b] = sample(COLORS, 2); return csq(`p {\n  color: ${a};\n}\n\np {\n  color: ${b};\n}`, 'What colour is the paragraph text?', b, [a, 'black', 'Both colours mixed'], 'Both rules are equally specific, so the one written later wins.'); },
      () => { const W = pick([100, 120, 150, 200]), P = pick([10, 15, 20]), B = pick([2, 4, 5]); return csq(`.box {\n  width: ${W}px;\n  padding: ${P}px;\n  border: ${B}px solid black;\n}`, 'How wide is the box on screen (content + padding + border)?', `${W + 2 * P + 2 * B}px`, [`${W}px`, `${W + 2 * P}px`, `${W + P + B}px`], `${W} + ${P}×2 (padding) + ${B}×2 (border) = ${W + 2 * P + 2 * B}px.`); }
    ],
    3: [
      () => { const [a, b] = sample(COLORS, 2), imp = rnd(2);
        return csq(`/* <p id="main" class="note"> */\n\n#main {\n  color: ${a};\n}\n\n.note {\n  color: ${b}${imp ? ' !important' : ''};\n}`, 'What colour is the text?', imp ? b : a, [imp ? a : b, 'black', 'Both colours mixed'], imp ? '!important beats everything else, even an id selector.' : 'An id selector (#main) is more specific than a class (.note).'); },
      () => { const dir = pick(['row', 'row-reverse', 'column', 'column-reverse']), T = { row: 'A, B, C from left to right', 'row-reverse': 'C, B, A from left to right', column: 'A, B, C from top to bottom', 'column-reverse': 'C, B, A from top to bottom' };
        return csq(`/* <div class="row">A B C (three items)</div> */\n\n.row {\n  display: flex;\n  flex-direction: ${dir};\n}`, 'How are the three items laid out?', T[dir], Object.values(T), 'row goes left to right, column goes top to bottom. The reverse values flip the order.'); },
      () => { const W = pick([200, 240, 300]), P = pick([10, 20, 30]); return csq(`.box {\n  box-sizing: border-box;\n  width: ${W}px;\n  padding: ${P}px;\n}`, 'How wide is the box on screen?', `${W}px`, [`${W + 2 * P}px`, `${W + P}px`, `${W - 2 * P}px`], 'With border-box, padding and border are counted inside the width you set.'); }
    ]
  }
};

/* ---- Bug Hunter ---- */
const E = {
  html: { mismatch: 'The closing tag does not match the opening tag', close: 'A closing tag is missing', attr: 'An attribute name is spelled wrong', quote: 'A quote is missing in an attribute', nest: 'Tags are closed in the wrong order', li: 'Only <li> items belong directly inside a list', tag: 'The tag name does not exist' },
  css: { semi: 'A semicolon is missing', spell: 'A name is spelled wrong', unit: 'A unit is missing from a number', selector: 'The wrong selector symbol is used', colon: 'A colon is missing between property and value', value: 'The value is not allowed for this property', bracket: 'The wrong kind of bracket is used' },
  js: { paren: 'A closing bracket is missing', name: 'A name is spelled wrong or has the wrong capital letters', quote: 'A quote is not closed', assign: '= is used instead of a comparison', loop: 'The loop runs one time too many', constant: 'A const variable cannot be changed', length: 'length is a property, not a function', ret: 'The function never gives back its result', type: 'The value has the wrong type' }
};
function mkBug(o) {
  const pool = Object.values(E[o.lang]).filter(e => e !== o.err);
  const eo = shuffle([o.err, ...sample(pool, 3)]), fo = shuffle([o.fixed, ...o.fixWrong.slice(0, 2)]);
  return { pub: { type: 'bug', lang: o.lang, title: o.title || 'Find and fix the bug', lines: o.lines, bad: o.bad, errOpts: eo, fixOpts: fo }, ans: { err: eo.indexOf(o.err), fix: fo.indexOf(o.fixed) }, why: o.why, hint: o.hint };
}
const BUG = {
  html: {
    1: [
      () => { const n = int(1, 3), m = n + int(1, 2), t = pick(['Welcome', 'My Page', 'Hello there', 'Our Menu']); return mkBug({ lang: 'html', title: 'Fix the broken heading', lines: ['<html>', '  <body>', `    <h${n}>${t}</h${m}>`, '  </body>', '</html>'], bad: 2, fixed: `    <h${n}>${t}</h${n}>`, fixWrong: [`    <h${m}>${t}</h${n}>`, `    <h${n}>${t}<h${n}>`], err: E.html.mismatch, why: `An element must end with the same tag it started with. <h${n}> has to be closed by </h${n}>.`, hint: 'Compare the numbers in the opening and closing heading tags.' }); },
      () => { const w = sample(WORDS, 3); return mkBug({ lang: 'html', title: 'Fix the paragraphs', lines: ['<body>', `  <p>${w[0]}</p>`, `  <p>${w[1]}`, `  <p>${w[2]}</p>`, '</body>'], bad: 2, fixed: `  <p>${w[1]}</p>`, fixWrong: [`  <p>${w[1]}<p>`, `  </p>${w[1]}</p>`], err: E.html.close, why: 'Every opening <p> needs a closing </p>, otherwise the browser has to guess where it ends.', hint: 'One of the paragraphs is never closed.' }); }
    ],
    2: [
      () => { const v = pick([['img', 'scr', 'src', 'photo.png', ' alt="A photo"'], ['a', 'hrf', 'href', 'menu.html', '']]), [tag, bad, good, val, extra] = v, text = tag === 'a' ? 'Menu</a>' : '';
        const line = a => tag === 'a' ? `  <a ${a}="${val}">Menu</a>` : `  <img ${a}="${val}"${extra}>`;
        return mkBug({ lang: 'html', title: 'Fix the attribute', lines: ['<body>', '  <h1>My Page</h1>', line(bad), '</body>'], bad: 2, fixed: line(good), fixWrong: [line(tag === 'a' ? 'link' : 'source'), tag === 'a' ? `  <link href="${val}">Menu</a>` : `  <image src="${val}"${extra}>`], err: E.html.attr, why: `The attribute is called ${good}. Browsers ignore names they do not know, so ${bad} does nothing.`, hint: 'Read the attribute name slowly, letter by letter.' }); },
      () => { const p = pick(['page', 'about', 'menu']) + '.html'; return mkBug({ lang: 'html', title: 'Fix the link', lines: ['<body>', `  <a href="${p}>Click here</a>`, '</body>'], bad: 1, fixed: `  <a href="${p}">Click here</a>`, fixWrong: [`  <a href=${p}">Click here</a>`, `  <a href="${p}"Click here</a>`], err: E.html.quote, why: 'An attribute value needs a quote at both ends. Without the closing quote the browser reads the rest of the line as part of the value.', hint: 'Count the quote marks on the link line.' }); }
    ],
    3: [
      () => { const w = pick(['HTML', 'CSS', 'tags']); return mkBug({ lang: 'html', title: 'Fix the nesting', lines: ['<body>', `  <p>Learn <b>${w}</p></b>`, '</body>'], bad: 1, fixed: `  <p>Learn <b>${w}</b></p>`, fixWrong: [`  <p>Learn <b>${w}</p>`, `  <p>Learn </b>${w}<b></p>`], err: E.html.nest, why: 'Tags must close in the opposite order they opened: the last tag opened (<b>) is closed first.', hint: 'Which tag was opened last? That one has to close first.' }); },
      () => { const w = sample(WORDS, 3); return mkBug({ lang: 'html', title: 'Fix the list', lines: ['<ul>', `  <li>${w[0]}</li>`, `  <p>${w[1]}</p>`, `  <li>${w[2]}</li>`, '</ul>'], bad: 2, fixed: `  <li>${w[1]}</li>`, fixWrong: [`  <ul>${w[1]}</ul>`, `  <li>${w[1]}`], err: E.html.li, why: 'A list should only contain <li> items. A <p> inside <ul> is not valid HTML.', hint: 'One item in the list is not a list item.' }); }
    ]
  },
  css: {
    1: [
      () => { const P = sample([['color', pick(COLORS)], ['font-size', '18px'], ['margin', '12px'], ['padding', '8px']], 3); return mkBug({ lang: 'css', title: 'Fix the style rule', lines: ['p {', `  ${P[0][0]}: ${P[0][1]};`, `  ${P[1][0]}: ${P[1][1]}`, `  ${P[2][0]}: ${P[2][1]};`, '}'], bad: 2, fixed: `  ${P[1][0]}: ${P[1][1]};`, fixWrong: [`  ${P[1][0]}: ${P[1][1]},`, `  ${P[1][0]}: ${P[1][1]}:`], err: E.css.semi, why: 'Each declaration ends with a semicolon. Without it, the browser merges two lines and ignores both.', hint: 'Look at the end of each line inside the braces.' }); },
      () => { const T = pick([['colour', 'red', 'color'], ['backround-color', '#ffe27a', 'background-color'], ['font-sise', '20px', 'font-size'], ['text-allign', 'center', 'text-align']]); return mkBug({ lang: 'css', title: 'Fix the property', lines: ['h1 {', '  font-weight: bold;', `  ${T[0]}: ${T[1]};`, '}'], bad: 2, fixed: `  ${T[2]}: ${T[1]};`, fixWrong: [`  ${T[2]} = ${T[1]};`, `  ${T[0]}: ${T[1]}`], err: E.css.spell, why: `CSS only understands exact property names. ${T[0]} is not one, the real one is ${T[2]}.`, hint: 'One property name has a spelling mistake.' }); }
    ],
    2: [
      () => { const T = pick([['font-size', 18], ['width', 240], ['margin-top', 16], ['padding', 12]]); return mkBug({ lang: 'css', title: 'Fix the number', lines: ['.card {', '  color: #16161a;', `  ${T[0]}: ${T[1]};`, '}'], bad: 2, fixed: `  ${T[0]}: ${T[1]}px;`, fixWrong: [`  ${T[0]}: ${T[1]} px;`, `  ${T[0]}: "${T[1]}";`], err: E.css.unit, why: 'Lengths need a unit such as px. A plain number (other than 0) is ignored.', hint: 'What is missing after the number?' }); },
      () => { const id = rnd(2), nm = pick(['title', 'intro', 'note']); return mkBug({ lang: 'css', title: 'Fix the selector', lines: [`/* ${id ? `<h1 id="${nm}">` : `<h1 class="${nm}">`}Hello</h1> */`, id ? `.${nm} {` : `#${nm} {`, '  color: #d6336c;', '}'], bad: 1, fixed: id ? `#${nm} {` : `.${nm} {`, fixWrong: [`${nm} {`, `*${nm} {`], err: E.css.selector, why: 'Use # to select an id and . to select a class.', hint: 'Check the comment: does the heading use an id or a class?' }); },
      () => { const p = pick([['color', 'red'], ['background', 'gold'], ['font-weight', 'bold']]); return mkBug({ lang: 'css', title: 'Fix the declaration', lines: ['.box {', '  padding: 10px;', `  ${p[0]} ${p[1]};`, '}'], bad: 2, fixed: `  ${p[0]}: ${p[1]};`, fixWrong: [`  ${p[0]}; ${p[1]};`, `  ${p[0]} = ${p[1]};`], err: E.css.colon, why: 'A declaration is written property: value; — the colon is what separates the two.', hint: 'What joins a property to its value?' }); }
    ],
    3: [
      () => { const T = pick([['text-align', 'middle', 'center'], ['justify-content', 'middle', 'center'], ['display', 'flexbox', 'flex'], ['position', 'center', 'absolute']]); return mkBug({ lang: 'css', title: 'Fix the value', lines: ['.box {', '  background: #ffe27a;', `  ${T[0]}: ${T[1]};`, '}'], bad: 2, fixed: `  ${T[0]}: ${T[2]};`, fixWrong: [`  ${T[0]}: "${T[2]}";`, `  ${T[0]}: ${T[1]}px;`], err: E.css.value, why: `${T[1]} is not a valid value for ${T[0]}. The correct keyword is ${T[2]}.`, hint: 'The property is fine, but the value is not one CSS knows.' }); },
      () => { const c = pick(['card', 'panel', 'menu']); return mkBug({ lang: 'css', title: 'Fix the rule', lines: [`.${c} (`, '  padding: 16px;', '  color: #16161a;', '}'], bad: 0, fixed: `.${c} {`, fixWrong: [`.${c} [`, `${c} {`], err: E.css.bracket, why: 'CSS rules are wrapped in curly braces { }, not round or square brackets.', hint: 'Compare the first line with the last line.' }); },
      () => lazyBugHover()
    ]
  },
  js: {
    1: [
      () => { const n = pick(NAMES); return mkBug({ lang: 'js', title: 'Fix the message', lines: [`let name = "${n}";`, 'console.log("Hello, " + name;'], bad: 1, fixed: 'console.log("Hello, " + name);', fixWrong: ['console.log("Hello, " + name));', 'console.log("Hello, " + name;)'], err: E.js.paren, why: 'Every ( needs a matching ). The closing bracket of console.log( is missing.', hint: 'Count the opening and closing brackets on the last line.' }); },
      () => { const a = int(2, 9), b = int(2, 9), w = pick(['Console.log', 'consol.log', 'console.Log']); return mkBug({ lang: 'js', title: 'Fix the print line', lines: [`let total = ${a} + ${b};`, `${w}(total);`], bad: 1, fixed: 'console.log(total);', fixWrong: ['console.print(total);', 'console.log[total];'], err: E.js.name, why: 'JavaScript is case sensitive and spelling must be exact: it is console.log, all lowercase.', hint: 'Check the spelling and capital letters of the command.' }); },
      () => { const w = pick(['Paris', 'Tokyo', 'Cairo', 'Lima']); return mkBug({ lang: 'js', title: 'Fix the text', lines: [`let city = "${w};`, 'console.log(city);'], bad: 0, fixed: `let city = "${w}";`, fixWrong: [`let city = ${w}";`, `let city = "${w}';`], err: E.js.quote, why: 'Text must start and end with the same kind of quote.', hint: 'The text on the first line never ends.' }); }
    ],
    2: [
      () => mkBug({ lang: 'js', title: 'Fix the DOM line', lines: ['let title = document.getElementbyId("title");', 'title.textContent = "Hi";'], bad: 0, fixed: 'let title = document.getElementById("title");', fixWrong: ['let title = document.getelementbyid("title");', 'let title = document.getElementByID("title");'], err: E.js.name, why: 'The method is getElementById, with capital E and capital B (Id is written with a small d).', hint: 'Look closely at the capital letters in getElementById.' }),
      () => { const n = int(5, 20); return mkBug({ lang: 'js', title: 'Fix the condition', lines: [`let score = ${n};`, `if (score = ${n}) {`, '  console.log("Perfect!");', '}'], bad: 1, fixed: `if (score === ${n}) {`, fixWrong: [`if (score == = ${n}) {`, `if (score := ${n}) {`], err: E.js.assign, why: 'A single = stores a value. To compare two values use === (or ==).', hint: 'Do we want to store a value here, or compare two values?' }); },
      () => { const it = sample(WORDS, 3); return mkBug({ lang: 'js', title: 'Fix the loop', lines: [`let items = [${q2(it)}];`, 'for (let i = 0; i <= items.length; i++) {', '  console.log(items[i]);', '}'], bad: 1, fixed: 'for (let i = 0; i < items.length; i++) {', fixWrong: ['for (let i = 1; i <= items.length; i++) {', 'for (let i = 0; i <= items.length - 2; i++) {'], err: E.js.loop, why: 'An array with 3 items has indexes 0, 1 and 2. i <= length also tries index 3, which does not exist.', hint: 'How many items are there, and what is the last index?' }); },
      () => { const n = pick(NAMES); return mkBug({ lang: 'js', title: 'Fix the function', lines: ['functoin greet(name) {', '  console.log("Hi " + name);', '}', `greet("${n}");`], bad: 0, fixed: 'function greet(name) {', fixWrong: ['fucntion greet(name) {', 'func greet(name) {'], err: E.js.name, why: 'The keyword is spelled function. JavaScript does not guess what you meant.', hint: 'The first word of the first line is a keyword. Is it spelled right?' }); }
    ],
    3: [
      () => mkBug({ lang: 'js', title: 'Fix the counter', lines: ['const count = 0;', 'count = count + 1;', 'console.log(count);'], bad: 0, fixed: 'let count = 0;', fixWrong: ['const count = 1;', 'constant count = 0;'], err: E.js.constant, why: 'const values can never be reassigned. A variable that changes must be declared with let.', hint: 'The second line changes the variable. What kind of variable can change?' }),
      () => { const w = pick(['planet', 'window', 'garden']); return mkBug({ lang: 'js', title: 'Fix the length', lines: [`let word = "${w}";`, 'console.log(word.length());'], bad: 1, fixed: 'console.log(word.length);', fixWrong: ['console.log(word.size);', 'console.log(length(word));'], err: E.js.length, why: 'length is a property, not a function. You read it without ( ).', hint: 'Does length do something, or just hold a value?' }); },
      () => { const a = int(2, 9), b = int(2, 9), op = pick(['+', '*']); return mkBug({ lang: 'js', title: 'Fix the function', lines: ['function calc(a, b) {', `  a ${op} b;`, '}', `console.log(calc(${a}, ${b}));`], bad: 1, fixed: `  return a ${op} b;`, fixWrong: [`  print a ${op} b;`, `  a ${op} b = return;`], err: E.js.ret, why: 'Without return, a function gives back undefined. The calculation is done but thrown away.', hint: 'What does the function hand back to the line that called it?' }); },
      () => { const n = int(10, 30); return mkBug({ lang: 'js', title: 'Fix the comparison', lines: [`let age = ${n};`, `if (age === "${n}") {`, '  console.log("match");', '}'], bad: 1, fixed: `if (age === ${n}) {`, fixWrong: [`if (age === '${n}') {`, `if (age !== ${n}) {`], err: E.js.type, why: `age is a number, but "${n}" in quotes is text. === never treats a number and text as equal.`, hint: 'Is age a number or a piece of text? What about the thing you compare it to?' }); }
    ]
  }
};
function lazyBugHover() {
  return mkBug({ lang: 'css', title: 'Fix the hover style', lines: ['a {', '  color: #2f6fed;', '}', 'a:hovr {', '  color: #d6336c;', '}'], bad: 3, fixed: 'a:hover {', fixWrong: ['a::hover {', 'a.hover {'], err: E.css.spell, why: 'The state selector is :hover. A misspelled one matches nothing.', hint: 'Check the spelling of the part after the colon.' });
}

/* ---- Code Arrangement ---- */
function mkArr(lang, prompt, lines, why) {
  let p = shuffle(lines), t = 0; while (p.join('\n') === lines.join('\n') && t++ < 20) p = shuffle(lines);
  return { pub: { type: 'arr', lang, prompt, pieces: p }, ans: lines, why };
}
const ARR = {
  html: {
    1: [
      () => { const t = pick(['Hello World!', 'Welcome', 'My First Page']); return mkArr('html', `Build a page with the heading "${t}".`, ['<html>', '<body>', `<h1>${t}</h1>`, '</body>', '</html>'], 'html wraps everything, body holds what people see, and the heading goes inside body.'); },
      () => { const [a, b] = sample(['Hello there', 'Welcome', 'Good day', 'Hi friends'], 2); return mkArr('html', `Inside the body, put the heading "${a}" first and then a paragraph "${b}".`, ['<body>', `<h1>${a}</h1>`, `<p>${b}</p>`, '</body>'], 'Elements appear on the page in the same order they are written.'); }
    ],
    2: [
      () => { const w = sample(WORDS, 3); return mkArr('html', `Make a bullet list with these items in order: ${w.join(', ')}.`, ['<ul>', ...w.map(x => `<li>${x}</li>`), '</ul>'], 'The <ul> wraps the whole list and every item sits in its own <li>.'); },
      () => { const t = pick(['My Links', 'Favourites', 'Useful pages']), tx = pick(['Home', 'Menu', 'About']); return mkArr('html', `In the body, add the heading "${t}" and then a paragraph that holds a link to ${tx.toLowerCase()}.html with the text "${tx}".`, ['<body>', `<h2>${t}</h2>`, '<p>', `<a href="${tx.toLowerCase()}.html">${tx}</a>`, '</p>', '</body>'], 'The link lives inside the paragraph, and the paragraph lives inside the body.'); }
    ],
    3: [
      () => { const [a, b, c, d] = sample(WORDS, 4); return mkArr('html', `Build a table with 2 rows. Row 1 has the cells ${a} and ${b}. Row 2 has ${c} and ${d}.`, ['<table>', '<tr>', `<td>${a}</td>`, `<td>${b}</td>`, '</tr>', '<tr>', `<td>${c}</td>`, `<td>${d}</td>`, '</tr>', '</table>'], 'A table holds rows (<tr>), and each row holds cells (<td>).'); },
      () => { const t = pick(['News', 'Today', 'Update']), w = sample(WORDS, 2); return mkArr('html', `Make a div containing the heading "${t}" and a list with ${w[0]} then ${w[1]}.`, ['<div>', `<h3>${t}</h3>`, '<ul>', `<li>${w[0]}</li>`, `<li>${w[1]}</li>`, '</ul>', '</div>'], 'The div is the outer box. Its children are written in order, each fully closed before the next starts.'); }
    ]
  },
  css: {
    1: [
      () => { const c = pick(COLORS), s = pick([16, 18, 20, 24]); return mkArr('css', `Style every paragraph: colour ${c} first, then a font size of ${s}px.`, ['p {', `color: ${c};`, `font-size: ${s}px;`, '}'], 'A rule starts with the selector and an opening brace, then declarations, then the closing brace.'); },
      () => { const c = pick(COLORS); return mkArr('css', `Give every h1 the colour ${c} and centred text (colour first).`, ['h1 {', `color: ${c};`, 'text-align: center;', '}'], 'Selector, { , declarations, } — always in that order.'); }
    ],
    2: [
      () => { const c = pick(['gold', 'pink', 'teal', 'orange']), p = pick([8, 12, 16]), r = pick([4, 8, 12]); return mkArr('css', `Style the class .card: background ${c}, then padding ${p}px, then border-radius ${r}px.`, ['.card {', `background: ${c};`, `padding: ${p}px;`, `border-radius: ${r}px;`, '}'], 'A class selector starts with a dot. The declarations follow in the order the task lists them.'); },
      () => { const w = pick([200, 240, 300]), m = pick([10, 20]); return mkArr('css', `Style the id #box: width ${w}px, then margin ${m}px, then a 2px solid black border.`, ['#box {', `width: ${w}px;`, `margin: ${m}px;`, 'border: 2px solid black;', '}'], 'An id selector starts with #.'); }
    ],
    3: [
      () => { const [a, b] = sample(COLORS, 2); return mkArr('css', `Write two rules. First h1 with colour ${a}. Then .btn with background ${b} and white text (background first).`, ['h1 {', `color: ${a};`, '}', '.btn {', `background: ${b};`, 'color: white;', '}'], 'Finish one rule with } before starting the next.'); },
      () => { const gap = pick([8, 12, 16]); return mkArr('css', `Make .row a flex container: display flex, then a gap of ${gap}px, then justify-content center.`, ['.row {', 'display: flex;', `gap: ${gap}px;`, 'justify-content: center;', '}'], 'display: flex turns on flexbox. gap and justify-content then control the spacing and alignment.'); }
    ]
  },
  js: {
    1: [
      () => { const a = int(2, 9), b = int(2, 9); return mkArr('js', 'Create a, then create b, then print their sum.', [`let a = ${a};`, `let b = ${b};`, 'console.log(a + b);'], 'A variable must exist before you can use it.'); },
      () => { const n = pick(NAMES); return mkArr('js', 'Store a name, then print a greeting that uses it.', [`let name = "${n}";`, 'console.log("Hello, " + name);'], 'The variable is created first, so the next line can read it.'); }
    ],
    2: [
      () => { const n = int(3, 6); return mkArr('js', `Print the numbers 1 to ${n} with a for loop.`, [`for (let i = 1; i <= ${n}; i++) {`, 'console.log(i);', '}'], 'The loop header opens the block, the body runs inside, and } closes it.'); },
      () => { const n = int(3, 6); return mkArr('js', `Add up the numbers 1 to ${n} and print the total.`, ['let total = 0;', `for (let i = 1; i <= ${n}; i++) {`, 'total += i;', '}', 'console.log(total);'], 'Create the total before the loop, add inside it, print after it has finished.'); }
    ],
    3: [
      () => { const n = int(2, 9); return mkArr('js', `Define a function double that returns n * 2, then print double(${n}).`, ['function double(n) {', 'return n * 2;', '}', `console.log(double(${n}));`], 'Define the function first, then call it.'); },
      () => { const n = int(20, 90); return mkArr('js', `Store a score of ${n}. If it is at least 50 print "Pass", otherwise print "Fail".`, [`let score = ${n};`, 'if (score >= 50) {', 'console.log("Pass");', '} else {', 'console.log("Fail");', '}'], 'if opens a block, } else { switches to the other block, and the last } closes it.'); },
      () => { const a = int(1, 9), b = int(1, 9), c = int(1, 9); return mkArr('js', 'Add every number of the array together and print the sum.', [`let nums = [${a}, ${b}, ${c}];`, 'let sum = 0;', 'for (let n of nums) {', 'sum += n;', '}', 'console.log(sum);'], 'Set up the array and the sum, loop over the array, then print once the loop is done.'); }
    ]
  }
};

/* =====================================================================
   MORE VARIETY  (added in Build 1.1)
   Every template below tests a DIFFERENT idea, not the same idea reworded.
   ===================================================================== */
const VN = () => pick(['score', 'total', 'count', 'points', 'sum', 'result', 'value', 'amount']);
const J = a => a.map(x => JSON.stringify(x)).join(', ');

/* ---------- extra error wording for Bug Hunter ---------- */
Object.assign(E.html, { comment: 'The comment is written the wrong way', bracket: 'A > is missing at the end of a tag', id: 'Two elements share the same id', labelfor: 'The label does not point to its input', value: 'An attribute value is spelled wrong' });
Object.assign(E.css, { jscomment: 'The comment uses the wrong symbols', brace: 'An opening brace is missing', paren: 'A closing bracket is missing', comma: 'A comma is missing', calc: 'calc() needs spaces around + and -' });
Object.assign(E.js, { operator: 'An operator is missing between two values', noquote: 'Text is written without quotes', sep: 'The parts of a for loop are separated with semicolons', swapop: 'The operator is written the wrong way round', cond: 'Both sides of && need a full comparison', selector: 'The selector uses the wrong symbol', call: 'The function is never called because () is missing', index: 'The index is one position too high', redeclare: 'The same variable is declared twice with let' });

/* =====================================================================
   GUESS THE OUTPUT — JavaScript
   ===================================================================== */
GTO.js[1].push(
  () => { const v = VN(), a = int(2, 8), op = pick(['++', '--']); return jsq(`let ${v} = ${a};\n${v}${op};\n${v}${op};\nconsole.log(${v});`, `${op} changes the value by 1 every time it runs, and here it runs twice.`); },
  () => { const a = int(3, 12), b = rnd(3) ? int(3, 12) : a; return jsq(`let a = ${a};\nlet b = ${b};\nconsole.log(a > b);\nconsole.log(a === b);`, `a is ${a} and b is ${b}. > asks "is it bigger?" and === asks "is it exactly equal?".`, ['true\ntrue', 'false\nfalse', 'true\nfalse', 'false\ntrue']); },
  () => { const w = pick(['banana', 'keyboard', 'sunshine', 'pencil', 'rainbow', 'window']); return jsq(`let word = "${w}";\nconsole.log(word.length);\nconsole.log(word.toUpperCase());`, 'length counts the characters and toUpperCase() gives the word in capital letters.', [`${w.length}\n${w}`, `${w.length + 1}\n${w.toUpperCase()}`, `${w.length - 1}\n${w.toUpperCase()}`], pick(['What is shown in the console?', 'What gets printed, line by line?'])); },
  () => { const n = pick(NAMES), age = int(9, 40), city = pick(['Ipoh', 'Penang', 'Kuching', 'Melaka']); return jsq('let name = "' + n + '";\nlet age = ' + age + ';\nlet city = "' + city + '";\nconsole.log(`${name} lives in ${city} and is ${age}`);', 'Inside backticks, ${ } drops the value of a variable straight into the sentence.', ['${name} lives in ${city} and is ${age}', `${n} lives in ${city} and is ${age + 1}`]); },
  () => { const a = int(10, 40), b = int(3, 7); return jsq(`console.log(${a} % ${b});\nconsole.log(Math.floor(${a} / ${b}));`, `${a} % ${b} is the remainder after dividing. Math.floor rounds the division down.`, undefined, 'What are the two lines of output?'); },
  () => { const nums = sample([3, 8, 12, 5, 20, 7, 15, 1], 3); return jsq(`console.log(Math.max(${nums.join(', ')}));\nconsole.log(Math.min(${nums.join(', ')}));`, 'Math.max gives the biggest number and Math.min gives the smallest.'); }
);
GTO.js[2].push(
  () => { const f = sample(WORDS, 4), x = pick(WORDS.filter(w => !f.includes(w))); return jsq(`let list = [${J(f.slice(0, 3))}];\nlist.push("${x}");\nlist.pop();\nlist.shift();\nconsole.log(list.join(", "));\nconsole.log(list.length);`, `push adds to the end, pop removes the last, shift removes the first. Only the middle items are left.`); },
  () => { const w = pick(['javascript', 'keyboard', 'umbrella', 'notebook']), i = int(1, 4), j = int(5, 8); return jsq(`let text = "${w}";\nconsole.log(text.charAt(${i}));\nconsole.log(text.indexOf("${w[3]}"));\nconsole.log(text.slice(${i}, ${j}));`, 'charAt gives one letter (counting from 0). indexOf gives the position of the first match. slice(a, b) keeps from a up to, but not including, b.'); },
  () => { const r = int(2, 4), c = int(2, 4); return jsq(`let count = 0;\nfor (let r = 1; r <= ${r}; r++) {\n  for (let c = 1; c <= ${c}; c++) {\n    count++;\n  }\n}\nconsole.log(count);`, `The inner loop runs ${c} times for each of the ${r} outer rounds: ${r} × ${c}.`, undefined, 'How many times is count increased, so what is printed?'); },
  () => { const m = int(40, 98), t1 = pick([70, 80, 90]), t2 = pick([40, 50, 60]); return jsq(`let mark = ${m};\nlet grade;\n\nif (mark >= ${t1}) {\n  grade = "A";\n} else if (mark >= ${t2}) {\n  grade = "B";\n} else {\n  grade = "C";\n}\nconsole.log("Grade: " + grade);`, `JavaScript checks the conditions from the top and stops at the first true one. mark is ${m}.`, ['Grade: A', 'Grade: B', 'Grade: C', 'Grade: undefined']); },
  () => { const d = int(1, 3), brk = rnd(2), names = ['Mon', 'Tue', 'Wed']; let code = `let day = ${d};\nswitch (day) {\n`; names.forEach((c, i) => { code += `  case ${i + 1}:\n    console.log("${c}");\n` + (brk || i === 2 ? '    break;\n' : ''); }); code += '}';
    return jsq(code, brk ? 'break leaves the switch as soon as a case has run.' : 'Without break, the code keeps running into the next cases (this is called fall-through).', ['Mon', 'Tue', 'Wed', 'Mon\nTue', 'Tue\nWed', 'Mon\nTue\nWed']); },
  () => { const a = int(2, 9), b = int(2, 9), d = int(2, 9); return jsq(`function add(x, y = ${d}) {\n  return x + y;\n}\n\nconsole.log(add(${a}, ${b}));\nconsole.log(add(${a}));`, `When an argument is left out, the default value (${d}) is used for y.`); }
);
GTO.js[3].push(
  () => { const s = int(0, 5), st = int(2, 5); return jsq(`function makeCounter() {\n  let n = ${s};\n  return function () {\n    n += ${st};\n    return n;\n  };\n}\n\nlet next = makeCounter();\nconsole.log(next());\nconsole.log(next());\nconsole.log(next());`, 'The inner function remembers n between calls (a closure), so it keeps growing instead of restarting.', undefined, 'What is printed by the three calls?'); },
  () => { const n = int(3, 5); return jsq(`function fact(n) {\n  if (n <= 1) return 1;\n  return n * fact(n - 1);\n}\nconsole.log(fact(${n}));`, `fact calls itself with a smaller number until it reaches 1: ${Array.from({ length: n }, (_, i) => n - i).join(' × ')}.`); },
  () => { const nums = Array.from({ length: 4 }, () => int(1, 9)), init = pick([0, 10, 100]); return jsq(`let nums = [${nums.join(', ')}];\nlet total = nums.reduce((sum, n) => sum + n, ${init});\nconsole.log(total);`, `reduce starts at ${init} and adds each number in turn.`); },
  () => { const set = pick([[10, 9, 1, 100], [25, 3, 100, 8], [40, 5, 12, 200], [7, 30, 4, 21]]); const num = [...set].sort((a, b) => a - b).join(' '); return jsq(`let nums = [${set.join(', ')}];\nnums.sort();\nconsole.log(nums.join(" "));`, 'Without a compare function, sort() puts values in alphabetical (text) order, so "100" comes before "9".', [num, [...set].sort((a, b) => b - a).join(' '), set.join(' ')]); },
  () => { const pool = ['0', '"0"', '""', '[]', 'null', '"false"', 'NaN', '-1', 'undefined', '{}'], v = sample(pool, 4), code = `console.log(${v.map(x => `Boolean(${x})`).join(', ')});`, ans = runJS(code)[0].split(' '), wr = new Set(); let t = 0; while (wr.size < 3 && t++ < 50) { const w = ans.map(x => rnd(2) ? (x === 'true' ? 'false' : 'true') : x).join(' '); if (w !== ans.join(' ')) wr.add(w); }
    return jsq(code, 'Falsy values are false, 0, "", null, undefined and NaN. Everything else (even "0" and []) counts as true.', [...wr], 'What does this print? (true or false for each)'); },
  () => { const a = pick(['var', 'let']), b = pick(['var', 'let']), x = int(1, 9), y = int(1, 9); return jsq(`if (true) {\n  ${a} a = ${x};\n  ${b} b = ${y};\n}\nconsole.log(typeof a);\nconsole.log(typeof b);`, 'var ignores the { } block and stays available outside it. let only exists inside the block, so outside it is undefined.', ['number\nnumber', 'undefined\nundefined', 'number\nundefined', 'undefined\nnumber']); },
  () => { const a = int(2, 9), b = int(2, 9), c = int(2, 9), d = int(2, 9); return jsq(`console.log("${a}" * ${b});\nconsole.log("${a}" + ${b});\nconsole.log(Number("${c}") + ${d});`, '* turns the text into a number, but + joins text instead. Number() converts first, then it adds.'); }
);

/* =====================================================================
   GUESS THE OUTPUT — HTML
   ===================================================================== */
GTO.html[1].push(
  () => { const t = sample(['My Shop', 'Daily News', 'Fun Quiz', 'Home Page'], 1)[0], h = pick(['Welcome', 'Big Sale', 'Hello there']); return htq(`<html>\n  <head>\n    <title>${t}</title>\n  </head>\n  <body>\n    <h1>${h}</h1>\n  </body>\n</html>`, 'Which text appears on the page itself (not on the browser tab)?', h, [t, 'Both texts', 'Neither of them'], 'The <title> only shows on the browser tab. The visible page is what is inside <body>.'); },
  () => { const w = sample(['Apple', 'Mango', 'Grape', 'Lemon', 'Peach'], 4), lv = sample([1, 2, 3, 4, 5, 6], 4), big = lv.indexOf(Math.max(...lv)); return htq(w.map((x, i) => `<h${lv[i]}>${x}</h${lv[i]}>`).join('\n'), 'Which text is displayed the smallest?', w[big], w.filter((_, i) => i !== big), 'The bigger the number, the smaller the heading. <h6> is the smallest.'); },
  () => { const a = pick(['love', 'enjoy', 'need']), b = pick(['coffee', 'music', 'sleep']), c = b === 'music' ? 'books' : 'music', ask = rnd(2); return htq(`<p>I <em>${a}</em> ${b} and <strong>${c}</strong>.</p>`, ask ? 'Which word is shown in italics?' : 'Which word is shown in bold?', ask ? a : c, [ask ? c : a, 'Both words', 'Neither word'], '<em> is shown in italics and <strong> is shown in bold by default.'); },
  () => { const w = sample(['red', 'green', 'blue', 'pink', 'gold'], 3), nl = int(2, 3), parts = w.slice(0, nl + 1); return htq(`<p>${parts.join('<br>')}</p>`, 'How many lines of text does the visitor see?', parts.length, [parts.length + 1, parts.length - 1, 1], '<br> starts a new line, so n line breaks make n + 1 lines.'); }
);
GTO.html[2].push(
  () => { const n1 = int(2, 3), n2 = int(2, 3), w = sample(WORDS, n1 + n2), top = w.slice(0, n1), sub = w.slice(n1); const lines = ['<ul>']; top.forEach((x, i) => { if (i === 1) { lines.push(`  <li>${x}`, '    <ul>', ...sub.map(s => `      <li>${s}</li>`), '    </ul>', '  </li>'); } else lines.push(`  <li>${x}</li>`); }); lines.push('</ul>');
    return htq(lines.join('\n'), 'How many bullet points appear in total (including the sub-list)?', n1 + n2, [n1, n2, n1 + n2 + 1], 'Every <li> is one bullet. Count the ones in the sub-list too.'); },
  () => { const o = sample(['Small', 'Medium', 'Large', 'Huge'], 3), s = rnd(3); return htq(`<select>\n${o.map((x, i) => `  <option${i === s ? ' selected' : ''}>${x}</option>`).join('\n')}\n</select>`, 'Which option is showing when the page first loads?', o[s], o.filter((_, i) => i !== s), 'The selected attribute marks which option starts as the chosen one. Without it, the first would show.'); },
  () => { const v = pick(['Ana', 'hello@mail.com', 'Ipoh']), ph = pick(['Type here', 'Your name', 'Search']); return htq(`<input type="text" value="${v}" placeholder="${ph}">`, 'What text is inside the box?', v, [ph, 'Both texts', 'The box is empty'], 'placeholder only shows when the box is empty. A value fills the box.'); },
  () => { const w = sample(['A', 'B', 'C', 'D'], 4), kinds = shuffle(['show', 'hidden', 'dnone', 'red']).slice(0, 4), attr = { show: '', hidden: ' hidden', dnone: ' style="display:none"', red: ' style="color:red"' }, vis = w.filter((_, i) => kinds[i] === 'show' || kinds[i] === 'red');
    const fmt = a => a.join(' and '), wr = new Set(); let t = 0; while (wr.size < 3 && t++ < 60) { const s = w.filter(() => rnd(2)); if (s.length && fmt(s) !== fmt(vis)) wr.add(fmt(s)); } return htq(w.map((x, i) => `<p${attr[kinds[i]]}>${x}</p>`).join('\n'), 'Which paragraphs can the visitor see?', fmt(vis), [...wr], 'hidden and display:none both remove an element from view. Changing the colour does not hide it.'); }
);
GTO.html[3].push(
  () => { const tag = pick(['p', 'h1', 'div', 'ul']), what = { p: 'paragraphs', h1: 'main headings', div: 'boxes', ul: 'bullet lists' }[tag]; return htq(`<p>Use &lt;${tag}&gt; for ${what}.</p>`, 'What text does the visitor read?', `Use <${tag}> for ${what}.`, [`Use for ${what}.`, `Use &lt;${tag}&gt; for ${what}.`, `Use ${tag} for ${what}.`], '&lt; and &gt; are codes that display the characters < and > instead of starting a tag.'); },
  () => { const rev = rnd(2), s = int(3, 8); return rev ? htq('<ol reversed>\n  <li>One</li>\n  <li>Two</li>\n  <li>Three</li>\n</ol>', 'What number is shown next to "One"?', 3, [1, 0, 2], 'reversed makes the list count down, so the first item gets the highest number.') : htq(`<ol start="${s}">\n  <li>One</li>\n  <li>Two</li>\n  <li>Three</li>\n</ol>`, 'What number is shown next to "Three"?', s + 2, [3, s + 3, s + 1], `start="${s}" makes the first item number ${s}, so the third is ${s + 2}.`); },
  () => { const s = pick(['Read more', 'Show answer', 'Details']), p = pick(['Here are the secret details.', 'The answer is 42.', 'More info is hidden here.']); return htq(`<details>\n  <summary>${s}</summary>\n  <p>${p}</p>\n</details>`, 'The visitor has not clicked anything yet. What do they see?', s, [p, `${s} and ${p}`, 'Nothing at all'], '<details> starts closed. Only the <summary> shows until it is clicked.'); },
  () => { const c = int(2, 3), cells = a => a.map(x => `    <td>${x}</td>`).join('\n'); return htq(`<table>\n  <tr>\n    <td colspan="${c}">Title</td>\n  </tr>\n  <tr>\n${cells(Array.from({ length: c }, (_, i) => i + 1))}\n  </tr>\n</table>`, 'How many columns wide is this table?', c, [c + 1, c - 1, 1], `The second row has ${c} cells, and colspan="${c}" makes the title cell stretch across all of them.`); }
);

/* =====================================================================
   GUESS THE OUTPUT — CSS
   ===================================================================== */
GTO.css[1].push(
  () => { let a = int(14, 40), b = int(14, 40); if (a === b) b += 6; return csq(`/* <h1>Title</h1>\n   <p>Text</p> */\n\nh1 {\n  font-size: ${a}px;\n}\n\np {\n  font-size: ${b}px;\n}`, 'Which one is displayed bigger?', a > b ? 'The heading' : 'The paragraph', ['The heading', 'The paragraph', 'They are the same size', 'It cannot be told'].filter(x => x !== (a > b ? 'The heading' : 'The paragraph')), 'A bigger font-size number means bigger text, whatever the tag is.'); },
  () => { const tt = pick(['uppercase', 'lowercase', 'capitalize']), t = pick(['learn css today', 'Hello Big World', 'my first page']), res = { uppercase: t.toUpperCase(), lowercase: t.toLowerCase(), capitalize: t.replace(/\b\w/g, c => c.toUpperCase()) }[tt]; return csq(`/* <p>${t}</p> */\n\np {\n  text-transform: ${tt};\n}`, 'How is the text displayed?', res, Object.values({ uppercase: t.toUpperCase(), lowercase: t.toLowerCase(), capitalize: t.replace(/\b\w/g, c => c.toUpperCase()), none: t }), 'text-transform changes how letters are shown without changing the HTML itself.'); },
  () => { const al = pick(['left', 'center', 'right']), T = { left: 'On the left', center: 'In the centre', right: 'On the right' }; return csq(`/* <h2>Hello</h2> inside a wide box */\n\nh2 {\n  text-align: ${al};\n}`, 'Where does the heading sit inside the box?', T[al], [...Object.values(T), 'Spread out on both sides'], 'text-align moves text left, centre or right inside its container.'); },
  () => { const w = int(1, 6), st = pick(['solid', 'dashed', 'dotted']), c = pick(COLORS), mk = (w_, s_, c_) => `A ${w_}px ${s_} ${c_} line around the box`; return csq(`.box {\n  border: ${w}px ${st} ${c};\n}`, 'What does the border look like?', mk(w, st, c), [mk(w + 2, st, c), mk(w, pick(['solid', 'dashed', 'dotted'].filter(x => x !== st)), c), mk(w, st, pick(COLORS.filter(x => x !== c)))], 'The border shorthand is width, then style, then colour.'); },
  () => { const prop = pick(['visibility: hidden', 'display: none']), hid = prop.startsWith('vis'); const A = 'Two disappears and the space closes up', B = 'Two is invisible but its space stays empty'; return csq(`/* <p>One</p>\n   <p class="x">Two</p>\n   <p>Three</p> */\n\n.x {\n  ${prop};\n}`, 'What does the page look like?', hid ? B : A, [A, B, 'Two is shown in grey', 'Two moves to the end of the page'], 'visibility: hidden keeps the gap. display: none removes the element completely.'); }
);
GTO.css[2].push(
  () => { const p = pick([10, 16, 20, 24]), e = pick([1.5, 2, 0.5]); const r = p * e; return csq(`/* <div class="parent">\n     <p class="child">Hi</p>\n   </div> */\n\n.parent {\n  font-size: ${p}px;\n}\n\n.child {\n  font-size: ${e}em;\n}`, 'How big is the text in the child, in pixels?', `${r}px`, [`${e}px`, `${p}px`, `${p + e}px`], `1em equals the parent's font size, so ${e}em = ${e} × ${p}px = ${r}px.`); },
  () => { const W = pick([200, 300, 400, 500]), pc = pick([10, 25, 50, 75]); return csq(`.parent {\n  width: ${W}px;\n}\n\n.child {\n  width: ${pc}%;\n}`, 'How wide is the child on screen?', `${W * pc / 100}px`, [`${pc}px`, `${W}px`, `${W - pc}px`], `${pc}% means ${pc}% of the parent's width: ${W} × ${pc / 100} = ${W * pc / 100}px.`); },
  () => { const [c1, c2] = sample(COLORS, 2); return csq(`a {\n  color: ${c1};\n}\n\na:hover {\n  color: ${c2};\n}`, 'What colour is the link while the mouse is over it?', c2, [c1, ...sample(COLORS.filter(x => x !== c1 && x !== c2), 2), 'black'], ':hover only applies while the mouse pointer is on the element.'); },
  () => { const s = pick(['odd', 'even', 'first-child', 'last-child']), c = pick(COLORS), T = { odd: 'Items 1, 3 and 5', even: 'Items 2 and 4', 'first-child': 'Only the first item', 'last-child': 'Only the last item' }; const sel = s === 'odd' || s === 'even' ? `li:nth-child(${s})` : `li:${s}`; return csq(`/* a list with 5 items */\n\n${sel} {\n  color: ${c};\n}`, 'Which items are coloured?', T[s], [...Object.values(T), 'All five items'], 'nth-child(odd) picks 1, 3, 5. nth-child(even) picks 2, 4. first-child and last-child pick the ends.'); },
  () => { const o = pick([0, 0.5, 1]), T = { 0: 'Completely invisible, but it still takes up space', 0.5: 'Half see-through', 1: 'Fully solid' }; return csq(`.ghost {\n  opacity: ${o};\n}`, 'How visible is the element?', T[o], [...Object.values(T), 'Removed from the page'], 'opacity goes from 0 (see-through) to 1 (solid). It does not remove the element.'); }
);
GTO.css[3].push(
  () => { const jc = pick(['flex-start', 'center', 'flex-end', 'space-between']), T = { 'flex-start': 'Bunched at the start (left)', center: 'Bunched in the middle', 'flex-end': 'Bunched at the end (right)', 'space-between': 'Spread out: first at the left edge, last at the right edge' }; return csq(`/* <div class="row"> holds three small items */\n\n.row {\n  display: flex;\n  justify-content: ${jc};\n}`, 'Where do the items sit along the row?', T[jc], Object.values(T), 'justify-content decides how flex items are placed along the main (row) direction.'); },
  () => { const za = int(1, 9), zb = int(10, 20), top = rnd(2); const [a, b] = top ? [zb, za] : [za, zb]; return csq(`/* the two boxes overlap */\n\n.a {\n  position: absolute;\n  z-index: ${a};\n}\n\n.b {\n  position: absolute;\n  z-index: ${b};\n}`, 'Which box is drawn on top?', a > b ? 'Box A' : 'Box B', ['Box A', 'Box B', 'Neither: they cannot overlap', 'They mix together'], 'The higher z-index is drawn in front.'); },
  () => { const W = pick([300, 400, 500]), m = pick([20, 40, 60]); return csq(`.parent {\n  width: ${W}px;\n}\n\n.child {\n  width: calc(100% - ${m}px);\n}`, 'How wide is the child?', `${W - m}px`, [`${W + m}px`, `${m}px`, `${W}px`], `100% of ${W}px is ${W}px, minus ${m}px leaves ${W - m}px.`); },
  () => { const r = pick([10, 16, 20]), k = pick([2, 2.5, 3]); return csq(`html {\n  font-size: ${r}px;\n}\n\nh1 {\n  font-size: ${k}rem;\n}`, 'How big is the h1 text in pixels?', `${r * k}px`, [`${k}px`, `${r + k}px`, `${r}px`], `1rem equals the font size of the html element (${r}px), so ${k}rem = ${r * k}px.`); },
  () => { const child = rnd(2); return csq(`/* <div>\n     <p>One</p>\n     <section>\n       <p>Two</p>\n     </section>\n   </div> */\n\ndiv ${child ? '> ' : ''}p {\n  color: red;\n}`, 'Which paragraphs turn red?', child ? 'Only One' : 'One and Two', ['Only One', 'Only Two', 'One and Two', 'Neither'].filter(x => x !== (child ? 'Only One' : 'One and Two')), child ? '> means a direct child only. "Two" is inside <section>, so it is not a direct child of div.' : 'A space means any descendant, however deep. Both paragraphs are inside the div.'); },
  () => { const c = int(2, 4), n = int(5, 11), rows = Math.ceil(n / c); return csq(`/* the grid holds ${n} items */\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(${c}, 1fr);\n}`, 'How many rows does the grid need?', rows, [n, c, rows + 1, rows - 1].filter(x => x > 0 && x !== rows), `${n} items split into ${c} columns need ${n} ÷ ${c} = ${(n / c).toFixed(1)}, rounded up to ${rows} rows.`); }
);

/* =====================================================================
   BUG HUNTER — HTML
   ===================================================================== */
BUG.html[1].push(
  () => { const T = pick([['paragraph', 'p'], ['bold', 'b'], ['italic', 'i'], ['heading', 'h1']]), t = pick(['Hello world', 'Nice day', 'Good news']); return mkBug({ lang: 'html', title: 'Fix the tag name', lines: ['<body>', `  <${T[0]}>${t}</${T[0]}>`, '</body>'], bad: 1, fixed: `  <${T[1]}>${t}</${T[1]}>`, fixWrong: [`  <${T[0]}>${t}</${T[1]}>`, `  <${T[1]}>${t}</${T[0]}>`], err: E.html.tag, why: `HTML only knows its own tag names. There is no <${T[0]}> tag, the real one is <${T[1]}>.`, hint: 'Is that really the name of an HTML tag?' }); },
  () => { const c = pick(['remember to add a photo', 'change this later', 'menu goes here']), t = pick(['Welcome', 'My Blog', 'Contact']); return mkBug({ lang: 'html', title: 'Fix the comment', lines: ['<body>', `  <!- ${c} ->`, `  <h1>${t}</h1>`, '</body>'], bad: 1, fixed: `  <!-- ${c} -->`, fixWrong: [`  <!-- ${c} ->`, `  </-- ${c} -->`], err: E.html.comment, why: 'An HTML comment starts with <!-- and ends with -->. Anything else is shown as normal text.', hint: 'Count the dashes at the start and at the end of the comment.' }); },
  () => { const P = pick([['div', 'span'], ['p', 'div'], ['h2', 'p']]), t = pick(['Hello', 'Good job', 'Welcome back']); return mkBug({ lang: 'html', title: 'Fix the closing tag', lines: ['<body>', `  <${P[0]}>${t}</${P[1]}>`, '</body>'], bad: 1, fixed: `  <${P[0]}>${t}</${P[0]}>`, fixWrong: [`  <${P[0]}>${t}<${P[0]}>`, `  <${P[1]}>${t}</${P[0]}>`], err: E.html.mismatch, why: `<${P[0]}> must be closed with </${P[0]}>, not </${P[1]}>.`, hint: 'Do the opening and closing tag names match?' }); }
);
BUG.html[2].push(
  () => { const f = pick(['photo', 'cat', 'logo']), alt = pick(['A photo', 'My cat', 'Our logo']); return mkBug({ lang: 'html', title: 'Fix the image tag', lines: ['<body>', `  <img src="${f}.png" alt="${alt}"`, '</body>'], bad: 1, fixed: `  <img src="${f}.png" alt="${alt}">`, fixWrong: [`  <img src="${f}.png" alt="${alt}"/`, `  <img src="${f}.png" alt="${alt}">></img>`], err: E.html.bracket, why: 'Every tag has to end with >. Without it, the browser keeps reading the next line as part of the tag.', hint: 'Look at the very end of the img line.' }); },
  () => { const [a, b, c] = sample(['Hello', 'About us', 'Our team', 'News'], 3); return mkBug({ lang: 'html', title: 'Fix the ids', lines: [`<h1 id="title">${a}</h1>`, `<p id="intro">${b}</p>`, `<p id="title">${c}</p>`], bad: 2, fixed: `<p id="note">${c}</p>`, fixWrong: [`<p id="title" id="note">${c}</p>`, `<p id="">${c}</p>`], err: E.html.id, why: 'An id must be unique. Two elements with id="title" confuse CSS and JavaScript.', hint: 'Compare the id values on each line.' }); },
  () => { const P = pick([['email', 'mail', 'Your email'], ['name', 'username', 'Your name'], ['pass', 'password', 'Password']]); return mkBug({ lang: 'html', title: 'Fix the label', lines: [`<label for="${P[0]}">${P[2]}</label>`, `<input type="text" id="${P[1]}">`], bad: 0, fixed: `<label for="${P[1]}">${P[2]}</label>`, fixWrong: [`<label id="${P[1]}">${P[2]}</label>`, `<label for="${P[1][0].toUpperCase() + P[1].slice(1)}">${P[2]}</label>`], err: E.html.labelfor, why: "A label's for value must match the id of its input exactly, so clicking the label can focus the box.", hint: 'Compare for="..." with the id of the input.' }); }
);
BUG.html[3].push(
  () => { const T = pick([['checkbok', 'checkbox'], ['pasword', 'password'], ['emial', 'email']]); return mkBug({ lang: 'html', title: 'Fix the input type', lines: ['<form>', `  <input type="${T[0]}" name="field">`, '</form>'], bad: 1, fixed: `  <input type="${T[1]}" name="field">`, fixWrong: [`  <input type="${T[1]}s" name="field">`, `  <input type="${T[0]}" name="${T[1]}">`], err: E.html.value, why: `type only accepts certain words. "${T[0]}" is not one of them, the real one is "${T[1]}".`, hint: 'Read the value of type very carefully.' }); },
  () => { const T = pick([['h7', 'h6'], ['h0', 'h1'], ['h9', 'h6']]), t = pick(['Small print', 'Footnote', 'Credits']); return mkBug({ lang: 'html', title: 'Fix the heading tag', lines: ['<body>', `  <${T[0]}>${t}</${T[0]}>`, '</body>'], bad: 1, fixed: `  <${T[1]}>${t}</${T[1]}>`, fixWrong: [`  <${T[0]}>${t}</${T[1]}>`, `  <${T[1]}>${t}</${T[0]}>`], err: E.html.tag, why: 'HTML only has headings h1 to h6. Any other number is not a real tag.', hint: 'How many heading levels does HTML have?' }); },
  () => { const L = pick([['ul', 'ol'], ['ol', 'ul']]), w = sample(WORDS, 2); return mkBug({ lang: 'html', title: 'Fix the end of the list', lines: [`<${L[0]}>`, `  <li>${w[0]}</li>`, `  <li>${w[1]}</li>`, `</${L[1]}>`], bad: 3, fixed: `</${L[0]}>`, fixWrong: [`<${L[0]}>`, `</${L[1]}`], err: E.html.mismatch, why: `The list was opened with <${L[0]}>, so it must be closed with </${L[0]}>.`, hint: 'Which kind of list was opened at the top?' }); }
);

/* =====================================================================
   BUG HUNTER — CSS
   ===================================================================== */
BUG.css[1].push(
  () => { const t = pick(['make the text big', 'main colour', 'spacing']); return mkBug({ lang: 'css', title: 'Fix the comment', lines: ['p {', `  // ${t}`, '  font-size: 24px;', '}'], bad: 1, fixed: `  /* ${t} */`, fixWrong: [`  # ${t}`, `  <!-- ${t} -->`], err: E.css.jscomment, why: 'CSS comments are written between /* and */. The // style does not exist in CSS.', hint: 'How does CSS write a comment?' }); },
  () => { const c = pick(COLORS); return mkBug({ lang: 'css', title: 'Fix the opening', lines: ['p', `  color: ${c};`, '  font-size: 18px;', '}'], bad: 0, fixed: 'p {', fixWrong: ['p (', 'p ['], err: E.css.brace, why: 'A rule needs { after the selector to start the list of declarations.', hint: 'Compare the first line with the last line.' }); },
  () => { const n = pick(['note', 'intro', 'warning']), c = pick(COLORS); return mkBug({ lang: 'css', title: 'Fix the selector', lines: [`/* <p class="${n}">Hello</p> */`, `${n} {`, `  color: ${c};`, '}'], bad: 1, fixed: `.${n} {`, fixWrong: [`#${n} {`, `*${n} {`], err: E.css.selector, why: 'A class selector starts with a dot. Without it, CSS looks for a tag called ' + n + '.', hint: 'What goes in front of a class name?' }); }
);
BUG.css[2].push(
  () => { const f = pick(['photo.jpg', 'banner.png', 'bg.svg']); return mkBug({ lang: 'css', title: 'Fix the image link', lines: ['.hero {', `  background-image: url(${f};`, '  height: 200px;', '}'], bad: 1, fixed: `  background-image: url(${f});`, fixWrong: [`  background-image: url(${f};);`, `  background-image: url[${f}];`], err: E.css.paren, why: 'url( needs a matching ) at the end.', hint: 'Count the ( and ) on the background line.' }); },
  () => { const w = pick([480, 600, 768]); return mkBug({ lang: 'css', title: 'Fix the media query', lines: [`@media (max-width ${w}px) {`, '  .menu {', '    display: none;', '  }', '}'], bad: 0, fixed: `@media (max-width: ${w}px) {`, fixWrong: [`@media (max-width = ${w}px) {`, `@media [max-width: ${w}px] {`], err: E.css.colon, why: 'A media feature is written like a declaration: name, colon, value.', hint: 'What separates max-width from its value?' }); },
  () => { const c = pick(COLORS); return mkBug({ lang: 'css', title: 'Fix the important flag', lines: ['p {', `  color: ${c} !imporant;`, '}'], bad: 1, fixed: `  color: ${c} !important;`, fixWrong: [`  color: ${c} important!;`, `  color: ${c} !impotant;`], err: E.css.spell, why: 'The keyword is !important. A misspelled one is ignored.', hint: 'Check the spelling after the exclamation mark.' }); },
  () => mkBug({ lang: 'css', title: 'Fix the stacking order', lines: ['.popup {', '  position: absolute;', '  z-index: top;', '}'], bad: 2, fixed: '  z-index: 10;', fixWrong: ['  z-index: 10px;', '  z-index: "10";'], err: E.css.value, why: 'z-index only accepts whole numbers, with no unit and no quotes.', hint: 'What kind of value does z-index take?' })
);
BUG.css[3].push(
  () => { const c = int(2, 4); return mkBug({ lang: 'css', title: 'Fix the grid', lines: ['.grid {', '  display: grid;', `  grid-template-columns: repeat(${c} 1fr);`, '}'], bad: 2, fixed: `  grid-template-columns: repeat(${c}, 1fr);`, fixWrong: [`  grid-template-columns: repeat[${c}, 1fr];`, `  grid-template-columns: repeat(${c}; 1fr);`], err: E.css.comma, why: 'The two arguments of repeat() are separated with a comma.', hint: 'What separates the 2 arguments inside repeat( )?' }); },
  () => { const m = pick([20, 40, 60]); return mkBug({ lang: 'css', title: 'Fix the calculation', lines: ['.box {', `  width: calc(100%-${m}px);`, '}'], bad: 1, fixed: `  width: calc(100% - ${m}px);`, fixWrong: [`  width: calc(100% -${m}px);`, `  width: calc(100% - ${m});`], err: E.css.calc, why: 'Inside calc(), + and - need a space on both sides.', hint: 'Look at the spaces around the minus sign.' }); },
  () => { const T = pick([['flex-direction', 'horizontal', 'row'], ['align-items', 'middle', 'center'], ['flex-wrap', 'multiple', 'wrap'], ['text-decoration', 'underlined', 'underline'], ['cursor', 'hand', 'pointer']]); return mkBug({ lang: 'css', title: 'Fix the keyword', lines: ['.item {', '  display: flex;', `  ${T[0]}: ${T[1]};`, '}'], bad: 2, fixed: `  ${T[0]}: ${T[2]};`, fixWrong: [`  ${T[0]}: "${T[2]}";`, `  ${T[0]}: ${T[1]}px;`], err: E.css.value, why: `${T[1]} is not a keyword that ${T[0]} understands. The right one is ${T[2]}.`, hint: 'The property is right. Is the keyword?' }); },
  () => mkBug({ lang: 'css', title: 'Fix the animation', lines: ['@keyframes fade {', '  fom { opacity: 0; }', '  to { opacity: 1; }', '}'], bad: 1, fixed: '  from { opacity: 0; }', fixWrong: ['  form { opacity: 0; }', '  from: { opacity: 0; }'], err: E.css.spell, why: 'The starting keyframe is called from.', hint: 'Read the first keyframe name slowly.' })
);

/* =====================================================================
   BUG HUNTER — JavaScript
   ===================================================================== */
BUG.js[1].push(
  () => { const n = pick(NAMES); return mkBug({ lang: 'js', title: 'Fix the message', lines: [`let name = "${n}";`, 'console.log("Hello, " name);'], bad: 1, fixed: 'console.log("Hello, " + name);', fixWrong: ['console.log("Hello, " & name);', 'console.log("Hello, " . name);'], err: E.js.operator, why: 'Two pieces of text need an operator between them. + joins them together.', hint: 'What joins "Hello, " and name?' }); },
  () => { const t = int(15, 38); return mkBug({ lang: 'js', title: 'Fix the weather check', lines: [`let temp = ${t};`, 'if (temp > 30) {', '  console.log("Hot");', '} elseif (temp > 20) {', '  console.log("Warm");', '}'], bad: 3, fixed: '} else if (temp > 20) {', fixWrong: ['} else (temp > 20) {', '} elsif (temp > 20) {'], err: E.js.name, why: 'In JavaScript it is two words: else if.', hint: 'Look at how else if is written.' }); },
  () => { const c = pick(['Ipoh', 'Tokyo', 'Lima']); return mkBug({ lang: 'js', title: 'Fix the city', lines: [`let city = ${c};`, 'console.log(city);'], bad: 0, fixed: `let city = "${c}";`, fixWrong: [`let city = '${c};`, `let city = ("${c}";`], err: E.js.noquote, why: `Without quotes, JavaScript thinks ${c} is the name of a variable. Text must be wrapped in quotes.`, hint: 'Is the value a number, a variable, or text?' }); }
);
BUG.js[2].push(
  () => { const it = sample(WORDS, 3); return mkBug({ lang: 'js', title: 'Fix the length', lines: [`let items = [${J(it)}];`, 'console.log(items.lenght);'], bad: 1, fixed: 'console.log(items.length);', fixWrong: ['console.log(items.length());', 'console.log(item.length);'], err: E.js.name, why: 'The property is spelled length (g before t).', hint: 'Spell the property out loud.' }); },
  () => { const n = int(3, 6); return mkBug({ lang: 'js', title: 'Fix the loop header', lines: [`for (let i = 0, i < ${n}, i++) {`, '  console.log(i);', '}'], bad: 0, fixed: `for (let i = 0; i < ${n}; i++) {`, fixWrong: [`for (let i = 0; i < ${n}, i++) {`, `for (let i = 0 i < ${n} i++) {`], err: E.js.sep, why: 'A for loop has three parts, separated by semicolons.', hint: 'Which symbol separates the parts of a for loop?' }); },
  () => { const n = int(3, 6); return mkBug({ lang: 'js', title: 'Fix the total', lines: ['let total = 0;', `for (let i = 1; i <= ${n}; i++) {`, '  total =+ i;', '}', 'console.log(total);'], bad: 2, fixed: '  total += i;', fixWrong: ['  total + i;', '  total =- i;'], err: E.js.swapop, why: '+= adds to the variable. =+ just sets it to positive i each time.', hint: 'Which way round is the add-and-store operator?' }); },
  () => { const a = int(13, 18); return mkBug({ lang: 'js', title: 'Fix the age check', lines: [`let age = ${a};`, 'if (age > 12 && < 20) {', '  console.log("teen");', '}'], bad: 1, fixed: 'if (age > 12 && age < 20) {', fixWrong: ['if (age > 12 && age 20) {', 'if (age > 12 || < 20) {'], err: E.js.cond, why: 'Each side of && is its own full comparison, so age has to be written again.', hint: 'Is "< 20" a complete test on its own?' }); },
  () => { const c = pick(['play', 'start', 'go']); return mkBug({ lang: 'js', title: 'Fix the selector', lines: [`// HTML: <button class="${c}">Go</button>`, `let btn = document.querySelector("#${c}");`, 'btn.textContent = "Clicked";'], bad: 1, fixed: `let btn = document.querySelector(".${c}");`, fixWrong: [`let btn = document.querySelector("${c}");`, `let btn = document.querySelector("*${c}");`], err: E.js.selector, why: 'querySelector uses CSS selectors: a dot for a class and # for an id.', hint: 'Does the HTML use a class or an id?' }); }
);
BUG.js[3].push(
  () => { const m = pick(['Hello!', 'Welcome', 'Done']); return mkBug({ lang: 'js', title: 'Fix the call', lines: ['function greet() {', `  console.log("${m}");`, '}', 'greet;'], bad: 3, fixed: 'greet();', fixWrong: ['greet{};', 'greet[];'], err: E.js.call, why: 'Writing the name only points at the function. The ( ) actually runs it.', hint: 'What makes a function run?' }); },
  () => { const c = sample(COLORS, 3); return mkBug({ lang: 'js', title: 'Fix the last item', lines: [`let colors = [${J(c)}];`, 'let last = colors[colors.length];', 'console.log(last);'], bad: 1, fixed: 'let last = colors[colors.length - 1];', fixWrong: ['let last = colors[colors.length + 1];', 'let last = colors[colors.length - 2];'], err: E.js.index, why: 'An array of 3 has indexes 0, 1 and 2. The last index is length - 1.', hint: 'If there are 3 items, what is the last index?' }); },
  () => { const x = int(2, 9), y = int(2, 9); return mkBug({ lang: 'js', title: 'Fix the sum', lines: [`let a = "${x}";`, `let b = "${y}";`, `console.log(a + b); // we want ${x + y}`], bad: 2, fixed: 'console.log(Number(a) + Number(b));', fixWrong: ['console.log(String(a) + String(b));', 'console.log(a + b + 0);'], err: E.js.type, why: 'a and b are text, so + joins them. Number() turns them into numbers first.', hint: 'Are a and b numbers or text?' }); },
  () => { const s = int(1, 5); return mkBug({ lang: 'js', title: 'Fix the variable', lines: [`let score = ${s};`, 'let score = score + 10;', 'console.log(score);'], bad: 1, fixed: 'score = score + 10;', fixWrong: ['const score = score + 10;', 'let score; = score + 10;'], err: E.js.redeclare, why: 'let can only declare a name once. To change it later, leave out let.', hint: 'Does score need to be declared again?' }); }
);

/* =====================================================================
   CODE ARRANGEMENT
   ===================================================================== */
ARR.html[1].push(
  () => { const t = pick(['My Pet', 'Our Trip', 'Fun Facts']), f = pick(['cat', 'dog', 'sun']), alt = pick(['A cute pet', 'Happy day', 'Bright sun']); return mkArr('html', `In the body, show the heading "${t}" and then the picture ${f}.png with the alt text "${alt}".`, ['<body>', `<h1>${t}</h1>`, `<img src="${f}.png" alt="${alt}">`, '</body>'], 'Elements appear in the order they are written, and everything visible lives inside body.'); },
  () => { const t = pick(['Start here', 'Quick links']), u = pick(['home', 'menu', 'about']), tx = pick(['Go home', 'See the menu', 'About us']); return mkArr('html', `In the body, add the heading "${t}" and then a link to ${u}.html with the text "${tx}".`, ['<body>', `<h2>${t}</h2>`, `<a href="${u}.html">${tx}</a>`, '</body>'], 'A link is an <a> element. href holds the address and the text between the tags is clickable.'); },
  () => { const [a, b] = sample(['Morning', 'Noon', 'Evening', 'Night'], 2); return mkArr('html', `Show the paragraph "${a}", then a horizontal line, then the paragraph "${b}".`, ['<body>', `<p>${a}</p>`, '<hr>', `<p>${b}</p>`, '</body>'], '<hr> draws a horizontal line. It sits between the two paragraphs, in the order you write it.'); },
  () => { const [a, b] = sample(['Hello', 'Welcome', 'Good day'], 2), c = pick(['Enjoy your stay.', 'See you soon.']); return mkArr('html', `Inside the body, show the heading "${a}" and then two paragraphs: "${b}" and "${c}".`, ['<body>', `<h1>${a}</h1>`, `<p>${b}</p>`, `<p>${c}</p>`, '</body>'], 'Each block element goes on its own and appears in order.'); }
);
ARR.html[2].push(
  () => { const t = pick(['My Site', 'Study Notes', 'Recipes']), h = pick(['Welcome', 'Hello there', 'Start']); return mkArr('html', `Build a full page: put the tab title "${t}" in the head, then show the heading "${h}" in the body.`, ['<html>', '<head>', `<title>${t}</title>`, '</head>', '<body>', `<h1>${h}</h1>`, '</body>', '</html>'], 'head holds information about the page (like the title) and body holds what people see.'); },
  () => { const p = sample(['Home', 'Menu', 'About', 'Contact', 'Shop'], 3); return mkArr('html', `Make a menu list with three links in this order: ${p.join(', ')} (each links to its lowercase name .html).`, ['<ul>', ...p.map(x => `<li><a href="${x.toLowerCase()}.html">${x}</a></li>`), '</ul>'], 'Each link sits inside its own <li>, and the <ul> wraps them all.'); },
  () => { const l = pick(['Your name', 'Your email', 'Search']), b = pick(['Send', 'Go', 'Submit']); return mkArr('html', `Build a form with the label "${l}", then a text box, then a button "${b}".`, ['<form>', `<label>${l}</label>`, '<input type="text">', `<button>${b}</button>`, '</form>'], 'Everything in a form sits between <form> and </form>.'); },
  () => { const t = pick(['How to make tea', 'Study steps']), s = sample(['Boil water', 'Add the leaves', 'Wait', 'Pour', 'Enjoy'], 3); return mkArr('html', `Show the heading "${t}" and then a numbered list with these steps in order: ${s.join(', ')}.`, [`<h2>${t}</h2>`, '<ol>', ...s.map(x => `<li>${x}</li>`), '</ol>'], 'An ordered list <ol> numbers its <li> items automatically.'); }
);
ARR.html[3].push(
  () => { const [a, b, c, d] = sample(['Name', 'Age', 'Ana', '20', 'Ben', '22', 'Item', 'Price'], 4); return mkArr('html', `Build a table: the first row has the header cells ${a} and ${b}, the second row has the normal cells ${c} and ${d}.`, ['<table>', '<tr>', `<th>${a}</th>`, `<th>${b}</th>`, '</tr>', '<tr>', `<td>${c}</td>`, `<td>${d}</td>`, '</tr>', '</table>'], '<th> is a header cell and <td> is a normal cell. Both sit inside a row <tr>.'); },
  () => { const [a, b] = sample(WORDS, 2); return mkArr('html', `Make a bullet "${a}" that has its own sub-list with one bullet "${b}".`, ['<ul>', `<li>${a}`, '<ul>', `<li>${b}</li>`, '</ul>', '</li>', '</ul>'], 'A sub-list lives inside the <li> of its parent item, and is closed before that <li> closes.'); },
  () => { const o = sample(['Small', 'Medium', 'Large'], 2); return mkArr('html', `Build a form with a drop-down that has the options ${o[0]} then ${o[1]}, followed by a button "Send".`, ['<form>', '<select>', `<option>${o[0]}</option>`, `<option>${o[1]}</option>`, '</select>', '<button>Send</button>', '</form>'], 'The options sit inside <select>, and the select and button sit inside <form>.'); },
  () => { const t = pick(['My Blog', 'Daily Notes']), p = pick(['Welcome to my page.', 'Thanks for visiting.']); return mkArr('html', `In the body, build a header with the heading "${t}", followed by a main area with the paragraph "${p}".`, ['<body>', '<header>', `<h1>${t}</h1>`, '</header>', '<main>', `<p>${p}</p>`, '</main>', '</body>'], 'header and main are page sections. Each one is opened and closed before the next begins.'); }
);
ARR.css[1].push(
  () => { const cm = pick(['paragraph colour', 'text style', 'main text']), c = pick(COLORS); return mkArr('css', `Write the comment "${cm}" first, then give every paragraph the colour ${c}.`, [`/* ${cm} */`, 'p {', `color: ${c};`, '}'], 'A comment is wrapped in /* */. It does not change how the page looks.'); },
  () => { const w = int(1, 4), c = pick(COLORS), p = pick([8, 12, 16]); return mkArr('css', `Style .box: a ${w}px solid ${c} border first, then padding of ${p}px.`, ['.box {', `border: ${w}px solid ${c};`, `padding: ${p}px;`, '}'], 'Declarations go between the braces, each ending with a semicolon.'); },
  () => { const ff = pick(['Arial, sans-serif', 'Georgia, serif', 'monospace']), s = pick([16, 18, 20]); return mkArr('css', `Style the body: set the font-family to ${ff}, then the font-size to ${s}px.`, ['body {', `font-family: ${ff};`, `font-size: ${s}px;`, '}'], 'Selector, opening brace, declarations, closing brace.'); },
  () => { const c = pick(COLORS); return mkArr('css', `Style every link: colour ${c} first, then remove the underline.`, ['a {', `color: ${c};`, 'text-decoration: none;', '}'], 'text-decoration: none removes the underline from links.'); }
);
ARR.css[2].push(
  () => { const [a, b] = sample(COLORS, 2); return mkArr('css', `Write two rules: links are ${a}, then links turn ${b} when hovered (normal rule first).`, ['a {', `color: ${a};`, '}', 'a:hover {', `color: ${b};`, '}'], ':hover is a state of the same element. It comes after the normal rule.'); },
  () => { const w = pick([480, 600, 768]); return mkArr('css', `Write a media query for screens up to ${w}px wide that hides the .menu.`, [`@media (max-width: ${w}px) {`, '.menu {', 'display: none;', '}', '}'], 'The inner rule closes first, then the media query closes. There are two closing braces.'); },
  () => mkArr('css', 'Make .wrapper a flex container: display flex, then centre horizontally, then centre vertically.', ['.wrapper {', 'display: flex;', 'justify-content: center;', 'align-items: center;', '}'], 'display: flex first, then justify-content (horizontal) and align-items (vertical).'),
  () => { const c = pick(COLORS), r = pick([4, 8, 12]); return mkArr('css', `Style .btn: background ${c}, then white text, then rounded corners of ${r}px, then a pointer cursor.`, ['.btn {', `background: ${c};`, 'color: white;', `border-radius: ${r}px;`, 'cursor: pointer;', '}'], 'Follow the order the task lists the declarations.'); }
);
ARR.css[3].push(
  () => { const c = int(2, 4), g = pick([8, 12, 16]); return mkArr('css', `Make .gallery a grid with ${c} equal columns (repeat(${c}, 1fr)) and a gap of ${g}px. Display first.`, ['.gallery {', 'display: grid;', `grid-template-columns: repeat(${c}, 1fr);`, `gap: ${g}px;`, '}'], 'display: grid turns the grid on, then the columns and gap shape it.'); },
  () => mkArr('css', 'Write a fade animation: @keyframes fade going from opacity 0 to 1, then apply it to .box for 1s.', ['@keyframes fade {', 'from { opacity: 0; }', 'to { opacity: 1; }', '}', '.box {', 'animation: fade 1s;', '}'], 'Define the keyframes first, then use them by name.'),
  () => { const c = pick(COLORS); return mkArr('css', `Create a CSS variable --main with the value ${c} on :root, then use it as the background of .btn.`, [':root {', `--main: ${c};`, '}', '.btn {', 'background: var(--main);', '}'], 'Variables are defined on :root and read with var(--name).'); },
  () => mkArr('css', 'Place a badge in the top-right corner: .parent is position relative, then .badge is absolute with top 0 and right 0.', ['.parent {', 'position: relative;', '}', '.badge {', 'position: absolute;', 'top: 0;', 'right: 0;', '}'], 'An absolute child is placed relative to the nearest positioned parent.')
);
ARR.js[1].push(
  () => { const w = int(2, 9), h = int(2, 9); return mkArr('js', 'Create width, then height, then calculate the area and print it.', [`let width = ${w};`, `let height = ${h};`, 'let area = width * height;', 'console.log(area);'], 'Every variable is created before it is used.'); },
  () => { const n = pick(NAMES); return mkArr('js', 'Store a name as a const, build a greeting from it, then print the greeting.', [`const name = "${n}";`, 'const greeting = "Hi " + name;', 'console.log(greeting);'], 'The greeting needs name, so name must come first.'); },
  () => { const n = int(11, 20); return mkArr('js', `Store ${n}, and print "big" only if it is more than 10.`, [`let n = ${n};`, 'if (n > 10) {', 'console.log("big");', '}'], 'The if line opens the block and } closes it.'); },
  () => mkArr('js', 'Start a counter at 0, increase it twice, then print it.', ['let count = 0;', 'count++;', 'count++;', 'console.log(count);'], 'Create it, change it, then print it.')
);
ARR.js[2].push(
  () => { const n = pick(NAMES); return mkArr('js', `Define a function greet that prints "Hi " plus a name, then call it with "${n}".`, ['function greet(name) {', 'console.log("Hi " + name);', '}', `greet("${n}");`], 'A function must be defined before it is called.'); },
  () => mkArr('js', 'Create an empty array, push "a", push "b", then print how many items there are.', ['let list = [];', 'list.push("a");', 'list.push("b");', 'console.log(list.length);'], 'Create the array first, add the items, then read the length.'),
  () => { const n = int(3, 5); return mkArr('js', `Count down from ${n} with a while loop, printing the number and then decreasing it.`, [`let n = ${n};`, 'while (n > 0) {', 'console.log(n);', 'n--;', '}'], 'Print first, then change n, all inside the loop.'); },
  () => { const f = sample(WORDS, 3); return mkArr('js', 'Make an array of fruits and print each one using for...of.', [`let fruits = [${J(f)}];`, 'for (let f of fruits) {', 'console.log(f);', '}'], 'The array has to exist before the loop that reads it.'); }
);
ARR.js[3].push(
  () => { const a = int(2, 9), b = int(2, 9); return mkArr('js', `Define add(a, b) that returns the sum, store add(${a}, ${b}) in result, then print result.`, ['function add(a, b) {', 'return a + b;', '}', `let result = add(${a}, ${b});`, 'console.log(result);'], 'Define the function, call it into a variable, then print the variable.'); },
  () => { const t = int(2, 6), n = Array.from({ length: 5 }, () => int(1, 9)); return mkArr('js', `Make an array of numbers, keep only those bigger than ${t} in "big", then print how many there are.`, [`let nums = [${n.join(', ')}];`, `let big = nums.filter(n => n > ${t});`, 'console.log(big.length);'], 'filter needs the array first, and the result is used last.'); },
  () => mkArr('js', 'Try to parse bad JSON text; if it fails, print "Invalid".', ['let text = "{bad";', 'try {', 'JSON.parse(text);', '} catch (e) {', 'console.log("Invalid");', '}'], 'try holds the risky code. catch runs only if it fails.'),
  () => mkArr('js', 'When the button is clicked, print "Clicked". Find the button first.', ['let btn = document.querySelector("button");', 'btn.addEventListener("click", () => {', 'console.log("Clicked");', '});'], 'Find the element first, then attach the listener to it.'),
  () => { const n = int(30, 95); return mkArr('js', `Store a score of ${n}, then print "A" if it is 80 or more, "B" if 50 or more, otherwise "C".`, [`let score = ${n};`, 'if (score >= 80) {', 'console.log("A");', '} else if (score >= 50) {', 'console.log("B");', '} else {', 'console.log("C");', '}'], 'Conditions are tested top to bottom: if, else if, else, and one final }.'); }
);

/* =====================================================================
   SMARTER QUESTION PICKER
   - walks through ALL templates before any template comes back
   - never repeats a template inside the last 3 questions (also across rounds)
   - re-rolls anything that looks too similar to the last 2 questions
   - favours templates you have not seen for the longest time
   ===================================================================== */
const QHIST = {};   // kept in memory only, so there is no tracking between visits
function qTokens(q) {
  const p = q.pub, raw = p.type === 'gto' ? p.code + ' ' + p.prompt : p.type === 'bug' ? p.lines.join(' ') + ' ' + p.title : p.prompt + ' ' + p.pieces.join(' ');
  return new Set(raw.toLowerCase().replace(/"[^"]*"|'[^']*'/g, ' s ').replace(/#[0-9a-f]{3,8}\b/g, ' c ').replace(/\d+(\.\d+)?/g, ' n ').split(/[^a-z_$.:@-]+/).filter(Boolean));
}
function qSim(a, b) {
  const x = a._tok || (a._tok = qTokens(a)), y = b._tok || (b._tok = qTokens(b)); let i = 0; x.forEach(t => { if (y.has(t)) i++; });
  return i / ((x.size + y.size - i) || 1);
}
function genQuestions(game, topic, level, n) {
  const tbl = ({ gto: GTO, bug: BUG, arr: ARR })[game][topic][level], key = game + topic + level;
  const H = QHIST[key] || (QHIST[key] = { last: new Array(tbl.length).fill(-1), tick: 0, recent: [], seen: [], lastQs: [] });
  const out = [], win = Math.min(3, tbl.length - 1);
  for (let i = 0; i < n; i++) {
    const seq = [...H.recent, ...out.map(q => q.tpl)], avoid = new Set(seq.slice(-win));
    const cand = shuffle(tbl.map((_, k) => k).filter(k => !avoid.has(k))).sort((a, b) => H.last[a] - H.last[b]);
    let pool = cand.slice(0, Math.max(2, Math.ceil(cand.length / 2))), best = null, bestScore = 9;
    const prev = [...H.lastQs, ...out].slice(-2);
    for (let t = 0; t < 16; t++) {
      if (t === 8) pool = cand;
      const k = pick(pool), q = tbl[k](); q.tpl = k;
      const sig = JSON.stringify(q.pub), dup = H.seen.includes(sig) || out.some(o => JSON.stringify(o.pub) === sig);
      const sim = prev.length ? Math.max(...prev.map(p => qSim(p, q))) : 0, score = (dup ? 1 : 0) + sim;
      if (score < bestScore) { best = q; bestScore = score; }
      if (!dup && sim < 0.6) break;
    }
    out.push(best); H.tick++; H.last[best.tpl] = H.tick; H.seen.push(JSON.stringify(best.pub)); if (H.seen.length > 80) H.seen.shift();
  }
  H.recent = [...H.recent, ...out.map(q => q.tpl)].slice(-3); H.lastQs = out.slice(-2);
  return out;
}

/* ---- registry ---- */
const grade = (q, a) => q.pub.type === 'gto' ? a === q.ans : q.pub.type === 'bug' ? !!a && a.err === q.ans.err && a.fix === q.ans.fix : Array.isArray(a) && a.length === q.ans.length && a.every((x, i) => x === q.ans[i]);
const answerText = q => q.pub.type === 'gto' ? q.pub.options[q.ans] : q.pub.type === 'bug' ? `${q.pub.errOpts[q.ans.err]}\n${q.pub.fixOpts[q.ans.fix].trim()}` : q.ans.join('\n');

const TOPICS = { html: 'HTML', css: 'CSS', js: 'JavaScript' };
const LEVELS = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
const GAMES = {
  lab: { key: 'lab', name: 'Live Page Lab', blurb: 'Change a tiny web page with buttons and pickers, and watch it update live.', how: ['Play freely in the sandbox, or take the quiz.', 'In the quiz you get a goal page. Change your page until it matches.', 'Turn on Show Code to see the real HTML and CSS behind each change.'], party: false },
  gto: { key: 'gto', name: 'Guess the Output', blurb: 'Read a snippet of code and work out what it prints or shows.', how: ['Read the code carefully.', 'Pick the output you think is right.', 'Get an explanation after every answer.'], party: true, count: 10, time: { 1: 30, 2: 40, 3: 50 } },
  bug: { key: 'bug', name: 'Bug Hunter', blurb: 'The code has one bug. Find what is wrong, then pick the right fix.', how: ['The buggy line is highlighted in the code.', 'Step 1: say what kind of error it is.', 'Step 2: pick the line that fixes it.'], party: true, count: 6, time: { 1: 45, 2: 60, 3: 75 } },
  arr: { key: 'arr', name: 'Code Arrangement', blurb: 'The lines of a program are shuffled. Put them back in the right order.', how: ['Read the task at the top.', 'Click (or drag) the pieces into the numbered slots.', 'Press Check to see if the order works.'], party: true, count: 6, time: { 1: 60, 2: 90, 3: 120 }, soloTime: { 1: 90, 2: 120, 3: 150 } }
};
/* =====================================================================
   LESSONS — 3 subjects × 5 topics. The code is editable and runnable.
   ===================================================================== */
const LESSONS = {
  html: {
    name: 'HTML', tagline: 'The structure of a web page', topics: [
      { t: 'What is HTML?', p: ['HTML (HyperText Markup Language) describes what is on a page: headings, text, images, links. It does not decide how things look, only what they are.', 'A page is made of elements. Every page has an <html> element wrapping everything, and a <body> element holding what visitors see.'], code: '<html>\n  <body>\n    <h1>Hello, web!</h1>\n    <p>This is my very first page.</p>\n  </body>\n</html>', tip: 'Try changing the text between the tags, then press Run.' },
      { t: 'Tags and elements', p: ['Most elements have an opening tag, some content, and a closing tag that starts with a slash: <p>content</p>.', 'Tags can carry attributes that give extra information, written inside the opening tag as name="value". For example, a link needs an href.'], code: '<p>A paragraph</p>\n<p title="Hover me!">A paragraph with an attribute</p>\n<br>\n<p>The line above is an empty element: no closing tag.</p>', tip: 'Hover over the second paragraph in the result to see its title.' },
      { t: 'Headings and text', p: ['<h1> to <h6> are headings, from most to least important. Use one <h1> per page for the main title.', 'Use <p> for paragraphs, <strong> for important text, and <em> for emphasis. Browsers show them bold and italic by default.'], code: '<h1>Main title</h1>\n<h2>Sub heading</h2>\n<p>Normal text with <strong>important</strong> and <em>emphasised</em> words.</p>', tip: 'Add an <h3> and see how its size compares.' },
      { t: 'Links and images', p: ['The <a> element makes a link. Its href attribute is where the link goes, and the text between the tags is what people click.', 'The <img> element shows a picture. src is the file, and alt is a short description used when the image cannot load.'], code: '<a href="https://example.com">Visit example.com</a>\n<br><br>\n<img src="missing.png" alt="A picture that is not here">', tip: 'The image file does not exist, so you see its alt text. That is what alt is for.' },
      { t: 'Lists', p: ['<ul> makes a bullet list and <ol> makes a numbered list. Every item inside is an <li>.', 'Lists can be nested: put a whole <ul> inside an <li> to make a sub-list.'], code: '<ul>\n  <li>HTML</li>\n  <li>CSS</li>\n  <li>JavaScript</li>\n</ul>\n\n<ol>\n  <li>Learn</li>\n  <li>Practise</li>\n  <li>Build</li>\n</ol>', tip: 'Change <ul> to <ol> in the first list.' }
    ]
  },
  css: {
    name: 'CSS', tagline: 'Colours, spacing and layout', topics: [
      { t: 'What is CSS?', p: ['CSS (Cascading Style Sheets) controls how HTML looks. A rule has a selector (what to style) and declarations (how to style it).', 'Each declaration is written property: value; and all of them sit inside curly braces.'], code: '<style>\n  h1 {\n    color: tomato;\n    text-align: center;\n  }\n</style>\n\n<h1>Styled heading</h1>', tip: 'Change tomato to teal.' },
      { t: 'Colours and text', p: ['color changes the text colour and background-color changes what is behind it. Colours can be names (teal), hex codes (#ff5b2e) or rgb() values.', 'font-size sets how big text is (use units such as px), and font-family picks the typeface.'], code: '<style>\n  p {\n    color: white;\n    background-color: #16161a;\n    font-size: 22px;\n    font-family: Georgia, serif;\n    padding: 12px;\n  }\n</style>\n\n<p>Light text on a dark background.</p>', tip: 'Try font-family: monospace;' },
      { t: 'The box model', p: ['Every element is a box. From inside out: content, padding (space inside), border, and margin (space outside).', 'The total width of a box is content + padding + border, unless you set box-sizing: border-box, which counts them inside the width.'], code: '<style>\n  .box {\n    width: 200px;\n    padding: 20px;\n    border: 4px solid #16161a;\n    margin: 20px;\n    background: #ffe27a;\n  }\n</style>\n\n<div class="box">I am a box</div>', tip: 'Increase the padding and watch the box grow.' },
      { t: 'Selectors', p: ['An element selector (p) hits every paragraph. A class selector (.note) hits elements with class="note". An id selector (#main) hits the one element with id="main".', 'When rules clash, the more specific selector wins: id beats class, and class beats element. If they are equal, the later rule wins.'], code: '<style>\n  p { color: gray; }\n  .note { color: teal; }\n  #main { color: tomato; }\n</style>\n\n<p>Plain paragraph</p>\n<p class="note">Class paragraph</p>\n<p class="note" id="main">Id wins here</p>', tip: 'Remove id="main" from the last paragraph.' },
      { t: 'Flexbox basics', p: ['Set display: flex on a parent and its children line up in a row. justify-content spreads them along the row and align-items lines them up across it.', 'flex-direction: column stacks them instead, and gap adds space between items.'], code: '<style>\n  .row {\n    display: flex;\n    justify-content: space-between;\n    gap: 12px;\n  }\n  .row div {\n    background: #ffe27a;\n    padding: 16px;\n  }\n</style>\n\n<div class="row">\n  <div>A</div><div>B</div><div>C</div>\n</div>', tip: 'Change space-between to center, then add flex-direction: column;' }
    ]
  },
  js: {
    name: 'JavaScript', tagline: 'Make pages do things', topics: [
      { t: 'Hello, console', p: ['JavaScript is a programming language that runs in the browser. console.log() prints a value, which is the easiest way to see what your code does.', 'Code runs from top to bottom, one line at a time. Lines end with a semicolon.'], code: 'console.log("Hello, JavaScript!");\nconsole.log(2 + 3);\nconsole.log("Total: " + 10 * 4);', tip: 'Add a line that prints your name.' },
      { t: 'Variables and types', p: ['A variable stores a value. Use let for a value that can change and const for one that never will.', 'Common types are numbers (5), strings of text ("hi"), and booleans (true or false). typeof tells you which one a value is.'], code: 'let score = 10;\nconst player = "Ana";\nscore = score + 5;\n\nconsole.log(player, score);\nconsole.log(typeof score, typeof player, typeof true);', tip: 'Try changing const to let and reassign player.' },
      { t: 'Conditions', p: ['if runs a block only when its condition is true, and else runs when it is not. Compare with === (equal) or > and < (bigger, smaller).', 'Combine tests with && (and) and || (or).'], code: 'let age = 16;\n\nif (age >= 18) {\n  console.log("Adult");\n} else if (age >= 13) {\n  console.log("Teenager");\n} else {\n  console.log("Child");\n}', tip: 'Change age to 8, then to 30.' },
      { t: 'Loops and arrays', p: ['An array holds a list of values: ["a", "b", "c"]. Items are numbered from 0, and length tells you how many there are.', 'A for loop repeats code. It has a start, a stopping test, and a step.'], code: 'let fruits = ["apple", "mango", "grape"];\n\nfor (let i = 0; i < fruits.length; i++) {\n  console.log(i + ": " + fruits[i]);\n}', tip: 'Add another fruit and run it again.' },
      { t: 'Functions and the page', p: ['A function is a named block of code you can run again and again. It can take inputs (parameters) and give back a result with return.', 'JavaScript can also change the page. document.getElementById finds an element, and you can then change its textContent or listen for clicks.'], code: 'function greet(name) {\n  return "Hello, " + name + "!";\n}\n\nconsole.log(greet("Ana"));\n\nlet demo = document.getElementById("demo");\ndemo.textContent = greet("web");\n\ndocument.getElementById("btn").onclick = function () {\n  demo.textContent = "You clicked the button!";\n};', tip: 'Click the button in the result, then change the message.' }
    ]
  }
};

/* Build the little page that runs a lesson's code inside a sandboxed frame */
function lessonFrameDoc(subject, code) {
  const base = '<style>body{font:15px/1.5 system-ui,sans-serif;margin:14px;color:#16161a}</style>';
  if (subject === 'html' || subject === 'css') return base + code;
  const safe = code.replace(/<\/script/gi, '<\\/script');
  return base + '<p id="demo" style="font-weight:600"></p><button id="btn" style="padding:6px 12px;font:inherit">Click me</button>'
    + '<script>var __l=function(){parent.postMessage({lab:"log",v:[].map.call(arguments,function(a){return typeof a==="string"?a:JSON.stringify(a)}).join(" ")},"*")};'
    + 'window.console={log:__l,error:__l,warn:__l};window.onerror=function(m){__l("Error: "+m)};'
    + 'try{' + safe + '\n}catch(e){__l("Error: "+e.message)}<\/script>';
}
/* =====================================================================
   LIVE PAGE LAB — sandbox + randomised quiz
   One state object drives the preview, the code view and the checker.
   ===================================================================== */
const SW_LIGHT = ['#ffffff', '#f1ece0', '#ffe27a', '#d6ecff', '#ffd9cc', '#d5f0e0'];
const SW_DARK = ['#16161a', '#ff5b2e', '#1d7a4a', '#2f6fed', '#d6336c'];
const SWATCHES = [...SW_LIGHT, ...SW_DARK];
const FONTS = { sans: ['Sans', 'system-ui, sans-serif'], serif: ['Serif', 'Georgia, serif'], mono: ['Mono', 'ui-monospace, Menlo, monospace'], hand: ['Cursive', '"Comic Sans MS", cursive'] };
const BORDERS = { none: ['None', 'none'], thin: ['Thin', '1px solid #16161a'], thick: ['Thick', '4px solid #16161a'] };
const SHADOWS = { none: ['None', 'none'], soft: ['Soft', '0 8px 24px rgba(0,0,0,.18)'], hard: ['Hard', '6px 6px 0 #16161a'] };
const SHAPE_NAMES = { circle: 'Circle', square: 'Square', triangle: 'Triangle', star: 'Star' };
const LAB_BASE = { title: 'Hello World', para: 'This is my first web page.', btn: 'Click me', showBtn: true, bg: '#ffffff', box: '#f1ece0', titleC: '#16161a', paraC: '#16161a', btnC: '#16161a', titleSize: 28, font: 'sans', align: 'left', radius: 12, pad: 24, border: 'none', shadow: 'none', btnRadius: 8, shapes: [] };
const LAB_TXT = {
  title: ['Hello World', 'My Garden', 'Weekend Plans', 'Pixel Club', 'Cat Facts', 'Lunch Menu', 'Movie Night'],
  para: ['This is my first web page.', 'Come and see what is new today.', 'Pick a day that works for you.', 'Everything here is made with code.', 'Fresh updates arrive every week.'],
  btn: ['Click me', 'Start', 'Join now', 'Open', 'Press here', 'Go']
};
const LAB_TABS = {
  Words: [
    { k: 'title', l: 'Title', t: 'text', css: '<h1> text' }, { k: 'para', l: 'Paragraph', t: 'text', css: '<p> text' },
    { k: 'btn', l: 'Button text', t: 'text', css: '<button> text' }, { k: 'showBtn', l: 'Show the button', t: 'toggle', css: 'display' }],
  Colors: [
    { k: 'bg', l: 'Page background', t: 'color', css: 'background-color (body)' }, { k: 'box', l: 'Box', t: 'color', css: 'background-color (.box)' },
    { k: 'titleC', l: 'Title', t: 'color', css: 'color (h1)' }, { k: 'paraC', l: 'Paragraph', t: 'color', css: 'color (p)' }, { k: 'btnC', l: 'Button', t: 'color', css: 'background-color (button)' }],
  Style: [
    { k: 'titleSize', l: 'Title size', t: 'range', min: 16, max: 48, step: 4, unit: 'px', css: 'font-size' },
    { k: 'font', l: 'Font', t: 'select', opts: FONTS, css: 'font-family' },
    { k: 'align', l: 'Text alignment', t: 'seg', opts: { left: 'Left', center: 'Center', right: 'Right' }, css: 'text-align' },
    { k: 'radius', l: 'Box corners', t: 'range', min: 0, max: 32, step: 4, unit: 'px', css: 'border-radius' },
    { k: 'pad', l: 'Space inside box', t: 'range', min: 8, max: 48, step: 8, unit: 'px', css: 'padding' },
    { k: 'border', l: 'Box outline', t: 'seg', opts: { none: 'None', thin: 'Thin', thick: 'Thick' }, css: 'border' },
    { k: 'shadow', l: 'Box shadow', t: 'seg', opts: { none: 'None', soft: 'Soft', hard: 'Hard' }, css: 'box-shadow' },
    { k: 'btnRadius', l: 'Button corners', t: 'range', min: 0, max: 24, step: 4, unit: 'px', css: 'border-radius (button)' }],
  Shapes: []
};
const FIELD_TAB = {}; Object.entries(LAB_TABS).forEach(([t, fs]) => fs.forEach(f => FIELD_TAB[f.k] = t)); FIELD_TAB.shapes = 'Shapes';

/* ---------- colour helpers ---------- */
function rgb(h) { h = (h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const colDist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const isLight = h => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6; };

/* ---------- preview ---------- */
function stageHTML(s) {
  return `<div class="stage" style="background:${s.bg}"><div class="pbox" style="background:${s.box};border-radius:${s.radius}px;padding:${s.pad}px;text-align:${s.align};font-family:${FONTS[s.font][1]};border:${BORDERS[s.border][1]};box-shadow:${SHADOWS[s.shadow][1]}">`
    + `<h1 style="color:${s.titleC};font-size:${s.titleSize}px">${esc(s.title) || '&nbsp;'}</h1><p style="color:${s.paraC}">${esc(s.para) || '&nbsp;'}</p>`
    + (s.showBtn ? `<button type="button" style="background:${s.btnC};color:${isLight(s.btnC) ? '#16161a' : '#fff'};border-radius:${s.btnRadius}px">${esc(s.btn) || '&nbsp;'}</button>` : '')
    + `</div>` + s.shapes.map((sh, i) => `<div class="shp" data-i="${i}" style="left:${sh.x}%;top:${sh.y}%;--c:${sh.color}"><i class="${sh.type}"></i></div>`).join('') + `</div>`;
}
function bindDrag(stage, s, done) {
  stage.onpointerdown = e => {
    const sp = e.target.closest('.shp'); if (!sp) return; e.preventDefault();
    const i = +sp.dataset.i, box = stage.querySelector('.stage') || stage; sp.classList.add('drag');
    const mv = ev => { const r = box.getBoundingClientRect(); const x = Math.round(Math.min(96, Math.max(4, (ev.clientX - r.left) / r.width * 100))), y = Math.round(Math.min(96, Math.max(4, (ev.clientY - r.top) / r.height * 100))); s.shapes[i].x = x; s.shapes[i].y = y; sp.style.left = x + '%'; sp.style.top = y + '%'; };
    const up = () => { sp.classList.remove('drag'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); done(i); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  };
}

/* ---------- generated code (every line remembers which control made it) ---------- */
function labCode(s) {
  const H = [], C = [], used = [...new Set(s.shapes.map(x => x.type))];
  H.push({ t: '<div class="box">' });
  H.push({ t: `  <h1>${s.title}</h1>`, k: ['title'] });
  H.push({ t: `  <p>${s.para}</p>`, k: ['para'] });
  if (s.showBtn) H.push({ t: `  <button>${s.btn}</button>`, k: ['btn', 'showBtn'] });
  H.push({ t: '</div>' });
  s.shapes.forEach(x => H.push({ t: `<div class="shape ${x.type}"></div>`, k: ['shapes'] }));
  C.push({ t: 'body {' }, { t: `  background: ${s.bg};`, k: ['bg'] }, { t: '}' }, { t: '' }, { t: '.box {' },
    { t: `  background: ${s.box};`, k: ['box'] }, { t: `  padding: ${s.pad}px;`, k: ['pad'] }, { t: `  border-radius: ${s.radius}px;`, k: ['radius'] },
    { t: `  text-align: ${s.align};`, k: ['align'] }, { t: `  font-family: ${FONTS[s.font][1]};`, k: ['font'] },
    { t: `  border: ${BORDERS[s.border][1]};`, k: ['border'] }, { t: `  box-shadow: ${SHADOWS[s.shadow][1]};`, k: ['shadow'] }, { t: '}' }, { t: '' },
    { t: 'h1 {' }, { t: `  color: ${s.titleC};`, k: ['titleC'] }, { t: `  font-size: ${s.titleSize}px;`, k: ['titleSize'] }, { t: '}' }, { t: '' },
    { t: 'p {' }, { t: `  color: ${s.paraC};`, k: ['paraC'] }, { t: '}' });
  if (s.showBtn) C.push({ t: '' }, { t: 'button {' }, { t: `  background: ${s.btnC};`, k: ['btnC'] }, { t: `  border-radius: ${s.btnRadius}px;`, k: ['btnRadius'] }, { t: '}' });
  if (s.shapes.length) {
    C.push({ t: '' }, { t: '.shape {', k: ['shapes'] }, { t: '  position: absolute;', k: ['shapes'] }, { t: '  width: 56px; height: 56px;', k: ['shapes'] }, { t: '}', k: ['shapes'] });
    s.shapes.forEach((x, i) => C.push({ t: `.shape:nth-of-type(${i + 2}) { left: ${x.x}%; top: ${x.y}%; background: ${x.color}; }`, k: ['shapes'] }));
  }
  return { H, C };
}
function labCodeHTML(s, last) {
  const { H, C } = labCode(s), pane = (n, arr, lang) => `<div class="codepane"><div class="code-tab">${n}</div><div class="code">${arr.map((l, i) => `<div class="ln${last && l.k && l.k.includes(last) ? ' hi' : ''}"><span class="no">${i + 1}</span><span class="tx">${hl(l.t, lang) || '&nbsp;'}</span></div>`).join('')}</div></div>`;
  return pane('HTML', H, 'html') + pane('CSS', C, 'css');
}

/* ---------- quiz: random goal + checker ---------- */
const LAB_POOLS = {
  1: ['title', 'para', 'btn', 'bg', 'box', 'titleC', 'btnC', 'align', 'titleSize'],
  2: ['title', 'para', 'btn', 'bg', 'box', 'titleC', 'btnC', 'align', 'titleSize', 'paraC', 'font', 'radius', 'pad', 'border', 'showBtn', 'shape'],
  3: ['title', 'para', 'btn', 'bg', 'box', 'titleC', 'btnC', 'align', 'titleSize', 'paraC', 'font', 'radius', 'pad', 'border', 'showBtn', 'shape', 'shape2', 'shadow', 'btnRadius']
};
function labGoal(level, idx) {
  const n = [[2, 2, 3, 3, 4], [3, 4, 4, 5, 6], [4, 5, 6, 7, 8]][level - 1][idx], g = clone(LAB_BASE), B = LAB_BASE;
  let keys = sample(LAB_POOLS[level], n); if (keys.includes('showBtn')) keys = keys.filter(k => !['btn', 'btnC', 'btnRadius'].includes(k));
  keys.sort(k => k === 'bg' ? -1 : 0);
  const dark = c => SW_DARK.filter(x => x !== c);
  keys.forEach(k => {
    if (LAB_TXT[k]) g[k] = pick(LAB_TXT[k].filter(x => x !== B[k]));
    else if (k === 'bg') g.bg = pick(SWATCHES.filter(c => c !== B.bg && c !== B.box));
    else if (k === 'box') g.box = pick(SW_LIGHT.filter(c => c !== B.box && c !== g.bg));
    else if (k === 'titleC' || k === 'paraC' || k === 'btnC') g[k] = pick(dark(B[k]));
    else if (k === 'titleSize') g.titleSize = pick([16, 20, 24, 32, 36, 40, 48]);
    else if (k === 'font') g.font = pick(['serif', 'mono', 'hand']);
    else if (k === 'align') g.align = pick(['center', 'right']);
    else if (k === 'radius') g.radius = pick([0, 4, 8, 20, 28, 32]);
    else if (k === 'pad') g.pad = pick([8, 16, 32, 40, 48]);
    else if (k === 'border') g.border = pick(['thin', 'thick']);
    else if (k === 'shadow') g.shadow = pick(['soft', 'hard']);
    else if (k === 'btnRadius') g.btnRadius = pick([0, 4, 16, 24]);
    else if (k === 'showBtn') g.showBtn = false;
    else if (k === 'shape' || k === 'shape2') g.shapes.push({ type: pick(Object.keys(SHAPE_NAMES)), color: pick(SWATCHES.filter(c => c !== g.bg)), x: int(14, 86), y: int(16, 84) });
  });
  return g;
}
const norm = t => String(t).trim().toLowerCase().replace(/\s+/g, ' ');
function labDiff(goal, cur) {
  const bad = new Set(), badShapes = new Set();
  ['title', 'para', 'btn'].forEach(k => { if (norm(goal[k]) !== norm(cur[k])) bad.add(k); });
  ['showBtn', 'titleSize', 'font', 'align', 'radius', 'pad', 'border', 'shadow', 'btnRadius'].forEach(k => { if (goal[k] !== cur[k]) bad.add(k); });
  ['bg', 'box', 'titleC', 'paraC', 'btnC'].forEach(k => { if (colDist(goal[k], cur[k]) > 25) bad.add(k); });
  if (!goal.showBtn) ['btn', 'btnC', 'btnRadius'].forEach(k => bad.delete(k));
  const used = new Set(); let missing = 0;
  goal.shapes.forEach(g => { const j = cur.shapes.findIndex((c, i) => !used.has(i) && c.type === g.type && colDist(c.color, g.color) < 25 && Math.abs(c.x - g.x) <= 14 && Math.abs(c.y - g.y) <= 14); if (j < 0) missing++; else used.add(j); });
  cur.shapes.forEach((_, i) => { if (!used.has(i)) badShapes.add(i); });
  if (missing || badShapes.size) bad.add('shapes');
  return { bad, badShapes, missing };
}

/* ---------- the app ---------- */
function renderLab(el, mode, level) {
  if (mode === 'quiz' && !level) return labQuizSetup(el);
  const L = { s: clone(LAB_BASE), tab: 'Words', code: false, last: null, bad: new Set(), hint: new Set(), badShapes: new Set(), shapeColor: '#ff5b2e', side: true, Q: null };
  if (mode === 'quiz') L.Q = { level, idx: 0, goals: Array.from({ length: 5 }, (_, i) => labGoal(level, i)), fails: 0, hint: false, stars: [], solved: false };
  el.innerHTML = `<div class="lab"><div class="lab-bar"><div class="lab-title"><h2>Live Page Lab</h2>${mode === 'quiz' ? `<span class="chip" id="qchip"></span>` : ''}</div>
    <div class="lab-tools"><button class="btn sm" id="tCode" aria-pressed="false">Show code</button><button class="btn sm" id="tReset">Reset</button>
    <div class="seg"><a class="${mode === 'play' ? 'on' : ''}" href="#/play/lab/play">Play</a><a class="${mode === 'quiz' ? 'on' : ''}" href="#/play/lab/quiz">Quiz</a></div></div></div>
    <div class="lab-grid"><aside class="lab-panel" id="panel"></aside><section class="lab-main" id="lmain"></section></div></div>`;
  const main = $('#lmain', el), panel = $('#panel', el);

  function mainShell() {
    if (!L.Q) main.innerHTML = `<div class="stagecard"><div class="stagebar">Preview</div><div id="your"></div></div><div class="codewrap" id="codeWrap" hidden></div>`;
    else if (L.Q.done) return;
    else main.innerHTML = `<div class="quiz-head"><b>Match the goal page.</b> Change your page until it looks the same.</div>
      <div class="duo ${L.side ? 'side' : ''}" id="duo"><div class="stagecard"><div class="stagebar">Goal page</div><div id="goal"></div></div><div class="stagecard"><div class="stagebar">Your page</div><div id="your"></div></div></div>
      <div class="quiz-actions"><label class="check"><input type="checkbox" id="side" ${L.side ? 'checked' : ''}> Side by side</label><span class="qmsg" id="qmsg" aria-live="polite"></span><span class="grow"></span>
      <button class="btn sm" id="bHint">Give me a hint</button><button class="btn sm" id="bSkip">Skip</button><button class="btn sm primary" id="bCheck">Check my page</button></div><div class="codewrap" id="codeWrap" hidden></div>`;
    if (L.Q) { $('#goal', el).innerHTML = stageHTML(L.Q.goals[L.Q.idx]); $('#qchip', el).textContent = `Challenge ${L.Q.idx + 1} of 5 · Level ${L.Q.level}`; }
    drawStage(); drawCode();
  }
  function drawStage() {
    const y = $('#your', el); if (!y) return; y.innerHTML = stageHTML(L.s);
    $$('.shp', y).forEach(sp => { if (L.badShapes.has(+sp.dataset.i)) sp.classList.add('bad'); });
    bindDrag(y, L.s, () => { L.last = 'shapes'; L.bad.delete('shapes'); L.hint.delete('shapes'); L.badShapes.clear(); drawStage(); drawCode(); drawPanel(); });
  }
  function drawCode() { const w = $('#codeWrap', el); if (!w) return; w.hidden = !L.code; if (L.code) w.innerHTML = labCodeHTML(L.s, L.last); }
  function fieldHTML(f) {
    const s = L.s, cls = (L.bad.has(f.k) ? ' bad' : '') + (L.hint.has(f.k) ? ' hint' : ''); let ctl = '';
    if (f.t === 'text') ctl = `<input type="text" data-k="${f.k}" value="${esc(s[f.k])}" maxlength="40" autocomplete="off">`;
    else if (f.t === 'toggle') ctl = `<button class="switch ${s[f.k] ? 'on' : ''}" data-act="toggle" data-k="${f.k}" role="switch" aria-checked="${s[f.k]}"><i></i></button>`;
    else if (f.t === 'color') ctl = swatchRow(f.k, s[f.k]);
    else if (f.t === 'range') ctl = `<div class="rng"><input type="range" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${s[f.k]}"><output>${s[f.k]}${f.unit}</output></div>`;
    else if (f.t === 'select') ctl = `<select data-k="${f.k}">${Object.entries(f.opts).map(([v, o]) => `<option value="${v}" ${s[f.k] === v ? 'selected' : ''}>${o[0]}</option>`).join('')}</select>`;
    else if (f.t === 'seg') ctl = `<div class="seg">${Object.entries(f.opts).map(([v, o]) => `<button data-act="seg" data-k="${f.k}" data-v="${v}" class="${s[f.k] === v ? 'on' : ''}">${o}</button>`).join('')}</div>`;
    return `<div class="field${cls}" data-field="${f.k}" title="CSS: ${esc(f.css || '')}"><label>${f.l}</label>${ctl}</div>`;
  }
  function swatchRow(k, cur) {
    const known = SWATCHES.some(c => c.toLowerCase() === String(cur).toLowerCase());
    return `<div class="swatches">${SWATCHES.map(c => `<button class="sw${c.toLowerCase() === String(cur).toLowerCase() ? ' on' : ''}" data-act="color" data-k="${k}" data-v="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}<label class="sw adv${known ? '' : ' on'}" title="Any colour"><input type="color" data-k="${k}" value="${cur}"></label></div>`;
  }
  function drawPanel() {
    const tabs = Object.keys(LAB_TABS), badTabs = new Set([...L.bad, ...L.hint].map(k => FIELD_TAB[k]));
    let body;
    if (L.tab === 'Shapes') {
      const full = L.s.shapes.length >= 5;
      body = `<div class="field${L.bad.has('shapes') ? ' bad' : ''}${L.hint.has('shapes') ? ' hint' : ''}" data-field="shapes"><label>Add a shape <small>${L.s.shapes.length} / 5</small></label>
        <div class="shape-add">${Object.entries(SHAPE_NAMES).map(([t, n]) => `<button class="btn sm" data-act="addshape" data-v="${t}" ${full ? 'disabled' : ''}><span class="ico"><i class="${t}" style="--c:${L.shapeColor}"></i></span>${n}</button>`).join('')}</div></div>
        <div class="field"><label>Colour for the next shape</label>${swatchRow('shapeColor', L.shapeColor)}</div>
        <div class="shape-list">${L.s.shapes.map((sh, i) => `<div class="srow"><span class="ico"><i class="${sh.type}" style="--c:${sh.color}"></i></span><span>${SHAPE_NAMES[sh.type]}</span><button class="x" data-act="rmshape" data-v="${i}" aria-label="Remove">Remove</button></div>`).join('') || '<p class="muted">No shapes yet. Add one, then drag it around the preview.</p>'}</div>`;
    } else body = LAB_TABS[L.tab].map(fieldHTML).join('');
    panel.innerHTML = `<div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" class="${t === L.tab ? 'on' : ''}${badTabs.has(t) ? ' flag' : ''}" data-act="tab" data-v="${t}">${t}</button>`).join('')}</div><div class="pbody">${body}</div>`;
  }
  function changed(k) { L.last = k; L.bad.delete(k); L.hint.delete(k); if (k === 'shapes') L.badShapes.clear(); drawStage(); drawCode(); const f = $(`[data-field="${k}"]`, panel); if (f) f.classList.remove('bad', 'hint'); updateDots(); }
  function updateDots() { const badTabs = new Set([...L.bad, ...L.hint].map(k => FIELD_TAB[k])); $$('.tabs button', panel).forEach(b => b.classList.toggle('flag', badTabs.has(b.dataset.v))); }

  panel.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return; const t = e.target;
    if (t.type === 'range') { L.s[k] = +t.value; t.nextElementSibling.textContent = t.value + 'px'; changed(k); }
    else if (t.type === 'color') { if (k === 'shapeColor') { L.shapeColor = t.value; } else { L.s[k] = t.value; changed(k); } }
    else if (t.type === 'text') { L.s[k] = t.value; changed(k); }
  });
  panel.addEventListener('change', e => {
    const k = e.target.dataset.k; if (!k) return;
    if (e.target.tagName === 'SELECT') { L.s[k] = e.target.value; changed(k); }
    else if (e.target.type === 'color') { drawPanel(); }
  });
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, k = b.dataset.k, v = b.dataset.v;
    if (a === 'tab') { L.tab = v; drawPanel(); }
    else if (a === 'toggle') { L.s[k] = !L.s[k]; changed(k); drawPanel(); }
    else if (a === 'seg') { L.s[k] = v; changed(k); drawPanel(); }
    else if (a === 'color') { if (k === 'shapeColor') { L.shapeColor = v; } else { L.s[k] = v; changed(k); } drawPanel(); }
    else if (a === 'addshape') { if (L.s.shapes.length < 5) { L.s.shapes.push({ type: v, color: L.shapeColor, x: int(20, 80), y: int(20, 80) }); changed('shapes'); drawPanel(); } }
    else if (a === 'rmshape') { L.s.shapes.splice(+v, 1); changed('shapes'); drawPanel(); }
  });
  $('#tCode', el).onclick = e => { L.code = !L.code; e.currentTarget.classList.toggle('on', L.code); e.currentTarget.setAttribute('aria-pressed', L.code); drawCode(); };
  $('#tReset', el).onclick = () => { L.s = clone(LAB_BASE); L.last = null; L.bad.clear(); L.hint.clear(); L.badShapes.clear(); drawStage(); drawCode(); drawPanel(); msg(''); };

  /* quiz controls */
  function msg(t, cls) { const m = $('#qmsg', el); if (m) { m.textContent = t; m.className = 'qmsg ' + (cls || ''); } }
  function next() {
    const Q = L.Q; Q.idx++; Q.fails = 0; Q.hint = false; Q.solved = false; L.s = clone(LAB_BASE); L.last = null; L.bad.clear(); L.hint.clear(); L.badShapes.clear();
    if (Q.idx >= 5) return finish(); mainShell(); drawPanel();
  }
  function finish() {
    const Q = L.Q, total = Q.stars.reduce((a, b) => a + b, 0); Q.done = true; $('#qchip', el).textContent = 'Quiz finished';
    main.innerHTML = `<div class="summary"><h3>Quiz complete</h3><div class="bigscore">${total}<small> / 15 stars</small></div>
      <div class="sum-list">${Q.stars.map((s, i) => `<div class="srow"><span>Challenge ${i + 1}</span><span class="stars" aria-label="${s} stars">${'★'.repeat(s)}${'☆'.repeat(3 - s)}</span></div>`).join('')}</div>
      <div class="row-actions"><button class="btn primary" id="again">New random quiz</button><a class="btn" href="#/play/lab/quiz">Change level</a><a class="btn" href="#/games">All games</a></div></div>`;
    $('#again', el).onclick = () => renderLab(el, 'quiz', Q.level);
  }
  if (L.Q) main.addEventListener('click', e => {
    const Q = L.Q; if (!Q || Q.done) return;
    if (e.target.id === 'side') { L.side = e.target.checked; $('#duo', el).classList.toggle('side', L.side); }
    else if (e.target.id === 'bHint') {
      const d = labDiff(Q.goals[Q.idx], L.s); Q.hint = true; L.hint = new Set(d.bad); L.bad.clear(); drawPanel(); msg(d.bad.size ? `${d.bad.size} thing${d.bad.size > 1 ? 's' : ''} to change. They are marked in yellow.` : 'Looks the same already. Press Check!', 'warn');
    } else if (e.target.id === 'bSkip') { Q.stars.push(0); next(); }
    else if (e.target.id === 'bCheck') {
      if (Q.solved) { next(); return; } const d = labDiff(Q.goals[Q.idx], L.s);
      if (!d.bad.size) {
        let st = 3; if (Q.fails >= 2) st--; if (Q.fails >= 4) st--; if (Q.hint) st--; st = Math.max(1, st); Q.stars.push(st); Q.solved = true; L.bad.clear(); L.hint.clear(); L.badShapes.clear(); drawPanel(); drawStage();
        msg(`Match! ${'★'.repeat(st)}${'☆'.repeat(3 - st)}`, 'good');
        const b = $('#bCheck', el); b.textContent = Q.idx === 4 ? 'See results' : 'Next challenge'; $('#bSkip', el).disabled = true; $('#bHint', el).disabled = true;
      } else {
        Q.fails++; L.bad = new Set(d.bad); L.hint.clear(); L.badShapes = d.badShapes; drawPanel(); drawStage();
        msg(`${d.bad.size} thing${d.bad.size > 1 ? 's are' : ' is'} still off. Look for the red marks.`, 'bad');
      }
    }
  });
  mainShell(); drawPanel();
}

function labQuizSetup(el) {
  el.innerHTML = `<div class="lab"><div class="lab-bar"><div class="lab-title"><h2>Live Page Lab</h2></div><div class="lab-tools"><div class="seg"><a href="#/play/lab/play">Play</a><a class="on" href="#/play/lab/quiz">Quiz</a></div></div></div>
    <div class="setup-card narrow"><h3>Quiz mode</h3><p>You get 5 random goal pages. Change your own page until it matches. Fewer tries and no hint means more stars.</p>
    <div class="levels">${[1, 2, 3].map(l => `<a class="levelbtn" href="#/play/lab/quiz/${l}"><b>Level ${l}</b><span>${LEVELS[l]}</span><small>${[['2 to 4 changes', 'words, colours, size'], ['3 to 6 changes', '+ fonts, shapes, outline'], ['4 to 8 changes', 'everything incl. shadows']][l - 1].join(' · ')}</small></a>`).join('')}</div></div></div>`;
}
/* =====================================================================
   QUESTION VIEWS — one component per question type.
   The same component is used in solo play, for students in party mode,
   and (read-only) on the teacher's live screen.
   ===================================================================== */
const leaveFns = [];
const onLeave = f => leaveFns.push(f);
const runLeave = () => { while (leaveFns.length) { try { leaveFns.pop()(); } catch (e) { } } };

function mountQuestion(el, pub, o = {}) {
  return pub.type === 'gto' ? mountGTO(el, pub, o) : pub.type === 'bug' ? mountBug(el, pub, o) : mountArr(el, pub, o);
}

function mountGTO(el, pub, o) {
  let sel = null, locked = !!o.readOnly;
  el.innerHTML = `<div class="q q-gto"><div class="code-panel"><div class="code-tab">${LANGNAME[pub.lang]}</div>${codeBlock(pub.code.split('\n'), pub.lang)}</div>
    <div class="ans-panel"><h3>${esc(pub.prompt)}</h3><div class="opts">${pub.options.map((t, i) => `<button class="opt" data-i="${i}"${locked ? ' disabled' : ''}><span class="key">${LETTERS[i]}</span><pre>${esc(t)}</pre></button>`).join('')}</div>
    ${o.readOnly ? '' : `<div class="q-actions"><button class="btn primary" data-act="submit" disabled>${o.submitLabel || 'Submit answer'}</button></div>`}</div></div>`;
  const sub = $('[data-act=submit]', el);
  $('.opts', el).onclick = e => { const b = e.target.closest('.opt'); if (!b || locked) return; sel = +b.dataset.i; $$('.opt', el).forEach(x => x.classList.toggle('sel', x === b)); if (sub) sub.disabled = false; };
  if (sub) sub.onclick = () => { if (sel != null && !locked) o.onSubmit(sel); };
  const lock = () => { locked = true; if (sub) sub.disabled = true; $$('.opt', el).forEach(x => x.disabled = true); };
  return {
    lock, getAnswer: () => sel,
    reveal(correct, chosen) { lock(); $$('.opt', el).forEach((x, i) => { x.classList.toggle('ok', i === correct); x.classList.toggle('no', chosen != null && i === chosen && chosen !== correct); }); },
    showCorrect(correct) { $$('.opt', el).forEach((x, i) => x.classList.toggle('ok', i === correct)); }
  };
}

function mountBug(el, pub, o) {
  let err = null, fix = null, locked = !!o.readOnly;
  const grp = (g, arr, mono) => `<div class="opts sm" data-g="${g}">${arr.map((t, i) => `<button class="opt" data-i="${i}"${locked ? ' disabled' : ''}><span class="key">${LETTERS[i]}</span>${mono ? `<pre>${esc(t.trim())}</pre>` : `<span>${esc(t)}</span>`}</button>`).join('')}</div>`;
  el.innerHTML = `<div class="q q-bug"><div class="code-panel"><div class="code-tab">${esc(pub.title)} · ${LANGNAME[pub.lang]}</div>${codeBlock(pub.lines, pub.lang, { hi: pub.bad })}<p class="code-note">The highlighted line is where the bug is.</p></div>
    <div class="ans-panel"><h4><span class="step">1</span>What is the error?</h4>${grp('err', pub.errOpts, false)}<h4><span class="step">2</span>Choose the fix</h4>${grp('fix', pub.fixOpts, true)}
    ${o.readOnly ? '' : `<div class="q-actions">${o.onHint ? '<button class="btn" data-act="hint">Hint</button>' : ''}<button class="btn" data-act="reset">Reset</button><button class="btn primary" data-act="submit" disabled>${o.submitLabel || 'Submit fix'}</button></div>`}</div></div>`;
  const sub = $('[data-act=submit]', el), upd = () => { if (sub) sub.disabled = err == null || fix == null; };
  el.onclick = e => {
    if (locked) return; const b = e.target.closest('.opt'), a = e.target.closest('[data-act]');
    if (b) { const g = b.parentElement.dataset.g; if (g === 'err') err = +b.dataset.i; else fix = +b.dataset.i; $$('.opt', b.parentElement).forEach(x => x.classList.toggle('sel', x === b)); upd(); }
    else if (a && a.dataset.act === 'submit') { if (err != null && fix != null) o.onSubmit({ err, fix }); }
    else if (a && a.dataset.act === 'hint') o.onHint();
    else if (a && a.dataset.act === 'reset') { err = fix = null; $$('.opt', el).forEach(x => x.classList.remove('sel')); upd(); }
  };
  const lock = () => { locked = true; if (sub) sub.disabled = true; $$('.opt', el).forEach(x => x.disabled = true); };
  return {
    lock, getAnswer: () => err == null || fix == null ? null : { err, fix },
    reveal(c, ch) { lock(); ['err', 'fix'].forEach(g => $$(`[data-g=${g}] .opt`, el).forEach((x, i) => { x.classList.toggle('ok', i === c[g]); x.classList.toggle('no', ch && i === ch[g] && ch[g] !== c[g]); })); },
    showCorrect(c) { ['err', 'fix'].forEach(g => $$(`[data-g=${g}] .opt`, el).forEach((x, i) => x.classList.toggle('ok', i === c[g]))); }
  };
}

function mountArr(el, pub, o) {
  const n = pub.pieces.length; let slots = Array(n).fill(null), locked = !!o.readOnly, marks = null;
  el.innerHTML = `<div class="q q-arr"><div class="arr-prompt"><span class="lang-tag">${LANGNAME[pub.lang]}</span><span>${esc(pub.prompt)}</span></div>
    <div class="arr-grid"><div><div class="lbl">Code pieces <small>click or drag</small></div><div class="pool" data-drop="pool"></div></div><div><div class="lbl">Your answer</div><div class="slots"></div></div></div>
    ${o.readOnly ? '' : `<div class="q-actions">${o.onHint ? '<button class="btn" data-act="hint">Hint</button>' : ''}<button class="btn" data-act="reset">Reset</button><button class="btn primary" data-act="submit" disabled>${o.submitLabel || 'Check'}</button></div>`}<div class="arr-key" hidden></div></div>`;
  const pool = $('.pool', el), sl = $('.slots', el), sub = $('[data-act=submit]', el);
  const piece = (p, from) => `<button type="button" class="piece${marks ? '' : ''}" draggable="${!locked}" data-p="${p}" data-from="${from}"${locked ? ' disabled' : ''}><code>${hl(pub.pieces[p], pub.lang)}</code></button>`;
  function draw() {
    pool.innerHTML = pub.pieces.map((_, i) => slots.includes(i) ? '' : piece(i, 'pool')).join('') || '<span class="muted">All pieces placed</span>';
    sl.innerHTML = slots.map((p, j) => `<div class="slot${marks ? (marks[j] ? ' ok' : ' no') : ''}" data-drop="${j}"><span class="num">${j + 1}</span>${p != null ? piece(p, j) : '<span class="empty"></span>'}</div>`).join('');
    if (sub) sub.disabled = locked || slots.includes(null);
  }
  const put = (p, s) => { const f = slots.indexOf(p); if (f >= 0) { slots[f] = slots[s]; } slots[s] = p; };
  el.addEventListener('click', e => {
    if (locked) return; const pc = e.target.closest('.piece'), a = e.target.closest('[data-act]');
    if (pc) { const p = +pc.dataset.p; if (pc.dataset.from === 'pool') { const s = slots.indexOf(null); if (s >= 0) slots[s] = p; } else slots[+pc.dataset.from] = null; draw(); }
    else if (a && a.dataset.act === 'submit') { const ans = api.getAnswer(); if (ans) o.onSubmit(ans); }
    else if (a && a.dataset.act === 'hint') o.onHint();
    else if (a && a.dataset.act === 'reset') { slots = Array(n).fill(null); marks = null; draw(); }
  });
  el.addEventListener('dragstart', e => { const pc = e.target.closest('.piece'); if (!pc || locked) return; e.dataTransfer.setData('text/plain', pc.dataset.p + ':' + pc.dataset.from); e.dataTransfer.effectAllowed = 'move'; });
  el.addEventListener('dragover', e => { if (e.target.closest('[data-drop]')) e.preventDefault(); });
  el.addEventListener('drop', e => {
    const d = e.target.closest('[data-drop]'); if (!d || locked) return; e.preventDefault();
    const [p, from] = e.dataTransfer.getData('text/plain').split(':'); const pi = +p; if (isNaN(pi)) return;
    if (d.dataset.drop === 'pool') { if (from !== 'pool') slots[+from] = null; } else { const s = +d.dataset.drop; if (from === 'pool') slots[s] = pi; else { const t = slots[s]; slots[s] = pi; slots[+from] = t; } }
    draw();
  });
  const api = {
    lock() { locked = true; draw(); },
    unlock() { locked = false; marks = null; draw(); },
    getAnswer() { return slots.includes(null) ? null : slots.map(i => pub.pieces[i]); },
    current() { return slots.map(i => i == null ? null : pub.pieces[i]); },
    countRight(ans) { return slots.filter((i, j) => i != null && pub.pieces[i] === ans[j]).length; },
    reveal(ans, ok, showKey) {
      locked = true; marks = slots.map((i, j) => i != null && pub.pieces[i] === ans[j]); draw();
      if (!ok && showKey) { const k = $('.arr-key', el); k.hidden = false; k.innerHTML = `<div class="lbl">Correct order</div>${codeBlock(ans, pub.lang)}`; }
    },
    showCorrect(ans) { const k = $('.arr-key', el); k.hidden = false; k.innerHTML = `<div class="lbl">Correct order</div>${codeBlock(ans, pub.lang)}`; }
  };
  draw(); return api;
}

/* =====================================================================
   SOLO RUNNER  (Guess the Output · Bug Hunter · Code Arrangement)
   Nothing is saved. Score only lives until you leave the page.
   ===================================================================== */
function soloRun(el, gk, topic, level) {
  const G = GAMES[gk], n = G.count, qs = genQuestions(gk, topic, level, n), maxTries = gk === 'gto' ? 1 : 2;
  let i = 0, score = 0, tries = 0, hinted = false, finished = false, res = [], ctl = null, tm = null, left = 0;
  const stop = () => { if (tm) { clearInterval(tm); tm = null; } }; onLeave(stop);
  const fmtT = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  function show() {
    tries = 0; hinted = false; finished = false; stop();
    el.innerHTML = `<div class="page"><div class="run"><div class="run-top"><div><h2>${G.name}</h2><div class="chips"><span class="chip">${TOPICS[topic]}</span><span class="chip">Level ${level} · ${LEVELS[level]}</span></div></div>
      <div class="run-meta">${G.soloTime ? '<div class="timer" id="tm" aria-label="Time left"></div>' : ''}<div><div class="meta-l">Question <b>${i + 1}</b> / ${n}</div><div class="bar"><i style="width:${i / n * 100}%"></i></div></div><div class="score"><span>Score</span><b>${score}</b></div></div></div>
      <div id="qm"></div><div id="fb" aria-live="polite"></div></div></div>`;
    ctl = mountQuestion($('#qm', el), qs[i].pub, { onSubmit: submit, onHint: gk === 'gto' ? null : hint });
    if (G.soloTime) { left = G.soloTime[level]; tick(); tm = setInterval(() => { left--; tick(); if (left <= 0 && !finished) { stop(); end(0, false, 'Time is up!'); } }, 1000); }
  }
  function tick() { const t = $('#tm', el); if (t) { t.textContent = fmtT(Math.max(0, left)); t.classList.toggle('low', left <= 10); } }
  function hint() {
    if (finished) return; hinted = true; const q = qs[i]; let t;
    if (gk === 'bug') t = q.hint;
    else { const cur = ctl.current(), j = cur.findIndex((x, k) => x !== q.ans[k]); t = j < 0 ? 'Everything you placed so far is right. Keep going!' : `Slot ${j + 1} should hold: ${q.ans[j]}`; }
    $('#fb', el).innerHTML = `<div class="fb tip"><b>Hint</b><p>${esc(t)}</p><small>Using a hint lowers the points for this question.</small></div>`;
  }
  function submit(a) {
    if (finished) return; const q = qs[i], ok = grade(q, a); tries++;
    if (ok) return end(gk === 'gto' ? 10 : (tries === 1 && !hinted ? 10 : 5), true, '', a);
    if (tries >= maxTries) return end(0, false, '', a);
    let why = 'That is not right yet. Change something and try again.';
    if (gk === 'bug') why = a.err === q.ans.err ? 'The error type is right, but the fix is not.' : a.fix === q.ans.fix ? 'The fix is right, but the error type is not.' : 'Neither answer is right yet.';
    if (gk === 'arr') why = `${ctl.countRight(q.ans)} of ${q.ans.length} pieces are in the right place.`;
    $('#fb', el).innerHTML = `<div class="fb no"><b>Not quite</b><p>${why}</p><small>One more try.</small></div>`;
  }
  function end(pts, ok, note, a) {
    finished = true; stop(); const q = qs[i]; score += pts; res.push({ ok, pts });
    if (gk === 'gto') ctl.reveal(q.ans, a); else if (gk === 'bug') { a ? ctl.reveal(q.ans, a) : (ctl.lock(), ctl.showCorrect(q.ans)); } else { a ? ctl.reveal(q.ans, ok, true) : (ctl.lock(), ctl.showCorrect(q.ans)); }
    const last = i === n - 1;
    $('#fb', el).innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${note || (ok ? 'Correct!' : 'Not this time')}${ok ? ` +${pts} points` : ''}</b><p>${esc(q.why)}</p><div class="row-actions"><button class="btn primary" id="next">${last ? 'See results' : 'Next question'}</button></div></div>`;
    $('.run-top .score b', el).textContent = score; $('#next', el).focus(); $('#next', el).onclick = () => { i++; last ? summary() : show(); };
  }
  function summary() {
    const correct = res.filter(r => r.ok).length;
    el.innerHTML = `<div class="page"><div class="summary"><h3>Round finished</h3><div class="chips center"><span class="chip">${G.name}</span><span class="chip">${TOPICS[topic]}</span><span class="chip">Level ${level}</span></div>
      <div class="bigscore">${score}<small> / ${n * 10} points</small></div><p class="muted">${correct} of ${n} correct</p>
      <div class="dots">${res.map((r, k) => `<span class="dot ${r.ok ? 'ok' : 'no'}" title="Question ${k + 1}: ${r.pts} points">${k + 1}</span>`).join('')}</div>
      <div class="row-actions"><a class="btn primary" href="#/play/${gk}/${topic}/${level}" id="again">Play again (new questions)</a><a class="btn" href="#/games/${gk}">Change topic or level</a><a class="btn" href="#/games">All games</a></div></div></div>`;
    $('#again', el).onclick = e => { e.preventDefault(); soloRun(el, gk, topic, level); };
  }
  show();
}
/* =====================================================================
   PARTY MODE (Guess the Output · Bug Hunter · Code Arrangement)
   Teacher hosts, students join with a code + name. No accounts.

   Supabase Realtime carries messages across browsers when configured.
   Without credentials, BroadcastChannel + localStorage keep the same-browser
   prototype working.
   ===================================================================== */
const Net = {
  bc: null, seen: new Set(), on: null, client: null, channel: null,
  mode: 'local', callbacks: {}, pending: null, storageListening: false,
  init(code, callbacks = {}) {
    const receiver = this.on;
    this.stop();
    this.on = receiver;
    this.seen.clear();
    this.callbacks = callbacks;
    const config = window.MUSTACODE_SUPABASE || {};
    if (config.url && config.anonKey) {
      if (!window.supabase || !window.supabase.createClient) {
        this.report('Supabase Realtime could not load. Check your internet connection and reload.');
        return;
      }
      try {
        this.client = window.supabase.createClient(config.url, config.anonKey);
        this.mode = 'remote';
        const channel = this.client.channel(`mustacode-party-${code}`, { config: { broadcast: { self: false } } })
          .on('broadcast', { event: 'message' }, ({ payload }) => this.recv(payload));
        this.channel = channel;
        channel.subscribe(status => {
          if (this.channel !== channel) return;
          if (status === 'SUBSCRIBED') {
            if (callbacks.onReady) callbacks.onReady();
          } else if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(status)) {
            this.report(`Could not connect to Supabase Realtime (${status}). Check your project URL, public key, and Realtime settings.`);
          }
        });
        return;
      } catch (error) {
        console.error('Could not initialize Supabase Realtime:', error);
        this.report('Could not connect to Supabase Realtime. Check your project URL and public key.');
        return;
      }
    }
    this.mode = 'local';
    try { this.bc = this.bc || new BroadcastChannel('mustacode-party'); this.bc.onmessage = e => this.recv(e.data); } catch (error) { console.error('BroadcastChannel is unavailable:', error); }
    if (!this.storageListening) {
      addEventListener('storage', e => { if (e.key === 'mc-msg' && e.newValue) { try { this.recv(JSON.parse(e.newValue)); } catch (error) { console.error('Could not read party message:', error); } } });
      this.storageListening = true;
    }
    if (this.callbacks.onReady) this.callbacks.onReady();
  },
  send(m) {
    m.mid = uid(); this.seen.add(m.mid);
    if (this.mode === 'remote') {
      if (!this.channel) return this.report('Party connection is not ready. Please try again.');
      try {
        const onError = this.callbacks.onError;
        this.pending = this.channel.send({ type: 'broadcast', event: 'message', payload: m }).then(status => {
          if (status !== 'ok') {
            console.error('Supabase Realtime send failed:', status);
            if (onError) onError('A party message could not be sent. Check your connection and try again.');
          }
        }).catch(error => {
          console.error('Supabase Realtime send failed:', error);
          if (onError) onError('A party message could not be sent. Check your connection and try again.');
        });
      } catch (error) {
        console.error('Supabase Realtime send failed:', error);
        this.report('A party message could not be sent. Check your connection and try again.');
      }
      return;
    }
    if (this.bc) this.bc.postMessage(m);
    try { localStorage.setItem('mc-msg', JSON.stringify(m)); } catch (error) { console.error('Could not send party message through local storage:', error); }
  },
  recv(m) { if (!m || this.seen.has(m.mid)) return; this.seen.add(m.mid); if (this.on && P && P.code && m.code === P.code) this.on(m); },
  report(message) { if (this.callbacks.onError) this.callbacks.onError(message); else console.error(message); },
  stop() {
    const channel = this.channel, client = this.client, pending = this.pending;
    this.channel = null; this.client = null; this.pending = null; this.on = null; this.callbacks = {};
    if (channel && client) {
      const remove = () => client.removeChannel(channel).catch(error => console.error('Could not close party channel:', error));
      if (pending) pending.then(remove); else remove();
    }
  }
};

let P = {};                       // the one party this tab is part of
const BOT_NAMES = ['Aiman', 'Siti', 'Wei', 'Kumar', 'Nur', 'Daniel', 'Mei', 'Hadi', 'Farah', 'Zack', 'Lina', 'Raj'];
const refresh = () => { if (P && P.render) P.render(); };
const fmtClock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const PartySound = {
  enabled: true,
  context: null, musicTimer: null, musicStep: 0,
  updateToggle() {
    const widget = $('#buddy-widget'), active = location.hash.startsWith('#/party');
    if (widget) widget.classList.toggle('in-party', active);
    const button = $('#party-sound'); if (!button) return;
    button.textContent = this.enabled ? 'Sound on' : 'Sound off';
    button.setAttribute('aria-pressed', String(this.enabled));
    button.setAttribute('aria-label', this.enabled ? 'Mute party sound' : 'Enable party sound');
  },
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      if ((P.role === 'host' || P.role === 'student') && P.phase !== 'final' && P.phase !== 'closed') this.startMusic();
      this.effect('click');
    } else this.stopMusic();
    this.updateToggle();
  },
  ensureContext() {
    if (!this.enabled) return false;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    try { this.context = this.context || new Audio(); } catch (error) { console.error('Party audio is unavailable:', error); return false; }
    if (this.context.state === 'suspended') this.context.resume().catch(error => console.error('Could not resume party audio:', error));
    return true;
  },
  tone(frequency, duration, delay, volume, type) {
    const ctx = this.context, start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator(), gain = ctx.createGain();
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain); gain.connect(ctx.destination);
    oscillator.start(start); oscillator.stop(start + duration + 0.02);
  },
  effect(name) {
    if (!this.ensureContext()) return;
    const patterns = {
      click: [[740, 0.06, 0, 0.018, 'sine']],
      join: [[523, 0.13, 0, 0.025, 'sine'], [659, 0.17, 0.1, 0.025, 'sine']],
      start: [[523, 0.13, 0, 0.022, 'triangle'], [659, 0.13, 0.1, 0.022, 'triangle'], [784, 0.22, 0.2, 0.025, 'triangle']],
      question: [[659, 0.1, 0, 0.018, 'sine'], [784, 0.15, 0.08, 0.02, 'sine']],
      correct: [[659, 0.12, 0, 0.025, 'sine'], [784, 0.12, 0.1, 0.025, 'sine'], [988, 0.22, 0.2, 0.028, 'sine']],
      wrong: [[392, 0.12, 0, 0.022, 'sine'], [330, 0.2, 0.1, 0.022, 'sine']],
      finish: [[523, 0.13, 0, 0.022, 'triangle'], [659, 0.13, 0.1, 0.022, 'triangle'], [784, 0.13, 0.2, 0.022, 'triangle'], [1047, 0.28, 0.3, 0.026, 'triangle']]
    };
    (patterns[name] || []).forEach(note => this.tone(...note));
  },
  startMusic() {
    if (!this.ensureContext() || this.musicTimer !== null) return;
    const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 587.33];
    const playStep = () => {
      if (!this.enabled || !this.context) return;
      const step = this.musicStep++ % melody.length, note = melody[step];
      this.tone(note, 0.28, 0, 0.014, 'sine');
      if (step % 4 === 0) this.tone(note / 2, 0.38, 0, 0.005, 'triangle');
    };
    playStep(); this.musicTimer = setInterval(playStep, 420);
  },
  stopMusic() { if (this.musicTimer !== null) clearInterval(this.musicTimer); this.musicTimer = null; },
  stop() { this.stopMusic(); }
};
function initBuddy() {
  const widget = $('#buddy-widget'), button = $('#buddy-button'), bubble = $('#buddy-bubble'), tip = $('#buddy-tip'), close = $('#buddy-close'), sound = $('#party-sound');
  if (!widget || !button || !bubble || !tip || !close || !sound) return;
  const tips = {
    home: ['Pick a small step and try it.', 'A good debugging habit: change one thing at a time.'],
    lessons: ['Change one line, then run it.', 'If something breaks, undo one change at a time.'],
    games: ['Read the prompt before choosing.', 'Take a breath; a careful answer beats a rushed one.'],
    party: ['Use the current code on the teacher screen.', 'Keep the teacher tab open while the class plays.']
  };
  let tipIndex = 0;
  const hide = () => { bubble.hidden = true; button.setAttribute('aria-expanded', 'false'); };
  button.addEventListener('click', () => {
    const route = location.hash.replace(/^#\/?/, '').split('/')[0];
    const section = route === 'play' ? 'games' : route || 'home';
    const options = tips[section] || tips.home;
    tip.textContent = options[tipIndex++ % options.length];
    bubble.hidden = false; button.setAttribute('aria-expanded', 'true');
  });
  close.addEventListener('click', hide);
  sound.addEventListener('click', () => PartySound.toggle());
  document.addEventListener('click', event => { if (!widget.contains(event.target)) hide(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') hide(); });
  PartySound.updateToggle();
}
document.addEventListener('click', event => {
  if (!location.hash.startsWith('#/party')) return;
  const target = event.target.closest('button, a, .opt, .piece, .slot');
  if (target && target.id !== 'party-sound' && !target.disabled) PartySound.effect('click');
}, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) PartySound.stopMusic();
  else if ((P.role === 'host' || P.role === 'student') && P.phase !== 'final' && P.phase !== 'closed') PartySound.startMusic();
});

function partyReset() {
  if (P.role === 'host') { clearInterval(P.timer); (P.botTimers || []).forEach(clearTimeout); Net.send({ t: 'close', code: P.code }); }
  if (P.role === 'student' && P.code) Net.send({ t: 'leave', code: P.code, id: P.id });
  clearInterval(P.joinRetry); clearTimeout(P.joinTimeout);
  P = {}; Net.stop(); PartySound.stop(); setHeader('main');
}
const ranked = players => { const a = Object.values(players).sort((x, y) => y.score - x.score); let r = 0, last = null; a.forEach((p, i) => { if (p.score !== last) { r = i + 1; last = p.score; } p.rank = r; }); return a; };

/* ---------------------------- HOST LOGIC ---------------------------- */
function hostCreate(o) {
  partyReset();
  P = { role: 'host', code: String(int(100000, 999999)), ...o, phase: 'lobby', players: {}, qs: genQuestions(o.game, o.topic, o.level, o.count), qi: -1, remaining: 0, paused: false, answers: {}, botTimers: [], timer: null, lastSec: -1 };
  PartySound.startMusic(); PartySound.effect('start');
  Net.on = hostRecv;
  const code = P.code;
  Net.init(P.code, {
    onReady: () => { if (P.role === 'host' && P.code === code) { P.connected = true; refresh(); } },
    onError: message => { if (P.role === 'host' && P.code === code) { P.connected = false; P.connectionError = message; refresh(); } }
  });
}
function hostRecv(m) {
  if (m.t === 'join') {
    if (P.phase !== 'lobby') return Net.send({ t: 'reject', code: P.code, to: m.id, why: 'This game has already started.' });
    const nm = String(m.name || '').trim().slice(0, 16);
    if (!nm) return Net.send({ t: 'reject', code: P.code, to: m.id, why: 'Please type a name.' });
    if (Object.values(P.players).some(p => p.name.toLowerCase() === nm.toLowerCase() && p.id !== m.id)) return Net.send({ t: 'reject', code: P.code, to: m.id, why: 'That name is already taken. Try another one.' });
    PartySound.effect('join');
    P.players[m.id] = { id: m.id, name: nm, score: 0 };
    Net.send({ t: 'joined', code: P.code, to: m.id, game: P.game, topic: P.topic, level: P.level, count: P.count });
    Net.send({ t: 'lobby', code: P.code, n: Object.keys(P.players).length }); refresh();
  } else if (m.t === 'leave') { if (P.phase === 'lobby') { delete P.players[m.id]; Net.send({ t: 'lobby', code: P.code, n: Object.keys(P.players).length }); refresh(); } }
  else if (m.t === 'ans') { if (P.phase === 'question' && !P.paused && P.players[m.id] && !P.answers[m.id]) record(m.id, grade(P.qs[P.qi], m.a)); }
}
function addBots() {
  const free = BOT_NAMES.filter(n => !Object.values(P.players).some(p => p.name === n));
  sample(free, Math.min(5, free.length)).forEach(n => { const id = 'bot-' + uid(); P.players[id] = { id, name: n, score: 0, bot: true }; });
  Net.send({ t: 'lobby', code: P.code, n: Object.keys(P.players).length }); refresh();
}
function hostStart() {
  if (!Object.keys(P.players).length) return false;
  PartySound.effect('start');
  Net.send({ t: 'start', code: P.code }); hostNext(); return true;
}
function hostNext() {
  P.qi++; if (P.qi >= P.qs.length) return hostFinal();
  P.phase = 'question'; P.answers = {}; P.remaining = P.time; P.paused = false; P.lastSec = -1;
  Net.send({ t: 'q', code: P.code, index: P.qi, total: P.qs.length, pub: P.qs[P.qi].pub, time: P.time });
  const pc = { 1: .8, 2: .65, 3: .5 }[P.level];
  P.botTimers = Object.values(P.players).filter(p => p.bot).map(b => {
    const go = () => { if (P.phase !== 'question' || P.answers[b.id]) return; if (P.paused) return setTimeout(go, 500); record(b.id, Math.random() < pc); };
    return setTimeout(go, (1.5 + Math.random() * Math.max(1, P.time * 0.7)) * 1000);
  });
  clearInterval(P.timer);
  P.timer = setInterval(() => {
    if (P.phase !== 'question' || P.paused) return; P.remaining = Math.max(0, P.remaining - 0.25);
    const sec = Math.ceil(P.remaining); if (sec !== P.lastSec) { P.lastSec = sec; Net.send({ t: 'tick', code: P.code, remaining: P.remaining, paused: false }); const t = $('#htm'); if (t) { t.textContent = fmtClock(P.remaining); t.classList.toggle('low', P.remaining <= 10); } }
    if (P.remaining <= 0) hostReveal();
  }, 250);
  refresh();
}
function record(id, ok) {
  P.answers[id] = { ok, pts: ok ? Math.round(1000 * (0.5 + 0.5 * P.remaining / P.time)) : 0 };
  const n = Object.keys(P.answers).length, tot = Object.keys(P.players).length, a = $('#ac'), b = $('#ab');
  if (a) a.textContent = n; if (b) b.style.width = (n / tot * 100) + '%';
  if (n >= tot) setTimeout(hostReveal, 700);
}
function hostTogglePause() {
  if (P.phase !== 'question') return; P.paused = !P.paused;
  Net.send({ t: 'tick', code: P.code, remaining: P.remaining, paused: P.paused }); refresh();
}
function hostReveal() {
  if (P.phase !== 'question') return; clearInterval(P.timer); (P.botTimers || []).forEach(clearTimeout); P.phase = 'reveal';
  const q = P.qs[P.qi], results = {}; let c = 0, w = 0;
  Object.values(P.players).forEach(p => { const a = P.answers[p.id]; if (a) { p.score += a.pts; a.ok ? c++ : w++; } });
  P.stats = { c, w, none: Object.keys(P.players).length - c - w };
  const board = ranked(P.players);
  Object.values(P.players).forEach(p => { const a = P.answers[p.id]; results[p.id] = { ok: a ? a.ok : false, answered: !!a, pts: a ? a.pts : 0, total: p.score, rank: p.rank }; });
  P.revealMsg = { t: 'reveal', code: P.code, index: P.qi, results, correctText: answerText(q), why: q.why, last: P.qi === P.qs.length - 1 };
  Net.send(P.revealMsg); refresh();
}
function hostFinal() {
  clearInterval(P.timer); (P.botTimers || []).forEach(clearTimeout); P.phase = 'final';
  PartySound.effect('finish'); PartySound.stopMusic();
  const board = ranked(P.players).map(p => ({ id: p.id, name: p.name, score: p.score, rank: p.rank }));
  Net.send({ t: 'final', code: P.code, board }); refresh();
}

/* --------------------------- STUDENT LOGIC --------------------------- */
function studentJoin(code, name, fail) {
  partyReset(); const id = uid();
  P = { role: 'student', code: String(code).trim(), id, name: name.trim().slice(0, 16), phase: 'joining', score: 0, n: 1 };
  PartySound.startMusic();
  let ok = false;
  const joinMessage = { t: 'join', code: P.code, id, name: P.name };
  const stopJoining = () => { clearInterval(P.joinRetry); clearTimeout(P.joinTimeout); };
  Net.on = m => {
    if (m.to && m.to !== P.id) return;
    if (m.t === 'joined') { ok = true; stopJoining(); PartySound.effect('join'); Object.assign(P, { game: m.game, topic: m.topic, level: m.level, count: m.count, phase: 'waiting' }); Net.on = studentRecv; location.hash = '#/party/play'; }
    else if (m.t === 'reject') { ok = true; stopJoining(); fail(m.why); P = {}; Net.stop(); PartySound.stop(); }
  };
  Net.init(P.code, {
    onReady: () => {
      if (P.phase !== 'joining') return;
      clearInterval(P.joinRetry);
      Net.send(joinMessage);
      P.joinRetry = setInterval(() => { if (!ok && P.phase === 'joining') Net.send(joinMessage); }, 1000);
    },
    onError: message => {
      if (P.phase === 'joining') { ok = true; stopJoining(); fail(message); P = {}; Net.stop(); PartySound.stop(); }
    }
  });
  P.joinTimeout = setTimeout(() => {
    if (!ok && P.phase === 'joining') {
      stopJoining();
      fail(Net.mode === 'remote'
        ? 'No party found with that code. Check the code and make sure the teacher is connected and the party is still open.'
        : 'No party found with that code. Check the code, and make sure the teacher\'s tab is still open in the same browser.');
      P = {}; Net.stop(); PartySound.stop();
    }
  }, 10000);
}
function studentRecv(m) {
  if (m.to && m.to !== P.id) return;
  if (m.t === 'lobby') { P.n = m.n; if (P.phase === 'waiting') { const e = $('#pn'); if (e) e.textContent = m.n; } }
  else if (m.t === 'q') { PartySound.effect('question'); Object.assign(P, { phase: 'question', index: m.index, total: m.total, pub: m.pub, time: m.time, remaining: m.time, paused: false, locked: false }); refresh(); }
  else if (m.t === 'tick') { P.remaining = m.remaining; P.paused = m.paused; const t = $('#ptm'); if (t) { t.textContent = fmtClock(m.remaining); t.classList.toggle('low', m.remaining <= 10); } const pb = $('#pausebar'); if (pb) pb.hidden = !m.paused; }
  else if (m.t === 'reveal') { const r = m.results[P.id] || { ok: false, pts: 0, total: P.score, rank: '-' }; PartySound.effect(r.ok ? 'correct' : 'wrong'); P.score = r.total; P.res = { ...r, correctText: m.correctText, why: m.why, last: m.last }; P.phase = 'result'; setHeader('min', `${P.name} · ${P.score} pts`); refresh(); }
  else if (m.t === 'final') { PartySound.effect('finish'); PartySound.stopMusic(); P.phase = 'final'; P.board = m.board; refresh(); }
  else if (m.t === 'close') { if (P.phase !== 'final') { PartySound.stopMusic(); P.phase = 'closed'; refresh(); } }
}

/* ------------------------------ VIEWS ------------------------------ */
function podiumHTML(board, meId) {
  const slot = (p, cls, rk) => p ? `<div class="pod ${cls}${p.id === meId ? ' me' : ''}"><div class="pn">${esc(p.name)}</div><div class="pp">${p.score} pts</div><div class="pb"><b>${rk}</b></div></div>` : `<div class="pod ${cls} empty"></div>`;
  const rest = board.slice(3);
  return `<div class="podium">${slot(board[1], 'p2', board[1] ? board[1].rank : 2)}${slot(board[0], 'p1', board[0] ? board[0].rank : 1)}${slot(board[2], 'p3', board[2] ? board[2].rank : 3)}</div>
    <ol class="lb rest" start="4">${rest.map(p => `<li class="${p.id === meId ? 'me' : ''}"><span class="rk">${p.rank}</span><span class="nm">${esc(p.name)}</span><span class="sc">${p.score} pts</span></li>`).join('')}</ol>`;
}
const lbRows = (players, n = 5) => { const all0 = Object.values(players).every(p => !p.score); return ranked(players).slice(0, n).map(p => `<li><span class="rk">${all0 ? '·' : p.rank}</span><span class="nm">${esc(p.name)}</span><span class="sc">${p.score} pts</span></li>`).join('') || '<li class="muted">No players yet</li>'; };

/* ---- host: setup ---- */
function renderPartySetup(host) {
  partyReset(); P = {}; host.innerHTML = ''; const el = document.createElement('div'); host.appendChild(el); const cfg = { game: 'gto', topic: 'js', level: 1, count: 10, time: 30 };
  const timeOpts = [20, 30, 45, 60, 90, 120];
  const paint = () => {
    el.innerHTML = `<div class="page narrow-page"><a class="back" href="#/party">‹ Party Mode</a><h1>Create a party</h1>
    <div class="step-block"><h4><span class="step">1</span>Choose a game</h4><div class="game-pick">${['gto', 'bug', 'arr'].map(k => `<button class="pick ${cfg.game === k ? 'on' : ''}" data-game="${k}"><b>${GAMES[k].name}</b><span>${GAMES[k].blurb}</span></button>`).join('')}</div>
    <p class="muted small">Live Page Lab is solo only, because there is no single right answer to score in a class race.</p></div>
    <div class="step-block"><h4><span class="step">2</span>Choose a topic</h4><div class="seg lg">${Object.entries(TOPICS).map(([k, v]) => `<button data-topic="${k}" class="${cfg.topic === k ? 'on' : ''}">${v}</button>`).join('')}</div></div>
    <div class="step-block"><h4><span class="step">3</span>Difficulty</h4><div class="seg lg">${[1, 2, 3].map(l => `<button data-level="${l}" class="${cfg.level === l ? 'on' : ''}">Level ${l} · ${LEVELS[l]}</button>`).join('')}</div>
    <p class="muted small">Every question is generated fresh, so no two parties are the same.</p></div>
    <div class="step-block two"><div><h4><span class="step">4</span>Questions</h4><div class="seg">${[5, 8, 10, 15].map(c => `<button data-count="${c}" class="${cfg.count === c ? 'on' : ''}">${c}</button>`).join('')}</div></div>
    <div><h4><span class="step">5</span>Time per question</h4><div class="seg">${timeOpts.map(c => `<button data-time="${c}" class="${cfg.time === c ? 'on' : ''}">${c}s</button>`).join('')}</div></div></div>
    <div class="row-actions between"><a class="btn" href="#/party">Back</a><button class="btn primary lg" id="create">Create party</button></div></div>`;
  };
  paint();
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.game) { cfg.game = d.game; cfg.time = GAMES[d.game].time[cfg.level]; }
    else if (d.topic) cfg.topic = d.topic; else if (d.level) { cfg.level = +d.level; cfg.time = GAMES[cfg.game].time[cfg.level]; }
    else if (d.count) cfg.count = +d.count; else if (d.time) cfg.time = +d.time;
    else if (b.id === 'create') { hostCreate(cfg); return renderHost(host); }
    paint();
  };
}

/* ---- host: lobby / live / final ---- */
function renderHost(el) {
  el = el || $('#app'); P.render = () => renderHost(el); setHeader('main');
  const G = GAMES[P.game], ids = Object.keys(P.players || {});
  if (P.phase === 'lobby') {
    const url = location.href.split('#')[0] + '#/party/join';
    el.innerHTML = `<div class="page"><div class="lobby"><section class="panel codecard"><div class="muted">Students go to</div><div class="joinurl">${esc(url)}</div><div class="muted">and enter the party code</div><div class="bigcode" aria-label="Party code">${P.code}</div>
      <div class="gameinfo"><b>${G.name}</b><span>${TOPICS[P.topic]} · Level ${P.level} · ${P.count} questions · ${P.time}s each</span></div>
      ${P.connectionError ? `<p class="note">${esc(P.connectionError)}</p>` : Net.mode === 'remote' ? `<p class="note">${P.connected ? 'Connected. Students can join from another browser or device.' : 'Connecting to the party service…'}</p>` : '<p class="note">Same-browser prototype: students must open the site in another tab of this browser. Configure Supabase to allow other browsers and devices to join.</p>'}
      </section>
      <section class="panel"><div class="panel-h"><h3>Players joined <span class="count">${ids.length}</span></h3><button class="btn sm" id="bots">+ Add 5 demo students</button></div>
      <div class="chips-grid">${ids.map(id => `<span class="pchip${P.players[id].bot ? ' bot' : ''}">${esc(P.players[id].name)}${P.players[id].bot ? '<small>demo</small>' : ''}</span>`).join('') || '<p class="muted">Waiting for students to join…</p>'}</div></section></div>
      <div class="row-actions between"><button class="btn" id="cancel">Cancel</button><button class="btn primary lg" id="start" ${ids.length && P.connected ? '' : 'disabled'}>Start game</button></div></div>`;
    $('#bots').onclick = addBots; $('#cancel').onclick = () => { partyReset(); location.hash = '#/party'; };
    $('#start').onclick = () => hostStart();
  } else if (P.phase === 'final') {
    const board = ranked(P.players).map(p => ({ id: p.id, name: p.name, score: p.score, rank: p.rank }));
    el.innerHTML = `<div class="page final"><h1>Final leaderboard</h1><p class="muted center">${G.name} · ${TOPICS[P.topic]} · Level ${P.level}</p>${podiumHTML(board)}<div class="row-actions center"><a class="btn primary" href="#/party/host" id="again">Play again</a><a class="btn" href="#/">Back to home</a></div></div>`;
    $('#again').onclick = e => { e.preventDefault(); partyReset(); renderPartySetup(el); };
  } else {
    const q = P.qs[P.qi], reveal = P.phase === 'reveal', n = ids.length, got = Object.keys(P.answers).length, last = P.qi === P.qs.length - 1, S = P.stats || {};
    el.innerHTML = `<div class="page live"><div class="live-top panel"><div><b>${G.name}</b> <span class="chip">${TOPICS[P.topic]}</span> <span class="chip">Level ${P.level}</span></div><div class="live-q">Question <b>${P.qi + 1}</b> / ${P.qs.length}</div><div class="timer big ${P.remaining <= 10 ? 'low' : ''}" id="htm">${reveal ? 'Done' : fmtClock(P.remaining)}</div></div>
      <div class="live-grid"><section class="panel"><h4>What students see now</h4><div class="live-q-wrap" id="hq"></div>
      <div class="answered"><div><b id="ac">${got}</b> of ${n} answered</div><div class="bar"><i id="ab" style="width:${n ? got / n * 100 : 0}%"></i></div></div>
      ${reveal ? `<div class="reveal"><div class="rv-bars">${[['Correct', S.c, 'ok'], ['Wrong', S.w, 'no'], ['No answer', S.none, 'none']].map(([l, v, c]) => `<div class="rvb ${c}"><span>${l}</span><div class="bar"><i style="width:${n ? v / n * 100 : 0}%"></i></div><b>${v}</b></div>`).join('')}</div><div class="fb ok"><b>Correct answer</b><pre>${esc(answerText(q))}</pre><p>${esc(q.why)}</p></div></div>` : ''}</section>
      <section class="panel"><h4>Live leaderboard</h4><ol class="lb">${lbRows(P.players)}</ol></section></div>
      <div class="live-ctrl">${reveal ? '' : `<button class="btn" id="pause">${P.paused ? 'Resume' : 'Pause'}</button><button class="btn" id="skip">Skip (show answer)</button>`}<span class="grow"></span>
      <button class="btn primary" id="nextq" ${reveal ? '' : 'disabled'}>${last ? 'Final results' : 'Next question'}</button><button class="btn danger" id="end">End game</button></div></div>`;
    const ctl = mountQuestion($('#hq'), q.pub, { readOnly: true }); if (reveal) ctl.showCorrect(q.ans);
    const g = id => $('#' + id);
    if (g('pause')) g('pause').onclick = hostTogglePause; if (g('skip')) g('skip').onclick = hostReveal;
    g('nextq').onclick = hostNext; g('end').onclick = () => { if (confirm('End the game now and show the final leaderboard?')) hostFinal(); };
  }
}

/* ---- student: join form ---- */
function renderJoin(el, prefill) {
  partyReset();
  el.innerHTML = `<div class="page join"><div class="joincard"><h1>Join a party</h1><p class="muted">No account needed. Just a code and a name.</p>
    <label>Party code<input id="jcode" inputmode="numeric" maxlength="6" placeholder="6-digit code" value="${esc(prefill || '')}" autocomplete="off"></label>
    <label>Your name<input id="jname" maxlength="16" placeholder="Shown on the leaderboard" autocomplete="off"></label>
    <div class="err" id="jerr" role="alert" hidden></div><button class="btn primary lg block" id="jgo">Join</button><a class="textlink" href="#/party">Back</a></div></div>`;
  const go = () => {
    const code = $('#jcode').value.trim(), name = $('#jname').value.trim(), er = $('#jerr'); er.hidden = true;
    if (!/^\d{6}$/.test(code)) { er.textContent = 'Enter the 6-digit code from your teacher.'; er.hidden = false; return; }
    if (!name) { er.textContent = 'Please type your name.'; er.hidden = false; return; }
    const b = $('#jgo'); b.disabled = true; b.textContent = 'Joining…';
    studentJoin(code, name, why => { er.textContent = why; er.hidden = false; b.disabled = false; b.textContent = 'Join'; });
  };
  $('#jgo').onclick = go; $('#jname').onkeydown = $('#jcode').onkeydown = e => { if (e.key === 'Enter') go(); };
  (prefill ? $('#jname') : $('#jcode')).focus();
}

/* ---- student: everything after joining ---- */
function renderStudent(el) {
  el = el || $('#app'); if (P.role !== 'student') { location.hash = '#/party/join'; return; }
  P.render = () => renderStudent(el); const G = GAMES[P.game];
  setHeader('min', `${P.name} · ${P.score} pts`);
  if (P.phase === 'waiting') {
    el.innerHTML = `<div class="page center-page"><h1>You are in, ${esc(P.name)}!</h1><p class="lead">Waiting for the teacher to start…</p><div class="codepill">Party ${P.code}</div><p class="muted"><b id="pn">${P.n}</b> player${P.n === 1 ? '' : 's'} joined</p>
      <div class="chips center"><span class="chip">${G.name}</span><span class="chip">${TOPICS[P.topic]}</span><span class="chip">Level ${P.level}</span></div></div>`;
  } else if (P.phase === 'question') {
    el.innerHTML = `<div class="page"><div class="run"><div class="run-top"><div><h2>${G.name}</h2><div class="chips"><span class="chip">${TOPICS[P.topic]}</span><span class="chip">Level ${P.level}</span></div></div>
      <div class="run-meta"><div class="timer" id="ptm">${fmtClock(P.remaining)}</div><div><div class="meta-l">Question <b>${P.index + 1}</b> / ${P.total}</div><div class="bar"><i style="width:${P.index / P.total * 100}%"></i></div></div></div></div>
      <div id="pausebar" class="fb tip" ${P.paused ? '' : 'hidden'}><b>Paused by the teacher</b></div><div id="qm"></div><div id="fb"></div></div></div>`;
    const ctl = mountQuestion($('#qm'), P.pub, { submitLabel: 'Lock in answer', onSubmit: a => { if (P.paused || P.locked) return; P.locked = true; Net.send({ t: 'ans', code: P.code, id: P.id, a }); ctl.lock(); $('#fb').innerHTML = '<div class="fb tip"><b>Answer locked in</b><p>Waiting for the rest of the class…</p></div>'; } });
  } else if (P.phase === 'result') {
    const r = P.res;
    el.innerHTML = `<div class="page center-page"><div class="resultcard ${r.ok ? 'ok' : 'no'}"><div class="rtitle">${r.ok ? 'Correct!' : r.answered ? 'Incorrect' : 'Time ran out'}</div><div class="rpts">${r.ok ? '+' + r.pts + ' points' : '0 points'}</div>
      <hr><div class="rrank">Your rank <b>#${r.rank}</b></div><div class="rtot">Total score ${r.total}</div>
      ${r.ok ? '' : `<div class="rans"><small>Right answer</small><pre>${esc(r.correctText)}</pre></div>`}<p class="why">${esc(r.why)}</p></div><p class="muted">${r.last ? 'That was the last question…' : 'Waiting for the next question…'}</p></div>`;
  } else if (P.phase === 'final') {
    el.innerHTML = `<div class="page final"><h1>Final leaderboard</h1><p class="muted center">${G.name} · ${TOPICS[P.topic]} · Level ${P.level}</p>${podiumHTML(P.board, P.id)}<div class="row-actions center"><a class="btn primary" href="#/">Back to home</a></div></div>`;
  } else if (P.phase === 'closed') {
    el.innerHTML = `<div class="page center-page"><h1>The teacher ended the party</h1><div class="row-actions center"><a class="btn primary" href="#/">Back to home</a></div></div>`;
  }
}
/* small safe wrapper: storage can be blocked (private mode, file://) */
const keep = { set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { keep.m = keep.m || {}; keep.m[k] = v; } }, take(k) { let v = null; try { v = sessionStorage.getItem(k); sessionStorage.removeItem(k); } catch (e) { v = (keep.m || {})[k] || null; if (keep.m) delete keep.m[k]; } return v; } };

/* =====================================================================
   HEADER + ROUTER + PAGES
   ===================================================================== */
let NAV = 'Home';
function setHeader(variant, right) {
  const h = $('#top'); if (!h) return;
  const mark = `<span class="logo" aria-hidden="true">&lt;/&gt;</span><span class="word">MUSTA<b>CODE</b></span>`;
  if (variant === 'min') {
    h.innerHTML = `<div class="bar-in"><span class="brand">${mark}</span><span class="who">${esc(right || '')}</span></div>`;
    PartySound.updateToggle();
    return;
  }
  h.innerHTML = `<div class="bar-in"><a class="brand" href="#/" aria-label="MUSTACODE home">${mark}</a>
    <nav aria-label="Main">${[['Home', '#/'], ['Lessons', '#/lessons'], ['Games', '#/games'], ['Party Mode', '#/party']].map(([n, u]) => `<a href="${u}" class="${n === NAV ? 'on' : ''}"${n === NAV ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></div>`;
  PartySound.updateToggle();
}

const LVL_NOTE = { 1: 'Warm-up. One idea at a time.', 2: 'Mixing a few ideas together.', 3: 'Trickier. Read carefully.' };

function pageHome(el) {
  el.innerHTML = `<div class="page home"><section class="hero"><div class="hero-text"><p class="eyebrow">Basic web development · HTML · CSS · JavaScript</p>
    <h1>Learn the web by <mark>playing</mark> with it.</h1><p class="lead">Short lessons, four minigames, and a race mode for the classroom. No account, nothing to install, nothing saved.</p></div>
    <nav class="hero-links" aria-label="Start here">
      <a class="big-link" href="#/lessons"><span class="n">01</span><span class="t"><b>Lessons</b><small>HTML, CSS and JavaScript basics you can edit and run</small></span><span class="arr">→</span></a>
      <a class="big-link" href="#/games"><span class="n">02</span><span class="t"><b>Games</b><small>Four minigames to practise, with fresh random questions</small></span><span class="arr">→</span></a>
      <a class="big-link" href="#/party"><span class="n">03</span><span class="t"><b>Party Mode</b><small>Play together as a class and race up the leaderboard</small></span><span class="arr">→</span></a></nav></section>
    <section class="joinstrip"><div><b>Have a party code from your teacher?</b><span>Join with just your name.</span></div><form id="jf" autocomplete="off"><input id="hc" inputmode="numeric" maxlength="6" placeholder="6-digit code" aria-label="Party code"><button class="btn primary">Join</button></form></section></div>`;
  $('#jf').onsubmit = e => { e.preventDefault(); keep.set('mc-code', $('#hc').value.trim()); location.hash = '#/party/join'; };
}

function pageLessons(el) {
  el.innerHTML = `<div class="page"><h1>Lessons</h1><p class="lead">Pick a subject. Every lesson has code you can change and run right on the page.</p>
    <div class="cards3">${Object.entries(LESSONS).map(([k, L], i) => `<article class="card lesson-card"><div class="n">${String(i + 1).padStart(2, '0')}</div><h2>${L.name}</h2><p>${L.tagline}</p>
    <ol>${L.topics.map(t => `<li>${t.t}</li>`).join('')}</ol><a class="btn primary" href="#/lessons/${k}/1">Start ${L.name}</a></article>`).join('')}</div>
    <div class="callout"><span>Ready to practise what you learned?</span><a class="btn" href="#/games">Go to Games</a></div></div>`;
}

function pageLesson(el, subj, idx) {
  const L = LESSONS[subj]; if (!L) return page404(el); idx = Math.min(Math.max(1, +idx || 1), L.topics.length); const T = L.topics[idx - 1];
  el.innerHTML = `<div class="page lesson-page"><div class="subject-tabs" role="tablist">${Object.entries(LESSONS).map(([k, x]) => `<a role="tab" class="${k === subj ? 'on' : ''}" href="#/lessons/${k}/1">${x.name}</a>`).join('')}<span class="grow"></span><span class="muted">Topic ${idx} of ${L.topics.length}</span></div>
    <div class="lesson-grid"><aside class="side"><h4>${L.name} lessons</h4><ol class="topics">${L.topics.map((t, i) => `<li><a class="${i + 1 === idx ? 'on' : ''}" href="#/lessons/${subj}/${i + 1}"><span>${i + 1}</span>${t.t}</a></li>`).join('')}</ol><a class="textlink" href="#/lessons">‹ All lessons</a></aside>
    <article class="lesson"><h1>${idx}. ${T.t}</h1>${T.p.map(p => `<p>${esc(p).replace(/&lt;(\/?[a-z0-9]+)&gt;/gi, '<code>&lt;$1&gt;</code>')}</p>`).join('')}
      <div class="try"><div class="try-h"><b>Try it</b><span class="tip">${esc(T.tip)}</span><span class="grow"></span><button class="btn sm" id="rst">Reset code</button><button class="btn sm primary" id="run">Run ▶</button></div>
      <div class="try-grid"><textarea id="code" spellcheck="false" aria-label="Editable code">${esc(T.code)}</textarea><div class="result"><div class="rtab">Result</div><iframe id="frame" sandbox="allow-scripts" title="Result"></iframe>${subj === 'js' ? '<div class="rtab">Console</div><pre id="con" class="con"></pre>' : ''}</div></div></div>
      <div class="lesson-nav">${idx > 1 ? `<a class="btn" href="#/lessons/${subj}/${idx - 1}">‹ Previous</a>` : '<span></span>'}<a class="btn" href="#/games">Practise in Games</a>${idx < L.topics.length ? `<a class="btn primary" href="#/lessons/${subj}/${idx + 1}">Next ›</a>` : `<a class="btn primary" href="#/lessons/${subj === 'html' ? 'css' : subj === 'css' ? 'js' : 'html'}/1">Next subject ›</a>`}</div></article></div></div>`;
  const ta = $('#code'), fr = $('#frame'), con = $('#con');
  const run = () => { if (con) con.textContent = ''; fr.srcdoc = lessonFrameDoc(subj, ta.value); };
  const onMsg = e => { if (e.source === fr.contentWindow && e.data && e.data.lab === 'log' && con) con.textContent += (con.textContent ? '\n' : '') + e.data.v; };
  addEventListener('message', onMsg); onLeave(() => removeEventListener('message', onMsg));
  $('#run').onclick = run; $('#rst').onclick = () => { ta.value = T.code; run(); };
  ta.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') run(); };
  run();
}

function pageGames(el) {
  el.innerHTML = `<div class="page"><h1>Games</h1><p class="lead">Four ways to practise. Questions are generated fresh every time, so you will never get the same round twice.</p>
    <div class="cards2">${Object.values(GAMES).map((g, i) => `<article class="card game-card"><div class="gnum">${String(i + 1).padStart(2, '0')}</div><div class="gbody"><h2>${g.name}</h2><p>${g.blurb}</p>
    <div class="chips"><span class="chip">Solo</span>${g.party ? '<span class="chip accent">Party mode</span>' : ''}</div></div><a class="btn primary" href="#/games/${g.key}">Play</a></article>`).join('')}</div></div>`;
}

function pageIntro(el, key) {
  const g = GAMES[key]; if (!g) return page404(el); const cfg = { topic: 'html', level: 1 };
  const right = key === 'lab'
    ? `<div class="setup-card"><h3>Choose a mode</h3><a class="modebtn" href="#/play/lab/play"><b>Sandbox</b><span>Free play. Change anything and watch the page react.</span></a><a class="modebtn" href="#/play/lab/quiz"><b>Quiz</b><span>5 random goal pages. Match each one for stars.</span></a>
       <p class="muted small">Live Page Lab is solo only. There is nothing to score in a class race.</p></div>`
    : `<div class="setup-card"><h3>Set up your round</h3><div class="lbl">Topic</div><div class="seg lg" id="sTopic">${Object.entries(TOPICS).map(([k, v]) => `<button data-v="${k}" class="${k === cfg.topic ? 'on' : ''}">${v}</button>`).join('')}</div>
       <div class="lbl">Difficulty</div><div class="seg lg" id="sLevel">${[1, 2, 3].map(l => `<button data-v="${l}" class="${l === cfg.level ? 'on' : ''}">Level ${l}</button>`).join('')}</div><p class="muted small" id="lvn">${LEVELS[1]}: ${LVL_NOTE[1]} ${g.count} questions, all random.</p>
       <a class="btn primary lg block" id="go" href="#/play/${key}/html/1">Play solo</a>${g.party ? '<p class="muted small">Playing with your class? Use <a href="#/party">Party Mode</a>.</p>' : ''}</div>`;
  el.innerHTML = `<div class="page"><a class="back" href="#/games">‹ All games</a><div class="intro-grid"><div><h1>${g.name}</h1><p class="lead">${g.blurb}</p><h4>How to play</h4><ol class="how">${g.how.map(x => `<li>${x}</li>`).join('')}</ol></div>${right}</div></div>`;
  if (key !== 'lab') {
    const upd = () => { $('#go').href = `#/play/${key}/${cfg.topic}/${cfg.level}`; $('#lvn').textContent = `${LEVELS[cfg.level]}: ${LVL_NOTE[cfg.level]} ${g.count} questions, all random.`; };
    $('#sTopic').onclick = e => { const b = e.target.closest('button'); if (!b) return; cfg.topic = b.dataset.v; $$('#sTopic button').forEach(x => x.classList.toggle('on', x === b)); upd(); };
    $('#sLevel').onclick = e => { const b = e.target.closest('button'); if (!b) return; cfg.level = +b.dataset.v; $$('#sLevel button').forEach(x => x.classList.toggle('on', x === b)); upd(); };
  }
}

function pageParty(el) {
  el.innerHTML = `<div class="page"><h1>Party Mode</h1><p class="lead">Play one game together as a class. Everyone answers on their own device, and points go to a live leaderboard.</p>
    <div class="cards2"><article class="card role-card"><h2>I am a teacher</h2><p>Create a party, choose a game and topic, and run it from the front.</p><a class="btn primary lg" href="#/party/host">Create party</a></article>
    <article class="card role-card"><h2>I am a student</h2><p>Join with the 6-digit code on the teacher's screen and type your name.</p><a class="btn lg" href="#/party/join">Join party</a></article></div>
    <p class="muted center">No login needed. Party mode works with Guess the Output, Bug Hunter and Code Arrangement.</p></div>`;
}
const page404 = el => { el.innerHTML = `<div class="page center-page"><h1>Page not found</h1><a class="btn primary" href="#/">Back to home</a></div>`; };

function route() {
  runLeave();
  const parts = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean), [a, b, c, d] = parts, app = $('#app');
  if (P.role === 'host' && !(a === 'party' && b === 'host')) partyReset();
  if (P.role === 'student' && !(a === 'party' && b === 'play')) partyReset();
  scrollTo(0, 0);
  NAV = a === 'lessons' ? 'Lessons' : (a === 'games' || a === 'play') ? 'Games' : a === 'party' ? 'Party Mode' : 'Home';
  setHeader('main'); app.className = ''; document.title = 'MUSTACODE';
  if (!a) return pageHome(app);
  if (a === 'lessons') return b ? pageLesson(app, b, c) : pageLessons(app);
  if (a === 'games') return b ? pageIntro(app, b) : pageGames(app);
  if (a === 'play') {
    if (b === 'lab') { app.className = 'wide'; return renderLab(app, c === 'quiz' ? 'quiz' : 'play', +d || 0); }
    if (GAMES[b] && TOPICS[c] && [1, 2, 3].includes(+d)) return soloRun(app, b, c, +d);
    return page404(app);
  }
  if (a === 'party') {
    if (!b) return pageParty(app);
    if (b === 'host') { app.className = 'wide'; return P.role === 'host' ? renderHost(app) : renderPartySetup(app); }
    if (b === 'join') { return renderJoin(app, keep.take('mc-code')); }
    if (b === 'play') return renderStudent(app);
  }
  page404(app);
}
initBuddy();
addEventListener('hashchange', route);
addEventListener('DOMContentLoaded', route);
