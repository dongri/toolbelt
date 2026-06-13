'use strict';

/* ============================================================
   Toolbelt — side panel app
   ============================================================ */

const TOOLS = [
  { id: 'base64',         name: 'Base64',         ico: '🔤', desc: 'Encode / decode (UTF-8 safe)' },
  { id: 'json-lint',      name: 'JSON Lint',      ico: '🧾', desc: 'Validate & pretty-print JSON' },
  { id: 'secure-token',   name: 'Secure Token',   ico: '🔑', desc: 'Crypto-strong random tokens' },
  { id: 'single-line',    name: 'Single Line',    ico: '📏', desc: 'Strip whitespace / join lines' },
  { id: 'case-converter', name: 'Case Converter', ico: '🅰️', desc: 'lowercase ↔ UPPERCASE' },
  { id: 'kana-converter', name: 'Kana Converter', ico: '🇯🇵', desc: '全角カナ ↔ 半角カナ' },
  { id: 'hex-converter',  name: 'Hex Converter',  ico: '🔢', desc: '10進数 ↔ 16進数' },
  { id: 'eth-converter',  name: 'ETH Converter',  ico: '💎', desc: 'Wei ↔ Gwei ↔ Ether' },
  { id: 'wallet-sign',    name: 'Wallet Sign',    ico: '🔏', desc: 'personal_sign via tab wallet' },
];

const $ = (id) => document.getElementById(id);
const titleEl = $('title');
const backBtn = $('backBtn');

/* ---------------- routing ---------------- */
function showHome() {
  document.querySelectorAll('.view').forEach((v) => (v.hidden = true));
  $('home').hidden = false;
  backBtn.hidden = true;
  titleEl.textContent = 'TOOLBELT';
  if (location.hash) history.replaceState(null, '', location.pathname);
}

function showTool(id) {
  const tool = TOOLS.find((t) => t.id === id);
  if (!tool) return showHome();
  document.querySelectorAll('.view').forEach((v) => (v.hidden = true));
  const view = $('view-' + id);
  if (!view) return showHome();
  view.hidden = false;
  backBtn.hidden = false;
  titleEl.textContent = tool.name;
}

backBtn.addEventListener('click', showHome);

/* ---------------- build home list ---------------- */
const list = $('toollist');
for (const t of TOOLS) {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.className = 'toolbtn';
  btn.dataset.tool = t.id;
  btn.innerHTML =
    `<span class="ico">${t.ico}</span>` +
    `<span class="meta"><span class="name">${t.name}</span>` +
    `<span class="desc">${t.desc}</span></span>`;
  btn.addEventListener('click', () => showTool(t.id));
  li.appendChild(btn);
  list.appendChild(li);
}

/* ---------------- toast + copy ---------------- */
let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1600);
}

document.querySelectorAll('.copy').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const el = $(btn.dataset.copy);
    const text = el ? el.value : '';
    if (!text) return toast('Nothing to copy');
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied ✓');
    } catch {
      el.select();
      document.execCommand('copy');
      toast('Copied ✓');
    }
  });
});

/* ---------------- action buttons ---------------- */
const actions = {
  'base64-encode': () => setVal('base64-result', unicodeToBase64(getVal('base64-message'))),
  'base64-decode': () => {
    try {
      setVal('base64-result', base64ToUnicode(getVal('base64-message')));
    } catch (e) {
      setVal('base64-result', '⚠ ' + e.message);
    }
  },
  'json-lint': () => {
    try {
      setVal('json-result', JSON.stringify(JSON.parse(getVal('json-message')), null, 2));
    } catch (e) {
      setVal('json-result', '⚠ ' + e.message);
    }
  },
  'json-minify': () => {
    try {
      setVal('json-result', JSON.stringify(JSON.parse(getVal('json-message'))));
    } catch (e) {
      setVal('json-result', '⚠ ' + e.message);
    }
  },
  'secure-token': () => {
    const len = clampInt(getVal('token-length'), 1, 256, 32);
    const count = clampInt(getVal('token-count'), 1, 100, 10);
    const out = [];
    for (let i = 0; i < count; i++) out.push(generateSecureToken(len));
    setVal('token-result', out.join('\n'));
  },
  'single-strip': () => setVal('single-result', getVal('single-message').replace(/\s+/g, '')),
  'single-join': () =>
    setVal('single-result', getVal('single-message').replace(/\s*\r?\n\s*/g, ' ').trim()),
  'wallet-sign': () => walletSign(),
};

document.querySelectorAll('button[data-act]').forEach((btn) => {
  const fn = actions[btn.dataset.act];
  if (fn) btn.addEventListener('click', fn);
});

function getVal(id) { return $(id).value; }
function setVal(id, v) { $(id).value = v; }
function clampInt(v, min, max, fallback) {
  const n = parseInt(v, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/* ---------------- base64 (UTF-8 safe) ---------------- */
function unicodeToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
function base64ToUnicode(b64) {
  const bin = atob(b64.trim());
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/* ---------------- secure token ---------------- */
function generateSecureToken(length) {
  const charset =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+{}:"<>?|[];,./`~';
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => charset[b % charset.length]).join('');
}

/* ---------------- case converter (live) ---------------- */
(() => {
  const lower = $('case-lower');
  const upper = $('case-upper');
  lower.addEventListener('input', () => {
    lower.value = lower.value.toLowerCase();
    upper.value = lower.value.toUpperCase();
  });
  upper.addEventListener('input', () => {
    upper.value = upper.value.toUpperCase();
    lower.value = upper.value.toLowerCase();
  });
})();

/* ---------------- hex converter (live) ---------------- */
(() => {
  const dec = $('hex-dec');
  const hex = $('hex-hex');
  dec.addEventListener('input', () => {
    const v = dec.value.trim();
    if (v === '') return (hex.value = '');
    if (!/^-?\d+$/.test(v)) return (hex.value = '無効な10進数');
    try {
      const n = BigInt(v);
      hex.value = n < 0n ? '-' + (-n).toString(16).toUpperCase() : n.toString(16).toUpperCase();
    } catch {
      hex.value = 'エラー: 数値が大きすぎます';
    }
  });
  hex.addEventListener('input', () => {
    let v = hex.value.trim();
    if (v === '') return (dec.value = '');
    let neg = false;
    if (v.startsWith('-')) { neg = true; v = v.slice(1); }
    if (v.toLowerCase().startsWith('0x')) v = v.slice(2);
    if (!/^[0-9a-fA-F]+$/.test(v)) return (dec.value = '無効な16進数');
    try {
      let n = BigInt('0x' + v);
      if (neg) n = -n;
      dec.value = n.toString();
    } catch {
      dec.value = 'エラー: 数値が大きすぎます';
    }
  });
})();

/* ---------------- eth converter (live) ---------------- */
(() => {
  const wei = $('eth-wei');
  const gwei = $('eth-gwei');
  const eth = $('eth-eth');
  const clear = (a, b) => { a.value = ''; b.value = ''; };
  wei.addEventListener('input', () => {
    const v = wei.value.trim();
    if (v === '' || isNaN(v)) return clear(gwei, eth);
    const n = parseFloat(v);
    gwei.value = (n / 1e9).toString();
    eth.value = (n / 1e18).toString();
  });
  gwei.addEventListener('input', () => {
    const v = gwei.value.trim();
    if (v === '' || isNaN(v)) return clear(wei, eth);
    const n = parseFloat(v);
    wei.value = (n * 1e9).toString();
    eth.value = (n / 1e9).toString();
  });
  eth.addEventListener('input', () => {
    const v = eth.value.trim();
    if (v === '' || isNaN(v)) return clear(wei, gwei);
    const n = parseFloat(v);
    wei.value = (n * 1e18).toString();
    gwei.value = (n * 1e9).toString();
  });
})();

/* ---------------- kana converter (live) ---------------- */
(() => {
  const kanaMap = {
    'ガ':'ｶﾞ','ギ':'ｷﾞ','グ':'ｸﾞ','ゲ':'ｹﾞ','ゴ':'ｺﾞ',
    'ザ':'ｻﾞ','ジ':'ｼﾞ','ズ':'ｽﾞ','ゼ':'ｾﾞ','ゾ':'ｿﾞ',
    'ダ':'ﾀﾞ','ヂ':'ﾁﾞ','ヅ':'ﾂﾞ','デ':'ﾃﾞ','ド':'ﾄﾞ',
    'バ':'ﾊﾞ','ビ':'ﾋﾞ','ブ':'ﾌﾞ','ベ':'ﾍﾞ','ボ':'ﾎﾞ',
    'パ':'ﾊﾟ','ピ':'ﾋﾟ','プ':'ﾌﾟ','ペ':'ﾍﾟ','ポ':'ﾎﾟ',
    'ヴ':'ｳﾞ',
    'ア':'ｱ','イ':'ｲ','ウ':'ｳ','エ':'ｴ','オ':'ｵ',
    'カ':'ｶ','キ':'ｷ','ク':'ｸ','ケ':'ｹ','コ':'ｺ',
    'サ':'ｻ','シ':'ｼ','ス':'ｽ','セ':'ｾ','ソ':'ｿ',
    'タ':'ﾀ','チ':'ﾁ','ツ':'ﾂ','テ':'ﾃ','ト':'ﾄ',
    'ナ':'ﾅ','ニ':'ﾆ','ヌ':'ﾇ','ネ':'ﾈ','ノ':'ﾉ',
    'ハ':'ﾊ','ヒ':'ﾋ','フ':'ﾌ','ヘ':'ﾍ','ホ':'ﾎ',
    'マ':'ﾏ','ミ':'ﾐ','ム':'ﾑ','メ':'ﾒ','モ':'ﾓ',
    'ヤ':'ﾔ','ユ':'ﾕ','ヨ':'ﾖ',
    'ラ':'ﾗ','リ':'ﾘ','ル':'ﾙ','レ':'ﾚ','ロ':'ﾛ',
    'ワ':'ﾜ','ヲ':'ｦ','ン':'ﾝ',
    'ァ':'ｧ','ィ':'ｨ','ゥ':'ｩ','ェ':'ｪ','ォ':'ｫ',
    'ッ':'ｯ','ャ':'ｬ','ュ':'ｭ','ョ':'ｮ',
    'ー':'ｰ','。':'｡','「':'｢','」':'｣','、':'､','・':'･','゛':'ﾞ','゜':'ﾟ',
    '　':' ',
  };
  const h2z = {};
  for (const k in kanaMap) h2z[kanaMap[k]] = k;
  const h2zRe = new RegExp(
    Object.keys(h2z).sort((a, b) => b.length - a.length).join('|'), 'g');
  const hiraToKata = (s) =>
    s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

  const zen = $('kana-zen');
  const han = $('kana-han');
  zen.addEventListener('input', () => {
    han.value = hiraToKata(zen.value).replace(/./g, (c) => kanaMap[c] || c);
  });
  han.addEventListener('input', () => {
    zen.value = han.value.replace(h2zRe, (m) => h2z[m]);
  });
})();

/* ---------------- wallet sign (via active tab) ---------------- */
async function walletSign() {
  const message = getVal('ws-message');
  const acct = $('ws-account');
  acct.hidden = true;
  if (!message) {
    setVal('ws-result', '');
    return toast('Enter a message first');
  }
  setVal('ws-result', 'Connecting to wallet…');

  let tab;
  try {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  } catch (e) {
    return setVal('ws-result', '⚠ ' + e.message);
  }
  if (!tab || !/^https?:/.test(tab.url || '')) {
    return setVal(
      'ws-result',
      '⚠ Open a normal http(s) tab that has your wallet (e.g. a dapp), then try again.'
    );
  }

  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: 'MAIN',
      args: [message],
      func: async (msg) => {
        if (!window.ethereum) {
          return { error: 'No EIP-1193 wallet (window.ethereum) found on this tab.' };
        }
        try {
          const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
          const from = accounts && accounts[0];
          if (!from) return { error: 'No account authorized.' };
          const signature = await window.ethereum.request({
            method: 'personal_sign',
            params: [msg, from],
          });
          return { account: from, signature };
        } catch (err) {
          return { error: (err && err.message) || String(err) };
        }
      },
    });
    const out = res && res.result;
    if (!out) return setVal('ws-result', '⚠ No response from the page.');
    if (out.error) return setVal('ws-result', '⚠ ' + out.error);
    setVal('ws-result', out.signature);
    acct.textContent = 'Signed by: ' + out.account;
    acct.hidden = false;
    toast('Signed ✓');
  } catch (e) {
    setVal('ws-result', '⚠ ' + e.message + '\n(Cannot inject into this tab.)');
  }
}

/* ---------------- init ---------------- */
showHome();
