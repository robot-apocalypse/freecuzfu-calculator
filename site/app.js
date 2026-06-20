let expr = '';
let isDeg = true;
let afterCalc = false;

const exprEl   = document.getElementById('expr-display');
const resultEl = document.getElementById('result-display');
const degBtn   = document.getElementById('deg-rad-btn');

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

function safeEval(e) {
  const js = e
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^/g, '**')
    .replace(/π/g, 'Math.PI')
    .replace(/(?<![0-9.])e(?![0-9+\-])/g, 'Math.E');
  try {
    return Function(
      `"use strict";
       const sin  = x => Math.sin(${isDeg ? `x * ${D2R}` : 'x'});
       const cos  = x => Math.cos(${isDeg ? `x * ${D2R}` : 'x'});
       const tan  = x => Math.tan(${isDeg ? `x * ${D2R}` : 'x'});
       const asin = x => Math.asin(x) * ${isDeg ? R2D : 1};
       const acos = x => Math.acos(x) * ${isDeg ? R2D : 1};
       const atan = x => Math.atan(x) * ${isDeg ? R2D : 1};
       const log  = x => Math.log10(x);
       const ln   = x => Math.log(x);
       const sqrt = x => Math.sqrt(x);
       return (${js});`
    )();
  } catch { return null; }
}

function fmt(n) {
  if (n === null || n === undefined) return null;
  if (isNaN(n)) return 'Error';
  if (!isFinite(n)) return n > 0 ? '∞' : '-∞';
  if (Number.isInteger(n) && Math.abs(n) < 1e15) return String(n);
  return String(parseFloat(n.toPrecision(10)));
}

function setResult(text) {
  resultEl.textContent = text;
  resultEl.classList.toggle('small',  text.length > 12);
  resultEl.classList.toggle('xsmall', text.length > 18);
}

function update() {
  exprEl.textContent = expr;
  if (!expr) { setResult('0'); return; }
  const v = safeEval(expr);
  const f = fmt(v);
  setResult(f !== null ? f : '...');
}

function push(val) {
  if (afterCalc) {
    if (!/^[+\-×÷^%]$/.test(val)) expr = '';
    afterCalc = false;
  }
  expr += val;
  update();
}

function pushConst(val) {
  if (afterCalc) { expr = ''; afterCalc = false; }
  if (expr && /[0-9)π]$/.test(expr)) expr += '×';
  expr += val;
  update();
}

function fn(name) {
  if (afterCalc) {
    expr = name + '(' + expr + ')';
    afterCalc = false;
    update();
    return;
  }
  if (expr && /[0-9)π]$/.test(expr)) expr += '×';
  expr += name + '(';
  update();
}

function del() {
  if (afterCalc) { expr = ''; afterCalc = false; update(); return; }
  const m = expr.match(/(asin|acos|atan|sin|cos|tan|sqrt|log|ln)\($/);
  expr = m ? expr.slice(0, -m[0].length) : expr.slice(0, -1);
  update();
}

function ac() { expr = ''; afterCalc = false; update(); }

function negate() {
  if (afterCalc) afterCalc = false;
  if (!expr) { expr = '-'; update(); return; }
  if (/^-?[0-9π.e]+$/.test(expr)) {
    expr = expr.startsWith('-') ? expr.slice(1) : '-' + expr;
  } else if (expr.startsWith('-(') && expr.endsWith(')')) {
    expr = expr.slice(2, -1);
  } else {
    expr = '-(' + expr + ')';
  }
  update();
}

function square() {
  if (!expr) return;
  if (afterCalc) afterCalc = false;
  expr += '^2';
  update();
}

function eq() {
  if (!expr) return;
  const v = safeEval(expr);
  const label = expr;
  if (v === null || isNaN(v)) {
    exprEl.textContent = label + ' =';
    setResult('Error');
    expr = '';
    afterCalc = false;
  } else {
    const f = fmt(v);
    exprEl.textContent = label + ' =';
    setResult(f);
    expr = f;
    afterCalc = true;
  }
}

// Keyboard
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key >= '0' && e.key <= '9') push(e.key);
  else if (e.key === '+')       push('+');
  else if (e.key === '-')       push('-');
  else if (e.key === '*')       push('×');
  else if (e.key === '/')       { e.preventDefault(); push('÷'); }
  else if (e.key === '.')       push('.');
  else if (e.key === '(')       push('(');
  else if (e.key === ')')       push(')');
  else if (e.key === '%')       push('%');
  else if (e.key === '^')       push('^');
  else if (e.key === 'Enter' || e.key === '=') eq();
  else if (e.key === 'Backspace') del();
  else if (e.key === 'Escape')    ac();
});

degBtn.addEventListener('click', () => {
  isDeg = !isDeg;
  degBtn.textContent = isDeg ? 'DEG' : 'RAD';
  update();
});

update();

// PWA install
(function () {
  if (window.matchMedia('(display-mode: standalone)').matches) return;

  const btn = document.getElementById('install-btn');
  let prompt;

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  if (isIOS) {
    btn.textContent = '⊕ Install';
    btn.hidden = false;
    btn.addEventListener('click', () => alert('Tap the Share icon ⎋, then "Add to Home Screen".'));
    return;
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    prompt = e;
    btn.hidden = false;
  });

  window.addEventListener('appinstalled', () => { btn.hidden = true; prompt = null; });

  btn.addEventListener('click', async () => {
    if (!prompt) return;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') btn.hidden = true;
    prompt = null;
  });
}());
