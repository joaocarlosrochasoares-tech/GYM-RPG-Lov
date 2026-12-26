/* ==========================================================================
   GYM RPG v9.4 — Motor Partilhado (João, Midina & Liga de Amigos)
   Lê toda a configuração específica a partir de window.PROFILE (config.js)
   ========================================================================== */
'use strict';

const P = window.PROFILE;
if (!P) throw new Error('PROFILE não encontrado. Garante que config.js carrega antes de app.js.');

if (P.theme === 'midina') document.documentElement.setAttribute('data-theme', 'midina');

const $ = s => document.querySelector(s);
const KEY = P.storageKey;
const LEGACY_BAD_FB_URL = 'https://gym-rpg-casal-default-rtdb.europe-west1.firebasedatabase.app';
const DEFAULT_FB_URL = (P.defaultFbUrl && P.defaultFbUrl !== LEGACY_BAD_FB_URL) ? P.defaultFbUrl : 'https://gym-rpg-casal-6f1d8-default-rtdb.europe-west1.firebasedatabase.app';
const LEAGUE_ROOM = P.leagueRoom || 'liga-amigos';
const MEDIA_BASE = P.sharedMediaBase || 'media/';
const sharedMedia = f => MEDIA_BASE + f;
const IC = ['🛡️', '🦵', '⚓', '🔥'];
const LG = P.legacyDays || {};
const EMB = 'embutido';
const APP_VER = 'v9.4';
const APP_CHANGELOG = {
  ver: APP_VER,
  date: '26/12/2026',
  title: 'Correção das Apostas da Arena',
  items: [
    '🔒 Vencedor da Aposta Fixado: cada aposta guarda agora a semana em que foi fechada e congela o vencedor real até ser confirmada como cumprida — nunca mais muda de dono na semana seguinte.',
    '🔄 Corrigir Aposta Anterior: se uma aposta antiga ficou por cumprir antes desta atualização, podes corrigir o vencedor com 1 toque diretamente no cartão da aposta.'
  ]
};

let L = P.lifts;
let DN = P.days;
let PL = P.plans;
let RK2 = P.ranks;

function getDays() {
  if (P.customPlans && D && D.plans && Array.isArray(D.plans.days) && D.plans.days.length) return D.plans.days;
  return DN;
}
function getPlanMap() {
  if (P.customPlans && D && D.plans && D.plans.map && typeof D.plans.map === 'object') return D.plans.map;
  return PL;
}
function getPlanEx(d) {
  return (getPlanMap()[d] || []);
}
const dn = v => {
  const days = getDays();
  const q = nz(String(v || '')).replace(/\s/g, '');
  return days.find(x => nz(x).replace(/\s/g, '') === q) || LG[parseInt(q.replace(/\D/g, ''), 10)] || days[0];
};
const stg = lv => RK2.filter(x => x[0] <= lv).pop() || RK2[0];
const rank = lv => stg(lv)[1];
const fase = lv => RK2.indexOf(stg(lv)) + 1;

let IM = {};
try { IM = JSON.parse(localStorage.getItem(P.imgKey) || '{}'); } catch (e) {}

let D = { p: {}, ss: [], ssDel: {}, wh: [], whDel: {}, cx: {}, exTypes: {}, u: {}, races: [], racesDel: [], mch: {}, mbTitles: {} };
try { D = Object.assign(D, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
if (!Array.isArray(D.races)) D.races = [];
if (!Array.isArray(D.racesDel)) D.racesDel = [];
if (!D.ssDel || typeof D.ssDel !== 'object') D.ssDel = {};
if (!D.whDel || typeof D.whDel !== 'object') D.whDel = {};
if (!D.mch || typeof D.mch !== 'object') D.mch = {};
if (!D.mbTitles || typeof D.mbTitles !== 'object') D.mbTitles = {};
if (!D.exTypes || typeof D.exTypes !== 'object') D.exTypes = {};
D.ss.forEach(s => { if (LG[s.day]) s.day = LG[s.day]; });
if (!D.p || !D.p.kg) D.p = Object.assign({}, P.defaultProfile);
delete D.p.refKg; delete D.p.peakLc;

/* ===== CACHE DE ESTADO S() ===== */
let _sCache = null, _sDirty = true, _whSorted = null;
const invS = () => { _sDirty = true; _sCache = null; _whSorted = null; };

const save = () => {
  invS();
  try {
    const h = dh();
    if (CL) {
      if (CL.h === '') CL.h = h;
      else if (h !== CL.h) { D.ts = Date.now(); CL.h = h; }
    }
  } catch (e) {}
  saveLocal();
  cloudPush();
  if (typeof fbCloudPush === 'function') fbCloudPush();
};

/* Estado de Navegação & UI */
let V = 'h';          // 'h' Herói | 't' Treino | 'a' Arena | 'p' Progresso | 'd' Dados
let subT = 'log';     // 'log' Registar | 'hist' Histórico
let subP = 'ev';      // 'ev' Evolução | 'res' Resumo | 'pv' Provas | 'ach' Conquistas
let subA = 'trophy';  // 'trophy' Troféus | 'feed' Atividade
let arenaTab = P.isFriendsApp ? 'league' : 'couple'; // 'couple' | 'league'
let lgPeriod = 'wk';  // 'wk' | 'prev' | 'mo'
let lgMetric = 'rel'; // 'rel' | 'xp' | 'km' | 'tr'
let nxType = 'weight';
let day = getDays()[0], face = 'video', pe = 0, rng = 0, draft = {}, dvByDay = {}, rs = 0;
let ch = null, pm0 = 1, CK = 1, tmpEx = {}, cPick = 0;
let runOff = 0, runMode = 'm';
let hf = '', histLim = 35, hdi = -1, editIdx = -1, exChart = '__MAIN__', raceEditId = '';
const getDayDate = d => (dvByDay && dvByDay[d]) || td();

const CARDIO_OPTS = ['ESTEIRA', 'BICICLETA', 'ELÍPTICA', 'ESCADAS', 'CORRIDA'];
const isCardioExtra = n => ['esteira', 'passadeira', 'bicicleta', 'eliptica', 'escadas', 'corrida', 'corrida continua'].includes(nz(n));

const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const jsEsc = s => esc(String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' '));
const nz = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const slugify = s => nz(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'atleta';
const makeCoupleRoom = (a, b) => [slugify(a), slugify(b)].sort().join('-');
const mk = n => {
  n = nz(n);
  if (/^supino( reto)?$/.test(n)) return 'sup';
  if (/^agachamento( livre)?$/.test(n)) return 'agach';
  if (/^(deadlift|peso morto|levantamento terra)$/.test(n)) return 'dead';
  if (/(elevacao pelvica|(^|\/)hip ?(thrust|trust))/.test(n)) return 'hip';
  return '';
};
const pn = s => { const x = parseFloat(String(s).replace(',', '.')); return isFinite(x) ? x : 0; };
const fm = x => String(Math.round(x * 10) / 10).replace('.', ',');
const fmKm = x => String(Math.round((+x || 0) * 100) / 100).replace('.', ',');
const f2 = v => (+v).toFixed(2).replace('.', ',');
const rm = (w, r) => r < 1 ? 0 : w / (1.0278 - 0.0278 * Math.min(r, 30));

const BW = ['lastro kg (opcional)', 'reps', (w, r) => `${r} reps${w ? ` +${fm(w)} kg` : ''}`];
const BW_PCT = {
  'barras': 1, 'tracao': 1,
  'flexoes diamante': 0.75, 'flexoes 2min/1min': 0.70, 'flexoes': 0.70, 'flexao': 0.70,
  'prancha': 0.65, 'prancha/abdu': 0.65,
  'abdominais 1min/1min': 0.50, 'abdominais': 0.50, 'crunch abdominal': 0.50, 'hiperextensao lombar': 0.50
};
const TIME_MIN_EX = new Set([
  'corrida', 'corrida continua', 'cooper', 'marcha',
  'series 400m', 'sprints 100m', 'sprints 80m', 'corrida de 80 m',
  'cardio (20/30min)', 'esteira', 'passadeira', 'bicicleta', 'eliptica', 'escadas'
]);
const EX_TYPES = {
  weight: { lbl: '🏋️ Peso + Reps',      short: 'Peso × Reps',  ico: '🏋️' },
  bw:     { lbl: '🤸 Peso Corporal',     short: 'Corpo + Reps', ico: '🤸' },
  sec:    { lbl: '⏱️ Segundos',          short: 'Segundos',     ico: '⏱️' },
  dist:   { lbl: '🏃 Distância + Tempo', short: 'km + mm:ss',   ico: '🏃' },
  time:   { lbl: '⏲️ Só Tempo',          short: 'mm:ss',        ico: '⏲️' }
};
const SEC_CD = ['lastro kg (opcional)', 'segundos', (w, r) => `${r} s${w ? ` +${fm(w)} kg` : ''}`];
const DIST_CD = ['km', 'mm:ss (ex: 30:00)', (w, r) => `${fmKm(w)} km em ${fmtMin(r)}`];
const TIME_CD = ['nível (opcional)', 'mm:ss (ex: 20:00)', (w, r) => w ? `${fmtMin(r)} (nv ${fm(w)})` : `${fmtMin(r)}`];

function inferExTypeFromName(name) {
  const n = nz(name);
  if (!n) return 'weight';
  if (D && D.exTypes && D.exTypes[n]) return D.exTypes[n];
  if (n === 'prancha' || n === 'prancha/abdu' || /prancha|plank|wall ?sit|dead ?hang|isometr|hollow|l-?sit/.test(n)) return 'sec';
  if (/corrida|cooper|marcha|series 400|sprint|caminh|remo|rower|natac/.test(n)) return 'dist';
  if (/esteira|passadeira|bicicleta|eliptica|escadas|cardio|hiit|boxe|spinning|saltar corda/.test(n)) return 'time';
  if (BW_PCT[n] || /flexo|flexao|barra|tracao|abdom|crunch|fundo|dip|burpee|pull ?up|push ?up|chin ?up/.test(n)) return 'bw';
  return 'weight';
}

function getExType(name) {
  const n = nz(name);
  if (D && D.exTypes && D.exTypes[n]) return D.exTypes[n];
  const base = CD[n];
  if (!base) return 'weight';
  if (base === BW) return 'bw';
  if (n === 'prancha' || n === 'prancha/abdu') return 'sec';
  if (['corrida', 'corrida continua', 'cooper', 'marcha', 'series 400m', 'sprints 100m', 'sprints 80m', 'corrida de 80 m'].includes(n)) return 'dist';
  if (TIME_MIN_EX.has(n)) return 'time';
  return 'weight';
}

const isTimeMinEx = n => {
  const z = nz(n);
  if (D && D.exTypes && D.exTypes[z]) return D.exTypes[z] === 'dist' || D.exTypes[z] === 'time';
  return TIME_MIN_EX.has(z);
};

function normTimeStr(str) {
  return String(str || '').replace(/[,.]/g, ':');
}

function formatAutoTime(raw, isDeleting) {
  let s = normTimeStr(raw).replace(/[^0-9:]/g, '').replace(/:+/g, ':').replace(/^:+/, '');
  if (!s) return '';
  if (isDeleting) return s;

  let digits = s.replace(/:/g, '');
  if (digits.length > 6) {
    digits = digits.slice(0, 6);
    s = digits;
  }

  const parts = s.split(':');
  if (parts[0].length === 1 && s.includes(':')) {
    const rest = parts.slice(1).join('').slice(0, 4);
    if (rest.length === 0) return parts[0] + ':';
    if (rest.length === 1) return parts[0] + ':' + rest;
    if (rest.length === 2) return parts[0] + ':' + rest + (parts.length >= 3 ? ':' : '');
    if (rest.length === 3) return parts[0] + ':' + rest.slice(0, 2) + ':' + rest.slice(2);
    return parts[0] + ':' + rest.slice(0, 2) + ':' + rest.slice(2, 4);
  }

  const n = digits.length;
  if (n === 1) return digits;
  if (n === 2) return digits + ':';
  if (n === 3) return digits.slice(0, 2) + ':' + digits[2];
  if (n === 4) return digits.slice(0, 2) + ':' + digits.slice(2, 4);
  if (n === 5) return digits[0] + ':' + digits.slice(1, 3) + ':' + digits.slice(3, 5);
  return digits.slice(0, 2) + ':' + digits.slice(2, 4) + ':' + digits.slice(4, 6);
}

function normTimeInp(el, ev) {
  if (!el) return '';
  const isDel = !!(ev && ev.inputType && ev.inputType.startsWith('delete'));
  const v = formatAutoTime(el.value, isDel);
  if (v !== el.value) {
    el.value = v;
    try { el.setSelectionRange(v.length, v.length); } catch (e) {}
  }
  return v;
}

function parseMinInput(str) {
  const s = normTimeStr(str).trim().replace(/:+$/, '');
  if (!s) return 0;
  if (s.includes(':')) {
    const parts = s.split(':').map(x => parseFloat(x));
    if (parts.some(x => !isFinite(x) || x < 0)) return 0;
    let mins = 0;
    if (parts.length === 3) mins = parts[0] * 60 + parts[1] + parts[2] / 60;
    else if (parts.length === 2) mins = parts[0] + parts[1] / 60;
    return mins > 0 ? Math.round(mins * 10000) / 10000 : 0;
  }
  const v = parseFloat(s);
  return (isFinite(v) && v > 0) ? Math.round(v * 10000) / 10000 : 0;
}

const isTimeWEx = n => nz(n) === 'saltar corda';
function parseW(n, val) {
  return isTimeWEx(n) ? parseMinInput(val) : pn(val);
}
function parseR(n, val) {
  return isTimeMinEx(n) ? parseMinInput(val) : Math.round(pn(val));
}

function fmtMin(m) {
  const sec = Math.round((+m || 0) * 60);
  if (sec <= 0) return '0:00';
  const z = v => String(v).padStart(2, '0');
  if (sec >= 3600) return `${Math.floor(sec / 3600)}:${z(Math.floor((sec % 3600) / 60))}:${z(sec % 60)}`;
  return `${Math.floor(sec / 60)}:${z(sec % 60)}`;
}

function fmtMinInput(m) {
  const sec = Math.round((+m || 0) * 60);
  if (sec <= 0) return '';
  const z = v => String(v).padStart(2, '0');
  if (sec >= 3600) return `${Math.floor(sec / 3600)}:${z(Math.floor((sec % 3600) / 60))}:${z(sec % 60)}`;
  return `${Math.floor(sec / 60)}:${z(sec % 60)}`;
}

function cooperKm(w) {
  const raw = +w || 0;
  return raw > 50 ? Math.round((raw / 1000) * 1000) / 1000 : raw;
}

function normSeries400(w, r) {
  const wv = +w || 0, rv = +r || 0;
  if (wv >= 40 && rv > 0) {
    const km = Math.round(rv * 0.4 * 1000) / 1000;
    const mins = Math.round(((wv * rv) / 60) * 10000) / 10000;
    return { km, mins, legacy: true, secPer400: wv, reps: rv };
  }
  const sec = rv * 60;
  return { km: wv, mins: rv, legacy: false, secPer400: (wv > 0 && sec > 0) ? (sec * 0.4 / wv) : 0, reps: wv > 0 ? wv / 0.4 : 0 };
}

function normSprint(w, r) {
  const wv = +w || 0, rv = +r || 0;
  if (wv >= 5 && rv > 0) {
    const km = Math.round(rv * 0.1 * 1000) / 1000;
    const mins = Math.round(((wv * rv) / 60) * 10000) / 10000;
    return { km, mins, legacy: true, secPerSprint: wv, reps: rv, secPer100: wv };
  }
  const sec = rv * 60;
  return { km: wv, mins: rv, legacy: false, secPerSprint: sec, reps: wv > 0 ? wv / 0.1 : 0, secPer100: (wv > 0 && sec > 0) ? (sec * 0.1 / wv) : 0 };
}

const CD = {
  'corrida': ['km', 'mm:ss (ex: 37:37)', (w, r) => `${fmKm(w)} km em ${fmtMin(r)}`],
  'saltar corda': ['mm:ss (ex: 5:30)', 'saltos', (w, r) => `${fmtMin(w)} · ${r} saltos`],
  'series 400m': ['km (ex: 0,4)', 'mm:ss (ex: 1:20)', (w, r) => { const d = normSeries400(w, r); return `${fmKm(d.km)} km em ${fmtMin(d.mins)}`; }],
  'corrida continua': ['km', 'mm:ss (ex: 37:37)', (w, r) => `${fmKm(w)} km em ${fmtMin(r)}`],
  'sprints 100m': ['km (ex: 0,1)', 'mm:ss (ex: 0:12)', (w, r) => { const d = normSprint(w, r); return `${fmKm(d.km)} km em ${fmtMin(d.mins)}`; }],
  'sprints 80m': ['km (ex: 0,08)', 'mm:ss (ex: 0:11)', (w, r) => { const d = normSprint(w, r); return `${fmKm(d.km)} km em ${fmtMin(d.mins)}`; }],
  'corrida de 80 m': ['km (ex: 0,08)', 'mm:ss (ex: 0:11)', (w, r) => { const d = normSprint(w, r); return `${fmKm(d.km)} km em ${fmtMin(d.mins)}`; }],
  'box jump': ['altura (cm)', 'saltos', (w, r) => `${r} × ${fm(w)} cm`],
  'salto comprimento': ['distância (m)', 'saltos', (w, r) => `${r} × ${fm(w)} m`],
  'cooper': ['km (ex: 2,7)', 'mm:ss (ex: 12:00)', (w, r) => `${fmKm(cooperKm(w))} km em ${fmtMin(r)}`],
  'marcha': ['km', 'mm:ss (ex: 1:45:00)', (w, r) => `${fmKm(w)} km em ${fmtMin(r)}`],
  'cardio (20/30min)': ['km (ou nível)', 'mm:ss (ex: 25:00)', (w, r) => `${fmtMin(r)}${w ? ` · ${fmKm(w)} km` : ''}`],
  'prancha': ['lastro kg (opcional)', 'segundos', (w, r) => `${r} s${w ? ` +${fm(w)} kg` : ''}`],
  'prancha/abdu': ['lastro kg (opcional)', 'segundos', (w, r) => `${r} s${w ? ` +${fm(w)} kg` : ''}`],
  'barras': BW, 'tracao': BW, 'flexoes diamante': BW, 'flexoes': BW, 'abdominais 1min/1min': BW,
  'abdominais': BW, 'flexoes 2min/1min': BW, 'flexao': BW, 'crunch abdominal': BW, 'hiperextensao lombar': BW,
  'esteira': ['km (opcional)', 'mm:ss (ex: 25:30)', (w, r) => w ? `${fmKm(w)} km em ${fmtMin(r)}` : `${fmtMin(r)}`],
  'passadeira': ['km (opcional)', 'mm:ss (ex: 25:30)', (w, r) => w ? `${fmKm(w)} km em ${fmtMin(r)}` : `${fmtMin(r)}`],
  'bicicleta': ['km (opcional)', 'mm:ss (ex: 30:00)', (w, r) => w ? `${fmKm(w)} km em ${fmtMin(r)}` : `${fmtMin(r)}`],
  'eliptica': ['km (opcional)', 'mm:ss (ex: 20:00)', (w, r) => w ? `${fmKm(w)} km em ${fmtMin(r)}` : `${fmtMin(r)}`],
  'escadas': ['nível (opcional)', 'mm:ss (ex: 15:00)', (w, r) => w ? `${fmtMin(r)} (nv ${fm(w)})` : `${fmtMin(r)}`]
};
const cd = n => {
  const z = nz(n);
  if (D && D.exTypes && D.exTypes[z]) {
    const t = D.exTypes[z];
    if (t === 'weight') return undefined;
    if (t === 'bw') return BW;
    if (t === 'sec') return SEC_CD;
    if (t === 'dist') return DIST_CD;
    if (t === 'time') return TIME_CD;
  }
  return CD[z];
};
const car = n => { const c = cd(n); return !!c && c !== BW; };
const td = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const fd = d => d ? d.slice(8) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4) : '';
const EX = d => getPlanEx(d).concat((D.cx && D.cx[d]) || []).concat((tmpEx && tmpEx[d]) || []);

function toast(t) {
  const box = $('#t');
  if (!box) return;
  const e = document.createElement('div');
  e.className = 'toast';
  e.textContent = t;
  box.append(e);
  setTimeout(() => e.remove(), 4000);
}

function srt() {
  D.ss.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
  const byId = new Set(), byDay = new Map();
  D.ss = D.ss.filter(s => {
    if (!s) return false;
    if (s._id) {
      if (byId.has(s._id)) return false;
      byId.add(s._id);
      return true;
    }
    const dk = s.d + '|' + s.day;
    const prev = byDay.get(dk);
    if (!prev) { byDay.set(dk, [s]); return true; }
    const sig = JSON.stringify(s);
    if (prev.some(p => JSON.stringify(p) === sig)) return false;
    prev.push(s);
    return true;
  });
  invS();
}

/* ===== CÁLCULO DE VOLUME, XP E NÍVEL ===== */
const XP_DIV = 10, ATR_DIAS = 7, STK_META = 4, STK_GAP = 3, STK_MULT = 1.05, STK_SHIELD_STEP = 20, STK_SHIELD_MAX = 2, STK_SHIELD_GAP = 5;
const DAY = 864e5;
const dnum = d => Math.round(Date.parse(d) / DAY);
const wkn = n => Math.floor((n + 3) / 7);
const dstr = n => new Date(n * DAY).toISOString().slice(0, 10);

function getWhSorted() {
  if (!_whSorted) {
    _whSorted = (D.wh || []).filter(x => x && +x.kg > 0).sort((a, b) => a.d < b.d ? -1 : 1);
  }
  return _whSorted;
}
function getLatestWeight() {
  const h = getWhSorted();
  return h.length ? +h[h.length - 1].kg : (+D.p.kg || 0);
}

function volE(e, kg) {
  const n = nz(e.n), c = cd(e.n), pKg = +kg || getLatestWeight() || +D.p.kg || 0;
  const customT = D && D.exTypes && D.exTypes[n];
  if (customT === 'sec' || n === 'prancha' || n === 'prancha/abdu') return e.s.reduce((a, [w, r]) => a + (pKg * 0.65 + (+w || 0)) * ((+r || 0) / 6), 0);
  if (n === 'box jump') return e.s.reduce((a, [w, r]) => a + pKg * ((+w || 0) / 50) * (+r || 0), 0);
  if (n === 'salto comprimento') return e.s.reduce((a, [w, r]) => { const raw = +w || 0, cm = raw > 20 ? raw : raw * 100; return a + pKg * (cm / 125) * (+r || 0); }, 0);
  if (n === 'sprints 100m' || n === 'sprints 80m' || n === 'corrida de 80 m') return e.s.reduce((a, [w, r]) => { const d = normSprint(w, r); return (d.secPer100 > 0 && d.reps > 0) ? a + pKg * (100 / Math.max(9.5, d.secPer100)) * d.reps : a; }, 0);
  if (c && c !== BW) return 0;
  const pct = BW_PCT[n] ?? (c === BW ? 0.70 : 0);
  const bw = pct > 0 ? pKg * pct : 0;
  return e.s.reduce((a, [w, r]) => a + (bw + (+w || 0)) * (+r || 0), 0);
}

const XA = 265, XB = 2800, XM = 100;
const fx = n => Math.round(n).toLocaleString('pt-PT');
const CXP = lv => { const n = Math.max(0, lv - 1); return XB * n + XA * n * n; };
const LV = x => { const v = Math.max(0, x); return Math.min(XM, Math.floor((Math.sqrt(XB * XB + 4 * XA * v) - XB) / (2 * XA) + 1e-9) + 1); };
const TXP = { 100: 100, 150: 150, 200: 250, 250: 400, 300: 600 };

let LT = P.limits;
const MET = {
  'corrida': [11, (w, r) => r],
  'saltar corda': [11, (w, r) => w],
  'series 400m': [11, (w, r) => w * r / 60],
  'corrida continua': [11, (w, r) => r],
  'cooper': [11, (w, r) => r],
  'marcha': [7, (w, r) => r],
  'cardio (20/30min)': [8, (w, r) => r]
};
function cardioMet(n, w, r) {
  const min = +r || 0, val = +w || 0;
  if (min <= 0) return 0;
  const spd = val > 0 ? (val * 60) / min : 0;
  if (n === 'esteira' || n === 'passadeira') return spd <= 0 ? 8 : Math.min(16, Math.max(3, spd <= 6.5 ? 2 + spd * 0.55 : spd * 0.95));
  if (n === 'bicicleta') return spd <= 0 ? 7.5 : Math.min(14, Math.max(3.5, spd * 0.38));
  if (n === 'eliptica') return spd <= 0 ? 8.5 : Math.min(14, Math.max(4.5, 3 + spd * 0.7));
  if (n === 'escadas') return val <= 0 ? 9 : Math.min(15, Math.max(5.5, 4.5 + val * 0.7));
  return 0;
}
const bossMult = () => (+P.bossMult || (P.isMidina ? 1.35 : 1));
const MUL = n => {
  n = nz(n);
  return /panturrilha|trapezio/.test(n) ? 0.5 : /mesa|leg ext|cadeira extensora|abdu|pulley/.test(n) ? 0.6 : /lateral|rosca|tricep|bicep/.test(n) ? 0.8 : 1;
};

const MARCHA_VEST_KG = 10;

function runPaceXP(km, mins, kg, isMarcha, withKmBonus) {
  const refSpd = isMarcha ? 6.5 : 11.0;
  const baseCoef = isMarcha ? 0.65 : 0.85;
  const effKg = isMarcha ? (kg + MARCHA_VEST_KG) : kg;
  const kmBonus = (withKmBonus && km > 0) ? (km * 25) : 0;
  if (km > 0 && mins > 0) {
    const spd = (km * 60) / mins;
    const ratio = Math.max(0.55, Math.min(2.2, spd / refSpd));
    const paceMult = Math.pow(ratio, 0.55);
    return baseCoef * effKg * km * paceMult + kmBonus;
  }
  if (km > 0) return baseCoef * effKg * km + kmBonus;
  if (mins > 0) return (isMarcha ? 7 : 11) * effKg * (mins / 60);
  return 0;
}

function xpE(e, kg) {
  kg = +kg || getLatestWeight() || +D.p.kg || 0;
  const nm = nz(e.n);

  if (nm === 'cooper' || nm.includes('cooper')) {
    return (e.s || []).reduce((a, [d, t]) => {
      const distKm = cooperKm(d), mins = +t || 0;
      const base = runPaceXP(distKm, mins, kg, false, true);
      return a + (P.specialCardioXP && distKm > 0 ? base * 1.15 : base);
    }, 0);
  }

  if (P.specialCardioXP) {
    if (nm.includes('3.1') || nm.includes('3,1')) {
      let total = 0;
      (e.s || []).forEach(([, t]) => {
        const mins = t || 15;
        total += (12 * kg * (mins / 60)) * 0.9;
      });
      return Math.round(total);
    }
  }

  const c = cd(e.n), v = volE(e, kg);
  if (v > 0) return v / XP_DIV * MUL(e.n);
  if (c && c !== BW) {
    if (nm === 'corrida' || nm === 'corrida continua' || nm === 'marcha') {
      return e.s.reduce((a, [w, r]) => a + runPaceXP(+w || 0, +r || 0, kg, nm === 'marcha', true), 0);
    }
    if (['esteira', 'passadeira', 'bicicleta', 'eliptica', 'escadas', 'cardio (20/30min)'].includes(nm)) {
      return e.s.reduce((a, [w, r]) => {
        const wv = +w || 0, rv = +r || 0;
        if ((nm === 'esteira' || nm === 'passadeira' || nm === 'cardio (20/30min)') && wv > 0) {
          return a + runPaceXP(wv, rv, kg, false, true);
        }
        const m = MET[nm];
        if (m) return a + m[0] * kg * Math.max(0, m[1](wv, rv)) / 60;
        return a + cardioMet(nm, wv, rv) * kg * Math.max(0, rv) / 60;
      }, 0);
    }
    if (nm === 'series 400m') {
      return e.s.reduce((a, [w, r]) => {
        const d = normSeries400(w, r);
        if (!(d.km > 0 || d.mins > 0)) return a;
        const mins = d.mins > 0 ? d.mins : d.km * 4.5;
        return a + runPaceXP(d.km, mins, kg, false, true);
      }, 0);
    }
    const customT = D && D.exTypes && D.exTypes[nm];
    if (customT === 'dist') {
      return e.s.reduce((a, [w, r]) => a + runPaceXP(+w || 0, +r || 0, kg, nm === 'marcha', true), 0);
    }
    if (customT === 'time') {
      return e.s.reduce((a, [w, r]) => a + 8.5 * kg * Math.max(0, +r || 0) / 60, 0);
    }
    const m = MET[nm];
    if (!m) return 0;
    return e.s.reduce((a, [w, r]) => {
      const wv = +w || 0, rv = +r || 0;
      return a + m[0] * kg * Math.max(0, m[1](wv, rv)) / 60;
    }, 0);
  }
  return 0;
}

let _sdT = null;
function flushDraftNow() {
  clearTimeout(_sdT); _sdT = null;
  try { localStorage.setItem(P.draftKey, JSON.stringify({ draft, dvByDay, tmpEx })); } catch (e) {}
}
const sd = immediate => {
  if (immediate) return flushDraftNow();
  clearTimeout(_sdT);
  _sdT = setTimeout(flushDraftNow, 220);
};

/* Provas Militares (João) */
const TIERS = [100, 150, 200, 250, 300], MARKS = [50, 100, 150, 200, 250, 300];
const PV = [
  { id: 'barras', n: 'Flexões de braços na trave', u: 'reps', m: 10, t: 0, s: 'BARRAS (Dia1.2), melhor série' },
  { id: 'abdominais 1min/1min', n: 'Abdominais 1 min', u: 'reps', m: 35, t: 0, s: 'ABDOMINAIS 1MIN/1MIN (Dia1.2), melhor série' },
  { id: 'flexoes 2min/1min', n: 'Extensões de braços no solo / 2 min', u: 'reps', m: 50, t: 0, s: 'FLEXÕES 2MIN/1MIN (Dia1.2), melhor série' },
  { id: 'box jump', n: 'Impulsão vertical a pés juntos', u: 'cm', m: 45, t: 0, s: 'BOX JUMP (Dia 2.1), maior altura' },
  { id: 'salto comprimento', n: 'Impulsão horizontal', u: 'm', m: 2.1, t: 0, s: 'SALTO COMPRIMENTO (Dia 2.1), maior distância' },
  { id: 'c80', n: 'Corrida de 0,08 km', u: 'mm:ss', m: 11.5, t: 1, s: 'SPRINTS 100M (Dia 2.1): tempo em mm:ss projetado para 0,08 km ao mesmo ritmo' },
  { id: 'cooper', n: 'Teste de Cooper 12:00', u: 'km', m: 2.7, t: 0, s: 'COOPER (Dia 3.1), distância em km convertida para 12:00 ao mesmo ritmo' },
  { id: 'marcha', n: 'Marcha 15 km com 15 kg', u: 'h:mm:ss', m: 7440, t: 1, s: 'MARCHA (Dia 4.1), tempo projetado para 15 km ao mesmo ritmo' }
];
const PD = ['Dia1.2', 'Dia 2.1', 'Dia 3.1', 'Dia 4.1'];
function PBU(pb, name, w, r, d) {
  if (!P.hasProvas || !PD.includes(d)) return;
  const n = nz(name);
  const u = (k, v, mx, t) => { if (v > 0 && (pb[k] == null || (mx ? v > pb[k] : v < pb[k]))) { pb[k] = v; if (t) pb['~' + k] = t; } };
  if (n === 'barras' || n === 'abdominais 1min/1min' || n === 'flexoes 2min/1min') u(n, r, 1);
  else if (n === 'box jump') u(n, w, 1);
  else if (n === 'salto comprimento') u(n, w > 20 ? w / 100 : w, 1);
  else if (n === 'sprints 100m' || n === 'corrida de 80 m' || n === 'sprints 80m') {
    const d80 = normSprint(w, r);
    if (d80.legacy) {
      u('c80', w < 12.2 ? w : w * 0.8, 0, w < 12.2 ? `${ft(w, false)} (0,08 km)` : `${ft(w, false)} (0,1 km)`);
    } else if (d80.km > 0 && d80.mins > 0) {
      const sec = d80.mins * 60;
      u('c80', sec * (0.08 / d80.km), 0, `${fmKm(d80.km)} km em ${fmtMin(d80.mins)}`);
    }
  }
  else if (n === 'cooper' && r > 0) {
    const cKm = cooperKm(w);
    u(n, cKm * 12 / r, 1, `${fmKm(cKm)} km em ${fmtMin(r)}`);
  }
  else if (n === 'marcha' && w > 0 && r > 0) u(n, r * 60 * 15 / w, 0, `${fmKm(w)} km em ${fmtMin(r)}`);
}
const hu = x => /^h/i.test(x.u);
const ft = (s, h) => {
  const z = n => String(n).padStart(2, '0');
  if (!h && s < 59.95) {
    const whole = Math.floor(s);
    const dec = Math.round((s - whole) * 10);
    const secStr = dec === 10 ? z(whole + 1) : (dec > 0 ? `${z(whole)},${dec}` : z(whole));
    return `0:${secStr}`;
  }
  const r = Math.round(s);
  return h || r >= 3600 ? `${Math.floor(r / 3600)}:${z(Math.floor(r % 3600 / 60))}:${z(r % 60)}` : `${Math.floor(r / 60)}:${z(r % 60)}`;
};
const nf = (x, v) => (x.id === 'salto comprimento' || x.id === 'cooper') ? v.toFixed(2).replace('.', ',') : x.u === 'm' ? Math.round(v).toLocaleString('pt-PT') : fm(v);
const fv = (x, v) => x.t ? ft(v, hu(x)) : nf(x, v) + ' ' + x.u;
const tg = (x, p) => x.t ? x.m * 100 / p : x.m * p / 100;
const pf = (x, v) => !v ? 0 : x.t ? x.m / v * 100 : v / x.m * 100;

/* ===== RARIDADES DE CONQUISTAS & PROVAS OFICIAIS (CÁLCULO) ===== */
const ACH_RARITY = {
  bronze:   { label: 'Bronze',   xp: 50,  ico: '🥉', cls: 'ach-bronze',   col: '#cd7f32' },
  prata:    { label: 'Prata',    xp: 150, ico: '🥈', cls: 'ach-prata',    col: '#cbd5e1' },
  ouro:     { label: 'Ouro',     xp: 350, ico: '🥇', cls: 'ach-ouro',     col: '#ffd166' },
  lendaria: { label: 'Lendária', xp: 800, ico: '👑', cls: 'ach-lendaria', col: '#c084fc' }
};
const MCH_XP = { tr: 150, km: 150, pr: 200 };

function parseRaceTime(str) {
  const s = normTimeStr(str).trim().replace(/:+$/, '');
  if (!s) return 0;
  if (s.includes(':')) {
    const parts = s.split(':').map(x => parseFloat(x) || 0);
    if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
    if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
  }
  const mins = parseFloat(s);
  return isFinite(mins) && mins > 0 ? Math.round(mins * 60) : 0;
}

function fmtRaceTime(sec) {
  const r = Math.max(0, Math.round(+sec || 0));
  const z = n => String(n).padStart(2, '0');
  if (r >= 3600) return `${Math.floor(r / 3600)}:${z(Math.floor((r % 3600) / 60))}:${z(r % 60)}`;
  return `${Math.floor(r / 60)}:${z(r % 60)}`;
}

function fmtPace(km, sec) {
  if (!(km > 0 && sec > 0)) return '—';
  const spk = Math.round(sec / km);
  return `${Math.floor(spk / 60)}'${String(spk % 60).padStart(2, '0')}"/km`;
}

function raceCat(km) {
  const k = +km || 0;
  if (k >= 4.8 && k <= 5.3) return '5k';
  if (k >= 9.6 && k <= 10.5) return '10k';
  if (k >= 14.5 && k <= 15.5) return '15k';
  if (k >= 20.8 && k <= 21.5) return '21k';
  return '';
}

function computeRacesMeta() {
  const all = Array.isArray(D.races) ? D.races.slice().sort((a, b) => (a.d || '') < (b.d || '') ? -1 : (a.d || '') > (b.d || '') ? 1 : 0) : [];
  const todayStr = td();
  const upcoming = all.filter(r => r && !(+r.sec > 0));
  const due = upcoming.filter(r => r.d && r.d <= todayStr);
  const list = all.filter(r => r && (+r.sec > 0));
  const map = new Map();
  const prs = {};
  const bestIdByCat = {};
  let totalXP = 0, togetherCount = 0, hasHalf = false, maxRaceBossDmg = 0;

  list.forEach(r => {
    const km = +r.km || 0, sec = +r.sec || 0;
    const cat = raceCat(km);
    let isNewPR = false;
    if (cat && sec > 0) {
      if (prs[cat] && sec < prs[cat].sec) isNewPR = true;
      if (!prs[cat] || sec < prs[cat].sec) {
        prs[cat] = { sec, km, d: r.d, name: r.name, id: r.id };
        bestIdByCat[cat] = r.id;
      }
    }
    const kg = (+r.kg > 0 ? +r.kg : 0) || wAt(r.d) || getLatestWeight() || +D.p.kg || 70;
    const mins = sec / 60;
    const baseCardio = runPaceXP(km, mins, kg, false, false);
    const distBonus = km >= 20.8 ? 1000 : km >= 14.5 ? 550 : km >= 9.6 ? 350 : km >= 4.8 ? 150 : Math.round(km * 25);
    let mult = 1.4;
    if (r.type === 'Trail' || r.type === 'Obstáculos') mult *= 1.15;
    if (isNewPR) mult *= 1.15;
    const xp = Math.round((baseCardio + distBonus) * mult);
    const baseBossDmg = Math.round(xp * 1.5 * bossMult());
    const bossDmg = baseBossDmg + (+r.comboDmg || 0);
    totalXP += xp;
    if (r.together) togetherCount++;
    if (km >= 20.8) hasHalf = true;
    maxRaceBossDmg = Math.max(maxRaceBossDmg, bossDmg);
    map.set(r, { cat, isNewPR, isBest: false, pace: fmtPace(km, sec), xp, baseBossDmg, bossDmg });
  });

  list.forEach(r => {
    const info = map.get(r);
    if (info && info.cat && bestIdByCat[info.cat] === r.id) info.isBest = true;
  });

  return {
    list, upcoming, due, map, prs, totalXP, count: list.length, togetherCount, hasHalf,
    best10kSec: prs['10k'] ? prs['10k'].sec : 0,
    maxRaceBossDmg
  };
}

function extractRunMetrics(exList) {
  let km = 0, min = 0;
  const names = [];
  (exList || []).forEach(e => {
    const n = nz(e.n);
    let ek = 0;
    if (n === 'corrida' || n === 'corrida continua' || n === 'cooper' || n === 'marcha' || n === 'esteira' || n === 'passadeira' || n === 'cardio (20/30min)') {
      (e.s || []).forEach(([w, r]) => {
        const k = n === 'cooper' ? cooperKm(w) : (+w || 0);
        if (k > 0) { ek += k; km += k; min += (+r || 0); }
      });
    } else if (n === 'series 400m') {
      (e.s || []).forEach(([w, r]) => {
        const d = normSeries400(w, r);
        if (d.km > 0) { ek += d.km; km += d.km; min += d.mins; }
      });
    } else if (n === 'sprints 100m' || n === 'sprints 80m' || n === 'corrida de 80 m') {
      (e.s || []).forEach(([w, r]) => {
        const d = normSprint(w, r);
        if (d.km > 0) { ek += d.km; km += d.km; min += d.mins; }
      });
    } else if (D && D.exTypes && D.exTypes[n] === 'dist' && !/bicicleta|ciclism|remo|rower|natac/.test(n)) {
      (e.s || []).forEach(([w, r]) => {
        const k = +w || 0;
        if (k > 0) { ek += k; km += k; min += (+r || 0); }
      });
    }
    if (ek > 0 && !names.includes(e.n)) names.push(e.n);
  });
  return { km, min, names };
}

function getSessionRunKm(s) {
  return extractRunMetrics(s && s.ex).km;
}

function S() {
  if (!_sDirty && _sCache) return _sCache;
  const maxReps = P.maxRmReps || 10;
  const defKg = P.defaultProfile.kg || 75;
  const b = { sup: 0, agach: 0, dead: 0, hip: 0 };
  const h = { sup: {}, agach: {}, dead: {}, hip: {} };
  const W = {}, M = {}, Y = {}, pb = {};
  let vol = 0, mv = 0, ms = 0;
  const Z = { sup: {}, agach: {}, dead: {}, hip: {} }, QW = {}, rc = {}, rcAll = {};
  const exBest1RM = {}, exLast = {};

  D.ss.forEach(s => {
    let v = 0, n = 0;
    const sKg = swt(s);
    s.ex.forEach(e => {
      const en = nz(e.n), k = mk(e.n), c = cd(e.n);
      if (en && e.s && e.s.length) exLast[en] = { d: s.d, e };
      v += volE(e, sKg);
      e.s.forEach(([w, r]) => {
        n++;
        if (c) return;
        if (w > 0 && r >= 1 && r <= 15) {
          const o15 = rm(w, r);
          if (o15 > (exBest1RM[en] || 0)) exBest1RM[en] = o15;
        }
        if (k) {
          const o = rm(w, r);
          b[k] = Math.max(b[k], o);
          h[k][s.d] = Math.max(h[k][s.d] || 0, o);
        }
        if (k && r <= maxReps) {
          const kg = sKg || defKg, o2 = rm(w, r);
          if (o2 <= 6 * kg) Z[k][s.d] = Math.max(Z[k][s.d] || 0, o2 / kg);
        }
      });
    });
    vol += v; mv = Math.max(mv, v); ms = Math.max(ms, n);
    const wk = wkn(dnum(s.d)), mo = +s.d.slice(0, 4) * 12 + +s.d.slice(5, 7);
    W[wk] = (W[wk] || 0) + 1;
    M[mo] = (M[mo] || 0) + 1;
    (Y[wk] = Y[wk] || new Set()).add(s.day);
  });

  const byD = {};
  D.ss.forEach(s => (byD[s.d] = byD[s.d] || []).push(s));
  const sx = new Map(), LOG = [];
  let xp = +D.px || 0, prov = 0, rec = 0, last = null, cn = 0;
  let shields = 0, shieldsUsed = 0;
  let maxSingleDmg = 0, doublePR = false, phoenix = false, comebackStart = null;
  const dlEnds = dlWin().map(([, e]) => e);
  const curYM = td().slice(0, 7);
  let moTr = 0, moPR = 0;
  const kmByMonth = {};
  const atrof = g => {
    if (!(g > ATR_DIAS)) return null;
    const p = xp * Math.min(0.25, (g - ATR_DIAS) * 0.005);
    xp -= p; rec += p;
    return { dias: g, xp: p };
  };

  Object.keys(byD).sort().forEach(d => {
    const n = dnum(d), ok = isFinite(n);
    let st = 0;
    if (ok) {
      if (last != null) {
        const g0 = eg(last, n), a = atrof(g0);
        if (a) LOG.push({ ...a, d });
        if (n - last >= 7 || dlEnds.some(e => e >= last && e < n)) comebackStart = n;
        if (g0 <= STK_GAP) {
          cn = cn + 1;
        } else if (g0 <= STK_SHIELD_GAP && shields > 0) {
          shields--;
          shieldsUsed++;
          cn = cn + 1;
        } else {
          cn = 1;
        }
      } else cn = 1;
      if (cn > 0 && cn % STK_SHIELD_STEP === 0) {
        shields = Math.min(STK_SHIELD_MAX, shields + 1);
      }
      st = cn >= STK_META ? cn : 0;
    }
    const m = st >= 1 ? STK_MULT : 1;
    byD[d].forEach(s => {
      const v = s.ex.reduce((a, e) => a + volE(e, swt(s)), 0);
      let pr = 0, prCount = 0;
      const prLifts = [];
      s.ex.forEach(e => {
        const k = mk(e.n);
        if (k) {
          const o = Math.max(...e.s.map(([w, r]) => r <= maxReps ? rm(w, r) : 0));
          if (rc[k] && o > rc[k] * 1.0001) { pr = 1; prCount++; prLifts.push(L[k]); }
          rc[k] = Math.max(rc[k] || 0, o);
        } else if (P.customPlans && !cd(e.n)) {
          const en = nz(e.n);
          const o = Math.max(...e.s.map(([w, r]) => (w > 0 && r >= 1 && r <= 15) ? rm(w, r) : 0));
          if (rcAll[en] && o > rcAll[en] * 1.0001) { pr = 1; prCount++; prLifts.push(e.n); }
          rcAll[en] = Math.max(rcAll[en] || 0, o);
        }
      });
      if (prCount >= 2) doublePR = true;
      if (pr && comebackStart != null && ok && (n - comebackStart) <= 14) phoenix = true;
      const g = Math.round(s.ex.reduce((a, e) => a + xpE(e, swt(s)), 0) * (pr ? 1.05 : 1) * m);
      const prCrit = pr ? Math.max(1, Math.round(g * 0.10)) : 0;
      xp += g;
      const sessionDmg = Math.round((g + prCrit + (+s.comboDmg || 0)) * bossMult());
      if (sessionDmg > maxSingleDmg) maxSingleDmg = sessionDmg;
      if (rec > 0) { const q = Math.min(rec, g * 0.5); xp += q; rec -= q; }
      const qk = wkn(n), Q = QW[qk] = QW[qk] || { f: new Set(), p: 0, d: 0 };
      if (P.customPlans) {
        Q.f.add(s.d + '|' + s.day);
        if (Q.f.size >= 4 || getSessionRunKm(s) > 0 || s.ex.some(e => car(e.n))) Q.d = 1;
      } else {
        if ((P.missionForceDays || []).includes(s.day)) Q.f.add(s.day);
        if ((P.missionBonusDays || []).includes(s.day)) Q.d = 1;
      }
      if (pr) Q.p = 1;
      sx.set(s, { v, b: v / XP_DIV, m, x: g, prCrit, st, pr, prCount, prLifts });
      if (P.hasProvas) s.ex.forEach(e => e.s.forEach(([w2, r]) => PBU(pb, e.n, w2, r, s.day)));

      const ym = (s.d || '').slice(0, 7);
      if (ym) {
        const rkm = getSessionRunKm(s);
        if (rkm > 0) kmByMonth[ym] = (kmByMonth[ym] || 0) + rkm;
        if (ym === curYM) { moTr++; if (pr) moPR += prCount; }
      }
    });
    if (P.hasProvas) {
      const pv = PV.reduce((a, x) => a + (pb[x.id] ? TIERS.filter(q => pf(x, pb[x.id]) >= q).reduce((z, q) => z + TXP[q], 0) : 0), 0);
      xp += pv - prov;
      prov = pv;
    }
    if (ok) last = n;
  });

  // Provas Oficiais de Corrida
  const racesMeta = computeRacesMeta();
  xp += racesMeta.totalXP;
  if (racesMeta.maxRaceBossDmg > maxSingleDmg) maxSingleDmg = racesMeta.maxRaceBossDmg;
  racesMeta.list.forEach(r => {
    const ym = (r.d || '').slice(0, 7);
    if (ym && +r.km > 0) kmByMonth[ym] = (kmByMonth[ym] || 0) + (+r.km);
    if (ym === curYM) {
      moTr++;
      const info = racesMeta.map.get(r);
      if (info && info.isNewPR) moPR++;
    }
  });
  const maxMonthKm = Object.values(kmByMonth).length ? Math.max(...Object.values(kmByMonth)) : 0;
  const curMoKm = Math.round((kmByMonth[curYM] || 0) * 10) / 10;

  // Missões Semanais
  let qx = 0, perfectWk = false;
  Object.values(QW).forEach(q => {
    const doneAll = (q.f.size >= 3 && q.p && q.d);
    if (doneAll) perfectWk = true;
    qx += (q.f.size >= 3 ? 150 : 0) + (q.p ? 150 : 0) + (q.d ? 100 : 0);
  });
  xp += qx;

  // XP de Conquistas desbloqueadas + Desafios do Mês concluídos
  let achXP = 0;
  if (typeof B !== 'undefined' && Array.isArray(B)) {
    B.forEach(item => { if (D.u && D.u[item.id]) achXP += (item.xp || 0); });
  }
  let mchXP = 0;
  Object.values(D.mch || {}).forEach(moObj => {
    if (!moObj || typeof moObj !== 'object') return;
    Object.entries(moObj).forEach(([k, done]) => { if (done && MCH_XP[k]) mchXP += MCH_XP[k]; });
  });
  xp += achXP + mchXP;

  const T = dnum(td()), gl = last == null ? null : eg(last, T), atr = last == null ? null : atrof(gl);
  const shieldProtecting = last != null && gl > STK_GAP && gl <= STK_SHIELD_GAP && shields > 0;
  const alive = last != null && (gl <= STK_GAP || shieldProtecting);
  const stk = alive && cn >= STK_META ? cn : 0, wkc = alive ? cn : 0;
  const nextShieldDays = shields >= STK_SHIELD_MAX ? 0 : (STK_SHIELD_STEP - (wkc % STK_SHIELD_STEP));
  const xpd = Math.max(0, Math.round(xp)), fi = [];
  for (const k in Z) {
    const vals = Object.values(Z[k]).filter(v => v > 0);
    if (!vals.length) continue;
    const tp = vals.sort((p, q) => q - p).slice(0, 2);
    const vv = tp.reduce((p, q) => p + q, 0) / tp.length;
    fi.push(Math.min(1, vv / LT[k]));
  }
  const fs = fi.length ? fi.reduce((p, q) => p + q, 0) / fi.length : 0;
  // v8.1: Nível 100% por XP de todos os treinos (2.800·n + 265·n², ×1,35 equilíbrio feminino) + migração suave sem alterar níveis atuais
  const xpdEff = Math.round(xpd * bossMult());
  let v8Off = (D.p && D.p.v81XpOff != null && isFinite(+D.p.v81XpOff)) ? +D.p.v81XpOff : null;
  if (v8Off === null && !P.isFriendsApp && D.ss.length > 0 && (+D.p.peakLc74 > 1 || +D.lv > 1)) {
    const prevLc = Math.max(+D.p.peakLc74 || 1, +D.lv || 1);
    v8Off = Math.round(CXP(prevLc) - xpdEff);
  }
  const rawLvXp = Math.max(0, xpdEff + (v8Off || 0));
  const xpBase = (D.ss.length || (D.races && D.races.length)) ? Math.max(rawLvXp, +D.p.peakXp81 || 0) : rawLvXp;
  xp = xpBase;
  if (atr) {
    const pc = Math.min(0.25, (gl - ATR_DIAS) * 0.005), x0 = xp;
    xp = x0 * (1 - pc);
    atr.xp = x0 - xp;
  }
  const lv = LV(xp), ds = D.ss.map(s => Date.parse(s.d)).filter(isFinite);
  const f = (o, n) => Object.keys(o).filter(k => o[k] >= n).map(Number).sort((x, y) => x - y);
  const run = a => { let t = 0, c = 0; a.forEach((k, i) => { c = i && k === a[i - 1] + 1 ? c + 1 : 1; t = Math.max(t, c); }); return t; };

  _sCache = {
    b, h, pb, xpd, xpdEff, fs, xpBase, v8Off, qw: QW[wkn(T)], vol, mv, ms, xp, lv, sx, LOG, atr, gl, last,
    lastD: last == null ? null : dstr(last), stk, wkc, shields, shieldsUsed, shieldProtecting, nextShieldDays, mult: stk >= 1, n: D.ss.length,
    wk: run(f(W, 3)), mo: run(f(M, 4)),
    yr: ds.length ? Math.floor((Math.max(...ds) - Math.min(...ds)) / 315576e5) : 0,
    full: Object.values(Y).some(x => x.size >= (P.customPlans ? 4 : 5)), t: rank(lv),
    racesMeta, maxMonthKm, maxSingleDmg, doublePR, phoenix, perfectWk,
    achXP, mchXP, monthStats: { ym: curYM, tr: moTr, km: curMoKm, pr: moPR },
    exBest1RM, exLast
  };
  _sDirty = false;
  return _sCache;
}

function syncPeakLc(s) {
  if (!s || (!D.ss.length && !(D.races && D.races.length))) return;
  if (D.p.v81XpOff == null) {
    D.p.v81XpOff = (s.v8Off != null && isFinite(s.v8Off)) ? Math.round(s.v8Off) : 0;
  }
  const cur = Math.round(+s.xpBase || 0);
  if (cur > (+D.p.peakXp81 || 0)) D.p.peakXp81 = cur;
}

/* ===== CONQUISTAS v4.4+ (Raridades, XP, Progresso, Títulos & Desafios do Mês) ===== */
const B = [];
const duoBossCount = () => (typeof DUO !== 'undefined' && Array.isArray(DUO.trophies)) ? DUO.trophies.length : 0;
const duoMaxTier = () => {
  if (typeof DUO === 'undefined') return 1;
  const fromTr = (DUO.trophies || []).reduce((m, t) => Math.max(m, +t.tier || 1), 0);
  const fromMap = Object.values((DUO && DUO.bossTiers) || {}).reduce((m, v) => Math.max(m, +v || 1), 1);
  return Math.max(fromTr, fromMap);
};
const duoMyCupWins = () => {
  try {
    if (typeof DUO === 'undefined' || !DUO.peer) return 0;
    const wk = wkn(dnum(td()));
    const dow = new Date().getDay();
    return getCupWins({ wk }, DUO.peer, dow === 6 || dow === 0).myWins;
  } catch (e) { return 0; }
};
function rebuildAchievements() {
  B.length = 0;
  const AC = P.achievements;
  const mkB = (obj) => {
    const rar = ACH_RARITY[obj.rarity] || ACH_RARITY.bronze;
    B.push(Object.assign({ xp: rar.xp }, obj));
  };

// 1. Força Bruta
Object.keys(L).forEach((k, ki) => AC.liftThresholds.forEach((t, i) => {
  const rarity = i <= 1 ? 'bronze' : i <= 3 ? 'prata' : i <= 5 ? 'ouro' : 'lendaria';
  const title = i === 4 ? `${AC.liftRanks[i]} do ${L[k]}` : i === 6 ? `Deus do ${L[k]}` : '';
  mkB({
    id: k + t, c: 'Força Bruta', i: IC[ki], n: AC.liftRanks[i] + ' · ' + L[k],
    d: `1RM de ${t} kg em ${L[k]}`, rarity, title,
    f: s => s.b[k] >= t,
    prog: s => ({ cur: Math.round((s.b[k] || 0) * 10) / 10, max: t, unit: 'kg' })
  });
}));

// 2. Volume e Dedicação
AC.volTiers.forEach(([t, n], i) => mkB({
  id: 'v' + t, c: 'Volume e Dedicação', i: '🏋️', n,
  d: `${t.toLocaleString('pt-PT')} t levantadas no total`,
  rarity: i <= 1 ? 'bronze' : i <= 3 ? 'prata' : i <= 5 ? 'ouro' : 'lendaria',
  title: i === 4 ? 'Liga de Ferro' : i === 6 ? 'Aço Infinito' : '',
  f: s => s.vol / 1e3 >= t,
  prog: s => ({ cur: Math.round((s.vol / 1e3) * 10) / 10, max: t, unit: 't' })
}));
[1, 10, 50, 100, 250, 500, 1000].forEach((t, i) => mkB({
  id: 's' + t, c: 'Volume e Dedicação', i: '🎖️', n: t + (t > 1 ? ' Treinos' : ' Treino'),
  d: t + ' treinos registados',
  rarity: i <= 1 ? 'bronze' : i <= 3 ? 'prata' : i <= 5 ? 'ouro' : 'lendaria',
  title: t === 100 ? 'Centurião do Ginásio' : t === 500 ? 'Veterano do Ferro' : '',
  f: s => s.n >= t,
  prog: s => ({ cur: s.n, max: t, unit: 'treinos' })
}));

// 3. Consistência Temporal
[2, 4, 8, 12, 26, 52].forEach((t, i) => mkB({
  id: 'w' + t, c: 'Consistência Temporal', i: '🔥', n: t + ' Semanas de Fogo',
  d: t + ' semanas seguidas com 3+ treinos',
  rarity: i <= 1 ? 'bronze' : i <= 3 ? 'prata' : i === 4 ? 'ouro' : 'lendaria',
  title: t === 26 ? 'Inquebrável' : t === 52 ? 'Chama Eterna' : '',
  f: s => s.wk >= t,
  prog: s => ({ cur: s.wk, max: t, unit: 'sem.' })
}));
[1, 3, 6, 12, 24].forEach((t, i) => mkB({
  id: 'm' + t, c: 'Consistência Temporal', i: '📅', n: t + (t > 1 ? ' Meses' : ' Mês') + ' Imparável',
  d: t + ' meses seguidos com 4+ treinos',
  rarity: i === 0 ? 'bronze' : i <= 2 ? 'prata' : i === 3 ? 'ouro' : 'lendaria',
  title: t === 12 ? 'Imparável' : '',
  f: s => s.mo >= t,
  prog: s => ({ cur: s.mo, max: t, unit: 'meses' })
}));
[1, 2, 3, 5].forEach((t, i) => mkB({
  id: 'y' + t, c: 'Consistência Temporal', i: '⏳', n: t + (t > 1 ? ' Anos' : ' Ano') + ' de Lenda',
  d: t + (t > 1 ? ' anos' : ' ano') + ' de treino ativo',
  rarity: i === 0 ? 'prata' : i <= 2 ? 'ouro' : 'lendaria',
  title: t === 3 ? 'Lenda Viva' : '',
  f: s => s.yr >= t,
  prog: s => ({ cur: s.yr, max: t, unit: 'anos' })
}));

// 4. Provas Oficiais & Corrida
const _10kGoalMin = P.isMidina ? 60 : 50;
const _moKmGoal = P.isMidina ? 60 : 100;
mkB({ id: 'rc1', c: 'Provas & Corrida', i: '🏅', n: 'Primeiro Dorsal', d: 'Completar a 1.ª prova oficial', rarity: 'bronze', f: s => s.racesMeta.count >= 1, prog: s => ({ cur: s.racesMeta.count, max: 1, unit: 'provas' }) });
mkB({ id: 'rc3', c: 'Provas & Corrida', i: '🏅', n: 'Colecionador de Medalhas', d: 'Completar 3 provas oficiais', rarity: 'prata', f: s => s.racesMeta.count >= 3, prog: s => ({ cur: s.racesMeta.count, max: 3, unit: 'provas' }) });
mkB({ id: 'rc5', c: 'Provas & Corrida', i: '🏅', n: 'Veterano do Asfalto', d: 'Completar 5 provas oficiais', rarity: 'ouro', title: P.isMidina ? 'Rainha do Dorsal' : 'Senhor do Dorsal', f: s => s.racesMeta.count >= 5, prog: s => ({ cur: s.racesMeta.count, max: 5, unit: 'provas' }) });
mkB({ id: 'rc10', c: 'Provas & Corrida', i: '🏆', n: 'Lenda das Provas', d: 'Completar 10 provas oficiais', rarity: 'lendaria', title: 'Papa-Quilómetros', f: s => s.racesMeta.count >= 10, prog: s => ({ cur: s.racesMeta.count, max: 10, unit: 'provas' }) });
mkB({ id: 'rc10k_fast', c: 'Provas & Corrida', i: '⚡', n: `Sub-${_10kGoalMin} nos 10K`, d: `Correr uma prova oficial de 10 km abaixo de ${_10kGoalMin} min`, rarity: 'ouro', title: 'Relâmpago 10K', f: s => s.racesMeta.best10kSec > 0 && s.racesMeta.best10kSec < _10kGoalMin * 60 });
mkB({ id: 'rc21k', c: 'Provas & Corrida', i: '🏃', n: 'Finisher Meia-Maratona', d: 'Completar uma prova oficial de 21,1 km', rarity: 'lendaria', title: 'Meia-Maratonista', f: s => !!s.racesMeta.hasHalf });
mkB({ id: 'run_mo', c: 'Provas & Corrida', i: '🛣️', n: `Corredor de ${_moKmGoal} km`, d: `Acumular ${_moKmGoal} km de corrida num único mês`, rarity: 'ouro', title: 'Maratonista do Mês', f: s => s.maxMonthKm >= _moKmGoal, prog: s => ({ cur: Math.round(s.maxMonthKm * 10) / 10, max: _moKmGoal, unit: 'km' }) });

// 5. Casal & Arena (Co-Op)
mkB({ id: 'duo_b1', c: 'Casal & Arena', i: '🐉', n: 'Primeiro Boss Abatido', d: 'Derrotar o 1.º Boss em equipa na Arena', rarity: 'bronze', f: () => duoBossCount() >= 1, prog: () => ({ cur: duoBossCount(), max: 1, unit: 'boss' }) });
mkB({ id: 'duo_b5', c: 'Casal & Arena', i: '⚔️', n: 'Caçadores de Bosses', d: 'Derrotar 5 Bosses em equipa', rarity: 'prata', f: () => duoBossCount() >= 5, prog: () => ({ cur: duoBossCount(), max: 5, unit: 'bosses' }) });
mkB({ id: 'duo_b15', c: 'Casal & Arena', i: '🔥', n: 'Exterminadores de Titãs', d: 'Derrotar 15 Bosses em equipa', rarity: 'ouro', title: 'Caçador de Bosses', f: () => duoBossCount() >= 15, prog: () => ({ cur: duoBossCount(), max: 15, unit: 'bosses' }) });
mkB({ id: 'duo_t3', c: 'Casal & Arena', i: '💜', n: 'Sobreviventes Tier 3', d: 'Alcançar Bosses de Tier 3 na Arena', rarity: 'prata', f: () => duoMaxTier() >= 3, prog: () => ({ cur: duoMaxTier(), max: 3, unit: 'tier' }) });
mkB({ id: 'duo_t5', c: 'Casal & Arena', i: '👑', n: 'Elite do Tier 5', d: 'Alcançar Bosses de Tier 5 (Apex) na Arena', rarity: 'lendaria', title: 'Destruidor Apex', f: () => duoMaxTier() >= 5, prog: () => ({ cur: duoMaxTier(), max: 5, unit: 'tier' }) });
mkB({ id: 'duo_rc1', c: 'Casal & Arena', i: '💞', n: 'Dupla no Asfalto', d: 'Completar uma prova oficial juntos', rarity: 'prata', f: s => s.racesMeta.togetherCount >= 1, prog: s => ({ cur: s.racesMeta.togetherCount, max: 1, unit: 'prova' }) });
mkB({ id: 'duo_cup3', c: 'Casal & Arena', i: '🏆', n: 'Tricampeão da Taça', d: 'Vencer 3 semanas no Cabo de Guerra', rarity: 'ouro', title: P.isMidina ? 'Campeã da Taça' : 'Campeão da Taça', f: () => duoMyCupWins() >= 3, prog: () => ({ cur: duoMyCupWins(), max: 3, unit: 'vitórias' }) });

// 6. Feitos Épicos
mkB({ id: 'ep_wk', c: 'Feitos Épicos', i: '🌟', n: 'Semana Perfeita', d: 'Completar as 3 missões semanais na mesma semana', rarity: 'prata', f: s => !!s.perfectWk, prog: s => { const q = s.qw || { f: new Set(), p: 0, d: 0 }; const cur = (q.f.size >= 3 ? 1 : 0) + (q.p ? 1 : 0) + (q.d ? 1 : 0); return { cur: s.perfectWk ? 3 : cur, max: 3, unit: 'missões' }; } });
mkB({ id: 'ep_hit', c: 'Feitos Épicos', i: '💥', n: 'Golpe Devastador', d: 'Causar 1.500+ de dano ao Boss num único treino ou prova', rarity: 'ouro', title: 'Golpe Devastador', f: s => s.maxSingleDmg >= 1500, prog: s => ({ cur: Math.round(s.maxSingleDmg), max: 1500, unit: 'dano' }) });
mkB({ id: 'ep_phx', c: 'Feitos Épicos', i: '🦅', n: 'Fénix', d: 'Regressar após pausa (7+ dias) ou descarga e bater PR em 14 dias', rarity: 'ouro', title: 'Fénix', f: s => !!s.phoenix });
mkB({ id: 'ep_2pr', c: 'Feitos Épicos', i: '🎯', n: 'Precisão Cirúrgica', d: 'Bater 2 recordes principais no mesmo treino', rarity: 'ouro', title: 'Precisão Cirúrgica', f: s => !!s.doublePR });

// 7. Segredos
AC.secrets.forEach(([n, d, f], i) => mkB({
  id: 'x' + i, c: 'Segredos', i: '🗝️', n, d, f, x: 1,
  rarity: i === 1 ? 'lendaria' : 'ouro',
  title: i === 0 ? 'Trio de Aço' : i === 1 ? 'Totalista de Elite' : i === 5 ? 'Titã do Ferro' : ''
}));
}
rebuildAchievements();

function syncProfileRefs() {
  L = P.lifts;
  DN = P.days;
  PL = P.plans;
  RK2 = P.ranks;
  LT = P.limits;
  if (!getDays().includes(day)) day = getDays()[0];
  rebuildAchievements();
  invS();
}

function getMonthlyDefs() {
  const kmGoal = P.isMidina ? 20 : 30;
  return [
    { id: 'tr', n: '12 Treinos no Mês', ico: '🏋️', max: 12, unit: 'treinos', xp: MCH_XP.tr, cur: s => s.monthStats.tr },
    { id: 'km', n: `${kmGoal} km Corridos no Mês`, ico: '🏃', max: kmGoal, unit: 'km', xp: MCH_XP.km, cur: s => s.monthStats.km },
    { id: 'pr', n: '2 Recordes Pessoais no Mês', ico: '🏅', max: 2, unit: 'PRs', xp: MCH_XP.pr, cur: s => s.monthStats.pr }
  ];
}

function chk() {
  const s = S(), nw = [], nwMch = [];
  B.forEach(b => { if (!D.u[b.id] && b.f(s)) { D.u[b.id] = td(); nw.push(b); } });
  const ym = s.monthStats.ym;
  D.mch = D.mch || {};
  const moRec = D.mch[ym] = D.mch[ym] || {};
  getMonthlyDefs().forEach(m => {
    if (!moRec[m.id] && m.cur(s) >= m.max) {
      moRec[m.id] = true;
      nwMch.push(m);
    }
  });
  if (nw.length || nwMch.length) invS();
  nw.mch = nwMch;
  return nw;
}

const nb = nw => {
  if (nw.length > 3) toast('🏆 ' + nw.length + ' novas conquistas!');
  else nw.forEach(b => toast(`🏆 ${b.n} (+${b.xp} XP)`));
  (nw.mch || []).forEach(m => toast(`📆 Desafio do Mês concluído: ${m.n} (+${m.xp} XP)!`));
};

function equipTitle(title) {
  if (!title) { delete D.p.title; }
  else if (D.p.title === title) { delete D.p.title; toast('Título removido'); }
  else { D.p.title = title; toast(`👑 Título equipado: « ${title} »`); }
  save();
  duoPushWorkout(null, null, S());
  R();
}

function getAlmostThere(s, limit) {
  const items = [];
  B.forEach(b => {
    if (D.u[b.id] || b.x || !b.prog) return;
    const p = b.prog(s);
    if (!p || !(p.max > 0)) return;
    const pct = Math.min(0.999, Math.max(0, p.cur / p.max));
    if (pct > 0) items.push({ b, cur: p.cur, max: p.max, unit: p.unit, pct });
  });
  items.sort((a, b) => b.pct - a.pct);
  return items.slice(0, limit || 2);
}

function vAlmostThere(s, limit) {
  const list = getAlmostThere(s, limit || 2);
  if (!list.length) return '';
  return `<div class="c col">
    <div class="row-between">
      <b class="t-acc">🎯 Quase lá!</b>
      <button class="g btn-xs" onclick="V='p';subP='ach';R();scrollTo(0,0)">Ver todas</button>
    </div>
    <div class="col">
      ${list.map(({ b, cur, max, unit, pct }) => {
        const rar = ACH_RARITY[b.rarity] || ACH_RARITY.bronze;
        const rem = Math.max(0, Math.round((max - cur) * 10) / 10);
        return `<div class="almost-item">
          <div class="row-between t-xs">
            <span class="trunc"><b>${b.i} ${esc(b.n)}</b></span>
            <span class="t-xxs fw-b shrink0" style="color:${rar.col}">${rar.ico} +${b.xp} XP</span>
          </div>
          <div class="row-between t-xxs t-dim mt1 num">
            <span>Faltam <b class="t-soft">${fm(rem)} ${esc(unit)}</b> (${fm(cur)} / ${fm(max)})</span>
            <b class="t-acc">${Math.round(pct * 100)}%</b>
          </div>
          <div class="ach-prog-track"><div class="ach-prog-fill" style="width:${Math.round(pct * 100)}%"></div></div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function vMonthlyChallenges(s) {
  const defs = getMonthlyDefs();
  const ym = s.monthStats.ym;
  const moRec = (D.mch && D.mch[ym]) || {};
  const mIdx = Math.max(0, (+ym.slice(5, 7) || 1) - 1);
  const totalSeals = Object.values(D.mch || {}).reduce((acc, obj) => acc + Object.values(obj || {}).filter(Boolean).length, 0);

  return `<div class="c col">
    <div class="row-between">
      <b class="t-gold">📆 Desafios de ${MES[mIdx] || 'Mês'}</b>
      <span class="chip chip-warn">🏅 ${totalSeals} selos ganhos</span>
    </div>
    ${defs.map(m => {
      const cur = m.cur(s), done = !!moRec[m.id] || cur >= m.max;
      const pct = Math.min(100, Math.round((cur / m.max) * 100));
      return `<div class="mch-item ${done ? 'done' : ''}">
        <div class="row-between t-xs">
          <span>${done ? '✅' : m.ico} <b>${esc(m.n)}</b></span>
          <span class="t-xxs fw-b ${done ? 't-acc' : 't-gold'}">+${m.xp} XP</span>
        </div>
        <div class="row-between t-xxs t-dim mt1 num">
          <span>${fm(Math.min(cur, m.max))} / ${fm(m.max)} ${esc(m.unit)}</span>
          <span>${pct}%</span>
        </div>
        <div class="ach-prog-track"><div class="ach-prog-fill" style="width:${pct}%"></div></div>
      </div>`;
    }).join('')}
  </div>`;
}

/* ===== AVATAR, VÍDEO E SCANNER MUSCULAR ===== */
const bf = () => { const { kg, cm } = D.p; if (!kg || !cm) return 0.4; return Math.min(1, Math.max(0, (kg / ((cm / 100) ** 2) - 19) / 16)); };
const mf = s => Math.min(1, 0.8 * Math.min(1, (s.b.sup + s.b.agach + s.b.dead + s.b.hip) / ((D.p.kg || 70) * (P.avatarBodyDiv || 8.5))) + 0.2 * Math.min(1, (s.lv - 1) / 40));

function av(v, b, m) {
  const F = v === 'f', d = m * (1 - 0.45 * b), sw = 31 + 7 * b + 11 * m, w = 19 + 11 * b + 3 * m, hp = 23 + 7 * b + 2 * m;
  const ua = 7.5 + 2.5 * b + 4.5 * m, fa = 5.5 + 1.8 * b + 2.2 * m, th = 13.5 + 5 * b + 4 * m, e1 = hp * 0.55 + th * 0.85 + 1.5;
  const K = 'url(#sk)', acc = P.accentHex;
  const X = a => Math.round((100 + a) * 10) / 10, N = n => Math.round(n * 10) / 10;
  const lb = (x1, y1, w1, x2, y2, w2, g) => { const c = (w1 + w2) / 2 + 2 * g, xm = (x1 + x2) / 2, ym = (y1 + y2) / 2; return `M${N(x1 - w1)} ${y1}Q${N(xm - c)} ${ym} ${N(x2 - w2)} ${y2}L${N(x2 + w2)} ${y2}Q${N(xm + c)} ${ym} ${N(x1 + w1)} ${y1}Z`; };
  const Pth = (p, f, o = 1) => `<path d="${p}" fill="${f}" fill-opacity="${o}"/>`;
  const Ls = (p, o, k = 1.2) => `<path d="${p}" fill="none" stroke="#2a1208" stroke-opacity="${o}" stroke-width="${k}" stroke-linecap="round"/>`;
  let r = Pth(lb(X(hp * 0.55), 190, th * 0.85, X(hp * 0.5 + 2), 262, th * 0.5, 2 + 3 * m), K) +
          Pth(lb(X(hp * 0.5 + 2), 262, th * 0.5, X(hp * 0.42 + 3), 316, 4.2, F ? 1.5 + 2 * m : 2 + 5.5 * m), K) +
          `<ellipse cx="${X(hp * 0.42 + 4)}" cy="322" rx="7" ry="4" fill="#27272a" stroke="${acc}" stroke-opacity=".5"/>`;
  r += Pth(`M100 60Q${X(sw * 0.5)} 60 ${X(sw)} 72L${X(sw - 1)} 100Q${X(w + 3)} 130 ${X(w)} 168Q${X(hp)} 176 ${X(hp)} 200L100 204Z`, K);
  r += Pth(`M100 168L${X(w + 1)} 168Q${X(hp + 2)} 176 ${X(hp + 2)} 200L${X(e1)} 232L100 232Z`, '#1c1c20') +
       `<path d="M100 170H${X(w + 1)}M${X(hp + 1)} 182L${X(e1 - 1)} 230" fill="none" stroke="${acc}" stroke-opacity=".8" stroke-width="1.4"/>`;
  r += Pth(lb(X(sw + 4), 78, ua + 2, X(sw + 9), 128, ua * 0.78, 1.5 + 3.5 * m), K) +
       Pth(lb(X(sw + 9), 128, ua * 0.78, X(sw + 8), 176, fa * 0.62, 1 + 2 * m), K) +
       `<ellipse cx="${X(sw + 8)}" cy="186" rx="${N(fa * 0.7)}" ry="10" fill="${K}"/><ellipse cx="${X(sw + 4)}" cy="78" rx="${N(ua + 3)}" ry="15" fill="${K}"/>`;
  const ct = F ? Ls('M100 106V170', 0.1 + 0.45 * d) + Ls('M100 70V100', 0.2) : Ls('M100 62V202', 0.25 + 0.45 * d, 1.4);
  const hd = Pth(lb(100, 44, 6.5 + 2 * m, 100, 62, 8 + 3 * m, 0), K) + `<ellipse cx="100" cy="30" rx="12.5" ry="15.5" fill="${K}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 330" width="200" height="330"><defs><linearGradient id="sk"><stop offset="0" stop-color="#dba478"/><stop offset=".55" stop-color="#c58a5f"/><stop offset="1" stop-color="#7a4a31"/></linearGradient><radialGradient id="gl"><stop offset="0" stop-color="${acc}" stop-opacity=".28"/><stop offset="1" stop-color="${acc}" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="170" r="140" fill="url(#gl)"/><ellipse cx="100" cy="327" rx="64" ry="5" fill="${acc}" fill-opacity=".3"/><g id="r">${r}</g><use href="#r" transform="translate(200 0) scale(-1 1)"/>${ct}${hd}</svg>`;
}
const fb = v => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(av(v === 'frente' ? 'f' : 'b', bf(), mf(S())));
const asrc = (v, lv) => { const k = stg(lv)[0]; return IM[k + '|' + v] || (P.avatarStages[k] || {})[v] || fb(v); };

const IDB = (() => {
  let p;
  const op = () => p = p || new Promise((ok, ko) => {
    try {
      const r = indexedDB.open(P.idbName, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('m');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    } catch (e) { ko(e); }
  });
  const tx = (md, f) => op().then(db => new Promise((ok, ko) => {
    const t = db.transaction('m', md), q = f(t.objectStore('m'));
    t.oncomplete = () => ok(q && q.result);
    t.onerror = t.onabort = () => ko(t.error);
  }));
  return {
    get: k => tx('readonly', s => s.get(k)),
    put: (k, v) => tx('readwrite', s => s.put(v, k)),
    del: k => tx('readwrite', s => s.delete(k)),
    keys: () => tx('readonly', s => s.getAllKeys())
  };
})();

const VU = {}, VX = new Set(), VBAD = new Set();
const _vidBlobMap = new Map(), _vidBlobPend = new Map(), _imgWarmed = new Set();
const MAX_VID_BLOBS = 10;

function warmImage(url) {
  if (!url || url.startsWith('data:') || _imgWarmed.has(url)) return;
  _imgWarmed.add(url);
  const im = new Image();
  im.decoding = 'async';
  im.src = url;
}

function getCachedVideoSync(url) {
  if (!url) return '';
  if (url.startsWith('blob:') || url.startsWith('data:')) return url;
  return _vidBlobMap.get(url) || '';
}

function getFastVideoUrl(url) {
  if (!url) return Promise.resolve(null);
  if (url.startsWith('blob:') || url.startsWith('data:')) return Promise.resolve(url);
  if (_vidBlobMap.has(url)) {
    const val = _vidBlobMap.get(url);
    _vidBlobMap.delete(url);
    _vidBlobMap.set(url, val);
    return Promise.resolve(val);
  }
  if (_vidBlobPend.has(url)) return _vidBlobPend.get(url);
  const prom = fetch(url)
    .then(r => (r && r.ok ? r.blob() : null))
    .then(blob => {
      if (!blob || !blob.size) return null;
      const objUrl = URL.createObjectURL(blob);
      _vidBlobMap.set(url, objUrl);
      if (_vidBlobMap.size > MAX_VID_BLOBS) {
        const oldestKey = _vidBlobMap.keys().next().value;
        const oldestVal = _vidBlobMap.get(oldestKey);
        _vidBlobMap.delete(oldestKey);
        // Só liberta se não estiver a ser usado num elemento <video> ativo
        const inUse = [...document.querySelectorAll('video')].some(v => v.src === oldestVal);
        if (!inUse && oldestVal) try { URL.revokeObjectURL(oldestVal); } catch (e) {}
      }
      return objUrl;
    })
    .catch(() => null)
    .finally(() => _vidBlobPend.delete(url));
  _vidBlobPend.set(url, prom);
  return prom;
}

const hasV = k => !VBAD.has(k) && (VX.has(k) || !!P.avatarVideos[k]);
async function vsrc(k) {
  if (k in VU && VU[k]) return VU[k];
  let u = null;
  if (VX.has(k)) {
    try {
      const x = await IDB.get(k + '|video');
      if (x) u = typeof x === 'string' ? x : URL.createObjectURL(x);
    } catch (e) {}
  }
  if (!u && P.avatarVideos[k]) {
    const raw = P.avatarVideos[k];
    u = (await getFastVideoUrl(raw)) || raw;
  }
  return VU[k] = u;
}

function vis() {
  const v = $('#iV'), elF = $('#iF'), elB = $('#iB');
  if (!v || !elF || !elB) return;
  const hv = hasV(CK);
  const f = scanMode ? scanSide : ((face === 'video' && !hv) ? 'frente' : face);

  if (f === 'video') {
    elB.style.opacity = '0';
    if (v.readyState >= 2 && !v.paused) { v.style.opacity = '1'; elF.style.opacity = '0'; }
    else {
      elF.style.opacity = '1'; v.style.opacity = '0';
      v.play().then(() => { if (face === 'video' && !scanMode && $('#iV') === v) { v.style.opacity = '1'; elF.style.opacity = '0'; } }).catch(() => {});
    }
  } else {
    v.pause(); v.style.opacity = '0';
    elF.style.opacity = (f === 'frente') ? '1' : '0';
    elB.style.opacity = (f === 'costas') ? '1' : '0';
  }
  renderScanner();
  [['btnV', 'video'], ['btnF', 'frente'], ['btnC', 'costas']].forEach(([id, x]) => {
    const b = $('#' + id);
    if (b) {
      b.className = ((!scanMode && f === x) || (scanMode && scanSide === x) ? 'b' : 'g') + ' btn-xs btn-sq';
      if (id === 'btnV') b.style.display = hv ? '' : 'none';
    }
  });
  const bs = $('#btnS');
  if (bs) bs.className = (scanMode ? 'b' : 'g') + ' btn-xs btn-sq';
}

function ap() {
  const sObj = S();
  if (!sObj) return;
  const l = sObj.lv, k = CK = stg(l)[0], v = $('#iV');
  [['frente', '#iF'], ['costas', '#iB']].forEach(([w, q]) => {
    const i = $(q);
    if (i) {
      i.onerror = () => { i.onerror = null; i.src = fb(w); };
      if (i.getAttribute('src') !== asrc(w, l)) i.src = asrc(w, l);
    }
  });
  if (v) {
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.poster = asrc('frente', l);
    v.onloadeddata = () => { if (face === 'video' && $('#iV') === v) vis(); };
    v.onplaying = () => { if (face === 'video' && !scanMode && $('#iV') === v) { v.style.opacity = '1'; if ($('#iF')) $('#iF').style.opacity = '0'; } };
    v.onerror = () => { VBAD.add(k); vis(); };
  }
  const fastU = (k in VU && VU[k]) ? VU[k] : (!VX.has(k) && P.avatarVideos[k] ? getCachedVideoSync(P.avatarVideos[k]) : '');
  if (v && fastU && hasV(k)) {
    if (v.getAttribute('src') !== fastU) v.src = fastU;
    vis();
    if (face === 'video' && !scanMode) v.play().catch(() => {});
    return;
  }
  vis();
  if (hasV(k)) {
    vsrc(k).then(u => {
      if ($('#iV') !== v || CK !== k) return;
      if (!u) { VBAD.add(k); vis(); return; }
      if (v.getAttribute('src') !== u) v.src = u;
      if (face === 'video' && !scanMode) v.play().catch(() => {});
    });
  }
}
const tf = x => { if (x === 'video') { scanMode = false; face = 'video'; } else if (scanMode) { scanSide = x; scanSel = ''; } else { face = x; } vis(); };

/* Scanner Muscular (Unificado com todos os exercícios do João e da Midina) */
let scanMode = false, scanSide = 'frente', scanSel = '';
const MUSC_MAP = [
  { rx: /supino|flexao|flexoes/, p: ['peito'], s: ['ombros', 'triceps'] },
  { rx: /ombro|desenvolvimento|press|elevacao lateral/, p: ['ombros'], s: ['triceps'] },
  { rx: /tricep|pulley/, p: ['triceps'], s: [] },
  { rx: /remada|barras|pulldown|pull down|tracao/, p: ['costas'], s: ['biceps', 'antebracos'] },
  { rx: /trapezio/, p: ['costas', 'ombros'], s: [] },
  { rx: /rosca|bicep/, p: ['biceps'], s: ['antebracos'] },
  { rx: /agachamento|front squat|leg press|leg ext|cadeira extensora|bulgaro|afundo|lunge|box jump|salto/, p: ['quadriceps', 'gluteos'], s: ['isquios'] },
  { rx: /deadlift|peso morto/, p: ['isquios', 'gluteos', 'lombar'], s: ['costas', 'quadriceps'] },
  { rx: /hiperextensao lombar/, p: ['lombar'], s: ['gluteos', 'isquios'] },
  { rx: /mesa flexora/, p: ['isquios'], s: [] },
  { rx: /elevacao pelvica|hip ?t(h)?rust|extensao de gluteo|cadeira abdut/, p: ['gluteos'], s: ['isquios'] },
  { rx: /panturrilha|saltar corda/, p: ['gemeos'], s: [] },
  { rx: /abdom|crunch|prancha/, p: ['core'], s: [] },
  { rx: /corrida|cooper|sprint|series 400|marcha|esteira|passadeira|bicicleta|eliptica|escadas|cardio/, p: ['quadriceps', 'isquios', 'gemeos'], s: ['gluteos'] }
];
const MUSC_CAP = {
  costas: 8, peito: 8, quadriceps: 9, isquios: 8, gluteos: 8,
  ombros: 6, biceps: 6, triceps: 6, core: 6, lombar: 6, gemeos: 6
};

function getMuscleFatigue() {
  const now = Date.now(), st = {};
  D.ss.forEach(s => {
    const hrs = (now - Date.parse(s.d + 'T12:00')) / 36e5;
    if (hrs < 0 || hrs > 72) return;
    const decay = Math.max(0, 1 - hrs / 72);
    (s.ex || []).forEach(e => {
      const n = nz(e.n);
      const sets = Math.max(1, (e.s || []).length);
      const effSets = car(e.n) ? Math.max(sets, 4) : sets;
      MUSC_MAP.forEach(m => {
        if (!m.rx.test(n)) return;
        const apply = (id, mult) => {
          const cap = MUSC_CAP[id] || 8;
          const add = ((effSets * mult) / cap) * decay;
          if (!st[id]) st[id] = { load: 0, hrs: Math.round(hrs), ex: e.n };
          st[id].load = Math.min(1, st[id].load + add);
          if (hrs < st[id].hrs) { st[id].hrs = Math.round(hrs); st[id].ex = e.n; }
        };
        m.p.forEach(id => apply(id, 1));
        m.s.forEach(id => apply(id, 0.4));
      });
    });
  });
  return st;
}

function renderScanner() {
  const svg = $('#scanSvg'), hud = $('#scanHud'), elF = $('#iF'), elB = $('#iB');
  if (!svg || !hud) return;
  if (!scanMode) {
    svg.classList.add('hidden'); hud.classList.add('hidden');
    if (elF) elF.classList.remove('scan-img');
    if (elB) elB.classList.remove('scan-img');
    return;
  }
  svg.classList.remove('hidden'); hud.classList.remove('hidden');
  if (elF) elF.classList.add('scan-img');
  if (elB) elB.classList.add('scan-img');
  const fat = getMuscleFatigue(), zones = P.muscleZones[scanSide] || [];
  let defs = '<defs>', shapes = '';
  zones.forEach(z => {
    const info = fat[z.id], rec = info ? Math.max(5, Math.round((1 - info.load) * 100)) : 100;
    const col = rec < 40 ? '#ff3b5c' : rec < 70 ? '#ff9f1c' : rec < 90 ? '#ffd166' : P.accentHex;
    const op = rec >= 95 ? '.28' : '.85';
    defs += `<radialGradient id="g_${z.id}"><stop offset="0%" stop-color="${col}" stop-opacity="${op}"/><stop offset="100%" stop-color="${col}" stop-opacity="0"/></radialGradient>`;
    z.pts.forEach(([cx, cy, r]) => {
      shapes += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#g_${z.id})" class="hot-pt" onclick="pickMusc('${jsEsc(z.id)}','${jsEsc(z.n)}',${rec},'${info ? jsEsc(info.ex) : ''}','${info ? info.hrs : 0}')"/>`;
    });
  });
  defs += '</defs>';
  svg.innerHTML = defs + shapes;
  if (!scanSel) {
    hud.innerHTML = `<div class="row-between"><span>🧬 <b>Scanner (${scanSide === 'frente' ? 'Frente' : 'Costas'})</b> · Toca num músculo</span><span class="t-xxs t-dim">🔴 Fadiga · 🟢 100%</span></div>`;
  }
}

function pickMusc(id, name, rec, ex, hrs) {
  scanSel = id;
  const hud = $('#scanHud');
  if (!hud) return;
  const col = rec < 40 ? 't-red' : rec < 70 ? 't-gold' : 't-acc';
  hud.innerHTML = `<div class="row-between"><b>${name}</b><b class="${col}">${rec}% recuperado</b></div><div class="t-xxs t-dim">${ex ? `Último impacto: ${ex} (há ~${hrs}h)` : 'Pronto para carga máxima nas últimas 72h'}</div>`;
}

function toggleScan() {
  scanMode = !scanMode; scanSel = '';
  if (scanMode) scanSide = (face === 'costas') ? 'costas' : 'frente';
  vis();
}

const IMS = () => { try { localStorage.setItem(P.imgKey, JSON.stringify(IM)); return 1; } catch (e) { return 0; } };
const fn = l => RK2.findIndex(x => x[0] === l) + 1;

function ai() {
  const st = +$('#xs').value, ty = $('#xv').value, k = st + '|' + ty, u = $('#xu').value.trim(), f = $('#xf').files[0];
  if (ty === 'video') {
    if (!f && !u) return toast('Escolhe um vídeo ou cola um URL.');
    if (f && !/^video\//.test(f.type)) return toast('Esse ficheiro não é um vídeo (usa MP4).');
    return IDB.put(k, f || u).then(() => {
      VX.add(st); VBAD.delete(st); delete VU[st]; face = 'video';
      toast('🎬 Vídeo guardado na fase ' + fn(st)); R();
    }).catch(() => toast('Este browser não deixou guardar o vídeo.'));
  }
  const put = v => {
    IM[k] = v;
    if (!IMS()) { delete IM[k]; return toast('Sem espaço no browser: usa uma imagem mais pequena.'); }
    toast('Imagem guardada na fase ' + fn(st)); R();
  };
  if (f) {
    if (!/^image\//.test(f.type)) return toast('Para foto escolhe uma imagem.');
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onerror = () => toast('Imagem inválida.');
      im.onload = () => {
        const z = Math.min(1, 1152 / im.height), c = document.createElement('canvas');
        c.width = Math.round(im.width * z); c.height = Math.round(im.height * z);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        put(c.toDataURL('image/jpeg', 0.85));
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  } else if (u) put(u);
  else toast('Escolhe um ficheiro ou cola um URL.');
}

function ar() {
  const l = +$('#xs').value;
  ['frente', 'costas'].forEach(v => delete IM[l + '|' + v]);
  IMS();
  IDB.del(l + '|video').catch(() => {});
  VX.delete(l); VBAD.delete(l); delete VU[l];
  toast('Fase ' + fn(l) + ' reposta'); R();
}

const vAI = () => `<div class="c col">
  <b class="t-acc">🎬 Vídeos e imagens do avatar</b>
  <p class="t-xs t-dim">Personaliza o vídeo ou as fotos de frente/costas de cada fase.</p>
  <div class="g2">
    <select id="xs" class="i i-sm">${RK2.map(([l, n], i) => `<option value="${l}">Fase ${i + 1} · Nv ${l}+ · ${n}${hasV(l) ? ' 🎬' : ''}</option>`).join('')}</select>
    <select id="xv" class="i i-sm"><option value="video">Vídeo</option><option value="frente">Foto de frente</option><option value="costas">Foto de costas</option></select>
  </div>
  <input id="xu" class="i i-sm" placeholder="URL (opcional)">
  <input type="file" accept="video/*,image/*" id="xf" class="t-xs">
  <div class="row"><button class="b btn-sm" onclick="ai()">Guardar</button><button class="g btn-sm" onclick="ar()">Repor fase</button></div>
</div>`;

/* ===== CORRIDA (MENSAL & ANUAL + DETALHE CLICÁVEL) ===== */
const MES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function getRunsList(scope, key) {
  const out = [];
  const matchDate = d => !d ? false : scope === 'm' ? d.slice(0, 7) === key : scope === 'y' ? d.slice(0, 4) === key : true;

  D.ss.forEach(s => {
    if (!s || !matchDate(s.d)) return;
    const rmRun = extractRunMetrics(s.ex);
    const sk = rmRun.km, sm = rmRun.min, names = rmRun.names;
    if (sk > 0) {
      const sec = Math.round(sm * 60);
      out.push({
        d: s.d,
        label: s.day || (names[0] || 'Corrida'),
        sub: names.length ? names.join(' · ') : 'Treino',
        isRace: false,
        km: Math.round(sk * 100) / 100,
        sec,
        paceSec: (sk > 0 && sec > 0) ? (sec / sk) : 0
      });
    }
  });

  (D.races || []).forEach(r => {
    if (!r || !(+r.km > 0) || !(+r.sec > 0) || !matchDate(r.d)) return;
    const km = +r.km, sec = +r.sec;
    out.push({
      d: r.d,
      label: r.name || 'Prova Oficial',
      sub: `Prova Oficial · ${r.type || 'Estrada'}${r.together ? ' · 💞 Juntos' : ''}`,
      isRace: true,
      km: Math.round(km * 100) / 100,
      sec,
      paceSec: (km > 0 && sec > 0) ? (sec / km) : 0
    });
  });

  out.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.isRace ? 1 : 0) - (a.isRace ? 1 : 0));
  return out;
}

function openRunsModal(scope, key, title) {
  const list = getRunsList(scope, key);
  const old = $('#runsModal'); if (old) old.remove();
  const totKm = list.reduce((a, x) => a + x.km, 0);
  const totSec = list.reduce((a, x) => a + x.sec, 0);
  const avgPace = fmtPace(totKm, totSec);
  const validPaces = list.filter(x => x.paceSec > 0);
  const bestPace = validPaces.length >= 2 ? Math.min(...validPaces.map(x => x.paceSec)) : 0;

  const o = document.createElement('div');
  o.id = 'runsModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="c c-hi modal-box tl col" style="max-width:420px">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-acc fw-b">🏃 Registo de Corridas</div>
        <div class="t-lg fw-b hud-font">${esc(title)}</div>
      </div>
      <button class="g btn-xs btn-sq" onclick="document.getElementById('runsModal').remove()">✕</button>
    </div>

    <div class="g3 tc">
      <div class="subbox" style="padding:7px 4px">
        <div class="t-xxs t-dim">Corridas</div>
        <div class="t-sm fw-b t-acc hud-font num mt1">${list.length}</div>
      </div>
      <div class="subbox" style="padding:7px 4px">
        <div class="t-xxs t-dim">Total</div>
        <div class="t-sm fw-b t-soft hud-font num mt1">${fm(totKm)} km</div>
      </div>
      <div class="subbox" style="padding:7px 4px">
        <div class="t-xxs t-dim">Pace médio</div>
        <div class="t-sm fw-b t-gold hud-font num mt1">${avgPace}</div>
      </div>
    </div>

    <div class="run-list-wrap">
      ${list.length ? list.map(r => {
        const isBest = bestPace > 0 && r.paceSec > 0 && Math.abs(r.paceSec - bestPace) < 0.5;
        const pTxt = fmtPace(r.km, r.sec);
        const tTxt = r.sec > 0 ? fmtRaceTime(r.sec) : '—';
        return `<div class="run-list-item ${isBest ? 'run-list-best' : ''}">
          <div class="row-between">
            <b class="t-xs trunc">${r.isRace ? '🏅' : '🏃'} ${esc(r.label)}</b>
            <span class="t-xxs t-mut shrink0">${fd(r.d)}</span>
          </div>
          <div class="row-between mt1 t-xs num">
            <span><b class="t-acc">${fm(r.km)} km</b> · ${tTxt}</span>
            <span class="${isBest ? 't-gold fw-b' : 't-soft'}">${isBest ? '⚡ ' : ''}${pTxt}</span>
          </div>
          <div class="t-xxs t-mut mt1 trunc">${esc(r.sub)}</div>
        </div>`;
      }).join('') : `<div class="subbox t-xs t-mut tc">Ainda sem corridas registadas neste período.</div>`}
    </div>

    <button class="b btn-sm btn-full mt1" onclick="document.getElementById('runsModal').remove()">Fechar</button>
  </div>`;
  document.body.append(o);
}

function vRunKm() {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + runOff);
  const yr = String(d.getFullYear()), mIdx = d.getMonth(), ym = `${yr}-${String(mIdx + 1).padStart(2, '0')}`;
  let mKm = 0, yKm = 0, aKm = 0, mMin = 0, yMin = 0, aMin = 0, mCnt = 0, yCnt = 0, aCnt = 0;
  D.ss.forEach(s => {
    if (!s.d) return;
    const rmRun = extractRunMetrics(s.ex);
    const sk = rmRun.km, sm = rmRun.min;
    if (sk > 0) {
      aKm += sk; aMin += sm; aCnt++;
      if (s.d.slice(0, 4) === yr) { yKm += sk; yMin += sm; yCnt++; }
      if (s.d.slice(0, 7) === ym) { mKm += sk; mMin += sm; mCnt++; }
    }
  });
  (D.races || []).forEach(r => {
    if (!r || !r.d || !(+r.km > 0) || !(+r.sec > 0)) return;
    const sk = +r.km, sm = (+r.sec || 0) / 60;
    aKm += sk; aMin += sm; aCnt++;
    if (r.d.slice(0, 4) === yr) { yKm += sk; yMin += sm; yCnt++; }
    if (r.d.slice(0, 7) === ym) { mKm += sk; mMin += sm; mCnt++; }
  });
  const pace = (k, m) => fmtPace(k, m * 60);
  const mesNome = MES[mIdx] || 'Mês';
  const step = runMode === 'y' ? 12 : 1;

  return `<div class="c">
    <div class="row-between mb2 row-wrap">
      <div class="row">
        <b class="t-acc">🏃 Corrida</b>
        <button class="btn-xs ${runMode === 'm' ? 'b' : 'g'}" onclick="runMode='m';R()">Mês</button>
        <button class="btn-xs ${runMode === 'y' ? 'b' : 'g'}" onclick="runMode='y';R()">Anos</button>
      </div>
      <div class="row">
        <button class="g btn-xs btn-sq" onclick="runOff-=${step};R()">◀</button>
        <span class="t-xs fw-b tc" style="min-width:74px">${runMode === 'm' ? mesNome.slice(0, 3) + ' ' + yr : yr}${runOff === 0 ? ' · atual' : ''}</span>
        <button class="g btn-xs btn-sq" ${runOff >= 0 ? 'disabled' : ''} onclick="runOff=Math.min(0,runOff+${step});R()">▶</button>
        ${runOff !== 0 ? `<button class="b btn-xs" onclick="runOff=0;R()">Hoje</button>` : ''}
      </div>
    </div>
    ${runMode === 'm' ? `
    <div class="g2 tc">
      <button type="button" class="subbox run-tile-btn" onclick="openRunsModal('m','${ym}','${jsEsc(mesNome)} ${yr}')">
        <div class="t-xxs upper t-dim">📅 ${mesNome} ${yr}</div>
        <div class="t-xl fw-b t-acc mt1 num">${fm(mKm)} <span class="t-xs">km</span></div>
        <div class="t-xs t-dim mt1">${mCnt} corridas · ${pace(mKm, mMin)} <span class="t-acc">▾</span></div>
      </button>
      <button type="button" class="subbox run-tile-btn" onclick="openRunsModal('y','${yr}','Total Ano (${yr})')">
        <div class="t-xxs upper t-dim">🏆 Total Ano (${yr})</div>
        <div class="t-xl fw-b t-soft mt1 num">${fm(yKm)} <span class="t-xs">km</span></div>
        <div class="t-xs t-dim mt1">${yCnt} corridas · ${fmtMin(yMin)} <span class="t-acc">▾</span></div>
      </button>
    </div>` : `
    <div class="g2 tc">
      <button type="button" class="subbox run-tile-btn" onclick="openRunsModal('y','${yr}','Acumulado Ano (${yr})')">
        <div class="t-xxs upper t-dim">🏆 Acumulado Ano (${yr})</div>
        <div class="t-xl fw-b t-acc mt1 num">${fm(yKm)} <span class="t-xs">km</span></div>
        <div class="t-xs t-dim mt1">${yCnt} corridas · ritmo ${pace(yKm, yMin)} <span class="t-acc">▾</span></div>
      </button>
      <button type="button" class="subbox run-tile-btn" onclick="openRunsModal('all','','Total Histórico')">
        <div class="t-xxs upper t-dim">🌟 Total Histórico</div>
        <div class="t-xl fw-b t-soft mt1 num">${fm(aKm)} <span class="t-xs">km</span></div>
        <div class="t-xs t-dim mt1">${aCnt} corridas · ${fmtMin(aMin)} totais <span class="t-acc">▾</span></div>
      </button>
    </div>`}
  </div>`;
}

/* ===== STREAK & MISSÕES ===== */
const DS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const quando = g => g === 0 ? 'hoje' : g === 1 ? 'ontem' : g < 0 ? 'data futura' : `há ${g} dias`;

function vStk(s) {
  const T = dnum(td()), m0 = wkn(T) * 7 - 3, set = new Set(D.ss.map(x => dnum(x.d))), on = s.mult;
  const pips = DS.map((d, i) => {
    const n = m0 + i, tr = set.has(n);
    return `<div class="stk-pip"><div class="stk-bar ${tr ? 'done' : n > T ? 'fut' : ''}"></div><div class="t-xxs mt1 ${n === T ? 't-acc fw-b' : 't-mut'}">${d}</div></div>`;
  }).join('');
  const falta = Math.max(0, STK_META - s.wkc);
  const l1 = s.last == null ? 'Ainda sem treinos registados.' : `Sequência: <b>${s.wkc}/${STK_META}</b> dias de treino · ` + (falta ? `falta${falta > 1 ? 'm' : ''} ${falta} para ativar o bónus` : 'streak ativo ✔');
  const l2 = s.last == null ? '' : `Último treino: ${quando(s.gl)} · ` + (
    s.gl <= STK_GAP
      ? `treina até ${fd(dstr(s.last + STK_GAP))} para manteres o streak`
      : s.shieldProtecting
        ? `<span class="t-gold fw-b">🛡️ Escudo a proteger o streak! Treina até ${fd(dstr(s.last + STK_SHIELD_GAP))}</span>`
        : `streak reiniciado (${s.gl} dias sem treinar)`
  );
  const shieldTxt = s.shields >= STK_SHIELD_MAX
    ? `🛡️ Escudos de Streak: <b>${s.shields}/${STK_SHIELD_MAX}</b> (máximo · estende margem até ${STK_SHIELD_GAP} dias)`
    : `🛡️ Escudos de Streak: <b>${s.shields}/${STK_SHIELD_MAX}</b> · próximo em ${s.nextShieldDays}d de streak`;
  let l3 = '';
  if (s.gl != null && s.gl > ATR_DIAS) l3 = `<div class="t-xs mt2 t-red">⚠️ Em atrofia: −${fx(s.atr ? s.atr.xp : 0)} XP até agora (−0,5%/dia além de ${ATR_DIAS} dias)</div>`;
  else if (s.gl != null && s.gl >= ATR_DIAS - 2) l3 = `<div class="t-xs mt2 t-gold">⏳ A atrofia começa daqui a ${ATR_DIAS + 1 - s.gl} dia${ATR_DIAS + 1 - s.gl > 1 ? 's' : ''} sem treino</div>`;

  return `<div class="c ${s.gl > ATR_DIAS ? 'c-danger' : on ? 'c-hi' : ''}">
    <div class="row-between">
      <div class="row">
        <span style="font-size:28px;${on ? '' : 'filter:grayscale(1);opacity:.5'}" class="${on ? 'fl' : ''}">🔥</span>
        <div>
          <div class="t-xxs upper t-dim">Consistência</div>
          <div class="t-lg fw-b hud-font ${on ? 't-acc' : ''}">Streak: ${s.stk} ${s.stk === 1 ? 'dia' : 'dias'}</div>
        </div>
      </div>
      <div class="row" style="gap:5px">
        ${s.shields > 0 ? `<span class="chip chip-warn" title="Protege o streak até 5 dias num imprevisto">🛡️ ${s.shields}/${STK_SHIELD_MAX}</span>` : ''}
        ${on ? `<span class="chip chip-ok">+5% XP</span>` : `<span class="chip">Inativo</span>`}
      </div>
    </div>
    <div class="stk-pips">${pips}</div>
    <div class="t-xs t-dim mt2">${l1}</div>
    ${l2 ? `<div class="t-xs t-dim mt1">${l2}</div>` : ''}
    <div class="t-xxs t-mut mt1">${shieldTxt}</div>
    ${l3}
  </div>`;
}

function vMiss(s) {
  const q = s.qw || { f: new Set(), p: 0, d: 0 };
  const M = [
    [P.missionLabels[0], q.f.size >= 3, q.f.size + '/3', 150],
    [P.missionLabels[1], !!q.p, (q.p ? 1 : 0) + '/1', 150],
    [P.missionLabels[2], !!q.d, (q.d ? 1 : 0) + '/1', 100]
  ];
  return `<div class="c col-sm">
    <div class="t-xs t-dim">⚡ Nível <b>100% por XP de todos os treinos</b> · Dedicação <b class="t-acc">${fx(s.xpd)} XP</b>${bossMult() > 1 ? ' (×1,35)' : ''} · Força <b class="t-soft">${Math.round(s.fs * 100)}%</b></div>
    <b class="t-acc mt2">🎯 Missões da semana</b>
    ${M.map(([n, ok, p, x]) => `<div class="row-between t-sm mt1 ${ok ? 't-soft' : ''}"><span>${ok ? '✅' : '⬜'} ${n}</span><span class="t-xs t-dim num">${p} · +${x} XP</span></div>`).join('')}
  </div>`;
}

/* ===== SECÇÃO 1: HERÓI ===== */
function getAge() {
  if (!D.p.dob) return D.p.age ? fm(D.p.age) + ' anos' : '';
  const b = new Date(D.p.dob + 'T12:00'), t = new Date();
  let a = t.getFullYear() - b.getFullYear();
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
  return a + ' anos';
}

function vHeroMissionsCompact(s) {
  const q = s.qw || { f: new Set(), p: 0, d: 0 };
  const items = [
    [P.missionLabels[0], q.f.size >= 3, q.f.size + '/3', 150],
    [P.missionLabels[1], !!q.p, (q.p ? 1 : 0) + '/1', 150],
    [P.missionLabels[2], !!q.d, (q.d ? 1 : 0) + '/1', 100]
  ];
  const doneCnt = items.filter(x => x[1]).length;
  return `<div class="c col-sm">
    <div class="row-between">
      <b class="t-acc">🎯 Missões da Semana</b>
      <span class="chip ${doneCnt === 3 ? 'chip-ok' : ''}" onclick="V='p';subP='ach';R();scrollTo(0,0)">${doneCnt}/3</span>
    </div>
    ${items.map(([n, ok, p, x]) => `<div class="hero-miss-row ${ok ? 'done' : ''}">
      <span class="trunc">${ok ? '✅' : '⬜'} ${esc(n)}</span>
      <span class="t-xxs ${ok ? 't-acc fw-b' : 't-dim'} num shrink0">${p} · +${x} XP</span>
    </div>`).join('')}
  </div>`;
}

/* ===== 4 EXERCÍCIOS NA JANELA DO HERÓI (PERSONALIZÁVEIS NOS AMIGOS) ===== */
const HERO_LIFT_MAX = 4;

function getDefaultHeroLifts() {
  return Object.values(L).slice(0, HERO_LIFT_MAX);
}

function getHeroLiftsList() {
  if (!P.customPlans) return getDefaultHeroLifts();
  const saved = D && D.p && Array.isArray(D.p.heroLifts) ? D.p.heroLifts.filter(x => typeof x === 'string' && x.trim()) : [];
  if (saved.length) return saved.slice(0, HERO_LIFT_MAX);
  return getDefaultHeroLifts();
}

function computeEx1RM(exName, sObj) {
  const s = sObj || S();
  const z = nz(exName);
  if (!z) return 0;
  let best = 0;
  const mkKey = mk(exName);
  if (mkKey && s && s.b && s.b[mkKey] > 0) best = Math.max(best, +s.b[mkKey]);
  D.ss.forEach(sess => (sess.ex || []).forEach(e => {
    if (cd(e.n)) return;
    if (nz(e.n) === z || (mkKey && mk(e.n) === mkKey)) {
      (e.s || []).forEach(([w, r]) => {
        if (+w > 0 && +r >= 1) best = Math.max(best, rm(+w, +r));
      });
    }
  }));
  return best;
}

function getHeroShowcaseCards(sObj) {
  const s = sObj || S();
  if (!P.customPlans) {
    return Object.keys(L).map((k, i) => ({
      name: L[k],
      rm: s.b[k] || 0,
      icon: IC[i % IC.length]
    }));
  }
  return getHeroLiftsList().map((name, i) => ({
    name,
    rm: computeEx1RM(name, s),
    icon: IC[i % IC.length]
  }));
}

let _hlDraft = [];

function getWeightedExCandidates() {
  const map = new Map();
  const add = n => {
    const clean = String(n || '').trim();
    const k = nz(clean);
    if (!k || cd(clean)) return;
    if (!map.has(k)) map.set(k, clean);
  };
  Object.values(getPlanMap()).flat().forEach(add);
  Object.values(D.cx || {}).flat().forEach(add);
  D.ss.forEach(s => (s.ex || []).forEach(e => add(e.n)));
  Object.values(L).forEach(add);
  (_hlDraft || []).forEach(add);
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'pt-PT'));
}

function renderHeroLiftsModalBody() {
  const body = $('#hlModalBody');
  if (!body) return;
  const s = S();
  const all = getWeightedExCandidates();
  const selNorms = new Set(_hlDraft.map(nz));
  body.innerHTML = `
    <div class="subbox col-sm">
      <div class="row-between t-xs">
        <b class="t-acc">Selecionados (${_hlDraft.length}/${HERO_LIFT_MAX})</b>
        <button class="g btn-xs" onclick="hlResetDefault()">↩ 4 Padrão</button>
      </div>
      ${_hlDraft.length ? `<div class="g2 mt1">${_hlDraft.map((name, i) => {
        const val = computeEx1RM(name, s);
        return `<div class="hl-sel-pill">
          <span class="trunc"><b>${IC[i % IC.length]} ${esc(name)}</b> <span class="t-acc num">${val ? fm(val) + ' kg' : '—'}</span></span>
          <button type="button" class="hl-rm-btn" onclick="hlToggle('${jsEsc(name)}')" title="Remover">✕</button>
        </div>`;
      }).join('')}</div>` : `<div class="t-xxs t-mut">Escolhe 1 a ${HERO_LIFT_MAX} exercícios abaixo.</div>`}
    </div>

    <div class="row">
      <input id="hlCustomInp" class="i i-sm f1" placeholder="Ou escreve outro exercício (ex: Leg Press)..." onkeydown="if(event.key==='Enter')hlAddCustom()">
      <button class="b btn-xs shrink0" onclick="hlAddCustom()">+ Escolher</button>
    </div>

    <div class="col-sm">
      <div class="t-xxs upper t-dim">Os teus exercícios com carga (toca para selecionar/remover):</div>
      <div class="hl-pick-grid">
        ${all.map(name => {
          const on = selNorms.has(nz(name));
          const val = computeEx1RM(name, s);
          return `<button type="button" class="hl-pick-chip ${on ? 'on' : ''}" onclick="hlToggle('${jsEsc(name)}')">
            <span class="trunc">${on ? '✅ ' : ''}${esc(name)}</span>
            <span class="t-xxs ${on ? 't-acc fw-b' : 't-mut'} num shrink0">${val ? fm(val) + ' kg' : '—'}</span>
          </button>`;
        }).join('')}
      </div>
    </div>`;
}

function openHeroLiftsModal() {
  if (!P.customPlans) return;
  _hlDraft = getHeroLiftsList().slice(0, HERO_LIFT_MAX);
  const old = $('#hlModal'); if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'hlModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="c c-hi modal-box tl col" style="max-width:440px;max-height:88vh;overflow-y:auto">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-acc fw-b">🏋️ Janela do Herói</div>
        <div class="t-lg fw-b hud-font">Escolher 4 Exercícios (1RM)</div>
      </div>
      <button class="g btn-xs btn-sq" onclick="document.getElementById('hlModal').remove()">✕</button>
    </div>
    <p class="t-xs t-dim">Escolhe até <b>4 exercícios com carga</b> para mostrar na tua janela do Herói e no teu perfil quando os teus amigos te visitam. O <b>1RM estimado</b> é calculado automaticamente pelos teus treinos.</p>
    <div id="hlModalBody" class="col"></div>
    <div class="row mt2">
      <button class="g btn-sm f1" onclick="document.getElementById('hlModal').remove()">Cancelar</button>
      <button class="b btn-sm f1" onclick="hlSave()">💾 Guardar destaques</button>
    </div>
  </div>`;
  document.body.append(o);
  renderHeroLiftsModalBody();
}

function hlToggle(name) {
  const z = nz(name);
  const idx = _hlDraft.findIndex(x => nz(x) === z);
  if (idx >= 0) {
    _hlDraft.splice(idx, 1);
  } else {
    if (_hlDraft.length >= HERO_LIFT_MAX) {
      return toast(`Máximo de ${HERO_LIFT_MAX} exercícios — desmarca um primeiro.`);
    }
    _hlDraft.push(name);
  }
  renderHeroLiftsModalBody();
}

function hlAddCustom() {
  const inp = $('#hlCustomInp');
  const raw = (inp?.value || '').trim().toUpperCase();
  if (!raw) return;
  if (cd(raw)) return toast('O cálculo de 1RM só se aplica a exercícios com carga (peso × reps).');
  const z = nz(raw);
  if (_hlDraft.some(x => nz(x) === z)) {
    if (inp) inp.value = '';
    return toast('Esse exercício já está selecionado.');
  }
  if (_hlDraft.length >= HERO_LIFT_MAX) return toast(`Máximo de ${HERO_LIFT_MAX} exercícios — desmarca um primeiro.`);
  _hlDraft.push(raw);
  if (inp) inp.value = '';
  renderHeroLiftsModalBody();
}

function hlResetDefault() {
  _hlDraft = getDefaultHeroLifts();
  renderHeroLiftsModalBody();
}

function hlSave() {
  if (!_hlDraft.length) return toast('Escolhe pelo menos 1 exercício para a janela do Herói.');
  D.p.heroLifts = _hlDraft.slice(0, HERO_LIFT_MAX);
  save();
  flushCloudNow();
  duoPushWorkout(null, null, S());
  const modal = $('#hlModal'); if (modal) modal.remove();
  R();
  toast('🏋️ Exercícios do Herói atualizados!');
}

/* ===== VISITAR A JANELA DO HERÓI DOS AMIGOS ===== */
const VISIT_RANKS_M = [
  [1, 'Recruta Franzino'], [11, 'Aspirante de Ferro'], [21, 'Aprendiz Definido'], [31, 'Atleta de Ginásio'],
  [41, 'Guerreiro Musculado'], [51, 'Gladiador Robusto'], [61, 'Gladiador de Elite'], [71, 'Campeão do Ferro'],
  [81, 'Titã'], [91, 'Colosso Fisiculturista']
];
const VISIT_RANKS_F = [
  [1, 'Iniciante Determinada'], [11, 'Amazonas de Ferro'], [21, 'Atleta em Ascensão'], [31, 'Guerreira Esculpida'],
  [41, 'Valquíria Robusta'], [51, 'Deusa do Foco'], [61, 'Titã de Elite'], [71, 'Imperatriz do Aço'],
  [81, 'Deusa da Força'], [91, 'Colosso Lendária']
];

function getRemoteAvatarInfo(gender, lv) {
  const isF = gender === 'f';
  const ranks = isF ? VISIT_RANKS_F : VISIT_RANKS_M;
  const row = ranks.filter(x => x[0] <= (lv || 1)).pop() || ranks[0];
  const stLv = row[0];
  const fIdx = ranks.indexOf(row) + 1;
  const sameProfile = (isF === !!P.isMidina);
  let frente = '', costas = '', video = null;
  if (sameProfile && P.avatarStages && P.avatarStages[stLv]) {
    frente = P.avatarStages[stLv].frente;
    costas = P.avatarStages[stLv].costas;
    video = (P.avatarVideos && P.avatarVideos[stLv]) || null;
  } else if (isF) {
    const base = '/GYM-RPG-Lov/media/';
    const ext = fIdx <= 7 ? 'webp' : 'jpg';
    frente = `${base}f${fIdx}_frente.${ext}`;
    costas = `${base}f${fIdx}_costas.${ext}`;
    video = fIdx <= 5 ? `${base}f${fIdx}_video.mp4` : null;
  } else {
    const base = '/GYM-RPG/media/';
    frente = `${base}f${fIdx}_frente.jpg`;
    costas = `${base}f${fIdx}_costas.jpg`;
    video = `${base}f${fIdx}_video.mp4`;
  }
  return {
    isF,
    stLv,
    fase: fIdx,
    rank: row[1],
    frente,
    costas,
    video,
    cover: isF,
    blue: isF,
    videoTransform: isF ? 'scale(2.8) translateY(-0.46%)' : 'scale(1.03) translateY(-7%)',
    accentHex: isF ? '#38bdf8' : '#39ff88',
    accentRgb: isF ? '56, 189, 248' : '57, 255, 136'
  };
}

function getRunStatsSnapshot() {
  const now = new Date();
  const yr = String(now.getFullYear());
  const ym = `${yr}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const all = getRunsList('all', '');
  let mKm = 0, yKm = 0, aKm = 0, mSec = 0, ySec = 0, aSec = 0, mCnt = 0, yCnt = 0, aCnt = 0;
  all.forEach(r => {
    if (!r || !(r.km > 0)) return;
    aKm += r.km; aSec += (+r.sec || 0); aCnt++;
    if (r.d && r.d.slice(0, 4) === yr) { yKm += r.km; ySec += (+r.sec || 0); yCnt++; }
    if (r.d && r.d.slice(0, 7) === ym) { mKm += r.km; mSec += (+r.sec || 0); mCnt++; }
  });
  const r2 = v => Math.round(v * 100) / 100;
  return {
    ym, yr,
    mKm: r2(mKm), mSec: Math.round(mSec), mCnt,
    yKm: r2(yKm), ySec: Math.round(ySec), yCnt,
    aKm: r2(aKm), aSec: Math.round(aSec), aCnt,
    recent: all.slice(0, 6).map(r => ({
      d: r.d, km: r.km, sec: Math.round(+r.sec || 0),
      lbl: String(r.label || 'Corrida').slice(0, 32), rc: r.isRace ? 1 : 0
    }))
  };
}

function buildHeroSnapshot(sObj) {
  const s = sObj || S();
  const cards = getHeroShowcaseCards(s);
  return {
    fase: fase(s.lv),
    auraSkin: (D.p && D.p.auraSkin) || '',
    totTr: s.n,
    totVol: Math.round(s.vol || 0),
    achCnt: B.filter(b => D.u && D.u[b.id]).length,
    achTot: B.length,
    racesCnt: (s.racesMeta && s.racesMeta.count) || 0,
    heroLifts: cards.map(c => ({ n: c.name, rm: Math.round((+c.rm || 0) * 10) / 10 })),
    runSnap: getRunStatsSnapshot()
  };
}

let _visitFace = 'video', _visitTab = 'profile';

function setVisitTab(tab) {
  _visitTab = tab === 'h2h' ? 'h2h' : 'profile';
  const profEl = $('#visitProfileBody'), h2hEl = $('#visitH2HBody');
  const bP = $('#vTabProf'), bH = $('#vTabH2H');
  if (profEl) profEl.classList.toggle('hidden', _visitTab !== 'profile');
  if (h2hEl) h2hEl.classList.toggle('hidden', _visitTab !== 'h2h');
  if (bP) bP.classList.toggle('on', _visitTab === 'profile');
  if (bH) bH.classList.toggle('on', _visitTab === 'h2h');
  const v = $('#vHeroV');
  if (v) {
    if (_visitTab === 'h2h') v.pause();
    else if (_visitFace === 'video' && v.dataset.hasvid === '1') v.play().catch(() => {});
  }
}

function renderVisitH2HHTML(pData, avInfo, s) {
  const myName = DUO.me || P.defaultName;
  const peerName = pData.name || getPeerFallbackName();
  const meCol = P.isMidina ? '#38bdf8' : '#39ff88';
  const rvCol = avInfo.accentHex || (P.isMidina ? '#39ff88' : '#38bdf8');
  const curWk = wkn(dnum(td()));
  const nowD = new Date();
  const curYr = String(nowD.getFullYear());
  const curYM = `${curYr}-${String(nowD.getMonth() + 1).padStart(2, '0')}`;
  const mNome = (MES[nowD.getMonth()] || 'Mês').slice(0, 3);

  const myLg = getMyLeagueStats(s);
  const myRun = getRunStatsSnapshot();
  const myCards = getHeroShowcaseCards(s);
  const pRun = pData.runSnap || null;
  const wkOn = +pData.wk === curWk;

  const pLv = Math.max(1, +pData.lv || 1);
  const pStk = +pData.stk || 0;
  const pRel = wkOn ? (+pData.wkRel || +pData.rel || 0) : 0;
  const pTr = pData.totTr != null ? +pData.totTr : null;
  const pVolT = pData.totVol != null ? (+pData.totVol / 1000) : null;
  const pMoKm = pRun ? (pRun.ym === curYM ? (+pRun.mKm || 0) : 0) : null;
  const pYrKm = pRun ? (pRun.yr === curYr ? (+pRun.yKm || 0) : 0) : null;

  const rows = [
    { ico: '⚡', lbl: 'Nível', me: s.lv, rv: pLv, fmt: v => 'Nv ' + v, unit: 'níveis', closeGap: true },
    { ico: '🔥', lbl: 'Streak Atual', me: s.stk, rv: pStk, fmt: v => v + 'd', unit: 'dias', closeGap: true },
    { ico: '⚖️', lbl: 'Esforço (Semana)', me: myLg.cur.rel, rv: pRel, fmt: v => fm(v) + '×', unit: '× esforço', closeGap: true }
  ];

  if (pTr != null) {
    rows.push({ ico: '🏋️', lbl: 'Treinos Totais', me: s.n, rv: pTr, fmt: v => fx(v), unit: 'treinos', closeGap: true });
  }
  if (pVolT != null) {
    const myVolT = Math.round((s.vol / 1000) * 10) / 10;
    const rvVolT = Math.round(pVolT * 10) / 10;
    rows.push({ ico: '🪨', lbl: 'Volume Total', me: myVolT, rv: rvVolT, fmt: v => fm(v) + ' t', unit: 't', closeGap: false });
  }
  if (pMoKm != null) {
    rows.push({ ico: '🏃', lbl: `Corrida (${mNome})`, me: myRun.mKm, rv: pMoKm, fmt: v => fm(v) + ' km', unit: 'km', closeGap: true });
  }
  if (pYrKm != null) {
    rows.push({ ico: '🛣️', lbl: `Corrida (${curYr})`, me: myRun.yKm, rv: pYrKm, fmt: v => fm(v) + ' km', unit: 'km', closeGap: true });
  }

  const pLifts = Array.isArray(pData.heroLifts) ? pData.heroLifts : [];
  const usedLifts = new Set();
  pLifts.forEach((pl, idx) => {
    if (!pl || !pl.n) return;
    const pKey = mk(pl.n) || nz(pl.n);
    if (usedLifts.has(pKey)) return;
    const myMatch = myCards.find(c => (mk(c.name) && mk(c.name) === mk(pl.n)) || nz(c.name) === nz(pl.n));
    const myVal = myMatch ? (+myMatch.rm || 0) : computeEx1RM(pl.n, s);
    const rvVal = +pl.rm || 0;
    if (myVal > 0 || rvVal > 0) {
      usedLifts.add(pKey);
      rows.push({
        ico: IC[idx % IC.length],
        lbl: pl.n + ' (1RM)',
        me: Math.round(myVal * 10) / 10,
        rv: Math.round(rvVal * 10) / 10,
        fmt: v => v > 0 ? fm(v) + ' kg' : '—',
        unit: 'kg',
        closeGap: true
      });
    }
  });

  let myWins = 0, rvWins = 0, ties = 0;
  let closestLoss = null;
  rows.forEach(r => {
    const diff = r.me - r.rv;
    if (Math.abs(diff) < 0.05) { r.res = 'tie'; ties++; }
    else if (diff > 0) { r.res = 'me'; myWins++; }
    else {
      r.res = 'rv'; rvWins++;
      const gap = Math.round((r.rv - r.me) * 10) / 10;
      const ratio = r.rv > 0 ? (gap / r.rv) : 1;
      if (r.closeGap && r.rv > 0 && (!closestLoss || ratio < closestLoss.ratio)) {
        closestLoss = { lbl: r.lbl, gap, unit: r.unit, ratio };
      }
    }
  });

  const leadTxt = myWins > rvWins
    ? `👑 Estás na frente (${myWins}–${rvWins})!`
    : rvWins > myWins
      ? `⚔️ ${esc(peerName)} lidera (${rvWins}–${myWins})`
      : `🤝 Empate técnico (${myWins}–${rvWins})!`;

  const tipTxt = closestLoss
    ? `🎯 Alvo mais próximo: faltam só <b>${fm(closestLoss.gap)} ${esc(closestLoss.unit)}</b> em <b>${esc(closestLoss.lbl)}</b> para ultrapassares ${esc(peerName)}!`
    : (myWins > 0 && rvWins === 0)
      ? `🏆 Dominas todas as categorias comparadas contra ${esc(peerName)}!`
      : `⚡ Continua a treinar para abrir vantagem no frente a frente!`;

  return `<div class="col">
    <div class="h2h-score-card">
      <div class="row-between">
        <span class="t-xs fw-b trunc" style="color:${meCol}">${esc(myName)} (Tu)</span>
        <span class="h2h-score-num hud-font num"><span style="color:${meCol}">${myWins}</span> <span class="t-dim">–</span> <span style="color:${rvCol}">${rvWins}</span></span>
        <span class="t-xs fw-b trunc tr" style="color:${rvCol}">${esc(peerName)}</span>
      </div>
      <div class="t-xxs tc t-gold fw-b mt1">${leadTxt}${ties ? ` · ${ties} ${ties === 1 ? 'empate' : 'empates'}` : ''}</div>
    </div>

    <div class="col-sm">
      ${rows.map(r => {
        const tot = Math.max(0.01, (r.me || 0) + (r.rv || 0));
        const mePct = (r.me === 0 && r.rv === 0) ? 50 : Math.min(92, Math.max(8, Math.round((r.me / tot) * 100)));
        return `<div class="h2h-row">
          <div class="row-between t-xs">
            <span class="num fw-b ${r.res === 'me' ? '' : 't-dim'}" style="${r.res === 'me' ? `color:${meCol}` : ''}">${r.res === 'me' ? '👑 ' : ''}${r.fmt(r.me)}</span>
            <span class="t-xxs upper t-dim fw-b tc trunc">${r.ico} ${esc(r.lbl)}</span>
            <span class="num fw-b ${r.res === 'rv' ? '' : 't-dim'}" style="${r.res === 'rv' ? `color:${rvCol}` : ''}">${r.fmt(r.rv)}${r.res === 'rv' ? ' 👑' : ''}</span>
          </div>
          <div class="h2h-bar-track" style="--h2h-l:${meCol};--h2h-r:${rvCol}">
            <div class="h2h-bar-l" style="width:${mePct}%"></div>
            <div class="h2h-bar-mid"></div>
          </div>
        </div>`;
      }).join('')}
    </div>

    <div class="subbox t-xs t-soft tc" style="border-color:rgba(255,209,102,0.38)">${tipTxt}</div>
  </div>`;
}

function setVisitFace(mode) {
  const v = $('#vHeroV'), elF = $('#vHeroF'), elB = $('#vHeroB');
  if (!elF || !elB) return;
  const hasVid = !!(v && v.dataset.hasvid === '1');
  const m = (mode === 'video' && !hasVid) ? 'frente' : mode;
  _visitFace = m;

  if (m === 'video' && v) {
    elB.style.opacity = '0';
    if (v.readyState >= 2 && !v.paused) { v.style.opacity = '1'; elF.style.opacity = '0'; }
    else {
      elF.style.opacity = '1'; v.style.opacity = '0';
      v.play().then(() => { if (_visitFace === 'video' && $('#vHeroV') === v) { v.style.opacity = '1'; elF.style.opacity = '0'; } }).catch(() => {});
    }
  } else {
    if (v) { v.pause(); v.style.opacity = '0'; }
    elF.style.opacity = (m === 'frente') ? '1' : '0';
    elB.style.opacity = (m === 'costas') ? '1' : '0';
  }
  [['vBtnV', 'video'], ['vBtnF', 'frente'], ['vBtnC', 'costas']].forEach(([id, k]) => {
    const b = $('#' + id);
    if (b) {
      b.className = (m === k ? 'b' : 'g') + ' btn-xs btn-sq';
      if (id === 'vBtnV') b.style.display = hasVid ? '' : 'none';
    }
  });
}

function closeVisitHeroModal() {
  const v = $('#vHeroV');
  if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
  const el = $('#visitHeroModal');
  if (el) el.remove();
}

function openVisitHeroModal(source, key) {
  const myS = getMySlug();
  const s = S();
  let pData = null;
  let isMe = false;

  if (source === 'me' || (source === 'league' && key === myS)) {
    isMe = true;
    const lg = getMyLeagueStats(s);
    pData = Object.assign({
      slug: myS, name: DUO.me || P.defaultName, gender: P.isMidina ? 'f' : 'm',
      lv: s.lv, rank: s.t, title: D.p.title || '', xp: Math.round(s.xp), stk: s.stk,
      coupleLabel: getCoupleLabel(),
      wk: lg.wk, wkRel: lg.cur.rel, wkXP: lg.cur.xp, wkKm: lg.cur.km, wkTrades: lg.cur.trades,
      mo: lg.ym, moRel: lg.mo.rel, moXP: lg.mo.xp, moKm: lg.mo.km, moTrades: lg.mo.trades
    }, buildHeroSnapshot(s));
  } else if (source === 'couple') {
    const peer = DUO.peer;
    const lgMatch = Object.values(LEAGUE.players || {}).find(x => x && (nz(x.name) === nz(key) || (peer && nz(x.name) === nz(peer.name))));
    pData = Object.assign({}, lgMatch || {}, peer || {});
    if (lgMatch && lgMatch.heroLifts && (!pData.heroLifts || !pData.heroLifts.length)) pData.heroLifts = lgMatch.heroLifts;
    if (lgMatch && lgMatch.runSnap && !pData.runSnap) pData.runSnap = lgMatch.runSnap;
    if (!pData.name) pData.name = key || getPeerFallbackName();
  } else {
    const raw = (LEAGUE.players && LEAGUE.players[key]) || null;
    const hMatch = !raw && LEAGUE.hist ? Object.values(LEAGUE.hist).map(o => o && o[key]).find(Boolean) : null;
    pData = raw || hMatch;
    if (pData && DUO.peer && nz(DUO.peer.name) === nz(pData.name)) {
      pData = Object.assign({}, DUO.peer, pData);
      if (!pData.heroLifts && DUO.peer.heroLifts) pData.heroLifts = DUO.peer.heroLifts;
      if (!pData.runSnap && DUO.peer.runSnap) pData.runSnap = DUO.peer.runSnap;
    }
  }

  if (!pData || !pData.name) return toast('Perfil do Herói ainda não disponível.');

  const lv = Math.max(1, +pData.lv || 1);
  const inferredFem = (pData.slug === 'midina' || nz(pData.name) === 'midina' || (source === 'couple' && !P.isFriendsApp && !P.isMidina));
  const gender = pData.gender ? (pData.gender === 'f' ? 'f' : 'm') : (inferredFem ? 'f' : 'm');
  const avInfo = getRemoteAvatarInfo(gender, lv);
  const rankName = pData.rank || avInfo.rank;
  const fNum = +pData.fase || avInfo.fase;
  const skinObj = pData.auraSkin ? BOSS_AURA_SKINS.find(x => x.id === pData.auraSkin) : null;
  const glowRgb = skinObj ? skinObj.rgb : avInfo.accentRgb;
  const accHex = avInfo.accentHex;

  const xpVal = +pData.xp || Math.round(CXP(lv));
  const curXp = CXP(lv), nxXp = lv >= XM ? curXp : CXP(lv + 1);
  const xpPct = lv >= XM ? 100 : Math.min(100, Math.max(0, ((xpVal - curXp) / Math.max(1, nxXp - curXp)) * 100));

  const lifts = Array.isArray(pData.heroLifts) ? pData.heroLifts.slice(0, HERO_LIFT_MAX) : [];
  const curWk = wkn(dnum(td()));
  const wkOn = +pData.wk === curWk;
  const wkTr = wkOn ? (pData.wkAllTrades != null ? +pData.wkAllTrades : (+pData.wkTrades || 0)) : 0;
  const wkKm = wkOn ? (+pData.wkKm || 0) : 0;
  const wkRel = wkOn ? (+pData.wkRel || +pData.rel || 0) : 0;
  const totVolT = (+pData.totVol || 0) / 1000;
  const imgCls = `hero-layer av ${avInfo.cover ? 'av-cover' : ''} ${avInfo.blue ? 'av-blue' : ''}`;
  const vidCls = `hero-layer av ${avInfo.blue ? 'av-blue' : ''}`;

  closeVisitHeroModal();
  _visitTab = 'profile';
  const o = document.createElement('div');
  o.id = 'visitHeroModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.onclick = e => { if (e.target === o) closeVisitHeroModal(); };

  o.innerHTML = `<div class="c c-hi hud-frame modal-box visit-hero-box tl col" style="--v-acc:${accHex};--v-rgb:${glowRgb}">
    <div class="row-between">
      <div style="min-width:0">
        <div class="t-xxs upper fw-b" style="color:${accHex}">${isMe ? '👁️ Pré-visualização do Teu Herói' : '⚔️ A Visitar Herói'}</div>
        <div class="t-lg fw-b hud-font trunc">${esc(pData.name)}${pData.coupleLabel ? ` <span class="t-xxs t-dim">· 💞 ${esc(pData.coupleLabel)}</span>` : ''}</div>
      </div>
      <button class="g btn-xs btn-sq shrink0" onclick="closeVisitHeroModal()">✕</button>
    </div>

    ${!isMe ? `<div class="subtabs">
      <button id="vTabProf" class="subtab on" onclick="setVisitTab('profile')">👤 Perfil</button>
      <button id="vTabH2H" class="subtab" onclick="setVisitTab('h2h')">⚔️ Frente a Frente</button>
    </div>` : ''}

    <div id="visitProfileBody" class="col">
    <div class="visit-hero-stage" style="background:${avInfo.isF ? '#0d1b2a' : '#14251d'};--aura-glow:rgba(${glowRgb},.55);--aura-bot:rgba(${glowRgb},.32);border-color:rgba(${glowRgb},.48)">
      <div class="hero-hud-top">
        <div class="hero-hud-pill tl" style="border-color:rgba(${glowRgb},.42)">
          <div class="t-xxs upper t-dim">Nível</div>
          <div class="hero-lv-hud num" style="color:${accHex}">${lv}</div>
        </div>
        <div class="hero-hud-pill tr" style="border-color:rgba(${glowRgb},.42)">
          <div class="t-xxs upper t-dim">Fase ${fNum}/10</div>
          <div class="hero-rank-hud">${esc(rankName)}</div>
          ${pData.title ? `<div class="hero-title-badge">👑 ${esc(pData.title)}</div>` : ''}
        </div>
      </div>
      ${skinObj ? `<div class="visit-aura-tag">${skinObj.ico} ${esc(skinObj.name)}</div>` : ''}
      <img id="vHeroF" alt="${esc(pData.name)}" class="${imgCls}" src="${avInfo.frente}" onerror="this.onerror=null;this.style.opacity='0.2'">
      <img id="vHeroB" alt="${esc(pData.name)} costas" class="${imgCls}" src="${avInfo.costas}" style="opacity:0" onerror="this.onerror=null;this.style.opacity='0.2'">
      <video id="vHeroV" class="${vidCls}" data-hasvid="${avInfo.video ? '1' : '0'}" poster="${avInfo.frente}" muted loop playsinline autoplay preload="auto" disablepictureinpicture style="opacity:0;transform:${avInfo.videoTransform}"></video>
    </div>

    <div class="visit-hero-modes">
      <button id="vBtnV" class="g btn-xs btn-sq" onclick="setVisitFace('video')">▶ VÍDEO</button>
      <button id="vBtnF" class="g btn-xs btn-sq" onclick="setVisitFace('frente')">FRENTE</button>
      <button id="vBtnC" class="g btn-xs btn-sq" onclick="setVisitFace('costas')">COSTAS</button>
    </div>

    <div>
      <div class="row-between t-xxs t-dim">
        <span>${lv >= XM ? 'Nível máximo' : `Nível ${lv} → ${lv + 1}`}</span>
        <span class="num">${fx(xpVal)} XP${lv < XM ? ` (${Math.round(xpPct)}%)` : ''}</span>
      </div>
      <div class="bar-track"><div class="bar-fill" style="width:${xpPct}%;background:linear-gradient(90deg,rgba(${glowRgb},.75),${accHex})"></div></div>
    </div>

    <div class="g4 tc">
      <div class="subbox" style="padding:7px 4px">
        <div class="t-xxs t-dim">Streak</div>
        <div class="t-sm fw-b hud-font num mt1" style="color:${(+pData.stk || 0) >= STK_META ? accHex : 'var(--text)'}">🔥 ${+pData.stk || 0}d</div>
      </div>
      <div class="subbox" style="padding:7px 4px">
        <div class="t-xxs t-dim">Treinos</div>
        <div class="t-sm fw-b hud-font num mt1">${pData.totTr != null ? fx(pData.totTr) : '—'}</div>
      </div>
      <div class="subbox" style="padding:7px 4px">
        <div class="t-xxs t-dim">Volume</div>
        <div class="t-sm fw-b hud-font num mt1">${pData.totVol != null ? (totVolT >= 1 ? fm(totVolT) + ' t' : fx(pData.totVol) + ' kg') : '—'}</div>
      </div>
      <div class="subbox" style="padding:7px 4px">
        <div class="t-xxs t-dim">Conquistas</div>
        <div class="t-sm fw-b t-gold hud-font num mt1">${pData.achCnt != null ? `${pData.achCnt}/${pData.achTot || B.length}` : '—'}</div>
      </div>
    </div>

    <div>
      <div class="row-between mb2">
        <span class="t-xxs upper t-dim fw-b">🏋️ Destaques 1RM Estimado</span>
        ${isMe && P.customPlans ? `<button class="g btn-xs" onclick="closeVisitHeroModal();openHeroLiftsModal()">✏️ Escolher</button>` : ''}
      </div>
      ${lifts.length ? `<div class="g2">
        ${lifts.map((x, i) => `<div class="subbox">
          <div class="row-between"><span class="t-sm">${IC[i % IC.length]}</span><span class="t-xxs upper t-dim">1RM Est.</span></div>
          <div class="t-xs t-dim mt1 trunc" title="${esc(x.n)}">${esc(x.n)}</div>
          <div class="t-lg fw-b hud-font num" style="color:${accHex}">${+x.rm > 0 ? fm(+x.rm) : '—'}<span class="t-xs"> kg</span></div>
        </div>`).join('')}
      </div>` : `<div class="subbox t-xs t-mut tc">Os 4 exercícios de 1RM aparecem aqui assim que ${esc(pData.name)} atualizar para a versão ${APP_VER}.</div>`}
    </div>

    ${(() => {
      const rs = pData.runSnap;
      const nowD = new Date();
      const curYr = String(nowD.getFullYear());
      const curYM = `${curYr}-${String(nowD.getMonth() + 1).padStart(2, '0')}`;
      const mNome = (MES[nowD.getMonth()] || 'Mês').slice(0, 3);
      if (!rs) {
        return `<div class="subbox t-xs t-mut tc">🏃 Estatísticas de corrida aparecem aqui assim que ${esc(pData.name)} atualizar para ${APP_VER}.</div>`;
      }
      const mKm = rs.ym === curYM ? (+rs.mKm || 0) : 0;
      const mCnt = rs.ym === curYM ? (+rs.mCnt || 0) : 0;
      const mSec = rs.ym === curYM ? (+rs.mSec || 0) : 0;
      const yKm = rs.yr === curYr ? (+rs.yKm || 0) : 0;
      const yCnt = rs.yr === curYr ? (+rs.yCnt || 0) : 0;
      const aKm = +rs.aKm || 0, aCnt = +rs.aCnt || 0;
      const recList = Array.isArray(rs.recent) ? rs.recent : [];
      return `<div class="col-sm">
        <div class="row-between">
          <span class="t-xxs upper t-dim fw-b">🏃 Corrida</span>
          ${(+pData.racesCnt > 0) ? `<span class="t-xxs t-gold fw-b">🏅 ${+pData.racesCnt} ${+pData.racesCnt === 1 ? 'prova oficial' : 'provas oficiais'}</span>` : ''}
        </div>
        <div class="g3 tc">
          <div class="subbox" style="padding:7px 4px">
            <div class="t-xxs t-dim">${mNome} ${curYr}</div>
            <div class="t-sm fw-b hud-font num mt1" style="color:${accHex}">${fm(mKm)} km</div>
            <div class="t-xxs t-mut">${mCnt} · ${fmtPace(mKm, mSec)}</div>
          </div>
          <div class="subbox" style="padding:7px 4px">
            <div class="t-xxs t-dim">Ano ${curYr}</div>
            <div class="t-sm fw-b hud-font num mt1">${fm(yKm)} km</div>
            <div class="t-xxs t-mut">${yCnt} corridas</div>
          </div>
          <div class="subbox" style="padding:7px 4px">
            <div class="t-xxs t-dim">Histórico</div>
            <div class="t-sm fw-b t-soft hud-font num mt1">${fm(aKm)} km</div>
            <div class="t-xxs t-mut">${aCnt} corridas</div>
          </div>
        </div>
        ${recList.length ? `<details class="subbox">
          <summary class="t-xs fw-b" style="cursor:pointer;color:${accHex}">📋 Últimas corridas (${recList.length}) ▾</summary>
          <div class="col-sm mt2">
            ${recList.map(r => `<div class="hist-row">
              <span class="trunc">${r.rc ? '🏅' : '🏃'} <b>${esc(r.lbl || 'Corrida')}</b> <span class="t-xxs t-mut">· ${fd(r.d)}</span></span>
              <span class="t-xs num shrink0"><b style="color:${accHex}">${fm(+r.km || 0)} km</b>${+r.sec > 0 ? ` · ${fmtRaceTime(r.sec)} <span class="t-xxs t-dim">(${fmtPace(+r.km, +r.sec)})</span>` : ''}</span>
            </div>`).join('')}
          </div>
        </details>` : ''}
      </div>`;
    })()}

    <div class="subbox row-between t-xs num">
      <span class="t-dim">Esta semana:</span>
      <span><b>${wkTr}</b> tr · <b>${fm(wkKm)}</b> km · <b class="t-gold">${fm(wkRel)}×</b></span>
    </div>
    </div>

    ${!isMe ? `<div id="visitH2HBody" class="hidden">${renderVisitH2HHTML(pData, avInfo, s)}</div>` : ''}

    <button class="b btn-sm btn-full" onclick="closeVisitHeroModal()">Fechar</button>
  </div>`;

  document.body.append(o);
  const v = $('#vHeroV');
  if (v && avInfo.video) {
    v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.onplaying = () => { if (_visitFace === 'video' && $('#vHeroV') === v) { v.style.opacity = '1'; const fEl = $('#vHeroF'); if (fEl) fEl.style.opacity = '0'; } };
    v.onerror = () => { v.dataset.hasvid = '0'; setVisitFace('frente'); };
    const cachedV = getCachedVideoSync(avInfo.video);
    if (cachedV) {
      v.src = cachedV;
      setVisitFace('video');
    } else {
      _visitFace = 'video';
      const fEl = $('#vHeroF');
      if (fEl) fEl.style.opacity = '1';
      [['vBtnV', 'video'], ['vBtnF', 'frente'], ['vBtnC', 'costas']].forEach(([id, k]) => {
        const b = $('#' + id);
        if (b) b.className = (k === 'video' ? 'b' : 'g') + ' btn-xs btn-sq';
      });
      getFastVideoUrl(avInfo.video).then(u => {
        if ($('#vHeroV') !== v) return;
        const finalSrc = u || avInfo.video;
        v.src = finalSrc;
        if (_visitFace === 'video') setVisitFace('video');
      });
    }
  } else {
    setVisitFace('frente');
  }
}

function vHero() {
  const s = S(), p = D.p, ne = RK2.find(x => x[0] > s.lv), mx = s.lv >= XM;
  const cur = CXP(s.lv), nx = mx ? cur : CXP(s.lv + 1);
  const pc = mx ? 100 : Math.min(100, (s.xp - cur) / (nx - cur) * 100);
  const rk = stg(s.lv), r0 = CXP(rk[0]), r1 = ne ? CXP(ne[0]) : 0;
  const pr = ne ? Math.min(100, Math.max(0, (s.xp - r0) / (r1 - r0) * 100)) : 100;
  const curKg = getLatestWeight(), ageTxt = getAge();
  const inf = curKg ? `${fm(curKg)} kg${ageTxt ? ' · ' + ageTxt : ''} · ${fm(p.cm)} cm ✎` : 'Definir perfil ✎';
  const activeSkin = getActiveAuraSkin();
  const unlockedSkins = getUnlockedAuraSkins();
  const mCol = BG.mode === 'atrophy' ? '255,77,109' : BG.mode === 'deload' ? '255,209,102' : activeSkin ? activeSkin.rgb : BG.mode === 'streak' ? '255,204,51' : P.accentRgb;
  const imgCls = `hero-layer av ${P.avatarCover ? 'av-cover' : ''} ${P.avatarFilterBlue ? 'av-blue' : ''}`;
  const vidCls = `hero-layer av ${P.avatarFilterBlue ? 'av-blue' : ''}`;

  return `${dlBanner()}${raceDayBanner(s)}
  <div class="c c-hi hud-frame hero-card tc">
    ${pe || !curKg ? `<div class="subbox mb2 tl">
      <div class="g3 t-xs">
        <label>Peso (kg)<input id="kg" class="i i-sm mt1" inputmode="decimal" value="${curKg ? fm(curKg) : ''}"></label>
        <label>Altura (cm)<input id="cm" class="i i-sm mt1" inputmode="decimal" value="${p.cm ? fm(p.cm) : ''}"></label>
        <label>Nascimento<input id="dob" type="date" class="i i-sm mt1" value="${p.dob || ''}"></label>
      </div>
      <div class="row mt2">
        <button class="b btn-sm f1" onclick="sp()">Guardar perfil</button>
        ${curKg ? `<button class="g btn-sm" onclick="pe=0;R()">Fechar</button>` : ''}
      </div>
    </div>` : ''}

    <div id="heroBox" class="hero-box" style="--aura-glow:rgba(${mCol},.52);--aura-bot:rgba(${mCol},.32)">
      <div class="hero-hud-top">
        <div class="hero-hud-pill tl">
          <div class="t-xxs upper t-dim">Nível</div>
          <div class="hero-lv-hud num">${s.lv}</div>
        </div>
        <div class="hero-hud-pill tr">
          <div class="t-xxs upper t-dim">Fase ${fase(s.lv)}/10</div>
          <div class="hero-rank-hud">${esc(s.t)}</div>
          ${D.p.title ? `<div class="hero-title-badge">👑 ${esc(D.p.title)}</div>` : ''}
        </div>
      </div>
      ${unlockedSkins.length ? `<button type="button" class="hero-aura-btn" onclick="openAuraModal()" title="Auras dos Bosses">${activeSkin ? activeSkin.ico : '✨'} Aura</button>` : ''}
      <button type="button" class="hero-prof-btn" onclick="pe=!pe;R()" title="Editar perfil">${inf}</button>
      <img id="iF" alt="Avatar de frente" class="${imgCls}">
      <img id="iB" alt="Avatar de costas" class="${imgCls}" style="opacity:0">
      <video id="iV" class="${vidCls}" muted loop playsinline autoplay preload="auto" disablepictureinpicture style="opacity:0;transform:${P.videoTransform}"></video>
      <canvas id="heroAuraCv" class="hero-layer"></canvas>
      <svg id="scanSvg" viewBox="0 0 200 300" class="hero-layer hidden"></svg>
      <div id="scanHud" class="hidden"></div>
    </div>

    <div class="hero-modes">
      <button id="btnV" onclick="tf('video')">▶ VÍDEO</button>
      <button id="btnF" onclick="tf('frente')">FRENTE</button>
      <button id="btnC" onclick="tf('costas')">COSTAS</button>
      <button id="btnS" onclick="toggleScan()">🧬 FADIGA</button>
    </div>

    <div class="mt2 tl">
      <div class="row-between t-xs"><span class="t-dim">${mx ? 'Nível máximo' : `Nível ${s.lv} → ${s.lv + 1}`}</span><span class="num">${mx ? '' : `${fx(s.xp - cur)} / ${fx(nx - cur)} XP`}</span></div>
      <div class="bar-track"><div class="bar-fill" style="width:${pc}%"></div></div>

      <div class="row-between t-xs mt2"><span class="t-dim">${ne ? `Próximo rank: <b class="t-soft">${ne[1]}</b> · Nv ${ne[0]}` : 'Rank máximo atingido'}</span><span class="num"><b class="t-acc">${fx(s.xp)}</b>${ne ? ` / ${fx(r1)}` : ''} XP</span></div>
      <div class="bar-track bar-track-lg"><div class="bar-fill" style="width:${pr}%"></div></div>
      <div class="t-xxs t-mut mt1">${ne ? `Faltam ${fx(r1 - s.xp)} XP para a fase ${fase(ne[0])}` : 'Fase final do avatar'}${rk[0] > 1 ? ` · margem antes de regredir de rank: ${fx(s.xp - r0)} XP` : ''}</div>
    </div>
  </div>

  ${vStk(s)}

  ${P.customPlans ? `<div class="row-between">
    <span class="t-xxs upper t-dim fw-b">🏋️ Os Teus 4 Exercícios (1RM)</span>
    <button class="g btn-xs" onclick="openHeroLiftsModal()">✏️ Escolher exercícios</button>
  </div>` : ''}
  <div class="g2">
    ${getHeroShowcaseCards(s).map(c => `<div class="c">
      <div class="row-between"><span class="t-lg">${c.icon}</span><span class="t-xxs upper t-dim">1RM Est.</span></div>
      <div class="t-xs t-dim mt1 trunc" title="${esc(c.name)}">${esc(c.name)}</div>
      <div class="t-xl fw-b t-acc hud-font num">${c.rm ? fm(c.rm) : '—'}<span class="t-xs"> kg</span></div>
    </div>`).join('')}
  </div>

  ${vRunKm()}
  ${vHeroMissionsCompact(s)}
  ${vAlmostThere(s, 1)}`;
}

function sp() {
  let kg = pn($('#kg').value), cm = pn($('#cm').value), dob = ($('#dob') || {}).value || '';
  if (cm && cm < 3) cm *= 100;
  if (kg < 30 || kg > 300 || cm < 100 || cm > 250) return toast('Verifica o peso (kg) e a altura (cm).');
  wInit();
  const k0 = getLatestWeight();
  if (kg !== k0) freezeWeightsBeforeEdit();
  D.p = Object.assign({}, D.p, { kg, cm, dob });
  if (kg !== k0) wSet(td(), kg);
  save(); pe = 0; R(); toast('Perfil guardado');
}

/* ===== SECÇÃO 2: TREINO (REGISTAR + TEMPORIZADOR + HISTÓRICO) ===== */
let restSec = 0, restEnd = 0, restTimer = null, _audioCtx = null;
const SND_KEY = P.storageKey + '_rest_snd';
let SND = { vol: 140, tone: 'gym' };
try {
  const savedSnd = JSON.parse(localStorage.getItem(SND_KEY) || 'null');
  if (savedSnd && typeof savedSnd === 'object') {
    if (isFinite(+savedSnd.vol)) SND.vol = Math.max(0, Math.min(200, Math.round(+savedSnd.vol)));
    if (['soft', 'gym', 'alarm'].includes(savedSnd.tone)) SND.tone = savedSnd.tone;
  }
} catch (e) {}

function saveSndCfg() {
  try { localStorage.setItem(SND_KEY, JSON.stringify(SND)); } catch (e) {}
}

function setRestVol(v) {
  SND.vol = Math.max(0, Math.min(200, Math.round(+v || 0)));
  saveSndCfg();
  const lbl = $('#sndVolLbl');
  if (lbl) lbl.textContent = SND.vol === 0 ? '🔇 Mudo' : SND.vol + '%' + (SND.vol > 100 ? ' (Boost)' : '');
}

function setRestTone(t) {
  if (!['soft', 'gym', 'alarm'].includes(t)) return;
  SND.tone = t;
  saveSndCfg();
  R();
  playRestBeep();
}

function vRestSoundCfg() {
  const volTxt = SND.vol === 0 ? '🔇 Mudo' : SND.vol + '%' + (SND.vol > 100 ? ' (Boost)' : '');
  const tones = [
    ['soft', '🎵 Suave'],
    ['gym', '🔔 Forte (Ginásio)'],
    ['alarm', '🚨 Alarme Máximo']
  ];
  return `<div class="c col">
    <div class="row-between">
      <b class="t-acc">🔊 Som do Temporizador de Descanso</b>
      <span id="sndVolLbl" class="chip ${SND.vol > 100 ? 'chip-ok' : ''}">${volTxt}</span>
    </div>
    <p class="t-xs t-dim">Ajusta o volume e o tipo de toque para ouvires bem no ginásio (acima de 100% ativa amplificação segura). Lembra-te também de manter o volume de multimédia do telemóvel alto.</p>
    <div>
      <input type="range" class="snd-range" min="0" max="200" step="10" value="${SND.vol}" oninput="setRestVol(this.value)">
      <div class="row-between t-xxs t-mut mt1"><span>0% (Mudo)</span><span>100%</span><span>200% (Máx.)</span></div>
    </div>
    <div class="g3 mt1">
      ${tones.map(([k, lbl]) => `<button class="btn-xs btn-sq ${SND.tone === k ? 'b' : 'g'}" onclick="setRestTone('${k}')">${lbl}</button>`).join('')}
    </div>
    <button class="b btn-sm btn-full mt1" onclick="playRestBeep()">🔊 Testar som agora</button>
  </div>`;
}

function unlockAudio() {
  try {
    const ACtx = window.AudioContext || window.webkitAudioContext;
    if (!ACtx) return;
    if (!_audioCtx) _audioCtx = new ACtx();
    if (_audioCtx.state === 'suspended') _audioCtx.resume().catch(() => {});
  } catch (e) {}
}

function playRestBeep() {
  try {
    if (SND.vol <= 0) return;
    unlockAudio();
    if (!_audioCtx) return;
    const fire = () => {
      const ctx = _audioCtx;
      const now = ctx.currentTime + 0.02;
      const level = Math.max(0.05, (SND.vol / 100) * 0.92);

      // Compressor / limiter para volume muito alto e limpo sem distorção digital
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-10, now);
      comp.knee.setValueAtTime(12, now);
      comp.ratio.setValueAtTime(12, now);
      comp.attack.setValueAtTime(0.003, now);
      comp.release.setValueAtTime(0.15, now);

      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(SND.tone === 'soft' ? 4200 : 3400, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(level, now);
      filt.connect(master);
      master.connect(comp);
      comp.connect(ctx.destination);

      const pattern = SND.tone === 'alarm'
        ? [[0, 1318.5, 0.13], [0.16, 1760, 0.13], [0.34, 1318.5, 0.13], [0.50, 1760, 0.36]]
        : SND.tone === 'soft'
        ? [[0, 880, 0.14], [0.22, 880, 0.14], [0.44, 1320, 0.28]]
        : [[0, 1046.5, 0.14], [0.20, 1046.5, 0.14], [0.40, 1567.98, 0.34]];

      const mainWave = SND.tone === 'alarm' ? 'square' : SND.tone === 'gym' ? 'sawtooth' : 'sine';

      pattern.forEach(([off, freq, dur]) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = mainWave;
        osc.frequency.setValueAtTime(freq, now + off);
        g.gain.setValueAtTime(0.001, now + off);
        g.gain.exponentialRampToValueAtTime(0.9, now + off + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
        osc.connect(g);
        g.connect(filt);
        osc.start(now + off);
        osc.stop(now + off + dur + 0.025);

        // Harmónico superior para cortar música e ruído de ginásio
        if (SND.tone !== 'soft') {
          const osc2 = ctx.createOscillator();
          const g2 = ctx.createGain();
          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(freq * 2, now + off);
          g2.gain.setValueAtTime(0.001, now + off);
          g2.gain.exponentialRampToValueAtTime(0.42, now + off + 0.015);
          g2.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
          osc2.connect(g2);
          g2.connect(filt);
          osc2.start(now + off);
          osc2.stop(now + off + dur + 0.025);
        }
      });
    };
    if (_audioCtx.state === 'suspended') _audioCtx.resume().then(fire).catch(() => {});
    else fire();
  } catch (e) {}
}

let _wakeLock = null;
async function reqWakeLock() {
  try {
    if ('wakeLock' in navigator && !_wakeLock) {
      _wakeLock = await navigator.wakeLock.request('screen');
      _wakeLock.addEventListener('release', () => { _wakeLock = null; });
    }
  } catch (e) {}
}
function relWakeLock() {
  try { if (_wakeLock) { _wakeLock.release().catch(() => {}); _wakeLock = null; } } catch (e) {}
}

function startRest(sec) {
  unlockAudio();
  reqWakeLock();
  clearInterval(restTimer);
  restSec = sec;
  restEnd = Date.now() + sec * 1000;
  updateRestUI();
  restTimer = setInterval(() => {
    restSec = Math.max(0, Math.ceil((restEnd - Date.now()) / 1000));
    if (restSec <= 0) {
      clearInterval(restTimer);
      restTimer = null;
      restEnd = 0;
      relWakeLock();
      playRestBeep();
      toast('⏱️ Descanso terminado! Próxima série.');
      try { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch (e) {}
    }
    updateRestUI();
  }, 250);
}

function stopRest() {
  clearInterval(restTimer);
  restTimer = null;
  restSec = 0;
  restEnd = 0;
  relWakeLock();
  updateRestUI();
}

function fmtRest(s) {
  return s > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '0:00';
}

function updateRestUI() {
  const txt = fmtRest(restSec);
  const bar = $('#restBar'), val = $('#restVal'), stp = $('#restStop');
  if (bar && val) {
    bar.classList.toggle('active', restSec > 0);
    val.textContent = txt;
    if (stp) stp.classList.toggle('hidden', restSec <= 0);
  }
  const topChip = $('#topRestChip'), topVal = $('#topRestVal');
  if (topChip && topVal) {
    topChip.classList.toggle('hidden', restSec <= 0);
    topVal.textContent = txt;
  }
}

function last(n) {
  const z = nz(n), rec = S().exLast[z];
  if (!rec || !rec.e || !rec.e.s || !rec.e.s.length) return '';
  const c = cd(n), e = rec.e;
  const [w, r] = c ? e.s[0] : e.s.reduce((a, b) => rm(...b) > rm(...a) ? b : a);
  const df = (Date.now() - Date.parse(rec.d)) / 864e5;
  return `${df >= 5 && df <= 9 ? 'Semana passada' : fd(rec.d)}: ${c ? c[2](w, r) : `${fm(w)}kg × ${r}`}`;
}

function bestEx1RM(n) {
  if (car(n) || cd(n) === BW) return 0;
  return S().exBest1RM[nz(n)] || 0;
}

function prTargetTxt(n) {
  const b = bestEx1RM(n);
  if (!b) return '';
  const w5 = Math.ceil((b * (1.0278 - 0.0278 * 5)) * 2) / 2 + 0.5;
  const w8 = Math.ceil((b * (1.0278 - 0.0278 * 8)) * 2) / 2 + 0.5;
  return `<div class="t-xxs t-gold mt1">🎯 Alvo PR (1RM ${fm(b)} kg): <b>${fm(w5)} kg × 5</b> ou <b>${fm(w8)} kg × 8</b></div>`;
}

function vTreino() {
  const tabs = `<div class="subtabs">
    <button class="subtab ${subT === 'log' ? 'on' : ''}" onclick="subT='log';R()">🏋️ Registar Treino</button>
    <button class="subtab ${subT === 'hist' ? 'on' : ''}" onclick="subT='hist';R()">📋 Histórico (${D.ss.length})</button>
  </div>`;
  return tabs + (subT === 'hist' ? vHist() : vLog());
}

function getDraftSummary(d) {
  const dr = (draft && draft[d]) || {};
  const validEx = [], incompleteEx = [];
  EX(d).forEach(n => {
    const rows = dr[n] || [];
    const valid = rows.map(([w, r]) => [parseW(n, w), parseR(n, r)]).filter(([, r]) => r > 0);
    const hasMissingR = rows.some(([w, r]) => (String(w || '').trim() !== '' && parseW(n, w) > 0) && !(parseR(n, r) > 0));
    if (valid.length) validEx.push({ n, s: valid });
    if (hasMissingR) incompleteEx.push(n);
  });
  return { validEx, incompleteEx, hasData: validEx.length > 0 || incompleteEx.length > 0 };
}

function getOtherDraftDays(curDay) {
  return getDays().filter(d => d !== curDay).map(d => ({ d, ...getDraftSummary(d) })).filter(x => x.validEx.length > 0);
}

function vLog() {
  const days = getDays();
  if (!days.includes(day)) day = days[0];
  const isEditing = editIdx >= 0 && D.ss[editIdx];
  const dr = draft[day] = draft[day] || {}, baseLen = getPlanEx(day).length;
  const otherDrafts = isEditing ? [] : getOtherDraftDays(day);
  let h = isEditing
    ? `<div class="c c-warn row-between">
        <div>
          <b class="t-gold t-xs">✏️ A editar treino guardado</b>
          <div class="t-xxs t-dim"><b>${esc(D.ss[editIdx].day)}</b> · ${fd(D.ss[editIdx].d)}</div>
        </div>
        <button class="g btn-xs" onclick="cancelEdit()">Cancelar</button>
      </div>`
    : `<div class="day-grid"${P.customPlans ? ` style="--day-cols:${Math.min(4, Math.max(2, days.filter(x => !x.includes('Corrida')).length || days.length))}"` : ''}>${days.map(d => {
        const hasDr = getDraftSummary(d).hasData;
        return `<button onclick="day='${jsEsc(d)}';R()" class="day-btn ${d.includes('Corrida') ? 'day-btn-wide' : ''} ${d === day ? 'b' : 'g'}">${d.includes('Corrida') ? '🏃 ' + esc(d) : esc(d)}${hasDr ? '<span class="day-draft-dot" title="Treino preenchido por guardar"></span>' : ''}</button>`;
      }).join('')}</div>${P.customPlans ? `<div class="row-between"><span class="t-xxs t-dim">Personaliza os teus dias e tipos de exercício</span><button class="g btn-xs" onclick="openPlanManager()">⚙️ Gerir treinos</button></div>` : ''}`;
  if (otherDrafts.length) {
    h += `<div class="draft-banner">
      <span>📝 Tens por guardar: <b>${otherDrafts.map(x => `${esc(x.d)} (${x.validEx.length} ex.)`).join(', ')}</b></span>
      <button class="g btn-xs shrink0" onclick="day='${jsEsc(otherDrafts[0].d)}';R()">Abrir</button>
    </div>`;
  }
  h += `${dlCard()}
  <label class="c row-between t-xs t-dim">
    <span class="shrink0">📅 Data do treino</span>
    <input type="date" class="i i-sm" style="max-width:170px" id="dt" value="${getDayDate(day)}" oninput="dvByDay[day]=this.value;sd();pm0=pmul();upd()">
  </label>`;

  EX(day).forEach((n, i) => {
    const k = mk(n), c = cd(n), bw = c === BW, cx = car(n);
    const st = dr[n] = dr[n] || [['', ''], ['', ''], ['', '']];
    const l = last(n), isCustom = i >= baseLen;
    const canRemove = P.customPlans || isCustom;
    const exT = getExType(n), tMeta = EX_TYPES[exT] || EX_TYPES.weight;
    const isTm = isTimeMinEx(n), isTmW = isTimeWEx(n);
    const h1 = isTmW ? 'Tempo (mm:ss)' : cx ? c[0] : bw ? 'Lastro (kg)' : 'Peso (kg)';
    const h2 = isTm ? 'Tempo (mm:ss)' : cx ? c[1] : 'Repetições';

    h += `<div class="c">
      <div class="row-between row-wrap">
        <div class="row" style="gap:5px;min-width:0">
          <button type="button" class="ex-chart-btn" onclick="openExChart('${jsEsc(n)}')" title="Ver gráfico de evolução deste exercício">${esc(n)}${k ? ' ★' : ''} <span class="ex-chart-ico">📈</span></button>
          ${P.customPlans ? `<span class="ex-type-pill">${tMeta.ico} ${tMeta.short}</span>` : ''}
        </div>
        <div class="row">
          <span class="t-xxs t-mut">${l || 'Sem registo anterior'}</span>
          ${canRemove ? `<button class="g btn-xs btn-sq btn-danger" onclick="${isCustom ? `delx(${i - baseLen})` : `delPlanEx('${jsEsc(day)}',${i})`}" title="Remover">✕</button>` : ''}
        </div>
      </div>
      ${prTargetTxt(n)}
      <div class="set-head"><span>#</span><span>${esc(h1)}</span><span>${esc(h2)}</span></div>
      ${st.map(([w, r], j) => `<div id="sr_${i}_${j}" class="set-row">
        <span class="t-xs t-mut num">${j + 1}</span>
        <input class="i i-sm" inputmode="decimal" aria-label="${esc(h1)}, série ${j + 1}" placeholder="${cx ? esc(c[0]) : bw ? '0' : 'kg'}" value="${esc(w)}" oninput="sv(${i},${j},0,${isTmW ? 'normTimeInp(this,event)' : 'this.value'})">
        <input class="i i-sm" inputmode="${isTm ? 'decimal' : 'numeric'}" aria-label="${esc(h2)}, série ${j + 1}" placeholder="${cx ? esc(c[1]) : 'reps'}" value="${esc(r)}" oninput="sv(${i},${j},1,${isTm ? 'normTimeInp(this,event)' : 'this.value'})">
        <div class="set-act">
          <span id="pr_${i}_${j}" class="pr-tag hidden">🏅 PR</span>
          ${st.length > 1 ? `<button class="set-del" onclick="delSet(${i},${j})" title="Apagar série" aria-label="Apagar série ${j + 1}">✕</button>` : ''}
        </div>
      </div>`).join('')}
      <div class="row-between mt2">
        <button class="g btn-xs" onclick="as(${i})">+ Série</button>
        <span id="vo${i}" class="t-xxs tr ${cx ? 't-mut' : 't-soft'}">${cx ? 'Cardio · XP pelas kcal estimadas' : ''}</span>
      </div>
    </div>`;
  });

  h += `<div class="c col">
    <div class="row">
      <input id="nx" class="i i-sm f1" placeholder="Nome do exercício (ex: Prancha, Supino, Remo...)" oninput="onNxInput(this.value)" onkeydown="if(event.key==='Enter')addx()">
      <button class="b btn-sm shrink0" onclick="addx()">+ Adicionar</button>
    </div>
    <div class="col-sm">
      <div class="t-xxs upper t-dim">Como é contado este exercício?</div>
      <div id="nxTypeRow" class="ex-type-row">
        ${Object.entries(EX_TYPES).map(([tk, tm]) => `<button type="button" class="ex-type-chip ${nxType === tk ? 'on' : ''}" onclick="setNxType('${tk}')">${tm.lbl}</button>`).join('')}
      </div>
    </div>
    <div class="row row-between pt2">
      <button class="g btn-xs btn-full" onclick="cPick=cPick?0:1;R()">🏃 ${cPick ? 'Esconder opções de cardio' : '+ Adicionar Corrida / Cardio só hoje'}</button>
    </div>
    ${cPick ? `<div class="pt2">
      <div class="t-xxs upper t-dim mb2">Cardio extra neste treino (fica guardado junto com os exercícios acima):</div>
      <div class="row row-wrap">${CARDIO_OPTS.map(x => `<button class="g btn-xs" onclick="addCardio('${x}')">🏃 ${x}</button>`).join('')}</div>
    </div>` : ''}
  </div>`;

  return h + `<div class="workout-dock">
    <div id="restBar" class="dock-rest ${restSec > 0 ? 'active' : ''}">
      <div class="row" style="gap:6px">
        <span class="t-xxs upper t-dim">⏱️ Descanso</span>
        <span id="restVal" class="rest-time-sm num">${fmtRest(restSec)}</span>
      </div>
      <div class="row" style="gap:4px">
        <button class="g btn-xs btn-sq" onclick="startRest(60)">60s</button>
        <button class="g btn-xs btn-sq" onclick="startRest(90)">90s</button>
        <button class="g btn-xs btn-sq" onclick="startRest(180)">3m</button>
        <button id="restStop" class="g btn-xs btn-sq btn-danger ${restSec > 0 ? '' : 'hidden'}" onclick="stopRest()">✕</button>
      </div>
    </div>
    <div id="sumv" class="pt2"></div>
  </div>`;
}

function pmul() {
  const dVal = ($('#dt') && $('#dt').value) || getDayDate(day);
  const s = S(), dnVal = dnum(dVal);
  if (!isFinite(dnVal)) return 1;
  if (s.last == null) return 1;
  if (dnVal >= s.last) {
    if (dnVal === s.last) return s.mult ? STK_MULT : 1;
    const g0 = eg(s.last, dnVal);
    const keeps = g0 <= STK_GAP || (g0 <= STK_SHIELD_GAP && s.shields > 0);
    const nextCn = keeps ? (s.wkc + 1) : 1;
    return nextCn >= STK_META ? STK_MULT : 1;
  }
  const t = { d: dVal, day, ex: [] };
  D.ss.push(t);
  invS();
  let m = 1;
  try { const r = S().sx.get(t); m = r ? r.m : 1; }
  finally { D.ss.pop(); invS(); }
  return m;
}

function upd() {
  const el = $('#sumv');
  if (!el) return;
  let T = 0, X = 0;
  const kg = wAt(($('#dt') && $('#dt').value) || getDayDate(day)) || getLatestWeight() || +D.p.kg || 0;
  const dr = draft[day] || {};

  EX(day).forEach((n, i) => {
    const b1rm = bestEx1RM(n);
    (dr[n] || []).forEach(([rw, rr], j) => {
      const wv = parseW(n, rw), rv = parseR(n, rr);
      const isPR = b1rm > 0 && wv > 0 && rv >= 1 && rv <= 15 && rm(wv, rv) > b1rm * 1.001;
      const isInc = (String(rw || '').trim() !== '' && wv > 0) && !(rv > 0);
      const row = $(`#sr_${i}_${j}`), tag = $(`#pr_${i}_${j}`);
      if (row) {
        row.classList.toggle('pr-live', isPR);
        row.classList.toggle('set-incomplete', isInc);
      }
      if (tag) tag.classList.toggle('hidden', !isPR);
    });

    const e = { n, s: (dr[n] || []).map(([w, r]) => [parseW(n, w), parseR(n, r)]).filter(([, r]) => r > 0) };
    const v = volE(e, kg), o = $('#vo' + i), cxp = xpE(e, kg);
    T += v; X += cxp;

    if (o) {
      const nmL = nz(n);
      if (!car(n) || v > 0) {
        const pct = BW_PCT[nmL];
        o.className = 't-xxs tr t-soft num';
        let extra = pct ? ` (${Math.round(pct * 100)}% corpo · ${fm(kg * pct)} kg)` : (cd(n) === BW ? ` (70% corpo · ${fm(kg * 0.70)} kg + lastro)` : '');
        if ((nmL === 'sprints 100m' || nmL === 'sprints 80m' || nmL === 'corrida de 80 m') && e.s[0]) {
          const sp0 = normSprint(e.s[0][0], e.s[0][1]);
          if (sp0.km > 0 && sp0.mins > 0) extra = ` · ${fmtPace(sp0.km, sp0.mins * 60)} · ${fm((sp0.km * 60) / sp0.mins)} km/h`;
        }
        o.textContent = `Vol. ${fx(v)} kg → ${fx(cxp)} XP${extra}`;
      } else if (cxp > 0) {
        const s0 = e.s[0];
        let dist0 = 0, min0 = 0;
        if (s0) {
          if (nmL === 'series 400m') { const d4 = normSeries400(s0[0], s0[1]); dist0 = d4.km; min0 = d4.mins; }
          else if (nmL === 'cooper') { dist0 = cooperKm(s0[0]); min0 = s0[1]; }
          else { dist0 = s0[0]; min0 = s0[1]; }
        }
        const isCustomDist = !!(D.exTypes && D.exTypes[nmL] === 'dist');
        const isRunLike = isCustomDist || ['esteira', 'passadeira', 'corrida', 'corrida continua', 'marcha', 'cooper', 'cardio (20/30min)', 'series 400m'].includes(nmL);
        const paceTxt = (s0 && dist0 > 0 && min0 > 0 && isRunLike) ? ` · ${fmtPace(dist0, min0 * 60)}` : '';
        const spd = (s0 && dist0 > 0 && min0 > 0 && (isRunLike || ['bicicleta', 'eliptica'].includes(nmL))) ? ` · ${fm((dist0 * 60) / min0)} km/h` : '';
        const vestTxt = nmL === 'marcha' ? ` · colete +${MARCHA_VEST_KG} kg` : '';
        o.className = 't-xxs tr t-soft num';
        o.textContent = `Cardio · +${fx(cxp)} XP${paceTxt}${spd}${vestTxt}`;
      } else {
        o.className = 't-xxs tr t-mut';
        o.textContent = nmL === 'marcha' ? `Cardio · colete +${MARCHA_VEST_KG} kg incluído` : 'Cardio · XP pelas kcal estimadas';
      }
    }
  });

  const x = Math.round(X * pm0), on = pm0 > 1;
  el.innerHTML = `<div class="row-between">
    <div>
      <div class="t-xxs upper t-dim">Vol. <b class="num">${fx(T)} kg</b> · ${on ? '<span class="t-acc">🔥 ×1,05</span>' : '×1,00'}</div>
      <div class="t-lg fw-b t-acc hud-font num">+${fx(x)} XP</div>
    </div>
    <button class="b" onclick="fin()">${editIdx >= 0 && D.ss[editIdx] ? '💾 Atualizar treino' : '💾 Guardar treino'}</button>
  </div>`;
}

const sv = (i, j, c, v) => { draft[day][EX(day)[i]][j][c] = v; upd(); sd(); pingTrainingPresence(false); };
const as = i => { draft[day][EX(day)[i]].push(['', '']); sd(); R(); };
function delSet(i, j) {
  const name = EX(day)[i], arr = draft[day] && draft[day][name];
  if (!arr || arr.length <= 1) return;
  arr.splice(j, 1);
  sd(); R();
}

function addCardio(name) {
  const n = name.trim().toUpperCase();
  tmpEx[day] = tmpEx[day] || [];
  if (!EX(day).some(x => nz(x) === nz(n))) {
    tmpEx[day].push(n);
    draft[day] = draft[day] || {};
    draft[day][n] = draft[day][n] || [['', '']];
    sd();
    toast('🏃 ' + n + ' adicionado só para este treino');
  }
  cPick = 0; R();
}

function setNxType(t) {
  if (!EX_TYPES[t]) return;
  nxType = t;
  const row = $('#nxTypeRow');
  if (row) {
    row.querySelectorAll('.ex-type-chip').forEach((btn, idx) => {
      btn.classList.toggle('on', Object.keys(EX_TYPES)[idx] === t);
    });
  }
}

function onNxInput(val) {
  if (!val || !val.trim()) return;
  const inf = inferExTypeFromName(val);
  if (inf !== nxType) setNxType(inf);
}

function ensureCustomPlansInit() {
  if (!D.plans || !Array.isArray(D.plans.days) || !D.plans.days.length) {
    D.plans = {
      days: P.days.slice(),
      map: JSON.parse(JSON.stringify(P.plans))
    };
  }
}

function addx() {
  const el = $('#nx'), n = (el ? el.value : '').trim().toUpperCase();
  if (!n) { cPick = cPick ? 0 : 1; R(); return; }
  D.exTypes = D.exTypes || {};
  const z = nz(n);
  if (nxType && EX_TYPES[nxType]) D.exTypes[z] = nxType;
  if (!P.customPlans && isCardioExtra(n) && (nxType === 'dist' || nxType === 'time')) return addCardio(n);
  if (P.customPlans) {
    ensureCustomPlansInit();
    const list = D.plans.map[day] = D.plans.map[day] || [];
    if (!EX(day).some(x => nz(x) === z)) {
      list.push(n);
      save();
      toast(`➕ ${n} (${EX_TYPES[nxType]?.short || ''}) adicionado a ${day}`);
    }
  } else {
    D.cx = D.cx || {};
    const list = D.cx[day] = D.cx[day] || [];
    if (!EX(day).some(x => nz(x) === z)) {
      list.push(n);
      save();
      toast(`➕ ${n} (${EX_TYPES[nxType]?.short || ''}) adicionado a ${day}`);
    }
  }
  cPick = 0; R();
}

function delPlanEx(dName, idx) {
  if (!P.customPlans) return;
  ensureCustomPlansInit();
  const list = D.plans.map[dName] || [];
  if (idx >= 0 && idx < list.length) {
    const rem = list.splice(idx, 1)[0];
    if (draft[dName]) delete draft[dName][rem];
    sd(); save();
    toast('Removido: ' + rem);
    R();
  }
}

function delx(idx) {
  const cxList = (D.cx && D.cx[day]) || [];
  if (idx < cxList.length) { const rem = cxList.splice(idx, 1)[0]; save(); toast('Removido: ' + rem); R(); return; }
  const ti = idx - cxList.length, tList = (tmpEx && tmpEx[day]) || [];
  if (ti >= 0 && ti < tList.length) {
    const rem = tList.splice(ti, 1)[0];
    if (draft[day]) delete draft[day][rem];
    sd(); toast('Removido: ' + rem); R();
  }
}

const PLAN_TEMPLATES = {
  ppl: {
    label: '🏋️ Push / Pull / Legs + Corrida',
    desc: 'Peito/Ombro/Trícep · Costas/Bícep · Pernas/Glúteo · Corrida',
    days: ['Push', 'Pull', 'Pernas', 'Corrida'],
    map: {
      'Push': ['SUPINO', 'DESENVOLVIMENTO', 'ELEVAÇÃO LATERAL', 'TRICEP', 'FLEXÕES'],
      'Pull': ['PULLDOWN', 'REMADA BAIXA', 'REMADA CURVADA', 'ROSCA BICEP', 'PRANCHA'],
      'Pernas': ['AGACHAMENTO', 'LEG PRESS', 'ELEVAÇÃO PÉLVICA', 'MESA FLEXORA', 'PANTURRILHA'],
      'Corrida': ['CORRIDA']
    }
  },
  ul: {
    label: '💪 Upper / Lower + Corrida',
    desc: 'Superior A · Inferior A · Superior B · Inferior B · Corrida',
    days: ['Superior A', 'Inferior A', 'Superior B', 'Inferior B', 'Corrida'],
    map: {
      'Superior A': ['SUPINO', 'REMADA CURVADA', 'DESENVOLVIMENTO', 'ROSCA BICEP', 'TRICEP'],
      'Inferior A': ['AGACHAMENTO', 'ELEVAÇÃO PÉLVICA', 'LEG EXTENSION', 'MESA FLEXORA', 'PRANCHA'],
      'Superior B': ['SUPINO INCLINADO', 'PULLDOWN', 'ELEVAÇÃO LATERAL', 'FLEXÕES', 'ABDOMINAIS'],
      'Inferior B': ['DEADLIFT', 'LEG PRESS', 'BÚLGAROS', 'PANTURRILHA', 'PRANCHA'],
      'Corrida': ['CORRIDA']
    }
  },
  fb: {
    label: '⚡ Full Body (3 dias) + Corrida',
    desc: 'Treino A · Treino B · Treino C · Corrida',
    days: ['Treino A', 'Treino B', 'Treino C', 'Corrida'],
    map: {
      'Treino A': ['AGACHAMENTO', 'SUPINO', 'REMADA BAIXA', 'ELEVAÇÃO LATERAL', 'PRANCHA'],
      'Treino B': ['DEADLIFT', 'DESENVOLVIMENTO', 'PULLDOWN', 'ELEVAÇÃO PÉLVICA', 'ABDOMINAIS'],
      'Treino C': ['LEG PRESS', 'SUPINO INCLINADO', 'REMADA CURVADA', 'ROSCA BICEP', 'TRICEP'],
      'Corrida': ['CORRIDA']
    }
  },
  empty: {
    label: '✨ Começar do zero',
    desc: 'Cria os teus próprios dias e exercícios livres',
    days: ['Treino 1'],
    map: { 'Treino 1': [] }
  }
};

function pmApplyTemplate(key) {
  const tpl = PLAN_TEMPLATES[key];
  if (!tpl) return;
  if (D.plans && D.plans.days && D.plans.days.length && !confirm(`Substituir o teu plano atual pelo modelo "${tpl.label}"?
(O histórico de treinos já guardados não se perde!)`)) return;
  D.plans = { days: tpl.days.slice(), map: JSON.parse(JSON.stringify(tpl.map)) };
  day = D.plans.days[0];
  save();
  toast('✅ Modelo aplicado!');
  openPlanManager();
  R();
}

function pmAddDay() {
  const inp = $('#pmNewDay');
  const name = (inp?.value || '').trim();
  if (!name) return toast('Escreve o nome do novo dia (ex: Pernas, Push, Cardio).');
  ensureCustomPlansInit();
  if (D.plans.days.some(d => nz(d) === nz(name))) return toast('Já existe um dia com esse nome.');
  D.plans.days.push(name);
  D.plans.map[name] = [];
  day = name;
  save();
  openPlanManager();
  R();
}

function pmRenameDay(idx) {
  ensureCustomPlansInit();
  const oldName = D.plans.days[idx];
  if (!oldName) return;
  const nw = (prompt('Novo nome para este dia de treino:', oldName) || '').trim();
  if (!nw || nw === oldName) return;
  if (D.plans.days.some((d, i) => i !== idx && nz(d) === nz(nw))) return toast('Já existe um dia com esse nome.');
  D.plans.days[idx] = nw;
  D.plans.map[nw] = D.plans.map[oldName] || [];
  delete D.plans.map[oldName];
  if (draft[oldName]) { draft[nw] = draft[oldName]; delete draft[oldName]; sd(); }
  if (day === oldName) day = nw;
  save();
  openPlanManager();
  R();
}

function pmDelDay(idx) {
  ensureCustomPlansInit();
  if (D.plans.days.length <= 1) return toast('Tem de ficar pelo menos 1 dia de treino.');
  const name = D.plans.days[idx];
  if (!confirm(`Apagar o dia "${name}" do teu plano?
(Os treinos já guardados no Histórico mantêm-se.)`)) return;
  D.plans.days.splice(idx, 1);
  delete D.plans.map[name];
  if (day === name) day = D.plans.days[0];
  save();
  openPlanManager();
  R();
}

function pmAddEx(dIdx) {
  ensureCustomPlansInit();
  const dName = D.plans.days[dIdx];
  const inp = $(`#pmExInp_${dIdx}`), sel = $(`#pmExType_${dIdx}`);
  const name = (inp?.value || '').trim().toUpperCase();
  const t = (sel?.value && EX_TYPES[sel.value]) ? sel.value : inferExTypeFromName(name);
  if (!name) return toast('Escreve o nome do exercício.');
  D.exTypes = D.exTypes || {};
  D.exTypes[nz(name)] = t;
  const list = D.plans.map[dName] = D.plans.map[dName] || [];
  if (!list.some(x => nz(x) === nz(name))) list.push(name);
  save();
  openPlanManager();
  R();
}

function pmDelEx(dIdx, exIdx) {
  ensureCustomPlansInit();
  const dName = D.plans.days[dIdx];
  const list = D.plans.map[dName] || [];
  if (exIdx >= 0 && exIdx < list.length) {
    list.splice(exIdx, 1);
    save();
    openPlanManager();
    R();
  }
}

function pmAutoType(dIdx, val) {
  const sel = $(`#pmExType_${dIdx}`);
  if (sel && val && val.trim()) sel.value = inferExTypeFromName(val);
}

function openPlanManager() {
  ensureCustomPlansInit();
  const old = $('#pmModal'); if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'pmModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="c c-hi modal-box tl col" style="max-width:440px;max-height:88vh;overflow-y:auto">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-acc fw-b">⚙️ Personalização</div>
        <div class="t-lg fw-b hud-font">Os Meus Treinos</div>
      </div>
      <button class="g btn-xs btn-sq" onclick="document.getElementById('pmModal').remove()">✕</button>
    </div>

    <div class="row">
      <input id="pmNewDay" class="i i-sm f1" placeholder="Novo dia (ex: Costas, Pernas, HIIT...)" onkeydown="if(event.key==='Enter')pmAddDay()">
      <button class="b btn-xs shrink0" onclick="pmAddDay()">+ Dia</button>
    </div>

    <div class="col-sm">
      ${D.plans.days.map((dName, dIdx) => {
        const exs = D.plans.map[dName] || [];
        return `<div class="pm-day-card">
          <div class="row-between">
            <b class="t-acc">${esc(dName)} <span class="t-xxs t-dim">(${exs.length})</span></b>
            <div class="row" style="gap:4px">
              <button class="g btn-xs btn-sq" style="padding:3px 7px" onclick="pmRenameDay(${dIdx})" title="Renomear">✏️</button>
              <button class="g btn-xs btn-sq btn-danger" style="padding:3px 7px" onclick="pmDelDay(${dIdx})" title="Apagar dia">🗑️</button>
            </div>
          </div>
          ${exs.length ? exs.map((ex, ei) => {
            const tm = EX_TYPES[getExType(ex)] || EX_TYPES.weight;
            return `<div class="pm-ex-row">
              <span class="trunc"><b>${esc(ex)}</b> <span class="t-xxs t-dim">· ${tm.ico} ${tm.short}</span></span>
              <button class="g btn-xs btn-sq btn-danger" style="padding:2px 6px" onclick="pmDelEx(${dIdx},${ei})">✕</button>
            </div>`;
          }).join('') : `<div class="t-xxs t-mut">Sem exercícios ainda — adiciona abaixo.</div>`}
          <div class="row mt1">
            <input id="pmExInp_${dIdx}" class="i i-sm f1" placeholder="Adicionar exercício..." oninput="pmAutoType(${dIdx},this.value)" onkeydown="if(event.key==='Enter')pmAddEx(${dIdx})">
            <select id="pmExType_${dIdx}" class="i i-sm" style="max-width:118px">
              ${Object.entries(EX_TYPES).map(([k, m]) => `<option value="${k}">${m.ico} ${m.short}</option>`).join('')}
            </select>
            <button class="b btn-xs btn-sq shrink0" onclick="pmAddEx(${dIdx})">+</button>
          </div>
        </div>`;
      }).join('')}
    </div>

    <details class="pt2">
      <summary class="t-xs t-gold fw-b">📋 Carregar um modelo pronto</summary>
      <div class="col-sm mt2">
        ${Object.entries(PLAN_TEMPLATES).map(([k, t]) => `<button type="button" class="ob-tpl-btn" onclick="pmApplyTemplate('${k}')"><b class="t-xs">${t.label}</b><span class="t-xxs t-dim">${t.desc}</span></button>`).join('')}
      </div>
    </details>

    <button class="b btn-sm btn-full mt1" onclick="document.getElementById('pmModal').remove()">Concluir</button>
  </div>`;
  document.body.append(o);
}

function openExChart(name) {
  exChart = name || '__MAIN__';
  V = 'p';
  subP = 'ev';
  R();
  scrollTo(0, 0);
}

function getPartnerLastWorkoutTs() {
  if (!hasCoupleRoom()) return 0;
  const me = DUO.me || P.defaultName;
  let best = (DUO.peer && +DUO.peer.lastWorkoutTs) || 0;
  (DUO.feed || []).forEach(e => {
    if (e && e.who !== me && (e.type === 'workout' || e.type === 'race') && +e.ts > best) {
      best = +e.ts;
    }
  });
  return best;
}

function getCoupleComboRemainingHrs() {
  const ts = getPartnerLastWorkoutTs();
  if (!ts) return 0;
  const remMs = 86400000 - (Date.now() - ts);
  if (remMs <= 0 || remMs > 86400000) return 0;
  return Math.max(1, Math.ceil(remMs / 3600000));
}

function isCoupleComboActiveToday() {
  if (!hasCoupleRoom()) return false;
  const today = td(), me = DUO.me || P.defaultName;
  if ((DUO.feed || []).some(e => e && e.who !== me && (e.type === 'workout' || e.type === 'race') && e.d === today)) {
    return true;
  }
  const pTs = (DUO.peer && +DUO.peer.lastWorkoutTs) || 0;
  if (pTs > 0) {
    const pDay = new Date(pTs - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    if (pDay === today) return true;
  }
  return false;
}

function checkCoupleCombo(dateStr) {
  if (!hasCoupleRoom()) return false;
  const now = Date.now(), me = DUO.me || P.defaultName;
  const recentPartner = (DUO.feed || []).find(e =>
    e && e.who !== me && (e.type === 'workout' || e.type === 'race') &&
    (e.d === dateStr || (e.ts && (now - e.ts) >= 0 && (now - e.ts) <= 86400000))
  );
  if (recentPartner) return true;
  if (DUO.peer && DUO.peer.lastWorkoutTs && (now - DUO.peer.lastWorkoutTs) >= 0 && (now - DUO.peer.lastWorkoutTs) <= 86400000) return true;
  return false;
}

function deriveBossTiersFromTrophies(trophies) {
  const map = {};
  for (let i = 0; i < BOSSES.length; i++) map[i] = 1;
  (trophies || []).forEach(t => {
    if (!t) return;
    const idx = t.bossIdx != null ? (+t.bossIdx % BOSSES.length) : (Math.abs(+t.wk || 0) % BOSSES.length);
    const nextT = Math.max(1, (+t.tier || 1) + 1);
    if (nextT > (map[idx] || 1)) map[idx] = nextT;
  });
  return map;
}

function getActiveBossTier(wk) {
  const curTr = (DUO.trophies || []).find(t => t && +t.wk === +wk);
  if (curTr && +curTr.tier > 0) return Math.max(1, +curTr.tier);
  const bIdx = Math.abs(wk) % BOSSES.length;
  const raw = Math.max(1, +(DUO.bossTiers && DUO.bossTiers[bIdx]) || 1);
  if (+DUO.lastBossUpWk === +wk) return Math.max(1, raw - 1);
  return raw;
}

function getActiveBossPressure(wk) {
  if (+wk < BOSS_V71_START_WK) return 0;
  const curTr = (DUO.trophies || []).find(t => t && +t.wk === +wk);
  if (curTr && curTr.pressure != null) return Math.max(0, +curTr.pressure || 0);
  const raw = Math.max(0, +DUO.bossPressure || 0);
  if (+DUO.lastBossUpWk === +wk) return Math.max(0, Math.round((raw - BOSS_PRESSURE_WIN) * 100) / 100);
  return raw;
}

function getBossDaysLeft() {
  const dow = new Date().getDay();
  return dow === 0 ? 1 : (8 - dow);
}

function getBossMaxHP(wk, tier) {
  const b = BOSSES[Math.abs(wk) % BOSSES.length];
  const isNew = +wk >= BOSS_V71_START_WK;
  const baseHP = isNew ? b[1] : (b[2] || b[1]);
  const pressure = isNew ? getActiveBossPressure(wk) : 0;
  const pressurePct = Math.round(pressure * 100);
  const maxHP = isNew
    ? Math.round(baseHP * (1 + Math.max(0, (tier || 1) - 1) * BOSS_TIER_STEP) * (1 + pressure))
    : Math.round(baseHP * Math.pow(1.25, Math.max(1, tier) - 1));
  return { maxHP, pressure, pressurePct };
}

function getOverkillInfo(dmgTotal, maxHP) {
  const dmg = Math.max(0, Math.round(dmgTotal - maxHP));
  const pct = maxHP > 0 ? Math.min(100, Math.round((dmg / (maxHP * 0.5)) * 100)) : 0;
  const lootBonus = Math.min(20, Math.round(pct * 0.20));
  return { dmg, pct, lootBonus };
}

function getBossSnapshot(s) {
  if (!hasCoupleRoom()) return null;
  const my = getMyWeekStats(s), p = DUO.peer;
  if (isWeekDeload(my.wk)) return null;
  const peerActive = p && p.wk === my.wk;
  const pXP = peerActive ? (+p.wkXP || 0) : 0;
  const bothRaced = my.wkHasRace && peerActive && !!p.wkHasRace;
  const duoRaceBonus = bothRaced ? 500 : 0;
  const bossIdx = Math.abs(my.wk) % BOSSES.length;
  const [name] = BOSSES[bossIdx];
  const tier = getActiveBossTier(my.wk);
  const { maxHP, pressurePct } = getBossMaxHP(my.wk, tier);
  const dmgTotal = my.wkXP + pXP + duoRaceBonus;
  const hp = Math.max(0, maxHP - dmgTotal);
  const ok = getOverkillInfo(dmgTotal, maxHP);
  return { name, bossNum: bossIdx + 1, tier, maxHP, pressurePct, hp, overkill: ok, bothRaced, duoRaceBonus, myWk: my.wk };
}

function getTugSnapshot(s) {
  if (!hasCoupleRoom()) return null;
  const dow = new Date().getDay();
  if (dow === 6 || dow === 0) return null;
  const my = getMyWeekStats(s);
  if (isWeekVoided(my.wk)) return null;
  const p = DUO.peer;
  const peerActive = p && p.wk === my.wk;
  const pRel = peerActive ? (+p.rel || 0) : 0;
  const peerName = (p && p.name) ? p.name : getPeerFallbackName();
  const tot = my.rel + pRel;
  const pct = tot > 0 ? Math.min(92, Math.max(8, Math.round((my.rel / tot) * 100))) : 50;
  return { wk: my.wk, myRel: my.rel, pRel, pct, peerName };
}

function vicSendOvertakeTaunt(btn) {
  if (btn) {
    btn.disabled = true;
    btn.textContent = '✅ "Passei-te!" enviado!';
  }
  duoSendTaunt('eyes');
}

function playVictoryFanfare(big) {
  try {
    unlockAudio();
    if (!_audioCtx) return;
    const now = _audioCtx.currentTime;
    const notes = big
      ? [[0, 523.25, 0.12], [0.11, 659.25, 0.12], [0.22, 783.99, 0.14], [0.36, 1046.5, 0.34]]
      : [[0, 523.25, 0.11], [0.11, 659.25, 0.12], [0.23, 783.99, 0.24]];
    notes.forEach(([off, freq, dur]) => {
      const osc = _audioCtx.createOscillator();
      const gain = _audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + off);
      gain.gain.setValueAtTime(0.001, now + off);
      gain.gain.exponentialRampToValueAtTime(0.22, now + off + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
      osc.connect(gain);
      gain.connect(_audioCtx.destination);
      osc.start(now + off);
      osc.stop(now + off + dur + 0.02);
    });
  } catch (e) {}
}

function animateCountUp(el, target, prefix, suffix, dur) {
  if (!el) return;
  const endVal = Math.max(0, Math.round(+target || 0));
  if (!endVal) { el.textContent = `${prefix}0${suffix}`; return; }
  const t0 = performance.now(), ms = dur || 620;
  const step = now => {
    const p = Math.min(1, (now - t0) / ms);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = `${prefix}${fx(Math.round(endVal * eased))}${suffix}`;
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

let _pendingAwaken = null;

function closeVicModal(goArena) {
  const el = $('#vicModal');
  if (el) el.remove();
  if (goArena) {
    _pendingAwaken = null;
    V = 'a'; R(); scrollTo(0, 0);
    return;
  }
  if (_pendingAwaken) {
    const aw = _pendingAwaken;
    _pendingAwaken = null;
    showPhaseAwakenModal(aw);
  }
}

function showPhaseAwakenModal(aw) {
  if (!aw) return;
  const old = $('#awakenModal'); if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'awakenModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="c c-hi hud-frame modal-box awaken-box">
    <div class="t-xxs upper t-gold fw-b">⚡ DESPERTAR DE FASE ⚡</div>
    <div class="awaken-phase hud-font mt1">FASE ${aw.newFase} / 10</div>
    <div class="awaken-avatar-wrap mt2">
      <img src="${asrc('frente', aw.lv)}" alt="Nova Fase" class="awaken-avatar-img">
    </div>
    <div class="t-lg fw-b t-acc hud-font mt2">${esc(aw.newRank)}</div>
    <div class="t-xs t-dim mt1">Nível ${aw.lv} alcançado · Evoluíste de Fase ${aw.oldFase} para Fase ${aw.newFase}!</div>
    <div class="subbox mt2 t-xs t-gold">✨ Nova forma do Avatar e Aura evoluída desbloqueadas!</div>
    <button class="b btn-full mt3" onclick="document.getElementById('awakenModal').remove();V='h';face='video';R();scrollTo(0,0)">🔥 Ver Novo Avatar</button>
  </div>`;
  document.body.append(o);
  playLootFanfare();
  if (typeof bgBurst === 'function') bgBurst(32, '#ffd166');
}

function showVictoryModal(info) {
  const {
    kind, title, sub, stat1Lbl, stat1Val, stat1Cmp, xpGain, xpNote,
    s0, s1, bossBefore, bossAfter, bossDmg, critDmg, comboDmg, duoRaceTriggered,
    tugBefore, tugAfter,
    prs, nwAch, nwMch
  } = info;
  const oldCur = CXP(s0.lv), oldNx = s0.lv >= XM ? oldCur : CXP(s0.lv + 1);
  const oldPc = s0.lv >= XM ? 100 : Math.max(0, Math.min(100, ((s0.xp - oldCur) / Math.max(1, oldNx - oldCur)) * 100));
  const newCur = CXP(s1.lv), newNx = s1.lv >= XM ? newCur : CXP(s1.lv + 1);
  const newPc = s1.lv >= XM ? 100 : Math.max(0, Math.min(100, ((s1.xp - newCur) / Math.max(1, newNx - newCur)) * 100));
  const lvUp = s1.lv > s0.lv;
  const rankUp = stg(s1.lv)[0] > stg(s0.lv)[0];
  const startPc = lvUp ? 0 : oldPc;

  let bossHtml = '';
  if (bossBefore && bossAfter && bossDmg > 0) {
    const pctBefore = Math.min(100, Math.max(0, (bossBefore.hp / bossBefore.maxHP) * 100));
    const killedNow = bossBefore.hp > 0 && bossAfter.hp === 0;
    bossHtml = `<div class="vic-boss-box vic-boss-hit">
      <div class="row">
        <img class="vic-boss-thumb" src="${sharedMedia('boss_' + bossAfter.bossNum + '_t1.webp')}" onerror="this.onerror=null;this.src='${sharedMedia('boss_' + bossAfter.bossNum + '_t1.jpg')}'" alt="">
        <div class="f1" style="min-width:0">
          <div class="row-between">
            <b class="t-xs trunc">${esc(bossAfter.name)}</b>
            <span id="vicDmgNum" class="vic-dmg-badge num">−0 HP</span>
          </div>
          <div class="t-xxs t-dim">Tier ${bossAfter.tier} · Ataque direto ao Boss${bossMult() > 1 ? ` · ×${fm(bossMult())} equilíbrio` : ''}</div>
          <div class="ar-hp-track mt1" style="height:14px">
            <div id="vicBossFill" class="ar-hp-fill" style="width:${pctBefore.toFixed(1)}%"></div>
            <div class="ar-hp-txt" style="font-size:10px">${fx(bossAfter.hp)} / ${fx(bossAfter.maxHP)} HP</div>
          </div>
        </div>
      </div>
      ${critDmg > 0 ? `<div class="vic-combo-banner vic-crit-banner">💥 GOLPE CRÍTICO (PR)! +${fx(critDmg)} dano extra (+10%) no Boss!</div>` : ''}
      ${comboDmg > 0 ? `<div class="vic-combo-banner">⚡ COMBO DE CASAL! +${fx(comboDmg)} dano crítico (+10%) por treinarem juntos!</div>` : ''}
      ${duoRaceTriggered ? `<div class="vic-combo-banner" style="border-color:rgba(244,114,182,0.55);color:#f9a8d4;background:rgba(244,114,182,0.14)">🔥 BÓNUS DUPLA EM PROVA! +500 dano extra no Boss!</div>` : ''}
      ${killedNow ? `<div class="vic-combo-banner" style="border-color:var(--accent);color:var(--accent);background:rgba(var(--accent-rgb),0.14)">💀 BOSS DERROTADO! Vai à Arena abrir o Baú Mistério!</div>` : ''}
    </div>`;
  }

  let tugHtml = '';
  let overtook = false;
  let tugStartPct = 50, tugEndPct = 50;
  if (tugBefore && tugAfter && tugAfter.myRel > tugBefore.myRel) {
    const deltaRel = Math.round((tugAfter.myRel - tugBefore.myRel) * 10) / 10;
    const deltaPct = tugAfter.pct - tugBefore.pct;
    tugStartPct = tugBefore.pct;
    tugEndPct = tugAfter.pct;
    const meName = DUO.me || P.defaultName;
    const rvName = tugAfter.peerName;
    const meCol = P.isMidina ? '#38bdf8' : '#39ff88';
    const meCol2 = P.isMidina ? '#0284c7' : '#16a34a';
    const rvCol = P.isMidina ? '#39ff88' : '#38bdf8';
    const rvCol2 = P.isMidina ? '#16a34a' : '#0284c7';

    overtook = tugAfter.pRel > 0 && tugBefore.myRel <= tugBefore.pRel && tugAfter.myRel > tugAfter.pRel;
    let callout = '', calloutCls = 't-soft';
    if (overtook) {
      callout = `🔥 Acabaste de passar à frente de ${esc(rvName)}!`;
      calloutCls = 't-gold';
    } else if (tugAfter.pRel === 0 && tugBefore.myRel === 0) {
      callout = '🚀 Abriste o marcador do Cabo de Guerra desta semana!';
      calloutCls = 't-acc';
    } else if (tugAfter.pRel === 0) {
      callout = `👑 Segues na frente esta semana (+${fm(deltaRel)}× esforço)!`;
      calloutCls = 't-acc';
    } else if (Math.abs(tugAfter.myRel - tugAfter.pRel) < 0.05) {
      callout = '🤝 Empataste o Cabo de Guerra!';
      calloutCls = 't-gold';
    } else if (tugAfter.myRel > tugAfter.pRel) {
      callout = `👑 Reforçaste a liderança (${tugAfter.pct}% vs ${100 - tugAfter.pct}%)!`;
      calloutCls = 't-acc';
    } else {
      const gapPct = Math.max(1, (100 - tugAfter.pct) - tugAfter.pct);
      if (gapPct <= 10) {
        callout = `👀 Encostaste! Só a ${gapPct}% de ${esc(rvName)}!`;
        calloutCls = 't-gold';
      } else {
        callout = `⚔️ Encurtaste a diferença (+${fm(deltaRel)}× esforço)!`;
        calloutCls = 't-soft';
      }
    }

    const badgeTxt = deltaPct > 0
      ? `${tugBefore.pct}% → ${tugAfter.pct}% (+${deltaPct}%)`
      : `+${fm(deltaRel)}× esforço`;

    tugHtml = `<div class="vic-tug-box ${overtook ? 'vic-tug-overtake' : ''}">
      <div class="row-between">
        <b class="t-xs">⚡ Cabo de Guerra</b>
        <span class="vic-tug-badge num">${esc(badgeTxt)}</span>
      </div>
      <div class="vic-tug-track" style="--vt-me:${meCol};--vt-me2:${meCol2};--vt-rv:${rvCol};--vt-rv2:${rvCol2}">
        <div id="vicTugFill" class="vic-tug-fill" style="width:${tugStartPct}%"></div>
        <div id="vicTugLine" class="vic-tug-line" style="left:${tugStartPct}%"></div>
        <div class="vic-tug-labels num">
          <span>${esc(meName)} ${tugAfter.pct}%</span>
          <span>${100 - tugAfter.pct}% ${esc(rvName)}</span>
        </div>
      </div>
      <div class="t-xxs fw-b tc mt1 ${calloutCls}">${callout}</div>
      ${overtook ? `<button class="vic-taunt-btn mt2" onclick="vicSendOvertakeTaunt(this)">👀 Mandar "Passei-te!" a ${esc(rvName)}</button>` : ''}
    </div>`;
  }

  const extrasHtml = [
    lvUp ? `<div class="subbox mt2 t-xs fw-b t-acc tc">⬆️ SUBISTE PARA O NÍVEL ${s1.lv}!${rankUp ? ` · 🎉 Novo Rank: ${esc(s1.t)}!` : ''}</div>` : '',
    (prs && prs.length) ? `<div class="subbox mt2 t-xs t-gold">🏅 <b>Recorde Pessoal!</b> ${prs.map(esc).join(' · ')}</div>` : '',
    (nwAch && nwAch.length) ? `<div class="subbox mt2 col-sm"><b class="t-xs t-acc">🏆 Conquistas Desbloqueadas</b>${nwAch.map(b => {
      const rar = ACH_RARITY[b.rarity] || ACH_RARITY.bronze;
      return `<div class="row-between t-xs"><span>${b.i} <b>${esc(b.n)}</b></span><span style="color:${rar.col}" class="fw-b">${rar.ico} +${b.xp} XP</span></div>`;
    }).join('')}</div>` : '',
    (nwMch && nwMch.length) ? `<div class="subbox mt2 col-sm"><b class="t-xs t-gold">📆 Desafios do Mês Concluídos</b>${nwMch.map(m => `<div class="row-between t-xs"><span>${m.ico} <b>${esc(m.n)}</b></span><span class="t-gold fw-b">+${m.xp} XP</span></div>`).join('')}</div>` : ''
  ].filter(Boolean).join('');

  const o = document.createElement('div');
  o.id = 'vicModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  const cmpHtml = stat1Cmp ? `<div class="vic-delta ${stat1Cmp.cls || 'vic-delta-eq'}">${esc(stat1Cmp.txt)}</div>` : '';
  o.innerHTML = `<div class="c hud-frame vic-box">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-acc fw-b">${kind === 'race' ? '🏅 Prova Oficial Concluída' : '⚔️ Treino Concluído'}</div>
        <div class="t-lg fw-b hud-font">${esc(title)}</div>
        ${sub ? `<div class="t-xxs t-dim">${esc(sub)}</div>` : ''}
      </div>
      <div style="font-size:32px">${kind === 'race' ? '🏅' : lvUp ? '🔥' : '⚔️'}</div>
    </div>

    <div class="g2 mt2 tc">
      <div class="subbox">
        <div class="t-xxs upper t-dim">${esc(stat1Lbl)}</div>
        <div class="t-lg fw-b hud-font num mt1">${esc(stat1Val)}</div>
        ${cmpHtml}
      </div>
      <div class="subbox">
        <div class="t-xxs upper t-dim">XP Ganho</div>
        <div id="vicXpNum" class="t-lg fw-b t-acc hud-font num mt1">+0 XP</div>
        ${xpNote ? `<div class="t-xxs t-gold">${esc(xpNote)}</div>` : ''}
      </div>
    </div>

    <div class="mt2">
      <div class="row-between t-xxs t-dim">
        <span>Nível <b class="t-acc">${s1.lv}</b> · ${esc(s1.t)}</span>
        <span class="num">${s1.lv >= XM ? 'MAX' : `${Math.round(newPc)}%`}</span>
      </div>
      <div class="bar-track bar-track-lg"><div id="vicXpFill" class="bar-fill" style="width:${startPc.toFixed(1)}%"></div></div>
    </div>

    ${bossHtml}
    ${tugHtml}
    ${extrasHtml}

    <div class="row mt3">
      ${bossAfter && bossAfter.hp === 0 ? `<button class="b btn-sm f1" onclick="closeVicModal(true)">🎁 Ir para a Arena</button>` : ''}
      <button class="${bossAfter && bossAfter.hp === 0 ? 'g' : 'b'} btn-sm f1" onclick="closeVicModal(false)">${rankUp ? '⚡ Ver Despertar de Fase!' : 'Continuar'}</button>
    </div>
  </div>`;

  if (rankUp) {
    _pendingAwaken = { oldFase: fase(s0.lv), newFase: fase(s1.lv), oldRank: s0.t, newRank: s1.t, lv: s1.lv };
  }
  const old = $('#vicModal'); if (old) old.remove();
  document.body.append(o);
  const bigEvent = lvUp || (prs && prs.length) || (nwAch && nwAch.length) || critDmg > 0 || comboDmg > 0 || overtook || (bossBefore && bossAfter && bossBefore.hp > 0 && bossAfter.hp === 0);
  playVictoryFanfare(bigEvent);
  if (typeof bgBurst === 'function') bgBurst(bigEvent ? 26 : 12, bigEvent ? '#ffd166' : P.accentHex);

  requestAnimationFrame(() => setTimeout(() => {
    animateCountUp($('#vicXpNum'), xpGain, '+', ' XP', 620);
    if (bossDmg > 0) animateCountUp($('#vicDmgNum'), bossDmg, '−', ' HP', 640);
    const xf = $('#vicXpFill');
    if (xf) xf.style.width = newPc.toFixed(1) + '%';
    const bfEl = $('#vicBossFill');
    if (bfEl && bossAfter) bfEl.style.width = Math.min(100, Math.max(0, (bossAfter.hp / bossAfter.maxHP) * 100)).toFixed(1) + '%';
    const tfEl = $('#vicTugFill'), tlEl = $('#vicTugLine');
    if (tfEl && tlEl && tugAfter) {
      tfEl.style.width = tugEndPct + '%';
      tlEl.style.left = tugEndPct + '%';
    }
  }, 140));
}

function openDraftGuardModal(otherDrafts, incompleteEx) {
  const old = $('#draftGuardModal'); if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'draftGuardModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');

  if (incompleteEx && incompleteEx.length) {
    o.innerHTML = `<div class="c c-warn modal-box tl col">
      <b class="t-gold">⚠️ Séries incompletas detetadas</b>
      <div class="t-xs t-dim">Os seguintes exercícios têm peso/km preenchido mas faltam as <b>repetições</b> ou <b>minutos</b> (séries sem reps/min não são guardadas):</div>
      <div class="subbox t-xs fw-b">${incompleteEx.map(esc).join(' · ')}</div>
      <div class="col mt1">
        <button class="b btn-sm btn-full" onclick="document.getElementById('draftGuardModal').remove()">✏️ Voltar para completar</button>
        <button class="g btn-sm btn-full" onclick="document.getElementById('draftGuardModal').remove();fin({skipInc:true})">Guardar só as séries completas</button>
      </div>
    </div>`;
    document.body.append(o);
    return;
  }

  const firstOther = otherDrafts[0];
  const curIsRun = day.includes('Corrida') && !firstOther.d.includes('Corrida');
  const mergeTarget = curIsRun ? firstOther.d : day;
  const mergeLabel = curIsRun
    ? `➕ Juntar ${day} ao ${firstOther.d} e guardar tudo junto`
    : `➕ Juntar ${firstOther.d} a ${day} e guardar tudo junto`;

  o.innerHTML = `<div class="c c-warn modal-box tl col">
    <b class="t-gold">⚠️ Tens outro treino preenchido por guardar!</b>
    <div class="t-xs t-dim">Além de <b>${esc(day)}</b>, também tens exercícios preenchidos em:</div>
    <div class="subbox t-xs">
      ${otherDrafts.map(x => `<div>• <b>${esc(x.d)}</b> (${x.validEx.length} ${x.validEx.length === 1 ? 'exercício' : 'exercícios'})</div>`).join('')}
    </div>
    <div class="t-xxs t-dim">Como queres guardar?</div>
    <div class="col mt1">
      ${otherDrafts.length === 1 ? `<button class="b btn-sm btn-full" onclick="document.getElementById('draftGuardModal').remove();finMergeWith('${jsEsc(firstOther.d)}','${jsEsc(mergeTarget)}')">${esc(mergeLabel)}</button>` : ''}
      <button class="${otherDrafts.length === 1 ? 'g' : 'b'} btn-sm btn-full" onclick="document.getElementById('draftGuardModal').remove();finSaveAllDrafts()">💾 Guardar todos os treinos em separado</button>
      <button class="g btn-sm btn-full" onclick="document.getElementById('draftGuardModal').remove();fin({skipOther:true,skipInc:true})">Guardar só ${esc(day)}</button>
      <button class="g btn-xs btn-full" onclick="document.getElementById('draftGuardModal').remove()">Cancelar</button>
    </div>
  </div>`;
  document.body.append(o);
}

function finMergeWith(otherDay, targetDay) {
  const sumCur = getDraftSummary(day);
  const sumOth = getDraftSummary(otherDay);
  const dVal = ($('#dt') && $('#dt').value) || getDayDate(targetDay);
  const mergedEx = (targetDay === otherDay ? sumOth.validEx.concat(sumCur.validEx) : sumCur.validEx.concat(sumOth.validEx));
  if (!mergedEx.length) return toast('Introduz pelo menos uma série com reps.');
  delete draft[day]; delete tmpEx[day]; delete dvByDay[day];
  delete draft[otherDay]; delete tmpEx[otherDay]; delete dvByDay[otherDay];
  day = targetDay;
  cPick = 0; sd();
  commitWorkoutSession(targetDay, dVal, mergedEx, false, null);
}

function finSaveAllDrafts() {
  const daysToSave = [day].concat(getOtherDraftDays(day).map(x => x.d));
  const lastIdx = daysToSave.length - 1;
  daysToSave.forEach((dName, idx) => {
    const sum = getDraftSummary(dName);
    if (!sum.validEx.length) return;
    const dVal = (dName === day && $('#dt') && $('#dt').value) || getDayDate(dName);
    delete draft[dName]; delete tmpEx[dName]; delete dvByDay[dName];
    commitWorkoutSession(dName, dVal, sum.validEx, false, null, idx < lastIdx);
  });
  cPick = 0; sd();
  toast(`💾 ${daysToSave.length} treinos guardados com sucesso!`);
}

function computePrevSessionCmp(saveDay, dVal, curVol, curEx, prevList) {
  const prev = (prevList || []).filter(x => x && x.day === saveDay && x.d <= dVal).pop();
  if (!prev) return null;
  const shortDay = saveDay.includes('Corrida') ? 'última Corrida' : `último ${saveDay}`;
  if (curVol > 0) {
    const prevVol = (prev.ex || []).reduce((a, e) => a + volE(e, swt(prev)), 0);
    if (prevVol > 0) {
      const pct = Math.round(((curVol - prevVol) / prevVol) * 100);
      if (pct > 0) return { txt: `▲ +${pct}% vs ${shortDay}`, cls: 'vic-delta-up' };
      if (pct < 0) return { txt: `▼ ${pct}% vs ${shortDay}`, cls: 'vic-delta-down' };
      return { txt: `= Igual ao ${shortDay}`, cls: 'vic-delta-eq' };
    }
  }
  const curRun = extractRunMetrics(curEx).km;
  const prevRun = extractRunMetrics(prev.ex).km;
  if (curRun > 0 && prevRun > 0) {
    const dk = Math.round((curRun - prevRun) * 100) / 100;
    if (dk > 0) return { txt: `▲ +${fmKm(dk)} km vs ${shortDay}`, cls: 'vic-delta-up' };
    if (dk < 0) return { txt: `▼ −${fmKm(Math.abs(dk))} km vs ${shortDay}`, cls: 'vic-delta-down' };
    return { txt: `= Igual à ${shortDay}`, cls: 'vic-delta-eq' };
  }
  return null;
}

function commitWorkoutSession(saveDay, dVal, ex, isEdit, oldS, silentModal) {
  const s0 = S();
  const isCurWeek = wkn(dnum(dVal)) === wkn(dnum(td()));
  const prevSameDaySnap = !isEdit ? D.ss.slice() : null;
  const bossBefore = (!isEdit && isCurWeek) ? getBossSnapshot(s0) : null;
  const tugBefore = (!isEdit && isCurWeek) ? getTugSnapshot(s0) : null;
  const nowTs = Date.now();
  const ns = {
    _id: (isEdit && oldS && oldS._id) ? oldS._id : ('s_' + nowTs + '_' + Math.random().toString(36).slice(2, 6)),
    d: dVal,
    day: saveDay,
    ex,
    kg: (oldS && oldS.d === dVal && +oldS.kg > 0) ? +oldS.kg : (wAt(dVal) || getLatestWeight() || +D.p.kg || 0),
    _ts: nowTs,
    _evTs: (isEdit && oldS && oldS._evTs) ? oldS._evTs : nowTs
  };
  if (isEdit && oldS && oldS.comboDmg) ns.comboDmg = oldS.comboDmg;
  D.ssDel = D.ssDel || {};
  if (isEdit && editIdx >= 0) {
    if (oldS && !oldS._id && (oldS.d !== dVal || oldS.day !== saveDay)) {
      D.ssDel[oldS.d + '|' + oldS.day] = nowTs;
    }
    D.ss.splice(editIdx, 1);
    editIdx = -1;
    delete D.p.peakXp81;
  }
  delete D.ssDel[ns._id];
  delete D.ssDel[dVal + '|' + saveDay];

  D.ss.push(ns); srt();
  let s1 = S(), g = s1.sx.get(ns);
  if (!g) { save(); R(); return toast('Esse treino já estava registado.'); }

  // Combo de Casal (+10% de dano extra no Boss se o parceiro treinou nas últimas 24h / hoje, só na semana atual)
  let comboDmg = 0;
  if (!isEdit && isCurWeek && checkCoupleCombo(dVal)) {
    comboDmg = Math.max(1, Math.round(g.x * 0.10));
    ns.comboDmg = comboDmg;
    invS();
    s1 = S();
    g = s1.sx.get(ns);
  }

  const nw = chk();
  s1 = S();
  g = s1.sx.get(ns);
  const bossAfter = (!isEdit && isCurWeek) ? getBossSnapshot(s1) : null;
  const tugAfter = (!isEdit && isCurWeek) ? getTugSnapshot(s1) : null;

  if (typeof bgPulse === 'function') bgPulse();
  if (typeof heroPulse === 'function') heroPulse();
  const awakened = stg(s1.lv)[0] > stg(s0.lv)[0];
  if (awakened) face = 'video';
  syncPeakLc(s1); D.lv = s1.lv; save();
  flushCloudNow();
  clearTrainingPresence();

  if (isEdit) {
    duoUpdateEditedWorkout(ns, g, s1, oldS).then(() => duoPoll(true));
    toast(`✏️ Treino e Atividade atualizados! Vol. ${fx(g.v)} kg → +${fx(g.x)} XP`);
    nb(nw);
    R();
  } else {
    duoPushWorkout(ns, g, s1);
    if (awakened && hasCoupleRoom()) {
      sendPartnerPush('⚡ DESPERTAR DE FASE!', `🔥 ${DUO.me} despertou para a Fase ${fase(s1.lv)}/10 (${s1.t} · Nível ${s1.lv})!`);
    }
    R();
    if (silentModal) {
      nb(nw);
      return;
    }
    const bm = bossMult();
    const critDmg = isCurWeek ? Math.round((g.prCrit || 0) * bm) : 0;
    const notes = [];
    if (g.m > 1) notes.push('🔥 Streak +5%');
    if (g.pr) notes.push('🏅 PR +5% · 💥 Crítico +10%');
    const rmRun = extractRunMetrics(ns.ex);
    const isCardioOnly = !(g.v > 0) && rmRun.km > 0;
    const stat1Lbl = isCardioOnly ? 'Distância · Tempo' : 'Volume Total';
    const stat1Val = isCardioOnly
      ? `${fmKm(rmRun.km)} km${rmRun.min > 0 ? ' · ' + fmtMin(rmRun.min) : ''}`
      : `${fx(g.v)} kg`;
    const stat1Cmp = computePrevSessionCmp(saveDay, dVal, g.v, ns.ex, prevSameDaySnap);
    showVictoryModal({
      kind: 'workout',
      title: saveDay,
      sub: fd(dVal),
      stat1Lbl,
      stat1Val,
      stat1Cmp,
      xpGain: g.x,
      xpNote: notes.join(' · '),
      s0, s1,
      bossBefore, bossAfter,
      bossDmg: isCurWeek ? Math.round((g.x + (g.prCrit || 0) + comboDmg) * bm) : 0,
      critDmg,
      comboDmg: isCurWeek ? Math.round(comboDmg * bm) : 0,
      duoRaceTriggered: false,
      tugBefore, tugAfter,
      prs: g.prLifts || [],
      nwAch: nw,
      nwMch: nw.mch || []
    });
  }
}

function fin(opts) {
  opts = opts || {};
  const isEdit = editIdx >= 0 && D.ss[editIdx];
  const oldS = isEdit ? D.ss[editIdx] : null;
  const sum = getDraftSummary(day);
  if (!sum.validEx.length) {
    if (sum.incompleteEx.length) {
      return toast(`⚠️ Faltam as reps/minutos em: ${sum.incompleteEx.join(', ')}`);
    }
    return toast('Introduz pelo menos uma série com reps ou minutos.');
  }
  if (!opts.skipInc && sum.incompleteEx.length) {
    return openDraftGuardModal([], sum.incompleteEx);
  }
  if (!isEdit && !opts.skipOther) {
    const otherDrafts = getOtherDraftDays(day);
    if (otherDrafts.length) {
      return openDraftGuardModal(otherDrafts, []);
    }
  }
  const dVal = ($('#dt') && $('#dt').value) || getDayDate(day);
  delete draft[day]; delete tmpEx[day]; delete dvByDay[day]; cPick = 0; sd(true);
  commitWorkoutSession(day, dVal, sum.validEx, isEdit, oldS, false);
}

/* Histórico */
const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const fmt = (e, z) => { const c = cd(e.n); return c ? c[2](z[0], z[1]) : `${fm(z[0])} kg × ${z[1]}`; };
const csvT = () => 'data;dia;exercicio;peso;reps\n' + D.ss.flatMap(s => s.ex.flatMap(e => e.s.map(([w, r]) => [s.d, s.day, e.n, fmKm(w), isTimeMinEx(e.n) ? fmtMin(r) : r].join(';')))).join('\n');
const jsonT = () => JSON.stringify({ v: 11, p: D.p, ss: D.ss, ssDel: D.ssDel || {}, whDel: D.whDel || {}, races: D.races || [], racesDel: D.racesDel || [], mch: D.mch || {}, mbTitles: D.mbTitles || {}, cx: D.cx, exTypes: D.exTypes || {}, plans: D.plans, pm: D.pm, px: D.px, wh: D.wh, duo: D.duo }, null, 1);

function dlf(n, t, m) {
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([t], { type: m + ';charset=utf-8' }));
    a.download = n; document.body.append(a); a.click(); a.remove();
    D.bk = Date.now(); save(); toast('Ficheiro ' + n + ' gerado');
  } catch (e) { toast('Não deu para descarregar. Usa Dados → Exportar.'); }
}

function hEdit(i) {
  const s = D.ss[i];
  if (!s) return;
  editIdx = i;
  day = dn(s.day);
  dvByDay[day] = s.d;
  tmpEx[day] = [];
  const baseAndCustom = getPlanEx(day).concat((D.cx && D.cx[day]) || []);
  const dr = {};
  (s.ex || []).forEach(e => {
    const match = baseAndCustom.find(x => nz(x) === nz(e.n));
    const keyName = match || e.n;
    if (!match) tmpEx[day].push(keyName);
    dr[keyName] = (e.s || []).map(([w, r]) => {
      const kn = nz(keyName);
      let wOut = w, rOut = r;
      if (kn === 'cooper') { wOut = cooperKm(w); }
      else if (kn === 'series 400m') { const d4 = normSeries400(w, r); wOut = d4.km; rOut = d4.mins; }
      else if (kn === 'sprints 100m' || kn === 'sprints 80m' || kn === 'corrida de 80 m') { const ds = normSprint(w, r); wOut = ds.km; rOut = ds.mins; }
      return [
        wOut ? (isTimeWEx(keyName) ? fmtMinInput(wOut) : String(wOut).replace('.', ',')) : '',
        rOut ? (isTimeMinEx(keyName) ? fmtMinInput(rOut) : String(rOut)) : ''
      ];
    });
    if (!dr[keyName].length) dr[keyName] = [['', '']];
  });
  draft[day] = dr;
  subT = 'log';
  V = 't';
  sd();
  toast(`✏️ A editar ${s.day} (${fd(s.d)})`);
  R();
  scrollTo(0, 0);
}

function cancelEdit() {
  if (editIdx >= 0) {
    delete draft[day];
    delete tmpEx[day];
    delete dvByDay[day];
    editIdx = -1;
    sd();
    toast('Edição cancelada');
    R();
  }
}

function hDel(i, b) {
  if (hdi !== i) { hdi = i; b.textContent = 'Toca outra vez para apagar'; return; }
  const rem = D.ss[i];
  if (rem && rem.d && rem.day) {
    pushAutoBk('Antes de apagar treino (' + rem.day + ')');
    D.ssDel = D.ssDel || {};
    const delTs = Date.now();
    if (rem._id) D.ssDel[rem._id] = delTs;
    else D.ssDel[rem.d + '|' + rem.day] = delTs;
  }
  if (editIdx === i) editIdx = -1;
  else if (editIdx > i) editIdx--;
  D.ss.splice(i, 1); hdi = -1; delete D.p.peakXp81; invS(); const _sd = S(); syncPeakLc(_sd); D.lv = _sd.lv; save();
  flushCloudNow();
  duoDeleteWorkoutEvent(rem).then(() => duoPushWorkout(null, null, S())).then(() => duoPoll(true));
  toast('Treino apagado e Arena sincronizada'); R();
}

function vHist() {
  const s = S(), T = dnum(td());
  const list = D.ss.map((x, i) => [x, i]).filter(([x]) => !hf || x.day === hf).reverse();
  const shown = list.slice(0, histLim);
  const more = list.length - shown.length;
  return `<div class="c">
    <b class="t-acc">📋 Treinos registados</b>
    <div class="t-xs t-dim mt1 num">${D.ss.length} treinos · volume total ${fx(s.vol)} kg${s.lastD ? ` · último ${fd(s.lastD)} (${quando(T - dnum(s.lastD))})` : ''}</div>
    <div class="row mt2 row-wrap">
      <button class="g btn-xs" onclick="dlf('${P.exportPrefix}.csv',csvT(),'text/csv')">⬇ CSV</button>
      <button class="g btn-xs" onclick="dlf('${P.exportPrefix}.json',jsonT(),'application/json')">⬇ JSON</button>
    </div>
  </div>
  <div class="g3">${['', ...getDays()].map(d => `<button onclick="hf='${jsEsc(d)}';histLim=35;R()" class="day-btn trunc ${d.includes('Corrida') ? 'day-btn-wide' : ''} ${d === hf ? 'b' : 'g'}">${esc(d) || 'Todos'}</button>`).join('')}</div>` +
  (shown.length ? shown.map(([x, i]) => {
    const q = s.sx.get(x), v = q ? q.v : x.ex.reduce((a, e) => a + volE(e, swt(x)), 0);
    return `<details class="c">
      <summary>
        <div class="row-between">
          <span><b class="t-acc">${esc(x.day)}</b> <span class="t-xs t-dim">· ${fd(x.d)} (${WD[new Date(x.d + 'T12:00').getDay()] || ''})</span></span>
          <span class="t-xs t-soft num">${q ? `+${fx(q.x)} XP` : ''}</span>
        </div>
        <div class="t-xxs t-mut mt1 num">${x.ex.length} exercícios · ${fx(v)} kg</div>
      </summary>
      ${x.ex.map(e => `<div class="mt2 t-xs"><b>${esc(e.n)}</b><div class="t-dim">${e.s.map(z => esc(fmt(e, z))).join(' · ')}</div></div>`).join('')}
      <div class="g2 mt3">
        <button class="g btn-sm" onclick="hEdit(${i})">✏️ Editar treino</button>
        <button class="g btn-sm btn-danger" onclick="hDel(${i},this)">🗑️ Apagar</button>
      </div>
    </details>`;
  }).join('') + (more > 0 ? `<button class="g btn-sm btn-full" onclick="histLim+=40;R()">⬇ Mostrar mais treinos (${more} restantes)</button>` : '') : '<div class="c t-xs t-mut">Sem treinos registados neste filtro.</div>');
}

/* ===== SECÇÃO 4: PROGRESSO (EVOLUÇÃO + RESUMO + PROVAS + CONQUISTAS) ===== */
function vProgresso() {
  const tabs = [
    ['ev', '📈 Evolução'],
    ['rc', '🏅 Provas'],
    ['res', '📅 Resumo']
  ];
  if (P.hasProvas) tabs.push(['pv', '🎯 300%']);
  tabs.push(['ach', '🏆 Conquistas']);

  const bar = `<div class="subtabs">${tabs.map(([k, lbl]) => `<button class="subtab ${subP === k ? 'on' : ''}" onclick="subP='${k}';R()">${lbl}</button>`).join('')}</div>`;
  if (subP === 'pv' && !P.hasProvas) subP = 'ev';
  const body = subP === 'rc' ? vRaces() : subP === 'res' ? vR() : subP === 'pv' ? vP() : subP === 'ach' ? vC() : (vG0() + vEv());
  return bar + body;
}

/* ===== PROVAS OFICIAIS DE CORRIDA (PRÓXIMAS PROVAS + MURAL DE MEDALHAS) ===== */
const myAppUrl = () => location.href.split('#')[0].split('?')[0];

function sendScheduledPush(toId, title, body, sendAfterISO, targetUrl) {
  if (!PUSH_WORKER_URL || !body || !toId || !sendAfterISO) return Promise.resolve(false);
  return fetch(PUSH_WORKER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to: toId,
      title: title || '🏁 GYM RPG · Dia de Prova!',
      body,
      url: targetUrl || myAppUrl(),
      send_after: sendAfterISO
    })
  }).then(r => r.ok).catch(() => false);
}

// Agenda notificação OneSignal para as 08:30 da manhã do dia da prova (janela máx. 29 dias do OneSignal)
async function scheduleRacePush(r, alsoForPartner) {
  if (!r || !r.d || +r.sec > 0) return false;
  const target = new Date(r.d + 'T08:30:00');
  const diffMs = target.getTime() - Date.now();
  // OneSignal aceita send_after até 30 dias no futuro; se for hoje depois das 08:30, não agenda passado
  if (!(diffMs > 60000 && diffMs <= 29 * 86400000)) return false;

  const iso = target.toISOString();
  const title = `🏁 Dia de Prova: ${r.name}!`;
  const body = `Boa sorte nos ${fm(r.km)} km! Quando cruzares a meta, abre a app para registar o tempo oficial e atacar o Boss! 🏅`;

  let changed = false;
  if (!r.pushScheduled) {
    const ok = await sendScheduledPush(myPushId(), title, body, iso, myAppUrl());
    if (ok) { r.pushScheduled = true; changed = true; }
  }
  const pPushId = partnerPushId();
  if (alsoForPartner && r.together && pPushId && !r.partnerPushScheduled) {
    const okP = await sendScheduledPush(pPushId, title, body, iso, P.isFriendsApp ? myAppUrl() : (PARTNER_URL || undefined));
    if (okP) { r.partnerPushScheduled = true; changed = true; }
  }
  return changed;
}

async function checkPendingRacePushes() {
  if (!Array.isArray(D.races) || !D.races.length) return;
  let anyChanged = false;
  for (const r of D.races) {
    if (!r || +r.sec > 0 || r.pushScheduled) continue;
    const ok = await scheduleRacePush(r, false);
    if (ok) anyChanged = true;
  }
  if (anyChanged) save();
}

function raceCountdownTxt(dStr) {
  const diff = dnum(dStr) - dnum(td());
  if (diff > 1) return `⏳ Faltam ${diff} dias`;
  if (diff === 1) return '🔥 É AMANHÃ!';
  if (diff === 0) return '🏁 É HOJE!';
  return '⏱️ Regista o tempo!';
}

function raceDayBanner(s) {
  const due = (s && s.racesMeta && s.racesMeta.due) || [];
  if (!due.length) return '';
  const todayStr = td();
  return due.map(r => {
    const isToday = r.d === todayStr;
    return `<div class="c c-warn col">
      <div class="row-between">
        <b class="t-gold">${isToday ? '🏁 Hoje é Dia de Prova!' : '🏅 Prova Oficial por Concluir'}</b>
        <span class="chip chip-warn">${fd(r.d)}</span>
      </div>
      <div class="t-xs"><b>${esc(r.name)}</b> · ${fm(r.km)} km (${esc(r.type)})${r.together ? ' · 💞 Juntos' : ''}</div>
      <div class="t-xxs t-dim">${isToday ? 'Boa corrida! Quando acabares, coloca aqui o teu tempo oficial para ganhar a medalha, XP e atacar o Boss.' : 'Já passaste a meta? Regista o teu tempo oficial para transformar esta inscrição em medalha.'}</div>
      <button class="b btn-sm btn-full" onclick="openRaceFinishModal('${esc(r.id)}')">⏱️ Registar Tempo Oficial</button>
    </div>`;
  }).join('');
}

function openRaceFinishModal(id) {
  const r = (D.races || []).find(x => x.id === id);
  if (!r) return;
  const o = document.createElement('div');
  o.id = 'raceFinModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="c c-hi modal-box tl col">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-gold fw-b">🏅 Concluir Prova Oficial</div>
        <div class="t-lg fw-b hud-font">${esc(r.name)}</div>
        <div class="t-xxs t-dim">${fd(r.d)} · ${fm(r.km)} km · ${esc(r.type)}</div>
      </div>
      <div style="font-size:30px">🏁</div>
    </div>
    <label class="t-xs t-dim mt1">Tempo oficial (mm:ss ou h:mm:ss)
      <input id="rcFinTime" class="i mt1" inputmode="decimal" placeholder="Ex: 4830 ou 14520" oninput="normTimeInp(this,event)" onkeydown="if(event.key==='Enter')raceFinishSubmit('${esc(r.id)}')">
    </label>
    <label class="row t-xs t-dim" style="cursor:pointer">
      <input id="rcFinTog" type="checkbox" ${r.together ? 'checked' : ''} style="accent-color:var(--accent);width:16px;height:16px">
      <span>💞 <b>Corremos juntos</b> nesta prova</span>
    </label>
    <div class="row mt2">
      <button class="g btn-sm f1" onclick="document.getElementById('raceFinModal').remove()">Cancelar</button>
      <button class="b btn-sm f1" onclick="raceFinishSubmit('${esc(r.id)}')">🏅 Guardar Medalha</button>
    </div>
  </div>`;
  const old = $('#raceFinModal'); if (old) old.remove();
  document.body.append(o);
  setTimeout(() => { const inp = $('#rcFinTime'); if (inp) inp.focus(); }, 60);
}

function finalizeCompletedRace(rObj, s0, bossBefore, wasAlreadyCompleted) {
  const isCurWeek = wkn(dnum(rObj.d)) === wkn(dnum(td()));
  invS();
  let s1 = S();
  let rInfo = s1.racesMeta.map.get(rObj);
  let comboDmg = 0;

  if (!wasAlreadyCompleted && isCurWeek && rInfo && checkCoupleCombo(rObj.d)) {
    comboDmg = Math.max(1, Math.round(rInfo.baseBossDmg * 0.10));
    rObj.comboDmg = comboDmg;
    invS();
  }

  const nw = chk();
  s1 = S();
  rInfo = s1.racesMeta.map.get(rObj);
  const bossAfter = (!wasAlreadyCompleted && isCurWeek) ? getBossSnapshot(s1) : null;
  const duoRaceTriggered = !!(isCurWeek && bossBefore && bossAfter && !bossBefore.bothRaced && bossAfter.bothRaced);

  if (typeof bgPulse === 'function') bgPulse();
  if (typeof heroPulse === 'function') heroPulse();
  const rAwakened = stg(s1.lv)[0] > stg(s0.lv)[0];
  if (rAwakened) {
    face = 'video';
    if (hasCoupleRoom()) sendPartnerPush('⚡ DESPERTAR DE FASE!', `🔥 ${DUO.me} despertou para a Fase ${fase(s1.lv)}/10 (${s1.t} · Nível ${s1.lv})!`);
  }
  syncPeakLc(s1);
  D.lv = s1.lv;
  save();
  flushCloudNow();

  if (wasAlreadyCompleted) {
    duoPushWorkout(null, null, s1).then(() => duoPoll(true));
    toast(`🏅 Prova "${rObj.name}" atualizada!`);
    nb(nw);
    R();
    return;
  }

  const totalBossHit = isCurWeek ? ((rInfo ? rInfo.bossDmg : 0) + (duoRaceTriggered ? 500 : 0)) : 0;
  const evText = isCurWeek
    ? `🏅 ${DUO.me} completou a prova oficial "${rObj.name}" (${fm(rObj.km)} km em ${fmtRaceTime(rObj.sec)} · ${fmtPace(rObj.km, rObj.sec)}) e desferiu −${fx(totalBossHit)} HP no Boss!${rInfo && rInfo.isNewPR ? ' 👑 PR OFICIAL!' : ''}${duoRaceTriggered ? ' 🔥 BÓNUS DUPLA (+500 HP)!' : ''}`
    : `🏅 ${DUO.me} registou a prova oficial "${rObj.name}" (${fd(rObj.d)} · ${fm(rObj.km)} km em ${fmtRaceTime(rObj.sec)} · ${fmtPace(rObj.km, rObj.sec)})${rInfo && rInfo.isNewPR ? ' 👑 PR OFICIAL!' : ''}!`;

  duoPushWorkout(null, null, s1, {
    type: 'race', who: DUO.me, d: rObj.d, day: rObj.name, km: rObj.km, min: Math.round(rObj.sec / 60),
    xp: rInfo ? rInfo.xp : 0, text: evText, ts: Date.now()
  }, isCurWeek);

  R();
  const notes = ['×1,4 Competição'];
  if (rObj.type !== 'Estrada') notes.push(`${rObj.type} +15%`);
  if (rInfo && rInfo.isNewPR) notes.push('🏅 PR +15%');
  showVictoryModal({
    kind: 'race',
    title: rObj.name,
    sub: `${fd(rObj.d)} · ${rObj.type}${rObj.together ? ' · 💞 Corremos juntos' : ''}`,
    stat1Lbl: 'Tempo · Ritmo',
    stat1Val: `${fmtRaceTime(rObj.sec)} · ${fmtPace(rObj.km, rObj.sec)}`,
    xpGain: rInfo ? rInfo.xp : 0,
    xpNote: notes.join(' · '),
    s0, s1,
    bossBefore: isCurWeek ? bossBefore : null,
    bossAfter: isCurWeek ? bossAfter : null,
    bossDmg: totalBossHit,
    comboDmg,
    duoRaceTriggered,
    prs: (rInfo && rInfo.isNewPR) ? [`Recorde Oficial ${rInfo.cat.toUpperCase()}: ${fmtRaceTime(rObj.sec)}`] : [],
    nwAch: nw,
    nwMch: nw.mch || []
  });
}

function raceFinishSubmit(id) {
  const r = (D.races || []).find(x => x.id === id);
  if (!r) return;
  const sec = parseRaceTime($('#rcFinTime')?.value || '');
  if (!(sec >= 60)) return toast('Indica o tempo oficial (ex.: 48:30 ou 1:45:20).');
  const together = !!($('#rcFinTog')?.checked);
  const s0 = S();
  const bossBefore = getBossSnapshot(s0);
  r.sec = sec;
  r.together = together;
  r._ts = Date.now();
  const modal = $('#raceFinModal'); if (modal) modal.remove();
  finalizeCompletedRace(r, s0, bossBefore, false);
}

function raceFillDist(km) {
  const el = $('#rcKm');
  if (el) el.value = fm(km);
}

function raceEdit(id) {
  raceEditId = id;
  R();
  scrollTo(0, 0);
}

function raceCancelEdit() {
  raceEditId = '';
  R();
}

function raceDel(id) {
  if (!confirm('Apagar esta prova oficial?')) return;
  const target = (D.races || []).find(r => r.id === id);
  D.races = (D.races || []).filter(r => r.id !== id);
  D.racesDel = Array.isArray(D.racesDel) ? D.racesDel : [];
  if (id && !D.racesDel.includes(id)) D.racesDel.push(id);
  if (raceEditId === id) raceEditId = '';
  if (target && !(+target.sec > 0) && target.together && hasCoupleRoom()) {
    fetch(`${DUO.url}/rooms/${DUO.room}/upcomingRaces/${encodeURIComponent(id)}.json`, { method: 'DELETE' }).catch(() => {});
  }
  delete D.p.peakXp81;
  invS();
  const _sr = S();
  syncPeakLc(_sr);
  D.lv = _sr.lv;
  save();
  flushCloudNow();
  duoPushWorkout(null, null, S()).then(() => duoPoll(true));
  toast('Prova removida e Arena sincronizada');
  R();
}

async function raceSave() {
  const name = ($('#rcName')?.value || '').trim();
  const d = ($('#rcDate')?.value || td()).trim();
  const type = ($('#rcType')?.value || 'Estrada').trim();
  const km = pn($('#rcKm')?.value || '');
  const rawTime = ($('#rcTime')?.value || '').trim();
  const sec = rawTime ? parseRaceTime(rawTime) : 0;
  const together = !!($('#rcTog')?.checked);

  if (!name) return toast('Indica o nome da prova oficial!');
  if (!(km > 0 && km <= 250)) return toast('Verifica a distância em km.');
  if (rawTime && !(sec >= 60)) return toast('Formato de tempo inválido (usa mm:ss ou h:mm:ss, ou deixa vazio para agendar).');
  if (d > td() && sec > 0) return toast('Para provas futuras deixa o tempo vazio para agendar!');

  D.races = Array.isArray(D.races) ? D.races : [];
  const isEdit = !!raceEditId && D.races.some(r => r.id === raceEditId);
  const oldR = isEdit ? D.races.find(r => r.id === raceEditId) : null;
  const wasCompleted = !!(oldR && +oldR.sec > 0);
  const s0 = S();
  const bossBefore = !wasCompleted ? getBossSnapshot(s0) : null;

  const dateChanged = !!(oldR && oldR.d !== d);
  const rObj = {
    id: isEdit ? raceEditId : ('r_' + Date.now()),
    d, name, type,
    km: Math.round(km * 100) / 100,
    sec,
    together,
    comboDmg: isEdit && oldR ? (+oldR.comboDmg || 0) : 0,
    pushScheduled: (isEdit && oldR && !dateChanged) ? !!oldR.pushScheduled : false,
    partnerPushScheduled: (isEdit && oldR && !dateChanged) ? !!oldR.partnerPushScheduled : false,
    _ts: Date.now()
  };

  if (isEdit) {
    D.races = D.races.map(x => x.id === raceEditId ? rObj : x);
    raceEditId = '';
  } else {
    D.races.push(rObj);
  }

  // Modo Agendamento (sem tempo)
  if (!sec) {
    await scheduleRacePush(rObj, true);
    if (together && hasCoupleRoom()) {
      try {
        await fetch(`${DUO.url}/rooms/${DUO.room}/upcomingRaces/${encodeURIComponent(rObj.id)}.json`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: rObj.id, name: rObj.name, d: rObj.d, km: rObj.km, type: rObj.type,
            together: true, createdBy: DUO.me || P.defaultName,
            partnerPushScheduled: !!rObj.partnerPushScheduled, ts: Date.now()
          })
        });
        bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
        if (!isEdit) {
          sendPartnerPush('📅 Nova Prova Agendada!', `🏅 ${DUO.me} agendou "${rObj.name}" (${fm(rObj.km)} km · ${fd(rObj.d)}) para os dois!`);
        }
      } catch (e) {}
    }
    invS(); save(); flushCloudNow(); R();
    const daysLeft = dnum(rObj.d) - dnum(td());
    const pushMsg = rObj.pushScheduled ? ' 🔔 Notificação OneSignal agendada para o dia da prova!' : (daysLeft > 29 ? ' 🔔 Notificação será agendada automaticamente a 29 dias da prova.' : '');
    toast(`📅 Prova "${rObj.name}" agendada!${pushMsg}`);
    return;
  }

  // Modo Concluído (com tempo oficial)
  finalizeCompletedRace(rObj, s0, bossBefore, wasCompleted);
}

function vRaces() {
  const s = S(), rmMeta = s.racesMeta, prs = rmMeta.prs;
  const editing = raceEditId ? (D.races || []).find(x => x.id === raceEditId) : null;
  const catTiles = [['5k', '5 km'], ['10k', '10 km'], ['15k', '15 km'], ['21k', '21,1 km']];
  const revList = rmMeta.list.slice().reverse();
  const upList = rmMeta.upcoming || [];
  const todayStr = td();

  return `<div class="c c-hi">
    <div class="row-between mb2">
      <b class="t-gold">🏅 Quadro de Recordes Oficiais</b>
      <span class="chip">${rmMeta.count} ${rmMeta.count === 1 ? 'medalha' : 'medalhas'}</span>
    </div>
    <div class="g4 tc">
      ${catTiles.map(([k, lbl]) => {
        const pr = prs[k];
        return `<div class="subbox" style="padding:7px 4px">
          <div class="t-xxs upper t-dim">${lbl}</div>
          <div class="t-sm fw-b t-acc hud-font num mt1">${pr ? fmtRaceTime(pr.sec) : '—'}</div>
          <div class="t-xxs t-mut">${pr ? fmtPace(pr.km, pr.sec) : 'Sem registo'}</div>
        </div>`;
      }).join('')}
    </div>
    <div class="t-xxs t-dim mt2">⚡ Provas oficiais dão <b>×1,4 XP + bónus de distância</b>, causam <b>1,5× de dano direto ao Boss</b> na semana da prova e <b>+500 HP extra</b> se ambos correrem na mesma semana.</div>
  </div>

  ${upList.length ? `<div class="col">
    <div class="row-between"><b class="t-acc">📅 Próximas Provas (${upList.length})</b><span class="t-xxs t-mut">Contagem decrescente</span></div>
    ${upList.map(r => {
      const isDue = r.d <= todayStr;
      const typeIco = r.type === 'Trail' ? '⛰️' : r.type === 'Obstáculos' ? '🧱' : '🏃';
      const daysLeft = dnum(r.d) - dnum(todayStr);
      const pushBadge = r.pushScheduled
        ? '<span class="race-tag" style="color:var(--accent-soft)">🔔 Push agendado</span>'
        : (daysLeft > 29 ? '<span class="race-tag">⏳ Push ativa a 29d</span>' : '');
      return `<div class="race-up-card ${isDue ? 'race-up-due' : ''}">
        <div class="row-between">
          <b class="hud-font trunc">${esc(r.name)}</b>
          <span class="race-countdown">${raceCountdownTxt(r.d)}</span>
        </div>
        <div class="row row-wrap" style="gap:5px">
          <span class="race-tag">📅 ${fd(r.d)}</span>
          <span class="race-tag">${typeIco} ${esc(r.type)}</span>
          <span class="race-tag num"><b>${fm(r.km)} km</b></span>
          ${r.together ? '<span class="race-tag race-tag-duo">💞 Juntos</span>' : ''}
          ${pushBadge}
        </div>
        <div class="row mt1">
          <button class="${isDue ? 'b' : 'g'} btn-xs f1" onclick="openRaceFinishModal('${esc(r.id)}')">⏱️ Concluir &amp; Registar Tempo</button>
          <button class="g btn-xs btn-sq" onclick="raceEdit('${esc(r.id)}')" title="Editar">✏️</button>
          <button class="g btn-xs btn-sq btn-danger" onclick="raceDel('${esc(r.id)}')" title="Apagar">✕</button>
        </div>
      </div>`;
    }).join('')}
  </div>` : ''}

  <div class="c col">
    <div class="row-between">
      <b class="t-acc">${editing ? '✏️ Editar Prova Oficial' : '➕ Agendar ou Registar Prova Oficial'}</b>
      ${editing ? `<button class="g btn-xs" onclick="raceCancelEdit()">Cancelar</button>` : ''}
    </div>
    <input id="rcName" class="i i-sm" placeholder="Nome da prova (ex: São Silvestre, Meia de Lisboa)" value="${editing ? esc(editing.name) : ''}">
    <div class="g2">
      <label class="t-xxs t-dim">Data da prova<input id="rcDate" type="date" class="i i-sm mt1" value="${editing ? editing.d : td()}"></label>
      <label class="t-xxs t-dim">Tipo
        <select id="rcType" class="i i-sm mt1">
          ${['Estrada', 'Trail', 'Obstáculos'].map(t => `<option value="${t}" ${editing && editing.type === t ? 'selected' : ''}>${t}</option>`).join('')}
        </select>
      </label>
    </div>
    <div class="g2">
      <label class="t-xxs t-dim">Distância (km)<input id="rcKm" class="i i-sm mt1" inputmode="decimal" placeholder="10" value="${editing ? fm(editing.km) : ''}"></label>
      <label class="t-xxs t-dim">Tempo oficial (vazio = agendar)<input id="rcTime" class="i i-sm mt1" inputmode="decimal" placeholder="4830 ou 14520" oninput="normTimeInp(this,event)" value="${editing && +editing.sec > 0 ? fmtRaceTime(editing.sec) : ''}"></label>
    </div>
    <div class="row row-wrap" style="gap:5px">
      ${[5, 10, 15, 21.1].map(k => `<button class="g btn-xs" onclick="raceFillDist(${k})">${fm(k)} km</button>`).join('')}
    </div>
    <label class="row t-xs t-dim" style="cursor:pointer">
      <input id="rcTog" type="checkbox" ${editing && editing.together ? 'checked' : ''} style="accent-color:var(--accent);width:16px;height:16px">
      <span>💞 <b>Vamos / Corremos juntos</b> (partilha automaticamente com o parceiro)</span>
    </label>
    <button class="b btn-sm btn-full" onclick="raceSave()">${editing ? '💾 Atualizar Prova' : '📅 Agendar / 🏅 Guardar Prova'}</button>
  </div>

  <div class="col">
    ${revList.length ? `<div class="row-between"><b class="t-gold">🏆 Mural de Medalhas (${revList.length})</b></div>` + revList.map(r => {
      const info = rmMeta.map.get(r) || {};
      const typeIco = r.type === 'Trail' ? '⛰️' : r.type === 'Obstáculos' ? '🧱' : '🏃';
      return `<div class="race-card ${info.isBest ? 'race-pr' : ''}">
        <div class="race-medal">${info.isBest ? '🏆' : '🏅'}</div>
        <div class="f1" style="min-width:0">
          <div class="row-between">
            <b class="hud-font trunc">${esc(r.name)}</b>
            <span class="t-xxs t-mut shrink0">${fd(r.d)}</span>
          </div>
          <div class="row row-wrap mt1" style="gap:5px">
            <span class="race-tag">${typeIco} ${esc(r.type)}</span>
            <span class="race-tag num"><b>${fm(r.km)} km</b> · ${fmtRaceTime(r.sec)} · ${info.pace || '—'}</span>
            ${info.isBest ? `<span class="race-tag race-tag-pr">🏅 PR OFICIAL</span>` : ''}
            ${r.together ? `<span class="race-tag race-tag-duo">💞 Juntos</span>` : ''}
          </div>
          <div class="row-between mt2">
            <span class="t-xxs t-soft num">+${fx(info.xp || 0)} XP · ⚔️ −${fx(info.bossDmg || 0)} HP no Boss</span>
            <div class="row" style="gap:4px">
              <button class="g btn-xs btn-sq" style="padding:3px 7px" onclick="raceEdit('${esc(r.id)}')">✏️</button>
              <button class="g btn-xs btn-sq btn-danger" style="padding:3px 7px" onclick="raceDel('${esc(r.id)}')">✕</button>
            </div>
          </div>
        </div>
      </div>`;
    }).join('') : `<div class="c t-xs t-mut tc">Ainda sem medalhas concluídas. Agenda a próxima prova acima ou regista uma prova já feita com o tempo oficial!</div>`}
  </div>`;
}

function getAllExercises() {
  const map = new Map();
  const add = n => { const k = nz(n); if (k && !map.has(k)) map.set(k, n); };
  Object.values(getPlanMap()).flat().forEach(add);
  Object.values(D.cx || {}).flat().forEach(add);
  D.ss.forEach(s => (s.ex || []).forEach(e => add(e.n)));
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'pt-PT'));
}

function vG0() {
  const allEx = getAllExercises();
  if (exChart !== '__MAIN__' && !allEx.some(x => nz(x) === nz(exChart))) exChart = '__MAIN__';
  return `<div class="g3">${[[90, '3 meses'], [365, '1 ano'], [0, 'Tudo']].map(([r, n]) => `<button class="day-btn ${rng === r ? 'b' : 'g'}" onclick="rng=${r};R()">${n}</button>`).join('')}</div>
  <div class="c">
    <div class="row-between mb2 row-wrap">
      <b class="t-xs t-acc">📈 Evolução por exercício</b>
      <select id="exChartSel" class="i i-sm" style="max-width:240px" onchange="exChart=this.value;R()">
        <option value="__MAIN__" ${exChart === '__MAIN__' ? 'selected' : ''}>${P.customPlans ? '⭐ 4 Exercícios do Herói (1RM)' : '⭐ 4 Levantamentos Principais (1RM)'}</option>
        <optgroup label="Exercícios individuais">
          ${allEx.map(n => `<option value="${esc(n)}" ${nz(exChart) === nz(n) ? 'selected' : ''}>${esc(n)}</option>`).join('')}
        </optgroup>
      </select>
    </div>
    <div id="exChartSub" class="t-xxs t-dim mb2">${exChart === '__MAIN__' ? 'Curva de 1RM estimado por sessão (kg)' : ''}</div>
    <div class="chart-box">${D.ss.length ? '<canvas id="cv"></canvas>' : '<p class="t-mut t-xs">Guarda treinos ou importa o histórico para ver a evolução.</p>'}</div>
  </div>`;
}

let _chartJsProm = null;
function ensureChartJs() {
  if (window.Chart) return Promise.resolve(true);
  if (_chartJsProm) return _chartJsProm;
  _chartJsProm = new Promise(resolve => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js';
    s.async = true;
    s.onload = () => resolve(true);
    s.onerror = () => { _chartJsProm = null; resolve(false); };
    document.head.appendChild(s);
  });
  return _chartJsProm;
}

function dc() {
  const cv = $('#cv'), sub = $('#exChartSub');
  if (!cv) return;
  if (!window.Chart) {
    if (sub) sub.textContent = '⏳ A carregar gráfico…';
    ensureChartJs().then(ok => {
      if (V === 'p' && subP === 'ev' && $('#cv')) {
        if (ok) dc();
        else $('#cv').outerHTML = '<p class="t-mut t-xs">Não foi possível carregar o gráfico (offline).</p>';
      }
    });
    return;
  }
  const ax = { ticks: { color: '#a1a1aa', maxTicksLimit: 6 }, grid: { color: 'rgba(255,255,255,.08)' } };
  const cutoff = rng ? Date.now() - rng * 864e5 : 0;

  if (exChart === '__MAIN__') {
    const s = S(), col = [P.accentHex, '#a855f7', '#f5d90a', '#ff6bd6'];
    if (P.customPlans) {
      const picks = getHeroLiftsList();
      const series = picks.map(name => {
        const z = nz(name), mkKey = mk(name), byD = {};
        D.ss.forEach(sess => {
          if (rng && Date.parse(sess.d) < cutoff) return;
          (sess.ex || []).forEach(e => {
            if (cd(e.n)) return;
            if (nz(e.n) === z || (mkKey && mk(e.n) === mkKey)) {
              const best = Math.max(...(e.s || []).map(([w, r]) => (+w > 0 && +r >= 1) ? rm(+w, +r) : 0));
              if (best > 0) byD[sess.d] = Math.max(byD[sess.d] || 0, best);
            }
          });
        });
        return { name, byD };
      });
      const ds = [...new Set(series.flatMap(x => Object.keys(x.byD)))].sort();
      ch = new Chart(cv, {
        type: 'line',
        data: {
          labels: ds.map(fd),
          datasets: series.map((x, i) => ({
            label: x.name, data: ds.map(d => x.byD[d] ? +x.byD[d].toFixed(1) : null),
            borderColor: col[i % col.length], backgroundColor: col[i % col.length], tension: 0.3, spanGaps: true, pointRadius: 3
          }))
        },
        options: { responsive: true, maintainAspectRatio: false, scales: { x: ax, y: ax }, plugins: { legend: { labels: { color: '#e4e4e7' } } } }
      });
      return;
    }
    let ds = [...new Set(Object.values(s.h).flatMap(o => Object.keys(o)))].sort();
    if (rng) ds = ds.filter(d => Date.parse(d) >= cutoff);
    ch = new Chart(cv, {
      type: 'line',
      data: {
        labels: ds.map(fd),
        datasets: Object.keys(L).map((k, i) => ({
          label: L[k], data: ds.map(d => s.h[k][d] ? +s.h[k][d].toFixed(1) : null),
          borderColor: col[i], backgroundColor: col[i], tension: 0.3, spanGaps: true, pointRadius: 3
        }))
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { x: ax, y: ax }, plugins: { legend: { labels: { color: '#e4e4e7' } } } }
    });
    return;
  }

  const target = nz(exChart), c = cd(exChart), isBW = c === BW, isCar = car(exChart);
  const byDate = {};
  D.ss.forEach(s => {
    if (rng && Date.parse(s.d) < cutoff) return;
    (s.ex || []).forEach(e => {
      if (nz(e.n) !== target || !(e.s || []).length) return;
      const prev = byDate[s.d] || { p1: null, p2: null };
      if (!c) {
        const best1rm = Math.max(...e.s.map(([w, r]) => w > 0 && r > 0 ? rm(w, r) : 0));
        const maxW = Math.max(...e.s.map(([w]) => +w || 0));
        if (best1rm > 0) prev.p1 = Math.max(prev.p1 ?? 0, +best1rm.toFixed(1));
        if (maxW > 0) prev.p2 = Math.max(prev.p2 ?? 0, +maxW.toFixed(1));
      } else if (isBW) {
        const maxR = Math.max(...e.s.map(([, r]) => +r || 0));
        const maxW = Math.max(...e.s.map(([w]) => +w || 0));
        if (maxR > 0) prev.p1 = Math.max(prev.p1 ?? 0, maxR);
        if (maxW > 0) prev.p2 = Math.max(prev.p2 ?? 0, +maxW.toFixed(1));
      } else {
        let v = 0;
        if (target === 'corrida' || target === 'corrida continua' || target === 'marcha') {
          v = e.s.reduce((a, [w]) => a + (+w || 0), 0);
        } else if (target === 'cooper') {
          v = Math.max(...e.s.map(([w]) => cooperKm(w)));
        } else if (target === 'box jump') {
          v = Math.max(...e.s.map(([w]) => +w || 0));
        } else if (target === 'salto comprimento') {
          v = Math.max(...e.s.map(([w]) => (+w > 20 ? +w / 100 : +w || 0)));
        } else if (target === 'sprints 100m' || target === 'sprints 80m' || target === 'corrida de 80 m') {
          const vals = e.s.map(([w, r]) => normSprint(w, r).secPer100).filter(x => x > 0);
          v = vals.length ? Math.min(...vals) : 0;
        } else if (target === 'series 400m') {
          const vals = e.s.map(([w, r]) => normSeries400(w, r).secPer400).filter(x => x > 0);
          v = vals.length ? Math.min(...vals) : 0;
        } else if (target === 'prancha' || target === 'prancha/abdu' || target === 'saltar corda' || (D.exTypes && D.exTypes[target] === 'sec')) {
          v = Math.max(...e.s.map(([, r]) => +r || 0));
        } else if ((D.exTypes && D.exTypes[target] === 'dist') || ((target === 'esteira' || target === 'passadeira') && e.s.some(([w]) => +w > 0))) {
          v = e.s.reduce((a, [w]) => a + (+w || 0), 0);
        } else {
          v = e.s.reduce((a, [, r]) => a + (+r || 0), 0);
        }
        if (v > 0) {
          const lowerBetter = (target === 'sprints 100m' || target === 'sprints 80m' || target === 'corrida de 80 m' || target === 'series 400m');
          prev.p1 = prev.p1 == null ? +v.toFixed(2) : (lowerBetter ? Math.min(prev.p1, +v.toFixed(2)) : Math.max(prev.p1, +v.toFixed(2)));
        }
      }
      if (prev.p1 != null) byDate[s.d] = prev;
    });
  });

  const ds = Object.keys(byDate).sort();
  if (!ds.length) {
    if (sub) sub.innerHTML = `<span class="t-mut">Sem registos de <b>${esc(exChart)}</b> neste período.</span>`;
    return;
  }

  let lbl1 = '1RM estimado (kg)', lbl2 = 'Carga máx. (kg)', unit = 'kg';
  const isSprintChart = (target === 'sprints 100m' || target === 'sprints 80m' || target === 'corrida de 80 m');
  const is400Chart = (target === 'series 400m');
  const lowerBetter = (isSprintChart || is400Chart);
  if (isBW) { lbl1 = 'Máx. reps/série'; lbl2 = 'Lastro (kg)'; unit = 'reps'; }
  else if (isCar) {
    lbl2 = '';
    if (target === 'corrida' || target === 'corrida continua' || target === 'marcha' || target === 'cooper' || (D.exTypes && D.exTypes[target] === 'dist')) { lbl1 = 'Distância (km)'; unit = 'km'; }
    else if (target === 'box jump') { lbl1 = 'Altura (cm)'; unit = 'cm'; }
    else if (target === 'salto comprimento') { lbl1 = 'Distância (m)'; unit = 'm'; }
    else if (isSprintChart) { lbl1 = 'Tempo / 0,1 km (mm:ss)'; unit = 'mm:ss'; }
    else if (is400Chart) { lbl1 = 'Tempo / 0,4 km (mm:ss)'; unit = 'mm:ss'; }
    else if (target === 'prancha' || target === 'prancha/abdu' || (D.exTypes && D.exTypes[target] === 'sec')) { lbl1 = 'Tempo (s)'; unit = 's'; }
    else if (target === 'saltar corda') { lbl1 = 'Saltos'; unit = 'saltos'; }
    else if ((target === 'esteira' || target === 'passadeira') && ds.some(d => byDate[d].p1 < 25)) { lbl1 = 'Distância / Tempo'; unit = ''; }
    else { lbl1 = 'Duração (mm:ss)'; unit = 'min:ss'; }
  }

  const vals1 = ds.map(d => byDate[d].p1);
  const bestVal = lowerBetter ? Math.min(...vals1) : Math.max(...vals1);
  const lastVal = vals1[vals1.length - 1];
  const fmtChartVal = v => unit === 'mm:ss' ? ft(v, false) : unit === 'min:ss' ? fmtMin(v) : unit === 'km' ? `${fmKm(v)} km` : `${fm(v)}${unit ? ' ' + unit : ''}`;
  if (sub) {
    sub.innerHTML = `${esc(lbl1)} · Melhor: <b class="t-acc num">${fmtChartVal(bestVal)}</b> · Último: <b class="num">${fmtChartVal(lastVal)}</b> (${ds.length} sessões)`;
  }

  const datasets = [{
    label: lbl1,
    data: vals1,
    borderColor: P.accentHex,
    backgroundColor: P.accentHex,
    tension: 0.3,
    spanGaps: true,
    pointRadius: 3.5
  }];

  const vals2 = ds.map(d => byDate[d].p2);
  if (lbl2 && vals2.some(v => v != null && v > 0)) {
    datasets.push({
      label: lbl2,
      data: vals2,
      borderColor: '#ffd166',
      backgroundColor: '#ffd166',
      borderDash: [5, 4],
      tension: 0.3,
      spanGaps: true,
      pointRadius: 2.5
    });
  }

  const yAx = (unit === 'mm:ss' || unit === 'min:ss')
    ? { ...ax, ticks: { ...ax.ticks, callback: v => unit === 'mm:ss' ? ft(v, false) : fmtMin(v) } }
    : ax;
  ch = new Chart(cv, {
    type: 'line',
    data: { labels: ds.map(fd), datasets },
    options: { responsive: true, maintainAspectRatio: false, scales: { x: ax, y: yAx }, plugins: { legend: { labels: { color: '#e4e4e7' } } } }
  });
}

function vEv() {
  const T = dnum(td()), m0 = wkn(T) * 7 - 3, days = new Set(D.ss.map(x => dnum(x.d))), vb = [];
  let cal = '<div class="cal-grid">';
  for (let w = 11; w >= 0; w--) {
    const b = m0 - w * 7;
    let col = '<div class="cal-col">';
    for (let i = 0; i < 7; i++) {
      const n = b + i;
      col += `<div class="cal-cell ${n > T ? 'fut' : days.has(n) ? 'on' : ''}"></div>`;
    }
    vb.push(D.ss.filter(x => { const n = dnum(x.d); return n >= b && n < b + 7; }).reduce((a, x) => a + x.ex.reduce((c, e) => c + volE(e, swt(x)), 0), 0));
    cal += col + '</div>';
  }
  cal += '</div>';
  const mx = Math.max(1, ...vb);
  return `<div class="c"><div class="t-xs t-dim mb2">Calendário · últimas 12 semanas (Seg→Dom)</div><div class="cal-wrap">${cal}</div></div>
  <div class="c"><div class="t-xs t-dim mb2">Volume por semana (kg)</div><div class="vol-bars">${vb.map(v => `<div class="vol-bar" style="height:${Math.max(3, v / mx * 100)}%"></div>`).join('')}</div><div class="t-xxs t-mut mt1 num">Máx.: ${fx(mx)} kg</div></div>
  ${vPeso()}`;
}

function vC() {
  const s = S();
  const cs = [...new Set(B.map(b => b.c))];
  const unlockedCount = B.filter(b => D.u[b.id]).length;
  return `<div class="c c-hi">
    <div class="row-between">
      <div>
        <div class="t-acc fw-b hud-font t-lg">🏆 ${unlockedCount} / ${B.length} Conquistas</div>
        <div class="t-xs t-dim mt1">XP acumulado de conquistas &amp; desafios: <b class="t-gold num">+${fx(s.achXP + s.mchXP)} XP</b></div>
      </div>
      ${D.p.title ? `<div class="tr"><div class="t-xxs t-dim">Título equipado</div><div class="hero-title-badge">👑 ${esc(D.p.title)}</div></div>` : ''}
    </div>
  </div>
  ${vMiss(s)}
  ${vMonthlyChallenges(s)}
  ${vMegaBossTitlesCard()}
  ${vAlmostThere(s, 3)}` +
    cs.map(c => {
      const l = B.filter(b => b.c === c);
      return `<div class="c">
        <div class="row-between mb2"><b class="t-acc">${c}</b><span class="t-mut t-xs num">${l.filter(b => D.u[b.id]).length}/${l.length}</span></div>
        <div class="ach-grid">${l.map(b => {
          const u = D.u[b.id], hd = b.x && !u;
          const rar = ACH_RARITY[b.rarity] || ACH_RARITY.bronze;
          const p = (!u && !hd && b.prog) ? b.prog(s) : null;
          const pct = p && p.max > 0 ? Math.min(100, Math.round((p.cur / p.max) * 100)) : 0;
          const isEq = u && b.title && D.p.title === b.title;
          return `<div class="ach-card ${u ? 'unlocked ' + rar.cls : 'locked'}">
            <div class="row-between">
              <span class="t-lg">${hd ? '❓' : b.i}</span>
              <span class="ach-rar-pill" style="color:${rar.col}">${rar.ico} +${b.xp}</span>
            </div>
            <div class="fw-b mt1">${hd ? '???' : esc(b.n)}</div>
            <div class="t-dim t-xxs mt1">${hd ? 'Conquista secreta' : esc(b.d)}</div>
            ${p ? `<div class="t-xxs t-mut mt1 num">${fm(p.cur)} / ${fm(p.max)} ${esc(p.unit)} (${pct}%)</div><div class="ach-prog-track"><div class="ach-prog-fill" style="width:${pct}%"></div></div>` : ''}
            ${u ? `<div class="t-acc t-xxs mt1">${fd(u)}</div>` : ''}
            ${u && b.title ? `<button class="${isEq ? 'b' : 'g'} btn-xs btn-full mt2" style="padding:3px 6px;font-size:10px" onclick="equipTitle('${jsEsc(b.title)}')">${isEq ? '👑 Equipado' : '🎖️ Equipar « ' + esc(b.title) + ' »'}</button>` : ''}
          </div>`;
        }).join('')}</div>
      </div>`;
    }).join('');
}

function vP() {
  const s = S();
  return `<div class="c"><b class="t-acc">🎯 Provas &amp; Metas (300%)</b><p class="t-xs t-dim mt1">Calculado a partir de Dia1.2, Dia 2.1, Dia 3.1 e Dia 4.1. Cada patamar dá XP acumulado: +100, +250, +500, +900 e +1500 XP.</p></div>` +
    PV.map(x => {
      const v = s.pb[x.id], p = pf(x, v);
      return `<div class="c">
        <div class="row-between">
          <div><b>${x.n}</b><div class="t-xxs t-dim">100% = ${fv(x, x.m)} · ${x.t ? 'menos tempo é melhor' : 'mais é melhor'}</div></div>
          <div class="t-xl fw-b t-acc hud-font num">${v ? Math.round(p) + '%' : '—'}</div>
        </div>
        <div class="pv-track-wrap">
          <div class="pv-track"><div class="bar-fill" style="width:${Math.min(100, p / 3)}%"></div></div>
          ${MARKS.map(q => `<div class="pv-tick" style="left:${q / 3}%;top:${q === 300 ? -28 : -4}px">
            ${q === 300 ? `<div style="font-size:20px;line-height:22px;${p >= 300 ? '' : 'filter:grayscale(1) opacity(.5)'}">🏁</div>` : ''}
            <div style="width:3px;height:${q === 300 ? 28 : 20}px;margin:0 auto;border-radius:2px;background:${p >= q ? P.accentHex : 'rgba(255,255,255,.35)'}"></div>
            <div class="t-xxs mt1 ${p >= q ? 't-acc' : 't-mut'}">${q}%</div>
          </div>`).join('')}
        </div>
        <div class="g5 tc t-xxs">${TIERS.map(q => `<div class="subbox" style="padding:5px 2px;${p >= q ? 'border-color:var(--border-hi);color:var(--accent)' : 'color:var(--text-dim)'}"><b>${q}%</b><div>${fv(x, tg(x, q))}</div></div>`).join('')}</div>
        <div class="t-xxs t-dim mt2">${v ? `Melhor marca: ${fv(x, v)}${s.pb['~' + x.id] ? ` (${s.pb['~' + x.id]})` : ''}` : 'Sem registos ainda'} · ${x.s}</div>
      </div>`;
    }).join('');
}

/* Peso Corporal */
function wInit() {
  if (!Array.isArray(D.wh)) D.wh = [];
  if (!D.wh.length && +D.p.kg > 0) {
    const d = D.ss.length ? D.ss.map(x => x.d).filter(Boolean).sort()[0] : td();
    D.wh.push({ d, kg: +D.p.kg });
  }
  wCur();
}
function wAt(d) {
  const h = getWhSorted();
  if (!h.length) return +D.p.kg || 0;
  let v = null;
  for (let i = 0; i < h.length; i++) {
    if (h[i].d <= d) v = +h[i].kg;
    else break;
  }
  return v != null ? v : +h[0].kg;
}
function swt(s) { return +s.kg > 0 ? +s.kg : wAt(s.d); }
function wCur() {
  _whSorted = null;
  const h = getWhSorted();
  if (h.length) D.p.kg = +h[h.length - 1].kg;
}
function mergeWh(a, b, whDel) {
  const dm = whDel || {};
  const m = {};
  (a || []).concat(b || []).forEach(x => {
    if (!x || !x.d || !(+x.kg > 0)) return;
    const xTs = +x._ts || 0, delTs = +dm[x.d] || 0;
    if (delTs > 0 && xTs <= delTs) return;
    const prev = m[x.d];
    if (!prev || xTs >= (+prev._ts || 0)) m[x.d] = { d: x.d, kg: +x.kg, ...(xTs ? { _ts: xTs } : {}) };
  });
  return Object.values(m).sort((p, q) => p.d < q.d ? -1 : 1);
}
function freezeWeightsBeforeEdit() {
  if (D.ss.length) syncPeakLc(S());
  (D.ss || []).forEach(s => {
    if (s && !(+s.kg > 0)) {
      const w = wAt(s.d);
      if (w > 0) s.kg = w;
    }
  });
  (D.races || []).forEach(r => {
    if (r && +r.sec > 0 && !(+r.kg > 0)) {
      const w = wAt(r.d);
      if (w > 0) r.kg = w;
    }
  });
}
function wSet(d, kg) {
  wInit();
  freezeWeightsBeforeEdit();
  D.whDel = D.whDel || {};
  delete D.whDel[d];
  D.wh = mergeWh(D.wh.filter(x => x.d !== d), [{ d, kg: Math.round(kg * 10) / 10, _ts: Date.now() }], D.whDel);
  wCur();
}
function wDel(d) {
  if (D.wh.length <= 1) return toast('Tem de ficar pelo menos um registo.');
  if (!confirm('Apagar o registo de peso de ' + fd(d) + '?')) return;
  freezeWeightsBeforeEdit();
  D.whDel = D.whDel || {};
  D.whDel[d] = Date.now();
  D.wh = D.wh.filter(x => x.d !== d); wCur(); save(); flushCloudNow(); R();
}
function wAdd() {
  const kg = pn(($('#wk') || {}).value);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(($('#wdt') || {}).value || '') ? $('#wdt').value : td();
  if (!(kg >= 30 && kg <= 300)) return toast('Verifica o peso (30 a 300 kg).');
  wSet(d, kg); save(); R(); toast('Peso registado');
}
var WP = null;
function wpick(ev) {
  const sv = $('#wsvg');
  if (!WP || !sv) return;
  const r = sv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 320;
  let b = 0, bd = 1e9;
  WP.forEach((p, i) => { const d = Math.abs(p[0] - x); if (d < bd) { bd = d; b = i; } });
  const p = WP[b];
  $('#wl').setAttribute('x1', p[0]); $('#wl').setAttribute('x2', p[0]);
  $('#wc').setAttribute('cx', p[0]); $('#wc').setAttribute('cy', p[1]);
  $('#wv').textContent = f2(p[2].kg); $('#wd').textContent = fd(p[2].d);
}
function wGoalSave() {
  const raw = (($('#wgoal') || {}).value || '').trim();
  if (!raw) {
    delete D.p.goalKg;
    save(); R(); toast('Objetivo de peso removido');
    return;
  }
  const g = pn(raw);
  if (!(g >= 30 && g <= 300)) return toast('Verifica o objetivo (30 a 300 kg).');
  D.p.goalKg = Math.round(g * 10) / 10;
  save(); R(); toast(`🎯 Objetivo definido: ${fm(D.p.goalKg)} kg`);
}
function vPeso() {
  wInit();
  const h = D.wh.filter(x => +x.kg > 0).slice().sort((a, b) => a.d < b.d ? -1 : 1);
  if (!h.length) return '';
  const goal = +D.p.goalKg > 0 ? +D.p.goalKg : 0;
  const W = 320, H = 152, pl = 8, pr = 34, pt = 16, pb = 18, n = h.length;
  const t0 = dnum(h[0].d), t1 = Math.max(dnum(h[n - 1].d), t0 + 1);
  const vs = h.map(x => +x.kg);
  const lo0 = goal ? Math.min(...vs, goal) : Math.min(...vs);
  const hi0 = goal ? Math.max(...vs, goal) : Math.max(...vs);
  const pad = Math.max(1, (hi0 - lo0) * 0.22);
  const lo = lo0 - pad, hi = hi0 + pad;
  const X = d => pl + (dnum(d) - t0) / (t1 - t0) * (W - pl - pr);
  const Y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);
  const Pt = h.map(x => [+X(x.d).toFixed(1), +Y(+x.kg).toFixed(1), x]); WP = Pt;
  const ln = Pt.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
  const ar = ln + ` L${Pt[n - 1][0]} ${H - pb} L${Pt[0][0]} ${H - pb} Z`;
  const tk = [0, 1, 2, 3].map(i => {
    const v = hi - (hi - lo) * i / 3, y = Y(v).toFixed(1);
    return `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.08)"/><text x="${W - pr + 4}" y="${+y + 3}" font-size="9" fill="#8aa396">${v.toFixed(1).replace('.', ',')}</text>`;
  }).join('');
  const l = Pt[n - 1], acc = P.accentHex;
  const curKg = +h[n - 1].kg;
  let goalBanner = '', goalSvg = '';
  if (goal) {
    const diff = Math.round((curKg - goal) * 10) / 10;
    const gy = Y(goal).toFixed(1);
    goalSvg = `<line x1="${pl}" x2="${W - pr}" y1="${gy}" y2="${gy}" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="5 3" opacity="0.88"/>
      <text x="${pl + 2}" y="${Math.max(11, +gy - 4)}" font-size="9" font-weight="700" fill="#ffd166">🎯 ${fm(goal)} kg</text>`;
    goalBanner = Math.abs(diff) < 0.05
      ? `<div class="tc t-xs t-acc fw-b mb2">🎉 Objetivo de ${fm(goal)} kg atingido!</div>`
      : `<div class="tc t-xs t-gold mb2 num">🎯 Objetivo: <b>${fm(goal)} kg</b> · ${diff > 0 ? `faltam −${fm(diff)} kg` : `faltam +${fm(Math.abs(diff))} kg`}</div>`;
  }
  const rows = h.slice().reverse().map((x, i, a) => {
    const q = a[i + 1], df = q ? Math.round((+x.kg - +q.kg) * 10) / 10 : 0;
    return `<div class="hist-row"><span>${fd(x.d)}</span><span class="num"><b>${fm(+x.kg)} kg</b> <span class="t-xxs ${df > 0 ? 't-red' : df < 0 ? 't-soft' : 't-mut'}">${q ? (df > 0 ? '+' : df < 0 ? '−' : '') + fm(Math.abs(df)) + ' kg' : 'início'}</span> <button class="g btn-xs btn-sq" style="padding:2px 6px" onclick="wDel('${x.d}')">✕</button></span></div>`;
  }).join('');

  return `<div class="c">
    <div class="t-xs t-dim">⚖️ Peso corporal</div>
    <div class="tc mt1"><span id="wv" class="t-xl fw-b num">${f2(curKg)}</span> <span class="t-xs t-dim">kg</span></div>
    <div id="wd" class="tc t-xxs t-mut ${goal ? 'mt1' : 'mb2'}">${fd(h[n - 1].d)}</div>
    ${goalBanner}
    <svg id="wsvg" viewBox="0 0 ${W} ${H}" style="width:100%;touch-action:pan-y" onpointerdown="wpick(event)" onpointermove="if(event.buttons||event.pointerType=='touch')wpick(event)">
      <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${acc}" stop-opacity=".35"/><stop offset="1" stop-color="${acc}" stop-opacity="0"/></linearGradient></defs>
      ${tk}<path d="${ar}" fill="url(#wg)"/><path d="${ln}" fill="none" stroke="${acc}" stroke-width="2" stroke-linejoin="round"/>
      ${goalSvg}
      ${Pt.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="2.5" fill="${acc}"/>`).join('')}
      <line id="wl" x1="${l[0]}" x2="${l[0]}" y1="${pt}" y2="${H - pb}" stroke="#e2e8f0" stroke-dasharray="3 3"/>
      <circle id="wc" cx="${l[0]}" cy="${l[1]}" r="5" fill="#061224" stroke="${acc}" stroke-width="2"/>
      <text x="${pl}" y="${H - 4}" font-size="9" fill="#8aa396">${fd(h[0].d)}</text>
      <text x="${W - pr}" y="${H - 4}" text-anchor="end" font-size="9" fill="#8aa396">${fd(h[n - 1].d)}</text>
    </svg>
    <div class="row mt2"><input id="wk" class="i i-sm" inputmode="decimal" placeholder="Peso (kg)"><input id="wdt" class="i i-sm" type="date" value="${td()}"><button class="b btn-sm shrink0" onclick="wAdd()">Registar</button></div>
    <div class="row mt2"><input id="wgoal" class="i i-sm" inputmode="decimal" placeholder="🎯 Objetivo (kg) — opcional" value="${goal ? fm(goal) : ''}"><button class="g btn-sm shrink0" onclick="wGoalSave()">🎯 Objetivo</button></div>
    <div class="mt2">${rows}</div>
  </div>`;
}

/* Descarga & Resumo */
const DLN = 7;
function dlWin() { return (D.dlw || []).map(x => [dnum(x.s), dnum(x.e)]).filter(x => isFinite(x[0]) && isFinite(x[1])); }
function dlOv(a, b) { let c = 0; dlWin().forEach(([s, e]) => { const lo = Math.max(a + 1, s), hi = Math.min(b, e); if (hi >= lo) c += hi - lo + 1; }); return c; }
function eg(a, b) { return Math.max(0, b - a - dlOv(a, b)); }
function dlAct() { const T = dnum(td()); return dlWin().find(([s, e]) => T >= s && T <= e) || null; }
function dlStart() { D.dlw = (D.dlw || []).concat([{ s: td(), e: dstr(dnum(td()) + DLN - 1) }]); save(); R(); toast('🛌 Semana de descarga iniciada'); }
function dlEnd() { const a = dlAct(); if (!a) return; D.dlw = D.dlw.map(x => dnum(x.s) === a[0] ? { ...x, e: dstr(dnum(td()) - 1) } : x); save(); R(); toast('Descarga terminada'); }
function dlSnz() { D.dls = dstr(dnum(td()) + 3); save(); R(); }
function dlSug() {
  if (dlAct() || !D.ss.length || (D.dls && td() <= D.dls)) return null;
  const T = dnum(td()), ds = D.ss.map(x => dnum(x.d)).filter(isFinite).sort((a, b) => a - b);
  if (!ds.length || T - ds[ds.length - 1] > 14) return null;
  const en = (D.dlw || []).map(x => dnum(x.e)).filter(isFinite), ref = en.length ? Math.max(...en) : ds[0];
  const ws = Math.floor((T - ref) / 7);
  if (ws < 3) return null;
  if (ws >= 5) return `Há ${ws} semanas sem descarga (o ideal é a cada 4 a 6 semanas)`;
  if (!P.hasProvas) return null;
  const s = S(); let st = 0, tot = 0;
  for (const k of ['sup', 'agach', 'dead', 'hip']) {
    let a = 0, b = 0;
    Object.entries(s.h[k] || {}).forEach(([d, v]) => { const g = T - dnum(d); if (g <= 21) a = Math.max(a, v); else if (g <= 49) b = Math.max(b, v); });
    if (a && b) { tot++; if (a <= b * 1.005) st++; }
  }
  return ws >= 4 && tot >= 2 && st >= 2 ? `Estagnação em ${st} dos ${tot} levantamentos principais` : null;
}
function dlBanner() {
  const T = dnum(td()), a = dlAct();
  if (a) {
    const l = a[1] - T + 1;
    return `<div class="c c-warn"><b class="t-gold">🛌 Semana de descarga ativa</b><div class="t-xs t-dim mt1">Até ${fd(dstr(a[1]))} (${l} ${l === 1 ? 'dia' : 'dias'}). Metade das séries e −12% de carga. Atrofia e streak pausados.</div><button class="g btn-xs mt2" onclick="dlEnd()">Terminar descarga</button></div>`;
  }
  const g = dlSug();
  return g ? `<div class="c c-warn"><b class="t-gold">🛌 Semana de descarga sugerida</b><div class="t-xs t-dim mt1">${esc(g)}. Durante 7 dias: metade das séries e −10 a 15% de carga.</div><div class="row mt2"><button class="b btn-xs" onclick="dlStart()">Iniciar descarga</button><button class="g btn-xs" onclick="dlSnz()">Agora não</button></div></div>` : '';
}
const rnd = w => Math.round(w * 2) / 2;
function dlSugEx(e) {
  const n = nz(e.n), c = cd(e.n), Z = e.s || [], N = Z.length;
  if (!N) return '';
  const h = Math.max(1, Math.ceil(N / 2)), sr = h === 1 ? 'série' : 'séries', mx = i => Math.max(...Z.map(z => +z[i] || 0));
  if (!c) { const rs = Z.map(z => +z[1] || 0).sort((a, b) => a - b); return `<b>${fm(rnd(mx(0) * 0.875))} kg</b> × ${rs[Math.floor(N / 2)]} reps · ${h} ${sr}`; }
  if (c === BW) { const w = mx(0); return `<b>${Math.max(1, Math.round(mx(1) * 0.85))} reps</b>${w ? ` + ${fm(rnd(w * 0.875))} kg` : ''} · ${h} ${sr}`; }
  let w = +Z[0][0] || 0, r = +Z[0][1] || 0;
  if (n === 'cooper') w = cooperKm(w);
  else if (n === 'series 400m') { const d4 = normSeries400(w, r); w = d4.km; r = d4.mins; }
  else if (n === 'sprints 100m' || n === 'sprints 80m' || n === 'corrida de 80 m') { const ds = normSprint(w, r); w = ds.km; r = ds.mins; }
  const ct = ['box jump', 'salto comprimento'].includes(n);
  const rLight = isTimeMinEx(n) ? (r * 0.875) : Math.round(r * 0.875);
  return `<b>${ct ? c[2](w, Math.max(1, Math.ceil(r / 2))) : c[2](w * 0.875, rLight)}</b> · ritmo leve`;
}
function dlCard() {
  if (!dlAct()) return '';
  const W = dlWin(), inW = x => { const n = dnum(x.d); return W.some(([a, b]) => n >= a && n <= b); };
  const lastS = D.ss.filter(x => x.day === day && !inW(x)).sort((a, b) => a.d < b.d ? -1 : 1).pop();
  return `<div class="c c-warn"><b class="t-gold">🛌 Descarga · ${esc(day)}</b>${lastS ? `<div class="t-xxs t-dim mt1">Baseado em ${fd(lastS.d)}:</div>${lastS.ex.map(e => `<div class="mt1 t-xs"><b>${esc(e.n)}</b>: <span class="t-soft">${dlSugEx(e)}</span></div>`).join('')}` : '<div class="t-xs t-dim mt1">Sem registo anterior neste dia.</div>'}</div>`;
}

var RV = { m: 'w', o: 0 };
function rvRange() {
  const T = dnum(td());
  if (RV.m === 'w') { const a = wkn(T) * 7 - 3 + RV.o * 7; return [a, a + 6]; }
  const t = new Date(); t.setDate(1); t.setMonth(t.getMonth() + RV.o);
  const y = t.getFullYear(), m = t.getMonth(), n = new Date(y, m + 1, 1), p = v => String(v).padStart(2, '0');
  return [dnum(`${y}-${p(m + 1)}-01`), dnum(`${n.getFullYear()}-${p(n.getMonth() + 1)}-01`) - 1];
}
function vR() {
  const s = S(), [a, b] = rvRange(), len = b - a + 1;
  const inR = (x, lo, hi) => { const n = dnum(x.d); return n >= lo && n <= hi; };
  const ss = D.ss.filter(x => inR(x, a, b)), ps = D.ss.filter(x => inR(x, a - len, a - 1));
  const vol = list => list.reduce((t, x) => t + x.ex.reduce((u, e) => u + volE(e, swt(x)), 0), 0);
  const v = vol(ss), pv = vol(ps), days = new Set(ss.map(x => x.d)).size;
  const xp = ss.reduce((t, x) => t + ((s.sx.get(x) || {}).x || 0), 0);
  const maxReps = P.maxRmReps || 10;
  const bestByKey = (list, k) => { let m = 0; list.forEach(x => x.ex.forEach(e => { if (mk(e.n) === k) e.s.forEach(([w, r]) => { if (r <= maxReps) m = Math.max(m, rm(w, r)); }); })); return m; };
  const bestByName = (list, name) => {
    const z = nz(name), mkKey = mk(name);
    let m = 0;
    list.forEach(x => x.ex.forEach(e => {
      if (cd(e.n)) return;
      if (nz(e.n) === z || (mkKey && mk(e.n) === mkKey)) {
        e.s.forEach(([w, r]) => { if (+w > 0 && +r >= 1 && r <= maxReps) m = Math.max(m, rm(+w, +r)); });
      }
    }));
    return m;
  };
  const before = D.ss.filter(x => dnum(x.d) < a);
  const recs = P.customPlans
    ? getHeroLiftsList().map(name => [name, bestByName(before, name), bestByName(ss, name)]).filter(([, p, q]) => p > 0 && q > p * 1.0001)
    : Object.keys(L).map(k => [L[k], bestByKey(before, k), bestByKey(ss, k)]).filter(([, p, q]) => p > 0 && q > p * 1.0001);
  const T = dnum(td()), w0 = wAt(dstr(a)), w1 = wAt(dstr(Math.min(b, T)));
  const dl = dlWin().some(([x, y]) => x <= b && y >= a), dv = pv ? Math.round((v - pv) / pv * 100) : null;
  const ev = {}; ss.forEach(x => x.ex.forEach(e => { ev[e.n] = (ev[e.n] || 0) + volE(e, swt(x)); }));
  const top = Object.entries(ev).sort((p, q) => q[1] - p[1])[0];
  const tl = (t, val, sub) => `<div class="subbox"><div class="t-xxs t-dim">${t}</div><div class="t-lg fw-b t-acc hud-font num">${val}</div><div class="t-xxs t-mut">${sub || '&nbsp;'}</div></div>`;
  const title = RV.m === 'w' ? `${fd(dstr(a))} – ${fd(dstr(b))}` : `${MES[new Date(dstr(a) + 'T12:00').getMonth()]} ${new Date(dstr(a) + 'T12:00').getFullYear()}`;
  const bt = (m, t) => `<button class="${RV.m === m ? 'b' : 'g'} btn-xs" onclick="RV.m='${m}';RV.o=0;R()">${t}</button>`;

  return `<div class="c">
    <div class="row">${bt('w', 'Semana')}${bt('m', 'Mês')}</div>
    <div class="row-between mt2">
      <button class="g btn-xs btn-sq" onclick="RV.o--;R()">◀</button>
      <b class="t-acc">${title}${RV.o === 0 ? ' · atual' : ''}</b>
      <button class="g btn-xs btn-sq" ${RV.o >= 0 ? 'disabled' : ''} onclick="RV.o++;R()">▶</button>
    </div>
    ${dl ? '<div class="t-xxs t-gold mt2">🛌 Inclui uma semana de descarga</div>' : ''}
  </div>` +
  (ss.length ? `<div class="g2">
    ${tl('Treinos', ss.length, days + ' dias treinados')}
    ${tl('Volume', fx(v) + ' kg', dv == null ? '' : (dv >= 0 ? '▲ ' : '▼ ') + Math.abs(dv) + '% vs anterior')}
    ${tl('XP ganho', '+' + fx(xp), '')}
    ${tl('Recordes', recs.length, P.customPlans ? 'nos teus 4 do Herói' : 'nos 4 levantamentos')}
  </div>
  <div class="c col-sm">
    <b class="t-acc">🏅 Recordes (1RM estimado)</b>
    ${recs.length ? recs.map(([lbl, p, q]) => `<div class="row-between t-xs mt1"><span>${esc(lbl)}</span><span class="num"><b>${fm(q)} kg</b> <span class="t-soft">+${fm(q - p)} kg</span></span></div>`).join('') : '<div class="t-xxs t-mut">Sem recordes neste período.</div>'}
    ${top ? `<div class="t-xxs t-dim mt2">Mais volume: <b>${esc(top[0])}</b> (${fx(top[1])} kg)</div>` : ''}
  </div>
  <div class="c t-xs">
    <b class="t-acc">⚖️ Peso</b>
    <div class="mt1 num">${f2(w0)} → ${f2(w1)} kg <span class="t-xxs ${w1 > w0 ? 't-red' : w1 < w0 ? 't-soft' : 't-mut'}">${w1 === w0 ? 'sem alteração' : (w1 > w0 ? '+' : '−') + fm(Math.abs(Math.round((w1 - w0) * 10) / 10)) + ' kg'}</span></div>
  </div>` : '<div class="c t-xs t-mut">Sem treinos neste período.</div>');
}

function rvChk() {
  if (!D.ss.length) return;
  const wk = wkn(dnum(td()));
  if (D.rv === wk) return;
  const has = D.ss.some(x => wkn(dnum(x.d)) === wk - 1);
  D.rv = wk; saveLocal();
  if (has) setTimeout(() => toast('📅 O resumo da semana passada está pronto em Progresso → Resumo.'), 1200);
}

/* ===== MOTOR DE FUNDO & AURA (Pausa em 2.º plano + Zero shadowBlur) ===== */
const BOSS_AURA_SKINS = [
  { id: 'hydra',     bossIdx: 0, ico: '🐍', name: 'Esmeralda Venenosa', cols: ['#10b981', '#34d399', '#6ee7b7'], rgb: '16, 185, 129',  bolt: '#a7f3d0' },
  { id: 'golem',     bossIdx: 1, ico: '🪨', name: 'Forja de Obsidiana', cols: ['#f97316', '#fb923c', '#fdba74'], rgb: '249, 115, 22',  bolt: '#fde047' },
  { id: 'titan',     bossIdx: 2, ico: '⚡', name: 'Raios do Abismo',    cols: ['#a855f7', '#e879f9', '#c084fc'], rgb: '168, 85, 247',  bolt: '#f0abfc' },
  { id: 'leviathan', bossIdx: 3, ico: '🌊', name: 'Maré Elétrica',      cols: ['#06b6d4', '#22d3ee', '#67e8f9'], rgb: '6, 182, 212',   bolt: '#cffafe' },
  { id: 'fenrir',    bossIdx: 4, ico: '🔥', name: 'Chama Fenrir',       cols: ['#ef4444', '#f97316', '#facc15'], rgb: '239, 68, 68',   bolt: '#fef08a' },
  { id: 'colosso',   bossIdx: 5, ico: '👑', name: 'Ouro Colosso',       cols: ['#eab308', '#facc15', '#fef08a'], rgb: '234, 179, 8',   bolt: '#ffffff' }
];

function getUnlockedAuraSkins() {
  const trophies = (typeof DUO !== 'undefined' && Array.isArray(DUO.trophies)) ? DUO.trophies : [];
  return BOSS_AURA_SKINS.filter(sk => trophies.some(t => {
    if (!t || (+t.tier || 1) < 3) return false;
    if (t.bossIdx != null && +t.bossIdx === sk.bossIdx) return true;
    const rawName = (BOSSES[sk.bossIdx] && BOSSES[sk.bossIdx][0]) || '';
    const clean = nz(rawName.replace(/^[^\s]+\s+/, ''));
    return clean && nz(t.boss).includes(clean);
  }));
}

function getActiveAuraSkin() {
  const id = D && D.p && D.p.auraSkin;
  if (!id) return null;
  return getUnlockedAuraSkins().find(x => x.id === id) || null;
}

function equipAuraSkin(id) {
  if (!id || D.p.auraSkin === id) {
    delete D.p.auraSkin;
    toast('✨ Aura padrão do perfil ativada');
  } else {
    const sk = getUnlockedAuraSkins().find(x => x.id === id);
    if (!sk) return toast('Derrota esse Boss em Tier 3+ para desbloquear esta Aura!');
    D.p.auraSkin = sk.id;
    toast(`${sk.ico} Aura equipada: ${sk.name}`);
  }
  HA.pts = []; HA.baseKey = '';
  save();
  duoPushWorkout(null, null, S());
  R();
  if ($('#auraModal')) openAuraModal();
}

function openAuraModal() {
  const old = $('#auraModal'); if (old) old.remove();
  const unlocked = new Set(getUnlockedAuraSkins().map(x => x.id));
  const curId = (D.p && D.p.auraSkin) || '';
  const o = document.createElement('div');
  o.id = 'auraModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="c c-hi modal-box tl col" style="max-width:410px">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-gold fw-b">✨ Cosméticos de Boss (Tier 3+)</div>
        <div class="t-lg fw-b hud-font">Auras do Avatar (${unlocked.size}/${BOSS_AURA_SKINS.length})</div>
      </div>
      <button class="g btn-xs btn-sq" onclick="document.getElementById('auraModal').remove()">✕</button>
    </div>
    <p class="t-xs t-dim">Derrotar qualquer Boss em <b>Tier 3 ou superior</b> desbloqueia a sua Aura rara para equipar no teu Avatar.</p>
    <div class="col-sm" style="max-height:52vh;overflow-y:auto">
      <button type="button" class="aura-opt ${!curId ? 'on' : ''}" onclick="equipAuraSkin('')">
        <span class="aura-swatch" style="background:${P.accentHex}"></span>
        <span class="f1 tl"><b class="t-xs">✨ Aura Padrão (Fase ${fase(S().lv)}/10)</b><div class="t-xxs t-dim">Evolui automaticamente com o teu Rank</div></span>
        <span class="t-xxs fw-b ${!curId ? 't-acc' : 't-mut'}">${!curId ? 'Equipada' : 'Usar'}</span>
      </button>
      ${BOSS_AURA_SKINS.map(sk => {
        const ok = unlocked.has(sk.id);
        const eq = ok && curId === sk.id;
        const bName = (BOSSES[sk.bossIdx] && BOSSES[sk.bossIdx][0]) || 'Boss';
        return `<button type="button" class="aura-opt ${eq ? 'on' : ''} ${ok ? '' : 'locked'}" ${ok ? `onclick="equipAuraSkin('${sk.id}')"` : 'disabled'}>
          <span class="aura-swatch" style="background:linear-gradient(135deg,${sk.cols[0]},${sk.cols[2]})"></span>
          <span class="f1 tl">
            <b class="t-xs">${sk.ico} ${esc(sk.name)}</b>
            <div class="t-xxs t-dim">${ok ? `Desbloqueada · ${esc(bName)}` : `🔒 Derrota ${esc(bName)} em Tier 3+`}</div>
          </span>
          <span class="t-xxs fw-b ${eq ? 't-gold' : ok ? 't-acc' : 't-mut'}">${eq ? '👑 Equipada' : ok ? 'Equipar' : '🔒'}</span>
        </button>`;
      }).join('')}
    </div>
    <button class="b btn-sm btn-full mt1" onclick="document.getElementById('auraModal').remove()">Fechar</button>
  </div>`;
  document.body.append(o);
}

const BG = { cv: null, ctx: null, w: 0, h: 0, pts: [], pulses: [], ptr: { x: -999, y: -999 }, gridY: 0, mode: 'normal', lastFrame: 0, grad: null, gradKey: '' };
function initAppBg() {
  BG.cv = $('#appBg'); if (!BG.cv) return;
  BG.ctx = BG.cv.getContext('2d', { alpha: false });
  const resize = () => { BG.w = BG.cv.width = window.innerWidth; BG.h = BG.cv.height = window.innerHeight; BG.gradKey = ''; };
  resize(); addEventListener('resize', resize);
  addEventListener('pointermove', e => { BG.ptr.x = e.clientX; BG.ptr.y = e.clientY; }, { passive: true });
  addEventListener('pointerdown', e => {
    BG.ptr.x = e.clientX; BG.ptr.y = e.clientY;
    bgPulse(e.clientX, e.clientY);
    for (let i = 0; i < 4; i++) BG.pts.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - 0.5) * 3.2, vy: (Math.random() - 0.5) * 3.2, r: Math.random() * 2 + 1, life: 26 });
  }, { passive: true });
  addEventListener('pointerleave', () => { BG.ptr.x = -999; BG.ptr.y = -999; });
  const isMob = window.innerWidth < 640;
  const count = Math.min(isMob ? 20 : 34, Math.floor((window.innerWidth * window.innerHeight) / 28000));
  for (let i = 0; i < count; i++) BG.pts.push({ x: Math.random() * BG.w, y: Math.random() * BG.h, vx: (Math.random() - 0.5) * 0.38, vy: -(Math.random() * 0.45 + 0.18), r: Math.random() * 1.9 + 0.9 });
  requestAnimationFrame(renderAppBg);
}
function bgPulse(x, y) { BG.pulses.push({ x: x ?? BG.w / 2, y: y ?? BG.h / 2, r: 6, a: 0.48 }); }
function bgBurst(count, col) {
  const cx = BG.w / 2, cy = BG.h * 0.42;
  bgPulse(cx, cy);
  const n = Math.min(28, Math.max(6, +count || 16));
  for (let i = 0; i < n; i++) {
    const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.35;
    const spd = 2.2 + Math.random() * 4.0;
    BG.pts.push({
      x: cx, y: cy,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.8,
      r: 1.4 + Math.random() * 2.1,
      life: 24 + Math.floor(Math.random() * 14),
      c: col || P.accentHex
    });
  }
}
function syncBgMode() {
  try { const s = S(); BG.mode = s.gl > ATR_DIAS ? 'atrophy' : dlAct() ? 'deload' : s.mult ? 'streak' : 'normal'; } catch (e) {}
  if (typeof syncHeroMode === 'function') syncHeroMode();
}
function hasOpenModal() {
  return !!document.querySelector('.modal-bg');
}
function renderAppBg(ts) {
  requestAnimationFrame(renderAppBg);
  if (document.hidden || hasOpenModal()) return;
  if (ts - BG.lastFrame < 45) return; // ~22 FPS leve e fluido
  BG.lastFrame = ts;

  const { ctx, w, h, pts, pulses, ptr, mode } = BG;
  if (!ctx || !w || !h) return;
  const isMid = P.theme === 'midina';
  const pal = mode === 'atrophy' ? { main: '#ff4d6d', sec: '255,77,109', bg1: '#1f070c', bg2: '#080204' }
            : mode === 'deload'  ? { main: '#ffd166', sec: '255,209,102', bg1: '#1c1808', bg2: '#080703' }
            : mode === 'streak'  ? { main: P.accentHex, sec: P.accentRgb, spark: '#ffcc33', bg1: isMid ? '#0b1e36' : '#0b2e1b', bg2: isMid ? '#030914' : '#030e08' }
            :                      { main: P.accentHex, sec: P.accentRgb, bg1: isMid ? '#08182b' : '#092316', bg2: isMid ? '#030812' : '#030d08' };

  const gKey = `${w}x${h}_${mode}_${isMid ? 1 : 0}`;
  if (BG.gradKey !== gKey) {
    const grad = ctx.createRadialGradient(w * 0.5, 0, 10, w * 0.5, h * 0.5, Math.max(w, h));
    grad.addColorStop(0, pal.bg1); grad.addColorStop(1, pal.bg2);
    BG.grad = grad; BG.gradKey = gKey;
  }
  ctx.fillStyle = BG.grad; ctx.fillRect(0, 0, w, h);

  BG.gridY = (BG.gridY + (mode === 'streak' ? 0.5 : 0.25)) % 48;
  ctx.strokeStyle = `rgba(${pal.sec},0.032)`; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = 0; x < w; x += 48) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
  for (let y = BG.gridY; y < h; y += 48) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
  ctx.stroke();

  if (ptr.x > 0 && w >= 640) {
    const spot = ctx.createRadialGradient(ptr.x, ptr.y, 4, ptr.x, ptr.y, 175);
    spot.addColorStop(0, `rgba(${pal.sec},0.10)`); spot.addColorStop(1, 'transparent');
    ctx.fillStyle = spot; ctx.fillRect(0, 0, w, h);
  }
  for (let i = pulses.length - 1; i >= 0; i--) {
    const p = pulses[i]; p.r += 6; p.a *= 0.89;
    if (p.a < 0.025) { pulses.splice(i, 1); continue; }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${pal.sec},${p.a})`; ctx.lineWidth = 2; ctx.stroke();
  }
  const doLines = w >= 640 && pts.length <= 42;
  const maxD2 = 7400;
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    p.x += p.vx;
    p.y += p.life ? p.vy : (mode === 'atrophy' ? Math.abs(p.vy) * 0.9 : p.vy * (mode === 'streak' ? 1.7 : mode === 'deload' ? 0.6 : 1.05));
    if (p.life != null) { p.life--; if (p.life <= 0) { pts.splice(i, 1); continue; } }
    else {
      if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }
      if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
    }
    if (doLines) {
      for (let j = i - 1; j >= 0; j--) {
        const p2 = pts[j], dx = p.x - p2.x, dy = p.y - p2.y, d2 = dx * dx + dy * dy;
        if (d2 < maxD2) {
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(${pal.sec},${(1 - d2 / maxD2) * 0.12})`; ctx.stroke();
        }
      }
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.c || ((mode === 'streak' && i % 3 === 0) ? pal.spark : pal.main);
    ctx.fill();
  }
}

const HA = { cv: null, ctx: null, w: 340, h: 510, pts: [], pulses: [], ptr: { x: -999, y: -999, down: false }, gridOff: 0, mode: 'normal', phase: 1, skinId: '', baseG: null, baseKey: '', tick: 0, running: false, lastFrame: 0 };
function mkHeroPt(w, h, mode, x, y, burst) {
  const isStr = mode === 'streak', isAtr = mode === 'atrophy', isDl = mode === 'deload';
  const skin = (!isAtr && !isDl) ? getActiveAuraSkin() : null;
  const ph = HA.phase || 1;
  const cols = isAtr ? ['#ff4d6d', '#ff8fa3', '#c9184a']
             : isDl  ? ['#ffd166', '#ffb703', P.accentHex]
             : skin  ? skin.cols
             : isStr ? [P.accentHex, '#ffcc33', '#ff9a3c', P.accentSoft]
             : ph >= 7 ? [P.accentHex, '#ffd166', P.accentSoft, '#ffffff']
             :         [P.accentHex, P.accent2, P.accentSoft];
  const isEdge = !burst && Math.random() < 0.74;
  const px = x ?? (isEdge ? (Math.random() < 0.5 ? Math.random() * 68 : w - Math.random() * 68) : Math.random() * w);
  const phSpd = 0.85 + Math.min(0.75, (ph - 1) * 0.08);
  return {
    x: px, y: y ?? Math.random() * h,
    r: burst ? (Math.random() * 2.4 + 1) : (Math.random() * (isStr || ph >= 7 ? 2.8 : 2.1) + 0.9),
    vx: burst ? (Math.random() - 0.5) * 4.0 : (Math.random() - 0.5) * (isAtr ? 1.0 : 0.38),
    vy: burst ? (Math.random() - 0.5) * 4.0 : isAtr ? (Math.random() * 1.2 + 0.4) : -(Math.random() * (isStr ? 1.9 : isDl ? 0.35 : 0.82) * phSpd + 0.28),
    a: Math.random() * 0.68 + 0.25,
    c: cols[Math.floor(Math.random() * cols.length)],
    phase: Math.random() * Math.PI * 2,
    life: burst ? 30 : null
  };
}
function syncHeroMode() {
  try {
    const s = S();
    const next = s.gl > ATR_DIAS ? 'atrophy' : dlAct() ? 'deload' : s.mult ? 'streak' : 'normal';
    const nextPh = fase(s.lv);
    const sk = getActiveAuraSkin();
    const nextSk = sk ? sk.id : '';
    if (HA.mode !== next || HA.phase !== nextPh || HA.skinId !== nextSk) {
      HA.mode = next; HA.phase = nextPh; HA.skinId = nextSk; HA.pts = []; HA.baseKey = '';
    }
  } catch (e) {}
}
function heroPulse(x, y) { HA.pulses.push({ x: x ?? HA.w / 2, y: y ?? HA.h / 2, r: 6, a: 0.72 }); }
function bindHeroCanvas() {
  const cv = $('#heroAuraCv'); if (!cv || HA.cv === cv) return;
  HA.cv = cv; HA.ctx = cv.getContext('2d');
  cv.width = HA.w; cv.height = HA.h; HA.pts = []; HA.baseKey = '';
  const getPos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * HA.w, y: (e.clientY - r.top) / r.height * HA.h }; };
  cv.addEventListener('pointermove', e => { const p = getPos(e); HA.ptr.x = p.x; HA.ptr.y = p.y; }, { passive: true });
  cv.addEventListener('pointerdown', e => { const p = getPos(e); HA.ptr.x = p.x; HA.ptr.y = p.y; HA.ptr.down = true; heroPulse(p.x, p.y); for (let i = 0; i < 6; i++) HA.pts.push(mkHeroPt(HA.w, HA.h, HA.mode, p.x, p.y, true)); }, { passive: true });
  cv.addEventListener('pointerup', () => { HA.ptr.down = false; });
  cv.addEventListener('pointerleave', () => { HA.ptr.x = -999; HA.ptr.y = -999; HA.ptr.down = false; });
}
function initHeroAura() { if (HA.running) return; HA.running = true; requestAnimationFrame(renderHeroAura); }
function renderHeroAura(ts) {
  requestAnimationFrame(renderHeroAura);
  if (document.hidden || V !== 'h' || hasOpenModal()) return;
  if (ts - HA.lastFrame < 42) return; // ~24 FPS suave
  HA.lastFrame = ts;
  HA.tick++;
  bindHeroCanvas();
  const { ctx, w, h, pts, pulses, ptr, mode } = HA;
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);
  const ph = HA.phase || 1;
  const skin = (mode !== 'atrophy' && mode !== 'deload') ? getActiveAuraSkin() : null;
  const secRgb = mode === 'atrophy' ? '255,77,109'
               : mode === 'deload'  ? '255,209,102'
               : skin               ? skin.rgb
               :                      P.accentRgb;

  // Evolução da Aura por Fase (1-3 subtil, 4-6 intermédia, 7-10 épica)
  const baseTarget = ph >= 7 ? 32 : ph >= 4 ? 26 : 19;
  const target = mode === 'streak' ? Math.min(36, baseTarget + 6) : mode === 'deload' ? 16 : baseTarget;
  while (pts.length < target) pts.push(mkHeroPt(w, h, mode));

  const spd = mode === 'streak' ? 0.68 : mode === 'deload' ? 0.15 : (0.3 + ph * 0.03);
  HA.gridOff = (HA.gridOff + spd) % 36;
  const hz = h * 0.68;
  ctx.strokeStyle = `rgba(${secRgb},${mode === 'streak' || ph >= 7 ? 0.18 : 0.11})`; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = -5; i <= 5; i++) { ctx.moveTo(w / 2 + i * 20, hz); ctx.lineTo(w / 2 + i * 88, h); }
  for (let j = 0; j < 6; j++) { const t = ((j * 36 + HA.gridOff) / 216) ** 1.6, y = hz + t * (h - hz); if (y <= h) { ctx.moveTo(0, y); ctx.lineTo(w, y); } }
  ctx.stroke();

  const bKey = `${mode}_${ph}_${secRgb}`;
  if (HA.baseKey !== bKey) {
    const baseG = ctx.createRadialGradient(w / 2, h * 0.92, 6, w / 2, h * 0.9, w * (ph >= 7 ? 0.62 : 0.54));
    baseG.addColorStop(0, `rgba(${secRgb},${ph >= 7 ? 0.58 : ph >= 4 ? 0.48 : 0.38})`);
    if (mode === 'streak' || ph >= 7) baseG.addColorStop(0.45, 'rgba(255,204,51,0.22)');
    baseG.addColorStop(1, 'transparent');
    HA.baseG = baseG; HA.baseKey = bKey;
  }
  ctx.fillStyle = HA.baseG; ctx.fillRect(0, 0, w, h);

  // Anéis concêntricos escalam com a Fase (1 anel fases 1-3, 2 anéis fases 4-6, 3 anéis fases 7-10)
  const rings = ph >= 7 ? 3 : ph >= 4 ? 2 : 1;
  ctx.save(); ctx.translate(w / 2, h * 0.9); ctx.scale(1, 0.25);
  for (let r = 0; r < rings; r++) {
    ctx.beginPath(); ctx.arc(0, 0, 62 + r * 30 + Math.sin(HA.tick * 0.055 + r) * 5, 0, Math.PI * 2);
    ctx.strokeStyle = (r === rings - 1 && (mode === 'streak' || ph >= 7)) ? 'rgba(255,204,51,0.55)' : `rgba(${secRgb},${0.45 - r * 0.08})`;
    ctx.lineWidth = r === 0 ? 2.2 : 1.7; ctx.stroke();
  }
  ctx.restore();

  // Relâmpagos/arcos de energia subtis nas fases 7+ ou com Skin de Boss equipada
  if ((ph >= 7 || skin) && mode !== 'deload' && (HA.tick % 18) < 3) {
    const side = (HA.tick % 36 < 18) ? 26 : (w - 26);
    const y0 = 110 + (HA.tick * 17) % 200;
    ctx.strokeStyle = skin ? skin.bolt : '#fde047';
    ctx.globalAlpha = 0.52;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(side, y0);
    ctx.lineTo(side + (side < w / 2 ? 12 : -12), y0 + 26);
    ctx.lineTo(side + (side < w / 2 ? -6 : 6), y0 + 52);
    ctx.lineTo(side + (side < w / 2 ? 10 : -10), y0 + 78);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (let i = pulses.length - 1; i >= 0; i--) {
    const p = pulses[i]; p.r += 4; p.a *= 0.91;
    if (p.a < 0.025) { pulses.splice(i, 1); continue; }
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.strokeStyle = mode === 'streak' && i % 2 === 0 ? `rgba(255,204,51,${p.a})` : `rgba(${secRgb},${p.a})`;
    ctx.lineWidth = 2; ctx.stroke();
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i], glitch = mode === 'atrophy' ? (Math.random() - 0.5) * 2.0 : Math.sin(HA.tick * 0.04 + p.phase) * 0.35;
    p.x += p.vx + glitch; p.y += p.vy;
    const dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy;
    if (d2 < 6400 && d2 > 1) { const d = Math.sqrt(d2), dir = ptr.down ? -1.3 : 1.8; p.x += (dx / d) * dir; p.y += (dy / d) * dir; }
    if (p.life != null) { p.life--; p.a *= 0.92; if (p.life <= 0) { pts.splice(i, 1); continue; } }
    else {
      if (p.y < -15) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.y > h + 15) { p.y = -10; p.x = Math.random() * w; }
      if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
    }
    ctx.beginPath();
    if ((mode === 'streak' || ph >= 7) && !p.life) ctx.ellipse(p.x, p.y, p.r * 0.85, p.r * 2.1, 0, 0, Math.PI * 2);
    else ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.c; ctx.globalAlpha = p.a; ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* ===== SECÇÃO 3: ARENA DE CASAL (Cabo de Guerra + Boss + Apostas) ===== */
const DUO_KEY = P.duoKey;
// [Nome, HP Base v7.1 (a partir de 21/12/2026), HP Base legado]
const BOSSES = [
  ['🐉 Hidra da Inércia', 12000, 10000],
  ['🗿 Golem de Ferro Negro', 12500, 10500],
  ['👹 Titã do Abismo', 13000, 11000],
  ['🦂 Leviatã de Aço', 12200, 10200],
  ['🔥 Fenrir das Cinzas', 12800, 10800],
  ['⚔️ Colosso da Preguiça', 12500, 10500]
];
const BOSS_V71_START_WK = 2973; // Semana de 21/12/2026 (Seg): novos HPs base + Tiers individuais + Pressão Global
const BOSS_TIER_STEP = 0.10;    // +10% HP por cada Tier individual do Boss
const BOSS_PRESSURE_WIN = 0.05; // +5% Pressão Global por Boss derrotado
const BOSS_PRESSURE_LOSS = 0.06;// −6% Pressão Global por Boss que escapa (mín. 0%)
const CUP_START_WK = 2971; // Taça Anual a zeros agora — começa a contar na semana de 07/12/2026
const LOOT_RARITY = {
  comum: { label: 'Comum', col: '#4ade80', cls: 'loot-comum', ico: '🎁' },
  raro:  { label: 'Raro',  col: '#38bdf8', cls: 'loot-raro',  ico: '💎' },
  epico: { label: 'Épico', col: '#c084fc', cls: 'loot-epico', ico: '👑' }
};
const DEFAULT_LOOT_POOL = [
  { id: 'def_1', name: 'Sobremesa fim de semana', rarity: 'comum', by: 'Casal' },
  { id: 'def_2', name: 'Garrafa de vinho', rarity: 'raro', by: 'Casal' },
  { id: 'def_3', name: 'Açaí', rarity: 'epico', by: 'Casal' },
  { id: 'def_4', name: 'Jantar fora', rarity: 'epico', by: 'Casal' }
];

let DUO = { url: DEFAULT_FB_URL, room: P.isFriendsApp ? '' : 'joao-midina', me: P.defaultName, partnerName: '', lastTs: 0, seenTs: 0, peer: null, feed: [], stake: '', claims: {}, hist: {}, bossTier: 1, bossTiers: {}, bossPressure: 0, lastBossUpWk: 0, lastBossEscWk: 0, seasonRewards: {}, presence: {}, trophies: [], lootPool: null, tugVoid: {} };
try { DUO = Object.assign(DUO, JSON.parse(localStorage.getItem(DUO_KEY) || '{}')); } catch (e) {}
if (!DUO.url || DUO.url === LEGACY_BAD_FB_URL) { DUO.url = DEFAULT_FB_URL; try { localStorage.setItem(DUO_KEY, JSON.stringify(DUO)); } catch (e) {} }
if (!P.isFriendsApp && !DUO.room) DUO.room = 'joao-midina';
if (!DUO.me) DUO.me = P.defaultName;
if (!DUO.seenTs) DUO.seenTs = DUO.lastTs || Date.now();
if (!Array.isArray(DUO.trophies)) DUO.trophies = [];
if (!Array.isArray(DUO.feed)) DUO.feed = [];
if (!DUO.claims || typeof DUO.claims !== 'object') DUO.claims = {};
if (!DUO.hist || typeof DUO.hist !== 'object') DUO.hist = {};
if (!DUO.bossTiers || typeof DUO.bossTiers !== 'object') DUO.bossTiers = {};
if (!DUO.tugVoid || typeof DUO.tugVoid !== 'object') DUO.tugVoid = {};
if (!DUO.presence || typeof DUO.presence !== 'object') DUO.presence = {};
if (!DUO.seasonRewards || typeof DUO.seasonRewards !== 'object') DUO.seasonRewards = {};
if (DUO.room) arenaTab = 'couple';

const isAdminOwner = () => !P.isFriendsApp && !P.isMidina && P.theme === 'joao';

const LEAGUE_KEY = P.duoKey + '_league';
const MEGA_START_YM = '2027-01'; // Dezembro 2026 = Pré-Temporada (Opção B); arranca a valer a 01/01/2027
const MEGA_HP_PER_PLAYER = 22000;
const MEGA_MIN_PLAYERS = 2;
const MEGA_PRESSURE_WIN = 0.08;
const MEGA_PRESSURE_LOSS = 0.06;
const MEGA_TIER_STEP = 0.15;
const MEGA_REWARD_XP = 500;
const MEGA_BOSSES = [
  { num: 1,  mes: 'Janeiro',   ico: '❄️', name: 'Kronos Glacial, o Imperador do Gelo',          col: '#38BDF8', glow: 'rgba(56,189,248,0.48)',  title: 'Quebrador do Gelo' },
  { num: 2,  mes: 'Fevereiro', ico: '⛈️', name: 'Raijin das Trevas, o Senhor da Tempestade',    col: '#A855F7', glow: 'rgba(168,85,247,0.48)',  title: 'Domador do Trovão' },
  { num: 3,  mes: 'Março',     ico: '🐍', name: 'Jörmungandr de Obsidiana, a Serpente Cósmica', col: '#10B981', glow: 'rgba(16,185,129,0.48)',  title: 'Caçador da Serpente' },
  { num: 4,  mes: 'Abril',     ico: '⚔️', name: 'Igris Carmesim, o Comandante de Sangue',       col: '#EF4444', glow: 'rgba(239,68,68,0.48)',   title: 'Lâmina Carmesim' },
  { num: 5,  mes: 'Maio',      ico: '🦁', name: 'Nemeia de Ouro, o Leão Blindado',              col: '#EAB308', glow: 'rgba(234,179,8,0.48)',   title: 'Coração de Leão' },
  { num: 6,  mes: 'Junho',     ico: '🔥', name: 'Surtur da Forja, o Gigante de Magma',          col: '#F97316', glow: 'rgba(249,115,22,0.48)',  title: 'Senhor da Forja' },
  { num: 7,  mes: 'Julho',     ico: '☀️', name: 'Serafim do Eclipse, o Anjo Caído',             col: '#FACC15', glow: 'rgba(250,204,21,0.48)',  title: 'Sobrevivente do Eclipse' },
  { num: 8,  mes: 'Agosto',    ico: '🏜️', name: 'Anúbis Escarlate, o Guardião das Dunas Negras', col: '#F59E0B', glow: 'rgba(245,158,11,0.48)',  title: 'Guardião do Deserto' },
  { num: 9,  mes: 'Setembro',  ico: '🦍', name: 'Kong de Aço Negro, o Rei da Arena',            col: '#6366F1', glow: 'rgba(99,102,241,0.48)',  title: 'Rei da Arena' },
  { num: 10, mes: 'Outubro',   ico: '💀', name: 'Ceifador de Almas, o Espectro do Ferro',       col: '#14B8A6', glow: 'rgba(20,184,166,0.48)',  title: 'Carrasco das Sombras' },
  { num: 11, mes: 'Novembro',  ico: '🐃', name: 'Minotauro de Basalto, a Fúria do Labirinto',   col: '#DC2626', glow: 'rgba(220,38,38,0.48)',   title: 'Força Imparável' },
  { num: 12, mes: 'Dezembro',  ico: '👑', name: 'Bahamut Astral, o Dragão do Apocalipse',       col: '#EC4899', glow: 'rgba(236,72,153,0.52)',  title: 'Lenda do Ano' }
];

const emptyMegaBossState = () => ({ pressure: 0, tiers: {}, lastUpYm: '', lastEscYm: '', months: {}, trophies: {}, claims: {} });
let LEAGUE = { enabled: true, players: {}, hist: {}, feed: [], removed: {}, megaboss: emptyMegaBossState(), seenTs: 0, lastTs: 0, _lastAutoPush: 0, _rev: 0 };
try { LEAGUE = Object.assign(LEAGUE, JSON.parse(localStorage.getItem(LEAGUE_KEY) || '{}')); } catch (e) {}
if (!LEAGUE.seenTs) LEAGUE.seenTs = LEAGUE.lastTs || Date.now();
if (!LEAGUE.players || typeof LEAGUE.players !== 'object') LEAGUE.players = {};
if (!LEAGUE.hist || typeof LEAGUE.hist !== 'object') LEAGUE.hist = {};
if (!LEAGUE.removed || typeof LEAGUE.removed !== 'object') LEAGUE.removed = {};
if (!LEAGUE.megaboss || typeof LEAGUE.megaboss !== 'object') LEAGUE.megaboss = emptyMegaBossState();
LEAGUE.megaboss = Object.assign(emptyMegaBossState(), LEAGUE.megaboss);
if (!Array.isArray(LEAGUE.feed)) LEAGUE.feed = [];

let _duoRev = 0, _duoLastFullTs = 0, _duoLastCheckTs = 0;
let _lgRev = +LEAGUE._rev || 0, _lgLastFullTs = 0, _lgLastCheckTs = 0;

function fbSafeKey(s) {
  return String(s || '').replace(/[.#$\[\]\/]/g, '').trim() || 'atleta';
}
function fbJson(url) {
  return fetch(url).then(r => (r && r.ok ? r.json() : null)).catch(() => null);
}
function bumpRoomRev(base, ts) {
  if (!base) return;
  const v = ts || Date.now();
  fetch(`${base}/meta/rev.json`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v)
  }).catch(() => {});
}
function saveLeagueCache() {
  try {
    const curWk = wkn(dnum(td()));
    const compactHist = {};
    if (LEAGUE.hist && LEAGUE.hist[curWk]) compactHist[curWk] = LEAGUE.hist[curWk];
    if (LEAGUE.hist && LEAGUE.hist[curWk - 1]) compactHist[curWk - 1] = LEAGUE.hist[curWk - 1];
    localStorage.setItem(LEAGUE_KEY, JSON.stringify({
      enabled: LEAGUE.enabled,
      seenTs: LEAGUE.seenTs,
      lastTs: LEAGUE.lastTs,
      _rev: _lgRev,
      players: LEAGUE.players || {},
      hist: compactHist,
      removed: LEAGUE.removed || {},
      megaboss: LEAGUE.megaboss || emptyMegaBossState(),
      feed: (LEAGUE.feed || []).slice(0, 20)
    }));
  } catch (e) {
    try {
      localStorage.setItem(LEAGUE_KEY, JSON.stringify({ enabled: LEAGUE.enabled, seenTs: LEAGUE.seenTs, lastTs: LEAGUE.lastTs, _rev: _lgRev }));
    } catch (e2) {}
  }
}

function getFriendProfile() {
  if (!P.isFriendsApp) return null;
  try { return JSON.parse(localStorage.getItem(P.friendProfileKey) || 'null'); } catch (e) { return null; }
}
function isOnboardingNeeded() {
  if (!P.isFriendsApp) return false;
  const fp = getFriendProfile();
  return !(fp && fp.onboarded && fp.name);
}
function getMySlug() {
  if (!P.isFriendsApp) return P.theme;
  const fp = getFriendProfile();
  return (fp && fp.slug) || slugify(DUO.me || P.defaultName);
}
function getCoupleLabel() {
  if (!DUO.room) return '';
  if (!P.isFriendsApp) return 'João & Midina';
  const me = DUO.me || P.defaultName;
  const partner = (DUO.peer && DUO.peer.name) || DUO.partnerName || '';
  if (!partner) return '';
  return [me, partner].sort((a, b) => a.localeCompare(b, 'pt-PT')).join(' & ');
}
function hasCoupleRoom() {
  return !!(DUO.url && DUO.room);
}
function getPeerFallbackName() {
  if (P.isFriendsApp) return DUO.partnerName || 'Parceiro';
  return P.isMidina ? 'João' : 'Midina';
}

function normalizeLootPool(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : Object.values(raw);
  return arr
    .filter(x => x && typeof x === 'object' && x.name)
    .map((x, idx) => ({
      id: String(x.id || ('item_' + idx)),
      name: String(x.name).trim(),
      rarity: LOOT_RARITY[x.rarity] ? x.rarity : 'comum',
      by: String(x.by || 'Casal')
    }))
    .filter(x => x.name);
}

function getLootPool() {
  const arr = normalizeLootPool(DUO.lootPool);
  return arr.length ? arr : DEFAULT_LOOT_POOL.slice();
}

function lootPoolToMap(list) {
  const m = {};
  (list || []).forEach(x => { if (x && x.id && x.name) m[x.id] = x; });
  return m;
}

function rollBossLoot(poolList, tier, overkillBonus) {
  const items = normalizeLootPool(poolList);
  const full = items.length ? items : DEFAULT_LOOT_POOL.slice();

  // Anti-repetição: evita os últimos prémios que saíram se houver alternativas
  const avoidCount = Math.min(3, Math.max(0, full.length - 2));
  const recentNames = new Set(
    (DUO.trophies || [])
      .filter(t => t && t.loot && t.loot.name)
      .slice(0, avoidCount)
      .map(t => nz(t.loot.name))
  );
  let candidates = full.filter(x => !recentNames.has(nz(x.name)));
  if (!candidates.length) candidates = full;

  // Probabilidades por raridade ajustadas ao Tier do Boss + bónus de Overkill
  const tIdx = Math.max(1, Math.min(5, +tier || 1));
  const weightsByTier = {
    1: { comum: 55, raro: 30, epico: 15 },
    2: { comum: 45, raro: 35, epico: 20 },
    3: { comum: 35, raro: 38, epico: 27 },
    4: { comum: 25, raro: 40, epico: 35 },
    5: { comum: 18, raro: 40, epico: 42 }
  };
  const baseW = weightsByTier[tIdx] || weightsByTier[1];
  const okB = Math.min(20, Math.max(0, +overkillBonus || 0));
  const shift = Math.min(Math.max(0, baseW.comum - 8), okB);
  const wMap = {
    comum: baseW.comum - shift,
    raro: baseW.raro + Math.round(shift * 0.55),
    epico: baseW.epico + Math.round(shift * 0.45)
  };

  const buckets = { comum: [], raro: [], epico: [] };
  candidates.forEach(x => { (buckets[x.rarity] || buckets.comum).push(x); });

  const availRarities = Object.keys(buckets).filter(r => buckets[r].length > 0);
  const totalW = availRarities.reduce((acc, r) => acc + (wMap[r] || 10), 0);
  let roll = Math.random() * totalW;
  let chosenRarity = availRarities[0] || 'comum';
  for (const r of availRarities) {
    roll -= (wMap[r] || 10);
    if (roll <= 0) { chosenRarity = r; break; }
  }
  const bucket = buckets[chosenRarity] && buckets[chosenRarity].length ? buckets[chosenRarity] : candidates;
  const chosen = bucket[Math.floor(Math.random() * bucket.length)];
  return { name: chosen.name, rarity: chosen.rarity, used: false, by: chosen.by || 'Casal' };
}

function playLootFanfare() {
  try {
    unlockAudio();
    if (!_audioCtx) return;
    const now = _audioCtx.currentTime;
    [[0, 523.25, 0.14], [0.14, 659.25, 0.14], [0.28, 783.99, 0.16], [0.45, 1046.5, 0.36]].forEach(([off, freq, dur]) => {
      const osc = _audioCtx.createOscillator();
      const gain = _audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + off);
      gain.gain.setValueAtTime(0.001, now + off);
      gain.gain.exponentialRampToValueAtTime(0.24, now + off + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + dur);
      osc.connect(gain);
      gain.connect(_audioCtx.destination);
      osc.start(now + off);
      osc.stop(now + off + dur + 0.02);
    });
  } catch (e) {}
}

function showLootModal(loot, bossName, tier) {
  const rar = LOOT_RARITY[loot && loot.rarity] || LOOT_RARITY.comum;
  const o = document.createElement('div');
  o.id = 'lootModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="c modal-box loot-reveal-box" style="border-color:${rar.col};box-shadow:0 0 36px ${rar.col}55">
    <div class="loot-reveal-ico">${rar.ico}</div>
    <div class="t-xxs upper fw-b mt1" style="color:${rar.col}">Baú Desbloqueado · ${esc(rar.label)}</div>
    <div class="loot-reveal-name" style="color:${rar.col}">${esc(loot ? loot.name : 'Recompensa Especial')}</div>
    <div class="t-xs t-dim mt2">${esc(bossName)} · Tier ${tier} derrotado em equipa!</div>
    <div class="subbox mt2 t-xs t-soft">🎟️ Vale guardado no <b>Mural de Troféus</b> (+200 XP)</div>
    <button class="b btn-full mt3" onclick="document.getElementById('lootModal').remove()">🎉 Incrível!</button>
  </div>`;
  const old = $('#lootModal'); if (old) old.remove();
  document.body.append(o);
}

async function duoAddLoot() {
  if (!hasCoupleRoom()) return toast('Liga primeiro a Arena de Casal acima!');
  const inp = $('#lootNameInp'), sel = $('#lootRaritySel');
  const name = (inp?.value || '').trim();
  const rarity = LOOT_RARITY[sel?.value] ? sel.value : 'comum';
  if (!name) return toast('Escreve o nome da recompensa!');

  const cur = getLootPool();
  if (cur.some(x => nz(x.name) === nz(name))) return toast('Essa recompensa já está no Baú!');

  const item = { id: 'l_' + Date.now(), name, rarity, by: DUO.me || P.defaultName };
  const nextPool = cur.concat([item]);
  DUO.lootPool = nextPool;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (inp) inp.value = '';

  try {
    const base = `${DUO.url}/rooms/${DUO.room}`;
    await fetch(`${base}/meta/lootPool.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lootPoolToMap(nextPool))
    });
    bumpRoomRev(base);
    const rar = LOOT_RARITY[rarity];
    sendPartnerPush('🤫 Baú de Recompensas', `🎁 ${DUO.me} escondeu uma nova recompensa (${rar.label}) no Baú dos Bosses!`);
  } catch (e) {}

  toast(`🤫 Recompensa secreta (${LOOT_RARITY[rarity].label}) escondida no Baú!`);
  R();
}

async function duoDelLoot(id) {
  if (!hasCoupleRoom()) return;
  const cur = getLootPool();
  if (cur.length <= 1) return toast('Tem de ficar pelo menos 1 recompensa no Baú.');
  const nextPool = cur.filter(x => x.id !== id);
  DUO.lootPool = nextPool;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/meta/lootPool.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lootPoolToMap(nextPool))
    });
    bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
  } catch (e) {}
  toast('Recompensa removida do Baú');
  R();
}

async function duoResetLootDefaults() {
  if (!hasCoupleRoom()) return toast('Liga primeiro a Arena de Casal!');
  const cur = getLootPool();
  const existingNames = new Set(cur.map(x => nz(x.name)));
  const merged = cur.concat(DEFAULT_LOOT_POOL.filter(x => !existingNames.has(nz(x.name))));
  DUO.lootPool = merged;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/meta/lootPool.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(lootPoolToMap(merged))
    });
    bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
  } catch (e) {}
  toast('🎁 Prémios base garantidos no Baú!');
  R();
}

async function duoToggleLootUsed(wk) {
  const t = (DUO.trophies || []).find(x => +x.wk === +wk);
  if (!t || !t.loot) return;
  const nextUsed = !t.loot.used;
  t.loot.used = nextUsed;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (!updateArenaDOM()) R();
  if (hasCoupleRoom()) {
    try {
      await fetch(`${DUO.url}/rooms/${DUO.room}/trophies/${wk}/loot/used.json`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextUsed)
      });
      bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
    } catch (e) {}
  }
  toast(nextUsed ? `✅ "${t.loot.name}" marcado como usufruído!` : `🎟️ "${t.loot.name}" reposto como por usufruir`);
}

function vLootCfg() {
  const pool = getLootPool();
  const cCom = pool.filter(x => x.rarity === 'comum').length;
  const cRar = pool.filter(x => x.rarity === 'raro').length;
  const cEpi = pool.filter(x => x.rarity === 'epico').length;

  return `<div class="c col">
    <div class="row-between">
      <b class="t-gold">🎁 Baú dos Bosses (Modo Surpresa)</b>
      <span class="chip">${pool.length} no baú</span>
    </div>
    <p class="t-xs t-dim">Adiciona prémios secretos para os dois. Só descobrem o que saiu quando derrotarem o Boss da semana! Bosses de Tier mais alto aumentam a sorte para Raro e Épico.</p>
    <div class="row row-wrap" style="gap:6px">
      <span class="loot-pill loot-comum" style="margin-top:0">🎁 ${cCom} Comum</span>
      <span class="loot-pill loot-raro" style="margin-top:0">💎 ${cRar} Raro</span>
      <span class="loot-pill loot-epico" style="margin-top:0">👑 ${cEpi} Épico</span>
    </div>
    <div class="row mt1">
      <input id="lootNameInp" class="i i-sm f1" placeholder="Novo prémio secreto (ex: Sushi, Gelado...)" onkeydown="if(event.key==='Enter')duoAddLoot()">
      <select id="lootRaritySel" class="i i-sm" style="max-width:110px">
        <option value="comum">Comum</option>
        <option value="raro">Raro</option>
        <option value="epico">Épico</option>
      </select>
    </div>
    <button class="b btn-sm btn-full" onclick="duoAddLoot()">🤫 Esconder no Baú</button>
    <details class="pt2">
      <summary class="t-xs t-dim fw-b">👁️ Espreitar / gerir lista (estraga a surpresa)</summary>
      <div class="col-sm mt2">
        ${pool.map(x => {
          const rar = LOOT_RARITY[x.rarity] || LOOT_RARITY.comum;
          return `<div class="hist-row">
            <span class="row" style="gap:6px;min-width:0">
              <span class="loot-pill ${rar.cls}" style="margin-top:0;font-size:10px;padding:2px 6px">${rar.ico} ${rar.label}</span>
              <b class="trunc">${esc(x.name)}</b>
            </span>
            <button class="g btn-xs btn-sq btn-danger" style="padding:2px 7px" onclick="duoDelLoot('${jsEsc(x.id)}')" title="Remover">✕</button>
          </div>`;
        }).join('')}
        <button class="g btn-xs mt2" onclick="duoResetLootDefaults()">↩ Garantir prémios base</button>
      </div>
    </details>
  </div>`;
}

/* ===== ANULAÇÃO MÚTUA DO CABO DE GUERRA (DOENÇA / IMPREVISTO) ===== */
function getWeekVoid(wk) {
  return (DUO.tugVoid && DUO.tugVoid[wk]) || null;
}

function isWeekVoided(wk) {
  const v = getWeekVoid(wk);
  return !!(v && v.status === 'accepted');
}

function isWeekDeload(wk) {
  const v = getWeekVoid(wk);
  return !!(v && v.status === 'accepted' && v.mode === 'deload');
}

async function tugVoidRequest(wk, mode) {
  if (!hasCoupleRoom()) return toast('Configura primeiro a Arena em Dados!');
  const m = mode === 'deload' ? 'deload' : 'illness';
  const cur = getWeekVoid(wk);
  if (cur && cur.status === 'accepted') return toast('Esta semana já está em pausa/anulada.');
  if (cur && cur.status === 'pending') return toast('Já existe um pedido pendente para esta semana.');
  const me = DUO.me || P.defaultName;
  const obj = { status: 'pending', mode: m, requestedBy: me, ts: Date.now() };
  DUO.tugVoid = DUO.tugVoid || {};
  DUO.tugVoid[wk] = obj;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (!updateArenaDOM()) R();
  renderBnav();
  const isDl = m === 'deload';
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/tugVoid/${wk}.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj)
    });
    await duoPushWorkout(null, null, S(), {
      type: 'tugvoid', who: me,
      text: isDl
        ? `🛌 ${me} pediu Semana de Descarga do Casal (pausa Boss e Cabo de Guerra). Entra na Arena para confirmar.`
        : `🤒 ${me} pediu para anular o Cabo de Guerra desta semana (doença/imprevisto). Entra na Arena para aceitar ou recusar.`,
      d: td(), ts: Date.now()
    });
  } catch (e) {}
  toast(isDl ? '🛌 Pedido de Descarga do Casal enviado! Aguarda confirmação.' : '🤒 Pedido enviado! Só fica anulado quando o parceiro aceitar.');
  duoPoll(true);
}

async function tugVoidAccept(wk) {
  if (!hasCoupleRoom()) return;
  const me = DUO.me || P.defaultName;
  const cur = getWeekVoid(wk);
  if (!cur || cur.status !== 'pending') return;
  if (cur.requestedBy === me) return toast('Tem de ser o outro jogador a aceitar o pedido!');
  const isDl = cur.mode === 'deload';
  const obj = { ...cur, status: 'accepted', acceptedBy: me, acceptedTs: Date.now() };
  DUO.tugVoid = DUO.tugVoid || {};
  DUO.tugVoid[wk] = obj;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (!updateArenaDOM()) R();
  renderBnav();
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/tugVoid/${wk}.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj)
    });
    await duoPushWorkout(null, null, S(), {
      type: 'tugvoid', who: me,
      text: isDl
        ? `🛌 ${me} confirmou a Semana de Descarga do Casal! Boss e Cabo de Guerra em pausa — Tiers, Pressão e Streak de Casal protegidos.`
        : `🤝 ${me} aceitou anular o Cabo de Guerra desta semana. Não conta para a Taça Anual — as melhoras!`,
      d: td(), ts: Date.now()
    });
  } catch (e) {}
  toast(isDl ? '🛌 Semana de Descarga do Casal ativa! Boss e Cabo de Guerra em pausa.' : '🤝 Cabo de Guerra desta semana anulado por acordo mútuo.');
  duoPoll(true);
}

async function tugVoidDecline(wk) {
  if (!hasCoupleRoom()) return;
  const me = DUO.me || P.defaultName;
  const cur = getWeekVoid(wk);
  if (!cur || cur.status !== 'pending') return;
  const wasMine = (cur.requestedBy === me);
  const isDl = cur.mode === 'deload';
  if (DUO.tugVoid) delete DUO.tugVoid[wk];
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (!updateArenaDOM()) R();
  renderBnav();
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/tugVoid/${wk}.json`, { method: 'DELETE' });
    bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
    if (!wasMine) {
      await duoPushWorkout(null, null, S(), {
        type: 'tugvoid', who: me,
        text: isDl
          ? `⚔️ ${me} recusou a Semana de Descarga — Boss e Cabo de Guerra continuam ativos!`
          : `⚔️ ${me} recusou anular o Cabo de Guerra desta semana — o duelo continua!`,
        d: td(), ts: Date.now()
      });
    }
  } catch (e) {}
  toast(wasMine ? 'Pedido cancelado.' : 'Pedido recusado — a semana continua ativa!');
  duoPoll(true);
}

async function tugVoidReqReactivate(wk) {
  if (!hasCoupleRoom()) return;
  const me = DUO.me || P.defaultName;
  const cur = getWeekVoid(wk);
  if (!cur || cur.status !== 'accepted') return;
  const isDl = cur.mode === 'deload';
  const obj = { ...cur, reactivateBy: me, reactivateTs: Date.now() };
  DUO.tugVoid[wk] = obj;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (!updateArenaDOM()) R();
  renderBnav();
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/tugVoid/${wk}.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj)
    });
    await duoPushWorkout(null, null, S(), {
      type: 'tugvoid', who: me,
      text: isDl
        ? `⚔️ ${me} pediu para terminar a pausa de Descarga e reativar Boss + Cabo de Guerra. Entra na Arena para confirmar.`
        : `⚔️ ${me} pediu para voltar a contar o Cabo de Guerra desta semana. Entra na Arena para confirmar.`,
      d: td(), ts: Date.now()
    });
  } catch (e) {}
  toast('⏳ Pedido de reativação enviado ao parceiro.');
  duoPoll(true);
}

async function tugVoidAcceptReactivate(wk) {
  if (!hasCoupleRoom()) return;
  const me = DUO.me || P.defaultName;
  const cur = getWeekVoid(wk);
  if (!cur || cur.status !== 'accepted' || !cur.reactivateBy || cur.reactivateBy === me) return;
  const isDl = cur.mode === 'deload';
  delete DUO.tugVoid[wk];
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (!updateArenaDOM()) R();
  renderBnav();
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/tugVoid/${wk}.json`, { method: 'DELETE' });
    await duoPushWorkout(null, null, S(), {
      type: 'tugvoid', who: me,
      text: isDl
        ? `🔥 ${me} aceitou terminar a pausa de Descarga! Boss e Cabo de Guerra voltaram a contar.`
        : `🔥 ${me} aceitou reativar o Cabo de Guerra desta semana! O duelo voltou a contar.`,
      d: td(), ts: Date.now()
    });
  } catch (e) {}
  toast(isDl ? '🔥 Boss e Cabo de Guerra reativados!' : '🔥 Cabo de Guerra reativado para esta semana!');
  duoPoll(true);
}

async function tugVoidCancelReactivate(wk) {
  if (!hasCoupleRoom()) return;
  const cur = getWeekVoid(wk);
  if (!cur || cur.status !== 'accepted') return;
  const obj = { status: 'accepted', mode: cur.mode || 'illness', requestedBy: cur.requestedBy, acceptedBy: cur.acceptedBy, ts: cur.ts, acceptedTs: cur.acceptedTs };
  DUO.tugVoid[wk] = obj;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (!updateArenaDOM()) R();
  renderBnav();
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/tugVoid/${wk}.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj)
    });
    bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
  } catch (e) {}
  toast('Pausa mantida para esta semana.');
  duoPoll(true);
}

function renderTugVoidHTML(wk, peerName) {
  const me = DUO.me || P.defaultName;
  const outro = peerName || getPeerFallbackName();
  const v = getWeekVoid(wk);

  if (!v) {
    return `<div class="g2">
      <button class="g btn-xs" onclick="tugVoidRequest(${wk},'illness')">🤒 Doença (anular duelo)</button>
      <button class="g btn-xs" onclick="tugVoidRequest(${wk},'deload')">🛌 Descarga (Boss + duelo)</button>
    </div>`;
  }

  const isDl = v.mode === 'deload';

  if (v.status === 'pending') {
    if (v.requestedBy === me) {
      return `<div class="tug-void-card tug-void-pending">
        <div class="t-gold fw-b">⏳ ${isDl ? 'Pedido de Descarga do Casal enviado' : 'Pedido enviado para anular esta semana'}</div>
        <div class="t-dim">À espera que <b>${esc(outro)}</b> confirme. ${isDl ? 'Quando aceitar, o Boss e o Cabo de Guerra entram em pausa.' : 'Enquanto não confirmar, o Cabo de Guerra continua normal.'}</div>
        <button class="g btn-xs btn-full" onclick="tugVoidDecline(${wk})">Cancelar pedido</button>
      </div>`;
    }
    return `<div class="tug-void-card tug-void-pending">
      <div class="t-gold fw-b">${isDl ? `🛌 ${esc(v.requestedBy)} pediu Semana de Descarga do Casal` : `🤒 ${esc(v.requestedBy)} pediu para anular o Cabo de Guerra desta semana`}</div>
      <div class="t-dim">${isDl ? 'Se aceitares, o <b>Boss</b> e o <b>Cabo de Guerra</b> entram em pausa até Segunda-feira (Tiers, Pressão e Streak de Casal ficam protegidos).' : 'Se aceitares, esta semana não conta para a Taça Anual nem para o duelo (os treinos e o Boss continuam normais).'}</div>
      <div class="g2">
        <button class="b btn-xs" onclick="tugVoidAccept(${wk})">✅ Aceitar${isDl ? ' Descarga' : ' (não contar)'}</button>
        <button class="g btn-xs btn-danger" onclick="tugVoidDecline(${wk})">❌ Recusar</button>
      </div>
    </div>`;
  }

  if (v.status === 'accepted') {
    if (v.reactivateBy && v.reactivateBy !== me) {
      return `<div class="tug-void-card tug-void-pending">
        <div class="t-gold fw-b">⚔️ ${esc(v.reactivateBy)} pediu para reativar ${isDl ? 'Boss + Cabo de Guerra' : 'o Cabo de Guerra'} desta semana</div>
        <div class="g2">
          <button class="b btn-xs" onclick="tugVoidAcceptReactivate(${wk})">✅ Aceitar reativar</button>
          <button class="g btn-xs" onclick="tugVoidCancelReactivate(${wk})">Manter pausa</button>
        </div>
      </div>`;
    }
    if (v.reactivateBy === me) {
      return `<div class="tug-void-card tug-void-active">
        <div class="t-gold fw-b">⏳ Pediste para reativar ${isDl ? 'Boss + Cabo de Guerra' : 'o Cabo de Guerra'}</div>
        <div class="t-dim">À espera de confirmação de <b>${esc(outro)}</b>.</div>
        <button class="g btn-xs btn-full" onclick="tugVoidCancelReactivate(${wk})">Cancelar pedido</button>
      </div>`;
    }
    return `<div class="tug-void-card tug-void-active">
      <div class="row-between">
        <span class="fw-b">${isDl ? '🛌 Semana de Descarga do Casal' : '🤒 Semana anulada por acordo mútuo'}</span>
        <span class="chip">${isDl ? 'Trégua' : 'Não conta'}</span>
      </div>
      <div class="t-dim">Acordado entre <b>${esc(v.requestedBy)}</b> e <b>${esc(v.acceptedBy)}</b>. ${isDl ? 'Boss, Cabo de Guerra, Pressão e Streak de Casal protegidos — volta ao normal na Segunda-feira.' : 'Não conta para a Taça Anual — volta ao normal na Segunda-feira.'}</div>
      <button class="g btn-xs" style="align-self:flex-start" onclick="tugVoidReqReactivate(${wk})">↩ Pedir para reativar</button>
    </div>`;
  }
  return '';
}

function getCupWins(my, p, weekEnded) {
  let myWins = 0, peerWins = 0;
  if (!p) return { myWins, peerWins };
  Object.entries(DUO.hist || {}).forEach(([wkKey, obj]) => {
    const w = +wkKey;
    if (!obj || w < CUP_START_WK) return;
    if (isWeekVoided(w)) return;
    if (w > my.wk || (w === my.wk && !weekEnded)) return;
    const rm = obj[DUO.me] ? (+obj[DUO.me].rel || 0) : 0;
    const rp = obj[p.name] ? (+obj[p.name].rel || 0) : 0;
    if (rm > rp) myWins++;
    else if (rp > rm) peerWins++;
  });
  return { myWins, peerWins };
}

function getSeasonInfo(wk) {
  const midDate = dstr(wk * 7 - 1); // quarta-feira da semana
  const yr = +midDate.slice(0, 4) || 2026;
  const mo = +midDate.slice(5, 7) || 1;
  const q = Math.floor((mo - 1) / 3) + 1;
  const names = ['', 'Inverno', 'Primavera', 'Verão', 'Outono'];
  const icos = ['', '❄️', '🌸', '☀️', '🍂'];
  return { key: `${yr}-Q${q}`, year: yr, q, name: names[q], ico: icos[q], label: `${icos[q]} ${names[q]} ${yr}` };
}

function getSeasonWeeksLeft(curWk) {
  const curS = getSeasonInfo(curWk).key;
  let left = 0;
  for (let w = curWk; w <= curWk + 16; w++) {
    if (getSeasonInfo(w).key === curS) left++;
    else break;
  }
  return left;
}

function getCoupleWeekStreak(my, p) {
  const me = DUO.me || P.defaultName;
  const outro = (p && p.name) ? p.name : getPeerFallbackName();
  const metEntry = e => {
    if (!e) return false;
    if (e.trades != null) return (+e.trades || 0) >= 3;
    return (+e.xp || 0) >= 400 || (+e.rel || 0) >= 50;
  };
  let streak = 0;
  for (let w = my.wk - 1; w >= Math.max(CUP_START_WK - 20, my.wk - 60); w--) {
    if (isWeekVoided(w)) continue;
    const obj = DUO.hist && DUO.hist[w];
    if (!obj) break;
    if (metEntry(obj[me]) && metEntry(obj[outro])) streak++;
    else break;
  }
  const peerActive = p && p.wk === my.wk;
  const myCnt = my.wkAllTrades != null ? my.wkAllTrades : my.wkTrades;
  const peerCnt = peerActive ? (p.wkAllTrades != null ? +p.wkAllTrades : (+p.wkTrades || 0)) : 0;
  if (myCnt >= 3 && peerCnt >= 3) streak++;
  return { streak, myCnt, peerCnt };
}

async function saveSeasonReward(seasonKey) {
  if (!hasCoupleRoom()) return;
  const inp = $('#seasonRewInp_' + seasonKey);
  const txt = (inp?.value || '').trim();
  if (!txt) return toast('Escreve a recompensa / atividade escolhida!');
  DUO.seasonRewards = DUO.seasonRewards || {};
  DUO.seasonRewards[seasonKey] = { text: txt, by: DUO.me || P.defaultName, ts: Date.now() };
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  try {
    await fetch(`${DUO.url}/rooms/${DUO.room}/meta/seasonRewards/${encodeURIComponent(seasonKey)}.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(DUO.seasonRewards[seasonKey])
    });
    bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
    sendPartnerPush('🏆 Prémio de Temporada!', `🎉 ${DUO.me} definiu o prémio da temporada: "${txt}"`);
  } catch (e) {}
  toast('🏆 Prémio da temporada guardado!');
  openCupHistoryModal();
}

function openCupHistoryModal() {
  const old = $('#cupModal'); if (old) old.remove();
  const s = S(), my = getMyWeekStats(s), p = DUO.peer;
  const me = DUO.me || P.defaultName;
  const outro = (p && p.name) ? p.name : getPeerFallbackName();
  const dow = new Date().getDay(), weekEnded = (dow === 6 || dow === 0);
  const wins = getCupWins(my, p, weekEnded);
  const coupleStk = getCoupleWeekStreak(my, p);
  const curSeason = getSeasonInfo(my.wk);
  const wksLeft = getSeasonWeeksLeft(my.wk);

  // Recolhe histórico semanal (>= CUP_START_WK) agrupado também por temporada
  const weekRows = [];
  const seasons = {};
  seasons[curSeason.key] = { info: curSeason, myW: 0, peerW: 0, ties: 0, isCurrent: true };

  const allWks = new Set(Object.keys(DUO.hist || {}).map(Number).concat(Object.keys(DUO.tugVoid || {}).map(Number)));
  [...allWks].filter(w => isFinite(w) && w >= CUP_START_WK && (w < my.wk || (w === my.wk && weekEnded))).sort((a, b) => b - a).forEach(w => {
    const sInfo = getSeasonInfo(w);
    if (!seasons[sInfo.key]) seasons[sInfo.key] = { info: sInfo, myW: 0, peerW: 0, ties: 0, isCurrent: sInfo.key === curSeason.key };
    const voided = isWeekVoided(w);
    const obj = (DUO.hist && DUO.hist[w]) || {};
    const rm = obj[me] ? (+obj[me].rel || 0) : 0;
    const rp = obj[outro] ? (+obj[outro].rel || 0) : 0;
    const tot = rm + rp;
    if (!voided && !(tot > 0)) return;
    const myPct = tot > 0 ? Math.min(92, Math.max(8, Math.round((rm / tot) * 100))) : 50;
    let res = 'tie';
    if (voided) res = 'void';
    else if (rm > rp) { res = 'me'; seasons[sInfo.key].myW++; }
    else if (rp > rm) { res = 'peer'; seasons[sInfo.key].peerW++; }
    else seasons[sInfo.key].ties++;
    weekRows.push({ w, d0: fd(dstr(w * 7 - 3)), d1: fd(dstr(w * 7 + 1)), rm, rp, myPct, res, sInfo });
  });

  const meCol = P.isMidina ? '#38bdf8' : '#39ff88';
  const rvCol = P.isMidina ? '#39ff88' : '#38bdf8';
  const seasonList = Object.values(seasons).sort((a, b) => a.info.key < b.info.key ? 1 : -1);
  const curSObj = seasons[curSeason.key];
  const curRew = DUO.seasonRewards && DUO.seasonRewards[curSeason.key];

  const o = document.createElement('div');
  o.id = 'cupModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="c c-hi modal-box tl col" style="max-width:430px;max-height:88vh;overflow-y:auto">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-gold fw-b">🏆 Taça &amp; Temporadas Trimestrais</div>
        <div class="t-lg fw-b hud-font">${esc(me)} ${wins.myWins} – ${wins.peerWins} ${esc(outro)}</div>
      </div>
      <button class="g btn-xs btn-sq" onclick="document.getElementById('cupModal').remove()">✕</button>
    </div>

    <div class="subbox col-sm">
      <div class="row-between">
        <b class="t-xs t-acc">💞 Streak de Casal Semanal</b>
        <span class="chip ${coupleStk.streak > 0 ? 'chip-ok' : ''}">${coupleStk.streak} ${coupleStk.streak === 1 ? 'semana' : 'semanas'}</span>
      </div>
      <div class="t-xxs t-dim">Meta semanal: 3+ treinos cada · Esta semana: <b class="t-soft">${esc(me)} ${coupleStk.myCnt}/3</b> · <b class="t-soft">${esc(outro)} ${coupleStk.peerCnt}/3</b></div>
    </div>

    <div class="subbox col-sm" style="border-color:rgba(255,209,102,0.4)">
      <div class="row-between">
        <b class="t-xs t-gold">${curSeason.label} (Atual)</b>
        <span class="t-xxs t-dim">⏳ ${wksLeft} sem. restantes</span>
      </div>
      <div class="row-between mt1">
        <span class="t-sm fw-b hud-font num"><span style="color:${meCol}">${esc(me)} ${curSObj.myW}</span> – <span style="color:${rvCol}">${curSObj.peerW} ${esc(outro)}</span></span>
        <span class="t-xxs t-mut">Vencedor escolhe prémio</span>
      </div>
      ${curRew ? `<div class="t-xs t-soft mt1">🎁 Prémio em jogo: <b>${esc(curRew.text)}</b></div>` : ''}
      <div class="row mt1">
        <input id="seasonRewInp_${curSeason.key}" class="i i-sm f1" placeholder="Prémio / atividade à escolha do vencedor..." value="${curRew ? esc(curRew.text) : ''}">
        <button class="b btn-xs shrink0" onclick="saveSeasonReward('${curSeason.key}')">Guardar</button>
      </div>
    </div>

    ${seasonList.filter(x => !x.isCurrent && (x.myW + x.peerW > 0)).length ? `<div class="col-sm">
      <div class="t-xxs upper t-dim fw-b">🏅 Temporadas Anteriores</div>
      ${seasonList.filter(x => !x.isCurrent && (x.myW + x.peerW > 0)).map(x => {
        const wName = x.myW > x.peerW ? me : x.peerW > x.myW ? outro : 'Empate';
        const rew = DUO.seasonRewards && DUO.seasonRewards[x.info.key];
        const canEdit = (wName === me || wName === 'Empate');
        return `<div class="subbox col-sm">
          <div class="row-between t-xs">
            <b>${x.info.label}</b>
            <b class="t-gold">${wName === 'Empate' ? '🤝 Empate' : `🏆 ${esc(wName)}`} (${x.myW}–${x.peerW})</b>
          </div>
          ${rew ? `<div class="t-xxs t-soft">🎁 Escolha do vencedor: <b>${esc(rew.text)}</b></div>` : (canEdit ? `<div class="row mt1"><input id="seasonRewInp_${x.info.key}" class="i i-sm f1" placeholder="Escolhe o teu prémio de campeão..."><button class="b btn-xs shrink0" onclick="saveSeasonReward('${x.info.key}')">Escolher</button></div>` : `<div class="t-xxs t-mut">À espera da escolha de ${esc(wName)}</div>`)}
        </div>`;
      }).join('')}
    </div>` : ''}

    <div class="col-sm">
      <div class="t-xxs upper t-dim fw-b">📊 Histórico Semana a Semana (${weekRows.length})</div>
      <div class="run-list-wrap" style="max-height:34vh">
        ${weekRows.length ? weekRows.map(r => {
          const badge = r.res === 'void' ? (isWeekDeload(r.w) ? '<span class="t-xxs t-gold">🛌 Descarga</span>' : '<span class="t-xxs t-mut">🤒 Anulada</span>')
            : r.res === 'me' ? `<span class="t-xxs fw-b t-acc">🏅 ${esc(me)}</span>`
            : r.res === 'peer' ? `<span class="t-xxs fw-b t-soft">🏅 ${esc(outro)}</span>`
            : '<span class="t-xxs t-gold">🤝 Empate</span>';
          return `<div class="cup-wk-row">
            <div class="row-between t-xxs">
              <span class="t-dim">${r.d0} – ${r.d1} · ${r.sInfo.ico}</span>
              ${badge}
            </div>
            ${r.res !== 'void' ? `<div class="cup-mini-bar mt1" style="--cm-l:${meCol};--cm-r:${rvCol}">
              <div class="cup-mini-fill" style="width:${r.myPct}%"></div>
              <span class="cup-mini-txt num">${r.myPct}% · ${fm(r.rm)}× vs ${fm(r.rp)}× · ${100 - r.myPct}%</span>
            </div>` : ''}
          </div>`;
        }).join('') : `<div class="subbox t-xs t-mut tc">Ainda sem semanas concluídas registadas na Taça.</div>`}
      </div>
    </div>

    <button class="b btn-sm btn-full mt1" onclick="document.getElementById('cupModal').remove()">Fechar</button>
  </div>`;
  document.body.append(o);
}

let _lastPresTs = 0;
function pingTrainingPresence(force) {
  if (!hasCoupleRoom()) return;
  const now = Date.now();
  if (!force && (now - _lastPresTs) < 180000) return;
  _lastPresTs = now;
  const me = DUO.me || P.defaultName;
  fetch(`${DUO.url}/rooms/${DUO.room}/presence/${encodeURIComponent(me)}.json`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ who: me, day, ts: now })
  }).catch(() => {});
  bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`, now);
}

function clearTrainingPresence() {
  _lastPresTs = 0;
  if (!hasCoupleRoom()) return;
  const me = DUO.me || P.defaultName;
  fetch(`${DUO.url}/rooms/${DUO.room}/presence/${encodeURIComponent(me)}.json`, { method: 'DELETE' }).catch(() => {});
  bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
}

function getPartnerPresence() {
  if (!DUO || !DUO.presence) return null;
  const me = DUO.me || P.defaultName;
  const now = Date.now();
  for (const [k, v] of Object.entries(DUO.presence)) {
    if (!v || k === me || v.who === me) continue;
    const age = now - (+v.ts || 0);
    if (age >= 0 && age <= 25 * 60 * 1000) return v;
  }
  return null;
}

function renderLivePresenceHTML() {
  const pres = getPartnerPresence();
  if (!pres) return '';
  const mins = Math.max(1, Math.round((Date.now() - (+pres.ts || 0)) / 60000));
  return `<div class="ar-live-bar">
    <div class="row" style="gap:7px;min-width:0">
      <span class="ar-live-dot"></span>
      <div class="t-xs trunc"><b>${esc(pres.who)}</b> está a treinar agora <span class="t-dim">(${esc(pres.day || 'Treino')} · há ${mins}m)</span></div>
    </div>
    <button class="b btn-xs shrink0" onclick="duoSendSupportBuff(this)">⚡ Dar Buff</button>
  </div>`;
}

async function duoSendSupportBuff(btn) {
  if (!hasCoupleRoom()) return;
  if (btn) { btn.disabled = true; btn.textContent = '⚡ Enviado!'; }
  const msg = `⚡ ${DUO.me} enviou-te um Buff de Apoio a meio do treino! Força máxima! 💪`;
  await duoPushWorkout(null, null, S(), { type: 'buff', who: DUO.me, text: msg, d: td(), ts: Date.now() });
  toast('⚡ Buff de Apoio enviado ao parceiro!');
}

function hasArenaAlert() {
  if (LEAGUE.enabled && DUO.url) {
    const myS = getMySlug();
    const lgEv = (LEAGUE.feed || []).find(e => e && e.slug !== myS && e.who !== (DUO.me || P.defaultName));
    if (lgEv && +lgEv.ts > (+LEAGUE.seenTs || 0)) return true;
    try {
      const mbSt = computeMegaBossState(S());
      if (mbSt && !mbSt.isPreSeason && mbSt.dead && !mbSt.claimed && mbSt.myContributed) return true;
    } catch (e) {}
  }
  if (!hasCoupleRoom()) return false;
  try {
    const s = S(), my = getMyWeekStats(s), p = DUO.peer;
    const peerActive = p && p.wk === my.wk;
    const pRel = peerActive ? (+p.rel || 0) : 0, pXP = peerActive ? (+p.wkXP || 0) : 0;
    const tier = getActiveBossTier(my.wk);
    const { maxHP: bossMaxHP } = getBossMaxHP(my.wk, tier);
    const bothRaced = my.wkHasRace && peerActive && !!p.wkHasRace;
    const bossDead = (my.wkXP + pXP + (bothRaced ? 500 : 0)) >= bossMaxHP;
    const claimed = !!(DUO.claims && DUO.claims[my.wk + '|' + DUO.me]);
    if (!isWeekDeload(my.wk) && bossDead && !claimed) return true;

    const me = DUO.me || P.defaultName;
    const v = getWeekVoid(my.wk);
    if (v && v.status === 'pending' && v.requestedBy && v.requestedBy !== me) return true;
    if (v && v.status === 'accepted' && v.reactivateBy && v.reactivateBy !== me) return true;

    const tugVoided = isWeekVoided(my.wk);
    const dow = new Date().getDay(), weekEnded = (dow === 6 || dow === 0);
    const leader = my.rel > pRel ? me : pRel > my.rel ? (p ? p.name : 'Parceiro') : 'Empate';
    const b = getBetData();
    if (b.status === 'negotiating' && b.proposedBy && b.proposedBy !== me) return true;
    const bs = resolveBetState(b, my.wk, weekEnded, leader, p ? p.name : '', tugVoided);
    if (bs.isPending && !bs.isVoided && bs.winner === me) return true;

    const latestPartnerEv = (DUO.feed || []).find(e => e.who !== me);
    if (latestPartnerEv && latestPartnerEv.ts > (DUO.seenTs || 0)) return true;
  } catch (e) {}
  return false;
}

function saveDuoCfg() {
  const u = ($('#duoUrl')?.value || '').trim().replace(/\/+$/, '');
  const r = ($('#duoRoom')?.value || 'joao-midina').trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const m = ($('#duoMe')?.value || P.defaultName).trim();
  if (u && !/^https:\/\/.*\.firebaseio\.com$|^https:\/\/.*\.firebasedatabase\.app$/.test(u)) {
    return toast('⚠️ O URL do Firebase deve terminar em .firebaseio.com ou .firebasedatabase.app');
  }
  DUO.url = u; DUO.room = r || 'joao-midina'; DUO.me = m || P.defaultName;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  D.duo = { url: DUO.url, room: DUO.room, me: DUO.me };
  save();
  toast('⚔️ Arena de Casal guardada!');
  duoPushWorkout(null, null, S()).then(() => duoPoll(true));
  if (DUO.url && fbSyncEnabled()) fbCloudPull(false);
  R();
}

function getMyWeekStats(s) {
  const T = dnum(td()), wk = wkn(T), w0 = wk * 7 - 3;
  const wkSS = D.ss.filter(x => { const n = dnum(x.d); return n >= w0 && n <= w0 + 6; });
  const duelSS = wkSS.filter(x => dnum(x.d) <= w0 + 4);
  const bm = bossMult();
  const wkWorkDmg = wkSS.reduce((a, x) => {
    const gx = s.sx.get(x) || {};
    return a + Math.round(((gx.x || 0) + (gx.prCrit || 0) + (+x.comboDmg || 0)) * bm);
  }, 0);
  const wkRaces = (D.races || []).filter(r => { if (!(+r.sec > 0)) return false; const n = dnum(r.d); return n >= w0 && n <= w0 + 6; });
  const wkRaceDmg = wkRaces.reduce((a, r) => a + (((s.racesMeta && s.racesMeta.map.get(r)) || {}).bossDmg || 0), 0);
  const wkXP = Math.round(wkWorkDmg + wkRaceDmg);
  const wkHasRace = wkRaces.length > 0;
  const wkAllTrades = wkSS.length + wkRaces.length;
  let wkVolRaw = 0, wkKm = 0, wkCardioEq = 0;

  duelSS.forEach(x => {
    const sKg = swt(x);
    wkKm += extractRunMetrics(x.ex).km;
    (x.ex || []).forEach(e => {
      const n = nz(e.n);
      const isSpecialCardio = (n === 'cooper' || n.includes('cooper')) || (P.specialCardioXP && (n.includes('3.1') || n.includes('3,1')));
      const v = isSpecialCardio ? 0 : volE(e, sKg);
      if (v > 0) {
        wkVolRaw += v;
      } else {
        wkCardioEq += xpE(e, sKg) * XP_DIV;
      }
    });
  });

  const wkVol = Math.round(wkVolRaw);
  wkKm = Math.round(wkKm * 10) / 10;
  const kg = getLatestWeight() || +D.p.kg || 65;
  const rel = Math.round((((wkVol + wkCardioEq) / kg) * (+P.relBoost || 1)) * 10) / 10;
  return { wk, wkTrades: duelSS.length, wkAllTrades, wkVol, wkXP, wkKm, kg, rel, wkHasRace };
}

/* Push OneSignal */
const ONESIGNAL_APP_ID = '11ca6332-c030-4123-b9af-aaedb678c531';
const PUSH_WORKER_URL = 'https://gymrpg-push.joaocarlosrochasoares.workers.dev/';
const PARTNER_URL = P.partnerUrl;
const myPushId = () => P.isFriendsApp ? getMySlug() : nz(DUO.me || P.defaultName);
const partnerPushId = () => {
  if (!P.isFriendsApp) return myPushId() === 'joao' ? 'midina' : 'joao';
  if (!hasCoupleRoom()) return '';
  const pName = (DUO.peer && DUO.peer.name) || DUO.partnerName || '';
  if (!pName) return '';
  const lgPeer = Object.values(LEAGUE.players || {}).find(x => x && nz(x.name) === nz(pName));
  return (lgPeer && lgPeer.slug) || slugify(pName);
};
let pushInitErr = '', _pushInited = false;

function initPush() {
  if (!ONESIGNAL_APP_ID || isOnboardingNeeded() || _pushInited) return;
  _pushInited = true;
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  OneSignalDeferred.push(async function (OneSignal) {
    try {
      const dir = location.pathname.replace(/[^/]*$/, '');
      await OneSignal.init({
        appId: ONESIGNAL_APP_ID,
        serviceWorkerPath: (dir + 'push/onesignal/OneSignalSDKWorker.js').replace(/^\//, ''),
        serviceWorkerParam: { scope: dir + 'push/onesignal/' }
      });
      if (OneSignal.Notifications.permission) await OneSignal.login(myPushId());
    } catch (e) { _pushInited = false; pushInitErr = (e && e.message) ? e.message : String(e); }
  });
}

function enablePush() {
  if (!_pushInited) initPush();
  if (pushInitErr) return toast('⚠️ Erro ao iniciar OneSignal: ' + pushInitErr);
  toast('⏳ A ligar notificações...');
  let done = false;
  const t = setTimeout(() => { if (!done) toast('⚠️ O OneSignal não respondeu (confirma se a app está instalada e se push/onesignal/OneSignalSDKWorker.js existe).'); }, 5000);
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  OneSignalDeferred.push(async function (OneSignal) {
    try {
      await OneSignal.Notifications.requestPermission();
      await OneSignal.User.PushSubscription.optIn();
      await OneSignal.login(myPushId());
      done = true; clearTimeout(t);
      toast('🔔 Notificações Push ativadas para ' + (DUO.me || P.defaultName) + '!');
      R();
    } catch (e) { done = true; clearTimeout(t); toast('⚠️ Erro Push: ' + ((e && e.message) ? e.message : String(e))); }
  });
}

function sendPartnerPush(title, body) {
  const to = partnerPushId();
  if (!PUSH_WORKER_URL || !body || !to) return;
  fetch(PUSH_WORKER_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to, title: title || 'GYM RPG · Arena de Casal', body, url: P.isFriendsApp ? myAppUrl() : (PARTNER_URL || undefined) })
  }).catch(() => {});
}

function sendUserPush(toSlug, title, body) {
  if (!PUSH_WORKER_URL || !body || !toSlug || toSlug === myPushId()) return;
  const baseOrigin = location.origin;
  const targetUrl = toSlug === 'joao' ? (baseOrigin + '/GYM-RPG/')
    : toSlug === 'midina' ? (baseOrigin + '/GYM-RPG-Lov/')
    : (baseOrigin + '/GYM-RPG-Amigos/');
  fetch(PUSH_WORKER_URL, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: toSlug, title: title || 'GYM RPG · Liga de Amigos', body, url: targetUrl })
  }).catch(() => {});
}

function sendLeaguePush(title, body) {
  if (!PUSH_WORKER_URL || !body) return;
  const myId = myPushId();
  const targets = Object.keys(LEAGUE.players || {}).filter(sl => sl && sl !== myId);
  targets.forEach(to => sendUserPush(to, title || 'GYM RPG · Liga de Amigos', body));
}

function fmtEvDet(vol, km, min, withIcon) {
  const v = +vol || 0, k = +km || 0, m = +min || 0;
  const kmTxt = k > 0 ? `${withIcon ? '🏃 ' : ''}${fmKm(k)} km${m > 0 ? ` (${fmtMin(m)})` : ''}` : '';
  if (v > 0 && k > 0) return `${fx(v)} kg · ${kmTxt}`;
  if (k > 0) return kmTxt;
  return `${fx(v)} kg`;
}

function buildWorkoutEvent(ns, g, s1, ts) {
  const rmRun = extractRunMetrics(ns.ex);
  const rKm = rmRun.km, rMin = rmRun.min;
  return {
    type: 'workout', who: DUO.me, day: ns.day, d: ns.d,
    vol: Math.round(g.v), xp: Math.round(g.x), comboDmg: +ns.comboDmg || 0,
    km: Math.round(rKm * 10) / 10, min: Math.round(rMin),
    pr: !!g.pr, lv: s1.lv, ts: ts || Date.now(),
    ex: (ns.ex || []).map(e => ({ n: e.n, s: e.s }))
  };
}

async function duoUpdateEditedWorkout(ns, g, s1, oldS) {
  if (typeof leagueUpdateEditedWorkout === 'function') leagueUpdateEditedWorkout(ns, g, s1, oldS);
  if (!hasCoupleRoom()) return;
  await duoPushWorkout(null, null, s1);
  if (!ns || !g) return;
  try {
    const base = `${DUO.url}/rooms/${DUO.room}`;
    let evList = Array.isArray(DUO.feed) ? DUO.feed.slice() : [];
    if (!evList.length) {
      const r = await fetch(`${base}/events.json`);
      if (r.ok) evList = Object.values((await r.json()) || {});
    }
    const match = evList.find(e =>
      e && e.who === DUO.me && e.type === 'workout' && (
        (ns._evTs && +e.ts === +ns._evTs) ||
        (oldS && e.d === oldS.d && e.day === oldS.day) ||
        (e.d === ns.d && e.day === ns.day)
      )
    );
    if (!match || !match.ts) return;
    ns._evTs = match.ts;
    const updatedEv = Object.assign(buildWorkoutEvent(ns, g, s1, match.ts), { edited: true });
    await fetch(`${base}/events/${match.ts}.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedEv)
    });
    bumpRoomRev(base);
    DUO.feed = (DUO.feed || []).map(e => (e && +e.ts === +match.ts) ? updatedEv : e);
  } catch (e) {}
}

async function duoDeleteWorkoutEvent(rem) {
  if (typeof leagueDeleteWorkoutEvent === 'function') leagueDeleteWorkoutEvent(rem);
  if (!hasCoupleRoom() || !rem) return;
  try {
    const base = `${DUO.url}/rooms/${DUO.room}`;
    let evList = Array.isArray(DUO.feed) ? DUO.feed.slice() : [];
    if (!evList.length) {
      const r = await fetch(`${base}/events.json`);
      if (r.ok) evList = Object.values((await r.json()) || {});
    }
    const match = evList.find(e =>
      e && e.who === DUO.me && e.type === 'workout' && (
        (rem._evTs && +e.ts === +rem._evTs) ||
        (e.d === rem.d && e.day === rem.day)
      )
    );
    if (!match || !match.ts) return;
    await fetch(`${base}/events/${match.ts}.json`, { method: 'DELETE' });
    bumpRoomRev(base);
    DUO.feed = (DUO.feed || []).filter(e => !(e && +e.ts === +match.ts));
  } catch (e) {}
}

async function duoPushWorkout(ns, g, s1, customEv, isRaceActivity) {
  if (typeof leaguePush === 'function' && (!customEv || customEv.type === 'race')) {
    leaguePush(ns, g, s1, customEv && customEv.type === 'race' ? customEv : null);
  }
  if (!hasCoupleRoom()) return;
  const st = getMyWeekStats(s1);
  if (ns || isRaceActivity) { DUO.myLastWorkoutTs = Date.now(); localStorage.setItem(DUO_KEY, JSON.stringify(DUO)); }
  const payload = Object.assign({
    name: DUO.me, gender: P.isMidina ? 'f' : 'm', lv: s1.lv, rank: s1.t, title: D.p.title || '', xp: Math.round(s1.xp), stk: s1.stk,
    kg: st.kg, wk: st.wk, wkTrades: st.wkTrades, wkAllTrades: st.wkAllTrades, wkVol: st.wkVol, wkXP: st.wkXP, wkKm: st.wkKm, rel: st.rel,
    wkHasRace: !!st.wkHasRace,
    lastWorkoutTs: DUO.myLastWorkoutTs || 0,
    ts: Date.now()
  }, buildHeroSnapshot(s1));

  let ev = customEv || null;
  if (!ev && ns && g) {
    ev = buildWorkoutEvent(ns, g, s1, ns._evTs || Date.now());
  }

  try {
    const base = `${DUO.url}/rooms/${DUO.room}`;
    const meKey = fbSafeKey(DUO.me);
    const revTs = Date.now();
    const patchBody = {};
    patchBody[`players/${meKey}`] = payload;
    patchBody[`history/${st.wk}/${meKey}`] = { rel: st.rel, xp: st.wkXP, vol: st.wkVol, km: st.wkKm, trades: st.wkAllTrades };
    patchBody['meta/rev'] = revTs;
    if (ev) patchBody[`events/${ev.ts}`] = ev;
    const pr = await fetch(`${base}.json`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patchBody) });
    if (pr && pr.ok) _duoRev = revTs;
    if (ev) {
      let pushTxt = '';
      if (ev.type === 'taunt' || ev.type === 'boss' || ev.type === 'tugvoid' || ev.type === 'race' || ev.type === 'buff') pushTxt = ev.text;
      else if (ev.type === 'workout') {
        const det = fmtEvDet(ev.vol, ev.km, 0, true);
        const comboTxt = ev.comboDmg > 0 ? ` ⚡ COMBO DE CASAL (+${fx(ev.comboDmg)} HP crítico no Boss)!` : '';
        pushTxt = `⚔️ ${ev.who} concluiu ${ev.day} (${det} · +${fx(ev.xp)} XP)${ev.pr ? ' 💥 CRÍTICO PR (+10%)!' : ''}${comboTxt}`;
      }
      sendPartnerPush('GYM RPG · Arena de Casal', pushTxt);
      if (DUO.feed && DUO.feed.length >= 20) {
        DUO.feed.slice(19).forEach(old => { if (old && old.ts) fetch(`${base}/events/${old.ts}.json`, { method: 'DELETE' }).catch(() => {}); });
      }
    }
  } catch (e) {}
}

async function duoSendTaunt(kind) {
  if (!hasCoupleRoom()) return toast('Configura primeiro a Arena em Dados!');
  const msgs = {
    fire: `🔥 ${DUO.me}: "Bora treinar! O Boss da semana não se derrota sozinho!"`,
    crown: `👑 ${DUO.me} mandou-te uma salva de palmas pelo teu grande treino!`,
    eyes: `👀 ${DUO.me}: "Cuidado que estou a passar-te à frente no Cabo de Guerra..."`
  };
  await duoPushWorkout(null, null, S(), { type: 'taunt', kind, who: DUO.me, text: msgs[kind], d: td(), ts: Date.now() });
  toast('⚡ Mensagem enviada para o telemóvel do parceiro!');
  duoPoll(true);
}

let _claimingBoss = false;
async function duoClaimBoss(wk) {
  if (_claimingBoss) return;
  if (isWeekDeload(wk)) return toast('🛌 Boss em pausa durante a Semana de Descarga.');
  const claimKey = wk + '|' + DUO.me;
  if (DUO.claims && DUO.claims[claimKey]) return toast('Já recolheste o baú desta semana!');
  _claimingBoss = true;
  D.px = (+D.px || 0) + 200;
  DUO.claims = DUO.claims || {};
  DUO.claims[claimKey] = true;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  D.duo = { url: DUO.url, room: DUO.room, me: DUO.me, ...(DUO.partnerName ? { partnerName: DUO.partnerName } : {}) };
  save();
  flushCloudNow();

  const bIdx = Math.abs(wk) % BOSSES.length;
  const [rawName] = BOSSES[bIdx];
  let revealedLoot = null;
  let defeatedTier = getActiveBossTier(wk);
  let isFirstOpener = false;

  try {
    const base = `${DUO.url}/rooms/${DUO.room}`;
    await fetch(`${base}/claims/${wk}_${encodeURIComponent(DUO.me)}.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(true)
    });

    // Verifica se o parceiro já abriu o baú e sorteou o prémio desta semana
    let existingTrophy = null;
    try {
      const trRes = await fetch(`${base}/trophies/${wk}.json`);
      if (trRes.ok) existingTrophy = await trRes.json();
    } catch (e) {}

    if (existingTrophy && existingTrophy.loot) {
      revealedLoot = existingTrophy.loot;
      defeatedTier = existingTrophy.tier || defeatedTier;
    } else {
      isFirstOpener = true;
      let poolForRoll = getLootPool();
      try {
        const lpRes = await fetch(`${base}/meta/lootPool.json`);
        if (lpRes.ok) {
          const remotePool = normalizeLootPool(await lpRes.json());
          if (remotePool.length) {
            poolForRoll = remotePool;
            DUO.lootPool = remotePool;
          }
        }
      } catch (e) {}

      const myClaim = getMyWeekStats(S()), pClaim = DUO.peer;
      const pClaimXP = (pClaim && pClaim.wk === wk) ? (+pClaim.wkXP || 0) : 0;
      const bothRClaim = myClaim.wkHasRace && pClaim && pClaim.wk === wk && !!pClaim.wkHasRace;
      const { maxHP: claimMaxHP } = getBossMaxHP(wk, defeatedTier);
      const claimOk = getOverkillInfo(myClaim.wkXP + pClaimXP + (bothRClaim ? 500 : 0), claimMaxHP);
      revealedLoot = rollBossLoot(poolForRoll, defeatedTier, claimOk.lootBonus);
      const activePress = getActiveBossPressure(wk);
      let trophyObj = {
        wk, bossIdx: bIdx, boss: rawName, tier: defeatedTier,
        pressure: activePress,
        finisher: existingTrophy ? existingTrophy.finisher : DUO.me,
        d: existingTrophy ? existingTrophy.d : td(),
        openedBy: DUO.me, openedTs: Date.now(),
        loot: revealedLoot
      };
      await fetch(`${base}/trophies/${wk}.json`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(trophyObj)
      });
      // Releitura de confirmação: se ambos clicaram ao mesmo tempo, adota o prémio que ficou gravado no Firebase
      await new Promise(r => setTimeout(r, 260));
      try {
        const verRes = await fetch(`${base}/trophies/${wk}.json`, { cache: 'no-store' });
        if (verRes.ok) {
          const confirmed = await verRes.json();
          if (confirmed && confirmed.loot && confirmed.loot.name) {
            trophyObj = confirmed;
            revealedLoot = confirmed.loot;
            if (confirmed.openedBy && confirmed.openedBy !== DUO.me) isFirstOpener = false;
          }
        }
      } catch (e) {}

      const upRes = await fetch(`${base}/meta/lastBossUpWk.json`);
      const lastUpWk = await upRes.json();
      if (lastUpWk !== wk) {
        const nextTier = defeatedTier + 1;
        DUO.bossTiers = Object.assign(deriveBossTiersFromTrophies(DUO.trophies), DUO.bossTiers || {});
        DUO.bossTiers[bIdx] = Math.max(nextTier, +(DUO.bossTiers[bIdx] || 1));
        const nextPressure = Math.round(((+DUO.bossPressure || 0) + BOSS_PRESSURE_WIN) * 100) / 100;
        const maxAllTiers = Math.max(...Object.values(DUO.bossTiers).map(v => +v || 1));
        await Promise.all([
          fetch(`${base}/meta/bossTiers/${bIdx}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(DUO.bossTiers[bIdx]) }),
          fetch(`${base}/meta/bossPressure.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nextPressure) }),
          fetch(`${base}/meta/bossTier.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(maxAllTiers) }),
          fetch(`${base}/meta/lastBossUpWk.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(wk) })
        ]);
        DUO.bossTier = maxAllTiers;
        DUO.bossPressure = nextPressure;
        DUO.lastBossUpWk = wk;
      }
      DUO.trophies = [trophyObj].concat((DUO.trophies || []).filter(t => +t.wk !== +wk));
      localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
    }
  } catch (e) {}

  if (!revealedLoot) revealedLoot = rollBossLoot(getLootPool(), defeatedTier);

  if (typeof bgPulse === 'function') bgPulse();
  if (typeof heroPulse === 'function') heroPulse();
  playLootFanfare();

  const rar = LOOT_RARITY[revealedLoot.rarity] || LOOT_RARITY.comum;
  const evText = isFirstOpener
    ? `🎁 ${DUO.me} abriu o Baú de ${rawName} e desbloqueou uma recompensa ${rar.label.toUpperCase()}! Abre o teu baú na Arena para revelar (+200 XP)!`
    : `🎁 ${DUO.me} também abriu o Baú de ${rawName} (+200 XP) · Vale: ${revealedLoot.name}!`;

  _claimingBoss = false;
  await duoPushWorkout(null, null, S(), { type: 'boss', who: DUO.me, text: evText, d: td(), ts: Date.now() });
  R();
  showLootModal(revealedLoot, rawName, defeatedTier);
}

function duoViewWeekLoot(wk) {
  const curT = (DUO.trophies || []).find(t => +t.wk === +wk);
  if (curT && curT.loot) {
    showLootModal(curT.loot, curT.boss || 'Boss da Semana', curT.tier || getActiveBossTier(wk));
  } else {
    toast('✅ Baú desta semana já recolhido (+200 XP)');
  }
}

function renderBossChestSVG(opened) {
  if (opened) {
    return `<svg class="ar-chest-svg" viewBox="0 0 180 150" aria-hidden="true">
      <defs>
        <radialGradient id="chGlowO" cx="50%" cy="62%" r="50%">
          <stop offset="0%" stop-color="#fde047" stop-opacity="0.72"/>
          <stop offset="55%" stop-color="#f59e0b" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="chGoldO" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fef08a"/>
          <stop offset="50%" stop-color="#eab308"/>
          <stop offset="100%" stop-color="#a16207"/>
        </linearGradient>
        <linearGradient id="chWoodO" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7c3f1c"/>
          <stop offset="100%" stop-color="#3b1a09"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="96" rx="76" ry="44" fill="url(#chGlowO)"/>
      <path d="M40 72 L24 22 L156 22 L140 72 Z" fill="url(#chGlowO)" opacity="0.85"/>
      <path d="M36 46 Q90 20 144 46 L140 68 Q90 52 40 68 Z" fill="url(#chWoodO)" stroke="url(#chGoldO)" stroke-width="5"/>
      <path d="M58 34 L56 61 M122 34 L124 61" stroke="url(#chGoldO)" stroke-width="5"/>
      <polygon points="90,34 98,46 90,56 82,46" fill="#c084fc" stroke="#fef08a" stroke-width="2"/>
      <rect x="36" y="72" width="108" height="54" rx="10" fill="url(#chWoodO)" stroke="url(#chGoldO)" stroke-width="5"/>
      <line x1="39" y1="90" x2="141" y2="90" stroke="#240e04" stroke-width="2.5"/>
      <line x1="39" y1="108" x2="141" y2="108" stroke="#240e04" stroke-width="2.5"/>
      <rect x="52" y="72" width="10" height="54" fill="url(#chGoldO)"/>
      <rect x="118" y="72" width="10" height="54" fill="url(#chGoldO)"/>
      <ellipse cx="90" cy="72" rx="46" ry="8" fill="#fef08a" opacity="0.9"/>
      <rect x="78" y="84" width="24" height="22" rx="5" fill="url(#chGoldO)" stroke="#713f12" stroke-width="2"/>
      <circle cx="90" cy="93" r="3" fill="#451a03"/>
      <polygon points="88,94 92,94 93,101 87,101" fill="#451a03"/>
      <circle cx="52" cy="48" r="2.5" fill="#fef08a"/>
      <circle cx="132" cy="42" r="2" fill="#e9d5ff"/>
      <circle cx="90" cy="22" r="3" fill="#fde047"/>
    </svg>`;
  }
  return `<svg class="ar-chest-svg" viewBox="0 0 180 150" aria-hidden="true">
    <defs>
      <radialGradient id="chGlow" cx="50%" cy="62%" r="52%">
        <stop offset="0%" stop-color="#facc15" stop-opacity="0.62"/>
        <stop offset="55%" stop-color="#a855f7" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#facc15" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="chGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="45%" stop-color="#eab308"/>
        <stop offset="100%" stop-color="#92400e"/>
      </linearGradient>
      <linearGradient id="chWood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#85441f"/>
        <stop offset="55%" stop-color="#5a2b10"/>
        <stop offset="100%" stop-color="#361607"/>
      </linearGradient>
      <linearGradient id="chGem" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f0abfc"/>
        <stop offset="55%" stop-color="#a855f7"/>
        <stop offset="100%" stop-color="#581c87"/>
      </linearGradient>
    </defs>
    <ellipse cx="90" cy="96" rx="78" ry="44" fill="url(#chGlow)"/>
    <ellipse cx="90" cy="130" rx="64" ry="10" fill="rgba(0,0,0,0.68)"/>
    <path d="M32 76 C32 42 54 32 90 32 C126 32 148 42 148 76 Z" fill="url(#chWood)" stroke="url(#chGold)" stroke-width="5"/>
    <path d="M36 58 Q90 48 144 58" fill="none" stroke="#2c1205" stroke-width="2.5"/>
    <path d="M54 36 L50 76 L62 76 L64 35 Z" fill="url(#chGold)"/>
    <path d="M126 36 L130 76 L118 76 L116 35 Z" fill="url(#chGold)"/>
    <rect x="32" y="74" width="116" height="54" rx="10" fill="url(#chWood)" stroke="url(#chGold)" stroke-width="5"/>
    <line x1="36" y1="92" x2="144" y2="92" stroke="#260f04" stroke-width="2.5"/>
    <line x1="36" y1="110" x2="144" y2="110" stroke="#260f04" stroke-width="2.5"/>
    <rect x="49" y="74" width="12" height="54" fill="url(#chGold)"/>
    <rect x="119" y="74" width="12" height="54" fill="url(#chGold)"/>
    <rect x="30" y="70" width="120" height="9" rx="4" fill="url(#chGold)"/>
    <polygon points="90,41 99,54 90,66 81,54" fill="url(#chGem)" stroke="#fef08a" stroke-width="2"/>
    <path d="M72 95 L79 102 L72 110 M108 95 L101 102 L108 110" fill="none" stroke="#d8b4fe" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="77" y="77" width="26" height="32" rx="6" fill="url(#chGold)" stroke="#713f12" stroke-width="2"/>
    <circle cx="90" cy="90" r="3.6" fill="#451a03"/>
    <polygon points="88,92 92,92 93.5,102 86.5,102" fill="#451a03"/>
    <circle cx="55" cy="82" r="2" fill="#fef9c3"/>
    <circle cx="125" cy="82" r="2" fill="#fef9c3"/>
    <circle cx="55" cy="118" r="2" fill="#fef9c3"/>
    <circle cx="125" cy="118" r="2" fill="#fef9c3"/>
    <path d="M28 50 L31 44 L34 50 L40 53 L34 56 L31 62 L28 56 L22 53 Z" fill="#fef08a"/>
    <path d="M150 40 L152 36 L154 40 L158 42 L154 44 L152 48 L150 44 L146 42 Z" fill="#f0abfc"/>
  </svg>`;
}

function renderBossChestOverlayHTML(myWk, bossDead, claimed) {
  if (!bossDead) return '';
  if (claimed) {
    return `<button type="button" class="ar-chest-overlay ar-chest-opened" onclick="duoViewWeekLoot(${myWk})" title="Ver recompensa ganha">${renderBossChestSVG(true)}</button>`;
  }
  return `<button type="button" class="ar-chest-overlay ar-chest-ready" onclick="duoClaimBoss(${myWk})" title="Abrir Baú de Vitória">${renderBossChestSVG(false)}</button>`;
}

function renderBossStatusSlotHTML(myWk, bossHP, bossDead, isEnraged, comboToday, bothRaced, claimed, bossTruce) {
  if (bossTruce) {
    return `<div class="ar-truce-pill">🛌 Semana de Descarga — Boss e Cabo de Guerra em pausa até Segunda-feira</div>`;
  }
  if (bossDead) {
    if (claimed) {
      const curT = (DUO.trophies || []).find(t => +t.wk === +myWk);
      if (curT && curT.loot) {
        const rar = LOOT_RARITY[curT.loot.rarity] || LOOT_RARITY.comum;
        return `<button type="button" class="ar-reward-done-btn" style="border-color:${rar.col}66;color:${rar.col}" onclick="duoViewWeekLoot(${myWk})">${rar.ico} Recompensa: <b>${esc(curT.loot.name)}</b> (${rar.label}) · +200 XP ✅</button>`;
      }
      return `<div class="tc t-xs fw-b t-acc">✅ Baú desta semana já recolhido (+200 XP)</div>`;
    }
    return `<button id="arChestBtn" class="ar-chest-btn" onclick="duoClaimBoss(${myWk})">🎁 BAÚ DE VITÓRIA — Toca para abrir e receber a recompensa!</button>`;
  }
  // Apenas 1 mensagem de estado visível de cada vez: Fase Final tem prioridade absoluta até matar o Boss
  if (isEnraged) {
    return `<div class="ar-enrage-pill">🔥 FASE FINAL (FÚRIA) — Faltam só ${fx(bossHP)} HP para o golpe final!</div>`;
  }
  if (comboToday) {
    return `<div class="ar-combo-live-pill">⚡ Combo de Casal ativo hoje · +10% dano crítico no Boss!</div>`;
  }
  if (bothRaced) {
    return `<div class="ar-duo-race-pill">🔥 Bónus Dupla em Prova Oficial: +500 dano extra!</div>`;
  }
  return '';
}

function renderCoupleStatsHTML(myWk, claimed, curDmgTotal) {
  const trophies = DUO.trophies || [];
  const totalBosses = trophies.length;
  const maxTier = duoMaxTier();
  const pressPct = Math.round((+DUO.bossPressure || 0) * 100);
  const unusedVouchers = trophies.filter(t => t.loot && !t.loot.used && !(+t.wk === myWk && !claimed)).length;

  const curYM = td().slice(0, 7);
  let monthDmg = 0;
  Object.entries(DUO.hist || {}).forEach(([wkKey, obj]) => {
    const w = +wkKey;
    if (!obj || w === myWk) return;
    const w0Str = dstr(w * 7 - 3);
    const w6Str = dstr(w * 7 + 3);
    if (w0Str.slice(0, 7) === curYM || w6Str.slice(0, 7) === curYM) {
      Object.values(obj).forEach(pl => { monthDmg += (+pl.xp || 0); });
    }
  });
  monthDmg += (+curDmgTotal || 0);

  return `<div class="couple-stats-grid">
    <div class="couple-stat-tile">
      <div class="t-xxs upper t-dim">🏆 Bosses Abatidos</div>
      <div class="t-lg fw-b t-gold hud-font num mt1">${totalBosses}</div>
    </div>
    <div class="couple-stat-tile">
      <div class="t-xxs upper t-dim">🔥 Maior Tier / Pressão</div>
      <div class="t-lg fw-b t-acc hud-font num mt1">T${maxTier} · +${pressPct}%</div>
    </div>
    <div class="couple-stat-tile">
      <div class="t-xxs upper t-dim">⚔️ Dano do Mês</div>
      <div class="t-lg fw-b t-soft hud-font num mt1">${fx(monthDmg)}</div>
    </div>
    <div class="couple-stat-tile">
      <div class="t-xxs upper t-dim">🎟️ Vales Ativos</div>
      <div class="t-lg fw-b ${unusedVouchers ? 't-gold' : 't-dim'} hud-font num mt1">${unusedVouchers}</div>
    </div>
  </div>`;
}

const _feedOpenTs = new Set();
function toggleFeedOpen(ts, isOpen) {
  if (isOpen) _feedOpenTs.add(String(ts));
  else _feedOpenTs.delete(String(ts));
}

function getFeedWorkoutExercises(e) {
  if (Array.isArray(e.ex) && e.ex.length) return e.ex;
  if (e.who === DUO.me && e.d && e.day) {
    const localS = D.ss.find(s => s.d === e.d && s.day === e.day);
    if (localS && Array.isArray(localS.ex) && localS.ex.length) return localS.ex;
  }
  return null;
}

const FEED_RX = [['fire', '🔥'], ['clap', '👏'], ['flex', '💪']];

function renderFeedRxHTML(scope, e) {
  if (!e || !e.ts) return '';
  const myKey = scope === 'league' ? getMySlug() : fbSafeKey(DUO.me || P.defaultName);
  const rx = (e.rx && typeof e.rx === 'object') ? e.rx : {};
  return `<div class="feed-rx-row">${FEED_RX.map(([k, ico]) => {
    const map = (rx[k] && typeof rx[k] === 'object') ? rx[k] : {};
    const names = Object.values(map).filter(Boolean);
    const cnt = names.length;
    const on = !!map[myKey];
    const tip = cnt ? names.join(', ') : `Reagir com ${ico}`;
    return `<button type="button" class="feed-rx-btn ${on ? 'on' : ''}" title="${esc(tip)}" onclick="event.stopPropagation();toggleFeedReaction('${scope}',${+e.ts},'${k}')">${ico}${cnt ? ` <span class="num">${cnt}</span>` : ''}</button>`;
  }).join('')}</div>`;
}

function toggleFeedReaction(scope, evTs, rxKey) {
  const isLg = scope === 'league';
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl) return;
  const list = isLg ? (LEAGUE.feed || []) : (DUO.feed || []);
  const ev = list.find(x => x && +x.ts === +evTs);
  if (!ev) return;

  const myName = DUO.me || P.defaultName;
  const myKey = isLg ? getMySlug() : fbSafeKey(myName);
  ev.rx = (ev.rx && typeof ev.rx === 'object') ? ev.rx : {};
  ev.rx[rxKey] = (ev.rx[rxKey] && typeof ev.rx[rxKey] === 'object') ? ev.rx[rxKey] : {};
  const adding = !ev.rx[rxKey][myKey];

  if (adding) ev.rx[rxKey][myKey] = myName;
  else delete ev.rx[rxKey][myKey];

  if (isLg) {
    saveLeagueCache();
    const restBox = $('#leagueRestWrap');
    if (restBox) restBox.innerHTML = vLeagueRestHTML();
    else { const box = $('#leagueViewWrap'); if (box) { box.innerHTML = vLeagueInner(); mountMegaBoss(); } }
  } else {
    localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
    const fp = $('#arFeedPanel');
    if (fp) fp.innerHTML = renderFeedPanelHTML();
  }

  const base = isLg ? `${fbUrl}/rooms/${LEAGUE_ROOM}` : `${DUO.url}/rooms/${DUO.room}`;
  const rxUrl = `${base}/events/${+evTs}/rx/${rxKey}/${encodeURIComponent(myKey)}.json`;
  const req = adding
    ? fetch(rxUrl, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(myName) })
    : fetch(rxUrl, { method: 'DELETE' });
  req.then(() => bumpRoomRev(base)).catch(() => {});

  if (adding) {
    const emo = (FEED_RX.find(([k]) => k === rxKey) || ['', '🔥'])[1];
    const lbl = ev.day ? `ao teu treino ${ev.day}` : 'à tua atividade';
    if (!isLg && ev.who && ev.who !== myName) {
      sendPartnerPush('GYM RPG · Arena de Casal', `${emo} ${myName} reagiu ${lbl}!`);
    } else if (isLg && ev.slug && ev.slug !== getMySlug()) {
      sendUserPush(ev.slug, '🏆 GYM RPG · Liga de Amigos', `${emo} ${myName} reagiu ${lbl}!`);
    }
  }
}

function renderFeedPanelHTML() {
  if (!DUO.feed || !DUO.feed.length) return `<div class="t-xs t-mut">Sem atividade recente.</div>`;
  return DUO.feed.slice(0, 10).map(e => {
    const isTextEv = (e.type === 'taunt' || e.type === 'boss' || e.type === 'tugvoid' || e.type === 'race' || e.type === 'buff');
    const rxHtml = renderFeedRxHTML('couple', e);
    if (isTextEv) {
      return `<div class="feed-text-wrap"><div class="row-between"><span class="trunc t-xs">${esc(e.text)}</span><span class="t-xxs t-mut shrink0">${fd(e.d || td())}</span></div>${rxHtml}</div>`;
    }
    const exList = getFeedWorkoutExercises(e);
    const tsKey = String(e.ts || (e.d + '_' + e.who + '_' + e.day));
    const isOpen = _feedOpenTs.has(tsKey);
    const wdTxt = e.d ? (WD[new Date(e.d + 'T12:00').getDay()] || '') : '';
    const sumDet = fmtEvDet(e.vol, e.km, 0, false);

    return `<div class="feed-wk-wrap"><details class="feed-wk" ${isOpen ? 'open' : ''} ontoggle="toggleFeedOpen('${jsEsc(tsKey)}', this.open)">
      <summary>
        <span class="trunc"><b>${esc(e.who)}</b> · <b class="t-acc">${esc(e.day)}</b> <span class="t-dim">(${sumDet})</span>${e.pr ? ' 🏅' : ''}</span>
        <span class="row shrink0" style="gap:6px">
          <span class="t-xxs t-mut">${fd(e.d || td())}</span>
          <span class="feed-arrow" aria-hidden="true">▾</span>
        </span>
      </summary>
      <div class="feed-wk-body">
        <div class="row-between">
          <span><b class="t-acc">${esc(e.day)}</b> <span class="t-xs t-dim">· ${fd(e.d || td())}${wdTxt ? ` (${wdTxt})` : ''}</span></span>
          <span class="t-xs t-acc fw-b num">+${fx(e.xp || 0)} XP</span>
        </div>
        <div class="t-xxs t-mut mt1 num">${exList ? `${exList.length} exercícios · ` : ''}${fx(e.vol || 0)} kg${e.km > 0 ? ` · ${fm(e.km)} km` : ''}${e.comboDmg > 0 ? ` · ⚡ +${fx(e.comboDmg)} combo` : ''}</div>
        ${exList
          ? exList.map(ex => `<div class="mt2 t-xs"><b>${esc(ex.n)}</b><div class="t-dim">${(ex.s || []).map(z => esc(fmt(ex, z))).join(' · ')}</div></div>`).join('')
          : `<div class="t-xxs t-mut mt2">Treino registado antes da v4.6 — os detalhes dos exercícios aparecem automaticamente nos próximos treinos guardados.</div>`}
      </div>
    </details>${rxHtml}</div>`;
  }).join('');
}

function renderTrophyPanelHTML(myWk, claimed) {
  const list = (DUO.trophies || []).slice(0, 10);
  if (!list.length) {
    return `<div class="c t-xs t-mut tc" style="grid-column:1/-1">Ainda sem bosses derrotados. Derrotem o Boss da semana para abrir o primeiro Baú Mistério!</div>`;
  }
  return list.map(t => {
    const bN = ((t.bossIdx != null ? t.bossIdx : Math.abs(+t.wk || 0) % BOSSES.length) + 1);
    let lootHtml = '';
    if (t.loot && t.loot.name) {
      const hideSpoiler = (+t.wk === +myWk && !claimed);
      if (hideSpoiler) {
        lootHtml = `<div class="loot-pill loot-epico">🎁 Abre o Baú acima para revelar!</div>`;
      } else {
        const rar = LOOT_RARITY[t.loot.rarity] || LOOT_RARITY.comum;
        const used = !!t.loot.used;
        lootHtml = `<div class="row-between mt1 row-wrap" style="gap:4px">
          <span class="loot-pill ${rar.cls} ${used ? 'loot-used' : ''}" style="margin-top:0">${rar.ico} ${esc(t.loot.name)}</span>
          <button class="g btn-xs btn-sq" style="padding:3px 7px;font-size:10px" onclick="duoToggleLootUsed(${+t.wk})">${used ? '✅ Usado · ↩' : '🎟️ Marcar usado'}</button>
        </div>`;
      }
    }
    return `<div class="ar-trophy-item">
      <img class="ar-trophy-thumb shrink0" src="${sharedMedia('boss_' + bN + '_t1.webp')}" onerror="this.onerror=null;this.src='${sharedMedia('boss_' + bN + '_t1.jpg')}'" alt="">
      <div class="f1 t-xs" style="min-width:0">
        <div class="row-between">
          <b class="trunc">${esc(t.boss)}</b>
          <span class="t-xxs t-mut shrink0">${fd(t.d)}</span>
        </div>
        <div class="t-xxs t-gold">Tier ${t.tier} · ${esc(t.finisher)}</div>
        ${lootHtml}
      </div>
    </div>`;
  }).join('');
}

/* Atualização cirúrgica da Arena (sem reiniciar vídeos) */
function updateArenaDOM() {
  if (V !== 'a' || !DUO.url || !document.getElementById('arBossStage')) return false;
  const s = S(), my = getMyWeekStats(s), p = DUO.peer;
  const peerActive = p && p.wk === my.wk;
  const pRel = peerActive ? (+p.rel || 0) : 0;
  const pXP = peerActive ? (+p.wkXP || 0) : 0;
  const bossTruce = isWeekDeload(my.wk);
  const tier = getActiveBossTier(my.wk);
  const { maxHP: bossMaxHP, pressurePct } = getBossMaxHP(my.wk, tier);
  const bothRaced = my.wkHasRace && peerActive && !!p.wkHasRace;
  const dmgTotal = bossTruce ? 0 : (my.wkXP + pXP + (bothRaced ? 500 : 0));
  const bossHP = bossTruce ? bossMaxHP : Math.max(0, bossMaxHP - dmgTotal);
  const bossDead = !bossTruce && bossHP === 0;
  const ok = getOverkillInfo(dmgTotal, bossMaxHP);
  const isEnraged = !bossTruce && !bossDead && (bossHP / bossMaxHP) < 0.25;
  const comboToday = !bossTruce && !bossDead && isCoupleComboActiveToday();
  const claimed = !!(DUO.claims && DUO.claims[my.wk + '|' + DUO.me]);
  const dow = new Date().getDay(), weekEnded = (dow === 6 || dow === 0);
  const tugVoided = isWeekVoided(my.wk);
  const totRel = my.rel + pRel;
  const myPct = totRel > 0 ? Math.min(92, Math.max(8, Math.round((my.rel / totRel) * 100))) : 50;
  const pct = (weekEnded || tugVoided) ? 50 : myPct;
  const leader = tugVoided ? 'Empate' : (my.rel > pRel ? DUO.me : pRel > my.rel ? (p ? p.name : 'Parceiro') : 'Empate');
  const daysLeft = getBossDaysLeft();

  const liveBar = $('#arLivePresence');
  if (liveBar) liveBar.innerHTML = renderLivePresenceHTML();

  const stageEl = $('#arBossStage');
  if (stageEl) {
    stageEl.classList.toggle('ar-boss-enrage', isEnraged);
    stageEl.classList.toggle('ar-boss-dead', bossDead);
    stageEl.classList.toggle('ar-boss-truce', bossTruce);
  }
  _bossEnraged = isEnraged;
  _bossDead = bossDead || bossTruce;
  const bossVid = $('#arBossVid');
  if (bossVid && bossVid.style.display !== 'none') {
    if (_bossDead) bossVid.pause();
    else if (bossVid.paused) bossVid.play().catch(() => {});
  }

  const daysEl = $('#arBossDays');
  if (daysEl) {
    daysEl.classList.toggle('hidden', bossDead || bossTruce);
    daysEl.textContent = daysLeft === 1 ? '⏳ Último dia' : `⏳ ${daysLeft}d`;
  }
  const hpFill = $('#arHpFill'), hpTxt = $('#arHpTxt'), dmgSplit = $('#arDmgSplit');
  if (hpFill) hpFill.style.width = bossTruce ? '100%' : (Math.min(100, (bossHP / bossMaxHP) * 100) + '%');
  const hpTags = `${pressurePct > 0 ? ` <span class="ar-press-tag">+${pressurePct}%</span>` : ''}`;
  if (hpTxt) hpTxt.innerHTML = bossTruce
    ? `PAUSADO <span class="ar-truce-tag">🛌 TRÉGUA</span>`
    : bossDead
      ? `0 / ${fx(bossMaxHP)} HP <span class="ar-dead-tag">DERROTADO</span>`
      : `${fx(bossHP)} / ${fx(bossMaxHP)} HP${hpTags}`;
  const okSlot = $('#arOverkillSlot');
  if (okSlot) {
    okSlot.innerHTML = (!bossTruce && bossDead && ok.dmg > 0)
      ? `<div class="ar-ok-track mt1"><div class="ar-ok-fill" style="width:${ok.pct}%"></div><div class="ar-ok-txt">⚡ OVERKILL +${fx(ok.dmg)} · ${!claimed ? `+${ok.lootBonus}% sorte Raro/Épico` : 'Dano extra esta semana'}</div></div>`
      : '';
  }
  if (dmgSplit) dmgSplit.innerHTML = bossTruce
    ? `<span>🛌 Descarga do Casal</span><span>Tiers &amp; Pressão congelados</span>`
    : `<span>⚔️ ${esc(DUO.me)}: ${fx(my.wkXP)} dano</span><span>⚔️ ${esc(p ? p.name : 'Parceiro')}: ${fx(pXP)} dano</span>`;
  const chestWrap = $('#arBossChestWrap');
  if (chestWrap) chestWrap.innerHTML = bossTruce ? '' : renderBossChestOverlayHTML(my.wk, bossDead, claimed);

  const tugTitle = $('#tugTitle'), tugCup = $('#tugCupBadge'), pctL = $('#tugPctL'), pctR = $('#tugPctR');
  if (tugTitle) {
    tugTitle.textContent = bossTruce
      ? '🛌 Descarga do Casal · Em pausa'
      : tugVoided
        ? '🤒 Cabo de Guerra Anulado · Não conta'
        : (weekEnded ? (leader === 'Empate' ? '🤝 Fim de Semana · Empate' : '🏆 Vencedor: ' + leader) : '⚡ Choque Semanal · ' + (leader === 'Empate' ? 'Empate' : leader + ' na frente'));
  }
  if (tugCup) tugCup.textContent = bossTruce ? '🛌 Trégua' : (tugVoided ? '⏸️ Anulado' : `🏆 ${pct}% – ${100 - pct}%`);
  if (pctL) pctL.textContent = tugVoided ? '—' : (pct + '%');
  if (pctR) pctR.textContent = tugVoided ? '—' : ((100 - pct) + '%');

  const arenaEl = $('#tugArena');
  if (arenaEl) arenaEl.classList.toggle('tug-voided', tugVoided);

  const winnerSlot = $('#tugWinnerSlot');
  if (winnerSlot) {
    winnerSlot.innerHTML = (weekEnded && !tugVoided) ? `<div class="tug-winner-banner">
      ${leader === 'Empate' ? '🤝 A semana terminou empatada!' : `🏆 ${esc(leader)} venceu o Cabo de Guerra desta semana!`}
      <div class="t-xxs t-dim mt1">Cabo de Guerra a zeros no fim de semana · recomeça Segunda-feira</div>
    </div>` : '';
  }

  const annualEl = $('#tugAnnualCup');
  if (annualEl) {
    const wins = getCupWins(my, p, weekEnded);
    const cStk = getCoupleWeekStreak(my, p);
    annualEl.innerHTML = `<span>🏆 Taça · <span class="t-acc">💞 ${cStk.streak} sem.</span></span><b class="t-gold num">${esc(DUO.me)} ${wins.myWins} – ${wins.peerWins} ${esc(p ? p.name : 'Parceiro')} <span class="t-acc">▾</span></b>`;
  }
  const prevWkEl = $('#tugPrevWk');
  if (prevWkEl) prevWkEl.innerHTML = renderPrevWeekTugHTML(my.wk, p ? p.name : '');

  const [minP, maxP] = Array.isArray(P.tugBounds) ? P.tugBounds : [20, 80];
  const visualPos = tugVoided ? 50 : Math.max(minP, Math.min(maxP, pct));
  const barL = $('#tugLeftBar'), barR = $('#tugRightBar'), wrap = $('#tugClashWrap');
  if (barL) barL.style.width = visualPos + '%';
  if (barR) barR.style.width = (100 - visualPos) + '%';
  if (wrap) wrap.style.left = visualPos + '%';

  const statsEl = $('#tugStats');
  if (statsEl) {
    const showMyRel = (weekEnded || tugVoided) ? 0 : my.rel, showPRel = (weekEnded || tugVoided) ? 0 : pRel;
    const showMyTr = weekEnded ? 0 : my.wkTrades, showPTr = weekEnded ? 0 : (peerActive ? (p.wkTrades || 0) : 0);
    const meCol = P.isMidina ? '#38bdf8' : '#39ff88';
    const rvCol = P.isMidina ? '#39ff88' : '#38bdf8';
    statsEl.innerHTML = `
      <button type="button" class="tug-stat-box tug-stat-btn tl" onclick="openVisitHeroModal('me','')" title="Ver a tua janela de Herói"><strong style="color:${meCol}">${esc(DUO.me)} (Tu) <span class="t-xxs t-dim">👁️</span></strong>${D.p.title ? `<div class="tug-title-tag">👑 ${esc(D.p.title)}</div>` : '<br>'}Nv ${s.lv} · 🔥 ${s.stk}d · ${showMyTr} treinos<div class="t-xxs ${tugVoided ? 't-mut' : 't-gold fw-b'} mt1 num">${tugVoided ? '⏸️ Não conta esta semana' : `⚖️ Esforço: ${fm(showMyRel)}× (${pct}%)`}</div></button>
      <button type="button" class="tug-stat-box tug-stat-btn tr" onclick="openVisitHeroModal('couple','${jsEsc(p ? p.name : getPeerFallbackName())}')" title="Visitar Herói de ${esc(p ? p.name : 'Parceiro')}"><strong style="color:${rvCol}"><span class="t-xxs t-dim">👁️</span> ${esc(p ? p.name : 'Parceiro')}</strong>${p && p.title ? `<div class="tug-title-tag">👑 ${esc(p.title)}</div>` : '<br>'}Nv ${p ? p.lv : '—'} · 🔥 ${p ? p.stk : 0}d · ${showPTr} treinos<div class="t-xxs ${tugVoided ? 't-mut' : 't-gold fw-b'} mt1 num">${tugVoided ? '⏸️ Não conta esta semana' : `⚖️ Esforço: ${fm(showPRel)}× (${100 - pct}%)`}</div></button>`;
  }

  const voidBox = $('#tugVoidBox');
  if (voidBox) voidBox.innerHTML = renderTugVoidHTML(my.wk, p ? p.name : '');

  const lootSlot = $('#arBossLootSlot');
  if (lootSlot) lootSlot.innerHTML = renderBossStatusSlotHTML(my.wk, bossHP, bossDead, isEnraged, comboToday, bothRaced, claimed, bossTruce);

  const cStats = $('#arCoupleStats');
  if (cStats) cStats.innerHTML = renderCoupleStatsHTML(my.wk, claimed, dmgTotal);

  const trophyPanel = $('#arTrophyPanel');
  if (trophyPanel) trophyPanel.innerHTML = renderTrophyPanelHTML(my.wk, claimed);

  const unusedCnt = (DUO.trophies || []).filter(t => t.loot && !t.loot.used && !(+t.wk === my.wk && !claimed)).length;
  const subTrBtn = $('#arSubTrophy');
  if (subTrBtn) subTrBtn.textContent = `🏆 Troféus & Vales${unusedCnt ? ` (${unusedCnt})` : ''}`;

  const feedPanel = $('#arFeedPanel');
  if (feedPanel) {
    feedPanel.innerHTML = renderFeedPanelHTML();
  }

  const betBox = $('#betContainer');
  if (betBox) betBox.innerHTML = renderWeeklyBetCard(weekEnded, leader, p ? p.name : '', tugVoided, bossTruce);
  return true;
}

async function duoPoll(force) {
  if (!hasCoupleRoom() || (document.hidden && !force)) return;
  const nowCheck = Date.now();
  _duoLastCheckTs = nowCheck;
  try {
    const base = `${DUO.url}/rooms/${DUO.room}`;
    // Porteiro de 13 bytes: evita baixar dados se nada mudou na sala
    if (!force && _duoLastFullTs > 0) {
      const remRev = +(await fbJson(`${base}/meta/rev.json`)) || 0;
      if (remRev && remRev === _duoRev) return;
      if (!remRev && (nowCheck - _duoLastFullTs) < 45000) return;
    }

    // Leitura cirúrgica em paralelo (NUNCA baixa /backups/)
    const [playersRaw, eventsRaw, metaRaw, trophiesRaw, presenceRaw, tugVoidRaw, claimsRaw, upRacesRaw, historyRaw] = await Promise.all([
      fbJson(`${base}/players.json`),
      fbJson(`${base}/events.json`),
      fbJson(`${base}/meta.json`),
      fbJson(`${base}/trophies.json`),
      fbJson(`${base}/presence.json`),
      fbJson(`${base}/tugVoid.json`),
      fbJson(`${base}/claims.json`),
      fbJson(`${base}/upcomingRaces.json`),
      fbJson(`${base}/history.json`)
    ]);
    if (!playersRaw && !metaRaw && !eventsRaw && !trophiesRaw && !historyRaw) return;
    const data = {
      players: playersRaw || {},
      events: eventsRaw || {},
      meta: metaRaw || {},
      trophies: trophiesRaw || {},
      presence: presenceRaw || {},
      tugVoid: tugVoidRaw || {},
      claims: claimsRaw || {},
      upcomingRaces: upRacesRaw || {},
      history: historyRaw || {}
    };
    _duoLastFullTs = Date.now();
    if (data.meta && +data.meta.rev) _duoRev = +data.meta.rev;

    const players = data.players || {};
    const peerKey = Object.keys(players).find(k => k !== DUO.me);
    const mkTrSig = arr => (arr || []).map(t => `${t.wk}:${t.tier}:${t.loot ? (t.loot.used ? 1 : 0) : 0}`).join('|');
    const mkVdSig = obj => Object.entries(obj || {}).map(([k, v]) => `${k}:${v && v.status}:${v && v.mode || ''}:${v && v.reactivateBy || ''}`).join('|');
    const mkPrSig = obj => Object.entries(obj || {}).map(([k, v]) => `${k}:${v && v.ts || 0}`).join('|');
    const mkRxSig = arr => (arr || []).slice(0, 10).map(e => `${e && e.ts}:${JSON.stringify((e && e.rx) || {})}`).join('|');
    const prevPeerTs = DUO.peer ? DUO.peer.ts : 0;
    const prevStake = DUO.stake;
    const curWkNow = wkn(dnum(td()));
    const prevActiveTier = getActiveBossTier(curWkNow);
    const prevPressure = +DUO.bossPressure || 0;
    const prevTrophySig = mkTrSig(DUO.trophies);
    const prevVoidSig = mkVdSig(DUO.tugVoid);
    const prevPresSig = mkPrSig(DUO.presence);
    const prevRxSig = mkRxSig(DUO.feed);
    if (peerKey) {
      DUO.peer = players[peerKey];
      try {
        const pg = DUO.peer.gender ? (DUO.peer.gender === 'f' ? 'f' : 'm') : (!P.isMidina ? 'f' : 'm');
        const pAv = getRemoteAvatarInfo(pg, +DUO.peer.lv || 1);
        warmImage(pAv.frente);
      } catch (e) {}
    }

    // Auto-alinhamento seguro da Arena: nunca publica zeros antes do backup Firebase carregar
    try {
      const hasLocalData = D.ss.length > 0 || (D.races && D.races.length > 0);
      const syncReady = !fbSyncEnabled() || CL.fbReady;
      if (hasLocalData && syncReady) {
        const sNow = S(), myNow = getMyWeekStats(sNow), mySnap = buildHeroSnapshot(sNow), remMe = players[DUO.me];
        const nowMs = Date.now();
        const myDiff = !remMe ||
          +remMe.wk !== myNow.wk ||
          Math.abs((+remMe.rel || 0) - myNow.rel) > 0.05 ||
          (+remMe.wkXP || 0) !== myNow.wkXP ||
          (+remMe.wkTrades || 0) !== myNow.wkTrades ||
          (+remMe.wkAllTrades || 0) !== myNow.wkAllTrades ||
          (+remMe.lv || 0) !== sNow.lv ||
          (+remMe.stk || 0) !== sNow.stk ||
          !!remMe.wkHasRace !== !!myNow.wkHasRace ||
          String(remMe.title || '') !== String(D.p.title || '') ||
          String(remMe.auraSkin || '') !== String((D.p && D.p.auraSkin) || '') ||
          (+remMe.totTr || 0) !== mySnap.totTr ||
          (+remMe.achCnt || 0) !== mySnap.achCnt ||
          JSON.stringify(remMe.heroLifts || []) !== JSON.stringify(mySnap.heroLifts) ||
          JSON.stringify(remMe.runSnap || null) !== JSON.stringify(mySnap.runSnap || null);
        if (myDiff && (!DUO._lastAutoPush || (nowMs - DUO._lastAutoPush) > 10000)) {
          DUO._lastAutoPush = nowMs;
          duoPushWorkout(null, null, sNow);
        }
      }
    } catch (e) {}

    DUO.stake = (data.meta && data.meta.stake) || '';
    DUO.hist = data.history || {};
    DUO.tugVoid = data.tugVoid || {};
    DUO.presence = data.presence || {};
    DUO.seasonRewards = (data.meta && data.meta.seasonRewards) || {};
    DUO.bossTier = Math.max(1, +(data.meta && data.meta.bossTier) || 1);
    DUO.lastBossUpWk = +(data.meta && data.meta.lastBossUpWk) || 0;
    DUO.lastBossEscWk = +(data.meta && data.meta.lastBossEscWk) || 0;
    DUO.trophies = Object.values(data.trophies || {}).sort((a, b) => b.wk - a.wk);

    // Sincroniza Tiers individuais por Boss e Pressão Global (com migração automática a partir dos troféus)
    const derivedTiers = deriveBossTiersFromTrophies(DUO.trophies);
    if (data.meta && data.meta.bossTiers && typeof data.meta.bossTiers === 'object') {
      const mergedT = Object.assign({}, derivedTiers);
      Object.entries(data.meta.bossTiers).forEach(([k, v]) => {
        const idx = +k;
        if (isFinite(idx) && idx >= 0 && idx < BOSSES.length) mergedT[idx] = Math.max(mergedT[idx] || 1, +v || 1);
      });
      DUO.bossTiers = mergedT;
    } else {
      DUO.bossTiers = derivedTiers;
      if (DUO.trophies.length) {
        fetch(`${DUO.url}/rooms/${DUO.room}/meta/bossTiers.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(derivedTiers) }).catch(() => {});
      }
    }
    if (data.meta && data.meta.bossPressure != null) {
      DUO.bossPressure = Math.max(0, Math.round((+data.meta.bossPressure || 0) * 100) / 100);
    } else {
      const recentKill = DUO.trophies.some(t => t && (+t.wk === curWkNow || +t.wk === curWkNow - 1));
      DUO.bossPressure = recentKill ? BOSS_PRESSURE_WIN : 0;
      if (recentKill) {
        fetch(`${DUO.url}/rooms/${DUO.room}/meta/bossPressure.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(DUO.bossPressure) }).catch(() => {});
      }
    }

    // Dificuldade Adaptativa & Fuga do Boss (ignora se foi Semana de Descarga do Casal; nunca baixa Tiers individuais!)
    try {
      const prevWk = curWkNow - 1;
      const prevDeload = isWeekDeload(prevWk);
      const prevHadHist = !!(DUO.hist && DUO.hist[prevWk] && Object.keys(DUO.hist[prevWk]).length);
      const prevHadTrophy = !!(data.trophies && data.trophies[prevWk]);
      if (prevWk >= BOSS_V71_START_WK && !prevDeload && prevHadHist && !prevHadTrophy && DUO.lastBossUpWk < prevWk && DUO.lastBossEscWk < prevWk) {
        const prevDmg = Object.values(DUO.hist[prevWk]).reduce((a, x) => a + (+x.xp || 0), 0);
        const prevTier = getActiveBossTier(prevWk);
        const { maxHP: prevMax } = getBossMaxHP(prevWk, prevTier);
        if (prevDmg < prevMax) {
          const nextP = Math.max(0, Math.round(((+DUO.bossPressure || 0) - BOSS_PRESSURE_LOSS) * 100) / 100);
          DUO.bossPressure = nextP;
          DUO.lastBossEscWk = prevWk;
          const base = `${DUO.url}/rooms/${DUO.room}`;
          fetch(`${base}/meta/bossPressure.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nextP) }).catch(() => {});
          fetch(`${base}/meta/lastBossEscWk.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(prevWk) }).catch(() => {});
          const escEv = { type: 'boss', who: 'Sistema', text: `💨 O Boss da semana passada escapou! Pressão da Arena recuou para +${Math.round(nextP * 100)}% (os Tiers dos Bosses mantêm-se).`, d: td(), ts: Date.now() };
          fetch(`${base}/events/${escEv.ts}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(escEv) }).catch(() => {});
        }
      }
    } catch (e) {}

    const nextActiveTier = getActiveBossTier(curWkNow);

    // Sincroniza o Saco de Recompensas (se ainda não existir na sala, grava os 4 base)
    if (data.meta && data.meta.lootPool) {
      const remotePool = normalizeLootPool(data.meta.lootPool);
      if (remotePool.length) {
        DUO.lootPool = remotePool;
        localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
      }
    } else if (!DUO.lootPool || !DUO.lootPool.length) {
      DUO.lootPool = DEFAULT_LOOT_POOL.slice();
      localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
      fetch(`${DUO.url}/rooms/${DUO.room}/meta/lootPool.json`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lootPoolToMap(DUO.lootPool))
      }).catch(() => {});
    }
    const remoteClaims = data.claims || {};
    Object.keys(remoteClaims).forEach(k => { DUO.claims[k.replace('_', '|')] = true; });

    // Importa provas oficiais futuras partilhadas ("Vamos juntos") do Firebase
    const remoteUp = data.upcomingRaces || {};
    let importedRace = false;
    D.races = Array.isArray(D.races) ? D.races : [];
    D.racesDel = Array.isArray(D.racesDel) ? D.racesDel : [];
    Object.values(remoteUp).forEach(ur => {
      if (!ur || !ur.id || !ur.name || !ur.d) return;
      if (D.racesDel.includes(ur.id)) return;
      if (D.races.some(x => x.id === ur.id || (x.d === ur.d && nz(x.name) === nz(ur.name)))) return;
      const added = {
        id: ur.id, d: ur.d, name: ur.name, type: ur.type || 'Estrada',
        km: +ur.km || 0, sec: 0, together: true, comboDmg: 0,
        pushScheduled: !!ur.partnerPushScheduled, partnerPushScheduled: true
      };
      D.races.push(added);
      importedRace = true;
      if (!added.pushScheduled) scheduleRacePush(added, false).then(ok => { if (ok) save(); });
    });
    if (importedRace) {
      invS(); save();
      toast('📅 Nova prova oficial partilhada adicionada em Progresso → Provas!');
      if (V === 'p' && subP === 'rc') R();
    }

    const evObj = data.events || {};
    const evList = Object.values(evObj).sort((a, b) => b.ts - a.ts).slice(0, 15);
    DUO.feed = evList;

    const act = document.activeElement && document.activeElement.id;
    const typingBet = (act === 'betChatInp' || act === 'betInput');

    const latestPartnerEv = evList.find(e => e.who !== DUO.me);
    let hasNewEv = false;
    if (latestPartnerEv && latestPartnerEv.ts > (DUO.lastTs || 0)) {
      const isFirstLoad = !DUO.lastTs;
      DUO.lastTs = latestPartnerEv.ts;
      localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
      hasNewEv = true;
      if (!isFirstLoad) {
        let msg = '';
        if (latestPartnerEv.type === 'taunt' || latestPartnerEv.type === 'boss' || latestPartnerEv.type === 'tugvoid' || latestPartnerEv.type === 'race' || latestPartnerEv.type === 'buff') {
          msg = latestPartnerEv.text;
          if (typeof bgPulse === 'function') bgPulse();
        } else {
          const det = fmtEvDet(latestPartnerEv.vol, latestPartnerEv.km, latestPartnerEv.min, true);
          msg = `⚔️ ${latestPartnerEv.who} acabou de registar ${latestPartnerEv.day} (${det} · +${fx(latestPartnerEv.xp)} XP)${latestPartnerEv.pr ? ' 🏅 RECORDE!' : ''}!`;
        }
        toast(msg);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('GYM RPG · Arena de Casal', { body: msg, icon: P.isFriendsApp ? '/GYM-RPG/icon-192.png' : 'icon-192.png' });
        }
      }
    }

    const trophyChanged = mkTrSig(DUO.trophies) !== prevTrophySig;
    const voidChanged = mkVdSig(DUO.tugVoid) !== prevVoidSig;
    const presChanged = mkPrSig(DUO.presence) !== prevPresSig;
    const rxChanged = mkRxSig(DUO.feed) !== prevRxSig;
    if (trophyChanged || voidChanged || rxChanged || nextActiveTier !== prevActiveTier) {
      localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
      const nwDuo = chk();
      if (nwDuo.length) { save(); nb(nwDuo); }
    }
    if (V === 'a') {
      DUO.seenTs = Date.now();
      localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
      if (!typingBet && (hasNewEv || trophyChanged || voidChanged || presChanged || rxChanged || nextActiveTier !== prevActiveTier || (+DUO.bossPressure || 0) !== prevPressure || (DUO.peer && DUO.peer.ts !== prevPeerTs) || DUO.stake !== prevStake)) {
        if (nextActiveTier !== prevActiveTier) R();
        else if (!updateArenaDOM()) R();
      }
    }
    renderBnav();
  } catch (e) {}
}
setInterval(() => {
  if (V === 'a' && arenaTab === 'couple') duoPoll(false);
  else if (Date.now() - _duoLastCheckTs >= 60000) duoPoll(false);
}, 15000);

/* Apostas da Semana */
function getBetData() {
  if (!DUO.stake) return { text: '', proposedBy: '', status: 'empty', lastMsg: {} };
  if (typeof DUO.stake === 'object') return DUO.stake;
  try {
    const parsed = JSON.parse(DUO.stake);
    if (parsed && typeof parsed === 'object') return parsed;
  } catch (e) {}
  return { text: String(DUO.stake), proposedBy: '', status: 'negotiating', lastMsg: {} };
}

async function saveBetData(b, pushMsg) {
  DUO.stake = JSON.stringify(b);
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  if (!updateArenaDOM()) R();
  if (hasCoupleRoom()) {
    try {
      await fetch(`${DUO.url}/rooms/${DUO.room}/meta/stake.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(DUO.stake) });
      bumpRoomRev(`${DUO.url}/rooms/${DUO.room}`);
    } catch (e) {}
  }
  if (pushMsg) sendPartnerPush('🎲 Aposta da Semana', pushMsg);
  duoPoll(true);
}

function resolveBetState(b, curWk, weekEnded, curLeader, peerName, curVoided) {
  if (!b || b.status !== 'locked') {
    return { isPending: false, isVoided: false, isDeload: false, winner: '', betWk: 0, isOldWeek: false };
  }
  const me = DUO.me || P.defaultName;
  const outro = peerName || getPeerFallbackName();
  const betWk = +b.wk || curWk;
  const isOldWeek = betWk < curWk;

  // Se o vencedor já foi congelado (ou corrigido), mantém-se fixo até ser confirmado como cumprido
  if (b.winner) {
    return { isPending: true, isVoided: false, isDeload: false, winner: b.winner, betWk, isOldWeek };
  }

  const betVoided = isOldWeek ? isWeekVoided(betWk) : !!curVoided;
  const betDeload = isOldWeek ? isWeekDeload(betWk) : isWeekDeload(curWk);
  if (betVoided) {
    return { isPending: false, isVoided: true, isDeload: betDeload, winner: '', betWk, isOldWeek };
  }

  const betEnded = isOldWeek || !!weekEnded;
  if (!betEnded) {
    return { isPending: false, isVoided: false, isDeload: false, winner: '', betWk, isOldWeek: false };
  }

  let winner = curLeader;
  if (isOldWeek) {
    const hObj = DUO.hist && DUO.hist[betWk];
    if (hObj) {
      const rm = hObj[me] ? (+hObj[me].rel || 0) : 0;
      const rp = hObj[outro] ? (+hObj[outro].rel || 0) : 0;
      winner = rm > rp ? me : rp > rm ? outro : 'Empate';
    }
  }
  return { isPending: true, isVoided: false, isDeload: false, winner, betWk, isOldWeek };
}

function betPropose() {
  const txt = ($('#betInput')?.value || '').trim();
  if (!txt) return toast('Escreve primeiro a proposta de aposta!');
  const me = DUO.me || P.defaultName, b = getBetData();
  b.text = txt; b.proposedBy = me; b.status = 'negotiating';
  delete b.winner; delete b.wk;
  saveBetData(b, `🎲 ${me} propôs uma aposta: "${txt}"`);
  toast('Proposta enviada!');
}

function betSendChat() {
  const inp = $('#betChatInp'), msg = (inp?.value || '').trim();
  if (!msg) return;
  const me = DUO.me || P.defaultName, b = getBetData();
  if (b.status === 'locked') return;
  if (b.status === 'empty') b.status = 'negotiating';
  b.lastMsg = b.lastMsg || {};
  b.lastMsg[me] = { msg, t: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) };
  inp.value = '';
  saveBetData(b, `💬 ${me} (Aposta): "${msg}"`);
}

function betAccept() {
  const me = DUO.me || P.defaultName, b = getBetData();
  if (!b.text) return;
  if (b.proposedBy === me) return toast('Tem de ser o outro a aceitar a tua proposta!');
  b.status = 'locked';
  b.acceptedBy = me;
  b.wk = wkn(dnum(td()));
  b.winner = '';
  saveBetData(b, `🔒 ${me} aceitou a aposta "${b.text}"! A semana está oficialmente lançada.`);
  toast('🔒 Aposta fechada até Sexta às 23:59!');
}

function betTransferWinner(newWinner) {
  if (!newWinner) return;
  const b = getBetData();
  if (b.status !== 'locked') return;
  b.winner = newWinner;
  if (!b.wk) b.wk = wkn(dnum(td())) - 1;
  saveBetData(b, `🔄 Aposta pendente atribuída a ${newWinner} até ser cumprida.`);
  toast(`🔒 Aposta fixada em ${newWinner} até ser cumprida!`);
}

function betConfirmSettled(winnerName) {
  const me = DUO.me || P.defaultName;
  if (winnerName !== me && winnerName !== 'Empate') return toast('Apenas o vencedor pode confirmar a conclusão!');
  saveBetData({ text: '', proposedBy: '', status: 'empty', lastMsg: {} }, `🏆 ${me} confirmou que a aposta foi cumprida! Já podem negociar a próxima.`);
  toast('🏆 Aposta concluída! Espaço aberto para nova aposta.');
}

function betCancelVoided() {
  const me = DUO.me || P.defaultName;
  saveBetData({ text: '', proposedBy: '', status: 'empty', lastMsg: {} }, `🤒 ${me} cancelou a aposta desta semana (Cabo de Guerra anulado).`);
  toast('Aposta desta semana cancelada.');
}

function renderWeeklyBetCard(weekEnded, winnerName, peerName, tugVoided, isDeload) {
  const me = DUO.me || P.defaultName;
  const b = getBetData();
  const outro = peerName || getPeerFallbackName();
  const curWk = wkn(dnum(td()));
  const bs = resolveBetState(b, curWk, weekEnded, winnerName, outro, tugVoided);

  // Congela automaticamente o vencedor da aposta no Firebase assim que a semana dela termina
  if (b.status === 'locked' && bs.isPending && !b.winner && bs.winner && bs.winner !== 'Empate' && b.wk) {
    b.winner = bs.winner;
    saveBetData(b, '');
  }

  if (b.status === 'locked' && bs.isVoided) {
    const dl = bs.isDeload || isDeload;
    return `<div class="bet-card bet-pending">
      <div class="row-between"><b class="t-gold t-xs">${dl ? '🛌 Aposta Suspensa (Semana de Descarga)' : '🤒 Aposta Suspensa (Semana Anulada)'}</b><span class="chip chip-warn">Pausada</span></div>
      <div class="subbox t-xs fw-b">"${esc(b.text)}"</div>
      <div class="t-xxs t-dim">${dl ? 'Semana de Descarga do Casal ativa — esta aposta não tem vencedor.' : 'O Cabo de Guerra desta semana foi anulado por acordo mútuo — esta aposta não tem vencedor.'}</div>
      <button class="g btn-xs btn-full" onclick="betCancelVoided()">🗑️ Limpar aposta desta semana</button>
    </div>`;
  }

  if (b.status === 'locked' && bs.isPending) {
    const realWinner = bs.winner;
    const souVencedor = (realWinner === me);
    const badgeLbl = bs.isOldWeek ? 'Semana anterior' : 'Fim de Semana';
    return `<div class="bet-card bet-pending">
      <div class="row-between"><b class="t-gold t-xs">🏆 Aposta Pendente de Conclusão</b><span class="chip chip-warn">${badgeLbl}</span></div>
      <div class="subbox t-xs fw-b">"${esc(b.text)}"</div>
      ${souVencedor
        ? `<button class="b btn-sm btn-full" onclick="betConfirmSettled('${jsEsc(realWinner)}')">✅ Confirmar que ${esc(outro)} cumpriu a aposta</button>
           <div class="t-xxs t-dim tc">Só depois de confirmares abre espaço para a próxima aposta.</div>
           ${!b.winner ? `<button class="g btn-xs btn-full mt1" onclick="betTransferWinner('${jsEsc(outro)}')">🔄 Esta aposta era de ${esc(outro)} (semana passada)</button>` : ''}`
        : `<div class="subbox t-xs t-gold tc">⏳ À espera que <b>${esc(realWinner === 'Empate' ? outro : realWinner)}</b> confirme que cumpriste a aposta.</div>`
      }
    </div>`;
  }

  if (b.status === 'locked') {
    return `<div class="bet-card bet-locked">
      <div class="row-between"><b class="t-acc t-xs">🔒 Aposta Fechada da Semana</b><span class="chip chip-ok">Em Curso</span></div>
      <div class="subbox t-xs fw-b">"${esc(b.text)}"</div>
      <div class="row-between t-xxs t-dim"><span>Proposta por: <b>${esc(b.proposedBy || '—')}</b></span><span>Fecha Sexta às 23:59</span></div>
    </div>`;
  }

  const possoAceitar = (b.status === 'negotiating' && b.proposedBy && b.proposedBy !== me);
  const lm = b.lastMsg || {}, msgMinha = lm[me], msgOutro = lm[outro];

  return `<div class="bet-card">
    <div class="row-between">
      <span class="t-xxs upper t-gold fw-b">🎁 Aposta / Prémio da Semana</span>
      <span class="chip">${b.status === 'negotiating' ? '💬 Em negociação' : '✍️ Sem aposta'}</span>
    </div>
    <div class="subbox">
      <div class="t-xxs t-dim">${b.text ? `Aposta em causa (proposta por <b>${esc(b.proposedBy)}</b>):` : 'Nenhuma aposta proposta ainda'}</div>
      <div class="t-xs fw-b mt1">${b.text ? `"${esc(b.text)}"` : '—'}</div>
    </div>
    ${possoAceitar ? `<button class="b btn-sm btn-full" onclick="betAccept()">🤝 Aceitar Aposta e Fechar Semana</button>`
      : (b.status === 'negotiating' && b.proposedBy === me) ? `<div class="t-xxs t-gold tc">⏳ À espera que <b>${esc(outro)}</b> aceite ou responda...</div>` : ''}
    ${(msgMinha || msgOutro) ? `<div class="col-sm">
      ${msgMinha ? `<div class="bet-msg" style="border-color:var(--border-hi)"><div class="row-between t-xxs t-acc fw-b"><span>${esc(me)}</span><span>${msgMinha.t}</span></div><div>${esc(msgMinha.msg)}</div></div>` : ''}
      ${msgOutro ? `<div class="bet-msg"><div class="row-between t-xxs t-soft fw-b"><span>${esc(outro)}</span><span>${msgOutro.t}</span></div><div>${esc(msgOutro.msg)}</div></div>` : ''}
    </div>` : ''}
    <div class="row">
      <input id="betChatInp" class="i i-sm f1" placeholder="Mensagem de negociação..." onkeydown="if(event.key==='Enter')betSendChat()">
      <button class="g btn-xs shrink0" onclick="betSendChat()">Enviar</button>
    </div>
    <div class="row pt2">
      <input id="betInput" class="i i-sm f1" placeholder="Definir aposta em causa..." value="${esc(b.text || '')}">
      <button class="b btn-xs shrink0" onclick="betPropose()">Propor</button>
    </div>
  </div>`;
}

/* Media do Boss & Lutadores com Cache + Pré-carregamento */
const TIER_STYLES = [
  { name: 'BASE',       col: '#ef4444', glow: 'rgba(239,68,68,.35)',  sparks: 16, speed: 0.65 },
  { name: 'FÚRIA',      col: '#f97316', glow: 'rgba(249,115,22,.48)', sparks: 30, speed: 1.10 },
  { name: 'SOBRECARGA', col: '#a855f7', glow: 'rgba(168,85,247,.55)', sparks: 42, speed: 1.45 },
  { name: 'COLOSSO',    col: '#eab308', glow: 'rgba(234,179,8,.60)',  sparks: 55, speed: 1.85 },
  { name: 'APEX',       col: '#f43f5e', glow: 'rgba(244,63,94,.75)',  sparks: 70, speed: 2.35 }
];
let _bossAnimId = null, _bossEnraged = false, _bossDead = false;
const MEDIA_MAP_KEY = 'gymrpg_media_map_v1';
const _mediaCache = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(MEDIA_MAP_KEY) || 'null');
    if (raw && raw.ts && (Date.now() - raw.ts) < 7 * 864e5 && raw.map) return raw.map;
  } catch (e) {}
  return {};
})();
function saveMediaCache() {
  try { localStorage.setItem(MEDIA_MAP_KEY, JSON.stringify({ ts: Date.now(), map: _mediaCache })); } catch (e) {}
}

const getTierStyle = tier => TIER_STYLES[Math.max(0, Math.min(TIER_STYLES.length - 1, (tier || 1) - 1))];

function keepVideoAlive(vid) {
  if (!vid || vid._aliveBound) return;
  vid._aliveBound = true;
  vid.muted = true; vid.defaultMuted = true; vid.playsInline = true; vid.loop = true;
  const nudge = () => { if (V === 'a' && vid.style.display !== 'none' && vid.paused && !(vid.id === 'arBossVid' && _bossDead) && !(vid.id === 'mbVid' && _mbDead)) vid.play().catch(() => {}); };
  vid.addEventListener('ended', () => { vid.currentTime = 0; nudge(); });
  vid.addEventListener('stalled', nudge);
  vid.addEventListener('pause', () => setTimeout(nudge, 150));
}

async function resolveFirstMedia(cacheKey, candidates) {
  if (_mediaCache[cacheKey]) return _mediaCache[cacheKey];
  // Proba em paralelo via HEAD para evitar 8+ 404s em sequência
  const checks = await Promise.all(candidates.map(c =>
    fetch(c.src, { method: 'HEAD' }).then(r => (r && r.ok ? c : null)).catch(() => null)
  ));
  const hit = checks.find(Boolean) || null;
  if (hit) {
    _mediaCache[cacheKey] = hit;
    saveMediaCache();
  }
  return hit;
}

function attachArenaVideo(vid, img, rawSrc, isBoss) {
  const syncUrl = getCachedVideoSync(rawSrc);
  const apply = u => {
    if (!document.body.contains(vid)) return;
    const src = u || rawSrc;
    vid.onloadeddata = () => {
      if (!document.body.contains(vid)) return;
      img.style.display = 'none';
      vid.style.display = 'block';
      if (isBoss && _bossDead) vid.pause();
      else vid.play().catch(() => {});
    };
    if (vid.getAttribute('src') !== src) { vid.src = src; }
    if (vid.readyState >= 2) {
      img.style.display = 'none';
      vid.style.display = 'block';
    }
    if (isBoss && _bossDead) vid.pause();
    else vid.play().catch(() => {});
  };
  if (syncUrl) { apply(syncUrl); return; }
  getFastVideoUrl(rawSrc).then(apply);
}

function loadBossMedia(bossNumber, tier) {
  const vid = $('#arBossVid'), img = $('#arBossImg');
  if (!vid || !img) return;
  keepVideoAlive(vid);

  // Poster imediato enquanto o vídeo abre (zero ecrã preto)
  const posterWebp = sharedMedia(`boss_${bossNumber}_t1.webp`);
  const posterJpg = sharedMedia(`boss_${bossNumber}_t1.jpg`);
  img.onerror = () => { img.onerror = null; img.src = posterJpg; };
  img.src = posterWebp;
  img.style.display = 'block';

  const cacheKey = `boss_${bossNumber}_${tier}`;
  const cached = _mediaCache[cacheKey];
  if (cached) {
    if (cached.type === 'vid') {
      attachArenaVideo(vid, img, cached.src, true);
    } else {
      vid.style.display = 'none';
      img.src = cached.src;
      img.style.display = 'block';
    }
    return;
  }

  const maxT = Math.min(5, Math.max(1, tier || 1)), candidates = [];
  for (let t = maxT; t >= 1; t--) {
    candidates.push({ type: 'vid', src: sharedMedia(`boss_${bossNumber}_t${t}.mp4`) });
    candidates.push({ type: 'img', src: sharedMedia(`boss_${bossNumber}_t${t}.webp`) });
    candidates.push({ type: 'img', src: sharedMedia(`boss_${bossNumber}_t${t}.jpg`) });
    candidates.push({ type: 'img', src: sharedMedia(`boss_${bossNumber}_t${t}.png`) });
  }
  resolveFirstMedia(cacheKey, candidates).then(hit => {
    if (!hit || $('#arBossVid') !== vid) return;
    if (hit.type === 'vid') attachArenaVideo(vid, img, hit.src, true);
    else { vid.style.display = 'none'; img.src = hit.src; img.style.display = 'block'; }
  });
}

function loadFighterMedia(vidId, imgId, basePath, fallbackPhoto, mirror) {
  const vid = $('#' + vidId), img = $('#' + imgId);
  if (!vid || !img) return;
  keepVideoAlive(vid);
  vid.classList.toggle('mirror', !!mirror);
  img.classList.toggle('mirror', !!mirror);

  const cached = _mediaCache[basePath];
  if (cached) {
    if (cached.type === 'vid') {
      attachArenaVideo(vid, img, cached.src, false);
    } else {
      vid.style.display = 'none'; img.src = cached.src; img.style.display = 'block';
    }
    return;
  }

  vid.style.display = 'none';
  img.style.display = 'none';

  const candidates = [
    { type: 'vid', src: basePath + '.mp4' },
    { type: 'img', src: basePath + '.webp' },
    { type: 'img', src: basePath + '.jpg' },
    { type: 'img', src: basePath + '.png' }
  ];
  resolveFirstMedia(basePath, candidates).then(hit => {
    if ($('#' + vidId) !== vid) return;
    if (!hit) {
      if (fallbackPhoto) { img.src = fallbackPhoto; img.style.display = 'block'; }
      return;
    }
    if (hit.type === 'vid') attachArenaVideo(vid, img, hit.src, false);
    else { vid.style.display = 'none'; img.src = hit.src; img.style.display = 'block'; }
  });
}

let _mbAnimId = null, _mbDead = false, _mbEnraged = false;
function stopBossCanvas() {
  if (_bossAnimId) { cancelAnimationFrame(_bossAnimId); _bossAnimId = null; }
  if (_mbAnimId) { cancelAnimationFrame(_mbAnimId); _mbAnimId = null; }
}
function startBossCanvas(tier, enraged, dead) {
  stopBossCanvas();
  _bossEnraged = !!enraged;
  _bossDead = !!dead;
  const cv = $('#arBossCanvas'); if (!cv) return;
  const ctx = cv.getContext('2d'), st = getTierStyle(tier);
  cv.width = cv.clientWidth || 320; cv.height = cv.clientHeight || 400;
  const sparkCount = _bossDead ? 20 : (st.sparks + (_bossEnraged ? 24 : 0));
  const pts = Array.from({ length: sparkCount }, () => ({
    x: Math.random() * cv.width, y: Math.random() * cv.height,
    r: 1 + Math.random() * (tier >= 4 || _bossEnraged ? 2.4 : 1.7),
    vy: (0.4 + Math.random() * 1.1) * st.speed,
    vx: (Math.random() - 0.5) * 0.65 * st.speed,
    a: 0.25 + Math.random() * 0.7
  }));
  function tick() {
    _bossAnimId = requestAnimationFrame(tick);
    if (document.hidden || V !== 'a') return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const mult = _bossDead ? 0.42 : (_bossEnraged ? 1.65 : 1);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      p.y -= p.vy * mult; p.x += p.vx * mult;
      if (p.y < -6) { p.y = cv.height + 6; p.x = Math.random() * cv.width; }
      if (p.x < -6) p.x = cv.width + 6;
      if (p.x > cv.width + 6) p.x = -6;
      ctx.fillStyle = _bossDead ? (i % 3 === 0 ? '#fde047' : '#94a3b8') : ((_bossEnraged && i % 2 === 0) ? '#ff5533' : st.col);
      ctx.globalAlpha = _bossDead ? p.a * 0.65 : (_bossEnraged ? Math.min(1, p.a + 0.15) : p.a);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  tick();
}

let _mediaPreloaded = false;
function preloadArenaMedia() {
  if (!hasCoupleRoom()) return;
  const wk = wkn(dnum(td()));
  const bossNum = (Math.abs(wk) % BOSSES.length) + 1;
  const tier = Math.min(5, getActiveBossTier(wk));
  warmImage(sharedMedia(`boss_${bossNum}_t1.webp`));
  const bossKey = `boss_${bossNum}_${tier}`;
  const maxT = Math.min(5, Math.max(1, tier || 1)), cands = [];
  for (let t = maxT; t >= 1; t--) {
    cands.push({ type: 'vid', src: sharedMedia(`boss_${bossNum}_t${t}.mp4`) });
    cands.push({ type: 'img', src: sharedMedia(`boss_${bossNum}_t${t}.webp`) });
    cands.push({ type: 'img', src: sharedMedia(`boss_${bossNum}_t${t}.jpg`) });
  }
  resolveFirstMedia(bossKey, cands).then(hit => {
    if (hit && hit.type === 'vid') getFastVideoUrl(hit.src);
    else if (hit) warmImage(hit.src);
  });
  [sharedMedia('tug_joao'), sharedMedia('tug_midina')].forEach(bp => {
    resolveFirstMedia(bp, [{ type: 'vid', src: bp + '.mp4' }, { type: 'img', src: bp + '.webp' }, { type: 'img', src: bp + '.jpg' }])
      .then(hit => { if (hit && hit.type === 'vid') getFastVideoUrl(hit.src); else if (hit) warmImage(hit.src); });
  });
}

function preloadKeyMedia() {
  if (_mediaPreloaded || isOnboardingNeeded()) return;
  _mediaPreloaded = true;
  try {
    const s = S(), k = stg(s.lv)[0];
    warmImage(asrc('frente', s.lv));
    warmImage(asrc('costas', s.lv));
    if (hasV(k)) vsrc(k);
    const curMoNum = Math.max(1, Math.min(12, (+td().slice(5, 7) || 1)));
    warmImage(sharedMedia(`megaboss_${curMoNum}.jpg`));
    if (hasCoupleRoom()) setTimeout(preloadArenaMedia, 650);
  } catch (e) {}
}

function renderPrevWeekTugHTML(curWk, peerName) {
  const prevWk = curWk - 1;
  const me = DUO.me || P.defaultName;
  const outro = peerName || getPeerFallbackName();
  if (isWeekVoided(prevWk)) {
    return `<div class="tug-prev-row"><span>📅 Semana passada</span><span class="t-mut">${isWeekDeload(prevWk) ? '🛌 Semana de Descarga do Casal' : '🤒 Anulada por acordo mútuo'}</span></div>`;
  }
  const obj = DUO.hist && DUO.hist[prevWk];
  if (!obj) return '';
  const rm = obj[me] ? (+obj[me].rel || 0) : 0;
  const rp = obj[outro] ? (+obj[outro].rel || 0) : 0;
  const tot = rm + rp;
  if (!(tot > 0)) return '';
  const myP = Math.min(92, Math.max(8, Math.round((rm / tot) * 100)));
  const rvP = 100 - myP;
  if (Math.abs(rm - rp) < 0.05) {
    return `<div class="tug-prev-row"><span>📅 Semana passada</span><b class="t-gold">🤝 Empate (50% – 50%)</b></div>`;
  }
  const won = rm > rp;
  const winName = won ? me : outro;
  const score = won ? `${myP}% – ${rvP}%` : `${rvP}% – ${myP}%`;
  return `<div class="tug-prev-row"><span>📅 Semana passada</span><span class="num"><b class="${won ? 't-acc' : 't-soft'}">🏅 ${esc(winName)} venceu</b> (${score})</span></div>`;
}

function setArenaTab(tab) {
  arenaTab = tab === 'league' ? 'league' : 'couple';
  if (arenaTab === 'league') {
    LEAGUE.seenTs = Date.now();
    saveLeagueCache();
    leaguePoll(true);
  } else {
    duoPoll(true);
  }
  R();
}

function vArenaTopTabs() {
  const myS = getMySlug();
  const hasLgDot = LEAGUE.enabled && (LEAGUE.feed || []).some(e => e && e.slug !== myS && e.who !== (DUO.me || P.defaultName) && +e.ts > (+LEAGUE.seenTs || 0));
  return `<div class="subtabs">
    <button class="subtab ${arenaTab === 'couple' ? 'on' : ''}" onclick="setArenaTab('couple')">💞 Casal</button>
    <button class="subtab ${arenaTab === 'league' ? 'on' : ''}" onclick="setArenaTab('league')">🏆 Liga de Amigos${hasLgDot ? ' 🔴' : ''}</button>
  </div>`;
}

function previewCoupleRoomInp(val) {
  const el = $('#coupleRoomPreview');
  if (!el) return;
  const p = (val || '').trim();
  el.textContent = p ? `Sala do casal: ${makeCoupleRoom(DUO.me || P.defaultName, p)}` : 'Os dois devem usar os mesmos nomes para cair na mesma sala.';
}

function pickCouplePartner(name) {
  const inp = $('#couplePartnerInp');
  if (inp) { inp.value = name; previewCoupleRoomInp(name); }
}

async function linkCoupleByName() {
  const partner = ($('#couplePartnerInp')?.value || '').trim();
  const me = (DUO.me || P.defaultName).trim();
  if (!partner) return toast('Escreve o nome do teu parceiro ou parceira!');
  if (slugify(partner) === slugify(me)) return toast('O nome do parceiro tem de ser diferente do teu!');
  DUO.url = DUO.url || DEFAULT_FB_URL;
  DUO.room = makeCoupleRoom(me, partner);
  DUO.partnerName = partner;
  DUO.peer = null;
  DUO.feed = [];
  DUO.trophies = [];
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  D.duo = { url: DUO.url, room: DUO.room, me: DUO.me, partnerName: partner };
  save();
  flushCloudNow();
  toast(`💞 Arena de Casal ligada (${DUO.room})! Assim que ${partner} ligar com o teu nome, ficam emparelhados.`);
  arenaTab = 'couple';
  await duoPushWorkout(null, null, S());
  await duoPoll(true);
  R();
}

function unlinkCouple() {
  if (!confirm('Desligar a Arena de Casal atual? (Os teus treinos individuais e a tua posição na Liga não se perdem.)')) return;
  DUO.room = '';
  DUO.partnerName = '';
  DUO.peer = null;
  DUO.feed = [];
  DUO.trophies = [];
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  D.duo = { url: DUO.url, room: '', me: DUO.me, partnerName: '' };
  save();
  leaguePush(null, null, S());
  toast('Arena de Casal desligada');
  R();
}

function vCoupleSetup() {
  const myS = getMySlug();
  const candidates = Object.values(LEAGUE.players || {})
    .filter(p => p && p.name && p.slug !== myS && (!p.coupleRoom || p.coupleRoom === makeCoupleRoom(DUO.me, p.name)))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-PT'));

  return `${vArenaTopTabs()}
  <div class="c c-hi col">
    <div class="row-between">
      <b class="t-gold">💞 Ativar Arena de Casal Privada</b>
      <span class="chip">Boss + Duelo</span>
    </div>
    <p class="t-xs t-dim">Cria a vossa Arena privada (Boss Semanal, Cabo de Guerra Seg–Sex, Apostas e Baú de Recompensas) sem configurar links nem passes: <b>basta os dois escreverem o nome um do outro</b>.</p>
    <div class="subbox t-xs">O teu nome: <b class="t-acc">${esc(DUO.me || P.defaultName)}</b></div>
    ${candidates.length ? `<div class="col-sm">
      <div class="t-xxs upper t-dim">👥 Tocar num amigo já na Liga:</div>
      <div class="row row-wrap" style="gap:6px">
        ${candidates.map(c => `<button type="button" class="lg-pick-chip" onclick="pickCouplePartner('${jsEsc(c.name)}')">${c.gender === 'f' ? '♀️' : '♂️'} ${esc(c.name)}</button>`).join('')}
      </div>
    </div>` : ''}
    <label class="t-xs t-dim">Nome do teu parceiro / parceira
      <input id="couplePartnerInp" class="i mt1" placeholder="Ex: Ana, Rui..." oninput="previewCoupleRoomInp(this.value)" onkeydown="if(event.key==='Enter')linkCoupleByName()">
    </label>
    <div id="coupleRoomPreview" class="t-xxs t-gold">Os dois devem usar os mesmos nomes para cair na mesma sala.</div>
    <button class="b btn-full" onclick="linkCoupleByName()">💞 Ligar Casal</button>
    <div class="t-xxs t-mut">Se treinares a solo, podes continuar a competir normalmente em <b>🏆 Liga de Amigos</b>!</div>
  </div>`;
}

function vArena() {
  if (arenaTab === 'league') return vArenaTopTabs() + vLeague();
  if (!hasCoupleRoom()) {
    if (P.isFriendsApp) return vCoupleSetup();
    return `${vArenaTopTabs()}<div class="c c-warn col">
      <b class="t-gold">⚔️ Arena de Casal</b>
      <p class="t-xs t-dim">Liga a sala do Firebase no separador <b>Dados</b> para ativar o Boss Semanal, o Cabo de Guerra e a Aposta.</p>
      <button class="b btn-sm" onclick="V='d';R()">Ir para Dados</button>
    </div>`;
  }
  const s = S(), my = getMyWeekStats(s), p = DUO.peer;
  const peerActive = p && p.wk === my.wk;
  const pRel = peerActive ? (+p.rel || 0) : 0, pXP = peerActive ? (+p.wkXP || 0) : 0;
  const bossTruce = isWeekDeload(my.wk);
  const bossIdx = Math.abs(my.wk) % BOSSES.length;
  const [rawBossName] = BOSSES[bossIdx];
  const tier = getActiveBossTier(my.wk);
  const { maxHP: bossMaxHP, pressurePct } = getBossMaxHP(my.wk, tier);
  const bothRaced = my.wkHasRace && peerActive && !!p.wkHasRace;
  const dmgTotal = bossTruce ? 0 : (my.wkXP + pXP + (bothRaced ? 500 : 0));
  const bossHP = bossTruce ? bossMaxHP : Math.max(0, bossMaxHP - dmgTotal);
  const bossDead = !bossTruce && bossHP === 0;
  const ok = getOverkillInfo(dmgTotal, bossMaxHP);
  const isEnraged = !bossTruce && !bossDead && (bossHP / bossMaxHP) < 0.25;
  const comboToday = !bossTruce && !bossDead && isCoupleComboActiveToday();
  const claimed = !!(DUO.claims && DUO.claims[my.wk + '|' + DUO.me]);
  const dow = new Date().getDay(), weekEnded = (dow === 6 || dow === 0);
  const tugVoided = isWeekVoided(my.wk);
  const totRel = my.rel + pRel;
  const myPct = totRel > 0 ? Math.min(92, Math.max(8, Math.round((my.rel / totRel) * 100))) : 50;
  const pct = (weekEnded || tugVoided) ? 50 : myPct;
  const leader = tugVoided ? 'Empate' : (my.rel > pRel ? DUO.me : pRel > my.rel ? (p ? p.name : 'Parceiro') : 'Empate');
  const wins = getCupWins(my, p, weekEnded);
  const cStk = getCoupleWeekStreak(my, p);
  const daysLeft = getBossDaysLeft();
  const hpTags = `${pressurePct > 0 ? ` <span class="ar-press-tag">+${pressurePct}%</span>` : ''}`;

  return `${vArenaTopTabs()}<div class="ar-wrap">
    <div id="arLivePresence">${renderLivePresenceHTML()}</div>
    <div id="arBossStage" class="ar-boss-stage ${isEnraged ? 'ar-boss-enrage' : ''} ${bossDead ? 'ar-boss-dead' : ''} ${bossTruce ? 'ar-boss-truce' : ''}">
      <video id="arBossVid" class="ar-boss-media" autoplay loop muted playsinline style="display:none"></video>
      <img id="arBossImg" class="ar-boss-media" alt="${esc(rawBossName)}">
      <canvas id="arBossCanvas" class="ar-boss-canvas"></canvas>
      <div id="arBossChestWrap">${bossTruce ? '' : renderBossChestOverlayHTML(my.wk, bossDead, claimed)}</div>
      <div class="ar-boss-hud-top">
        <div class="ar-boss-head">
          <div id="arBossName" class="ar-boss-name">${esc(rawBossName)}</div>
          <div class="row" style="gap:5px">
            <span id="arBossDays" class="ar-days-badge ${bossDead || bossTruce ? 'hidden' : ''}">${daysLeft === 1 ? '⏳ Último dia' : `⏳ ${daysLeft}d`}</span>
            <div id="arBossTier" class="ar-tier-badge">TIER ${tier}</div>
          </div>
        </div>
        <div class="ar-hp-track">
          <div id="arHpFill" class="ar-hp-fill" style="width:${bossTruce ? 100 : Math.min(100, (bossHP / bossMaxHP) * 100)}%"></div>
          <div class="ar-hp-grid"></div>
          <div id="arHpTxt" class="ar-hp-txt">${bossTruce ? `PAUSADO <span class="ar-truce-tag">🛌 TRÉGUA</span>` : bossDead ? `0 / ${fx(bossMaxHP)} HP <span class="ar-dead-tag">DERROTADO</span>` : `${fx(bossHP)} / ${fx(bossMaxHP)} HP${hpTags}`}</div>
        </div>
        <div id="arOverkillSlot">${(!bossTruce && bossDead && ok.dmg > 0) ? `<div class="ar-ok-track mt1"><div class="ar-ok-fill" style="width:${ok.pct}%"></div><div class="ar-ok-txt">⚡ OVERKILL +${fx(ok.dmg)} · ${!claimed ? `+${ok.lootBonus}% sorte Raro/Épico` : 'Dano extra esta semana'}</div></div>` : ''}</div>
      </div>
      <div class="ar-boss-hud-bot">
        <div id="arDmgSplit" class="ar-dmg-split">
          ${bossTruce ? `<span>🛌 Descarga do Casal</span><span>Tiers &amp; Pressão congelados</span>` : `<span>⚔️ ${esc(DUO.me)}: ${fx(my.wkXP)} dano</span><span>⚔️ ${esc(p ? p.name : 'Parceiro')}: ${fx(pXP)} dano</span>`}
        </div>
        <div id="arBossLootSlot">${renderBossStatusSlotHTML(my.wk, bossHP, bossDead, isEnraged, comboToday, bothRaced, claimed, bossTruce)}</div>
      </div>
    </div>

    <div class="tug-card">
      <div class="tug-top">
        <span id="tugTitle">${bossTruce ? '🛌 Descarga do Casal · Em pausa' : tugVoided ? '🤒 Cabo de Guerra Anulado · Não conta' : (weekEnded ? (leader === 'Empate' ? '🤝 Fim de Semana · Empate' : '🏆 Vencedor: ' + esc(leader)) : '⚡ Choque Semanal · ' + esc(leader === 'Empate' ? 'Empate' : leader + ' na frente'))}</span>
        <div class="row">
          <span id="tugCupBadge" class="tug-cup">${bossTruce ? '🛌 Trégua' : tugVoided ? '⏸️ Anulado' : `🏆 ${pct}% – ${100 - pct}%`}</span>
          <button class="g btn-xs btn-sq" onclick="duoPushWorkout(null,null,S()).then(()=>duoPoll(true))">🔄</button>
        </div>
      </div>
      <button type="button" id="tugAnnualCup" class="tug-annual-row tug-cup-btn" onclick="openCupHistoryModal()" title="Ver histórico da Taça e Temporadas">
        <span>🏆 Taça · <span class="t-acc">💞 ${cStk.streak} sem.</span></span>
        <b class="t-gold num">${esc(DUO.me)} ${wins.myWins} – ${wins.peerWins} ${esc(p ? p.name : 'Parceiro')} <span class="t-acc">▾</span></b>
      </button>
      <div id="tugPrevWk">${renderPrevWeekTugHTML(my.wk, p ? p.name : '')}</div>
      <div id="tugWinnerSlot">${(weekEnded && !tugVoided) ? `<div class="tug-winner-banner">
        ${leader === 'Empate' ? '🤝 A semana terminou empatada!' : `🏆 ${esc(leader)} venceu o Cabo de Guerra desta semana!`}
        <div class="t-xxs t-dim mt1">Cabo de Guerra a zeros no fim de semana · recomeça Segunda-feira</div>
      </div>` : ''}</div>
      <div id="tugArena" class="tug-arena ${tugVoided ? 'tug-voided' : ''}">
        <div class="tug-grid"></div>
        <div id="tugLeftBar" class="tug-side-l" style="width:50%"></div>
        <div id="tugRightBar" class="tug-side-r" style="width:50%"></div>
        <div id="tugClashWrap" class="tug-clash-wrap" style="left:50%">
          <video id="tugVidL" class="tug-fighter left" autoplay loop muted playsinline style="display:none"></video>
          <img id="tugImgL" class="tug-fighter left" style="display:none" alt="">
          <div class="tug-wall"></div>
          <video id="tugVidR" class="tug-fighter right" autoplay loop muted playsinline style="display:none"></video>
          <img id="tugImgR" class="tug-fighter right" style="display:none" alt="">
        </div>
        <div class="tug-pcts"><span id="tugPctL">${tugVoided ? '—' : (pct + '%')}</span><span id="tugPctR">${tugVoided ? '—' : ((100 - pct) + '%')}</span></div>
      </div>
      <div id="tugStats" class="tug-stats"></div>
      <div id="tugVoidBox" class="tug-void-box">${renderTugVoidHTML(my.wk, p ? p.name : '')}</div>
    </div>

    <div class="ar-taunts">
      <button class="ar-taunt-btn" onclick="duoSendTaunt('fire')">🔥 Bora!</button>
      <button class="ar-taunt-btn" onclick="duoSendTaunt('crown')">👑 Brilhante!</button>
      <button class="ar-taunt-btn" onclick="duoSendTaunt('eyes')">👀 Passei-te!</button>
    </div>

    <div id="betContainer">${renderWeeklyBetCard(weekEnded, leader, p ? p.name : '', tugVoided, bossTruce)}</div>

    <div class="subtabs">
      <button id="arSubTrophy" class="subtab ${subA === 'trophy' ? 'on' : ''}" onclick="setArenaSub('trophy')">🏆 Troféus &amp; Vales${(() => { const u = (DUO.trophies || []).filter(t => t.loot && !t.loot.used && !(+t.wk === my.wk && !claimed)).length; return u ? ` (${u})` : ''; })()}</button>
      <button id="arSubFeed" class="subtab ${subA === 'feed' ? 'on' : ''}" onclick="setArenaSub('feed')">🔔 Atividade</button>
    </div>
    <div id="arTrophyWrap" class="col" style="display:${subA === 'trophy' ? 'flex' : 'none'}">
      <div id="arCoupleStats">${renderCoupleStatsHTML(my.wk, claimed, dmgTotal)}</div>
      <div id="arTrophyPanel" class="ar-trophy-grid">${renderTrophyPanelHTML(my.wk, claimed)}</div>
      <div class="g2">
        <button class="g btn-xs" onclick="openAuraModal()">✨ Auras dos Bosses (${getUnlockedAuraSkins().length}/${BOSS_AURA_SKINS.length})</button>
        <button class="g btn-xs" onclick="V='d';R();scrollTo(0,0)">🤫 Esconder no Baú</button>
      </div>
    </div>
    <div id="arFeedPanel" class="c col-sm" style="display:${subA === 'feed' ? 'block' : 'none'}">
      ${renderFeedPanelHTML()}
    </div>
  </div>`;
}

function mountArena() {
  if (arenaTab === 'league') {
    LEAGUE.seenTs = Date.now();
    saveLeagueCache();
    renderBnav();
    mountMegaBoss();
    leaguePoll(false);
    return;
  }
  if (!hasCoupleRoom()) return;
  duoPoll(false);
  DUO.seenTs = Date.now();
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  renderBnav();
  const s = S(), my = getMyWeekStats(s), p = DUO.peer;
  const peerActive = p && p.wk === my.wk;
  const pRel = peerActive ? (+p.rel || 0) : 0;
  const bossIdx = Math.abs(my.wk) % BOSSES.length;
  const tier = getActiveBossTier(my.wk);
  const { maxHP: bossMaxHP } = getBossMaxHP(my.wk, tier);
  const pXP = peerActive ? (+p.wkXP || 0) : 0;
  const bothRaced = my.wkHasRace && peerActive && !!p.wkHasRace;
  const bossTruce = isWeekDeload(my.wk);
  const bossHP = bossTruce ? bossMaxHP : Math.max(0, bossMaxHP - (my.wkXP + pXP + (bothRaced ? 500 : 0)));
  const bossDead = !bossTruce && bossHP === 0;
  const isEnraged = !bossTruce && !bossDead && (bossHP / bossMaxHP) < 0.25;
  _bossDead = bossDead || bossTruce;
  const st = getTierStyle(tier);
  const stage = $('#arBossStage');
  if (stage) {
    stage.style.setProperty('--tier-col', st.col);
    stage.style.setProperty('--tier-glow', st.glow);
    stage.classList.toggle('ar-boss-enrage', isEnraged);
    stage.classList.toggle('ar-boss-dead', bossDead);
    stage.classList.toggle('ar-boss-truce', bossTruce);
    const tierEl = $('#arBossTier');
    if (tierEl) tierEl.textContent = `TIER ${tier} · ${st.name}`;
  }
  loadBossMedia(bossIdx + 1, tier);
  startBossCanvas(tier, isEnraged, bossDead || bossTruce);

  const arena = $('#tugArena');
  if (arena) {
    const meCol = P.isMidina ? '#38bdf8' : '#39ff88';
    const rvCol = P.isMidina ? '#39ff88' : '#38bdf8';
    arena.style.setProperty('--me-col', meCol);
    arena.style.setProperty('--rv-col', rvCol);
    arena.style.setProperty('--me-rgb', P.isMidina ? '56, 189, 248' : '57, 255, 136');
    arena.style.setProperty('--rv-rgb', P.isMidina ? '57, 255, 136' : '56, 189, 248');

    const dow = new Date().getDay(), weekEnded = (dow === 6 || dow === 0);
    const tugVoided = isWeekVoided(my.wk);
    const totRel = my.rel + pRel;
    const myPct = totRel > 0 ? Math.min(92, Math.max(8, Math.round((my.rel / totRel) * 100))) : 50;
    const pct = (weekEnded || tugVoided) ? 50 : myPct;
    const [minP, maxP] = Array.isArray(P.tugBounds) ? P.tugBounds : [20, 80];
    const visualPos = tugVoided ? 50 : Math.max(minP, Math.min(maxP, pct));
    $('#tugLeftBar').style.width = visualPos + '%';
    $('#tugRightBar').style.width = (100 - visualPos) + '%';
    $('#tugClashWrap').style.left = visualPos + '%';

    const myIsFem = !!P.isMidina;
    const peerIsFem = (p && p.gender) ? (p.gender === 'f') : !myIsFem;
    arena.style.setProperty('--tug-l-right', myIsFem ? '125px' : '-45px');
    arena.style.setProperty('--tug-r-left', !peerIsFem ? '118px' : '-32px');
    const baseL = sharedMedia(myIsFem ? 'tug_midina' : 'tug_joao');
    const baseR = sharedMedia(peerIsFem ? 'tug_midina' : 'tug_joao');
    loadFighterMedia('tugVidL', 'tugImgL', baseL, '', myIsFem);
    loadFighterMedia('tugVidR', 'tugImgR', baseR, '', !peerIsFem);

    updateArenaDOM();
  }
}

function setArenaSub(mode) {
  subA = mode;
  $('#arSubTrophy').classList.toggle('on', mode === 'trophy');
  $('#arSubFeed').classList.toggle('on', mode === 'feed');
  const tw = $('#arTrophyWrap');
  if (tw) tw.style.display = mode === 'trophy' ? 'flex' : 'none';
  $('#arFeedPanel').style.display = mode === 'feed' ? 'block' : 'none';
}

/* ===== LIGA DE AMIGOS (SEG–DOM, RANKING INDIVIDUAL, CASAL VS CASAL & FEED) ===== */
function computeLeagueRangeStats(s, dStart, dEnd, ymFilter) {
  const ss = D.ss.filter(x => {
    if (!x || !x.d) return false;
    if (ymFilter) return x.d.slice(0, 7) === ymFilter;
    const n = dnum(x.d);
    return n >= dStart && n <= dEnd;
  });
  const races = (D.races || []).filter(r => {
    if (!r || !(+r.sec > 0) || !r.d) return false;
    if (ymFilter) return r.d.slice(0, 7) === ymFilter;
    const n = dnum(r.d);
    return n >= dStart && n <= dEnd;
  });

  const bm = bossMult();
  let volRaw = 0, cardioEq = 0, km = 0, xp = 0, dmg = 0;

  ss.forEach(x => {
    const sKg = swt(x);
    km += extractRunMetrics(x.ex).km;
    const gx = s.sx.get(x) || {};
    xp += Math.round((gx.x || 0) * bm);
    dmg += Math.round(((gx.x || 0) + (gx.prCrit || 0)) * bm);
    (x.ex || []).forEach(e => {
      const n = nz(e.n);
      const isSpecialCardio = (n === 'cooper' || n.includes('cooper')) || (P.specialCardioXP && (n.includes('3.1') || n.includes('3,1')));
      const v = isSpecialCardio ? 0 : volE(e, sKg);
      if (v > 0) volRaw += v;
      else cardioEq += xpE(e, sKg) * XP_DIV;
    });
  });

  races.forEach(r => {
    km += (+r.km || 0);
    const rInfo = (s.racesMeta && s.racesMeta.map.get(r)) || {};
    const rXp = +rInfo.xp || 0;
    xp += Math.round(rXp * bm);
    dmg += (+rInfo.baseBossDmg || Math.round(rXp * 1.5 * bm));
    cardioEq += rXp * XP_DIV;
  });

  const kg = getLatestWeight() || +D.p.kg || 70;
  const rel = Math.round((((Math.round(volRaw) + cardioEq) / kg) * (+P.relBoost || 1)) * 10) / 10;
  return {
    rel,
    xp: Math.round(xp),
    dmg: Math.round(dmg),
    km: Math.round(km * 10) / 10,
    trades: ss.length + races.length
  };
}

function getMyLeagueStats(s) {
  const T = dnum(td()), wk = wkn(T), w0 = wk * 7 - 3, curYM = td().slice(0, 7);
  const cur = computeLeagueRangeStats(s, w0, w0 + 6, null);
  const prev = computeLeagueRangeStats(s, w0 - 7, w0 - 1, null);
  const mo = computeLeagueRangeStats(s, 0, 0, curYM);
  return { wk, prevWk: wk - 1, ym: curYM, cur, prev, mo };
}

async function leaguePush(ns, g, s1, customEv) {
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl || !LEAGUE.enabled || isOnboardingNeeded()) return;
  const slug = getMySlug();
  if (!isAdminOwner() && slug !== 'joao' && slug !== 'midina' && LEAGUE.removed && LEAGUE.removed[slug]) return;
  const me = DUO.me || P.defaultName;
  const st = getMyLeagueStats(s1);
  const cRoom = DUO.room || '';
  const cLabel = getCoupleLabel();
  const nowTs = Date.now();

  const payload = Object.assign({
    slug, name: me, gender: P.isMidina ? 'f' : 'm',
    lv: s1.lv, rank: s1.t, title: D.p.title || '', xp: Math.round(s1.xp), stk: s1.stk,
    coupleRoom: cRoom, coupleLabel: cLabel,
    wk: st.wk, wkRel: st.cur.rel, wkXP: st.cur.xp, wkKm: st.cur.km, wkTrades: st.cur.trades,
    mo: st.ym, moRel: st.mo.rel, moXP: st.mo.xp, moDmg: st.mo.dmg, moKm: st.mo.km, moTrades: st.mo.trades,
    ts: nowTs
  }, buildHeroSnapshot(s1));

  let ev = customEv || null;
  if (!ev && ns && g) {
    ev = Object.assign(buildWorkoutEvent(ns, g, s1, ns._evTs || nowTs), { slug });
  } else if (ev && !ev.slug) {
    ev = Object.assign({}, ev, { slug });
  }

  try {
    const base = `${fbUrl}/rooms/${LEAGUE_ROOM}`;
    const revTs = Date.now();
    const patchBody = {};
    patchBody[`players/${slug}`] = payload;
    patchBody[`history/${st.wk}/${slug}`] = { slug, name: me, gender: P.isMidina ? 'f' : 'm', lv: s1.lv, coupleRoom: cRoom, coupleLabel: cLabel, ...st.cur };
    if (st.prev.trades > 0 || st.prev.rel > 0) {
      patchBody[`history/${st.prevWk}/${slug}`] = { slug, name: me, gender: P.isMidina ? 'f' : 'm', lv: s1.lv, coupleRoom: cRoom, coupleLabel: cLabel, ...st.prev };
    }
    if (ev) patchBody[`events/${ev.ts}`] = ev;
    patchBody['meta/rev'] = revTs;
    const pr = await fetch(`${base}.json`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patchBody)
    });
    if (pr && pr.ok) _lgRev = revTs;
    if (ev && LEAGUE.feed && LEAGUE.feed.length >= 28) {
      LEAGUE.feed.slice(27).forEach(old => { if (old && old.ts) fetch(`${base}/events/${old.ts}.json`, { method: 'DELETE' }).catch(() => {}); });
    }
  } catch (e) {}
}

async function leagueUpdateEditedWorkout(ns, g, s1, oldS) {
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl || !LEAGUE.enabled) return;
  await leaguePush(null, null, s1);
  if (!ns || !g) return;
  try {
    const base = `${fbUrl}/rooms/${LEAGUE_ROOM}`, slug = getMySlug();
    const match = (LEAGUE.feed || []).find(e =>
      e && (e.slug === slug || e.who === DUO.me) && e.type === 'workout' && (
        (ns._evTs && +e.ts === +ns._evTs) ||
        (oldS && e.d === oldS.d && e.day === oldS.day) ||
        (e.d === ns.d && e.day === ns.day)
      )
    );
    if (!match || !match.ts) return;
    const updEv = Object.assign(buildWorkoutEvent(ns, g, s1, match.ts), { slug, edited: true });
    await fetch(`${base}/events/${match.ts}.json`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updEv)
    });
    bumpRoomRev(base);
  } catch (e) {}
}

async function leagueDeleteWorkoutEvent(rem) {
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl || !LEAGUE.enabled || !rem) return;
  try {
    const base = `${fbUrl}/rooms/${LEAGUE_ROOM}`, slug = getMySlug();
    const match = (LEAGUE.feed || []).find(e =>
      e && (e.slug === slug || e.who === DUO.me) && e.type === 'workout' && (
        (rem._evTs && +e.ts === +rem._evTs) ||
        (e.d === rem.d && e.day === rem.day)
      )
    );
    if (!match || !match.ts) return;
    await fetch(`${base}/events/${match.ts}.json`, { method: 'DELETE' });
    bumpRoomRev(base);
  } catch (e) {}
}

async function leagueSendCheer(kind) {
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl || !LEAGUE.enabled) return toast('Liga de Amigos desligada.');
  const me = DUO.me || P.defaultName;
  const msgs = {
    fire: `🔥 ${me}: "Bora malta! Quem vai liderar a Liga esta semana?"`,
    clap: `👏 ${me} mandou palmas aos treinos da equipa esta semana!`,
    climb: `👀 ${me}: "Atenção ao ranking que estou a subir..."`
  };
  await leaguePush(null, null, S(), { type: 'taunt', who: me, slug: getMySlug(), text: msgs[kind], d: td(), ts: Date.now() });
  sendLeaguePush('🏆 GYM RPG · Liga de Amigos', msgs[kind]);
  toast('⚡ Mensagem enviada para a Liga de Amigos!');
  leaguePoll(true);
}

async function leaguePoll(force) {
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl || !LEAGUE.enabled || isOnboardingNeeded() || (document.hidden && !force)) return;
  const nowCheck = Date.now();
  _lgLastCheckTs = nowCheck;
  try {
    const base = `${fbUrl}/rooms/${LEAGUE_ROOM}`;
    // Porteiro de 13 bytes: só puxa dados da Liga se houve atividade nova
    if (!force && _lgLastFullTs > 0) {
      const remRev = +(await fbJson(`${base}/meta/rev.json`)) || 0;
      if (remRev && remRev === _lgRev) return;
      if (!remRev && (nowCheck - _lgLastFullTs) < 45000) return;
    }

    // Leitura cirúrgica em paralelo (NUNCA baixa /backups/ de nenhum amigo!)
    const curWk = wkn(dnum(td()));
    const [playersRaw, eventsRaw, revRaw, curHistRaw, prevHistRaw, removedRaw, mbRaw] = await Promise.all([
      fbJson(`${base}/players.json`),
      fbJson(`${base}/events.json`),
      fbJson(`${base}/meta/rev.json`),
      fbJson(`${base}/history/${curWk}.json`),
      fbJson(`${base}/history/${curWk - 1}.json`),
      fbJson(`${base}/meta/removed.json`),
      fbJson(`${base}/megaboss.json`)
    ]);
    if (!playersRaw && !eventsRaw && !curHistRaw && !prevHistRaw && !removedRaw && !mbRaw) return;
    _lgLastFullTs = Date.now();
    if (+revRaw) _lgRev = +revRaw;

    const prevFeedTs = LEAGUE.feed && LEAGUE.feed[0] ? +LEAGUE.feed[0].ts : 0;
    const prevPCount = Object.keys(LEAGUE.players || {}).length;
    const mkLgRxSig = arr => (arr || []).slice(0, 12).map(e => `${e && e.ts}:${JSON.stringify((e && e.rx) || {})}`).join('|');
    const prevRxSig = mkLgRxSig(LEAGUE.feed);
    const prevMbSig = JSON.stringify(LEAGUE.megaboss || {});

    LEAGUE.players = playersRaw || {};
    LEAGUE.removed = (removedRaw && typeof removedRaw === 'object') ? removedRaw : {};
    LEAGUE.megaboss = Object.assign(emptyMegaBossState(), (mbRaw && typeof mbRaw === 'object') ? mbRaw : {});
    LEAGUE.hist = {};
    if (curHistRaw) LEAGUE.hist[curWk] = curHistRaw;
    if (prevHistRaw) LEAGUE.hist[curWk - 1] = prevHistRaw;
    LEAGUE.feed = Object.values(eventsRaw || {}).sort((a, b) => (+b.ts || 0) - (+a.ts || 0)).slice(0, 25);

    // Se este amigo foi removido pelo administrador, pausa a Liga localmente para não se voltar a adicionar
    const mySlugChk = getMySlug();
    const amRemoved = !isAdminOwner() && mySlugChk !== 'joao' && mySlugChk !== 'midina' && !!(LEAGUE.removed && LEAGUE.removed[mySlugChk]);
    if (amRemoved) {
      LEAGUE.enabled = false;
      saveLeagueCache();
      return;
    }

    // Auto-alinhamento na Liga assim que dados locais estiverem prontos
    try {
      const syncReady = !fbSyncEnabled() || CL.fbReady;
      if (syncReady && !amRemoved && (D.ss.length > 0 || (D.races && D.races.length > 0) || P.isFriendsApp)) {
        const sNow = S(), st = getMyLeagueStats(sNow), mySnap = buildHeroSnapshot(sNow), slug = getMySlug(), rem = LEAGUE.players[slug];
        const cLabel = getCoupleLabel();
        const diff = !rem ||
          +rem.wk !== st.wk ||
          Math.abs((+rem.wkRel || 0) - st.cur.rel) > 0.05 ||
          (+rem.wkXP || 0) !== st.cur.xp ||
          String(rem.mo || '') !== String(st.ym) ||
          (+rem.moDmg || 0) !== st.mo.dmg ||
          (+rem.lv || 0) !== sNow.lv ||
          String(rem.coupleRoom || '') !== String(DUO.room || '') ||
          String(rem.coupleLabel || '') !== String(cLabel || '') ||
          String(rem.auraSkin || '') !== String((D.p && D.p.auraSkin) || '') ||
          (+rem.totTr || 0) !== mySnap.totTr ||
          (+rem.achCnt || 0) !== mySnap.achCnt ||
          JSON.stringify(rem.heroLifts || []) !== JSON.stringify(mySnap.heroLifts) ||
          JSON.stringify(rem.runSnap || null) !== JSON.stringify(mySnap.runSnap || null);
        if (diff && (!LEAGUE._lastAutoPush || (Date.now() - LEAGUE._lastAutoPush) > 15000)) {
          LEAGUE._lastAutoPush = Date.now();
          leaguePush(null, null, sNow);
        }
      }
    } catch (e) {}

    const myS = getMySlug();
    const latestOther = LEAGUE.feed.find(e => e && e.slug !== myS && e.who !== (DUO.me || P.defaultName));
    if (latestOther && +latestOther.ts > (+LEAGUE.lastTs || 0)) {
      const first = !LEAGUE.lastTs;
      LEAGUE.lastTs = +latestOther.ts;
      if (!first && V !== 'a') {
        const msg = latestOther.text || `🏆 Liga: ${latestOther.who} concluiu ${latestOther.day} (+${fx(latestOther.xp || 0)} XP)`;
        toast(msg);
      }
    }
    // Inicializa/congela o Mega-Boss do mês atual (a partir de 2027-01) e trata fuga do mês anterior
    await syncMegaBossLifecycle(base);

    if (V === 'a' && arenaTab === 'league') {
      LEAGUE.seenTs = Date.now();
      const newFeedTs = LEAGUE.feed[0] ? +LEAGUE.feed[0].ts : 0;
      const rxChanged = mkLgRxSig(LEAGUE.feed) !== prevRxSig;
      const mbChanged = JSON.stringify(LEAGUE.megaboss || {}) !== prevMbSig;
      if (force || rxChanged || mbChanged || newFeedTs !== prevFeedTs || Object.keys(LEAGUE.players).length !== prevPCount) {
        const restBox = $('#leagueRestWrap');
        if (restBox && $('#mbStage')) {
          updateMegaBossDOM();
          restBox.innerHTML = vLeagueRestHTML();
        } else {
          const box = $('#leagueViewWrap');
          if (box) { box.innerHTML = vLeagueInner(); mountMegaBoss(); }
        }
      }
    }
    saveLeagueCache();
    if (V === 'd' && isAdminOwner() && force) R();
    renderBnav();
  } catch (e) {}
}
setInterval(() => {
  if (V === 'a' && arenaTab === 'league') leaguePoll(false);
  else if (Date.now() - _lgLastCheckTs >= 60000) leaguePoll(false);
}, 20000);

function getLeagueRows() {
  const s = S(), my = getMyLeagueStats(s), myS = getMySlug();
  const players = Object.assign({}, LEAGUE.players || {});
  const curYM = my.ym;
  const rows = [];

  if (lgPeriod === 'prev') {
    const hMap = Object.assign({}, (LEAGUE.hist && LEAGUE.hist[my.prevWk]) || {});
    if (!hMap[myS] && (my.prev.trades > 0 || my.prev.rel > 0)) {
      hMap[myS] = { slug: myS, name: DUO.me || P.defaultName, gender: P.isMidina ? 'f' : 'm', lv: s.lv, coupleRoom: DUO.room || '', coupleLabel: getCoupleLabel(), ...my.prev };
    }
    Object.entries(hMap).forEach(([sl, r]) => {
      if (!r || !r.name) return;
      const liveP = players[sl] || {};
      rows.push({
        slug: sl, name: r.name, gender: r.gender || liveP.gender || 'm',
        lv: r.lv || liveP.lv || 1, title: liveP.title || '', stk: liveP.stk || 0,
        coupleRoom: r.coupleRoom || liveP.coupleRoom || '',
        coupleLabel: r.coupleLabel || liveP.coupleLabel || '',
        rel: +r.rel || 0, xp: +r.xp || 0, km: +r.km || 0, tr: +r.trades || 0,
        isMe: sl === myS
      });
    });
  } else {
    // Injeta o próprio jogador atualizado localmente para feedback instantâneo
    players[myS] = {
      slug: myS, name: DUO.me || P.defaultName, gender: P.isMidina ? 'f' : 'm',
      lv: s.lv, title: D.p.title || '', stk: s.stk,
      coupleRoom: DUO.room || '', coupleLabel: getCoupleLabel(),
      wk: my.wk, wkRel: my.cur.rel, wkXP: my.cur.xp, wkKm: my.cur.km, wkTrades: my.cur.trades,
      mo: curYM, moRel: my.mo.rel, moXP: my.mo.xp, moKm: my.mo.km, moTrades: my.mo.trades
    };
    Object.entries(players).forEach(([sl, p]) => {
      if (!p || !p.name) return;
      const isCurWk = +p.wk === my.wk;
      const isCurMo = p.mo === curYM;
      rows.push({
        slug: sl, name: p.name, gender: p.gender || 'm',
        lv: +p.lv || 1, title: p.title || '', stk: +p.stk || 0,
        coupleRoom: p.coupleRoom || '', coupleLabel: p.coupleLabel || '',
        rel: lgPeriod === 'mo' ? (isCurMo ? (+p.moRel || 0) : 0) : (isCurWk ? (+p.wkRel || 0) : 0),
        xp: lgPeriod === 'mo' ? (isCurMo ? (+p.moXP || 0) : 0) : (isCurWk ? (+p.wkXP || 0) : 0),
        km: lgPeriod === 'mo' ? (isCurMo ? (+p.moKm || 0) : 0) : (isCurWk ? (+p.wkKm || 0) : 0),
        tr: lgPeriod === 'mo' ? (isCurMo ? (+p.moTrades || 0) : 0) : (isCurWk ? (+p.wkTrades || 0) : 0),
        isMe: sl === myS
      });
    });
  }

  rows.sort((a, b) => (b[lgMetric] - a[lgMetric]) || (b.rel - a.rel) || (b.xp - a.xp));
  return rows;
}

function fmtLgVal(row, m) {
  if (m === 'xp') return fx(row.xp) + ' XP';
  if (m === 'km') return fm(row.km) + ' km';
  if (m === 'tr') return row.tr + (row.tr === 1 ? ' treino' : ' treinos');
  return fm(row.rel) + '×';
}

function renderLeagueFeedHTML() {
  const list = (LEAGUE.feed || []).slice(0, 12);
  if (!list.length) return `<div class="t-xs t-mut">Ainda sem atividade na Liga esta semana.</div>`;
  return list.map(e => {
    const rxHtml = renderFeedRxHTML('league', e);
    if (e.type === 'taunt' || e.type === 'race' || e.type === 'lvup' || e.type === 'megaboss') {
      return `<div class="feed-text-wrap"><div class="row-between"><span class="trunc t-xs">${esc(e.text)}</span><span class="t-xxs t-mut shrink0">${fd(e.d || td())}</span></div>${rxHtml}</div>`;
    }
    const exList = Array.isArray(e.ex) && e.ex.length ? e.ex : null;
    const sumDet = fmtEvDet(e.vol, e.km, 0, false);
    const tsKey = 'lg_' + String(e.ts || (e.d + '_' + e.who + '_' + e.day));
    const isOpen = _feedOpenTs.has(tsKey);
    return `<div class="feed-wk-wrap"><details class="feed-wk" ${isOpen ? 'open' : ''} ontoggle="toggleFeedOpen('${jsEsc(tsKey)}', this.open)">
      <summary>
        <span class="trunc"><b>${esc(e.who)}</b> · <b class="t-acc">${esc(e.day)}</b> <span class="t-dim">(${sumDet})</span>${e.pr ? ' 🏅' : ''}</span>
        <span class="row shrink0" style="gap:6px">
          <span class="t-xxs t-mut">${fd(e.d || td())}</span>
          <span class="feed-arrow" aria-hidden="true">▾</span>
        </span>
      </summary>
      <div class="feed-wk-body">
        <div class="row-between">
          <span><b class="t-acc">${esc(e.day)}</b> <span class="t-xs t-dim">· ${fd(e.d || td())}</span></span>
          <span class="t-xs t-acc fw-b num">+${fx(e.xp || 0)} XP</span>
        </div>
        ${exList
          ? exList.map(ex => `<div class="mt2 t-xs"><b>${esc(ex.n)}</b><div class="t-dim">${(ex.s || []).map(z => esc(fmt(ex, z))).join(' · ')}</div></div>`).join('')
          : `<div class="t-xxs t-mut mt1">Vol. ${fx(e.vol || 0)} kg${e.km > 0 ? ` · ${fm(e.km)} km` : ''}</div>`}
      </div>
    </details>${rxHtml}</div>`;
  }).join('');
}

function renderLeagueCrownsHTML(rows) {
  if (!rows || !rows.length) return '';
  const topBy = key => {
    const sorted = rows.filter(r => (+r[key] || 0) > 0).sort((a, b) => (+b[key] - +a[key]) || (+b.rel - +a.rel));
    return sorted[0] || null;
  };
  const crowns = [
    { ico: '👑', lbl: 'MVP',     r: topBy('rel'), fmt: r => fm(r.rel) + '×' },
    { ico: '🏋️', lbl: 'Ferro',   r: topBy('xp'),  fmt: r => fx(r.xp) + ' XP' },
    { ico: '🏃', lbl: 'Asfalto', r: topBy('km'),  fmt: r => fm(r.km) + ' km' },
    { ico: '🔥', lbl: 'Chama',   r: topBy('stk'), fmt: r => r.stk + 'd' }
  ];
  if (!crowns.some(c => c.r)) return '';
  return `<div class="c col-sm">
    <div class="row-between">
      <b class="t-gold t-xs">👑 Coroas de Especialidade</b>
      <span class="t-xxs t-dim">${lgPeriod === 'wk' ? 'Semana atual' : lgPeriod === 'prev' ? 'Semana passada' : 'Mês atual'}</span>
    </div>
    <div class="lg-crowns-grid">
      ${crowns.map(c => c.r
        ? `<button type="button" class="lg-crown-card ${c.r.isMe ? 'me' : ''}" onclick="openVisitHeroModal('league','${jsEsc(c.r.slug)}')">
            <div class="row-between"><span class="t-xxs upper t-dim fw-b">${c.ico} ${c.lbl}</span><span class="t-xxs t-gold fw-b num">${c.fmt(c.r)}</span></div>
            <div class="t-xs fw-b trunc mt1">${esc(c.r.name)}${c.r.isMe ? ' <span class="t-acc t-xxs">(Tu)</span>' : ''}</div>
          </button>`
        : `<div class="lg-crown-card empty">
            <div class="t-xxs upper t-mut fw-b">${c.ico} ${c.lbl}</div>
            <div class="t-xxs t-mut mt1">Por disputar</div>
          </div>`
      ).join('')}
    </div>
  </div>`;
}

/* ===== v9.3: 12 MEGA-BOSSES MENSAIS DA LIGA DE AMIGOS ===== */
const _mbVidChecked = new Set();

function getPrevYM(ym) {
  const y = +String(ym || '').slice(0, 4) || 2027;
  const m = +String(ym || '').slice(5, 7) || 1;
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

function getMegaBossByYM(ym) {
  const m = Math.max(1, Math.min(12, (+String(ym || td()).slice(5, 7) || 1)));
  return MEGA_BOSSES[m - 1] || MEGA_BOSSES[0];
}

function getMonthDaysLeft(ym) {
  const today = td();
  const y = +ym.slice(0, 4), m = +ym.slice(5, 7);
  const lastDay = new Date(y, m, 0).getDate();
  const endStr = `${ym}-${String(lastDay).padStart(2, '0')}`;
  return Math.max(1, dnum(endStr) - dnum(today) + 1);
}

function getPreSeasonCountdown() {
  const diff = dnum(MEGA_START_YM + '-01') - dnum(td());
  if (diff <= 0) return 'Arranca hoje!';
  if (diff === 1) return 'Arranca amanhã (01/01)!';
  return `Arranca em ${diff} dias (01/01)`;
}

function getMegaBossTierForMonth(mb, bossNum, ym) {
  const curTr = mb && mb.trophies && mb.trophies[ym];
  if (curTr && +curTr.tier > 0) return Math.max(1, +curTr.tier);
  const locked = mb && mb.months && mb.months[ym];
  if (locked && +locked.tier > 0) return Math.max(1, +locked.tier);
  const raw = Math.max(1, +((mb && mb.tiers && mb.tiers[bossNum]) || 1));
  if (mb && mb.lastUpYm === ym) return Math.max(1, raw - 1);
  return raw;
}

function getMegaBossPressureForMonth(mb, ym) {
  const curTr = mb && mb.trophies && mb.trophies[ym];
  if (curTr && curTr.pressure != null) return Math.max(0, +curTr.pressure || 0);
  const locked = mb && mb.months && mb.months[ym];
  if (locked && locked.pressure != null) return Math.max(0, +locked.pressure || 0);
  const raw = Math.max(0, +(mb && mb.pressure) || 0);
  if (mb && mb.lastUpYm === ym) return Math.max(0, Math.round((raw - MEGA_PRESSURE_WIN) * 100) / 100);
  return raw;
}

function estimateBasePlayersForMonth(ym) {
  const prevYm = getPrevYM(ym);
  const players = LEAGUE.players || {};
  const removed = LEAGUE.removed || {};
  const valid = Object.entries(players).filter(([sl, p]) => sl && p && p.name && !removed[sl]);
  const activePrev = valid.filter(([, p]) => p.mo === prevYm && ((+p.moTrades || 0) > 0 || (+p.moXP || 0) > 0)).length;
  const activeCur = valid.filter(([, p]) => p.mo === ym && ((+p.moTrades || 0) > 0 || (+p.moXP || 0) > 0)).length;
  const recentAny = valid.filter(([, p]) => (+p.totTr || 0) > 0 || (+p.wkTrades || 0) > 0 || (+p.moTrades || 0) > 0).length;
  const count = activePrev > 0 ? activePrev : Math.max(activeCur, recentAny, valid.length);
  return Math.max(MEGA_MIN_PLAYERS, count);
}

function calcMegaBossMaxHP(basePlayers, tier, pressure, hpMult) {
  const bp = Math.max(MEGA_MIN_PLAYERS, Math.round(+basePlayers || MEGA_MIN_PLAYERS));
  const t = Math.max(1, Math.round(+tier || 1));
  const pr = Math.max(0, +pressure || 0);
  const mult = Math.max(0.4, Math.min(2.5, +hpMult || 1));
  return Math.round(bp * MEGA_HP_PER_PLAYER * (1 + (t - 1) * MEGA_TIER_STEP) * (1 + pr) * mult);
}

async function syncMegaBossLifecycle(base) {
  const ym = td().slice(0, 7);
  if (ym < MEGA_START_YM) return; // Opção B: Pré-Temporada bloqueada — não cria mês nem mexe em pressão
  const mb = LEAGUE.megaboss = Object.assign(emptyMegaBossState(), LEAGUE.megaboss || {});
  const revTs = Date.now();
  let changed = false;
  const patchBody = {};

  // 1. Verificar se o Mega-Boss do mês anterior escapou (a partir de 2027-02)
  const prevYm = getPrevYM(ym);
  if (prevYm >= MEGA_START_YM && mb.months && mb.months[prevYm]) {
    const prevTrophy = mb.trophies && mb.trophies[prevYm];
    if (!prevTrophy && mb.lastUpYm < prevYm && mb.lastEscYm < prevYm) {
      const nextP = Math.max(0, Math.round(((+mb.pressure || 0) - MEGA_PRESSURE_LOSS) * 100) / 100);
      mb.pressure = nextP;
      mb.lastEscYm = prevYm;
      const prevBoss = getMegaBossByYM(prevYm);
      patchBody['megaboss/pressure'] = nextP;
      patchBody['megaboss/lastEscYm'] = prevYm;
      const escEv = {
        type: 'megaboss', who: 'Liga', slug: '_system',
        text: `💨 ${prevBoss.ico} ${prevBoss.name} (${prevBoss.mes}) escapou! Pressão da Liga recuou para +${Math.round(nextP * 100)}%.`,
        d: td(), ts: revTs
      };
      patchBody[`events/${revTs}`] = escEv;
      changed = true;
    }
  }

  // 2. Congelar snapshot do Mega-Boss no dia 1 (ou na 1.ª abertura do mês)
  if (!mb.months || !mb.months[ym]) {
    const boss = getMegaBossByYM(ym);
    const tier = getMegaBossTierForMonth(mb, boss.num, ym);
    const pressure = Math.max(0, +mb.pressure || 0);
    const basePlayers = estimateBasePlayersForMonth(ym);
    const maxHP = calcMegaBossMaxHP(basePlayers, tier, pressure, 1);
    const cfg = { ym, bossNum: boss.num, tier, basePlayers, pressure, hpMult: 1, maxHP, lockedAt: revTs };
    mb.months = mb.months || {};
    mb.months[ym] = cfg;
    patchBody[`megaboss/months/${ym}`] = cfg;
    changed = true;
  }

  if (changed) {
    patchBody['meta/rev'] = revTs;
    try {
      const pr = await fetch(`${base}.json`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patchBody)
      });
      if (pr && pr.ok) _lgRev = revTs;
    } catch (e) {}
  }
}

function computeMegaBossState(sObj) {
  const s = sObj || S();
  const ym = td().slice(0, 7);
  const isPreSeason = ym < MEGA_START_YM;
  const boss = getMegaBossByYM(ym);
  const mb = Object.assign(emptyMegaBossState(), LEAGUE.megaboss || {});
  const myS = getMySlug();
  const myLg = getMyLeagueStats(s);
  const locked = mb.months && mb.months[ym];
  const tier = getMegaBossTierForMonth(mb, boss.num, ym);
  const pressure = getMegaBossPressureForMonth(mb, ym);
  const pressurePct = Math.round(pressure * 100);
  const basePlayers = (locked && +locked.basePlayers) || estimateBasePlayersForMonth(ym);
  const hpMult = (locked && +locked.hpMult) || 1;
  const maxHP = (locked && +locked.maxHP) || calcMegaBossMaxHP(basePlayers, tier, pressure, hpMult);

  const contributors = [];
  if (!isPreSeason) {
    const players = Object.assign({}, LEAGUE.players || {});
    players[myS] = Object.assign({}, players[myS] || {}, {
      slug: myS, name: DUO.me || P.defaultName, gender: P.isMidina ? 'f' : 'm',
      lv: s.lv, mo: ym, moDmg: myLg.mo.dmg, moXP: myLg.mo.xp, moTrades: myLg.mo.trades
    });
    Object.entries(players).forEach(([sl, p]) => {
      if (!p || !p.name || (LEAGUE.removed && LEAGUE.removed[sl])) return;
      if (p.mo !== ym) return;
      const dmg = Math.max(0, Math.round(p.moDmg != null ? (+p.moDmg || 0) : (+p.moXP || 0)));
      const tr = +p.moTrades || 0;
      if (dmg > 0 || tr > 0) {
        contributors.push({ slug: sl, name: p.name, gender: p.gender || 'm', lv: +p.lv || 1, dmg, tr, isMe: sl === myS });
      }
    });
    contributors.sort((a, b) => (b.dmg - a.dmg) || (b.tr - a.tr));
  }

  const totalDmg = isPreSeason ? 0 : contributors.reduce((a, c) => a + c.dmg, 0);
  const hp = isPreSeason ? maxHP : Math.max(0, maxHP - totalDmg);
  const dead = !isPreSeason && hp === 0;
  const enraged = !isPreSeason && !dead && (hp / maxHP) < 0.25;
  const overkill = Math.max(0, totalDmg - maxHP);
  const overkillPct = maxHP > 0 ? Math.min(100, Math.round((overkill / (maxHP * 0.5)) * 100)) : 0;
  const myRow = contributors.find(c => c.isMe);
  const myDmg = myRow ? myRow.dmg : 0;
  const myContributed = !isPreSeason && (myLg.mo.trades > 0 || myDmg > 0);
  const claimKey = `${ym}_${myS}`;
  const claimed = !!(mb.claims && mb.claims[claimKey]) || !!(D.mbTitles && D.mbTitles[ym]);
  const trophy = (mb.trophies && mb.trophies[ym]) || null;
  const trophiesList = Object.values(mb.trophies || {}).filter(t => t && t.ym).sort((a, b) => (b.ym > a.ym ? 1 : -1));

  return {
    ym, isPreSeason, boss, tier, pressure, pressurePct, basePlayers, hpMult, maxHP,
    totalDmg, hp, dead, enraged, overkill, overkillPct,
    contributors, mvp: contributors[0] || null, myDmg, myContributed,
    claimed, trophy, trophiesList, daysLeft: getMonthDaysLeft(ym)
  };
}

function loadMegaBossMedia(bossNum, isDead) {
  const vid = $('#mbVid'), img = $('#mbImg');
  if (!vid || !img) return;
  keepVideoAlive(vid);

  const jpgUrl = sharedMedia(`megaboss_${bossNum}.jpg`);
  const webpUrl = sharedMedia(`megaboss_${bossNum}.webp`);
  const pngUrl = sharedMedia(`megaboss_${bossNum}.png`);
  const mp4Url = sharedMedia(`megaboss_${bossNum}.mp4`);

  // Imagem imediata (.jpg -> .webp -> .png) sem ecrã preto
  let fbStep = 0;
  img.onerror = () => {
    fbStep++;
    if (fbStep === 1) img.src = webpUrl;
    else if (fbStep === 2) img.src = pngUrl;
    else img.onerror = null;
  };
  if (img.getAttribute('src') !== jpgUrl && img.getAttribute('src') !== webpUrl) {
    img.src = jpgUrl;
  }
  img.style.display = 'block';

  const cacheKey = `megaboss_${bossNum}`;
  const cached = _mediaCache[cacheKey];
  if (cached && cached.type === 'vid') {
    attachArenaVideo(vid, img, cached.src, false);
    if (isDead) vid.pause();
    return;
  }

  vid.style.display = 'none';
  // Verifica 1 vez por sessão se o .mp4 já foi carregado — só guarda em cache quando encontrar vídeo!
  if (!_mbVidChecked.has(bossNum)) {
    _mbVidChecked.add(bossNum);
    fetch(mp4Url, { method: 'HEAD' }).then(r => {
      if (!r || !r.ok) return;
      _mediaCache[cacheKey] = { type: 'vid', src: mp4Url };
      saveMediaCache();
      if ($('#mbVid') !== vid) return;
      attachArenaVideo(vid, img, mp4Url, false);
      if (_mbDead) vid.pause();
    }).catch(() => {});
  }
}

function startMegaBossCanvas(col, enraged, dead) {
  if (_mbAnimId) { cancelAnimationFrame(_mbAnimId); _mbAnimId = null; }
  _mbDead = !!dead;
  _mbEnraged = !!enraged;
  const cv = $('#mbCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  cv.width = cv.clientWidth || 320;
  cv.height = cv.clientHeight || 400;
  const count = _mbDead ? 18 : (_mbEnraged ? 44 : 26);
  const pts = Array.from({ length: count }, () => ({
    x: Math.random() * cv.width, y: Math.random() * cv.height,
    r: 1 + Math.random() * (_mbEnraged ? 2.4 : 1.8),
    vy: 0.45 + Math.random() * 1.15,
    vx: (Math.random() - 0.5) * 0.65,
    a: 0.25 + Math.random() * 0.7
  }));
  function tick() {
    _mbAnimId = requestAnimationFrame(tick);
    if (document.hidden || V !== 'a' || arenaTab !== 'league') return;
    ctx.clearRect(0, 0, cv.width, cv.height);
    const mult = _mbDead ? 0.38 : (_mbEnraged ? 1.65 : 1);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      p.y -= p.vy * mult; p.x += p.vx * mult;
      if (p.y < -6) { p.y = cv.height + 6; p.x = Math.random() * cv.width; }
      if (p.x < -6) p.x = cv.width + 6;
      if (p.x > cv.width + 6) p.x = -6;
      ctx.fillStyle = _mbDead ? (i % 3 === 0 ? '#fde047' : '#94a3b8') : ((_mbEnraged && i % 2 === 0) ? '#ff5533' : col);
      ctx.globalAlpha = _mbDead ? p.a * 0.6 : (_mbEnraged ? Math.min(1, p.a + 0.15) : p.a);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  tick();
}

function mountMegaBoss() {
  const st = computeMegaBossState(S());
  const stage = $('#mbStage');
  if (!stage) return;
  stage.style.setProperty('--tier-col', st.boss.col);
  stage.style.setProperty('--tier-glow', st.boss.glow);
  loadMegaBossMedia(st.boss.num, st.dead);
  startMegaBossCanvas(st.boss.col, st.enraged, st.dead);
}

function renderMegaBossTopDmgHTML(st) {
  if (st.isPreSeason) {
    return `<div class="mb-pre-box">
      <div class="t-xs fw-b t-gold">🔥 Pré-Temporada · ${esc(getPreSeasonCountdown())}</div>
      <div class="t-xxs t-dim mt1">A Temporada 2027 arranca a <b>01/01</b> com <b>❄️ Kronos Glacial</b>! Os treinos de Dezembro ainda não contam para o Mega-Boss.</div>
    </div>`;
  }
  const medals = ['👑', '🥈', '🥉'];
  const top3 = st.contributors.slice(0, 3);
  if (!top3.length) {
    return `<div class="t-xxs t-dim tc">⚔️ Ainda sem dano este mês — regista um treino para desferir o 1.º golpe!</div>`;
  }
  return `<div class="mb-top-row">
    ${top3.map((c, i) => `<button type="button" class="mb-top-pill ${c.isMe ? 'me' : ''}" onclick="openVisitHeroModal('league','${jsEsc(c.slug)}')" title="Visitar Herói de ${esc(c.name)}">
      <span class="trunc">${medals[i]} <b>${esc(c.name)}</b></span>
      <span class="t-gold num fw-b">${fx(c.dmg)}</span>
    </button>`).join('')}
  </div>`;
}

function renderMegaBossActionHTML(st) {
  if (st.isPreSeason) return '';
  if (st.dead) {
    if (st.claimed) {
      const isEq = D.p.title === st.boss.title;
      return `<div class="row-between row-wrap" style="gap:6px">
        <span class="t-xs t-acc fw-b">✅ Baú da Liga recolhido (+${MEGA_REWARD_XP} XP)</span>
        <button class="${isEq ? 'b' : 'g'} btn-xs" onclick="equipTitle('${jsEsc(st.boss.title)}')">${isEq ? '👑 Título Equipado' : '👑 Equipar « ' + esc(st.boss.title) + ' »'}</button>
      </div>`;
    }
    if (!st.myContributed) {
      return `<div class="ar-truce-pill">⚔️ Mega-Boss abatido! Regista 1 treino este mês para desbloquear o Baú da Liga (+${MEGA_REWARD_XP} XP + Título).</div>`;
    }
    return `<button class="ar-chest-btn" onclick="leagueClaimMegaBoss('${st.ym}')">🎁 BAÚ DA LIGA — Receber +${MEGA_REWARD_XP} XP &amp; « ${esc(st.boss.title)} »!</button>`;
  }
  if (st.enraged) {
    return `<div class="ar-enrage-pill">🔥 FASE FINAL — Faltam só ${fx(st.hp)} HP para abater ${esc(st.boss.name.split(',')[0])}!</div>`;
  }
  return `<div class="t-xxs t-dim tc num">🎯 Meta congelada no dia 1: <b>${st.basePlayers} atletas</b>${st.pressurePct ? ` · Pressão +${st.pressurePct}%` : ''}${st.hpMult !== 1 ? ` · Ajuste ×${fm(st.hpMult)}` : ''} · Recompensa: <b class="t-gold">+${MEGA_REWARD_XP} XP &amp; « ${esc(st.boss.title)} »</b></div>`;
}

function renderMegaBossStageHTML(st) {
  const hpPct = st.isPreSeason ? 100 : Math.min(100, (st.hp / Math.max(1, st.maxHP)) * 100);
  const badgeTxt = st.isPreSeason ? '🔥 PRÉ-TEMPORADA' : `TIER ${st.tier} · ${st.boss.mes.toUpperCase()}`;
  const daysTxt = st.isPreSeason ? '⏳ 01/01' : (st.daysLeft === 1 ? '⏳ Último dia' : `⏳ ${st.daysLeft}d`);
  const hpTxt = st.isPreSeason
    ? `🔒 BLOQUEADO · ARRANCA A 01/01/2027`
    : st.dead
      ? `0 / ${fx(st.maxHP)} HP <span class="ar-dead-tag">DERROTADO</span>`
      : `${fx(st.hp)} / ${fx(st.maxHP)} HP${st.pressurePct > 0 ? ` <span class="ar-press-tag">+${st.pressurePct}%</span>` : ''}`;

  return `<div id="mbStage" class="ar-boss-stage mb-stage ${st.isPreSeason ? 'mb-preseason' : ''} ${st.enraged ? 'ar-boss-enrage' : ''} ${st.dead ? 'ar-boss-dead' : ''}" style="--tier-col:${st.boss.col};--tier-glow:${st.boss.glow}">
    <video id="mbVid" class="ar-boss-media" autoplay loop muted playsinline style="display:none"></video>
    <img id="mbImg" class="ar-boss-media" alt="${esc(st.boss.name)}">
    <canvas id="mbCanvas" class="ar-boss-canvas"></canvas>
    <div id="mbChestWrap">${(!st.isPreSeason && st.dead) ? (st.claimed
      ? `<button type="button" class="ar-chest-overlay ar-chest-opened" onclick="showMegaBossLootModal('${st.ym}')" title="Ver recompensa da Raid">${renderBossChestSVG(true)}</button>`
      : (st.myContributed ? `<button type="button" class="ar-chest-overlay ar-chest-ready" onclick="leagueClaimMegaBoss('${st.ym}')" title="Abrir Baú da Liga">${renderBossChestSVG(false)}</button>` : '')
    ) : ''}</div>
    <div class="ar-boss-hud-top">
      <div class="ar-boss-head">
        <div id="mbName" class="ar-boss-name">${esc(st.boss.ico + ' ' + st.boss.name)}</div>
        <div class="row shrink0" style="gap:5px">
          <span id="mbDays" class="ar-days-badge ${st.dead ? 'hidden' : ''}">${daysTxt}</span>
          <div id="mbBadge" class="ar-tier-badge">${badgeTxt}</div>
        </div>
      </div>
      <div class="ar-hp-track">
        <div id="mbHpFill" class="ar-hp-fill ${st.isPreSeason ? 'mb-hp-locked' : ''}" style="width:${hpPct}%"></div>
        <div class="ar-hp-grid"></div>
        <div id="mbHpTxt" class="ar-hp-txt">${hpTxt}</div>
      </div>
      <div id="mbOkSlot">${(!st.isPreSeason && st.dead && st.overkill > 0) ? `<div class="ar-ok-track mt1"><div class="ar-ok-fill" style="width:${st.overkillPct}%"></div><div class="ar-ok-txt">⚡ OVERKILL +${fx(st.overkill)} · Disputa pelo 👑 MVP continua!</div></div>` : ''}</div>
    </div>
    <div class="ar-boss-hud-bot">
      <div id="mbTopSlot">${renderMegaBossTopDmgHTML(st)}</div>
      <div id="mbActSlot">${renderMegaBossActionHTML(st)}</div>
    </div>
  </div>`;
}

function updateMegaBossDOM() {
  const stage = $('#mbStage');
  if (!stage) return false;
  const st = computeMegaBossState(S());
  stage.style.setProperty('--tier-col', st.boss.col);
  stage.style.setProperty('--tier-glow', st.boss.glow);
  stage.classList.toggle('mb-preseason', st.isPreSeason);
  stage.classList.toggle('ar-boss-enrage', st.enraged);
  stage.classList.toggle('ar-boss-dead', st.dead);
  _mbDead = st.dead;
  _mbEnraged = st.enraged;
  const vid = $('#mbVid');
  if (vid && vid.style.display !== 'none') {
    if (st.dead) vid.pause();
    else if (vid.paused) vid.play().catch(() => {});
  }
  const hpFill = $('#mbHpFill'), hpTxt = $('#mbHpTxt'), okSlot = $('#mbOkSlot'), topSlot = $('#mbTopSlot'), actSlot = $('#mbActSlot'), chestWrap = $('#mbChestWrap'), daysEl = $('#mbDays');
  if (hpFill) {
    hpFill.style.width = (st.isPreSeason ? 100 : Math.min(100, (st.hp / Math.max(1, st.maxHP)) * 100)) + '%';
    hpFill.classList.toggle('mb-hp-locked', st.isPreSeason);
  }
  if (daysEl) {
    daysEl.classList.toggle('hidden', st.dead);
    daysEl.textContent = st.isPreSeason ? '⏳ 01/01' : (st.daysLeft === 1 ? '⏳ Último dia' : `⏳ ${st.daysLeft}d`);
  }
  if (hpTxt) {
    hpTxt.innerHTML = st.isPreSeason
      ? `🔒 BLOQUEADO · ARRANCA A 01/01/2027`
      : st.dead
        ? `0 / ${fx(st.maxHP)} HP <span class="ar-dead-tag">DERROTADO</span>`
        : `${fx(st.hp)} / ${fx(st.maxHP)} HP${st.pressurePct > 0 ? ` <span class="ar-press-tag">+${st.pressurePct}%</span>` : ''}`;
  }
  if (okSlot) {
    okSlot.innerHTML = (!st.isPreSeason && st.dead && st.overkill > 0)
      ? `<div class="ar-ok-track mt1"><div class="ar-ok-fill" style="width:${st.overkillPct}%"></div><div class="ar-ok-txt">⚡ OVERKILL +${fx(st.overkill)} · Disputa pelo 👑 MVP continua!</div></div>`
      : '';
  }
  if (topSlot) topSlot.innerHTML = renderMegaBossTopDmgHTML(st);
  if (actSlot) actSlot.innerHTML = renderMegaBossActionHTML(st);
  if (chestWrap) {
    chestWrap.innerHTML = (!st.isPreSeason && st.dead) ? (st.claimed
      ? `<button type="button" class="ar-chest-overlay ar-chest-opened" onclick="showMegaBossLootModal('${st.ym}')" title="Ver recompensa da Raid">${renderBossChestSVG(true)}</button>`
      : (st.myContributed ? `<button type="button" class="ar-chest-overlay ar-chest-ready" onclick="leagueClaimMegaBoss('${st.ym}')" title="Abrir Baú da Liga">${renderBossChestSVG(false)}</button>` : '')
    ) : '';
  }
  return true;
}

function showMegaBossLootModal(ym) {
  const boss = getMegaBossByYM(ym);
  const mb = LEAGUE.megaboss || emptyMegaBossState();
  const tr = (mb.trophies && mb.trophies[ym]) || null;
  const isEq = D.p.title === boss.title;
  const old = $('#mbLootModal'); if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'mbLootModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.onclick = e => { if (e.target === o) o.remove(); };
  o.innerHTML = `<div class="c modal-box loot-reveal-box" style="border-color:${boss.col};box-shadow:0 0 38px ${boss.glow}">
    <div class="loot-reveal-ico">${boss.ico}</div>
    <div class="t-xxs upper fw-b mt1" style="color:${boss.col}">Baú do Mega-Boss · ${esc(boss.mes)} ${ym.slice(0, 4)}</div>
    <div class="loot-reveal-name" style="color:${boss.col}">« ${esc(boss.title)} »</div>
    <div class="t-xs t-dim mt2">${esc(boss.name)} · Tier ${tr ? tr.tier : 1} derrotado pela Liga!</div>
    <div class="subbox mt2 t-xs t-soft">⚡ <b>+${MEGA_REWARD_XP} XP</b> adicionados · 👑 Título exclusivo desbloqueado para sempre!${tr && tr.mvpName ? `<div class="t-xxs t-gold mt1">👑 MVP de Dano: <b>${esc(tr.mvpName)}</b> (${fx(tr.mvpDmg || 0)} dano)</div>` : ''}</div>
    <button class="b btn-full mt2" onclick="equipTitle('${jsEsc(boss.title)}');document.getElementById('mbLootModal').remove()">${isEq ? '👑 Título Já Equipado' : '👑 Equipar « ' + esc(boss.title) + ' » Agora'}</button>
    <button class="g btn-sm btn-full mt1" onclick="document.getElementById('mbLootModal').remove()">Fechar</button>
  </div>`;
  document.body.append(o);
}

let _claimingMB = false;
async function leagueClaimMegaBoss(ym) {
  if (_claimingMB) return;
  const st = computeMegaBossState(S());
  if (st.isPreSeason || ym !== st.ym) return toast('O Mega-Boss só conta a partir de Janeiro de 2027!');
  if (!st.dead) return toast('O Mega-Boss ainda tem HP!');
  if (!st.myContributed) return toast('Regista pelo menos 1 treino este mês para reclamar o Baú!');
  if (st.claimed) return showMegaBossLootModal(ym);

  _claimingMB = true;
  const myS = getMySlug(), me = DUO.me || P.defaultName;
  const claimKey = `${ym}_${myS}`;

  D.px = (+D.px || 0) + MEGA_REWARD_XP;
  D.mbTitles = D.mbTitles || {};
  D.mbTitles[ym] = { title: st.boss.title, boss: st.boss.name, ico: st.boss.ico, bossNum: st.boss.num, ym, d: td() };
  LEAGUE.megaboss = Object.assign(emptyMegaBossState(), LEAGUE.megaboss || {});
  LEAGUE.megaboss.claims = LEAGUE.megaboss.claims || {};
  LEAGUE.megaboss.claims[claimKey] = true;
  saveLeagueCache();
  save();
  flushCloudNow();

  const fbUrl = DUO.url || DEFAULT_FB_URL;
  const base = `${fbUrl}/rooms/${LEAGUE_ROOM}`;
  const revTs = Date.now();
  try {
    const patchBody = {};
    patchBody[`megaboss/claims/${claimKey}`] = true;
    let firstKill = false;
    const remTr = await fbJson(`${base}/megaboss/trophies/${ym}.json`);
    if (!remTr) {
      firstKill = true;
      const mvp = st.mvp || { name: me, dmg: st.myDmg };
      const trophyObj = {
        ym, bossNum: st.boss.num, boss: st.boss.name, ico: st.boss.ico, title: st.boss.title,
        tier: st.tier, pressure: st.pressure, maxHP: st.maxHP, totalDmg: st.totalDmg,
        mvpName: mvp.name, mvpDmg: mvp.dmg, finisher: me, d: td()
      };
      const nextTier = st.tier + 1;
      const nextPressure = Math.round(((+LEAGUE.megaboss.pressure || 0) + MEGA_PRESSURE_WIN) * 100) / 100;
      patchBody[`megaboss/trophies/${ym}`] = trophyObj;
      patchBody[`megaboss/tiers/${st.boss.num}`] = nextTier;
      patchBody['megaboss/pressure'] = nextPressure;
      patchBody['megaboss/lastUpYm'] = ym;
      LEAGUE.megaboss.trophies = LEAGUE.megaboss.trophies || {};
      LEAGUE.megaboss.trophies[ym] = trophyObj;
      LEAGUE.megaboss.tiers = LEAGUE.megaboss.tiers || {};
      LEAGUE.megaboss.tiers[st.boss.num] = nextTier;
      LEAGUE.megaboss.pressure = nextPressure;
      LEAGUE.megaboss.lastUpYm = ym;

      const evTxt = `🏆 MEGA-BOSS ABATIDO! ${me} abriu o Baú de ${st.boss.ico} ${st.boss.name} (MVP: ${mvp.name})! Todos os participantes já podem recolher +${MEGA_REWARD_XP} XP e o título « ${st.boss.title} »!`;
      patchBody[`events/${revTs}`] = { type: 'megaboss', who: me, slug: myS, text: evTxt, d: td(), ts: revTs };
      sendLeaguePush('🏆 MEGA-BOSS ABATIDO!', evTxt);
    }
    patchBody['meta/rev'] = revTs;
    const pr = await fetch(`${base}.json`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patchBody)
    });
    if (pr && pr.ok) _lgRev = revTs;
    saveLeagueCache();
    if (firstKill) toast(`🏆 Mega-Boss registado no Mural da Liga!`);
  } catch (e) {}

  _claimingMB = false;
  if (typeof bgBurst === 'function') bgBurst(28, st.boss.col);
  playLootFanfare();
  updateMegaBossDOM();
  const restBox = $('#leagueRestWrap');
  if (restBox) restBox.innerHTML = vLeagueRestHTML();
  renderBnav();
  showMegaBossLootModal(ym);
}

function renderMegaBossMuralHTML(st) {
  const list = st.trophiesList || [];
  if (!list.length) return '';
  return `<details class="c">
    <summary class="row-between">
      <b class="t-gold t-xs">🏛️ Mural de Mega-Bosses Abatidos (${list.length})</b>
      <span class="feed-arrow" aria-hidden="true">▾</span>
    </summary>
    <div class="ar-trophy-grid mt2">
      ${list.slice(0, 12).map(t => `<div class="ar-trophy-item">
        <img class="ar-trophy-thumb shrink0" src="${sharedMedia('megaboss_' + (t.bossNum || 1) + '.jpg')}" onerror="this.onerror=null;this.src='${sharedMedia('megaboss_' + (t.bossNum || 1) + '.webp')}'" alt="">
        <div class="f1 t-xs" style="min-width:0">
          <div class="row-between">
            <b class="trunc">${esc(t.boss)}</b>
            <span class="t-xxs t-mut shrink0">${fd(t.d)}</span>
          </div>
          <div class="t-xxs t-gold">Tier ${t.tier || 1} · 👑 MVP: ${esc(t.mvpName || '—')} (${fx(t.mvpDmg || 0)})</div>
          <div class="t-xxs t-soft mt1">🎖️ Título: « ${esc(t.title || '—')} »</div>
        </div>
      </div>`).join('')}
    </div>
  </details>`;
}

function vMegaBossTitlesCard() {
  const entries = Object.values(D.mbTitles || {}).filter(x => x && x.title).sort((a, b) => (b.ym > a.ym ? 1 : -1));
  if (!entries.length) return '';
  return `<div class="c col">
    <div class="row-between">
      <b class="t-gold">🐉 Títulos de Mega-Bosses (${entries.length}/12)</b>
      <span class="chip chip-warn">Liga de Amigos</span>
    </div>
    <div class="ach-grid">
      ${entries.map(it => {
        const isEq = D.p.title === it.title;
        return `<div class="ach-card unlocked ach-lendaria">
          <div class="row-between"><span class="t-lg">${it.ico || '🐉'}</span><span class="t-xxs t-mut">${esc(it.ym)}</span></div>
          <div class="fw-b mt1">« ${esc(it.title)} »</div>
          <div class="t-dim t-xxs mt1 trunc">${esc(it.boss || 'Mega-Boss')}</div>
          <button class="${isEq ? 'b' : 'g'} btn-xs btn-full mt2" style="padding:3px 6px;font-size:10px" onclick="equipTitle('${jsEsc(it.title)}')">${isEq ? '👑 Equipado' : '🎖️ Equipar'}</button>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

async function adminSaveMegaBossCfg() {
  if (!isAdminOwner()) return;
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl) return toast('Firebase não configurado.');
  const st = computeMegaBossState(S());
  const bp = Math.max(MEGA_MIN_PLAYERS, Math.min(50, Math.round(pn($('#admMbPlayers')?.value || st.basePlayers))));
  const mult = Math.max(0.4, Math.min(2.5, Math.round(pn($('#admMbMult')?.value || st.hpMult) * 100) / 100));
  const prPct = Math.max(0, Math.min(200, Math.round(pn($('#admMbPress')?.value ?? st.pressurePct))));
  const pressure = Math.round(prPct) / 100;
  const maxHP = calcMegaBossMaxHP(bp, st.tier, pressure, mult);
  const revTs = Date.now();
  const cfg = { ym: st.ym, bossNum: st.boss.num, tier: st.tier, basePlayers: bp, pressure, hpMult: mult, maxHP, lockedAt: revTs };

  const base = `${fbUrl}/rooms/${LEAGUE_ROOM}`;
  try {
    const patchBody = {};
    patchBody[`megaboss/months/${st.ym}`] = cfg;
    patchBody['megaboss/pressure'] = pressure;
    patchBody['meta/rev'] = revTs;
    const pr = await fetch(`${base}.json`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patchBody)
    });
    if (!pr || !pr.ok) throw new Error('HTTP ' + (pr ? pr.status : 'erro'));
    _lgRev = revTs;
    LEAGUE.megaboss = Object.assign(emptyMegaBossState(), LEAGUE.megaboss || {});
    LEAGUE.megaboss.months = LEAGUE.megaboss.months || {};
    LEAGUE.megaboss.months[st.ym] = cfg;
    LEAGUE.megaboss.pressure = pressure;
    saveLeagueCache();
    toast(`✅ Mega-Boss (${st.boss.mes}) atualizado: ${fx(maxHP)} HP!`);
    R();
  } catch (e) {
    toast('⚠️ Erro ao atualizar Mega-Boss.');
  }
}

function vLeagueRestHTML() {
  const rows = getLeagueRows();
  const maxVal = Math.max(1, ...rows.map(r => r[lgMetric] || 0));
  const medals = ['🥇', '🥈', '🥉'];

  // Agrupa casais (Casal vs Casal)
  const cMap = {};
  rows.forEach(r => {
    if (!r.coupleRoom) return;
    const c = cMap[r.coupleRoom] = cMap[r.coupleRoom] || { room: r.coupleRoom, label: r.coupleLabel || '', members: [], rel: 0, xp: 0, km: 0, tr: 0, isMyCouple: false };
    c.members.push(r);
    c.rel = Math.round((c.rel + r.rel) * 10) / 10;
    c.xp += r.xp;
    c.km = Math.round((c.km + r.km) * 10) / 10;
    c.tr += r.tr;
    if (r.isMe) c.isMyCouple = true;
    if (!c.label && r.coupleLabel) c.label = r.coupleLabel;
  });
  const couples = Object.values(cMap).map(c => {
    if (!c.label) c.label = c.members.map(m => m.name).sort().join(' & ');
    return c;
  }).sort((a, b) => (b[lgMetric] - a[lgMetric]) || (b.rel - a.rel));
  const maxCVal = Math.max(1, ...couples.map(c => c[lgMetric] || 0));

  const pLabel = lgPeriod === 'wk' ? 'Semana Atual (Seg–Dom)' : lgPeriod === 'prev' ? 'Semana Passada (Seg–Dom)' : 'Mês Atual';

  return `<div class="c col">
    <div class="row-between">
      <div>
        <b class="t-gold">🏆 Liga de Amigos</b>
        <div class="t-xxs t-dim">${pLabel} · ${rows.length} ${rows.length === 1 ? 'atleta' : 'atletas'}</div>
      </div>
      <button class="g btn-xs btn-sq" onclick="leaguePush(null,null,S()).then(()=>leaguePoll(true))" title="Atualizar Liga">🔄</button>
    </div>
    <div class="g3">
      ${[['wk', 'Esta Semana'], ['prev', 'Sem. Passada'], ['mo', 'Este Mês']].map(([k, l]) => `<button class="day-btn ${lgPeriod === k ? 'b' : 'g'}" onclick="lgPeriod='${k}';R()">${l}</button>`).join('')}
    </div>
    <div class="row row-wrap" style="gap:5px">
      ${[['rel', '⚖️ Esforço'], ['xp', '⚡ XP'], ['km', '🏃 Km'], ['tr', '🏋️ Treinos']].map(([k, l]) => `<button class="ex-type-chip ${lgMetric === k ? 'on' : ''}" onclick="lgMetric='${k}';R()">${l}</button>`).join('')}
    </div>
  </div>

  ${renderLeagueCrownsHTML(rows)}

  ${couples.length ? `<div class="c col">
    <div class="row-between">
      <b class="t-acc">💞 Classificação Casal vs Casal</b>
      <span class="t-xxs t-dim">${couples.length} ${couples.length === 1 ? 'casal' : 'casais'}</span>
    </div>
    ${couples.map((c, idx) => {
      const pct = Math.min(100, Math.round(((c[lgMetric] || 0) / maxCVal) * 100));
      return `<div class="lg-couple-card ${idx === 0 && c[lgMetric] > 0 ? 'lg-p1' : ''}">
        <div class="row-between">
          <span class="row" style="gap:6px;min-width:0">
            <span class="lg-rank-pos">${medals[idx] || (idx + 1)}</span>
            <b class="hud-font trunc">${esc(c.label)}${c.isMyCouple ? ' <span class="t-acc t-xxs">(Vós)</span>' : ''}</b>
          </span>
          <b class="t-gold hud-font num shrink0">${fmtLgVal(c, lgMetric)}</b>
        </div>
        <div class="lg-bar-track"><div class="lg-bar-fill ${idx === 0 ? 'gold' : ''}" style="width:${pct}%"></div></div>
        <div class="t-xxs t-dim num row row-wrap" style="gap:6px">${c.members.map(m => `<button type="button" class="lg-member-btn" onclick="openVisitHeroModal('league','${jsEsc(m.slug)}')" title="Visitar Herói de ${esc(m.name)}">👁️ ${esc(m.name)}: <b>${fmtLgVal(m, lgMetric)}</b></button>`).join('')}</div>
      </div>`;
    }).join('')}
  </div>` : ''}

  <div class="c col">
    <div class="row-between">
      <b class="t-acc">🥇 Ranking Individual</b>
      <span class="t-xxs t-dim">Toca num nome para ver o Herói 👁️</span>
    </div>
    ${rows.length ? rows.map((r, idx) => {
      const pct = Math.min(100, Math.round(((r[lgMetric] || 0) / maxVal) * 100));
      return `<button type="button" class="lg-rank-row lg-rank-btn ${r.isMe ? 'lg-me' : ''} ${idx === 0 && r[lgMetric] > 0 ? 'lg-p1' : ''}" onclick="openVisitHeroModal('league','${jsEsc(r.slug)}')">
        <div class="row-between" style="width:100%">
          <div class="row" style="gap:7px;min-width:0">
            <span class="lg-rank-pos">${medals[idx] || (idx + 1)}</span>
            <div style="min-width:0" class="tl">
              <div class="fw-b t-sm trunc">${esc(r.name)}${r.isMe ? ' <span class="t-acc t-xxs">(Tu)</span>' : ''} <span class="t-xxs t-dim">· Nv ${r.lv}</span> <span class="t-xxs t-acc">👁️</span></div>
              <div class="t-xxs t-dim trunc">${r.title ? `👑 ${esc(r.title)} · ` : ''}🔥 ${r.stk}d · ${r.tr} tr · ${fm(r.km)} km</div>
            </div>
          </div>
          <div class="tr shrink0">
            <b class="hud-font num ${idx === 0 ? 't-gold' : 't-acc'}">${fmtLgVal(r, lgMetric)}</b>
            ${lgMetric !== 'rel' ? `<div class="t-xxs t-mut num">${fm(r.rel)}×</div>` : `<div class="t-xxs t-mut num">${fx(r.xp)} XP</div>`}
          </div>
        </div>
        <div class="lg-bar-track" style="width:100%"><div class="lg-bar-fill ${idx === 0 ? 'gold' : ''}" style="width:${pct}%"></div></div>
      </button>`;
    }).join('') : `<div class="t-xs t-mut">Ainda sem atletas na Liga.</div>`}
  </div>

  <div class="ar-taunts">
    <button class="ar-taunt-btn" onclick="leagueSendCheer('fire')">🔥 Bora malta!</button>
    <button class="ar-taunt-btn" onclick="leagueSendCheer('clap')">👏 Grande treino!</button>
    <button class="ar-taunt-btn" onclick="leagueSendCheer('climb')">👀 Estou a subir!</button>
  </div>

  ${(() => {
    const mbSt = computeMegaBossState(S());
    const dmgList = !mbSt.isPreSeason && mbSt.contributors.length > 3 ? `<details class="c">
      <summary class="row-between">
        <b class="t-acc t-xs">⚔️ Dano Completo no Mega-Boss (${mbSt.contributors.length} atletas)</b>
        <span class="feed-arrow" aria-hidden="true">▾</span>
      </summary>
      <div class="col-sm mt2">
        ${mbSt.contributors.map((c, idx) => `<div class="hist-row">
          <button type="button" class="lg-member-btn" onclick="openVisitHeroModal('league','${jsEsc(c.slug)}')">${idx + 1}. ${esc(c.name)}${c.isMe ? ' (Tu)' : ''} 👁️</button>
          <span class="t-xs num"><b class="t-gold">${fx(c.dmg)} dano</b> <span class="t-xxs t-dim">(${c.tr} tr)</span></span>
        </div>`).join('')}
      </div>
    </details>` : '';
    return dmgList + renderMegaBossMuralHTML(mbSt);
  })()}

  <div class="c col-sm">
    <b class="t-acc">🔔 Atividade da Liga</b>
    ${renderLeagueFeedHTML()}
  </div>`;
}

function vLeagueInner() {
  const mbSt = computeMegaBossState(S());
  return `${renderMegaBossStageHTML(mbSt)}<div id="leagueRestWrap" class="col">${vLeagueRestHTML()}</div>`;
}

function vLeague() {
  return `<div id="leagueViewWrap" class="col">${vLeagueInner()}</div>`;
}

/* ===== ONBOARDING ZERO-CONFIG PARA AMIGOS ===== */
let obState = { name: '', gender: 'm', kg: '', cm: '', tpl: 'ppl', checking: false, existing: null };

function obPickGender(g) {
  obState.gender = g === 'f' ? 'f' : 'm';
  if (P.applyFriendProfile) P.applyFriendProfile({ name: obState.name || 'Atleta', gender: obState.gender });
  R();
}

function obPickTpl(k) {
  obState.tpl = k;
  R();
}

async function obSubmit(forceRecover) {
  const name = ($('#obName')?.value || obState.name || '').trim();
  const kg = pn($('#obKg')?.value || obState.kg || '');
  let cm = pn($('#obCm')?.value || obState.cm || '');
  if (cm && cm < 3) cm *= 100;
  obState.name = name;
  obState.kg = kg ? String(kg) : '';
  obState.cm = cm ? String(cm) : '';

  if (!name || name.length < 2) return toast('Escreve o teu nome (mínimo 2 letras).');
  if (!(kg >= 30 && kg <= 300) || !(cm >= 100 && cm <= 250)) {
    return toast('Indica o teu peso (30–300 kg) e altura (100–250 cm).');
  }
  const slug = slugify(name);
  if (slug === 'joao' || slug === 'midina') {
    return toast(`O nome "${name}" já está reservado na Liga — acrescenta o apelido (ex.: ${name} S.).`);
  }

  if (!forceRecover && !obState.existing) {
    obState.checking = true; R();
    try {
      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 3500);
      const r = await fetch(`${DEFAULT_FB_URL}/rooms/${LEAGUE_ROOM}/backups/${encodeURIComponent(slug)}.json`, { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(tid);
      if (r.ok) {
        const raw = await r.json();
        if (raw && typeof raw === 'object' && (Array.isArray(raw.ss) || raw.p)) {
          const decoded = fbDecodeKeys(raw);
          obState.checking = false;
          obState.existing = {
            slug,
            n: (decoded.ss || []).length,
            lv: +decoded.lv || 1,
            data: decoded
          };
          R();
          return;
        }
      }
    } catch (e) {}
    obState.checking = false;
  }

  const recGender = (forceRecover && obState.existing && obState.existing.data && obState.existing.data.p && obState.existing.data.p.gender) || obState.gender;
  const prof = { name, gender: recGender === 'f' ? 'f' : 'm', slug, onboarded: true };
  localStorage.setItem(P.friendProfileKey, JSON.stringify(prof));
  if (P.applyFriendProfile) P.applyFriendProfile(prof);
  Object.keys(VU).forEach(k => delete VU[k]);
  VBAD.clear();
  HA.pts = []; HA.baseKey = ''; BG.gradKey = '';
  syncProfileRefs();

  if (forceRecover && obState.existing && obState.existing.data) {
    replaceD(obState.existing.data, false);
    if (!D.p.kg) D.p.kg = kg;
    if (!D.p.cm) D.p.cm = cm;
    D.p.gender = prof.gender;
  } else {
    const tpl = PLAN_TEMPLATES[obState.tpl] || PLAN_TEMPLATES.ppl;
    D.p = Object.assign({}, P.defaultProfile, { kg, cm, gender: prof.gender, v81XpOff: 0 });
    D.plans = { days: tpl.days.slice(), map: JSON.parse(JSON.stringify(tpl.map)) };
    D.wh = [{ d: td(), kg: Math.round(kg * 10) / 10, _ts: Date.now() }];
    day = D.plans.days[0];
  }

  DUO.url = DEFAULT_FB_URL;
  DUO.me = name;
  if (D.duo && D.duo.room) {
    DUO.room = D.duo.room;
    DUO.partnerName = D.duo.partnerName || '';
    arenaTab = 'couple';
  } else {
    DUO.room = '';
    arenaTab = 'league';
  }
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  lss(SEEN_VER_KEY, APP_VER);
  obState.existing = null;
  invS();
  save();
  flushCloudNow();
  leaguePush(null, null, S()).then(() => leaguePoll(true));
  if (hasCoupleRoom()) duoPushWorkout(null, null, S()).then(() => duoPoll(true));
  initPush();
  V = 'h';
  R();
  toast(forceRecover ? `✅ Conta « ${name} » recuperada com sucesso!` : `⚔️ Bem-vindo ao GYM RPG, ${name}!`);
  if (!forceRecover && !lsg(SEEN_TOUR_KEY)) {
    setTimeout(() => openTourModal(0), 500);
  }
}

function obChangeName() {
  obState.existing = null;
  R();
  setTimeout(() => { const el = $('#obName'); if (el) el.focus(); }, 50);
}

function vOnboarding() {
  const isF = obState.gender === 'f';
  return `<div class="ob-wrap">
    <div class="c c-hi hud-frame ob-hero">
      <div class="t-xxs upper t-acc fw-b">⚔️ GYM RPG · ${APP_VER}</div>
      <div class="t-xl fw-b hud-font mt1">Liga de Amigos</div>
      <p class="t-xs t-dim mt1">Configuração rápida — sem links nem palavras-passe. Só precisas do teu perfil para entrar já na Liga!</p>
    </div>

    ${obState.existing ? `<div class="c c-warn col">
      <b class="t-gold">🔍 Já existe um perfil « ${esc(obState.name)} »</b>
      <div class="t-xs t-dim">Encontrado backup na Liga com <b>Nível ${obState.existing.lv}</b> e <b>${obState.existing.n} treinos</b>. És tu a entrar noutro telemóvel?</div>
      <div class="col mt1">
        <button class="b btn-sm btn-full" onclick="obSubmit(true)">✅ Sim, sou eu — recuperar os meus dados</button>
        <button class="g btn-sm btn-full" onclick="obChangeName()">✏️ Não, quero usar outro nome</button>
      </div>
    </div>` : ''}

    <div class="c col">
      <label class="t-xs t-dim">1. O teu nome
        <input id="obName" class="i mt1" placeholder="Ex: Rui, Ana..." value="${esc(obState.name)}" oninput="obState.name=this.value">
      </label>

      <div class="col-sm">
        <span class="t-xs t-dim">2. Avatar &amp; Regras</span>
        <div class="ob-gender-grid">
          <button type="button" class="ob-gender-btn ${!isF ? 'on-m' : ''}" onclick="obPickGender('m')">
            <span style="font-size:26px">♂️</span>
            <b class="t-sm">Homem</b>
            <span class="t-xxs t-dim">Avatar Titã · Verde</span>
          </button>
          <button type="button" class="ob-gender-btn ${isF ? 'on-f' : ''}" onclick="obPickGender('f')">
            <span style="font-size:26px">♀️</span>
            <b class="t-sm">Mulher</b>
            <span class="t-xxs t-dim">Avatar Valquíria · Azul</span>
          </button>
        </div>
      </div>

      <div class="g2">
        <label class="t-xs t-dim">3. Peso (kg)
          <input id="obKg" class="i mt1" inputmode="decimal" placeholder="${isF ? '62' : '80'}" value="${esc(obState.kg)}" oninput="obState.kg=this.value">
        </label>
        <label class="t-xs t-dim">Altura (cm)
          <input id="obCm" class="i mt1" inputmode="decimal" placeholder="${isF ? '165' : '178'}" value="${esc(obState.cm)}" oninput="obState.cm=this.value">
        </label>
      </div>

      <div class="col-sm">
        <span class="t-xs t-dim">4. Plano inicial (podes editar tudo depois)</span>
        ${Object.entries(PLAN_TEMPLATES).map(([k, t]) => `<button type="button" class="ob-tpl-btn ${obState.tpl === k ? 'on' : ''}" onclick="obPickTpl('${k}')">
          <b class="t-xs">${t.label}</b>
          <span class="t-xxs t-dim">${t.desc}</span>
        </button>`).join('')}
      </div>

      <button class="b btn-full mt2" ${obState.checking ? 'disabled' : ''} onclick="obSubmit(false)">${obState.checking ? '⏳ A verificar perfil...' : '🚀 Entrar no GYM RPG'}</button>
    </div>
  </div>`;
}

function friendSaveProfile() {
  const name = ($('#fpName')?.value || '').trim();
  const gender = $('#fpGender')?.value === 'f' ? 'f' : 'm';
  if (!name || name.length < 2) return toast('Indica um nome válido.');
  const newSlug = slugify(name);
  if (newSlug === 'joao' || newSlug === 'midina') {
    return toast(`O nome "${name}" está reservado na Liga — acrescenta o apelido (ex.: ${name} S.).`);
  }
  const oldProf = getFriendProfile() || {};
  const oldName = DUO.me || oldProf.name || '';
  const slug = oldProf.slug || slugify(name);
  const prof = { name, gender, slug, onboarded: true };
  localStorage.setItem(P.friendProfileKey, JSON.stringify(prof));
  if (P.applyFriendProfile) P.applyFriendProfile(prof);
  Object.keys(VU).forEach(k => delete VU[k]);
  VBAD.clear();
  HA.pts = []; HA.baseKey = ''; BG.gradKey = '';
  syncProfileRefs();
  if (hasCoupleRoom() && oldName && oldName !== name) {
    fetch(`${DUO.url}/rooms/${DUO.room}/players/${encodeURIComponent(oldName)}.json`, { method: 'DELETE' }).catch(() => {});
  }
  DUO.me = name;
  localStorage.setItem(DUO_KEY, JSON.stringify(DUO));
  D.p.gender = gender;
  if (D.duo) D.duo.me = name;
  save();
  leaguePush(null, null, S());
  if (hasCoupleRoom()) duoPushWorkout(null, null, S());
  toast('✅ Perfil atualizado!');
  R();
}

function toggleLeagueEnabled(on) {
  LEAGUE.enabled = !!on;
  saveLeagueCache();
  if (LEAGUE.enabled) { leaguePush(null, null, S()).then(() => leaguePoll(true)); toast('🏆 Liga de Amigos ativada!'); }
  else toast('Liga de Amigos pausada.');
  R();
}

/* ===== SECÇÃO 5: DADOS, CLOUD & CONFIGURAÇÕES (v5.6 — Sync Anti-Perda com Mutex & Merge Bidirecional) ===== */
var CL = {
  ready: false, dirty: false, t: null, h: '', st: 'off', msg: '', tok: '', exp: 0, email: '',
  tc: null, fid: '', mt: '', pl: null, rt: null, silent: false, lastSilentTs: 0, gCount: null,
  fbReady: false, fbDirty: false, fbOk: false, fbSyncing: false, fbErr: '', fbT: null, fbH: '', fbLastTs: 0, fbRemoteTs: 0, fbCount: null,
  fbPl: null, _lock: Promise.resolve()
};
const lsg = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lss = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const GC = (() => { try { return JSON.parse(lsg(P.gCfgKey)) || {}; } catch (e) { return {}; } })();
const CLIENT_ID = String(GC.id || (window.GYM_CLOUD || {}).clientId || '').trim();
const okId = /^[\w.-]+\.apps\.googleusercontent\.com$/.test(CLIENT_ID) && !/SEU-CLIENT/.test(CLIENT_ID);
const GSC = 'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/userinfo.email';
const GA = 'https://www.googleapis.com/';

function runSyncTask(fn) {
  const next = CL._lock.then(fn, fn);
  CL._lock = next.catch(() => {});
  return next;
}

function dhObj(o) {
  return JSON.stringify(o || {}, (k, v) => (k === 'ts' || k === 'al' || k === 'lv' || k === 'bk' || k === 'rv' || k === 'profile' || k === 'v') ? undefined : v);
}
function dh() { return dhObj(D); }
function saveLocal() { lss(KEY, JSON.stringify(D)); }
function setSt(st, msg) { CL.st = st; CL.msg = msg || ''; renderTopbar(); if (V === 'd') R(); }
function mergeDelMap(a, b) {
  const out = Object.assign({}, a || {});
  Object.entries(b || {}).forEach(([k, v]) => {
    const tv = +v || 0;
    if (tv > (+out[k] || 0)) out[k] = tv;
  });
  return out;
}
function mergeRaces(a, b, delArr) {
  const delSet = new Set(delArr || []);
  const m = new Map();
  (a || []).concat(b || []).forEach(r => {
    if (!r || !r.d || !r.name) return;
    if (r.id && delSet.has(r.id)) return;
    const k = r.id || (r.d + '|' + nz(r.name) + '|' + r.km);
    const prev = m.get(k);
    if (!prev) { m.set(k, r); return; }
    const rTs = +r._ts || 0, pTs = +prev._ts || 0;
    if (rTs && pTs && rTs !== pTs) { if (rTs > pTs) m.set(k, r); return; }
    if (rTs && !pTs) { m.set(k, r); return; }
    if ((+r.sec > 0) && !(+prev.sec > 0)) m.set(k, r);
  });
  return [...m.values()].sort((p, q) => (p.d || '') < (q.d || '') ? -1 : 1);
}
function mergeMch(a, b) {
  const out = Object.assign({}, a || {});
  Object.entries(b || {}).forEach(([ym, obj]) => { out[ym] = Object.assign({}, out[ym] || {}, obj || {}); });
  return out;
}
function mergeCx(a, b) {
  const out = {};
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  keys.forEach(k => { out[k] = [...new Set([...((a && a[k]) || []), ...((b && b[k]) || [])])]; });
  return out;
}
function mergeU(a, b) {
  const out = Object.assign({}, a || {});
  Object.entries(b || {}).forEach(([k, v]) => { if (!out[k] || (v && v < out[k])) out[k] = v; });
  return out;
}
function sessionRichness(s) {
  const ex = (s && s.ex) || [];
  return ex.length * 100 + ex.reduce((a, e) => a + ((e && e.s) || []).length, 0);
}
function legacyExSig(s) {
  return ((s && s.ex) || []).map(e => nz(e.n) + ':' + ((e && e.s) || []).map(([w, r]) => w + 'x' + r).join(',')).join(';');
}
function sessionMergeKey(s, seenLegacy) {
  if (s && s._id) return s._id;
  const base = s.d + '|' + s.day;
  if (!seenLegacy) return base;
  if (!seenLegacy.has(base)) { seenLegacy.add(base); return base; }
  return base + '|' + legacyExSig(s);
}
function isSessionDeleted(s, k, dm) {
  if (!dm) return false;
  const sTs = +s._ts || 0;
  const d1 = (s._id && +dm[s._id]) || 0;
  const d2 = (!s._id && +dm[s.d + '|' + s.day]) || 0;
  const d3 = +dm[k] || 0;
  const delTs = Math.max(d1, d2, d3);
  return delTs > 0 && sTs <= delTs;
}
function mergeSS(a, b, delMap) {
  const dm = delMap || {};
  const map = new Map();
  const idByLegacy = new Map();
  (a || []).concat(b || []).forEach(s => {
    if (s && s._id && s.d && s.day && +s._ts > 0) {
      const lk = s.d + '|' + s.day;
      const cur = idByLegacy.get(lk);
      if (!cur || +s._ts > +cur._ts) idByLegacy.set(lk, s);
    }
  });
  const putList = (list, preferOnTie) => {
    const seenLegacy = new Set();
    (list || []).forEach(s => {
      if (!s || !s.d || !s.day) return;
      let k = sessionMergeKey(s, seenLegacy);
      if (!s._id) {
        const upgraded = idByLegacy.get(s.d + '|' + s.day);
        if (upgraded && (+upgraded._ts || 0) > (+s._ts || 0) && k === (s.d + '|' + s.day)) {
          k = upgraded._id;
        }
      }
      if (isSessionDeleted(s, k, dm)) return;
      const prev = map.get(k);
      if (!prev) { map.set(k, s); return; }
      const sTs = +s._ts || 0, pTs = +prev._ts || 0;
      if (sTs && pTs && sTs !== pTs) {
        if (sTs > pTs) map.set(k, s);
        return;
      }
      if (sTs && !pTs) { map.set(k, s); return; }
      if (!sTs && pTs) return;
      const rNew = sessionRichness(s), rPrev = sessionRichness(prev);
      if (rNew > rPrev) map.set(k, s);
      else if (rNew === rPrev && preferOnTie) map.set(k, s);
    });
  };
  putList(a, false);
  putList(b, true);
  return [...map.values()].sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : ((+p._ts || 0) - (+q._ts || 0)));
}
function smartMergeObjects(rd, L) {
  const rt = +rd.ts || 0, lt = +L.ts || 0;
  const ssDel = mergeDelMap(rd.ssDel, L.ssDel);
  const whDel = mergeDelMap(rd.whDel, L.whDel);
  const racesDel = [...new Set([...(rd.racesDel || []), ...(L.racesDel || [])])];
  const mergedSS = mergeSS(rd.ss || [], L.ss || [], ssDel);
  const mergedRaces = mergeRaces(rd.races, L.races, racesDel);
  const pOut = Object.assign({}, lt >= rt ? rd.p : L.p, lt >= rt ? L.p : rd.p);
  delete pOut.refKg;
  delete pOut.peakLc;
  const rPeak = (rd.p && +rd.p.peakLc74 > 0) ? +rd.p.peakLc74 : 0;
  const lPeak = (L.p && +L.p.peakLc74 > 0) ? +L.p.peakLc74 : 0;
  if (rPeak || lPeak) pOut.peakLc74 = Math.max(rPeak, lPeak);
  const rPeak81 = (rd.p && +rd.p.peakXp81 > 0) ? +rd.p.peakXp81 : 0;
  const lPeak81 = (L.p && +L.p.peakXp81 > 0) ? +L.p.peakXp81 : 0;
  if (rPeak81 || lPeak81) pOut.peakXp81 = Math.max(rPeak81, lPeak81);
  const rOff = (rd.p && rd.p.v81XpOff != null && isFinite(+rd.p.v81XpOff)) ? +rd.p.v81XpOff : null;
  const lOff = (L.p && L.p.v81XpOff != null && isFinite(+L.p.v81XpOff)) ? +L.p.v81XpOff : null;
  if (rOff != null && lOff != null) pOut.v81XpOff = lt >= rt ? lOff : rOff;
  else if (rOff != null || lOff != null) pOut.v81XpOff = rOff != null ? rOff : lOff;
  return {
    ...rd,
    ...(lt >= rt ? { pm: L.pm, dlw: L.dlw || rd.dlw, dls: L.dls || rd.dls, plans: L.plans || rd.plans, duo: (L.duo && L.duo.url) ? L.duo : rd.duo } : {}),
    px: Math.max(+rd.px || 0, +L.px || 0),
    p: pOut,
    ss: mergedSS,
    ssDel,
    whDel,
    races: mergedRaces,
    racesDel,
    mch: mergeMch(rd.mch, L.mch),
    mbTitles: Object.assign({}, rd.mbTitles || {}, L.mbTitles || {}),
    cx: mergeCx(rd.cx, L.cx),
    exTypes: Object.assign({}, rd.exTypes || {}, L.exTypes || {}),
    u: mergeU(rd.u, L.u),
    wh: mergeWh(rd.wh, L.wh, whDel)
  };
}
function replaceD(o, preserveEdit) {
  const prevEdit = (preserveEdit && editIdx >= 0 && D.ss[editIdx]) ? { _id: D.ss[editIdx]._id, d: D.ss[editIdx].d, day: D.ss[editIdx].day } : null;
  const prevRaceEdit = preserveEdit ? raceEditId : '';
  editIdx = -1; raceEditId = '';
  Object.keys(D).forEach(k => delete D[k]);
  Object.assign(D, { p: {}, ss: [], ssDel: {}, wh: [], whDel: {}, cx: {}, exTypes: {}, u: {}, races: [], racesDel: [], mch: {}, mbTitles: {} }, o);
  if (!D.exTypes || typeof D.exTypes !== 'object') D.exTypes = {};
  if (!Array.isArray(D.races)) D.races = [];
  if (!Array.isArray(D.racesDel)) D.racesDel = [];
  if (!D.ssDel || typeof D.ssDel !== 'object') D.ssDel = {};
  if (!D.whDel || typeof D.whDel !== 'object') D.whDel = {};
  if (!D.mch || typeof D.mch !== 'object') D.mch = {};
  if (!D.mbTitles || typeof D.mbTitles !== 'object') D.mbTitles = {};
  if (D.p) { delete D.p.refKg; delete D.p.peakLc; }
  if (D.duo && D.duo.url) { if (D.duo.url === LEGACY_BAD_FB_URL) D.duo.url = DEFAULT_FB_URL; DUO = Object.assign(DUO, D.duo); localStorage.setItem(DUO_KEY, JSON.stringify(DUO)); }
  srt(); wInit();
  if (prevEdit) {
    editIdx = D.ss.findIndex(s => (prevEdit._id && s._id === prevEdit._id) || (s.d === prevEdit.d && s.day === prevEdit.day));
  }
  if (prevRaceEdit && D.races.some(r => r.id === prevRaceEdit)) raceEditId = prevRaceEdit;
  CL.h = dh(); saveLocal();
}
function applyMergedRemote(rd, sourceLabel) {
  const localHash = dh();
  const remoteHash = dhObj(rd);
  const rn = (rd.ss || []).length;
  const ln = D.ss.length;

  // Remoto vazio e local com dados -> nunca apaga local, apenas envia para o remoto
  if (!rn && !(rd.races || []).length && !(P.isFriendsApp && rd.plans) && (ln || (D.races || []).length || (P.isFriendsApp && D.plans))) {
    return { localChanged: false, remoteNeedsPush: true };
  }
  // Local vazio e remoto com dados -> recebe diretamente
  if (!ln && !(D.races || []).length && (rn || (rd.races || []).length)) {
    replaceD(rd, true);
    chk();
    toast('☁️ Dados recebidos (' + sourceLabel + ')');
    if (V !== 't') { R(); onOpen(); }
    return { localChanged: true, remoteNeedsPush: false };
  }
  // Exatamente iguais -> nada a alterar
  if (localHash === remoteHash) {
    return { localChanged: false, remoteNeedsPush: false };
  }

  // SEMPRE merge bidirecional quando ambos têm dados e diferem (nunca sobrescreve cegamente!)
  const localSnap = JSON.parse(JSON.stringify(D));
  const merged = smartMergeObjects(rd, localSnap);
  const mergedHash = dhObj(merged);
  const localChanged = mergedHash !== localHash;
  const remoteNeedsPush = mergedHash !== remoteHash;

  if (localChanged) {
    pushAutoBk('Antes de sincronizar (' + sourceLabel + ')');
    const prevN = D.ss.length;
    replaceD(merged, true);
    chk();
    D.ts = Math.max(+D.ts || 0, +rd.ts || 0, Date.now());
    CL.h = dh();
    saveLocal();
    const diff = D.ss.length - prevN;
    if (diff > 0) toast(`☁️ +${diff} ${diff === 1 ? 'treino sincronizado' : 'treinos sincronizados'} (${sourceLabel})`);
    else toast('☁️ Dados sincronizados sem perdas (' + sourceLabel + ')');
    if (V !== 't') { R(); onOpen(); }
  }
  return { localChanged, remoteNeedsPush };
}

const EXP = 'Sessão Google expirada: toca em Reconectar.';
async function gapi(u, o) {
  if (!CL.tok || Date.now() > CL.exp) { CL.tok = ''; setSt('expired'); throw new Error(EXP); }
  o = o || {}; o.headers = Object.assign({ Authorization: 'Bearer ' + CL.tok }, o.headers || {});
  const r = await fetch(u, o);
  if (r.status === 401) { CL.tok = ''; setSt('expired'); throw new Error(EXP); }
  if (!r.ok) { let m = ''; try { m = (await r.json()).error.message; } catch (e) {} throw new Error('Google Drive: ' + (m || r.status)); }
  return r;
}
async function gFind() {
  const r = await gapi(GA + 'drive/v3/files?spaces=appDataFolder&orderBy=createdTime&pageSize=5&fields=files(id,modifiedTime)&q=' + encodeURIComponent(`name='${P.driveFile}'`));
  const f = (await r.json()).files || [];
  return f[0] || null;
}
async function cloudPullInner() {
  const f = await gFind(), lk = P.gLinkedPrefix + (CL.email || 'g');
  if (!f) { CL.dirty = D.ss.length > 0; CL.gCount = 0; lss(lk, '1'); return false; }
  CL.fid = f.id;
  const rd = await (await gapi(GA + 'drive/v3/files/' + f.id + '?alt=media')).json();
  CL.mt = f.modifiedTime;
  CL.gCount = (rd && Array.isArray(rd.ss)) ? rd.ss.length : 0;
  const res = applyMergedRemote(rd || {}, 'Google Drive');
  if (res.remoteNeedsPush) {
    D.ts = Math.max(+D.ts || 0, Date.now());
    saveLocal();
    CL.dirty = true;
  } else {
    CL.dirty = false;
    lss(P.gBaseKey, String(D.ts || 0));
  }
  if (res.localChanged) {
    if (typeof fbCloudPush === 'function') fbCloudPush();
    duoPushWorkout(null, null, S());
  }
  lss(lk, '1');
  return !!res.localChanged;
}
async function doPushInner() {
  if (!CL.dirty || !CL.tok || !CL.ready) return;
  CL.dirty = false; setSt('sync');
  try {
    let r;
    if (CL.fid) {
      r = await gapi(GA + 'upload/drive/v3/files/' + CL.fid + '?uploadType=media&fields=id,modifiedTime', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(D)
      });
    } else {
      const b = 'gymB' + Date.now();
      r = await gapi(GA + 'upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime', {
        method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b },
        body: `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: P.driveFile, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(D)}\r\n--${b}--`
      });
    }
    const j = await r.json();
    CL.fid = j.id; CL.mt = j.modifiedTime; CL.gCount = D.ss.length;
    lss(P.gBaseKey, String(D.ts || 0)); setSt('ok');
  } catch (e) { CL.dirty = true; if (CL.st !== 'expired') setSt('err', e.message); }
}
const cloudPull = () => runSyncTask(cloudPullInner);
const doPush = () => runSyncTask(doPushInner);
function cloudPush() { if (!CL || !CL.tok) return; CL.dirty = true; if (!CL.ready) return; clearTimeout(CL.t); CL.t = setTimeout(() => doPush(), 1200); }
async function cloudPoll() {
  if (!CL.ready || !CL.tok || document.hidden) return;
  try {
    const f = await gFind();
    if (f && f.modifiedTime !== CL.mt) { await cloudPull(); await doPush(); if (V !== 't' && V !== 'h') R(); }
  } catch (e) {}
}
async function startSync() {
  setSt('sync'); CL.ready = false;
  let changed = false;
  try {
    changed = !!(await cloudPull()); CL.ready = true;
    if (CL.dirty) await doPush(); else setSt('ok');
    clearInterval(CL.pl); CL.pl = setInterval(cloudPoll, 20000);
  } catch (e) { if (CL.st !== 'expired') setSt('err', e.message); }
  if (changed || V === 'd') R();
}
function savedGoogleEmail() {
  const acc = CL.email || lsg(P.gAccKey) || '';
  return /@/.test(acc) ? acc : '';
}

function scheduleSilentRefresh() {
  clearTimeout(CL.rt);
  if (!CL.exp) return;
  const wait = Math.max(60000, CL.exp - Date.now() - 240000); // renova ~4 min antes de expirar
  CL.rt = setTimeout(() => { if (!document.hidden) gSilentRefresh(); }, wait);
}

function gSilentRefresh() {
  if (!okId || !CL.tc || !/^https?:$/.test(location.protocol)) return false;
  if (!lsg(P.gAccKey)) return false;
  if (Date.now() - CL.lastSilentTs < 180000) return false;
  CL.lastSilentTs = Date.now();
  CL.silent = true;
  try {
    const hint = savedGoogleEmail();
    CL.tc.requestAccessToken(Object.assign({ prompt: 'none' }, hint ? { hint } : {}));
    return true;
  } catch (e) {
    CL.silent = false;
    return false;
  }
}

async function onTok(r) {
  const wasSilent = CL.silent;
  CL.silent = false;
  if (!r || r.error) {
    if (wasSilent) { if (!CL.tok) setSt('expired'); return; }
    return setSt('err', (r && (r.error_description || r.error)) || 'Login cancelado');
  }
  CL.tok = r.access_token;
  CL.exp = Date.now() + (+r.expires_in || 3600) * 1000 - 60000;
  try { const u = await (await fetch(GA + 'oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + CL.tok } })).json(); CL.email = u.email || CL.email; } catch (e) {}
  lss(P.gAccKey, CL.email || savedGoogleEmail() || '1');
  lss(P.gTokKey, JSON.stringify({ tok: CL.tok, exp: CL.exp, email: CL.email }));
  scheduleSilentRefresh();
  startSync();
}

function gLogin() {
  if (!okId) { V = 'd'; R(); return toast('Primeiro mete o Client ID do Google (separador Dados).'); }
  if (!/^https?:$/.test(location.protocol)) return toast('Abre o jogo num endereço https (ex.: GitHub Pages) para entrar com Google.');
  if (!CL.tc) return toast('A biblioteca do Google ainda não carregou. Tenta daqui a pouco.');
  CL.silent = false;
  const hint = savedGoogleEmail();
  CL.tc.requestAccessToken(Object.assign({ prompt: lsg(P.gAccKey) ? '' : 'select_account' }, hint ? { hint } : {}));
}

async function gOut() {
  try { await doPush(); } catch (e) {}
  try { if (CL.tok && window.google) google.accounts.oauth2.revoke(CL.tok, () => {}); } catch (e) {}
  clearInterval(CL.pl); clearTimeout(CL.rt);
  CL.tok = ''; CL.ready = false; CL.email = ''; CL.fid = ''; CL.exp = 0; CL.gCount = null;
  try { localStorage.removeItem(P.gTokKey); localStorage.removeItem(P.gAccKey); } catch (e) {}
  setSt('local'); toast('Sessão Google terminada.');
}

async function syncNow() { if (!CL.tok) return gLogin(); await startSync(); }

function cloudInit() {
  if (DUO.url && fbSyncEnabled()) fbCloudPull(false);
  clearInterval(CL.fbPl);
  CL.fbPl = setInterval(async () => {
    if (document.hidden || !DUO.url || !fbSyncEnabled() || CL.fbSyncing) return;
    if (CL.fbDirty || !CL.fbReady) { fbCloudPull(false); return; }
    try {
      const tsUrl = fbBackupTsUrl();
      if (!tsUrl) return;
      const r = await fetch(tsUrl, { cache: 'no-store' });
      if (!r.ok) return;
      const rTs = +(await r.json()) || 0;
      if (rTs && rTs !== (+CL.fbRemoteTs || 0)) fbCloudPull(false);
    } catch (e) {}
  }, 30000);
  window.addEventListener('online', () => {
    if (DUO.url && fbSyncEnabled()) fbCloudPull(false);
    if (CL.tok) startSync();
  });
  window.addEventListener('pagehide', () => { flushDraftNow(); flushFbKeepalive(); });
  if (!okId) { setSt('off'); return; }
  const go = n => {
    if (window.google && google.accounts && google.accounts.oauth2) {
      const hint = savedGoogleEmail();
      CL.tc = google.accounts.oauth2.initTokenClient(Object.assign({
        client_id: CLIENT_ID, scope: GSC, callback: onTok,
        error_callback: e => {
          const wasSilent = CL.silent;
          CL.silent = false;
          if (wasSilent) { if (!CL.tok) setSt('expired'); return; }
          setSt('err', (e && (e.message || e.type)) || 'Login cancelado');
        }
      }, hint ? { hint } : {}));
      try {
        const z = JSON.parse(lsg(P.gTokKey) || 'null');
        if (z && z.exp > Date.now()) {
          CL.tok = z.tok; CL.exp = z.exp; CL.email = z.email || '';
          scheduleSilentRefresh();
          startSync();
          return;
        }
      } catch (e) {}
      if (lsg(P.gAccKey)) {
        setSt('expired');
        gSilentRefresh();
      } else {
        setSt('local');
      }
    } else if (n < 20) setTimeout(() => go(n + 1), 500);
    else setSt('err', 'Não foi possível carregar a biblioteca do Google.');
  };
  go(0);
}

/* ===== SINCRONIZAÇÃO PERMANENTE AUTOMÁTICA VIA FIREBASE (NUNCA EXPIRA) ===== */
const FB_SYNC_KEY = P.gCfgKey + '_fbsync';
const FB_BASE_KEY = P.gCfgKey + '_fbbase';
const fbSyncEnabled = () => lsg(FB_SYNC_KEY) !== '0';

function toggleFbSync(on) {
  lss(FB_SYNC_KEY, on ? '1' : '0');
  if (on && DUO.url) { fbCloudPull(true); toast('⚡ Sync Permanente Firebase ativado!'); }
  else { CL.fbOk = false; toast('Sync Permanente Firebase pausado.'); }
  renderTopbar();
  if (V === 'd') R();
}

function fbEncodeKey(k) {
  return String(k).replace(/[~.$#\[\]\/\x00-\x1f\x7f]/g, c => '~' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
}
function fbDecodeKey(k) {
  return String(k).replace(/~([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}
function fbEncodeKeys(v) {
  if (Array.isArray(v)) return v.map(fbEncodeKeys);
  if (v && typeof v === 'object') {
    const out = {};
    Object.keys(v).forEach(k => {
      if (k === '' || v[k] === undefined) return;
      out[fbEncodeKey(k)] = fbEncodeKeys(v[k]);
    });
    return out;
  }
  return v;
}
function fbDecodeKeys(v) {
  if (Array.isArray(v)) return v.map(fbDecodeKeys);
  if (v && typeof v === 'object') {
    const out = {};
    Object.keys(v).forEach(k => { out[fbDecodeKey(k)] = fbDecodeKeys(v[k]); });
    return out;
  }
  return v;
}

function fbBackupUrl() {
  const base = String(DUO.url || DEFAULT_FB_URL || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (P.isFriendsApp) {
    if (isOnboardingNeeded()) return '';
    return `${base}/rooms/${encodeURIComponent(LEAGUE_ROOM)}/backups/${encodeURIComponent(getMySlug())}.json`;
  }
  return `${base}/rooms/${encodeURIComponent(DUO.room || 'joao-midina')}/backups/${encodeURIComponent(P.theme)}.json`;
}
function fbBackupTsUrl() {
  const base = String(DUO.url || DEFAULT_FB_URL || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  if (P.isFriendsApp) {
    if (isOnboardingNeeded()) return '';
    return `${base}/rooms/${encodeURIComponent(LEAGUE_ROOM)}/backups/${encodeURIComponent(getMySlug())}/ts.json`;
  }
  return `${base}/rooms/${encodeURIComponent(DUO.room || 'joao-midina')}/backups/${encodeURIComponent(P.theme)}/ts.json`;
}

function buildFbPayload() {
  const profTag = P.isFriendsApp ? getMySlug() : P.theme;
  const raw = Object.assign({ profile: profTag, v: 11 }, D, { ts: D.ts || Date.now() });
  return fbEncodeKeys(raw);
}

function flushFbKeepalive() {
  const url = fbBackupUrl();
  if (!url || !fbSyncEnabled() || !CL.fbReady || !CL.fbDirty) return;
  try {
    clearTimeout(CL.fbT);
    const body = JSON.stringify(buildFbPayload());
    if (body.length < 60000) {
      fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    }
  } catch (e) {}
}

async function doFbPushInner(force) {
  const url = fbBackupUrl();
  if (!url || !fbSyncEnabled()) return false;
  if (!force && !CL.fbReady) { CL.fbDirty = true; return false; }
  const h = dh();
  if (!force && h === CL.fbH && CL.fbOk) { CL.fbDirty = false; return true; }
  CL.fbDirty = false;
  CL.fbSyncing = true;
  let pushedOk = false;
  try {
    const payload = buildFbPayload();
    const res = await fetch(url, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      CL.fbOk = true;
      CL.fbErr = '';
      CL.fbH = h;
      CL.fbLastTs = Date.now();
      CL.fbRemoteTs = +payload.ts || Date.now();
      CL.fbCount = D.ss.length;
      lss(FB_BASE_KEY, String(payload.ts));
      pushedOk = true;
    } else {
      let errTxt = 'HTTP ' + res.status;
      try {
        const j = await res.json();
        if (j && j.error) errTxt += ': ' + String(j.error).slice(0, 110);
      } catch (e) {}
      CL.fbOk = false;
      CL.fbErr = errTxt;
      CL.fbDirty = true;
    }
  } catch (e) {
    CL.fbOk = false;
    CL.fbErr = (e && e.message) ? e.message : 'Sem ligação ao Firebase';
    CL.fbDirty = true;
  }
  CL.fbSyncing = false;
  renderTopbar();
  if (V === 'd') R();
  return pushedOk;
}
const doFbPush = force => runSyncTask(() => doFbPushInner(force));

function fbCloudPush() {
  if (!DUO.url || !fbSyncEnabled()) return;
  CL.fbDirty = true;
  clearTimeout(CL.fbT);
  if (!CL.fbReady) {
    CL.fbT = setTimeout(() => fbCloudPull(false), 1200);
    return;
  }
  CL.fbT = setTimeout(() => doFbPush(false), 1200);
}

function flushCloudNow() {
  clearTimeout(CL.fbT);
  clearTimeout(CL.t);
  const tasks = [];
  if (DUO.url && fbSyncEnabled()) {
    CL.fbDirty = true;
    tasks.push(CL.fbReady ? doFbPush(true) : fbCloudPull(false));
  }
  if (CL.tok && CL.ready) {
    CL.dirty = true;
    tasks.push(doPush());
  }
  return Promise.all(tasks);
}

async function fbCloudPullInner(manual) {
  const url = fbBackupUrl();
  if (!url || !fbSyncEnabled()) return;
  CL.fbSyncing = true;
  renderTopbar();
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const rawRd = await res.json();
    const rd = rawRd && typeof rawRd === 'object' ? fbDecodeKeys(rawRd) : rawRd;
    CL.fbReady = true;
    if (!rd || typeof rd !== 'object') {
      CL.fbCount = 0;
      let ok = true;
      if (D.ss.length || (D.races || []).length || (P.isFriendsApp && D.plans)) ok = await doFbPushInner(true);
      else { CL.fbOk = true; CL.fbErr = ''; CL.fbH = dh(); }
      CL.fbSyncing = false;
      renderTopbar();
      if (V === 'd') R();
      if (manual) toast(ok ? `⚡ Sincronizado! Local: ${D.ss.length} · Firebase: ${CL.fbCount ?? D.ss.length} treinos` : `⚠️ Erro Firebase: ${CL.fbErr || 'falha ao gravar'}`);
      return;
    }
    const expectedProf = P.isFriendsApp ? getMySlug() : P.theme;
    if (rd.profile && rd.profile !== expectedProf) { CL.fbSyncing = false; return; }
    CL.fbCount = Array.isArray(rd.ss) ? rd.ss.length : 0;
    const mRes = applyMergedRemote(rd, 'Firebase');
    let syncOk = true;
    if (mRes.remoteNeedsPush || CL.fbDirty) {
      D.ts = Math.max(+D.ts || 0, Date.now());
      saveLocal();
      syncOk = await doFbPushInner(true);
    } else {
      CL.fbOk = true;
      CL.fbErr = '';
      CL.fbH = dh();
      CL.fbRemoteTs = +rd.ts || +D.ts || 0;
      lss(FB_BASE_KEY, String(Math.max(+rd.ts || 0, +D.ts || 0)));
    }
    if (mRes.localChanged) {
      if (CL.tok && CL.ready) { CL.dirty = true; cloudPush(); }
      duoPushWorkout(null, null, S());
    }
    if (syncOk) {
      CL.fbLastTs = Date.now();
      if (manual) toast(`⚡ Sincronizado! Local: ${D.ss.length} · Firebase: ${CL.fbCount ?? D.ss.length} treinos`);
    } else if (manual) {
      toast(`⚠️ Erro ao gravar no Firebase: ${CL.fbErr || 'tenta novamente'}`);
    }
  } catch (e) {
    CL.fbOk = false;
    CL.fbErr = (e && e.message) ? e.message : 'Falha de ligação';
    if (manual) toast(`⚠️ Não foi possível sincronizar com o Firebase (${CL.fbErr}).`);
  }
  CL.fbSyncing = false;
  renderTopbar();
  if (V === 'd') R();
}
const fbCloudPull = manual => runSyncTask(() => fbCloudPullInner(manual));

function cfgSave() {
  const u = (($('#cu') || {}).value || '').trim();
  if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(u)) return toast('O Client ID acaba em .apps.googleusercontent.com');
  lss(P.gCfgKey, JSON.stringify({ id: u }));
  toast('Guardado. A recarregar…');
  setTimeout(() => location.reload(), 600);
}
function cfgClear() { try { localStorage.removeItem(P.gCfgKey); } catch (e) {} location.reload(); }

var INST = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INST = e; if (V === 'd') R(); });
addEventListener('appinstalled', () => { INST = null; toast('📲 App instalada!'); });
const isSA = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone; } catch (e) { return false; } };
function doInstall() { if (INST) { INST.prompt(); INST = null; } }

const BK_HIST_KEY = P.backupSyncKey + '_hist';
const MAX_AUTO_BK = 5;

function getBkList() {
  let list = [];
  try {
    const parsed = JSON.parse(lsg(BK_HIST_KEY) || '[]');
    if (Array.isArray(parsed)) list = parsed.filter(x => x && x.data);
  } catch (e) {}
  if (!list.length) {
    try {
      const legacy = JSON.parse(lsg(P.backupSyncKey) || 'null');
      if (legacy && typeof legacy === 'object') {
        list.push({
          ts: +legacy.ts || Date.now(),
          reason: 'Cópia anterior',
          n: (legacy.ss || []).length,
          races: (legacy.races || []).length,
          h: '',
          data: legacy
        });
      }
    } catch (e) {}
  }
  return list;
}

function pushAutoBk(reason) {
  if (!D.ss.length && !(D.races || []).length) return;
  try {
    const snap = JSON.parse(JSON.stringify(D));
    const h = dh();
    let list = getBkList();
    if (list.length && list[0].h && list[0].h === h) return;
    list.unshift({
      ts: Date.now(),
      reason: String(reason || 'Antes de sincronizar'),
      n: (snap.ss || []).length,
      races: (snap.races || []).length,
      h,
      data: snap
    });
    for (let cap = MAX_AUTO_BK; cap >= 1; cap--) {
      try {
        localStorage.setItem(BK_HIST_KEY, JSON.stringify(list.slice(0, cap)));
        break;
      } catch (e) {}
    }
    lss(P.backupSyncKey, JSON.stringify(snap));
  } catch (e) {}
}

function fmtBkTs(ts) {
  if (!ts) return '—';
  const d = new Date(+ts);
  const p = v => String(v).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} · ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const hasBk = () => getBkList().length > 0;

function restoreBk(idx) {
  try {
    const list = getBkList();
    const item = list[typeof idx === 'number' ? idx : 0];
    if (!item || !item.data) return toast('Backup não encontrado.');
    const ok = confirm(`Restaurar backup de ${fmtBkTs(item.ts)} (${item.n} treinos)?\nOs dados atuais ficam guardados automaticamente noutra cópia antes de restaurar.`);
    if (!ok) return;
    pushAutoBk('Antes de restaurar');
    const restored = JSON.parse(JSON.stringify(item.data));
    const nowTs = Date.now();
    restored.ssDel = {};
    restored.whDel = {};
    (restored.ss || []).forEach(s => { if (s) s._ts = Math.max(+s._ts || 0, nowTs); });
    (restored.wh || []).forEach(w => { if (w) w._ts = Math.max(+w._ts || 0, nowTs); });
    (restored.races || []).forEach(r => { if (r) r._ts = Math.max(+r._ts || 0, nowTs); });
    replaceD(restored);
    D.ts = nowTs;
    save();
    flushCloudNow();
    duoPushWorkout(null, null, S()).then(() => duoPoll(true));
    toast(`↩ Backup de ${fmtBkTs(item.ts)} restaurado e sincronizado!`);
    R();
  } catch (e) { toast('Não foi possível restaurar.'); }
}

function vBkHistHtml() {
  const list = getBkList();
  if (!list.length) return '';
  return `<details class="pt2">
    <summary class="t-xs t-acc fw-b">🕒 Cópias automáticas locais (${list.length}/${MAX_AUTO_BK})</summary>
    <div class="col-sm mt2">
      ${list.map((b, i) => `<div class="hist-row">
        <div class="f1" style="min-width:0">
          <div class="t-xs fw-b num">${fmtBkTs(b.ts)} · ${b.n} treinos${b.races ? ` · ${b.races} provas` : ''}</div>
          <div class="t-xxs t-dim trunc">${esc(b.reason || 'Backup automático')}</div>
        </div>
        <button class="g btn-xs shrink0" onclick="restoreBk(${i})">↩ Restaurar</button>
      </div>`).join('')}
    </div>
  </details>`;
}

const out = t => { $('#io').value = t; $('#io').select(); };
const xj = () => out(JSON.stringify({ v: 11, p: D.p, ss: D.ss, ssDel: D.ssDel || {}, whDel: D.whDel || {}, races: D.races || [], racesDel: D.racesDel || [], mch: D.mch || {}, mbTitles: D.mbTitles || {}, cx: D.cx, exTypes: D.exTypes || {}, plans: D.plans, pm: D.pm, px: D.px, wh: D.wh, duo: D.duo }));
const xc = () => out('data;dia;exercicio;peso;reps\n' + D.ss.flatMap(s => s.ex.flatMap(e => e.s.map(([w, r]) => [s.d, s.day, e.n, fmKm(w), isTimeMinEx(e.n) ? fmtMin(r) : r].join(';')))).join('\n'));
const cp = () => { const t = $('#io'); t.select(); try { navigator.clipboard.writeText(t.value).catch(() => document.execCommand('copy')); } catch (e) { document.execCommand('copy'); } toast('Copiado'); };
const fl = i => { const r = new FileReader(); r.onload = () => imp(r.result); r.readAsText(i.files[0]); };

function imp(t) {
  t = t.trim();
  const n0 = D.ss.length;
  const nowTs = Date.now();
  try {
    if (t[0] === '{') {
      const o = JSON.parse(t);
      if (!Array.isArray(o.ss)) throw 0;
      pushAutoBk('Antes de importar JSON');
      editIdx = -1; raceEditId = '';
      const stamped = o.ss.map(s => Object.assign({}, s, { _ts: Math.max(+s._ts || 0, nowTs) }));
      D.ss = mergeSS(D.ss, stamped, {});
      if (o.ssDel) D.ssDel = mergeDelMap(D.ssDel, o.ssDel);
      if (Array.isArray(o.races)) D.races = mergeRaces(D.races, o.races, D.racesDel);
      if (Array.isArray(o.racesDel)) D.racesDel = [...new Set([...(D.racesDel || []), ...o.racesDel])];
      if (o.mch) D.mch = mergeMch(D.mch, o.mch);
      if (o.mbTitles && typeof o.mbTitles === 'object') D.mbTitles = Object.assign({}, D.mbTitles || {}, o.mbTitles);
      if (o.p && !D.p.kg) D.p = o.p;
      if (o.whDel) D.whDel = mergeDelMap(D.whDel, o.whDel);
      if (o.wh) D.wh = mergeWh(D.wh, o.wh.map(x => Object.assign({}, x, { _ts: Math.max(+x._ts || 0, nowTs) })), {});
      if (o.pm && !D.pm) D.pm = o.pm;
      if (o.px && !D.px) D.px = o.px;
      if (o.exTypes) D.exTypes = Object.assign({}, D.exTypes || {}, o.exTypes);
      if (o.plans && P.customPlans) D.plans = o.plans;
      Object.entries(o.cx || {}).forEach(([k, v]) => D.cx[k] = [...new Set([...(D.cx[k] || []), ...v])]);
    } else {
      pushAutoBk('Antes de importar CSV');
      const rows = t.split(/\r?\n/).filter(Boolean), dl = rows[0].includes(';') ? ';' : ',', g = {};
      rows.forEach(r => {
        const c = r.split(dl).map(x => x.trim());
        if (!/^\d/.test(c[0])) return;
        let d = c[0];
        if (d.includes('/')) { const [a, b, y] = d.split('/'); d = `${y.length === 2 ? '20' + y : y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`; }
        const dia = dn(c[1]), n = c[2], w = parseW(n, c[3]), rp = parseR(n, c[4]);
        if (!n || !rp) return;
        const k = d + '|' + dia;
        g[k] = g[k] || { d, day: dia, ex: {} };
        (g[k].ex[n] = g[k].ex[n] || []).push([w, rp]);
      });
      Object.values(g).forEach(s => D.ss.push({ d: s.d, day: s.day, _ts: nowTs, ex: Object.entries(s.ex).map(([n, x]) => ({ n, s: x })) }));
    }
  } catch (e) { return toast('Formato inválido: usa o JSON do backup ou o CSV data;dia;exercicio;peso;reps.'); }
  srt(); const nw = chk(); save(); flushCloudNow();
  toast(`Importação concluída: ${D.ss.length - n0} sessões novas.`);
  nb(nw); R(); onOpen();
}

async function forceRefreshApp() {
  toast('🔄 A guardar dados pendentes e atualizar...');
  try {
    await Promise.race([flushCloudNow(), new Promise(r => setTimeout(r, 2500))]);
  } catch (e) {}
  try {
    const dir = location.pathname.replace(/[^/]*$/, '');
    const prefix = `gymrpg_${dir.replace(/[^a-z0-9]/gi, '_') || 'root'}_`;
    if ('caches' in window) {
      const ks = await caches.keys();
      await Promise.all(ks.filter(k => k !== 'gymrpg_media_v1' && (k.startsWith(prefix) || k.startsWith('gymrpg-'))).map(k => caches.delete(k)));
    }
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      const myRegs = regs.filter(r => {
        const sc = new URL(r.scope).pathname;
        return sc === dir && !sc.includes('onesignal');
      });
      await Promise.all(myRegs.map(r => r.unregister().catch(() => {})));
    }
  } catch (e) {}
  location.replace(location.pathname + '?v=' + Date.now());
}

function rz() {
  if (!rs) { rs = 1; return toast('Clica outra vez para apagar tudo.'); }
  pushAutoBk('Antes de apagar todos os dados');
  editIdx = -1; raceEditId = '';
  const keepDuo = (DUO && DUO.url) ? { url: DUO.url, room: DUO.room, me: DUO.me, ...(DUO.partnerName ? { partnerName: DUO.partnerName } : {}) } : undefined;
  const keepPlans = (P.customPlans && D.plans) ? D.plans : undefined;
  D = { p: Object.assign({}, P.defaultProfile, { v81XpOff: 0 }, P.isFriendsApp ? { gender: P.isMidina ? 'f' : 'm' } : {}), ss: [], ssDel: {}, wh: [], whDel: {}, cx: {}, exTypes: {}, u: {}, races: [], racesDel: [], mch: {}, ts: Date.now(), ...(keepPlans ? { plans: keepPlans } : {}), ...(keepDuo ? { duo: keepDuo } : {}) };
  save();
  flushCloudNow();
  duoPushWorkout(null, null, S());
  rs = 0; R();
  toast('Dados limpos (cópia local guardada em Cópias automáticas).');
}

function vDados() {
  const https = /^https:$/.test(location.protocol), lib = !!(window.google && window.google.accounts);
  const ck = (ok, t) => `<div class="t-xs ${ok ? 't-soft' : 't-dim'}">${ok ? '✅' : '⬜'} ${t}</div>`;
  const M = {
    off: 'Falta o Client ID do Google.',
    local: 'Entra com a conta Google. Os treinos ficam guardados na pasta privada da app no Drive.',
    expired: 'A sessão Google expirou. Toca em Reconectar.',
    sync: '⏳ A sincronizar…',
    ok: '✅ Guardado na conta Google' + (CL.email ? ' (' + esc(CL.email) + ')' : '') + '.',
    err: '⚠️ ' + esc(CL.msg || 'Erro') + '.'
  };

  if (P.isFriendsApp) {
    const fp = getFriendProfile() || { name: DUO.me || P.defaultName, gender: P.isMidina ? 'f' : 'm' };
    return `<div class="c c-hi col">
      <b class="t-acc">👤 O Teu Perfil</b>
      <div class="g2">
        <label class="t-xxs t-dim">Nome<input id="fpName" class="i i-sm mt1" value="${esc(fp.name || DUO.me)}"></label>
        <label class="t-xxs t-dim">Avatar &amp; Regras
          <select id="fpGender" class="i i-sm mt1">
            <option value="m" ${fp.gender !== 'f' ? 'selected' : ''}>♂️ Homem (Titã)</option>
            <option value="f" ${fp.gender === 'f' ? 'selected' : ''}>♀️ Mulher (Valquíria)</option>
          </select>
        </label>
      </div>
      <button class="b btn-sm btn-full" onclick="friendSaveProfile()">💾 Guardar Perfil</button>
    </div>

    ${vHowItWorksCard()}

    <div class="c col">
      <div class="row-between">
        <b class="t-gold">💞 Arena de Casal</b>
        <span class="chip ${hasCoupleRoom() ? 'chip-ok' : ''}">${hasCoupleRoom() ? 'Ligado' : 'A solo'}</span>
      </div>
      ${hasCoupleRoom()
        ? `<div class="t-xs t-dim">Sala privada ativa: <b class="t-acc">${esc(DUO.room)}</b>${getCoupleLabel() ? ` (${esc(getCoupleLabel())})` : ''}</div>
           <div class="row"><button class="g btn-xs" onclick="V='a';arenaTab='couple';R()">Ir para Arena de Casal</button><button class="g btn-xs btn-danger" onclick="unlinkCouple()">Desligar casal</button></div>`
        : `<div class="t-xs t-dim">Queres treinar em modo casal (Boss Semanal, Cabo de Guerra e Baú)? Liga com 1 toque pelo nome do teu parceiro!</div>
           <button class="b btn-sm" onclick="V='a';arenaTab='couple';R()">💞 Ligar Casal agora</button>`}
    </div>

    <div class="c col-sm">
      <b class="t-acc">🔔 Notificações Push no Telemóvel</b>
      <div class="t-xs t-dim">Recebe alertas da Liga de Amigos, da Arena de Casal (Boss, provocações e treinos do parceiro) e de dias de prova.</div>
      <div class="t-xxs t-mut">No iPhone: instala primeiro a app no ecrã principal (Partilhar → Adicionar ao ecrã principal) e abre pelo ícone antes de ativar.</div>
      <button class="b btn-sm btn-full mt1" onclick="enablePush()">🔔 Ativar Notificações Push</button>
    </div>

    ${vRestSoundCfg()}
    ${hasCoupleRoom() ? vLootCfg() : ''}

    <div class="c col">
      <div class="row-between">
        <b class="t-acc">☁️ Sincronização Automática</b>
        <span class="chip ${CL.fbOk ? 'chip-ok' : (CL.fbErr ? 'chip-warn' : '')}">${CL.fbSyncing ? 'Sync…' : CL.fbOk ? '✅ Guardado' : CL.fbErr ? '⚠️ Erro' : '⏳ A ligar'}</span>
      </div>
      <div class="subbox t-xxs t-dim num">
        📊 <b>Local ${D.ss.length}</b> · <b>Nuvem ${CL.fbCount != null ? CL.fbCount : '—'}</b> treinos${CL.fbLastTs ? ' · último sync ' + fmtBkTs(CL.fbLastTs) : ''}${CL.fbErr ? `<div class="t-red mt1">⚠️ ${esc(CL.fbErr)}</div>` : ''}
      </div>
      <button class="b btn-sm btn-full" onclick="fbCloudPull(true)">🔄 Sincronizar agora</button>
      ${vBkHistHtml()}
    </div>

    ${!isSA() ? `<div class="c col-sm"><b class="t-acc">📲 Instalar no telemóvel</b><div class="t-xs t-dim">Ícone no ecrã, abre sem barra do navegador e funciona offline.</div>${INST ? '<button class="b btn-sm mt1" onclick="doInstall()">Instalar app</button>' : '<div class="t-xxs t-mut mt1">Android (Chrome): menu ⋮ → Instalar app · iPhone (Safari): Partilhar → Adicionar ao ecrã principal.</div>'}</div>` : ''}

    <details class="c">
      <summary class="t-xs t-dim fw-b">🔧 Backup manual &amp; opções avançadas</summary>
      <div class="col mt2">
        <textarea id="io" rows="4" class="i i-sm" placeholder="JSON / CSV..."></textarea>
        <div class="row row-wrap">
          <button class="g btn-xs" onclick="xj()">Exportar JSON</button>
          <button class="g btn-xs" onclick="xc()">Exportar CSV</button>
          <button class="g btn-xs" onclick="cp()">Copiar</button>
          <button class="b btn-xs" onclick="imp($('#io').value)">Importar</button>
        </div>
        <input type="file" accept=".json,.csv,.txt" class="t-xs" onchange="fl(this)">
        <button class="g btn-xs btn-danger mt2" onclick="rz()">Apagar todos os meus dados</button>
      </div>
    </details>

    ${vUpdateCard()}`;
  }

  return `<div class="c c-hi col">
    <b class="t-gold">⚔️ Arena de Casal (Ligação João &amp; Midina)</b>
    <p class="t-xs t-dim">Usa exatamente o mesmo link do Firebase e a mesma sala nos dois telemóveis.</p>
    <input id="duoUrl" class="i i-sm" placeholder="https://gym-rpg-casal-6f1d8-default-rtdb.europe-west1.firebasedatabase.app" value="${esc(DUO.url)}">
    <div class="g2">
      <input id="duoRoom" class="i i-sm" placeholder="Sala (ex: joao-midina)" value="${esc(DUO.room)}">
      <input id="duoMe" class="i i-sm" placeholder="O teu nome" value="${esc(DUO.me)}">
    </div>
    <div class="row row-wrap">
      <button class="b btn-sm" onclick="saveDuoCfg()">Guardar e Sincronizar</button>
      <button class="g btn-sm" onclick="enablePush()">🔔 Ativar Notificações Push</button>
    </div>
  </div>

  <div class="c col-sm">
    <div class="row-between">
      <b class="t-acc">🏆 Liga de Amigos (${esc(LEAGUE_ROOM)})</b>
      <span class="chip ${LEAGUE.enabled ? 'chip-ok' : ''}">${LEAGUE.enabled ? 'Ativa' : 'Pausada'}</span>
    </div>
    <label class="row t-xs t-dim" style="cursor:pointer">
      <input type="checkbox" ${LEAGUE.enabled ? 'checked' : ''} onchange="toggleLeagueEnabled(this.checked)" style="accent-color:var(--accent);width:16px;height:16px">
      <span>Participar automaticamente na Liga de Amigos (Seg–Dom)</span>
    </label>
  </div>

  ${vAdminLeagueMgr()}
  ${vHowItWorksCard()}

  ${vRestSoundCfg()}
  ${vLootCfg()}

  <div class="c col">
    <div class="row-between">
      <b class="t-acc">⚡ Sync Permanente (Firebase · Sem Reconectar)</b>
      <span class="chip ${DUO.url && fbSyncEnabled() && CL.fbOk ? 'chip-ok' : (CL.fbErr ? 'chip-warn' : '')}">${!DUO.url ? 'Desligado' : !fbSyncEnabled() ? 'Pausado' : CL.fbSyncing ? 'Sync…' : CL.fbOk ? '✅ Ativo' : CL.fbErr ? '⚠️ Erro' : '⏳ A ligar'}</span>
    </div>
    <p class="t-xs t-dim">Guarda e sincroniza automaticamente todos os teus treinos, provas, peso e conquistas na tua sala privada do Firebase — <b>nunca expira</b> nem pede login Google a cada hora.</p>
    ${DUO.url ? `<label class="row t-xs" style="cursor:pointer">
      <input type="checkbox" ${fbSyncEnabled() ? 'checked' : ''} onchange="toggleFbSync(this.checked)" style="accent-color:var(--accent);width:16px;height:16px">
      <span>Manter sincronização automática permanente ativa</span>
    </label>
    <div class="subbox t-xxs t-dim num">
      📊 Estado: <b>Local ${D.ss.length}</b> · <b>Firebase ${CL.fbCount != null ? CL.fbCount : '—'}</b> · <b>Google ${CL.gCount != null ? CL.gCount : '—'}</b> treinos${CL.fbLastTs ? ' · último sync ' + fmtBkTs(CL.fbLastTs) : ''}${CL.fbDirty ? ' · <span class="t-gold">⏳ pendente</span>' : ''}${CL.fbErr ? `<div class="t-red mt1">⚠️ ${esc(CL.fbErr)}</div>` : ''}
    </div>
    <div class="row row-wrap">
      <button class="b btn-sm" onclick="fbCloudPull(true)">🔄 Sincronizar Firebase agora</button>
    </div>` : `<div class="t-xs t-gold">Configura primeiro o link da Arena de Casal (Firebase) acima para ativar.</div>`}
    ${vBkHistHtml()}
  </div>

  <div class="c col">
    <b class="t-acc">☁️ Conta Google Drive (Backup Extra · Opcional)</b>
    <div class="t-xs t-dim">${(DUO.url && fbSyncEnabled() && CL.fbOk && !CL.tok) ? '✅ Opcional — o Sync Permanente Firebase acima já está ativo e a guardar tudo automaticamente.' : (M[CL.st] || '')}</div>
    <div class="t-xxs t-mut">O Google limita sessões em sites estáticos a 1 hora. A app tenta agora renovar silenciosamente em segundo plano; com o Sync Permanente Firebase acima ativo já não ficas sem sincronização quando o Google expira.</div>
    <div class="row row-wrap">
      ${okId ? (CL.tok
        ? `<button class="g btn-sm" onclick="syncNow()">🔄 Sincronizar Google</button><button class="g btn-sm" onclick="gOut()">Sair${CL.email ? ' · ' + esc(CL.email) : ''}</button>`
        : `<button class="g btn-sm" onclick="gLogin()">${CL.st === 'expired' ? '🔄 Reconectar Google' : 'Entrar com Google'}</button>`) : ''}
    </div>
    <details ${CL.tok || (DUO.url && fbSyncEnabled() && CL.fbOk) ? '' : 'open'}>
      <summary class="t-xs t-acc fw-b">Configuração e diagnóstico Google</summary>
      <div class="col-sm mt2">${ck(https, 'Jogo aberto em https')}${ck(lib, 'Biblioteca Google carregada')}${ck(okId, 'Client ID configurado')}${ck(!!CL.tok, 'Sessão Google iniciada')}</div>
      <input id="cu" class="i i-sm mt2" placeholder="123456-abc.apps.googleusercontent.com" value="${esc(okId ? CLIENT_ID : '')}">
      <div class="row mt2"><button class="b btn-xs" onclick="cfgSave()">Guardar Client ID</button><button class="g btn-xs" onclick="cfgClear()">Limpar</button></div>
    </details>
  </div>

  ${!isSA() ? `<div class="c col-sm"><b class="t-acc">📲 Instalar no telemóvel</b><div class="t-xs t-dim">Ícone no ecrã, abre sem barra do navegador e funciona offline.</div>${INST ? '<button class="b btn-sm mt1" onclick="doInstall()">Instalar app</button>' : '<div class="t-xxs t-mut mt1">Android (Chrome): menu ⋮ → Instalar app · iPhone (Safari): Partilhar → Adicionar ao ecrã principal.</div>'}</div>` : ''}

  <div class="c col">
    <b class="t-acc">💾 Backup e importação</b>
    <p class="t-xs t-dim">Exporta para o texto abaixo e copia-o, ou importa um ficheiro .json/.csv.</p>
    <textarea id="io" rows="6" class="i i-sm"></textarea>
    <div class="row row-wrap">
      <button class="g btn-xs" onclick="xj()">Exportar JSON</button>
      <button class="g btn-xs" onclick="xc()">Exportar CSV</button>
      <button class="g btn-xs" onclick="cp()">Copiar</button>
      <button class="b btn-xs" onclick="imp($('#io').value)">Importar texto</button>
    </div>
    <input type="file" accept=".json,.csv,.txt" class="t-xs" onchange="fl(this)">
  </div>

  ${vAI()}
  ${vUpdateCard()}
  <button class="g btn-full btn-danger" onclick="rz()">Apagar todos os dados</button>`;
}

/* ===== AVISO DE ATUALIZAÇÃO (1.ª ABERTURA) & CAIXA DE NOVIDADES EM DADOS ===== */
const SEEN_VER_KEY = P.storageKey + '_seen_ver';

function getChangelogItems() {
  const raw = (APP_CHANGELOG && Array.isArray(APP_CHANGELOG.items)) ? APP_CHANGELOG.items : [];
  return raw.map(it => {
    if (typeof it === 'string') return it;
    if (it && typeof it === 'object' && it.text) {
      if (it.scope === 'friends' && !P.isFriendsApp) return '';
      if (it.scope === 'couple' && P.isFriendsApp) return '';
      if (it.scope === 'owner' && !isAdminOwner()) return '';
      return it.text;
    }
    return '';
  }).filter(Boolean);
}

function closeUpdateNoticeModal() {
  lss(SEEN_VER_KEY, APP_VER);
  const el = $('#updNoticeModal');
  if (el) el.remove();
}

function openUpdateNoticeModal(manual) {
  const items = getChangelogItems();
  if (!items.length) return;
  if (!manual) lss(SEEN_VER_KEY, APP_VER);
  const old = $('#updNoticeModal'); if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'updNoticeModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.onclick = e => { if (e.target === o) closeUpdateNoticeModal(); };
  o.innerHTML = `<div class="c c-hi hud-frame modal-box upd-modal-box tl col">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-acc fw-b">🆕 Jogo Atualizado · ${esc(APP_CHANGELOG.ver || APP_VER)}</div>
        <div class="t-lg fw-b hud-font">${esc(APP_CHANGELOG.title || 'Novidades da Atualização')}</div>
        ${APP_CHANGELOG.date ? `<div class="t-xxs t-dim">${esc(APP_CHANGELOG.date)}</div>` : ''}
      </div>
      <button class="g btn-xs btn-sq shrink0" onclick="closeUpdateNoticeModal()" aria-label="Fechar">✕</button>
    </div>

    <div class="upd-list">
      ${items.map(txt => `<div class="upd-item">${esc(txt)}</div>`).join('')}
    </div>

    <div class="t-xxs t-mut tc">Este aviso só aparece uma vez. Podes rever as novidades da última versão em <b>⚙️ Dados</b>.</div>
    <button class="b btn-sm btn-full" onclick="closeUpdateNoticeModal()">✅ Entendido!</button>
  </div>`;
  document.body.append(o);
}

function chkUpdateNotice() {
  if (isOnboardingNeeded()) return;
  if ($('#al') || $('#vicModal') || $('#awakenModal') || $('#visitHeroModal') || $('#tourModal')) return;
  if (P.isFriendsApp && !lsg(SEEN_TOUR_KEY) && D.ss.length === 0) {
    lss(SEEN_VER_KEY, APP_VER);
    openTourModal(0);
    return;
  }
  if (lsg(SEEN_VER_KEY) === APP_VER) return;
  openUpdateNoticeModal(false);
}

/* ===== v9.2: TOUR INICIAL INTERATIVO, SECÇÃO COMO FUNCIONA & GESTÃO DA LIGA (SÓ JOÃO) ===== */
const SEEN_TOUR_KEY = P.storageKey + '_seen_tour_v1';
let _tourStep = 0;

function getTourSlides() {
  const isF = !!P.isFriendsApp;
  return [
    {
      ico: '⚔️',
      tag: 'Passo 1 de 5 · O Teu Herói',
      title: 'Treina na vida real, evolui o teu Avatar',
      bullets: [
        'Cada treino, série e corrida dá <b>XP</b> para subir do <b>Nível 1 ao 100</b> e desbloquear <b>10 Fases do Avatar</b> com vídeo e aura.',
        'Mantém o <b>🔥 Streak</b> (4+ treinos seguidos com margem até 3 dias) para ganhar <b>+5% XP</b> e acumular <b>🛡️ Escudos</b> (até 5 dias de proteção num imprevisto).',
        isF
          ? 'Podes personalizar os <b>4 exercícios de 1RM</b> em destaque no teu Herói e usar o botão <b>🧬 Fadiga</b> para ver que músculos já recuperaram.'
          : 'No ecrã do Herói vês o teu 1RM estimado nos 4 levantamentos, corridas mensais/anuais e o <b>🧬 Scanner de Fadiga Muscular</b>.'
      ],
      tip: '💡 Dica: toca na barra do teu peso/altura no canto do Avatar para atualizar o teu peso sempre que precisares.'
    },
    {
      ico: '🏋️',
      tag: 'Passo 2 de 5 · Registo de Treinos',
      title: 'Regista rápido e bate Recordes (PR)',
      bullets: [
        'No separador <b>🏋️ Treino</b>, escolhe o dia, introduz peso e repetições (ou km e tempo) e toca em <b>💾 Guardar treino</b>.',
        'Os <b>🏅 Recordes Pessoais (PR)</b> acendem a dourado enquanto escreves e dão <b>+5% XP</b> e <b>+10% dano crítico</b> no Boss!',
        isF
          ? 'Toca em <b>⚙️ Gerir treinos</b> para criar, renomear ou editar os teus dias e exercícios (Peso, Peso Corporal, Segundos, Distância ou Tempo).'
          : 'Usa o <b>⏱️ Temporizador de Descanso</b> (60s / 90s / 3m) no fundo do ecrã — podes ajustar o volume e toque em ⚙️ Dados.'
      ],
      tip: '💡 Dica: toca no nome de qualquer exercício (📈) para abrir logo o gráfico da sua evolução.'
    },
    {
      ico: '🏆',
      tag: 'Passo 3 de 5 · Liga de Amigos',
      title: 'Competição justa com toda a malta',
      bullets: [
        'O ranking semanal (Seg–Dom) mede <b>⚖️ Esforço Relativo (×)</b> — ajusta o teu volume e cardio ao teu peso corporal para que todos compitam de igual para igual.',
        'Todos os meses a Liga enfrenta um <b>🐉 Mega-Boss Mensal</b> em equipa (+500 XP e Título exclusivo ao derrotar), além das <b>4 Coroas</b> e reações <b>🔥 👏 💪</b>.',
        '<b>Toca no nome de qualquer amigo</b> na Liga para visitar o Herói dele e abre <b>⚔️ Frente a Frente</b> para comparar Nível, 1RM e Corrida lado a lado!'
      ],
      tip: '💡 Dica: podes alternar o ranking entre Esta Semana, Semana Passada e Este Mês, e filtrar por Esforço, XP, Km ou Treinos.'
    },
    {
      ico: '💞',
      tag: 'Passo 4 de 5 · Casal & Corridas',
      title: isF ? 'Modo Casal opcional & Provas Oficiais' : 'Arena de Casal & Provas Oficiais',
      bullets: [
        isF
          ? 'Treinas em casal? Vai a <b>🔥 Arena → 💞 Casal</b> e escrevam o nome um do outro para desbloquear uma sala privada (Boss Semanal, Cabo de Guerra Seg–Sex, Apostas e Baú Surpresa).'
          : 'Na <b>🔥 Arena → 💞 Casal</b> derrotam juntos o <b>Boss Semanal</b> (com Combo +10% quando treinam no mesmo dia) e disputam o <b>Cabo de Guerra</b> Seg–Sex.',
        'Em <b>📈 Progresso → 🏅 Provas</b> podes agendar provas oficiais (5K, 10K, 15K, 21K) com contagem decrescente e registar o tempo final para ganhar medalhas e <b>×1,4 XP</b>.',
        'Em <b>📈 Progresso → 🏆 Conquistas</b> desbloqueias títulos para equipar no teu perfil (👑) e vês o que falta pouco para conquistar.'
      ],
      tip: '💡 Dica: precisas de descansar uma semana? Ativa a Semana de Descarga para pausar a Atrofia e proteger o teu Streak.'
    },
    {
      ico: '📲',
      tag: 'Passo 5 de 5 · Telemóvel & Alertas',
      title: 'Instala no ecrã principal & ativa Push',
      bullets: [
        '<b>iPhone (Safari):</b> toca em <b>Partilhar (⬆️) → Adicionar ao ecrã principal</b> e abre sempre pelo ícone criado (obrigatório no iOS para notificações).',
        '<b>Android (Chrome):</b> menu <b>⋮ → Instalar app</b> para abrir em ecrã inteiro e carregar instantaneamente.',
        'Depois vai a <b>⚙️ Dados → 🔔 Ativar Notificações Push</b> para receber avisos da Liga, reações, dias de prova e Arena. Os teus treinos sincronizam automaticamente na nuvem!'
      ],
      tip: '✅ Podes rever este Tour ou consultar o guia completo a qualquer momento em ⚙️ Dados → ❓ Como Funciona.',
      isLast: true
    }
  ];
}

function closeTourModal() {
  lss(SEEN_TOUR_KEY, '1');
  const el = $('#tourModal');
  if (el) el.remove();
}

function renderTourModalContent() {
  const box = $('#tourModalBox');
  if (!box) return;
  const slides = getTourSlides();
  _tourStep = Math.max(0, Math.min(slides.length - 1, _tourStep));
  const sl = slides[_tourStep];
  const isFirst = _tourStep === 0;
  const isLast = _tourStep === slides.length - 1;

  box.innerHTML = `
    <div class="row-between">
      <span class="t-xxs upper t-acc fw-b">${esc(sl.tag)}</span>
      <button class="g btn-xs btn-sq shrink0" onclick="closeTourModal()" aria-label="Fechar">✕</button>
    </div>

    <div class="tour-hero">
      <div class="tour-ico">${sl.ico}</div>
      <div class="t-lg fw-b hud-font mt1">${esc(sl.title)}</div>
    </div>

    <div class="tour-bullets">
      ${sl.bullets.map(b => `<div class="tour-bullet">${b}</div>`).join('')}
    </div>

    <div class="tour-tip">${esc(sl.tip)}</div>

    ${isLast ? `<button class="g btn-xs btn-full" onclick="closeTourModal();enablePush()">🔔 Ativar Notificações Push agora</button>` : ''}

    <div class="tour-dots">
      ${slides.map((_, idx) => `<button type="button" class="tour-dot ${idx === _tourStep ? 'on' : ''}" onclick="_tourStep=${idx};renderTourModalContent()" aria-label="Passo ${idx + 1}"></button>`).join('')}
    </div>

    <div class="row mt1">
      ${isFirst
        ? `<button class="g btn-sm f1" onclick="closeTourModal()">Saltar</button>`
        : `<button class="g btn-sm f1" onclick="_tourStep--;renderTourModalContent()">◀ Anterior</button>`}
      ${isLast
        ? `<button class="b btn-sm f1" onclick="closeTourModal()">🚀 Começar!</button>`
        : `<button class="b btn-sm f1" onclick="_tourStep++;renderTourModalContent()">Seguinte ▶</button>`}
    </div>`;
}

function openTourModal(startStep) {
  _tourStep = Math.max(0, +startStep || 0);
  const old = $('#tourModal'); if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'tourModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.onclick = e => { if (e.target === o) closeTourModal(); };
  o.innerHTML = `<div id="tourModalBox" class="c c-hi hud-frame modal-box tour-modal-box tl col"></div>`;
  document.body.append(o);
  renderTourModalContent();
}

function vHowItWorksCard() {
  const isF = !!P.isFriendsApp;
  const topics = [
    [
      '⚡ Nível, XP, Fases do Avatar e 1RM',
      'Cada treino de força (volume × peso), exercício de peso corporal, corrida ou prova oficial soma <b>XP</b> e faz-te subir do <b>Nível 1 ao 100</b>. A cada 10 níveis o teu Avatar desbloqueia uma nova <b>Fase (1 a 10)</b> com visual e aura evoluídos. O <b>1RM Estimado</b> (fórmula Brzycki) calcula automaticamente a tua força máxima com base nas séries que registas.' + (isF ? ' No ecrã do Herói podes escolher quais os <b>4 exercícios</b> que queres destacar.' : '')
    ],
    [
      '🔥 Streak, Escudos, Atrofia e Descarga',
      '<b>Streak:</b> ativa após <b>4 dias de treino</b> consecutivos (com margem até <b>3 dias</b> entre treinos) e dá <b>+5% XP</b> em todos os treinos. A cada 20 dias de streak ganhas <b>1 Escudo 🛡️</b> (máx. 2) que estende a margem até <b>5 dias</b> em caso de imprevisto.<br><b>Atrofia:</b> mais de 7 dias seguidos sem treinar reduz −0,5% XP/dia (recuperável rapidamente assim que voltas).<br><b>Semana de Descarga:</b> ativa em Herói quando sugerida para treinar mais leve durante 7 dias com Atrofia e Streak pausados.'
    ],
    [
      '🏋️ Treinos, Personalização e Temporizador',
      'Em <b>🏋️ Treino</b> escolhes o dia e preenches peso/reps ou km/tempo. Séries que batem o teu melhor 1RM acendem a <b>dourado (🏅 PR)</b> e dão +5% XP. ' + (isF ? 'Usa <b>⚙️ Gerir treinos</b> para criar, renomear ou apagar dias e escolher o tipo de contagem de cada exercício (Peso, Corpo, Segundos, Distância ou Tempo). ' : 'Podes adicionar exercícios extra ou cardio só para o dia no fim da página. ') + 'O <b>⏱️ Temporizador de Descanso</b> (60s/90s/3m) acompanha-te no topo do ecrã e o som/volume ajusta-se aqui em ⚙️ Dados.'
    ],
    [
      '🏃 Corridas, Provas Oficiais e Gráficos',
      'Todas as corridas registadas em Treino somam automaticamente nos cartões mensais e anuais do <b>Herói</b> (toca nos cartões para ver a lista detalhada e o ritmo médio). Em <b>📈 Progresso → 🏅 Provas</b> podes agendar provas futuras (deixando o tempo vazio) para ter contagem decrescente e lembrete no dia, ou registar provas concluídas com <b>×1,4 XP</b> e quadro de recordes 5K/10K/15K/21K. Toca no nome de qualquer exercício (📈) para abrir o gráfico de evolução.'
    ],
    [
      '🏆 Liga de Amigos (Esforço ×, Coroas e H2H)',
      'A Liga funciona de <b>Segunda a Domingo</b> e mede <b>⚖️ Esforço Relativo (×)</b> — divide o volume e o cardio equivalente pelo teu peso corporal (com ajuste de equilíbrio entre Homem e Mulher), tornando a classificação justa para todos.<br><b>🐉 Mega-Boss Mensal:</b> todos os meses todos os atletas somam dano contra um Mega-Boss épico (HP congelado no dia 1 consoante os atletas ativos + escalada progressiva). Quem treinar nesse mês pode abrir o <b>Baú da Liga</b> (+500 XP e Título exclusivo) e disputar o <b>👑 MVP de Dano</b>.<br>No topo tens as <b>4 Coroas</b>, podes tocar em qualquer nome para <b>visitar o Herói</b> / abrir <b>⚔️ Frente a Frente</b> e reagir no Feed com <b>🔥 👏 💪</b>.'
    ],
    [
      '💞 Arena de Casal (Boss, Cabo de Guerra & Baú)',
      (isF ? 'Opcional! Em <b>🔥 Arena → 💞 Casal</b> basta os dois escreverem o nome um do outro para criar uma sala privada. ' : '') + '<b>Boss Semanal:</b> os treinos e provas de ambos tiram HP ao Boss; treinar no mesmo dia ativa <b>Combo +10%</b> e bater PR dá <b>Crítico +10%</b>. Ao derrotar o Boss abrem um <b>🎁 Baú Surpresa</b> com vales secretos (que podem esconder aqui em Dados).<br><b>Cabo de Guerra (Seg–Sex):</b> duelo semanal de Esforço Relativo com Taça Trimestral, Apostas e botão de pausa por doença/descarga.'
    ],
    [
      '📲 Instalar App, Notificações Push e Nuvem',
      '<b>Instalar:</b> no <b>iPhone (Safari)</b> usa <i>Partilhar → Adicionar ao ecrã principal</i> e abre sempre pelo ícone; no <b>Android (Chrome)</b> usa <i>⋮ → Instalar app</i>.<br><b>Notificações:</b> depois de instalada, toca em <b>🔔 Ativar Notificações Push</b> em ⚙️ Dados e permite.<br><b>Nuvem:</b> os treinos guardam-se automaticamente no Firebase — se mudares de telemóvel, basta abrir o link e entrar com o mesmo nome para recuperar tudo.'
    ]
  ];

  return `<div class="c col">
    <div class="row-between row-wrap">
      <div>
        <b class="t-acc">❓ Como Funciona o GYM RPG</b>
        <div class="t-xxs t-dim">Guia rápido para tirar o máximo partido do jogo</div>
      </div>
      <button class="b btn-xs" onclick="openTourModal(0)">🎓 Tour Rápido (5 passos)</button>
    </div>
    <div class="col-sm mt1">
      ${topics.map(([title, body]) => `<details class="guide-item">
        <summary class="guide-sum">
          <span><b>${title}</b></span>
          <span class="feed-arrow" aria-hidden="true">▾</span>
        </summary>
        <div class="guide-body">${body}</div>
      </details>`).join('')}
    </div>
  </div>`;
}

function getAdminManageableFriends() {
  const map = {};
  Object.entries(LEAGUE.players || {}).forEach(([slug, p]) => {
    if (!slug || slug === 'joao' || slug === 'midina') return;
    map[slug] = {
      slug,
      name: (p && p.name) || slug,
      lv: (p && +p.lv) || 1,
      gender: (p && p.gender) || 'm',
      coupleRoom: (p && p.coupleRoom) || '',
      coupleLabel: (p && p.coupleLabel) || '',
      wkTrades: (p && +p.wkTrades) || 0
    };
  });
  Object.values(LEAGUE.hist || {}).forEach(wkObj => {
    if (!wkObj || typeof wkObj !== 'object') return;
    Object.entries(wkObj).forEach(([slug, r]) => {
      if (!slug || slug === 'joao' || slug === 'midina' || map[slug]) return;
      map[slug] = {
        slug,
        name: (r && r.name) || slug,
        lv: (r && +r.lv) || 1,
        gender: (r && r.gender) || 'm',
        coupleRoom: (r && r.coupleRoom) || '',
        coupleLabel: (r && r.coupleLabel) || '',
        wkTrades: (r && +r.trades) || 0
      };
    });
  });
  return Object.values(map).sort((a, b) => a.name.localeCompare(b.name, 'pt-PT'));
}

function openAdminRemoveFriendModal(slug) {
  if (!isAdminOwner()) return;
  const f = getAdminManageableFriends().find(x => x.slug === slug);
  if (!f) return toast('Amigo não encontrado na lista.');
  const hasCouple = !!(f.coupleRoom && f.coupleRoom !== 'joao-midina');
  const old = $('#admRemModal'); if (old) old.remove();
  const o = document.createElement('div');
  o.id = 'admRemModal';
  o.className = 'modal-bg';
  o.setAttribute('role', 'dialog');
  o.onclick = e => { if (e.target === o) o.remove(); };
  o.innerHTML = `<div class="c c-danger modal-box tl col" style="max-width:400px">
    <div class="row-between">
      <div>
        <div class="t-xxs upper t-red fw-b">🛡️ Gestão da Liga (Só João)</div>
        <div class="t-lg fw-b hud-font">Remover ${esc(f.name)}</div>
        <div class="t-xxs t-dim">ID: <code>${esc(f.slug)}</code> · Nv ${f.lv}</div>
      </div>
      <button class="g btn-xs btn-sq" onclick="document.getElementById('admRemModal').remove()">✕</button>
    </div>

    <div class="subbox t-xs t-dim">
      Vai remover <b>${esc(f.name)}</b> do ranking atual, do histórico semanal e do Feed da Liga, e impedir que volte a ser adicionado automaticamente se ainda abrir a app.
    </div>

    <label class="row t-xs" style="cursor:pointer">
      <input id="admDelBk" type="checkbox" checked style="accent-color:var(--danger);width:16px;height:16px">
      <span>Apagar também o backup na nuvem (<code>backups/${esc(f.slug)}</code>)</span>
    </label>

    ${hasCouple ? `<label class="row t-xs" style="cursor:pointer">
      <input id="admDelCpl" type="checkbox" style="accent-color:var(--danger);width:16px;height:16px">
      <span>Remover também da sala de casal (<code>${esc(f.coupleRoom)}</code>)</span>
    </label>` : ''}

    <div class="row mt2">
      <button class="g btn-sm f1" onclick="document.getElementById('admRemModal').remove()">Cancelar</button>
      <button id="admRemConfirmBtn" class="b btn-sm f1" style="background:var(--danger);color:#fff;box-shadow:0 0 14px rgba(255,77,109,.4)" onclick="adminExecRemoveFriend('${jsEsc(f.slug)}','${jsEsc(f.name)}','${jsEsc(f.coupleRoom)}')">🗑️ Confirmar</button>
    </div>
  </div>`;
  document.body.append(o);
}

async function adminExecRemoveFriend(slug, name, coupleRoom) {
  if (!isAdminOwner() || !slug || slug === 'joao' || slug === 'midina') return;
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl) return toast('Firebase não configurado.');
  const delBk = !!($('#admDelBk')?.checked);
  const delCpl = !!($('#admDelCpl')?.checked);
  const btn = $('#admRemConfirmBtn');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ A remover…'; }

  const base = `${fbUrl}/rooms/${LEAGUE_ROOM}`;
  const revTs = Date.now();
  try {
    const [histKeys, eventsRaw] = await Promise.all([
      fbJson(`${base}/history.json?shallow=true`),
      fbJson(`${base}/events.json`)
    ]);

    const patchBody = {};
    patchBody[`players/${slug}`] = null;
    const curWk = wkn(dnum(td()));
    const wkSet = new Set([String(curWk), String(curWk - 1), ...Object.keys(histKeys || {})]);
    wkSet.forEach(wk => { patchBody[`history/${wk}/${slug}`] = null; });

    Object.entries(eventsRaw || {}).forEach(([evKey, ev]) => {
      if (ev && (ev.slug === slug || (name && nz(ev.who) === nz(name)))) {
        patchBody[`events/${evKey}`] = null;
      }
    });

    patchBody[`meta/removed/${slug}`] = { name: name || slug, ts: revTs };
    patchBody['meta/rev'] = revTs;
    if (delBk) patchBody[`backups/${slug}`] = null;

    const pr = await fetch(`${base}.json`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patchBody)
    });
    if (!pr || !pr.ok) throw new Error('HTTP ' + (pr ? pr.status : 'erro'));
    _lgRev = revTs;

    if (delCpl && coupleRoom && coupleRoom !== 'joao-midina') {
      const cBase = `${fbUrl}/rooms/${encodeURIComponent(coupleRoom)}`;
      const cKey = fbSafeKey(name || slug);
      await fetch(`${cBase}/players/${encodeURIComponent(cKey)}.json`, { method: 'DELETE' }).catch(() => {});
      bumpRoomRev(cBase);
    }

    if (LEAGUE.players) delete LEAGUE.players[slug];
    Object.values(LEAGUE.hist || {}).forEach(wkObj => { if (wkObj && wkObj[slug]) delete wkObj[slug]; });
    LEAGUE.feed = (LEAGUE.feed || []).filter(e => !(e && (e.slug === slug || (name && nz(e.who) === nz(name)))));
    LEAGUE.removed = LEAGUE.removed || {};
    LEAGUE.removed[slug] = { name: name || slug, ts: revTs };
    saveLeagueCache();

    const m = $('#admRemModal'); if (m) m.remove();
    toast(`✅ ${name || slug} removido da Liga${delBk ? ' e backup apagado' : ''}!`);
    R();
  } catch (e) {
    if (btn) { btn.disabled = false; btn.textContent = '🗑️ Confirmar'; }
    toast('⚠️ Erro ao remover amigo: ' + ((e && e.message) ? e.message : 'verifica a ligação'));
  }
}

async function adminRestoreFriend(slug) {
  if (!isAdminOwner() || !slug) return;
  const fbUrl = DUO.url || DEFAULT_FB_URL;
  if (!fbUrl) return;
  const base = `${fbUrl}/rooms/${LEAGUE_ROOM}`;
  try {
    await fetch(`${base}/meta/removed/${encodeURIComponent(slug)}.json`, { method: 'DELETE' });
    bumpRoomRev(base);
    if (LEAGUE.removed) delete LEAGUE.removed[slug];
    saveLeagueCache();
    toast(`↩ ${slug} re-autorizado na Liga (basta reativar ou abrir a app).`);
    R();
  } catch (e) {
    toast('⚠️ Erro ao re-autorizar.');
  }
}

function vAdminLeagueMgr() {
  if (!isAdminOwner()) return '';
  const friends = getAdminManageableFriends();
  const removedEntries = Object.entries(LEAGUE.removed || {}).filter(([sl]) => sl && sl !== 'joao' && sl !== 'midina');
  return `<div class="c col" style="border-color:rgba(255,77,109,0.34)">
    <div class="row-between">
      <div>
        <b class="t-red">🛡️ Gerir Amigos da Liga (Só João)</b>
        <div class="t-xxs t-dim">Remove amigos que já não querem participar na Liga ou no jogo</div>
      </div>
      <button class="g btn-xs btn-sq" onclick="leaguePoll(true)" title="Atualizar lista">🔄</button>
    </div>
    ${friends.length ? `<div class="col-sm">
      ${friends.map(f => `<div class="adm-friend-row">
        <div style="min-width:0">
          <div class="t-xs fw-b trunc">${f.gender === 'f' ? '♀️' : '♂️'} ${esc(f.name)} <span class="t-xxs t-dim">· Nv ${f.lv}</span></div>
          <div class="t-xxs t-mut trunc">@${esc(f.slug)}${f.coupleLabel ? ` · 💞 ${esc(f.coupleLabel)}` : ''}</div>
        </div>
        <button class="g btn-xs btn-sq btn-danger shrink0" onclick="openAdminRemoveFriendModal('${jsEsc(f.slug)}')">🗑️ Remover</button>
      </div>`).join('')}
    </div>` : `<div class="subbox t-xs t-mut tc">Sem outros amigos ativos na Liga neste momento.</div>`}
    ${removedEntries.length ? `<details class="pt2">
      <summary class="t-xxs t-dim fw-b">🚫 Removidos (${removedEntries.length}) — tocar para re-autorizar</summary>
      <div class="col-sm mt2">
        ${removedEntries.map(([sl, info]) => `<div class="adm-friend-row">
          <span class="t-xs trunc">${esc((info && info.name) || sl)} <span class="t-xxs t-mut">(@${esc(sl)})</span></span>
          <button class="g btn-xs btn-sq shrink0" onclick="adminRestoreFriend('${jsEsc(sl)}')">↩ Re-autorizar</button>
        </div>`).join('')}
      </div>
    </details>` : ''}
    ${(() => {
      const mbSt = computeMegaBossState(S());
      return `<details class="pt2">
        <summary class="t-xs t-gold fw-b">🐉 Controlo do Mega-Boss Mensal (${esc(mbSt.boss.mes)}) ▾</summary>
        <div class="col-sm mt2">
          <div class="subbox t-xxs t-dim num">
            <b>${esc(mbSt.boss.ico + ' ' + mbSt.boss.name)}</b><br>
            Estado: <b>${mbSt.isPreSeason ? '🔥 Pré-Temporada (bloqueado até 01/01)' : mbSt.dead ? '💀 Derrotado' : '⚔️ Ativo'}</b> · Tier ${mbSt.tier} · HP Alvo: <b class="t-acc">${fx(mbSt.maxHP)}</b>
          </div>
          <div class="g3 mt1">
            <label class="t-xxs t-dim">Atletas base<input id="admMbPlayers" class="i i-sm mt1" inputmode="numeric" value="${mbSt.basePlayers}"></label>
            <label class="t-xxs t-dim">Ajuste HP (×)<input id="admMbMult" class="i i-sm mt1" inputmode="decimal" value="${fm(mbSt.hpMult)}"></label>
            <label class="t-xxs t-dim">Pressão (%)<input id="admMbPress" class="i i-sm mt1" inputmode="numeric" value="${mbSt.pressurePct}"></label>
          </div>
          <button class="b btn-xs btn-full mt1" onclick="adminSaveMegaBossCfg()">💾 Atualizar HP do Mega-Boss</button>
        </div>
      </details>`;
    })()}
  </div>`;
}

function vUpdateCard() {
  const items = getChangelogItems();
  return `<div class="c col">
    <div class="row-between row-wrap">
      <div>
        <b class="t-acc">🆕 Versão ${esc(APP_VER)}</b>
        ${APP_CHANGELOG.date ? `<span class="t-xxs t-mut"> · ${esc(APP_CHANGELOG.date)}</span>` : ''}
      </div>
      <button class="g btn-xs" onclick="forceRefreshApp()">🔄 Forçar atualização</button>
    </div>
    ${items.length ? `<div class="upd-mini-box">
      <div class="row-between mb2">
        <span class="t-xxs upper t-gold fw-b">✨ O que foi atualizado</span>
        <button class="g btn-xs" style="padding:2px 8px;font-size:10px" onclick="openUpdateNoticeModal(true)">👁️ Ver janela</button>
      </div>
      <div class="upd-mini-list">
        ${items.map(txt => `<div class="upd-mini-item">${esc(txt)}</div>`).join('')}
      </div>
    </div>` : ''}
  </div>`;
}

/* ===== ALERTAS DE ATROFIA & ARRANQUE ===== */
function showAL(a, ex) {
  const o = document.createElement('div');
  o.id = 'al'; o.className = 'modal-bg'; o.setAttribute('role', 'alertdialog');
  o.innerHTML = `<div class="c c-danger modal-box">
    <div style="font-size:38px">⚠️</div>
    <div class="t-red fw-b upper mt1">Atrofia Muscular</div>
    <p class="mt2">Ficaste <b>${a.dias}</b> dias sem treinar e perdeste <b class="t-red">${fx(a.xp)} XP</b>!</p>
    ${ex ? `<p class="mt2 t-gold t-xs">${ex}</p>` : ''}
    <p class="t-xxs t-dim mt2">−0,5% do XP por dia além dos ${ATR_DIAS} dias de margem (máx. 25%). Regista um treino para travar a perda.</p>
    <button class="b btn-full mt3" onclick="document.getElementById('al').remove()">Voltar ao treino</button>
  </div>`;
  const old = $('#al'); if (old) old.remove();
  document.body.append(o);
}

function onOpen() {
  if (isOnboardingNeeded()) return;
  const wasRecalibrating = D.ss.length > 0 && (D.p.v81XpOff == null);
  const s = S(), pl = D.lv;
  let ex = '';
  if (pl && s.lv < pl && !wasRecalibrating) ex = `⬇️ Desceste do nível ${pl} para o ${s.lv}` + (stg(s.lv)[0] < stg(pl)[0] ? ` — o avatar regrediu para ${s.t} (fase ${fase(s.lv)}).` : '.');
  const a = s.atr;
  if (a && a.xp > 0 && !(D.al && D.al.d === s.lastD && D.al.x >= a.xp)) {
    D.al = { d: s.lastD, x: a.xp }; showAL(a, ex);
  } else if (ex) toast(ex);
  if (pl && stg(s.lv)[0] !== stg(pl)[0]) face = 'video';
  syncPeakLc(s);
  D.lv = s.lv; if (dh() !== CL.h) save(); else saveLocal();
  if (wasRecalibrating && DUO.url) duoPushWorkout(null, null, s);
  if (V === 'h' && pl && pl !== s.lv) R();
}

function bkChk() {
  if (!D.ss.length) return;
  if (!D.bk) { D.bk = Date.now(); saveLocal(); return; }
  if (Date.now() - D.bk > 6048e5) setTimeout(() => toast('💾 Mais de 7 dias sem backup: Treino → Histórico → CSV/JSON.'), 900);
}

function hasNotifAlert() {
  try { const s = S(); return !!(dlAct() || dlSug() || (s.gl != null && s.gl >= ATR_DIAS - 2)); } catch (e) { return false; }
}

function renderTopbar() {
  const top = $('#topbar');
  if (!top) return;
  const s = S();
  const T = { off: '☁️ Ligar', local: '☁️ Entrar', expired: '🔄 Reconectar', sync: '☁️ Sync…', ok: '☁️ Nuvem', err: '⚠️ Erro' };
  const fbOn = !!(DUO.url && fbSyncEnabled());
  const fbActive = !!(fbOn && CL.fbOk);
  const cloudOk = CL.st === 'ok' || fbActive;
  const cloudLbl = CL.st === 'ok'
    ? '☁️ Nuvem'
    : fbActive
      ? '☁️ Auto'
      : fbOn
        ? (CL.fbSyncing ? '☁️ Sync…' : CL.fbErr ? '⚠️ Sync' : '☁️ A ligar')
        : (T[CL.st] || '☁️');
  const cloudClick = (fbOn || (CL.st !== 'local' && CL.st !== 'expired')) ? "V='d';R()" : 'gLogin()';
  top.innerHTML = `<div class="topbar-inner">
    <div class="brand" onclick="V='h';R()">
      <span class="brand-title">GYM RPG</span>
      <span class="brand-sub">${esc(P.subtitle)}</span>
    </div>
    <div class="top-actions">
      <button id="topRestChip" class="chip chip-rest ${restSec > 0 ? '' : 'hidden'}" onclick="V='t';subT='log';R()" title="Temporizador de descanso ativo">⏱️ <span id="topRestVal" class="num">${fmtRest(restSec)}</span></button>
      <button class="chip ${s.mult ? 'chip-ok' : ''}" onclick="V='h';R()" title="Streak">${s.mult ? '🔥 ' + s.stk + 'd' : 'Nv ' + s.lv}</button>
      <button class="chip ${cloudOk ? '' : 'chip-warn'}" onclick="${cloudClick}">${cloudLbl}</button>
    </div>
  </div>`;
}

function hasProgAlert() {
  try { const s = S(); return !!(s && s.racesMeta && s.racesMeta.due && s.racesMeta.due.length > 0); } catch (e) { return false; }
}

function renderBnav() {
  const nav = $('#bnav');
  if (!nav) return;
  const al = hasNotifAlert() || hasProgAlert();
  const arAl = hasArenaAlert();
  const prAl = hasProgAlert();
  const items = [
    ['h', '⚔️', 'Herói', al],
    ['t', '🏋️', 'Treino', false],
    ['a', '🔥', 'Arena', arAl],
    ['p', '📈', 'Progresso', prAl],
    ['d', '⚙️', 'Dados', false]
  ];
  nav.innerHTML = `<div class="bnav-inner">${items.map(([k, ico, lbl, dot]) => `
    <button class="bnav-btn ${V === k ? 'on' : ''}" onclick="V='${k}';R();scrollTo(0,0)">
      ${dot ? '<span class="bnav-dot"></span>' : ''}
      <span class="ico">${ico}</span>
      <span class="lbl">${lbl}</span>
    </button>`).join('')}</div>`;
}

function R() {
  if (ch) { ch.destroy(); ch = null; }
  if (V !== 'h' && scanMode) { scanMode = false; scanSel = ''; face = 'video'; }
  if (V !== 'a') stopBossCanvas();
  syncBgMode();

  const top = $('#topbar'), nav = $('#bnav');
  if (isOnboardingNeeded()) {
    if (top) top.style.display = 'none';
    if (nav) nav.style.display = 'none';
    $('#m').innerHTML = vOnboarding();
    return;
  }
  if (top) top.style.display = '';
  if (nav) nav.style.display = '';
  renderTopbar();
  renderBnav();

  const views = { h: vHero, t: vTreino, a: vArena, p: vProgresso, d: vDados };
  try {
    $('#m').innerHTML = (views[V] || vHero)();
    if (V === 'h') ap();
    if (V === 'a') mountArena();
    if (V === 't' && subT === 'log') { pm0 = pmul(); upd(); }
    if (V === 'p' && subP === 'ev') dc();
  } catch (err) {
    const msg = (err && (err.message || String(err))) || 'Erro desconhecido';
    $('#m').innerHTML = `<div class="c c-danger col">
      <b class="t-red">⚠️ Erro ao abrir este separador (${esc(APP_VER)})</b>
      <div class="subbox t-xs" style="word-break:break-word">${esc(msg)}</div>
      <div class="row">
        <button class="b btn-sm f1" onclick="R()">🔄 Tentar novamente</button>
        <button class="g btn-sm" onclick="localStorage.removeItem(DUO_KEY);localStorage.removeItem(LEAGUE_KEY);location.reload()">🧹 Limpar cache Arena</button>
      </div>
    </div>`;
  }
}

let _booted = false;
function boot() {
  if (_booted) return;
  _booted = true;
  // Fase 1 (Síncrona e imediata): prepara dados locais e pinta o 1.º ecrã sem esperar pela rede
  wInit();
  try {
    const z = JSON.parse(localStorage.getItem(P.draftKey) || 'null');
    if (z) {
      draft = z.draft || {};
      dvByDay = z.dvByDay || {};
      if (z.dv && typeof z.dv === 'string' && !Object.keys(dvByDay).length) dvByDay[day] = z.dv;
      tmpEx = z.tmpEx || {};
    }
  } catch (e) {}
  srt();
  R();
  initAppBg();
  initHeroAura();

  // Fase 2 (Após a 1.ª pintura): conquistas, sincronizações, OneSignal e IndexedDB sem bloquear o arranque
  const afterPaint = () => {
    CL.h = dh();
    const bootNw = chk();
    if (bootNw.length || (bootNw.mch && bootNw.mch.length)) {
      D.ts = Date.now();
      CL.h = dh();
      saveLocal();
    }
    onOpen();
    bkChk();
    rvChk();
    setTimeout(chkUpdateNotice, 450);
    cloudInit();
    duoPoll(true);
    leaguePoll(true);
    initPush();
    setTimeout(preloadKeyMedia, 500);
    setTimeout(checkPendingRacePushes, 3000);
    IDB.keys().then(ks => {
      let n = 0;
      (ks || []).forEach(k => { const [a, b] = String(k).split('|'); if (b === 'video') { VX.add(+a); delete VU[+a]; n++; } });
      if (n && (V === 'h' || V === 'd')) R();
    }).catch(() => {});
  };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(afterPaint, { timeout: 220 });
  else requestAnimationFrame(() => setTimeout(afterPaint, 40));

  if ('serviceWorker' in navigator) {
    let hadCtrl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadCtrl) { hadCtrl = true; return; }
      toast('🆕 Nova atualização descarregada! Reabre a app ou usa Dados → Forçar atualização.');
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushDraftNow();
      flushFbKeepalive();
    } else {
      onOpen();
      if (DUO.url && fbSyncEnabled()) fbCloudPull(false);
      if (CL.tok && Date.now() <= CL.exp - 180000) cloudPoll();
      else if (lsg(P.gAccKey)) gSilentRefresh();
      duoPoll(true);
      leaguePoll(false);
      checkPendingRacePushes();
      if (restSec > 0) { updateRestUI(); reqWakeLock(); }
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
