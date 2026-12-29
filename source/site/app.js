{
/* ---------- Définitions ---------- */
const MOIS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
const MC = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
const DEP = { conq: ['Bilan de conquête', 'Bilan de conquête'] };
/* départements additionnés dans le CR global */
const GL = ['conq'];
const ICO = {
  conq: '<svg viewBox="0 0 48 48"><path d="M4 20 24 8l20 12M8 20v20h32V20M4 40h40M15 24v12M24 24v12M33 24v12"/></svg>'
};
/* réunions dont on relève les présences : jour de la semaine (0 dimanche, 4 jeudi), nom, horaire */
const PT = { nuit: [4, 'Nuit de prière', 'jeudi, 23 h à 2 h'], prdim: [0, 'Prière avec les étudiants', 'dimanche, 14 h à 16 h'] };
const PTK = Object.keys(PT);
const RUB = {
  eff: ['Effectifs', { effAvant: 'Effectif du mois passé', nouv: 'Nouveaux frères arrivés', effFin: 'Effectif de fin de mois', vari: 'Variation' }],
  pres: ['Présences (moyennes)', Object.fromEntries(PTK.map(t => [t, PT[t][1]]))],
  act: ['Activités évangéliques', { sorN: 'Sorties d’évangélisation', actC: 'Étudiants contactés', actE: 'Étudiants engagés', salN: 'Évangélisations en salle', salI: 'Invités en salle' }],
  fruit: ['Résultats spirituels', { rep: 'Repentances détaillées', bap: 'Baptêmes', int: 'Intégrations' }],
  dist: ['Traités et livres chrétiens', { trait: 'Traités distribués', livre: 'Livres chrétiens distribués' }],
  pri: ['Prières', { prT: 'Temps de prière (h:min)', procl: 'Proclamations', pcN: 'Prières du couple missionnaire', marN: 'Marches de prière', marP: 'Participants aux marches' }],
  jeune: ['Jeûnes', { jp: 'Jours de jeûne partiel', j01: 'JC de 1 à 3 jours', j04: 'JC de 4 à 7 jours', j08: 'JC de 8 à 14 jours', j15: 'JC de 15 à 21 jours', j22: 'JC de 22 à 29 jours', j30: 'JC de 30 à 39 jours', j40: 'JC de 40 jours' }]
};
const LONG = { sorN: 'Sorties', actC: 'Contactés', actE: 'Engagés', salN: 'Évang. en salle', salI: 'Invités', trait: 'Traités', livre: 'Livres', prT: 'Temps de prière', pcN: 'Prières du couple', marN: 'Marches de prière', marP: 'Participants marches' };
const LAB = Object.assign({}, ...Object.values(RUB).map(r => r[1]), { int: 'Intégrations' });
const lab = k => LONG[k] || LAB[k] || k;
const FLOW = ['nouv', ...['act', 'fruit', 'dist', 'pri', 'jeune'].flatMap(r => Object.keys(RUB[r][1]))];
const JK = Object.keys(RUB.jeune[1]);
/* types d'actions notées au jour le jour ; NBK : le chiffre compté une fois par action */
const TYPES = { act: ['Sortie d’évangélisation', ['actC', 'actE', 'rep', 'bap', 'int']], salle: ['Évangélisation en salle', ['salI', 'actE', 'rep', 'bap', 'int']], fruit: ['Repentances, baptêmes, intégrations', ['rep', 'bap', 'int']], dist: ['Distribution de traités et de livres', ['trait', 'livre']], marche: ['Marche de prière', ['marP']], jeune: ['Jeûnes (nombre par durée)', JK] };
const NBK = { act: 'sorN', salle: 'salN', marche: 'marN' };
/* le CR spirituel des missionnaires (LB, LC…) ne figure pas sur la fiche des grandes écoles */
const CRK = [];
/* durées : gardées en minutes, écrites « 15:43 » */
const DUR = new Set(['prT', 'tg', 'ti', 'vg', 'vi']);
const hm = v => v === null || v === undefined || v === '' ? '' : `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
const dur = s => { s = String(s ?? '').trim().toLowerCase().replace(/\s/g, ''); if (!s) return null; const m = /^(\d{1,5})(?:[:h](\d{0,2}))?(?::\d{1,2})?(?:min)?$/.exec(s); if (!m) return null; const mi = m[2] ? +m[2] : 0; return mi > 59 ? null : +m[1] * 60 + mi; };
const pv = (k, v) => DUR.has(k) ? dur(v) : num(v);
const CONQ = 'CONQUÊTE DES GRANDES ÉCOLES PRIVÉES DE YAMOUSSOUKRO';

/* ---------- Petits outils ---------- */
const $ = id => document.getElementById(id);
const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const fdate = s => s ? day(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
const lm = m => MOIS[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
const addM = (m, n) => { const d = new Date(+m.slice(0, 4), +m.slice(5) - 1 + n, 1); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
const annee = m => +m.slice(5) >= 9 ? +m.slice(0, 4) : +m.slice(0, 4) - 1;
const tri = m => { const n = +m.slice(5); return n >= 9 ? 1 : n <= 3 ? 2 : 3; };
const moisAnnee = a => Array.from({ length: 12 }, (_, i) => addM(a + '-09', i));
const num = v => { if (v === '' || v === null || v === undefined) return null; const n = parseInt(String(v).replace(/\s/g, ''), 10); return Number.isFinite(n) && n >= 0 ? n : null; };
const sum = a => { const b = a.filter(v => v !== null && v !== undefined); return b.length ? b.reduce((x, y) => x + y, 0) : null; };
const r1 = v => v === null || v === undefined ? null : Math.round(v * 10) / 10;
const aff = v => v === null || v === undefined ? '–' : v.toLocaleString('fr-FR');
const sg = v => v === null || v === undefined ? '–' : v > 0 ? '+' + aff(v) : aff(v);
const fv = (k, v) => k === 'vari' ? sg(v) : DUR.has(k) ? (v == null ? '–' : hm(v)) : aff(v);
const obj = o => o && typeof o === 'object' && !Array.isArray(o);
const merge = (a, b) => { const r = { ...(a || {}) }; for (const k in b) r[k] = obj(b[k]) ? merge(obj(r[k]) ? r[k] : {}, b[k]) : b[k]; return r; };
const nest = (path, v) => path.split('.').reverse().reduce((a, k) => ({ [k]: a }), v);
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const slug = s => norm(s).replace(/ /g, '-').slice(0, 40) || 'ecole';
let toastT; const toast = s => { $('toast').textContent = s; clearTimeout(toastT); toastT = setTimeout(() => $('toast').textContent = '', 4500); };

/* ---------- État ---------- */
const today = new Date(), NOW = iso(today);
const jours = PTK.map(t => PT[t][0]), tj = s => PTK.filter(t => PT[t][0] === day(s).getDay());
const lastMeet = () => { const d = day(NOW); while (!jours.includes(d.getDay())) d.setDate(d.getDate() - 1); return iso(d); };
let S = { v: 'accueil', e: null, m: today.getDate() <= 5 ? addM(NOW.slice(0, 7), -1) : NOW.slice(0, 7), pd: lastMeet(), pt: tj(lastMeet())[0], ind: 'effFin', se: '', sv: 'ecole', sm: '', per: 'mois', grp: 'ecole', dep: '', ec: '', rub: 'tout', tri: '', dir: -1, q: '', modal: null, in: false };
const D = { ecoles: {}, mois: {}, rapports: {}, actions: {}, presences: {} }, RAW = { ecoles: {}, mois: {}, rapports: {}, actions: {}, presences: {} };
const ready = {}; let db = null, dl = null, unsub = [], subY = null, down = false, stale = false, dead = false;
const isReady = () => db && !dead && Object.keys(D).every(k => ready[k]);

/* ---------- Enregistrement : une écriture à la fois par document ---------- */
const pend = {}, busy = {}; let failed = false;
function put(col, id, patch, base = {}) {
  if (!isReady()) return toast('Données non chargées : rien n’a été enregistré. Réessayez dans un instant.');
  const path = col + '/' + id;
  pend[path] = pend[path] ? merge(pend[path], patch) : RAW[col][id] ? patch : merge(base, patch);
  D[col][id] = merge(D[col][id] || {}, pend[path]);
  clearTimeout(busy[path]?.t); if (busy[path]?.run) return sync();
  busy[path] = { t: setTimeout(() => flush(col, id), 600) }; sync();
}
async function flush(col, id) {
  const path = col + '/' + id, p = pend[path]; if (!p) return;
  busy[path] = { run: true }; delete pend[path];
  const full = { ...p, maj: new Date().toISOString() };
  try {
    if (RAW[col][id]) await db.doc(path).update(full); else await db.doc(path).set(full);
    RAW[col][id] = merge(RAW[col][id] || {}, full); failed = false; delete busy[path];
    if (pend[path]) flush(col, id);
  } catch (e) {
    pend[path] = pend[path] ? merge(p, pend[path]) : p; delete busy[path]; failed = true;
    toast(e?.code === 'invalid_argument' ? 'Enregistrement refusé : vous n’avez peut-être que le droit de lecture.' : 'Enregistrement impossible pour l’instant. Touchez « Réessayer » dans le menu.');
  }
  sync();
}
const flushAll = () => { for (const p in pend) if (!busy[p]?.run) { clearTimeout(busy[p]?.t); const [c, i] = p.split('/'); flush(c, i); } };
function sync() {
  const b = $('sync'), n = Object.keys(pend).length + Object.values(busy).filter(x => x.run).length;
  const x = !dead && !failed && isReady() && !n && window.CR_EXT?.etat?.();
  const [c, t] = x ? x : dead ? ['off', 'Connexion perdue : rechargez la page'] : failed ? ['off', 'Non enregistré. Réessayer'] : !isReady() ? ['', 'Connexion…'] : n ? ['', 'Enregistrement…'] : ['ok', 'Tout est enregistré'];
  b.className = 'sync ' + c; b.textContent = t; if ($('sv')) $('sv').textContent = t;
}

/* ---------- Calculs ---------- */
const ecole = id => D.ecoles[id] || { nom: id, dep: 'conq' };
const miss = e => (e.missionnaires || []).map(x => x.n).filter(Boolean);
const mlist = e => { const a = miss(e); return a.length > 1 ? a.slice(0, -1).join(', ') + ' et ' + a.at(-1) : a[0] || 'Aucun missionnaire'; };
const rid = (e, m) => m + '_' + e;
const actionsOf = (e, m) => Object.entries(D.actions).filter(([, a]) => a.ecole === e && a.mois === m && !a.supprime).sort((a, b) => a[1].date < b[1].date ? 1 : -1);
/* une action porte sur un jour précis ou sur tout le mois ; pour tout le mois, on dit combien il y en a eu */
const nbA = a => a.mensuel ? a.nb ?? 1 : 1;
const NBT = { salle: ['Nombre d’évangélisations en salle', 'évangélisation en salle', 'évangélisations en salle'], act: ['Nombre de sorties d’évangélisation', 'sortie', 'sorties'], marche: ['Nombre de marches de prière', 'marche de prière', 'marches de prière'] };
const nbTxt = a => a.mensuel && NBT[a.type] ? `${aff(nbA(a))} ${NBT[a.type][nbA(a) > 1 ? 2 : 1]}` : '';
const finMois = m => iso(new Date(+m.slice(0, 4), +m.slice(5), 0, 12));
/* date oubliée : on retient le 30 du mois (le dernier jour en février) */
const le30 = m => m.slice(5) === '02' ? finMois(m) : m + '-30';
const quandA = a => a.mensuel ? 'm' : a.oubli ? 'o' : '';
const aData = (e, m) => !!D.rapports[rid(e, m)] || actionsOf(e, m).length > 0;
const byName = (a, b) => (ecole(a).ordre ?? 999) - (ecole(b).ordre ?? 999) || ecole(a).nom.localeCompare(ecole(b).nom, 'fr');
/* écoles qui rendent un CR ; une école retirée reste dans les mois où elle a des données */
const suivies = (dep, months = [S.m]) => Object.keys(D.ecoles).filter(i => (dep ? ecole(i).dep === dep : ecole(i).dep !== 'primaire') && ((ecole(i).suivi && !ecole(i).supprime) || months.some(m => aData(i, m)))).sort(byName);
function jsum(e, m) {
  const r = {}; for (const [, a] of actionsOf(e, m)) {
    const c = NBK[a.type]; if (c) r[c] = (r[c] || 0) + nbA(a);
    for (const k of TYPES[a.type]?.[1] || []) if (a.v?.[k] != null) r[k] = (r[k] || 0) + a.v[k];
  } return r;
}
const effPrev = (e, m) => D.rapports[rid(e, addM(m, -1))]?.effFin ?? null;
const meets = (type, months) => Object.values(D.presences).filter(p => p.type === type && months.includes(p.mois));
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const reunions = (e, type, months) => meets(type, months).map(p => p.n?.[e]).filter(v => v != null);
/* mois passé sans détail des réunions : on prend la moyenne saisie à la main, puis la moyenne des mois */
const moy = (e, type, months) => { const main = months.some(m => D.rapports[rid(e, m)]?.x?.[type] != null && !reunions(e, type, [m]).length); if (!main) return mean(reunions(e, type, months)); return mean(months.map(m => mean(reunions(e, type, [m])) ?? D.rapports[rid(e, m)]?.x?.[type] ?? null).filter(v => v != null)); };
function full(e, m) {
  const r = D.rapports[rid(e, m)] || {}, j = jsum(e, m), o = {};
  for (const k of FLOW) o[k] = sum([j[k], r.x?.[k]]);
  o.effAvant = r.effAvant ?? effPrev(e, m);
  /* effectif de fin : saisi, sinon calculé (mois passé + nouveaux frères + nouvelles âmes intégrées) */
  o.effFin = r.effFin ?? (o.effAvant != null && (o.nouv != null || o.int != null) ? o.effAvant + (o.nouv || 0) + (o.int || 0) : null);
  o.vari = o.effAvant != null && o.effFin != null ? o.effFin - o.effAvant : null;
  return o;
}
const statut = (e, m) => D.rapports[rid(e, m)]?.statut === 'termine' ? 't' : aData(e, m) ? 'e' : 'n';
function agg(ids, months) {
  const o = {}, per = ids.map(e => {
    const f = months.map(m => full(e, m)), q = {};
    for (const k of FLOW) q[k] = sum(f.map(x => x[k]));
    q.effAvant = f.find(x => x.effAvant != null)?.effAvant ?? null; q.effFin = f.findLast(x => x.effFin != null)?.effFin ?? null;
    q.vari = q.effAvant != null && q.effFin != null ? q.effFin - q.effAvant : null;
    for (const t of PTK) q[t] = moy(e, t, months); q.prH = q.prT != null ? q.prT / 60 : null; return q;
  });
  for (const k of [...FLOW, 'effAvant', 'effFin', 'vari', 'prH', ...PTK]) o[k] = r1(sum(per.map(x => x[k])));
  if (o.prT != null) o.prT = Math.round(o.prT);
  return o;
}
function crRows(e, m) {
  const r = D.rapports[rid(e, m)]; if (r?.cr) return r.cr;
  return miss(ecole(e)).map(n => { const o = Object.entries(D.rapports).filter(([, x]) => x.mois === m).flatMap(([, x]) => x.cr || []).find(x => norm(x.n) === norm(n) && CRK.some(k => x[k])); return o ? { ...o, repris: true } : { n }; });
}
function missAll(ids, months) {
  const out = [], dr = []; for (const m of months) { const seen = {}; for (const e of ids) { const c = D.rapports[rid(e, m)]?.crd; if (c && CRK.some(x => c[x])) dr.push([`Dirigeant ${ecole(e).nom}`, ...(months.length > 1 ? [lm(m)] : []), ...CRK.map(k => c[k] || '')]); } for (const e of ids) for (const c of D.rapports[rid(e, m)]?.cr || []) { const k = norm(c.n); if (k && CRK.some(x => c[x])) seen[k] ||= c; } for (const c of Object.values(seen)) out.push([c.n, ...(months.length > 1 ? [lm(m)] : []), ...CRK.map(k => c[k] || '')]); } return [...out, ...dr];
}
const limite = m => D.mois[m]?.date || '';
const retard = (e, m) => statut(e, m) !== 't' && limite(m) && NOW > limite(m);
const chip = (e, m) => { const s = statut(e, m); return s === 't' ? '<span class="chip t">Terminé</span>' : s === 'e' ? `<span class="chip e">En cours${retard(e, m) ? ', en retard' : ''}</span>` : retard(e, m) ? '<span class="chip r">En retard</span>' : '<span class="chip">À faire</span>'; };
function manque(e, m) {
  const r = D.rapports[rid(e, m)] || {}, f = full(e, m), a = [];
  if (f.effFin == null) a.push(['Effectif de fin de mois', 's-eff']); if (!['act', 'fruit'].some(q => Object.keys(RUB[q][1]).some(k => f[k] != null))) a.push(['Activités évangéliques', 's-act']);
  if (!Object.keys(RUB.pri[1]).some(k => f[k] != null)) a.push(['Prières', 's-pri']);
  return a;
}
const alertes = f => [f.actE > sum([f.actC, f.salI]) && f.actC != null && 'Il y a plus d’étudiants engagés que de contactés et d’invités.'].filter(Boolean);

const toutes = months => [...suivies('', months), ...suivies('primaire', months)];
const conq = dep => dep === 'primaire' ? 'CONQUÊTE DES ÉCOLES PRIMAIRES' : CONQ;

/* ---------- Écrans ---------- */
const head = (t, s, a = '') => `<div class="vh"><div><h1>${t}</h1><p class="mut">${s}</p></div><div class="acts">${a}</div></div>`;
const btn = (a, t, d = '', c = '') => `<button type="button" class="btn ${c}" data-a="${a}" ${d}>${t}</button>`;
const figs = (ids, months) => { const a = agg(ids, months), pm = months.length === 1 ? [addM(months[0], -1)] : null, b = pm && annee(pm[0]) === annee(months[0]) && ids.some(e => aData(e, pm[0])) ? agg(ids, pm) : null;
  const c = (k, l, v = a[k], w = b?.[k]) => `<div><dt>${l}</dt><dd class="num">${aff(v)}${k === 'effFin' ? `<small class="${a.vari < 0 ? 'neg' : 'pos'}">${a.vari == null ? '' : sg(a.vari) + ' sur la période'}</small>` : b && v != null ? `<small class="mut">${aff(w)} le mois d’avant</small>` : ''}</dd></div>`;
  return `<dl class="figs">${c('effFin', 'Effectif')}${c('actC', 'Étudiants contactés')}${c('actE', 'Étudiants engagés')}${c('rep', 'Repentances détaillées')}${c('bap', 'Baptêmes')}${c('int', 'Intégrations')}</dl>`; };
const rowE = (e, m) => { const x = ecole(e), f = full(e, m); return `<a class="row" href="#cr-${E(e)}"><span><b>${E(x.nom)}</b><small>${E(mlist(x))}</small></span><span class="sm mut num">${f.effFin != null ? aff(f.effFin) + (f.effFin > 1 ? ' frères' : ' frère') : ''}</span>${chip(e, m)}</a>`; };

const outils = () => btn('export', 'Rapport complet du mois', 'data-k="mois" data-d=""');
/* les douze mois de l'année scolaire : on touche un mois pour voir son détail */
const frise = ids => { const a = annee(S.m); return `<div class="fr"><button type="button" class="btn" data-a="serann" data-n="-1" aria-label="Année précédente">‹</button><b>Année ${a}-${a + 1}</b><button type="button" class="btn" data-a="serann" data-n="1" aria-label="Année suivante">›</button></div><div class="frise">${moisAnnee(a).map(m => { const n = ids.filter(e => statut(e, m) === 't').length; return `<button type="button" data-a="mois" data-m="${m}" aria-pressed="${m === S.m}"><b>${MC[+m.slice(5) - 1]}</b><small>${m > NOWM ? 'à venir' : `${n}/${ids.length} CR`}</small></button>`; }).join('')}</div>`; };
const PM = [['effFin', 'Effectif'], ['vari', 'Variation'], ['nouv', 'Nouveaux frères'], ['sorN', 'Sorties'], ['actC', 'Contactés'], ['actE', 'Engagés'], ['salN', 'Évang. en salle'], ['salI', 'Invités'], ['rep', 'Repentances'], ['bap', 'Baptêmes'], ['int', 'Intégrations'], ['trait', 'Traités'], ['livre', 'Livres'], ['prT', 'Temps de prière'], ['procl', 'Proclamations'], ['nuit', 'Moy. nuit de prière'], ['prdim', 'Moy. prière dimanche']];
const parMois = ids => { const ms = moisAnnee(annee(S.m)).filter(m => m <= NOWM || ids.some(e => aData(e, m))); return ms.length ? `<section class="sec"><h2>Mois par mois</h2><div class="scroll"><table><thead><tr><th>Mois</th>${PM.map(x => `<th>${x[1]}</th>`).join('')}</tr></thead><tbody>${ms.map(m => { const a = agg(ids, [m]); return `<tr${m === S.m ? ' class="tot"' : ''}><td><button type="button" class="lien" data-a="mois" data-m="${m}">${lm(m)}</button></td>${PM.map(([k]) => `<td>${fv(k, a[k])}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div></section>` : ''; };

const ETAPES = [['Effectifs', 'Effectifs du mois'], ['Évangélisation', 'Activités évangéliques et résultats'], ['Prières', 'Prières et marches de prière'], ['Jeûnes', 'Jeûnes'], ['Traités', 'Traités, livres et témoignages'], ['Envoi', 'Envoi']];
function etapes(e, m) {
  const r = D.rapports[rid(e, m)] || {}, f = full(e, m), has = k => Object.keys(RUB[k][1]).some(c => f[c] != null);
  return [f.effFin != null, ['act', 'fruit'].some(has), has('pri'), has('jeune'), has('dist') || !!r.livres || (r.tem || []).some(Boolean)];
}
const moisNav = () => `<div class="mo mn"><button type="button" data-a="step" data-n="-1" aria-label="Mois précédent">‹</button><span>${lm(S.m)}</span><button type="button" data-a="step" data-n="1" aria-label="Mois suivant">›</button></div>`;

const rowS = (e, m) => { const x = ecole(e), s = statut(e, m), n = etapes(e, m).filter(Boolean).length; return `<a class="row rs" href="#cr-${E(e)}"><span><b>${E(x.nom)}</b><small>${E(mlist(x))}${s === 'e' ? ` · ${n} étapes sur 5` : ''}</small></span>${chip(e, m)}<span class="go">${s === 't' ? 'Revoir' : s === 'e' ? 'Continuer' : 'Remplir'}</span></a>`; };

const V = {
  accueil() {
    const t = (h, n, i, c, x = '', s = '') => `<a class="tile ${x}" style="--c:${c}" href="#${h}">${i}<b>${n}${s ? `<small>${s}</small>` : ''}</b></a>`;
    return `<div class="vh trio-h"><h1>Choisissez un groupe</h1></div><div class="tiles home acc trio">${Object.entries(DEP).map(([k, n]) => t(k, n[0], ICO[k], `var(--${k})`)).join('')}${t('ados', ADO[0], '<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="7"/><path d="M11 41c0-9 5-14 13-14s13 5 13 14"/><circle cx="8" cy="21" r="4"/><circle cx="40" cy="21" r="4"/><path d="M2 37c0-5 2-8 6-8M46 37c0-5-2-8-6-8"/></svg>', 'var(--ados)', '', ADO[1])}${t('global', 'CR global', '<svg viewBox="0 0 48 48"><path d="M6 42h36M11 42V26h7v16M21 42V14h7v28M31 42V20h7v22"/></svg>', 'var(--navy)', 'glob')}</div>`;
  },
  /* un département : deux entrées, les saisies d'un côté, les bilans en chiffres de l'autre */
  dep(k) {
    const n = DEP[k][0], fil = (t, x) => `<p class="fil"><a href="#${x || 'accueil'}">‹ ${t}</a></p>`, ids = suivies(k), m = S.m, l = limite(m);
    if (!S.sub) return fil('Accueil') + `<div class="vh"><h1>${n}</h1></div><div class="tiles home duo" style="--c:var(--${k})"><a class="tile" href="#${k}-saisies"><svg viewBox="0 0 48 48"><path d="M9 6h22l8 8v28H9zM31 6v8h8M16 22h16M16 29h16M16 36h9"/></svg><b>Saisies</b><span>Remplir les CR, noter une action, saisir les présences</span></a><a class="tile" href="#${k}-bilans"><svg viewBox="0 0 48 48"><path d="M6 42h36M11 42V26h7v16M21 42V14h7v28M31 42V20h7v22"/></svg><b>Bilans en chiffres</b><span>Voir les résultats mois par mois, les rapports et les graphiques</span></a></div>`;
    const done = ids.filter(e => statut(e, m) === 't').length, vide = '<p class="empty">Aucune école suivie dans ce département. Touchez « Ajouter une école » pour en choisir une dans la base.</p>';
    if (S.sub === 'saisies') return fil(n, k) + `<div class="vh"><div><h1>${n} : saisies</h1><p class="mut">${l ? `CR à rendre le ${fdate(l)}.` : 'Aucune date de CR fixée.'}</p></div>${moisNav()}</div>
      <section class="sec"><div class="ch"><h2>Touchez une école pour remplir son CR</h2>${btn('suivre', 'Ajouter une école', `data-d="${k}"`)}</div>${ids.map(e => rowS(e, m)).join('') || vide}</section>
      <h2>Autres saisies</h2><div class="trois">${btn('action', 'Noter une action', `data-d="${k}"`)}<a class="btn" href="#coller">Coller un CR</a><a class="btn" href="#presences">Saisir les présences</a><a class="btn" href="#freres">Listes des frères</a><a class="btn" href="#series">Remplir des mois passés</a></div>
      <details class="plus"><summary>Autres options</summary><div class="acts">${done < ids.length ? btn('relance', 'Relancer les retardataires', `data-d="${k}"`) : ''}${btn('mdate', 'Changer la date du CR')}</div></details>`;
    return fil(n, k) + head(`${n} : bilans`, `${lm(m)} : ${done} CR terminés sur ${ids.length}.${k === 'primaire' ? ' Bilan à part, non compté dans le CR global.' : ''}`, btn('export', 'Rapport Word, PDF, Excel', `data-k="mois" data-d="${k}"`, 'pri') + btn('voir', 'Graphiques', `data-d="${k}" data-v="stats"`) + btn('voir', 'Trier les bilans', `data-d="${k}" data-v="bilans"`)) + frise(ids) + figs(ids, [m]) + parMois(ids) +
      (ids.length ? `<section class="sec"><h2>École par école en ${lm(m)}</h2><div class="scroll"><table><thead><tr><th>École</th>${PM.map(x => `<th>${x[1]}</th>`).join('')}</tr></thead><tbody>${[...ids.map(e => [ecole(e).nom, agg([e], [m])]), ['Total', agg(ids, [m])]].map(([t, a], i) => `<tr${i === ids.length ? ' class="tot"' : ''}><td>${E(t)}</td>${PM.map(([c]) => `<td>${fv(c, a[c])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : vide);
  },
  /* la fiche : six petites étapes, une seule chose à la fois */
  fiche(e) {
    const x = ecole(e), m = S.m, r = D.rapports[rid(e, m)] || {}, j = jsum(e, m), f = full(e, m), ac = actionsOf(e, m), pv = D.rapports[rid(e, addM(m, -1))]?.plan?.filter(Boolean) || [], prev = effPrev(e, m), ok = etapes(e, m), n = S.et || 1;
    const c = (k, l) => `<label class="f"><span>${l}</span><input class="in num" id="i-${k}" ${DUR.has(k) ? 'inputmode="text" placeholder="h:min"' : 'inputmode="numeric"'} data-tot="${k}" value="${E(DUR.has(k) ? hm(f[k]) : f[k] ?? '')}">${j[k] != null ? `<span class="calc">dont ${aff(j[k])} déjà ${j[k] > 1 ? 'notés' : 'noté'}</span>` : ''}</label>`;
    const g = (rb, cl = '') => `<h3>${RUB[rb][0]}</h3><div class="grp ${cl}">${Object.entries(RUB[rb][1]).map(([k, l]) => c(k, l)).join('')}</div>`;
    const ids = suivies(x.dep), nx = ids[ids.indexOf(e) + 1], calc = r.effFin == null && f.effFin != null;
    const corps = [
      () => `<p class="q">Combien de frères y a-t-il dans cette école ?</p><div class="grp"><label class="f"><span>Effectif fin ${lm(addM(m, -1))}</span><input class="in num" id="i-av" inputmode="numeric" data-r="effAvant" value="${E(r.effAvant ?? '')}" placeholder="${prev ?? ''}">${prev != null ? '<span class="calc">Repris du CR précédent</span>' : ''}</label>${c('nouv', 'Nouveaux frères arrivés')}${c('int', 'Nouvelles âmes intégrées')}<label class="f"><span>Effectif fin ${lm(m)}</span><input class="in num" id="i-fin" inputmode="numeric" data-r="effFin" value="${E(r.effFin ?? '')}" placeholder="${calc ? f.effFin : ''}"><span class="calc" data-t="auto">${calc ? 'Calculé : ' + aff(f.effFin) + '. Écrivez un autre chiffre pour le corriger.' : ''}</span></label><div class="f"><span>Variation</span><b class="num" style="font-size:26px" data-t="vari">${sg(f.vari)}</b></div></div><p class="mut">Présences moyennes du mois : ${PTK.map(t => `${PT[t][1].toLowerCase()} <b>${aff(r1(moy(e, t, [m])))}</b>`).join(', ')}. <a href="#presences" style="color:inherit">Saisir les présences</a></p>`,
      () => `<p class="q">Qu’avez-vous fait en ${lm(m)} ?</p><p class="mut">Écrivez le total du mois. Laissez vide s’il n’y a rien eu.</p>${alertes(f).map(t => `<p class="note"><b>À vérifier.</b> ${t}</p>`).join('')}${g('act')}${g('fruit')}
      <div class="jour"><div class="ch"><div><h3 style="margin:0">Noter action par action</h3><p class="mut sm">Facultatif, pour un jour ou pour tout le mois : chaque action notée s’ajoute seule aux totaux.</p></div>${btn('action', 'Noter une action', `data-e="${E(e)}"`)}</div>${ac.map(([i, a]) => `<button type="button" class="row" data-a="action" data-id="${E(i)}"><span><b>${E(a.titre || TYPES[a.type]?.[0])}</b><small>${E(a.mensuel ? 'Tout le mois de ' + lm(a.mois) : fdate(a.date) + (a.oubli ? ' (date oubliée)' : ''))}</small></span><span class="sm num">${nbTxt(a) ? E(nbTxt(a)) + (a.v && Object.values(a.v).some(q => q != null) ? ', ' : '') : ''}${(TYPES[a.type]?.[1] || []).filter(k => a.v?.[k] != null).map(k => `${aff(a.v[k])} ${E(lab(k).toLowerCase().replace(/^jc/, 'JC'))}`).join(', ')}</span><span class="sm mut">Modifier</span></button>`).join('')}</div>`,
      () => `<p class="q">Prières du mois</p><p class="mut">Temps investi seul et en groupe, à écrire en heures et minutes, par exemple 15:43. Les proclamations sont faites pour l’école : « Jésus-Christ est le Seigneur de ${E(x.nom)} ».</p>${g('pri')}`,
      () => `<p class="q">Jeûnes du mois</p><p class="mut">Jours de jeûne partiel, puis nombre de jeûnes complets (JC) selon leur durée. Laissez vide s’il n’y en a pas eu.</p><div class="grp j" style="margin-top:14px">${Object.entries(RUB.jeune[1]).map(([k, l]) => c(k, l)).join('')}</div>`,
      () => `<p class="q">Traités et livres chrétiens</p>${g('dist')}<label class="f"><span>Titre des livres distribués</span><input class="in" id="i-livres" data-s="livres" value="${E(r.livres || '')}" placeholder="Disciple coûte que coûte (ZTF)"></label><p class="q" style="margin-top:22px">Témoignages du mois (facultatif)</p><div class="grp deux">${[0, 1].map(i => `<label class="f"><span>Témoignage ${i + 1}</span><textarea class="in" id="i-tem${i}" data-l="tem" data-i="${i}">${E(r.tem?.[i] || '')}</textarea></label>`).join('')}</div><p class="q" style="margin-top:22px">Que prévoyez-vous en ${lm(addM(m, 1))} ? (facultatif)</p>${pv.length ? `<p class="note"><b>Prévu pour ${lm(m)} :</b> ${pv.map(E).join(' ; ')}</p>` : ''}<div style="display:grid;gap:8px">${[0, 1, 2, 3].map(i => `<input class="in" id="i-plan${i}" aria-label="Action prévue ${i + 1}" placeholder="Action prévue ${i + 1}" data-l="plan" data-i="${i}" value="${E(r.plan?.[i] || '')}">`).join('')}</div>`,
      () => `<p class="q">${r.statut === 'termine' ? 'Ce CR est terminé.' : 'Vérifiez, puis envoyez.'}</p><div class="chk">${ETAPES.slice(0, 5).map((t, i) => `<button type="button" data-a="et" data-n="${i + 1}" class="${ok[i] ? 'ok' : ''}"><i>${ok[i] ? '✓' : i + 1}</i><span>${t[1]}</span><em>${ok[i] ? 'Rempli' : i ? 'Rien de saisi' : 'À compléter'}</em></button>`).join('')}</div><h3 style="margin-top:22px">Le message qui sera envoyé</h3><pre class="msg">${E(waCR(e, m)).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/_([^_\n]+)_/g, '<i>$1</i>')}</pre><div class="acts">${btn('export', 'Télécharger en Word, PDF ou Excel', `data-k="fiche" data-e="${E(e)}"`)}${r.statut === 'termine' ? btn('statut', 'Rouvrir le CR', 'data-s="cours"') : btn('statut', 'Terminer sans envoyer', 'data-s="termine"')}${nx ? `<a class="btn" href="#cr-${E(nx)}">École suivante : ${E(ecole(nx).nom)}</a>` : ''}</div>`
    ][n - 1]();
    return `<p class="fil"><a href="#${x.dep}-saisies">‹ ${DEP[x.dep][0]}</a></p><div class="vh"><div><h1>${E(x.nom)}</h1><p class="mut">${E(mlist(x))} ${chip(e, m)}</p></div><div class="acts"><a class="btn" href="#freres-${E(e)}">Liste des frères${freres(e).length ? ` (${freres(e).length})` : ''}</a>${moisNav()}</div></div>
    <nav class="etapes" aria-label="Étapes du CR">${ETAPES.map((t, i) => `<button type="button" data-a="et" data-n="${i + 1}" class="${i < 5 && ok[i] ? 'ok' : ''}" ${n === i + 1 ? 'aria-current="step"' : ''}><i>${i < 5 && ok[i] ? '✓' : i + 1}</i>${t[0]}</button>`).join('')}</nav>
    <section class="card pas">${corps}</section>
    <div class="foot">${n > 1 ? btn('et', 'Précédent', `data-n="${n - 1}"`) : `<a class="btn" href="#${x.dep}-saisies">Retour à la liste</a>`}<span class="sv" id="sv"></span>${n < 6 ? btn('et', 'Suivant', `data-n="${n + 1}"`, 'pri gros') : btn('finenv', r.statut === 'termine' ? 'Envoyer le CR' : 'Terminer et envoyer', `data-e="${E(e)}"`, 'pri gros')}</div>
    <details class="plus"><summary>Autres options pour cette école</summary><p>Dirigeant principal (étudiant) : <b>${E([x.dir?.nom, x.dir?.classe, x.dir?.contact].filter(Boolean).join(', ') || 'à renseigner')}</b>. Quartier : <b>${E(x.quartier || 'à renseigner')}</b>.</p><div class="acts">${btn('ecole', 'Modifier l’école', `data-e="${E(e)}"`)}${btn('wa', 'Remplir à partir d’un message WhatsApp', `data-e="${E(e)}"`)}</div></details>`;
  },
  presences() {
    const t = tj(S.pd).includes(S.pt) ? S.pt : tj(S.pd)[0], pid = S.pd + '_' + t, p = D.presences[pid], m = S.pd.slice(0, 7), ids = toutes([m]);
    const tot = sum(suivies('', [m]).map(e => p?.n?.[e]));
    return head('Présences', 'Nombre de frères présents par école, à chaque réunion.', btn('export', 'Exporter les présences', 'data-k="pres"')) +
    `<div class="flt" style="align-items:center"><div class="mo" style="flex:1 1 320px;background:var(--navy)"><button type="button" data-a="meet" data-n="-1" aria-label="Réunion précédente">‹</button><span>${E(fdate(S.pd))}<br>${PT[t][1]} (${PT[t][2]})</span><button type="button" data-a="meet" data-n="1" aria-label="Réunion suivante">›</button></div><label class="f"><span>Aller à une date</span><input class="in" type="date" id="pdate" value="${S.pd}"></label></div>
    ${tj(S.pd).length > 1 ? `<div class="seg" role="group" aria-label="Réunion du jour" style="margin-bottom:14px">${tj(S.pd).map(q => `<button type="button" data-a="set" data-k="pt" data-v="${q}" aria-pressed="${q === t}">${PT[q][1]}</button>`).join('')}</div>` : ''}
    <p class="note">Laissez vide si l’effectif n’a pas été relevé : la réunion ne comptera pas dans la moyenne. Écrivez 0 si personne n’était présent. <b>Total : <span id="ptot">${aff(tot)}</span></b></p>
    ${Object.keys(DEP).map(k => { const i = ids.filter(e => ecole(e).dep === k); return i.length ? `<section class="sec"><h2>${DEP[k][0]}</h2>${i.map(e => `<div class="pr"><label for="pn-${E(e)}"><b>${E(ecole(e).nom)}</b></label><input class="in num" inputmode="numeric" id="pn-${E(e)}" data-p="${E(e)}" value="${E(p?.n?.[e] ?? '')}"><span class="sm mut">Moyenne du mois <b class="num" data-pm="${E(e)}">${aff(r1(moy(e, t, [m])))}</b></span></div>`).join('')}</section>` : ''; }).join('')}`;
  },
  bilans() {
    const b = bilan(), sel = (id, l, o, v) => `<label class="f"><span>${l}</span><select class="in" id="${id}">${o.map(([k, t]) => `<option value="${E(k)}" ${k === v ? 'selected' : ''}>${E(t)}</option>`).join('')}</select></label>`;
    const ks = (b.cols || []).map(c => c[0]), bk = ks.includes(S.tri) ? S.tri : ks.includes('effFin') ? 'effFin' : ks[0], vals = b.texte ? [] : b.rows.map(r => [r.nom, r.a[bk], r.dep]), mx = Math.max(1, ...vals.map(v => Math.abs(v[1] || 0)));
    return head('Trier les bilans', b.sous, btn('export', 'Word, PDF, Excel', 'data-k="bilan"') + btn('wabilan', 'Envoyer le bilan vers…')) +
    barre(b.per) + `
    <div class="flt">${sel('f-rub', 'Rubrique', [['tout', 'Toutes les rubriques'], ...Object.entries(RUB).map(([k, r]) => [k, r[0]]), ['livres', 'Titres des livres distribués'], ['tem', 'Témoignages'], ['plan', 'Plans de conquête']], S.rub)}${sel('f-ec', 'École', [['', 'Toutes les écoles'], ...suivies(S.dep, b.months).map(e => [e, ecole(e).nom])], S.ec)}${sel('f-grp', 'Une ligne par', [['ecole', 'École'], ['dep', 'Département'], ['mois', 'Mois'], ['trim', 'Trimestre']], S.grp)}</div>
    ${b.texte ? (b.rows.length ? `<div class="scroll"><table><thead><tr>${b.tete.map(t => `<th class="l">${t}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td class="l">${E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="empty">Rien de saisi dans cette rubrique pour la période.</p>') :
    figs(b.ids, b.months) + `<section class="sec"><h2>${E(b.cols.find(c => c[0] === bk)[1])}</h2>${vals.some(v => v[1] != null) ? vals.map(([n, v, d]) => `<div class="hb" style="--c:var(--${d || 'conq'})"><span>${E(n)}</span>${v ? `<i style="width:${Math.abs(v) / mx * 100}%"></i>` : '<span></span>'}<b class="num">${fv(bk, v)}</b></div>`).join('') : '<p class="empty">Aucun chiffre saisi pour cette période.</p>'}</section>
    <p class="mut sm" style="margin-bottom:6px">Touchez un titre de colonne pour trier et changer le graphique.</p><div class="scroll"><table><thead><tr><th><button type="button" data-a="sort" data-k="" aria-pressed="${!S.tri}">${b.lib}</button></th>${b.cols.map(([k, l]) => `<th><button type="button" data-a="sort" data-k="${k}" aria-pressed="${S.tri === k}">${l}${S.tri === k ? (S.dir < 0 ? ' ↓' : ' ↑') : ''}</button></th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr><td>${E(r.nom)}</td>${b.cols.map(([k]) => `<td>${fv(k, r.a[k])}</td>`).join('')}</tr>`).join('')}<tr class="tot"><td>${b.totl}</td>${b.cols.map(([k]) => `<td>${fv(k, b.tot[k])}</td>`).join('')}</tr></tbody></table></div>`}`;
  },
  ecoles() {
    const all = Object.entries(D.ecoles).filter(([, x]) => !x.supprime), q = norm(S.q), ok = ([, x]) => !q || norm([x.nom, x.officiel, mlist(x), x.quartier].join(' ')).includes(q), del = Object.entries(D.ecoles).filter(([, x]) => x.supprime);
    const r = ([i, x]) => `<button type="button" class="row" data-a="ecole" data-e="${E(i)}"><span><b>${E(x.nom)}</b><small>${E([x.officiel !== x.nom && x.officiel, x.quartier].filter(Boolean).join(', '))}</small></span><span class="sm">${x.suivi ? E(mlist(x)) : ''}</span><span class="chip">${x.suivi ? 'Modifier' : 'Attribuer'}</span></button>`;
    return head('Base des écoles', `${all.length} écoles, dont ${all.filter(z => z[1].suivi).length} suivies.`, btn('export', 'Word, PDF, Excel', 'data-k="base"') + btn('ecole', 'Nouvelle école dans la base', '', 'pri')) + `<label class="f" style="margin-bottom:18px"><span>Rechercher une école, un missionnaire, un quartier</span><input class="in" type="search" id="f-q" value="${E(S.q)}"></label>` +
    Object.keys(DEP).map(k => { const a = all.filter(z => z[1].dep === k && ok(z)).sort((a, b) => byName(a[0], b[0])), s = a.filter(z => z[1].suivi), n = a.filter(z => !z[1].suivi); return `<section class="sec"><h2>${DEP[k][0]}</h2>${s.map(r).join('') || '<p class="mut">Aucune école suivie.</p>'}${n.length ? `<details open><summary style="padding:12px 4px;min-height:44px;cursor:pointer;font-weight:600">${n.length} ${n.length > 1 ? 'écoles' : 'école'} à conquérir, sans CR demandé</summary>${n.map(r).join('')}</details>` : ''}</section>`; }).join('') +
    (del.length ? `<section class="sec"><h2>Écoles supprimées</h2>${del.map(([i, x]) => `<div class="row"><span><b>${E(x.nom)}</b></span><span></span>${btn('restore', 'Rétablir', `data-e="${E(i)}"`)}</div>`).join('')}</section>` : '');
  }
};

const barre = per => `<div class="flt" style="align-items:end"><div class="seg" role="group" aria-label="Période">${[['mois', 'Mois'], ['trim', 'Trimestre'], ['an', 'Année']].map(([k, l]) => `<button type="button" data-a="set" data-k="per" data-v="${k}" aria-pressed="${S.per === k}">${l}</button>`).join('')}</div><div class="mo" style="background:var(--navy);flex:1 1 280px"><button type="button" data-a="per" data-n="-1" aria-label="Période précédente">‹</button><span>${per}</span><button type="button" data-a="per" data-n="1" aria-label="Période suivante">›</button></div></div>`;
const choix = (id, l, o, v) => `<label class="f"><span>${l}</span><select class="in" id="${id}">${o.map(([k, t]) => `<option value="${E(k)}" ${k === v ? 'selected' : ''}>${E(t)}</option>`).join('')}</select></label>`;

/* ---------- CR global : somme des trois départements ---------- */
const LIG = ['eff', 'pres', 'act', 'fruit', 'dist', 'pri', 'jeune'];
const NG = GL.length;
function globalData() { const [months, per] = periode(), deps = GL, col = [...deps.map(k => agg(suivies(k, months), months)), agg(suivies('', months), months)]; return { months, per, ids: suivies('', months), col }; }
V.global = () => {
  const g = globalData(), n = g.ids.reduce((a, e) => a + g.months.filter(m => statut(e, m) === 't').length, 0);
  return head('CR global', `Somme de toutes les écoles suivies. ${g.per} : ${n} CR terminés.`, btn('export', 'Word, PDF, Excel', 'data-k="global"') + btn('waglobal', 'Envoyer le CR global vers…', '', 'pri')) + barre(g.per) + (S.per === 'mois' ? frise(g.ids) : '') + figs(g.ids, g.months) +
    `<div class="acts" style="margin-bottom:22px"><a class="btn" href="#stats">Voir les graphiques</a>${S.per === 'mois' ? outils('') : ''}</div><h2>Toutes les rubriques</h2><div class="scroll"><table><thead><tr><th>Rubrique</th>${NG > 1 ? GL.map(k => `<th>${DEP[k][0]}</th>`).join('') : ''}<th style="color:var(--ink)">CR global</th></tr></thead><tbody>${LIG.map(r => `<tr class="cat"><td colspan="${NG > 1 ? NG + 2 : 2}">${RUB[r][0]}</td></tr>` + Object.entries(RUB[r][1]).map(([k, l]) => `<tr><td>${l}</td>${(NG > 1 ? g.col : [g.col[NG]]).map((c, i, z) => `<td${i === z.length - 1 ? ' style="font-weight:700"' : ''}>${fv(k, c[k])}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table></div>${sousCh(g.months)}<p class="mut sm" style="margin-bottom:14px">La variation ne compte que les écoles dont l’effectif de début et de fin est connu.</p>` + parMois(g.ids) + (S.per === 'mois' ? attendus(g.ids) : '');
};
const attendus = ids => { const z = ids.filter(e => statut(e, S.m) !== 't'); return `<section class="sec"><div class="ch"><h2>CR attendus en ${lm(S.m)}</h2>${z.length ? btn('relance', 'Envoyer une relance') : ''}</div>${z.map(e => rowE(e, S.m)).join('') || '<p class="empty">Tous les CR du mois sont terminés.</p>'}</section>`; };
/* sous-chambre de prière au CCK : chiffres de tout le groupe, gardés avec le mois */
const SC = [['vis', 'Nombre de visites dans la sous-chambre'], ['part', 'Nombre de participants dans la sous-chambre']], SCT = [['Temps mis en groupe', 'tg', 'vg'], ['Temps mis individuellement', 'ti', 'vi']];
const scv = (ms, k) => { const v = sum(ms.map(m => D.mois[m]?.sc?.[k] ?? null)); return v; };
function sousCh(ms) {
  const un = ms.length === 1, inp = (k, v) => un ? `<input class="in num" id="sc-${k}" data-sc="${k}" ${DUR.has(k) ? 'inputmode="text" placeholder="h:min"' : 'inputmode="numeric"'} aria-label="${k}" value="${E(DUR.has(k) ? hm(v) : v ?? '')}">` : fv(k, v);
  const tot = a => sum(a.map(k => scv(ms, k)));
  return `<section class="sec"><h2>Sous-chambre de prière au CCK</h2><p class="mut sm" style="margin-bottom:8px">Investissements de tout le groupe pour les grandes écoles${un ? ' : tout s’enregistre seul' : ', additionnés sur la période'}.</p><div class="scroll"><table class="sc"><thead><tr><th>Rubrique</th><th>Temps ou nombre</th><th>Volume</th></tr></thead><tbody>${SC.map(([k, l]) => `<tr><td>${l}</td><td>${inp(k, scv(ms, k))}</td><td></td></tr>`).join('')}${SCT.map(([l, t, v]) => `<tr><td>${l}</td><td>${inp(t, scv(ms, t))}</td><td>${inp(v, scv(ms, v))}</td></tr>`).join('')}<tr class="tot"><td>Totaux</td><td id="sc-tt">${fv('tg', tot(['tg', 'ti']))}</td><td id="sc-tv">${fv('vg', tot(['vg', 'vi']))}</td></tr></tbody></table></div></section>`;
}
const scBlocs = ms => [{ t: 'h', x: 'Sous-chambre de prière au CCK' }, tbl(['Rubrique', 'Temps ou nombre', 'Volume'], [...SC.map(([k, l]) => [l, vv(k, scv(ms, k)), '']), ...SCT.map(([l, t, v]) => [l, vv(t, scv(ms, t)), vv(v, scv(ms, v))]), ['Totaux', vv('tg', sum([scv(ms, 'tg'), scv(ms, 'ti')])), vv('vg', sum([scv(ms, 'vg'), scv(ms, 'vi')]))]], { total: true })];
const RC = ['effFin', 'vari', 'nouv', 'sorN', 'actC', 'actE', 'salN', 'salI', 'rep', 'bap', 'int', 'trait', 'livre', 'prT', 'procl', 'nuit', 'prdim'], RT = ['Effectif', 'Var.', 'Nouveaux', 'Sorties', 'Contactés', 'Engagés', 'Évang. salle', 'Invités', 'Repent.', 'Baptêmes', 'Intégr.', 'Traités', 'Livres', 'Temps prière', 'Proclam.', 'Moy. jeudi', 'Moy. dimanche'];
const ligne = (n, a) => [n, ...RC.map(k => vv(k, a[k]))];
function docGlobal() {
  const g = globalData(), cols = NG > 1 ? g.col : [g.col[NG]];
  return { fichier: 'CR_global_' + slug(g.per), parties: [{ nom: 'CR global', blocs: [{ t: 'titre', x: CONQ }, { t: 'titre', x: 'CR GLOBAL : ' + g.per.toUpperCase() }, ...LIG.flatMap(r => [{ t: 'h', x: RUB[r][0] }, tbl(['Rubrique', ...(NG > 1 ? GL.map(k => DEP[k][0]) : []), 'CR global'], Object.entries(RUB[r][1]).map(([k, l]) => [l, ...cols.map(c => vv(k, c[k]))]))]), ...scBlocs(g.months)] }, { nom: 'Par école', paysage: true, blocs: [{ t: 'titre', x: 'DÉTAIL PAR ÉCOLE : ' + g.per.toUpperCase() }, tbl(['École', ...RT], [...g.ids.map(e => ligne(ecole(e).nom, agg([e], g.months))), ligne('Total', g.col[NG])], { total: true })] }] };
}

/* ---------- Mois passés : saisie en tableau ---------- */
const SER = [['x.nouv', 'Nouveaux frères'], ['x.int', 'Âmes intégrées'], ['effFin', 'Effectif fin'], ...PTK.map(t => ['x.' + t, 'Moy. ' + PT[t][1].toLowerCase()]), ...['sorN', 'actC', 'actE', 'salN', 'salI'].map(k => ['x.' + k, LONG[k]]), ['x.rep', 'Repentances'], ['x.bap', 'Baptêmes'], ['x.trait', 'Traités'], ['x.livre', 'Livres'], ['x.prT', 'Temps de prière'], ['x.procl', 'Proclamations'], ['x.jp', 'Jours de jeûne partiel']];
const NOWM = NOW.slice(0, 7);
function serLignes() {
  const a = annee(S.m), ms = moisAnnee(a).filter(m => m < NOWM); if (!ms.includes(S.sm)) S.sm = ms.at(-1) || '';
  if (S.sv === 'mois') return { ms, rows: S.sm ? toutes([S.sm]).map(e => [e, S.sm, ecole(e).nom]) : [] };
  const ids = toutes(ms.length ? ms : [S.m]); if (!ids.includes(S.se)) S.se = ids[0] || ''; return { ms, ids, rows: S.se ? ms.map(m => [S.se, m, lm(m)]) : [] };
}
V.series = () => {
  const a = annee(S.m), { ms, ids, rows } = serLignes();
  const cel = (e, m, pa) => { const r = D.rapports[rid(e, m)], k = pa.replace('x.', ''), v = pa === 'effFin' ? r?.effFin : PTK.includes(k) ? r?.x?.[k] : full(e, m)[k], j = pa === 'effFin' ? null : PTK.includes(k) ? r1(mean(reunions(e, k, [m]))) : jsum(e, m)[k]; return PTK.includes(k) && j != null ? `<span class="num mut" title="Calculé à partir des présences saisies">${aff(j)}</span>` : `<input class="in num" ${DUR.has(k) ? 'inputmode="text" placeholder="h:min"' : 'inputmode="numeric"'} data-g="${E(e)}|${m}|${pa}" aria-label="${E(ecole(e).nom)}, ${lm(m)}, ${SER.find(x => x[0] === pa)[1]}" value="${E(DUR.has(k) ? hm(v) : v ?? '')}">`; };
  return head('Mois passés', 'Enregistrez en une fois les CR des mois déjà écoulés.', rows.length ? btn('serfin', 'Marquer ces CR terminés', '', 'pri') : '') +
    `<div class="flt" style="align-items:end"><div class="seg" role="group" aria-label="Mode de saisie">${[['ecole', 'Une école, plusieurs mois'], ['mois', 'Un mois, toutes les écoles']].map(([k, l]) => `<button type="button" data-a="set" data-k="sv" data-v="${k}" aria-pressed="${S.sv === k}">${l}</button>`).join('')}</div><div class="mo" style="background:var(--navy);flex:1 1 240px"><button type="button" data-a="serann" data-n="-1" aria-label="Année précédente">‹</button><span>Année ${a}-${a + 1}</span><button type="button" data-a="serann" data-n="1" aria-label="Année suivante">›</button></div>${S.sv === 'mois' ? (ms.length ? choix('f-sm', 'Mois', ms.map(m => [m, lm(m)]), S.sm) : '') : choix('f-se', 'École', ids.map(e => [e, ecole(e).nom]), S.se)}</div>
    ${rows.length ? `<p class="note">Écrivez les totaux de chaque mois : tout s’enregistre seul. Vous pouvez aussi coller un tableau copié d’Excel. Pour le reste de la fiche, touchez « Ouvrir ».</p><div class="scroll ser"><table><thead><tr><th>${S.sv === 'mois' ? 'École' : 'Mois'}</th>${SER.map(x => `<th>${x[1]}</th>`).join('')}<th>Fiche</th></tr></thead><tbody>${rows.map(([e, m, l]) => `<tr><td><b>${E(l)}</b><br>${chip(e, m)}</td>${SER.map(x => `<td>${cel(e, m, x[0])}</td>`).join('')}<td><button type="button" class="btn" data-a="fiche" data-e="${E(e)}" data-m="${m}">Ouvrir</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Aucun mois écoulé dans cette année scolaire. Revenez à l’année précédente avec la flèche.</p>'}`;
};

/* ---------- Liste des frères de chaque école (gardée dans la fiche de l'école) ---------- */
const FR = [['nom', 'Nom et prénoms'], ['classe', 'Classe'], ['tel', 'Téléphone'], ['faiseur', 'Faiseur de disciple'], ['assemblee', 'Assemblée'], ['dirAss', 'Dirigeant de l’assemblée'], ['telDirAss', 'Contact du dirigeant d’assemblée'], ['zone', 'Zone']];
const freres = e => Object.entries(ecole(e).freres || {}).filter(([, f]) => f?.nom).sort((a, b) => a[1].nom.localeCompare(b[1].nom, 'fr'));
const nbF = e => { const n = freres(e).length; return n ? `${aff(n)} ${n > 1 ? 'frères' : 'frère'}` : 'Liste vide'; };
const tousF = () => Object.keys(D.ecoles).filter(i => !ecole(i).supprime).flatMap(e => freres(e).map(([i, f]) => [e, i, f]));
const numF = v => { v = String(v ?? '').trim(); return /^[1-9]\d{8}$/.test(v) ? '0' + v : v; };
const cherche = (f, q) => norm(FR.map(([k]) => f[k] || '').join(' ')).includes(q) || (/\d{4}/.test(q) && FR.some(([k]) => String(f[k] || '').replace(/\D/g, '').includes(q.replace(/\D/g, ''))));
const ligneF = (e, i, f, ec) => `<button type="button" class="row" data-a="frere" data-e="${E(e)}" data-i="${E(i)}"><span><b>${E(f.nom)}</b><small>${E([ec && ecole(e).nom, f.classe, f.tel, f.assemblee && 'Assemblée ' + f.assemblee, f.zone && 'Zone ' + f.zone].filter(Boolean).join(', ') || 'À compléter')}</small>${f.faiseur ? `<small>Faiseur de disciple : ${E(f.faiseur)}</small>` : ''}</span><span class="sm mut">Modifier</span></button>`;
const rechF = l => `<label class="f" style="margin-bottom:18px"><span>${l}</span><input class="in" type="search" id="f-qf" value="${E(S.qf || '')}"></label>`;
V.freres = () => {
  const q = norm(S.qf || '');
  if (!S.fe) {
    const t = tousF(), res = q ? t.filter(x => cherche(x[2], q)) : [];
    return head('Listes des frères', `${aff(t.length)} ${t.length > 1 ? 'personnes inscrites' : 'personne inscrite'}, toutes écoles comprises.`, t.length ? btn('export', 'Word, PDF, Excel', 'data-k="freres"') : '') + rechF('Rechercher dans toutes les écoles : nom, téléphone, assemblée, zone…') +
      (q ? `<section class="sec"><h2>${res.length} ${res.length > 1 ? 'résultats' : 'résultat'}</h2>${res.slice(0, 100).map(x => ligneF(...x, 1)).join('') || '<p class="empty">Personne ne correspond à cette recherche.</p>'}</section>`
        : Object.keys(DEP).map(k => { const ids = Object.keys(D.ecoles).filter(i => ecole(i).dep === k && !ecole(i).supprime && (ecole(i).suivi || freres(i).length)).sort(byName); return ids.length ? `<section class="sec"><h2>${DEP[k][0]}</h2>${ids.map(i => `<a class="row rs" href="#freres-${E(i)}"><span><b>${E(ecole(i).nom)}</b><small>${E(mlist(ecole(i)))}</small></span><span class="chip ${freres(i).length ? 't' : ''}">${nbF(i)}</span><span class="go">Ouvrir</span></a>`).join('')}</section>` : ''; }).join(''));
  }
  const e = S.fe, x = ecole(e); if (!D.ecoles[e]) return '<p class="empty">École introuvable.</p>';
  const all = freres(e), tk = FR.some(z => z[0] === S.tf) ? S.tf : 'nom', l = all.filter(z => !q || cherche(z[1], q)).sort((a, b) => !a[1][tk] - !b[1][tk] || String(a[1][tk] || '').localeCompare(String(b[1][tk] || ''), 'fr', { numeric: true }));
  return `<p class="fil"><a href="#freres">‹ Listes des frères</a></p>` + head(`${E(x.nom)} : liste des frères`, all.length ? `${nbF(e)}.` : 'Aucun frère inscrit pour le moment.', btn('frere', 'Ajouter un frère', `data-e="${E(e)}"`, 'pri') + btn('colf', 'Coller une liste', `data-e="${E(e)}"`) + (all.length ? btn('export', 'Word, PDF, Excel', `data-k="freres" data-e="${E(e)}"`) : '') + `<a class="btn" href="#cr-${E(e)}">Voir le CR</a>`) +
    (all.length ? (all.length > 6 || q ? rechF('Rechercher dans cette liste') : '') + (l.length ? `<div class="lfc">${l.map(([i, f]) => ligneF(e, i, f)).join('')}</div><div class="scroll lft"><table><thead><tr>${FR.map(([k, t]) => `<th class="l"><button type="button" data-a="trif" data-k="${k}" aria-pressed="${tk === k}">${t}</button></th>`).join('')}</tr></thead><tbody>${l.map(([i, f]) => `<tr>${FR.map(([k]) => `<td class="l">${k === 'nom' ? `<button type="button" class="lien" data-a="frere" data-e="${E(e)}" data-i="${E(i)}">${E(f.nom)}</button>` : E(f[k] || '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="empty">Personne ne correspond à cette recherche.</p>')
      : '<p class="empty">Ajoutez les frères un par un, ou collez une liste déjà écrite dans Excel ou WhatsApp.</p>');
};
/* liste collée : avec une ligne de titres, les colonnes sont reconnues ; sinon on suit l'ordre de la fiche */
function lireFreres(txt) {
  const L = String(txt || '').split(/\r?\n/).map(l => l.replace(/[*_]/g, '').trimEnd()).filter(l => l.trim()); if (!L.length) return [];
  const sep = L.some(l => l.includes('\t')) ? '\t' : L.some(l => l.includes(';')) ? ';' : L.some(l => l.includes('|')) ? '|' : ',', R = L.map(l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, '')));
  const cle = h => { const n = norm(h); return /dirigeant/.test(n) ? /contact|tel|numero|cel/.test(n) ? 'telDirAss' : 'dirAss' : /faiseur|^fd$/.test(n) ? 'faiseur' : /assemblee/.test(n) ? 'assemblee' : /zone/.test(n) ? 'zone' : /classe|niveau/.test(n) ? 'classe' : /^(tel|contact|cel|whatsapp|portable|numero de)/.test(n) ? 'tel' : /^prenom/.test(n) ? 'prenom' : /^nom/.test(n) ? 'nom' : ''; };
  const t = R[0].map(cle); let cols = FR.map(x => x[0]), rows = R; const tit = t.includes('nom') && (t.filter(Boolean).length > 1 || R[0].length === 1);
  if (tit) { cols = t; rows = R.slice(1); } else if (R[0].length > 1 && R.every(r => /^\d{0,4}[.)]?$/.test(r[0]))) rows = R.map(r => r.slice(1));
  return rows.map(r => { const o = {}; cols.forEach((k, i) => { if (k && r[i]) o[k] = o[k] ? o[k] : r[i]; }); if (o.prenom) { o.nom = [o.nom, o.prenom].filter(Boolean).join(' '); delete o.prenom; } o.nom = (o.nom || '').replace(/^(\d{1,4}\s*[.)°-]|[-•])\s*/, '').trim(); for (const k of ['tel', 'telDirAss']) if (o[k]) o[k] = numF(o[k]); return o; }).filter(o => /\p{L}/u.test(o.nom));
}
function triColle(d) { const vus = new Set(freres(d.e).map(([, f]) => norm(f.nom) + '|' + norm(f.classe || ''))), neufs = [], deja = []; for (const f of lireFreres(d.txt)) { const k = norm(f.nom) + '|' + norm(f.classe || ''); (vus.has(k) ? deja : neufs).push(f); vus.add(k); } return { neufs, deja }; }
const apercu = d => { if (!(d.txt || '').trim()) return ''; const { neufs: n, deja } = triColle(d); return `<p class="note" style="margin-top:12px"><b>${n.length} ${n.length > 1 ? 'noms à ajouter' : 'nom à ajouter'}.</b>${deja.length ? ` ${deja.length} déjà dans la liste, non repris.` : ''}</p>${n.length ? `<div class="scroll"><table><thead><tr>${FR.map(x => `<th class="l">${x[1]}</th>`).join('')}</tr></thead><tbody>${n.slice(0, 5).map(f => `<tr>${FR.map(([k]) => `<td class="l">${E(f[k] || '–')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${n.length > 5 ? `<p class="mut sm">Les 5 premiers sont affichés. Vérifiez que chaque information est dans la bonne colonne.</p>` : ''}` : ''}`; };
function docFreres(e) {
  const ids = e ? [e] : Object.keys(DEP).flatMap(k => Object.keys(D.ecoles).filter(i => ecole(i).dep === k && !ecole(i).supprime && freres(i).length).sort(byName));
  return { paysage: true, fichier: e ? 'Freres_' + slug(ecole(e).nom) : 'Listes_des_freres', parties: ids.map(i => ({ nom: ecole(i).nom, blocs: [{ t: 'titre', x: 'LISTE DES FRÈRES : ' + ecole(i).nom.toUpperCase() }, { t: 'p', x: `Missionnaires : ${mlist(ecole(i))}. Nombre de frères inscrits : ${freres(i).length}.` }, tbl(FR.map(x => x[1]), freres(i).map(([, f]) => FR.map(([k]) => f[k] || '')), { gauche: true })] })) };
}

/* ---------- Statistiques ---------- */
const IND = { effFin: 'Effectif', nouv: 'Nouveaux frères arrivés', nuit: 'Présence moyenne à la nuit de prière', prdim: 'Présence moyenne à la prière du dimanche', sorN: 'Sorties d’évangélisation', actC: 'Étudiants contactés', actE: 'Étudiants engagés', salN: 'Évangélisations en salle', salI: 'Invités en salle', rep: 'Repentances détaillées', bap: 'Baptêmes', int: 'Intégrations', trait: 'Traités distribués', livre: 'Livres chrétiens distribués', prH: 'Temps de prière (en heures)', procl: 'Proclamations', marN: 'Marches de prière' };
const pct = (a, b) => a != null && b ? Math.round(a / b * 100) : null, pc = v => v == null ? '–' : v + ' %', G = k => `var(--g-${k})`;
function donut(titre, parts, sous) {
  parts = parts.filter(p => p.v > 0); const t = r1(sum(parts.map(p => p.v))); let acc = 0;
  return `<section class="card ch2"><h2>${titre}</h2><p class="mut sm">${sous}</p>${t ? `<div class="don"><svg viewBox="0 0 120 120" role="img" aria-label="${E(titre + ' : ' + parts.map(p => `${p.l} ${aff(r1(p.v))}`).join(', '))}"><g transform="rotate(-90 60 60)">${parts.map(p => { const w = p.v / t * 100, g = parts.length > 1 ? Math.min(.9, w / 2) : 0, o = acc; acc += w; return `<circle cx="60" cy="60" r="46" pathLength="100" fill="none" stroke="${p.c}" stroke-width="20" stroke-dasharray="${w - g} ${100 - w + g}" stroke-dashoffset="${-o}" data-tip="${E(`${p.l} : ${aff(r1(p.v))} (${pct(p.v, t)} %)`)}"/>`; }).join('')}</g><text x="60" y="67" text-anchor="middle">${aff(t)}</text></svg><ul>${parts.map(p => `<li><i style="background:${p.c}"></i><span>${E(p.l)}</span><b class="num">${aff(r1(p.v))}</b><em class="num">${pct(p.v, t)} %</em></li>`).join('')}</ul></div>` : '<p class="empty">Aucun chiffre sur cette période.</p>'}</section>`;
}
function statData() {
  const [months, per] = periode(), ids = S.ec ? [S.ec] : suivies(S.dep, months), yr = moisAnnee(annee(S.m)), A = Object.fromEntries(ids.map(e => [e, agg([e], months)]));
  const tab = Object.entries(IND).map(([k, l]) => { const v = ids.map(e => [e, A[e][k]]).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]); return [l, r1(sum(v.map(x => x[1]))), v.length, r1(mean(v.map(x => x[1]))), v.length ? v.at(-1)[1] : null, v.length ? v[0][1] : null, v.length ? ecole(v[0][0]).nom : '']; });
  const taux = [...Object.keys(DEP).filter(k => !S.dep && !S.ec ? GL.includes(k) : k === (S.dep || ecole(S.ec).dep)).map(k => [DEP[k][0], ids.filter(e => ecole(e).dep === k)]), ['Ensemble', ids]].filter((x, i, a) => a.length > 2 || i).map(([l, i]) => { const tx = (a, b) => { const z = i.filter(e => A[e][a] != null && A[e][b] != null); return pct(sum(z.map(e => A[e][a])), sum(z.map(e => A[e][b]))); }; return [l, tx('actE', 'actC'), tx('int', 'rep'), tx('nuit', 'effFin'), tx('prdim', 'effFin'), r1(mean(i.map(e => A[e].effFin).filter(v => v != null)))]; });
  return { months, per, ids, yr, A, tab, taux };
}
const TT = ['Taux', 'Engagés sur contactés', 'Intégrations sur repentances', 'Présence du jeudi sur effectif', 'Présence du dimanche sur effectif', 'Effectif par école'], TS = ['Rubrique', 'Total', 'Écoles renseignées', 'Moyenne par école', 'Plus bas', 'Plus haut', 'École en tête'];
V.stats = () => {
  const d = statData(), k = S.ind, all = agg(d.ids, d.months), prim = (S.ec ? ecole(S.ec).dep : S.dep) === 'primaire', tous = suivies(prim ? 'primaire' : '', d.months), ty = agg(tous, d.months), nom = IND[k];
  const st = { t: 0, e: 0, n: 0 }; for (const e of d.ids) for (const m of d.months.filter(m => m <= NOWM)) st[statut(e, m)]++;
  const part = S.ec || S.dep ? [{ l: S.ec ? ecole(S.ec).nom : DEP[S.dep][0], v: all[k], c: G(S.ec ? ecole(S.ec).dep : S.dep) }, { l: prim ? 'Autres écoles primaires' : 'Le reste', v: ty[k] != null ? ty[k] - (all[k] || 0) : null, c: 'var(--g-reste)' }] : GL.map(q => ({ l: DEP[q][0], v: agg(suivies(q, d.months), d.months)[k], c: G(q) }));
  const ev = d.yr.map(m => [m, agg(d.ids, [m])[k]]), mx = Math.max(1, ...ev.map(x => x[1] || 0)), dern = ev.findLast(x => x[1] != null)?.[0], haut = ev.find(x => x[1] === mx)?.[0];
  const cl = d.ids.map(e => [e, d.A[e][k]]).filter(x => x[1] != null).sort((a, b) => b[1] - a[1]), cm = Math.max(1, ...cl.map(x => x[1]));
  const tch = sum([all.salI, all.actC]), par = [['Touchés (contactés et invités)', tch], ['Engagés', all.actE], ['Repentances détaillées', all.rep], ['Intégrations', all.int], ['Baptêmes', all.bap]], pm = Math.max(1, ...par.map(x => x[1] || 0));
  const je = JK.map(q => [RUB.jeune[1][q], all[q]]), jm = Math.max(1, ...je.map(x => x[1] || 0)), heat = d.ids.map(e => [e, d.yr.map(m => agg([e], [m])[k])]), hm = Math.max(1, ...heat.flatMap(x => x[1]).map(v => v || 0)), hb = (l, v, m, c, t) => `<div class="hb" style="--c:${c}" data-tip="${E(`${l} : ${aff(v)}${t ? ' (' + t + ')' : ''}`)}"><span>${E(l)}</span>${v ? `<i style="width:${v / m * 100}%"></i>` : '<span></span>'}<b class="num">${aff(v)}${t ? `<small class="mut"> ${t}</small>` : ''}</b></div>`;
  const leg = a => `<p class="leg">${a.map(([l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</p>`, vide = '<p class="empty">Aucun chiffre sur cette période.</p>';
  return head('Graphiques', `${d.per}${S.ec ? ', ' + E(ecole(S.ec).nom) : S.dep ? ', ' + DEP[S.dep][0] : ', toutes les écoles'}`, btn('export', 'Tableaux en Word, PDF, Excel', 'data-k="stats"')) + barre(d.per) +
  `<div class="flt">${choix('f-ind', 'Chiffre à étudier', Object.entries(IND), k)}${choix('f-ec', 'École', [['', 'Toutes les écoles'], ...suivies(S.dep, d.months).map(e => [e, ecole(e).nom])], S.ec)}</div>
  <div class="g3">${donut(nom, part, prim ? 'Écoles primaires, hors CR global' : S.ec || S.dep ? 'Part dans le CR global' : 'Répartition par département')}${donut('Résultats spirituels', [{ l: 'Repentances', v: all.rep, c: G('conq') }, { l: 'Baptêmes', v: all.bap, c: G('b') }, { l: 'Intégrations', v: all.int, c: 'var(--amb)' }], 'Repentances, baptêmes et intégrations')}${donut('État des CR', [{ l: 'Terminés', v: st.t, c: 'var(--ok)' }, { l: 'En cours', v: st.e, c: 'var(--amb)' }, { l: 'À faire', v: st.n, c: 'var(--g-reste)' }], 'Mois écoulés et mois en cours')}</div>
  <section class="card"><h2>${nom} : mois par mois</h2><p class="mut sm">Année ${annee(S.m)}-${annee(S.m) + 1}</p>${dern ? `<div class="cols">${ev.map(([m, v]) => `<div data-tip="${E(`${lm(m)} : ${aff(v)}`)}"><b class="num">${m === dern || m === haut ? aff(v) : ''}</b>${v != null ? `<i style="height:${v / mx * 100}%"></i>` : '<i class="z"></i>'}<span>${MC[+m.slice(5) - 1]}</span></div>`).join('')}</div>` : vide}</section>
  <div class="g2"><section class="card"><h2>Classement des écoles</h2><p class="mut sm">${nom}</p>${cl.length ? (S.dep || S.ec ? '' : leg(GL.map(q => [DEP[q][0], G(q)]))) + cl.map(([e, v]) => hb(ecole(e).nom, v, cm, G(ecole(e).dep))).join('') : vide}</section>
  <section class="card"><h2>Des personnes touchées aux baptisés</h2><p class="mut sm">Le pourcentage compare chaque étape aux personnes touchées.</p>${par.some(x => x[1]) ? par.map(([l, v], i) => hb(l, v, pm, G('conq'), i && v != null && tch ? pct(v, tch) + ' %' : '')).join('') : vide}<h2 style="margin:22px 0 4px!important">Jeûnes</h2>${je.some(x => x[1]) ? je.map(([l, v]) => hb(l, v, jm, G('conq'))).join('') : vide}</section></div>
  <section class="card"><h2>Présences à chaque réunion</h2><p class="mut sm">Total des frères présents</p>${leg(PTK.map((t, i) => [PT[t][1] + ' (' + PT[t][2] + ')', G(['conq', 'b'][i])]))}<div id="pres"></div></section>
  <section class="card"><h2>${nom} : chaque école, chaque mois</h2><p class="mut sm" style="margin-bottom:8px">Plus la case est foncée, plus le chiffre est élevé.</p><div class="scroll"><table class="heat"><thead><tr><th>École</th>${d.yr.map(m => `<th>${MC[+m.slice(5) - 1]}</th>`).join('')}</tr></thead><tbody>${heat.map(([e, v]) => `<tr><td>${E(ecole(e).nom)}</td>${v.map(x => `<td style="background:color-mix(in srgb,#f0b93a ${x ? Math.round(12 + x / hm * 60) : 0}%,transparent)">${x == null ? '' : aff(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  <section class="card"><h2>Tableau statistique</h2><div class="scroll"><table><thead><tr>${TS.map(t => `<th>${t}</th>`).join('')}</tr></thead><tbody>${d.tab.map(r => `<tr>${r.map((c, i) => `<td>${i && i < 6 ? aff(c) : E(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  <section class="card"><h2>Taux par catégorie</h2><p class="mut sm">Seules les écoles qui ont donné les deux chiffres sont comptées.</p><div class="scroll"><table><thead><tr>${TT.map((t, i) => `<th>${i ? t : 'Catégorie'}</th>`).join('')}</tr></thead><tbody>${d.taux.map(r => `<tr>${r.map((c, i) => `<td>${!i ? E(c) : i < 5 ? pc(c) : aff(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
};
function drawPres() {
  const el = $('pres'); if (!el) return; const { months, ids } = statData(), ps = Object.values(D.presences).filter(p => months.includes(p.mois)).map(p => ({ ...p, v: sum(ids.map(e => p.n?.[e])) })).filter(p => p.v != null).sort((a, b) => a.date < b.date ? -1 : 1);
  if (!ps.length) { el.innerHTML = '<p class="empty">Aucune présence saisie sur cette période.</p>'; return; }
  const W = Math.max(280, el.clientWidth), H = 240, L = 40, R = 16, B = 28, T = 14, t0 = +day(ps[0].date), t1 = +day(ps.at(-1).date), raw = Math.max(...ps.map(p => p.v), 1), pas = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(s => raw / s <= 4) || Math.ceil(raw / 4), mx = Math.ceil(raw / pas) * pas, x = p => t1 === t0 ? (L + W - R) / 2 : L + 8 + (+day(p.date) - t0) / (t1 - t0) * (W - L - R - 16), y = v => T + (1 - v / mx) * (H - T - B), dd = p => p.date.slice(8) + '/' + p.date.slice(5, 7);
  let last = -99; const ax = ps.filter(p => { if (x(p) - last < 52) return false; last = x(p); return true; });
  el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Présences à chaque réunion">${Array.from({ length: mx / pas + 1 }, (_, i) => `<path d="M${L} ${y(i * pas)}H${W - R}" stroke="var(--line)"/><text x="${L - 8}" y="${y(i * pas) + 5}" text-anchor="end">${aff(i * pas)}</text>`).join('')}${ax.map(p => `<text x="${x(p)}" y="${H - 6}" text-anchor="middle">${dd(p)}</text>`).join('')}${PTK.map((t, i) => [t, ['conq', 'b'][i]]).map(([t, c]) => { const a = ps.filter(p => p.type === t); return `<path d="${a.map((p, i) => (i ? 'L' : 'M') + x(p) + ' ' + y(p.v)).join('')}" fill="none" stroke="${G(c)}" stroke-width="2"/>${a.map(p => `<circle cx="${x(p)}" cy="${y(p.v)}" r="4.500" fill="${G(c)}" stroke="var(--card)" stroke-width="2"/><circle cx="${x(p)}" cy="${y(p.v)}" r="14" fill="transparent" data-tip="${E(`${fdate(p.date)} : ${aff(p.v)} présents`)}"/>`).join('')}`; }).join('')}</svg>`;
}
function docStats() {
  const d = statData(), s = S.ec ? ecole(S.ec).nom : S.dep ? DEP[S.dep][0] : 'Toutes les écoles', k = S.ind;
  return { paysage: true, fichier: 'Statistiques_' + slug(d.per + ' ' + s), parties: [{ nom: 'Statistiques', blocs: [{ t: 'titre', x: conq(S.ec ? ecole(S.ec).dep : S.dep) }, { t: 'titre', x: 'STATISTIQUES : ' + d.per.toUpperCase() }, { t: 'p', x: s }, tbl(TS, d.tab.map(r => r.map(vs))), { t: 'h', x: 'Taux par catégorie (en %, sauf la dernière colonne)' }, tbl(['Catégorie', ...TT.slice(1)], d.taux.map(r => r.map(vs)))] }, { nom: 'Évolution', blocs: [{ t: 'titre', x: `${IND[k]} : chaque école, chaque mois` }, tbl(['École', ...d.yr.map(m => MC[+m.slice(5) - 1])], [...d.ids.map(e => [ecole(e).nom, ...d.yr.map(m => vs(agg([e], [m])[k]))]), ['Total', ...d.yr.map(m => vs(agg(d.ids, [m])[k]))]], { total: true })] }] };
}

/* ---------- Bilans ---------- */
function periode() {
  const a = annee(S.m); if (S.per === 'mois') return [[S.m], lm(S.m)];
  if (S.per === 'trim') return [moisAnnee(a).filter(m => tri(m) === tri(S.m)), `${['1er', '2e', '3e'][tri(S.m) - 1]} trimestre ${a}-${a + 1}`];
  return [moisAnnee(a), `Année ${a}-${a + 1}`];
}
function bilan() {
  const [months, per] = periode(), ids = S.ec ? [S.ec] : suivies(S.dep, months), out = { months, per, ids };
  const done = ids.reduce((n, e) => n + months.filter(m => statut(e, m) === 't').length, 0), prov = ids.reduce((n, e) => n + months.filter(m => statut(e, m) === 'e').length, 0);
  out.sous = `${per}${S.ec ? ', ' + E(ecole(S.ec).nom) : S.dep ? ', ' + DEP[S.dep][0] : ''} : ${done} CR terminés${prov ? `, ${prov} en cours compris dans les chiffres` : ''}`;
  if (['tem', 'plan', 'livres'].includes(S.rub)) {
    out.texte = true; const mm = months.length > 1;
    if (S.rub === 'cr') { out.tete = ['Missionnaire', ...(mm ? ['Mois'] : []), ...CRK]; out.rows = missAll(ids, months); }
    else { out.tete = ['École', 'Mois', { tem: 'Témoignage', plan: 'Action prévue le mois suivant', livres: 'Titres des livres distribués' }[S.rub]]; out.rows = ids.flatMap(e => months.flatMap(m => [D.rapports[rid(e, m)]?.[S.rub] || []].flat().filter(Boolean).map(t => [ecole(e).nom, lm(m), t]))); }
    return out;
  }
  out.cols = S.rub === 'tout' ? ['eff', 'pres', 'act', 'fruit', 'dist', 'pri'].flatMap(r => Object.entries(RUB[r][1])).map(([k, l]) => [k, LONG[k] || l]) : Object.entries(RUB[S.rub][1]);
  if (S.grp === 'mois' || S.grp === 'trim') {
    /* une ligne par mois ou trimestre : on montre toute l'année scolaire quand la période est plus courte */
    const base = S.grp === 'trim' ? moisAnnee(annee(S.m)) : months.length === 1 ? moisAnnee(annee(S.m)) : months;
    const g = S.grp === 'mois' ? base.map(m => [lm(m), [m]]) : [1, 2, 3].map(t => [['1er', '2e', '3e'][t - 1] + ' trimestre', base.filter(m => tri(m) === t)]);
    out.lib = S.grp === 'mois' ? 'Mois' : 'Trimestre'; out.months = base; out.ids = S.ec ? ids : suivies(S.dep, base);
    out.rows = g.map(([nom, ms]) => ({ nom, a: agg(out.ids, ms) })).filter(r => S.grp === 'trim' || out.cols.some(([k]) => r.a[k] != null)); out.totl = base.length > 11 ? 'Année' : 'Période';
    if (months.length < base.length) { out.per = `Année ${annee(S.m)}-${annee(S.m) + 1}`; out.sous = out.per + (S.ec ? ', ' + E(ecole(S.ec).nom) : S.dep ? ', ' + DEP[S.dep][0] : '') + ' : évolution sur toute l’année'; }
  } else if (S.grp === 'dep') { out.lib = 'Département'; out.rows = Object.keys(DEP).map(k => [k, ids.filter(e => ecole(e).dep === k)]).filter(x => x[1].length).map(([k, i]) => ({ nom: DEP[k][0], dep: k, a: agg(i, months) })); out.totl = 'Total'; }
  else { out.lib = 'École'; out.rows = ids.map(e => ({ nom: ecole(e).nom, dep: ecole(e).dep, a: agg([e], months) })); out.totl = 'Total'; }
  if (S.tri && out.cols.some(c => c[0] === S.tri)) out.rows.sort((x, y) => { const a = x.a[S.tri], b = y.a[S.tri]; return a == null ? 1 : b == null ? -1 : (a - b) * S.dir; });
  out.tot = agg(out.ids, out.months); return out;
}

/* ---------- Documents à exporter ---------- */
const tbl = (tete, lignes, o = {}) => ({ t: 'table', tete, lignes, ...o });
const vs = v => v === null || v === undefined ? '' : v;
const vv = (k, v) => k === 'vari' && v > 0 ? '+' + v : DUR.has(k) ? hm(v) : vs(v);
function ficheBlocs(e, m) {
  const x = ecole(e), r = D.rapports[rid(e, m)] || {}, f = full(e, m), jr = actionsOf(e, m).reverse(), g = (k, l) => tbl([l, ...Object.values(RUB[k][1])], [['Total du mois', ...Object.keys(RUB[k][1]).map(c => vv(c, f[c]))]]);
  return [{ t: 'titre', x: 'COMPTE RENDU MENSUEL' }, { t: 'p', x: `ÉCOLE : ${x.nom}${x.officiel && x.officiel !== x.nom ? ' (' + x.officiel + ')' : ''}        MOIS : ${lm(m)}${statut(e, m) === 't' ? '' : ' (provisoire)'}` },
    { t: 'p', x: `Missionnaires : ${mlist(x)}\nDirigeant principal (étudiant) : ${[x.dir?.nom, x.dir?.classe, x.dir?.contact].filter(Boolean).join(', ') || 'non renseigné'}` },
    { t: 'h', x: '1. Suivi des effectifs' }, tbl(['Effectif du mois passé', 'Nouveaux frères arrivés', 'Nouvelles âmes intégrées', 'Effectif fin ' + lm(m), 'Variation'], [[vs(f.effAvant), vs(f.nouv), vs(f.int), vs(f.effFin), vv('vari', f.vari)]]),
    tbl(['Présences', ...PTK.map(t => PT[t][1])], [['Moyenne du mois', ...PTK.map(t => vs(r1(moy(e, t, [m]))))]]),
    { t: 'h', x: '2. Bilan des activités évangéliques' }, g('act', 'Activités'),
    { t: 'h', x: '3. Bilan des résultats spirituels' }, g('fruit', 'Résultats'),
    { t: 'h', x: '4. Distribution des traités et livres chrétiens' }, g('dist', 'Distribution'), ...(r.livres ? [{ t: 'p', x: 'Titre des livres distribués : ' + r.livres }] : []),
    { t: 'h', x: '5. Bilan des prières' }, g('pri', 'Prières'),
    { t: 'h', x: '6. Les jeûnes investis' }, tbl(Object.values(RUB.jeune[1]), [JK.map(k => vs(f[k]))]),
    { t: 'h', x: '7. Témoignages' }, { t: 'liste', x: (r.tem || []).filter(Boolean).length ? r.tem.filter(Boolean) : ['Aucun témoignage saisi'] },
    { t: 'h', x: '8. Plan de conquête du mois suivant' }, { t: 'liste', x: (r.plan || []).filter(Boolean).length ? r.plan.filter(Boolean) : ['Aucun plan saisi'] },
    ...(jr.length ? [{ t: 'h', x: 'Journal des actions' }, tbl(['Date', 'Action', 'Résultats'], jr.map(([, a]) => [a.mensuel ? 'Tout le mois' : a.date.split('-').reverse().join('/'), [TYPES[a.type]?.[0], nbTxt(a), a.titre, a.note].filter(Boolean).join('. '), (TYPES[a.type]?.[1] || []).filter(k => a.v?.[k] != null).map(k => `${lab(k)} : ${a.v[k]}`).join(', ')]), { gauche: true })] : [])];
}
function docMois(dep) {
  const m = S.m, ids = suivies(dep), t = agg(ids, [m]), att = ids.filter(e => statut(e, m) !== 't');
  return { fichier: `CR_Grandes_Ecoles_${m}`, parties: [{ nom: 'Synthèse', paysage: true, blocs: [{ t: 'titre', x: conq(dep) }, { t: 'titre', x: `COMPTE RENDU MENSUEL : ${lm(m).toUpperCase()}` }, { t: 'p', x: `${ids.length - att.length} CR terminés sur ${ids.length}.${att.length ? ' Non terminés : ' + att.map(e => ecole(e).nom + (statut(e, m) === 'e' ? ' (chiffres provisoires)' : '')).join(', ') + '.' : ''}` },
    { t: 'h', x: 'Par école' }, tbl(['École', ...RT], [...ids.map(e => ligne(ecole(e).nom, agg([e], [m]))), ligne('Total', t)], { total: true }),
    { t: 'h', x: 'Jeûnes investis' }, tbl(['École', ...Object.values(RUB.jeune[1])], [...ids.map(e => [ecole(e).nom, ...JK.map(k => vs(full(e, m)[k]))]), ['Total', ...JK.map(k => vs(t[k]))]], { total: true }),
    ...(ids.some(e => D.rapports[rid(e, m)]?.livres) ? [{ t: 'h', x: 'Titres des livres distribués' }, tbl(['École', 'Livres'], ids.filter(e => D.rapports[rid(e, m)]?.livres).map(e => [ecole(e).nom, D.rapports[rid(e, m)].livres]), { gauche: true })] : []), ...scBlocs([m])] }, ...ids.filter(e => aData(e, m)).map(e => ({ nom: ecole(e).nom, blocs: ficheBlocs(e, m) }))] };
}
function docBase() {
  const c = a => a.filter(Boolean).join(', ');
  return { paysage: true, fichier: 'Base_des_ecoles', parties: [{ nom: 'Écoles', blocs: [{ t: 'titre', x: CONQ }, { t: 'titre', x: 'BASE DES ÉCOLES' }, ...Object.keys(DEP).flatMap(k => [{ t: 'h', x: DEP[k][0] }, tbl(['École', 'Nom complet', 'Quartier', 'CR demandé', 'Missionnaires', 'Dirigeant principal (étudiant)', 'Classe et contact'], Object.keys(D.ecoles).filter(i => ecole(i).dep === k && !ecole(i).supprime).sort(byName).map(i => { const x = ecole(i); return [x.nom, x.officiel || '', x.quartier || '', x.suivi ? 'Oui' : 'Non', c((x.missionnaires || []).map(m => c([m.n, m.t]))), x.dir?.nom || '', c([x.dir?.classe, x.dir?.contact])]; }), { gauche: true })])] }] };
}
function docPres() {
  const m = S.pd.slice(0, 7), ds = Object.values(D.presences).filter(p => p.mois === m).sort((a, b) => a.date < b.date ? -1 : 1);
  const part = (t, n, dep = '') => { const ids = suivies(dep, [m]), d = ds.filter(p => p.type === t); return [{ t: 'h', x: n }, d.length ? tbl(['École', ...d.map(p => p.date.slice(8) + '/' + p.date.slice(5, 7)), 'Moyenne'], [...ids.map(e => [ecole(e).nom, ...d.map(p => vs(p.n?.[e])), vs(r1(moy(e, t, [m])))]), ['Total', ...d.map(p => vs(sum(ids.map(e => p.n?.[e])))), vs(agg(ids, [m])[t])]], { total: true }) : { t: 'p', x: 'Aucune présence saisie.' }]; };
  return { fichier: 'Presences_' + m, parties: [{ nom: 'Présences', blocs: [{ t: 'titre', x: `PRÉSENCES PAR ÉCOLE : ${lm(m).toUpperCase()}` }, ...PTK.flatMap(t => part(t, `${PT[t][1]} (${PT[t][2]})`))] }] };
}
function docBilan() {
  const b = bilan(), t = `BILAN : ${b.per.toUpperCase()}`, s = S.ec ? ecole(S.ec).nom : S.dep ? DEP[S.dep][0] : 'Toutes les écoles', rn = S.rub === 'tout' ? 'Toutes les rubriques' : RUB[S.rub]?.[0] || { tem: 'Témoignages', plan: 'Plans de conquête', livres: 'Titres des livres distribués' }[S.rub];
  return { paysage: true, fichier: 'Bilan_' + slug(b.per + ' ' + s), parties: [{ nom: 'Bilan', blocs: [{ t: 'titre', x: conq(S.ec ? ecole(S.ec).dep : S.dep) }, { t: 'titre', x: t }, { t: 'p', x: `${s}. ${rn}.` }, b.texte ? (b.rows.length ? tbl(b.tete, b.rows, { gauche: true }) : { t: 'p', x: 'Rien de saisi.' }) : tbl([b.lib, ...b.cols.map(c => c[1])], [...b.rows.map(r => [r.nom, ...b.cols.map(([k]) => vv(k, r.a[k]))]), [b.totl, ...b.cols.map(([k]) => vv(k, b.tot[k]))]], { total: true })] }] };
}

/* ---------- WhatsApp ---------- */
const TPL = m => [[`Effectif fin ${MOIS[+addM(m, -1).slice(5) - 1]}`, 'effAvant'], ['Nouveaux frères arrivés', 'nouv'], ['Nouvelles âmes intégrées', 'int'], [`Effectif fin ${MOIS[+m.slice(5) - 1]}`, 'effFin'], ...['sorN', 'actC', 'actE', 'salN', 'salI', 'rep', 'bap', 'trait', 'livre'].map(k => [LAB[k], k]), ['Titre des livres', 'livres'], ['Temps de prière', 'prT'], ...['procl', 'pcN', 'marN', 'marP'].map(k => [LAB[k], k]), ...JK.map(k => [k === 'jp' ? LAB.jp : 'Jeûnes ' + LAB[k], k]), ['Témoignage 1', 'tem0'], ['Témoignage 2', 'tem1'], ['Plan 1', 'plan0'], ['Plan 2', 'plan1'], ['Plan 3', 'plan2'], ['Plan 4', 'plan3']];
const TXT = /^(tem|plan)\d$|^livres$/;
function waFiche(e, m, vide) {
  const f = full(e, m), r = D.rapports[rid(e, m)] || {}, g = k => { const t = /^(tem|plan)(\d)$/.exec(k); return vide ? '' : t ? r[t[1]]?.[t[2]] || '' : k === 'livres' ? r.livres || '' : DUR.has(k) ? hm(f[k]) : vs(f[k]); };
  return [`*CR ${ecole(e).nom} - ${lm(m)}*`, ...TPL(m).map(([l, k]) => `${l} : ${g(k)}`)].join('\n');
}
function appliquer(e, m, r) {
  const j = jsum(e, m), old = D.rapports[rid(e, m)] || {}, p = { x: {} }, bas = []; for (const k in r.out) { if (k === 'crd' || k === 'note') continue; const t = /^(tem|plan)(\d)$/.exec(k), v = r.out[k]; if (k === 'livres') p.livres = v; else if (t) { p[t[1]] ||= Array.from({ length: t[1] === 'tem' ? 2 : 4 }, (_, i) => old[t[1]]?.[i] || ''); p[t[1]][t[2]] = v; } else if (k.startsWith('eff')) p[k] = v; else { const s = v - (j[k] || 0); if (s < 0) bas.push(k); p.x[k] = s > 0 || (s === 0 && j[k] == null) ? s : null; } }
    if (r.out.crd || r.out.note) p.crd = { ...r.out.crd, ...(r.out.note ? { note: r.out.note } : {}) };
    if (r.cr.length) { const l = crRows(e, m).map(({ repris, ...c }) => ({ ...c })); for (const c of r.cr) { const i = l.findIndex(x => norm(x.n) === norm(c.n)); if (i < 0) l.push(c); else l[i] = { ...l[i], ...c }; } p.cr = l.filter(x => x.n); }
  patchR(p, e, m); return bas;
}
function lireWa(txt, e, m) {
  const T = [...TPL(m), ['Effectif du mois passé', 'effAvant'], ['Effectif de fin de mois', 'effFin'], ['Intégrations', 'int']].map(([l, k]) => [norm(l), k]), out = {}, cr = []; let last = null, n = 0;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/[*_]/g, '').trim(); if (!line) continue;
    const h = /^CR (.+) - (.+)$/.exec(line); if (h && !line.includes('=')) { if (norm(h[1]) !== norm(ecole(e).nom) || norm(h[2]) !== norm(lm(m))) return { err: `Ce texte est le CR « ${h[1]} - ${h[2]} », pas celui de ${ecole(e).nom}, ${lm(m)}.` }; continue; }
    const i = line.indexOf(':'), lab = i > 0 ? norm(line.slice(0, i)) : '', val = line.slice(i + 1).trim(), t = T.find(x => x[0] === lab);
    if (t) { last = null; if (TXT.test(t[1])) { last = t[1]; if (val) { out[last] = val; n++; } } else { const v = PTK.includes(t[1]) ? (x => Number.isFinite(x) && x >= 0 ? x : null)(parseFloat(val.replace(',', '.'))) : pv(t[1], val); if (v !== null) { out[t[1]] = v; n++; } } }
    else if (lab.startsWith('cr ') && val.includes('=')) { const c = { n: line.slice(0, i).replace(/^CR\s+/i, '').trim() }; for (const part of val.split(';')) { const [k, ...v] = part.split('='), K = CRK.find(q => norm(q) === norm(k)); if (K && v.join('=').trim()) c[K] = v.join('=').trim(); } if (CRK.some(k => c[k])) { if (norm(c.n).startsWith('dirigeant')) { const { n: _, ...v } = c; out.crd = { ...out.crd, ...v }; } else cr.push(c); n++; } last = null; }
    else if (lab === 'remarque du dirigeant') { last = 'note'; if (val) { out.note = val; n++; } }
    else if (last) out[last] = (out[last] ? out[last] + '\n' : '') + line;
  }
  return { out, cr, n };
}
/* ---------- Réunions avec DT : réunions des étudiants avec DT (département à part, gardé parmi les actions, jamais dans les bilans des écoles) ---------- */
const ADO = ['Réunions avec DT', 'Réunion des étudiants avec DT'];
const reunionsA = () => Object.entries(D.actions).filter(([, a]) => a.type === 'ados' && !a.supprime).sort((a, b) => a[1].date < b[1].date ? 1 : a[1].date > b[1].date ? -1 : (b[1].num || 0) - (a[1].num || 0));
const totA = a => sum([num(a.ados), num(a.adultes)]);
const anneeTxt = () => `Année ${annee(S.m)}-${annee(S.m) + 1}`;
const dcourte = d => d.split('-').reverse().join('/');
/* période étudiée, à l'intérieur de l'année scolaire affichée */
function perA() {
  const a = annee(S.m), ms = moisAnnee(a), d0 = a + '-09-01', d9 = (a + 1) + '-08-31', dans = d => d && d >= d0 && d <= d9, p = S.ap || 'an';
  if (p === 'trim') { const t = +(S.at || tri(S.m)), l = ms.filter(m => tri(m) === t); return { p, t, d: l[0] + '-01', f: finMois(l.at(-1)), x: `${['1er', '2e', '3e'][t - 1]} trimestre ${a}-${a + 1}` }; }
  if (p === 'mois') { const m = ms.includes(S.am) ? S.am : S.m; return { p, m, d: m + '-01', f: finMois(m), x: lm(m) }; }
  if (p === 'dates') { let d = dans(S.ad1) ? S.ad1 : d0, f = dans(S.ad2) ? S.ad2 : NOW < d9 && NOW > d0 ? NOW : d9; if (d > f) [d, f] = [f, d]; return { p, d, f, x: `Du ${dcourte(d)} au ${dcourte(f)}` }; }
  return { p, d: d0, f: d9, x: anneeTxt() };
}
const reuP = () => { const q = perA(); return reunionsA().filter(([, a]) => a.date >= q.d && a.date <= q.f); };
const CATA = [['ados', 'Étudiants', 'var(--ados)'], ['adultes', 'Adultes', 'var(--g-reste)'], ['tot', 'Total des présents', 'var(--g-conq)']];
const valA = (a, k) => k === 'tot' ? totA(a) : a[k];
const bornes = (l, k) => { const v = l.map(([, a]) => valA(a, k)).filter(x => x != null); return v.length ? [Math.min(...v), Math.max(...v)] : [null, null]; };
const moisA = l => [...new Set(l.map(([, a]) => a.mois))].sort().map(m => [m, l.filter(([, a]) => a.mois === m)]);
const moyA = (l, k) => r1(mean(l.map(([, a]) => k === 'tot' ? totA(a) : a[k]).filter(v => v != null)));
V.ados = () => {
  const tout = reunionsA(), q = perA(), l = reuP(), a0 = annee(S.m), mx = Math.max(1, ...l.map(([, a]) => totA(a) || 0)), mm = Math.max(1, ...CATA.map(c => moyA(l, c[0]) || 0)), pm = moisA(l);
  const sel = q.p === 'trim' ? choix('a-t', 'Trimestre', [['1', '1er trimestre (septembre à décembre)'], ['2', '2e trimestre (janvier à mars)'], ['3', '3e trimestre (avril à août)']], String(q.t)) : q.p === 'mois' ? choix('a-m', 'Mois', moisAnnee(a0).map(m => [m, lm(m)]), q.m) : q.p === 'dates' ? ['1', '2'].map((n, i) => `<label class="f"><span>${i ? 'Au' : 'Du'}</span><input class="in" type="date" id="a-${n}" min="${a0}-09-01" max="${a0 + 1}-08-31" value="${i ? q.f : q.d}"></label>`).join('') : '';
  return `<p class="fil"><a href="#accueil">‹ Accueil</a></p>` + head(ADO[0], `${ADO[1]}. Bilan à part, non compté dans le CR global.`, btn('reua', 'Noter une réunion', '', 'pri') + (l.length ? btn('export', 'Word, PDF, Excel', 'data-k="ados"') + btn('waados', 'Envoyer le bilan vers…') : '')) +
    `<div class="fr"><button type="button" class="btn" data-a="serann" data-n="-1" aria-label="Année précédente">‹</button><b>${anneeTxt()}</b><button type="button" class="btn" data-a="serann" data-n="1" aria-label="Année suivante">›</button></div>` +
    (tout.length ? `<section class="card"><h2>Moyenne des présences</h2><div class="seg pera" role="group" aria-label="Période">${[['an', 'Toute l’année'], ['trim', 'Trimestre'], ['mois', 'Mois'], ['dates', 'Dates au choix']].map(([k, t]) => `<button type="button" data-a="set" data-k="ap" data-v="${k}" aria-pressed="${q.p === k}">${t}</button>`).join('')}</div>${sel ? `<div class="flt" style="margin:12px 0 0">${sel}</div>` : ''}
      <p class="pert"><b>${q.x}</b> : ${l.length ? `${l.length} ${l.length > 1 ? 'réunions' : 'réunion'}` : 'aucune réunion notée'}</p>
      ${l.length ? CATA.map(([k, t, c]) => { const v = moyA(l, k), [b, h] = bornes(l, k); return `<div class="hb moya" style="--c:${c}"><span>${t}</span>${v ? `<i style="width:${v / mm * 100}%"></i>` : '<span></span>'}<b class="num">${aff(v)}</b><small>${b == null ? 'Non renseigné' : l.length < 2 ? '' : b === h ? `Toujours ${aff(b)}` : `De ${aff(b)} à ${aff(h)} selon les jours`}</small></div>`; }).join('') + (pm.length > 1 ? `<h3 style="margin-top:20px">Moyenne mois par mois</h3><div class="scroll" style="margin:0"><table class="serre"><thead><tr><th>Mois</th><th>Réunions</th><th>Étudiants</th><th>Adultes</th><th>Total</th></tr></thead><tbody>${pm.map(([m, z]) => `<tr><td>${MC[+m.slice(5) - 1]} ${m.slice(0, 4)}</td><td>${z.length}</td>${CATA.map(([k]) => `<td>${aff(moyA(z, k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '') : ''}</section>
    ${l.length ? `<section class="sec"><h2>Réunions de la période</h2>${l.map(([i, a]) => `<button type="button" class="row reu" data-a="reua" data-id="${E(i)}"><span><b>Réunion N° ${E(a.num)}</b><small>${E(fdate(a.date))}</small>${a.sujets ? `<span class="suj">${E(a.sujets)}</span>` : ''}</span><span class="sm num">${aff(a.ados)} étudiants, ${aff(a.adultes)} adultes<b>Total ${aff(totA(a))}</b></span><span class="sm mut">Modifier</span></button>`).join('')}</section>` : ''}
    ${l.length > 1 ? `<section class="card"><h2>Présents à chaque réunion</h2><p class="leg"><span><i style="background:var(--ados)"></i>Étudiants</span><span><i style="background:var(--g-reste)"></i>Adultes</span></p>${[...l].reverse().map(([, a]) => `<div class="hb ad" data-tip="${E(`Réunion N° ${a.num}, ${dcourte(a.date)} : ${aff(a.ados)} étudiants, ${aff(a.adultes)} adultes`)}"><span>N° ${E(a.num)}, ${dcourte(a.date).slice(0, 5)}</span><span class="emp"><i style="width:${(a.ados || 0) / mx * 100}%;background:var(--ados)"></i><i style="width:${(a.adultes || 0) / mx * 100}%;background:var(--g-reste)"></i></span><b class="num">${aff(totA(a))}</b></div>`).join('')}</section>` : ''}`
      : '<p class="empty">Aucune réunion notée pour cette année. Touchez « Noter une réunion ».</p>');
};
const waReu = a => ['*CONQUÊTE DES GRANDES ÉCOLES*', `*${ADO[1].toUpperCase()}*`, '━━━━━━━━━━━━━━', `*Réunion N° :* ${a.num}`, `*Date :* ${fdate(a.date)}`, '', `• Étudiants : *${aff(a.ados)}*`, `• Adultes : *${aff(a.adultes)}*`, `• Total : *${aff(totA(a))}*`, ...(a.sujets ? ['', '*SUJETS TRAITÉS (résumé)*', a.sujets] : [])].join('\n');
function docAdos(id) {
  const l = id ? [[id, D.actions[id]]] : [...reuP()].reverse(), q = perA(), pm = moisA(l), T = [{ t: 'titre', x: CONQ }, { t: 'titre', x: ADO[1].toUpperCase() }];
  if (id) { const a = l[0][1]; return { fichier: `Reunion_DT_${a.num}_${a.date}`, parties: [{ nom: 'Réunion ' + a.num, blocs: [...T, { t: 'p', x: `Réunion N° ${a.num}\nDate : ${fdate(a.date)}` }, tbl(['Nombre d’étudiants', 'Nombre d’adultes', 'Total'], [[vs(a.ados), vs(a.adultes), vs(totA(a))]]), { t: 'h', x: 'Sujets traités (résumé)' }, { t: 'p', x: a.sujets || 'Non renseigné' }] }] }; }
  return { paysage: true, fichier: 'Reunions_DT_' + slug(q.x), parties: [{ nom: 'Réunions avec DT', blocs: [...T, { t: 'p', x: `${q.x}. Nombre de réunions : ${l.length}.` }, { t: 'h', x: 'Moyenne des présences par catégorie' }, tbl(['Catégorie', 'Moyenne', 'Plus bas', 'Plus haut'], CATA.map(([k, t]) => [t, vs(moyA(l, k)), ...bornes(l, k).map(vs)])), ...(pm.length > 1 ? [{ t: 'h', x: 'Moyenne mois par mois' }, tbl(['Mois', 'Réunions', 'Étudiants', 'Adultes', 'Total'], pm.map(([m, z]) => [lm(m), z.length, ...CATA.map(([k]) => vs(moyA(z, k)))]))] : []), { t: 'h', x: 'Détail des réunions' }, tbl(['Réunion N°', 'Date', 'Nombre d’étudiants', 'Nombre d’adultes', 'Total', 'Sujets traités (résumé)'], l.map(([, a]) => [a.num, dcourte(a.date), vs(a.ados), vs(a.adultes), vs(totA(a)), a.sujets || '']), { gauche: true, larg: [9, 11, 12, 11, 9, 48] })] }] };
}

/* ---------- Coller un CR : l'école et le mois sont reconnus dans la première ligne de chaque CR ---------- */
function lireColle(txt) {
  const out = []; let c = null;
  for (const l of String(txt || '').split(/\r?\n/)) { const h = /^\s*[*_]*\s*CR\s+(.+?)\s+[-–—]\s+(\S+\s+\d{4})\s*[*_]*\s*$/i.exec(l); if (h && !l.includes('=')) out.push(c = { ec: h[1].replace(/[*_]/g, '').trim(), mo: h[2], l: [] }); else c?.l.push(l); }
  return out.map(b => {
    const [mn, y] = b.mo.split(/\s+/), i = MOIS.findIndex(x => norm(x) === norm(mn)), q = norm(b.ec), e = Object.keys(D.ecoles).find(k => !ecole(k).supprime && [ecole(k).nom, ecole(k).officiel].some(z => z && norm(z) === q));
    if (!e) return { err: `L’école « ${b.ec} » n’est pas dans la base. Vérifiez son nom.` }; if (i < 0) return { err: `Le mois « ${b.mo} » n’est pas reconnu.` };
    const m = `${y}-${p2(i + 1)}`, r = lireWa(b.l.join('\n'), e, m); return r.n ? { e, m, r } : { err: `${ecole(e).nom}, ${lm(m)} : aucune information reconnue.` };
  });
}
/* ce qui va changer : ancienne et nouvelle valeur */
function ecarts({ e, m, r }) {
  const R = D.rapports[rid(e, m)] || {}, f = full(e, m), li = c => CRK.filter(k => c?.[k]).map(k => `${k} ${c[k]}`).join(', '), rows = [];
  for (const [l, k] of TPL(m)) if (r.out[k] !== undefined) { const t = /^(tem|plan)(\d)$/.exec(k), a = t ? R[t[1]]?.[t[2]] : k === 'livres' ? R.livres : f[k], h = v => DUR.has(k) ? hm(v) : v; rows.push([l, a || a === 0 ? h(a) : '', h(r.out[k])]); }
  for (const c of r.cr) rows.push([`CR ${c.n}`, li((R.cr || []).find(x => norm(x.n) === norm(c.n))), li(c)]); if (r.out.crd) rows.push(['CR du dirigeant de l’école', li(R.crd), li(r.out.crd)]); if (r.out.note) rows.push(['Remarque du dirigeant', R.crd?.note || '', r.out.note]);
  return rows;
}
V.coller = () => {
  const t = S.colT || '', l = t.trim() && S.colV ? lireColle(t) : [], bon = l.filter(x => !x.err);
  return head('Coller un CR', 'L’école et le mois sont reconnus tout seuls.') + `<p class="note">Envoyez la photo d’un CR à Claude : il vous rend un texte à coller ici. Vous pouvez aussi coller la réponse d’un missionnaire reçue par WhatsApp. Plusieurs CR à la suite sont acceptés.</p>
  <label class="f"><span>Texte du CR</span><textarea class="in" id="col-t" style="min-height:${l.length ? 120 : 240}px" placeholder="CR UIYA - Novembre 2026&#10;Effectif fin Novembre : 31&#10;Étudiants contactés : 40">${E(t)}</textarea></label>
  <div class="acts" style="margin:12px 0 24px">${btn('colpp', 'Coller le texte copié', '', l.length ? '' : 'pri')}${btn('collire', 'Lire le CR')}${t ? btn('colvide', 'Effacer') : ''}</div>
  ${S.colV && t.trim() && !l.length ? '<p class="note neg">Aucun CR reconnu. La première ligne doit être de la forme : CR UIYA - Novembre 2026.</p>' : ''}
  ${l.map(x => x.err ? `<p class="note neg">${E(x.err)}</p>` : `<section class="sec"><div class="ch"><h2>${E(ecole(x.e).nom)}, ${lm(x.m)}</h2>${chip(x.e, x.m)}</div>${alertes({ ...full(x.e, x.m), ...x.r.out }).map(a => `<p class="note"><b>À vérifier.</b> ${a}</p>`).join('')}<div class="scroll"><table class="col"><thead><tr><th>Rubrique</th><th class="l">Déjà dans l’application</th><th class="l">Sur ce CR</th></tr></thead><tbody>${ecarts(x).map(([a, b, c]) => `<tr><td>${E(a)}</td><td class="l mut">${E(b === '' ? '–' : typeof b === 'number' ? aff(b) : b)}</td><td class="l"><b${b !== '' && String(b) !== String(c) ? ' class="neg"' : ''}>${E(typeof c === 'number' ? aff(c) : c)}</b></td></tr>`).join('')}</tbody></table></div></section>`).join('')}
  ${bon.length ? `<div class="foot">${btn('colok', bon.length > 1 ? `Enregistrer ces ${bon.length} CR` : 'Enregistrer ce CR', '', 'pri gros')}<span class="sv">En rouge : remplace un chiffre ou un texte déjà saisi.</span></div>` : ''}`;
};

/* message mis en forme : seules les rubriques remplies apparaissent ; le dirigeant (étudiant) n'y figure pas */
function waCR(e, m) {
  const x = ecole(e), r = D.rapports[rid(e, m)] || {}, f = full(e, m), L = ['*CONQUÊTE DES GRANDES ÉCOLES*', '*COMPTE RENDU MENSUEL*', '━━━━━━━━━━━━━━', `*École :* ${x.nom}`, `*Mois :* ${lm(m)}${statut(e, m) === 't' ? '' : ' _(provisoire)_'}`, `*Missionnaires :* ${mlist(x)}`];
  let no = 0; const sec = (t, a) => { a = a.filter(Boolean); if (a.length) L.push('', `*${++no}. ${t}*`, ...a); }, li = (l, v, k) => v == null ? '' : `• ${l} : *${k && DUR.has(k) ? hm(v) : aff(v)}*`, t1 = s => String(s).trim().replace(/\s*\n\s*/g, ' '), ks = q => Object.entries(RUB[q][1]).map(([k, l]) => li(l, f[k], k));
  sec('EFFECTIFS', [li('Effectif fin ' + lm(addM(m, -1)), f.effAvant), li('Nouveaux frères arrivés', f.nouv), li('Nouvelles âmes intégrées', f.int), li('Effectif fin ' + lm(m), f.effFin), f.vari == null ? '' : `• Variation : *${sg(f.vari)}*`]);
  sec('PRÉSENCES (moyennes)', PTK.map(t => li(PT[t][1], r1(moy(e, t, [m])))));
  sec('ACTIVITÉS ÉVANGÉLIQUES', ks('act'));
  sec('RÉSULTATS SPIRITUELS', ks('fruit'));
  sec('TRAITÉS ET LIVRES CHRÉTIENS', [...ks('dist'), r.livres && `• Titre : _${t1(r.livres)}_`]);
  sec('PRIÈRES', ks('pri'));
  sec('JEÛNES', JK.map(k => f[k] ? li(LAB[k], f[k]) : ''));
  sec('TÉMOIGNAGES', (r.tem || []).filter(Boolean).map((t, i) => `${i + 1}. ${t1(t)}`));
  sec(`PLAN DE CONQUÊTE DE ${lm(addM(m, 1)).toUpperCase()}`, (r.plan || []).filter(Boolean).map(t => `• ${t1(t)}`));
  L.push('━━━━━━━━━━━━━━', '_Disciple de Jésus-Christ pour faire des disciples de Jésus-Christ dans les grandes écoles_'); return L.join('\n');
}
const tel = s => { let n = String(s || '').replace(/\D/g, '').replace(/^00/, ''); return n.length === 10 ? '225' + n : n.length > 10 ? n : ''; };
const envoyer = (titre, t, ms = []) => open('envoi', { titre, t, ms, num: '' });
function liens() {
  const d = S.modal.d, q = encodeURIComponent(d.t), n = tel(d.num);
  return `<div class="env"><a class="btn pri" target="_blank" rel="noopener" href="https://wa.me/?text=${q}">WhatsApp : choisir un contact ou un groupe</a><a class="btn" ${n ? `target="_blank" rel="noopener" href="https://wa.me/${n}?text=${q}"` : 'aria-disabled="true" style="opacity:.5"'}>WhatsApp : ${n ? '+' + n : 'numéro ci-dessus'}</a><a class="btn" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(' ')}&text=${q}">Telegram</a><a class="btn" target="_blank" rel="noopener" href="https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(d.titre)}&body=${encodeURIComponent(d.t.replace(/[*_]/g, ''))}">Gmail</a>${btn('copymsg', 'Copier le message')}</div>${q.length > 7000 ? '<p class="note" style="margin-top:10px">Ce message est long : WhatsApp pourrait le couper. Préférez « Copier le message », puis collez-le.</p>' : ''}`;
}
async function copier(t) { try { await navigator.clipboard.writeText(t); toast('Texte copié. Collez-le dans WhatsApp.'); } catch { S.modal = { k: 'texte', d: { t } }; showModal(); $('m-t').select(); } }

/* ---------- Fenêtres ---------- */
const fld = (p, l, v, o = '') => `<label class="f ${o.includes('wide') ? 'w' : ''}"><span>${l}</span><input class="in" id="m-${p.replace(/\W/g, '-')}" data-m="${p}" value="${E(v ?? '')}" ${o.replace('wide', '')}></label>`;
const champsMiss = d => d.missionnaires.map((x, i) => `<div style="display:grid;grid-template-columns:1fr 1fr 44px;gap:8px;margin:8px 0;align-items:end">${fld(`missionnaires.${i}.n`, 'Nom', x.n)}${fld(`missionnaires.${i}.t`, 'Contact', x.t, 'inputmode="tel"')}<button type="button" class="x" data-a="delmiss" data-i="${i}" aria-label="Retirer ce missionnaire">×</button></div>`).join('');
const dispo = k => Object.keys(D.ecoles).filter(i => ecole(i).dep === k && !ecole(i).suivi && !ecole(i).supprime).sort((a, b) => ecole(a).nom.localeCompare(ecole(b).nom, 'fr', { numeric: true }));
const M = {
  suivre(d) {
    const l = dispo(d.dep), autre = `<p style="margin-top:18px">${btn('ecole', 'L’école n’est pas dans la liste', `data-d="${d.dep}" data-s="1"`)}</p>`;
    if (!l.length) return ['Ajouter une école', `<p>Toutes les écoles de la base sont déjà dans « ${DEP[d.dep][0]} ».</p>${autre}`, ''];
    return ['Ajouter une école', `<label class="f"><span>Choisir l’école dans la base (${l.length} disponibles)</span><select class="in" id="m-id" data-m="id"><option value="">Choisir une école…</option>${l.map(i => `<option value="${E(i)}" ${d.id === i ? 'selected' : ''}>${E(ecole(i).nom)}</option>`).join('')}</select></label>
    <h3 style="margin-top:20px">Missionnaires qui rendent compte</h3>${champsMiss(d)}<p style="margin-top:8px">${btn('addmiss', 'Ajouter un missionnaire')}</p>${autre}`, btn('savesuivre', 'Ajouter cette école', '', 'pri')];
  },
  action(d) {
    const ids = d.dep ? suivies(d.dep) : toutes(); return [d.id ? 'Modifier l’action' : 'Noter une action', `<div class="grp"><label class="f w"><span>École</span><select class="in" id="m-ecole" data-m="ecole"><option value="">Choisir…</option>${ids.map(e => `<option value="${E(e)}" ${d.ecole === e ? 'selected' : ''}>${E(ecole(e).nom)}</option>`).join('')}</select></label><div class="f w"><span>Quand ?</span><div class="seg deuxb" role="group" aria-label="Période">${[['', 'Un jour'], ['o', 'Date oubliée'], ['m', 'Tout le mois']].map(([k, l]) => `<button type="button" data-a="quand" data-v="${k}" aria-pressed="${quandA(d) === k}">${l}</button>`).join('')}</div></div>
    ${quandA(d) ? `<label class="f w"><span>Mois</span><select class="in" id="m-mois" data-m="mois">${moisAnnee(subY).map(m => `<option value="${m}" ${d.mois === m ? 'selected' : ''}>${lm(m)}</option>`).join('')}</select>${d.oubli ? `<span class="calc">L’action sera datée du <b>${fdate(le30(d.mois))}</b>.</span>` : ''}</label>` : fld('date', 'Date', d.date, 'wide type="date"')}
    <label class="f w"><span>Type d’action</span><select class="in" id="m-type" data-m="type">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${d.type === k ? 'selected' : ''}>${t[0]}</option>`).join('')}</select></label>${(n => n ? `<p class="note w" style="margin:0">${n > 1 ? `${n} actions sont déjà notées` : 'Une action est déjà notée'} pour cette école en ${lm(d.mois)}. Ce que vous écrivez ici s’y ajoute : ne recomptez pas ce qui y est déjà.</p>` : '')(d.mensuel && d.ecole ? actionsOf(d.ecole, d.mois).filter(([i, a]) => i !== d.id && a.type === d.type).length : 0)}${fld('titre', 'Lieu ou thème (facultatif)', d.titre, 'wide')}
    ${d.mensuel && NBT[d.type] ? fld('nb', NBT[d.type][0], d.nb, 'inputmode="numeric"') : ''}    ${TYPES[d.type][1].map(k => fld('v.' + k, LAB[k], d.v?.[k], 'inputmode="numeric"')).join('')}<label class="f w"><span>Remarque (facultatif)</span><textarea class="in" id="m-note" data-m="note">${E(d.note || '')}</textarea></label></div>`, btn('saveaction', 'Enregistrer l’action', '', 'pri') + (d.id ? btn('delaction', d.sure ? 'Confirmer la suppression' : 'Supprimer', '', 'dan') : '')];
  },
  reua(d) {
    return [d.id ? `Réunion N° ${E(d.num)}` : 'Noter une réunion', `<p class="mut" style="margin-bottom:12px">${ADO[1]}</p><div class="grp">${fld('num', 'Réunion N°', d.num, 'inputmode="numeric"')}${fld('date', 'Date', d.date, 'type="date"')}${fld('ados', 'Nombre d’étudiants', d.ados, 'inputmode="numeric"')}${fld('adultes', 'Nombre d’adultes', d.adultes, 'inputmode="numeric"')}<p class="note w" style="margin:0">Total : <b class="num" id="ad-t" style="font-size:20px">${aff(totA(d))}</b></p><label class="f w"><span>Sujets traités (résumé)</span><textarea class="in" id="m-sujets" data-m="sujets" style="min-height:130px">${E(d.sujets || '')}</textarea></label></div>`,
      btn('savereua', 'Enregistrer', '', 'pri') + btn('savereua', 'Enregistrer et envoyer', 'data-env="1"') + (d.id ? btn('export', 'Word, PDF, Excel', `data-k="ados" data-id="${E(d.id)}"`) + btn('delreua', d.sure ? 'Confirmer la suppression' : 'Supprimer', '', 'dan') : '')];
  },
  frere(d) {
    const t = tousF().map(x => x[2]), dl = k => `<datalist id="l-${k}">${[...new Set(t.map(f => f[k]).filter(Boolean))].sort().map(v => `<option value="${E(v)}">`).join('')}</datalist>`, o = { nom: 'wide autocomplete="off"', tel: 'inputmode="tel"', telDirAss: 'inputmode="tel"' };
    return [`${d.i ? 'Modifier' : 'Ajouter'} un frère : ${E(ecole(d.e).nom)}`, `<div class="grp">${FR.map(([k, l]) => fld(k, l, d[k], o[k] || `list="l-${k}" autocomplete="off"`)).join('')}</div>${['classe', 'faiseur', 'assemblee', 'dirAss', 'zone'].map(dl).join('')}<p class="mut sm">Seul le nom est obligatoire. Si l’assemblée est déjà connue, son dirigeant, son contact et sa zone se remplissent seuls.</p>`, btn('savefrere', 'Enregistrer', '', 'pri') + (d.i ? btn('delfrere', d.sure ? 'Confirmer le retrait' : 'Retirer de la liste', '', 'dan') : btn('savefrere', 'Enregistrer et ajouter un autre', 'data-n="1"'))];
  },
  colf(d) { return ['Coller une liste : ' + E(ecole(d.e).nom), `<p class="mut" style="margin-bottom:12px">Copiez les lignes dans Excel ou WhatsApp, puis collez-les ici : une personne par ligne. Ordre des colonnes : ${FR.map(x => x[1].toLowerCase()).join(', ')}. Avec une ligne de titres, l’ordre est libre.</p><label class="f"><span>Liste à ajouter</span><textarea class="in" id="m-txt" data-m="txt" style="min-height:170px">${E(d.txt || '')}</textarea></label><div id="apf">${apercu(d)}</div>`, btn('savecolf', 'Ajouter ces personnes', '', 'pri')]; },
  ecole(d) {
    return [d.id ? 'Modifier l’école' : 'Nouvelle école', `<div class="grp">${fld('nom', 'Nom court', d.nom)}${fld('officiel', 'Nom complet', d.officiel)}<label class="f"><span>Groupe</span><select class="in" id="m-dep" data-m="dep">${Object.entries(DEP).map(([k, n]) => `<option value="${k}" ${d.dep === k ? 'selected' : ''}>${n[1]}</option>`).join('')}</select></label>${fld('quartier', 'Quartier', d.quartier)}</div>
    <h3>Missionnaires qui rendent compte</h3>${champsMiss(d)}<p style="margin:8px 0 18px">${btn('addmiss', 'Ajouter un missionnaire')}</p>
    <h3>Dirigeant principal (étudiant)</h3><div class="grp" style="margin-top:8px">${fld('dir.nom', 'Nom et prénoms', d.dir?.nom, 'wide')}${fld('dir.classe', 'Classe', d.dir?.classe)}${fld('dir.contact', 'Contact', d.dir?.contact, 'inputmode="tel"')}</div>${d.sure ? '<p class="note">L’école disparaîtra des listes. Ses anciens CR restent dans les bilans et vous pourrez la rétablir.</p>' : ''}`, btn('saveecole', 'Enregistrer l’école', '', 'pri') + (d.id && d.suivi ? btn('nesuit', 'Ne plus demander de CR') : '') + (d.id ? btn('delecole', d.sure ? 'Confirmer la suppression' : 'Supprimer l’école', '', 'dan') : '')];
  },
  export(d) { return ['Choisir le format', `<p style="margin-bottom:14px">${E({ mois: `Rapport de ${lm(S.m)} : synthèse, puis une fiche par école${d.d ? ' (' + DEP[d.d][0] + ')' : ''}.`, fiche: `Fiche de ${d.e && ecole(d.e).nom}, ${lm(S.m)}.`, pres: `Présences de ${lm(S.pd.slice(0, 7))}.`, global: 'CR global : le total de toutes les écoles, la sous-chambre de prière et le détail par école.', ados: d.id ? `CR de la réunion N° ${D.actions[d.id]?.num}.` : `Réunions avec DT : ${perA().x}. Moyennes par catégorie et détail des réunions.`, freres: d.e ? `Liste des frères de ${ecole(d.e).nom}.` : 'Les listes de toutes les écoles : une page ou une feuille par école.', base: 'Toutes les écoles, avec missionnaires, dirigeant principal et quartier.', stats: 'Les tableaux statistiques affichés. Les graphiques restent dans l’application.', bilan: 'Le bilan affiché, avec vos filtres et votre tri.' }[d.k])}</p><div class="fmt">${[['docx', 'Word'], ['pdf', 'PDF'], ['xlsx', 'Excel']].map(([f, l]) => btn('doexport', l, `data-f="${f}"`)).join('')}</div><p class="mut" id="xst" style="margin-top:12px" role="status"></p>`, '']; },
  apercu(d) { return ['Aperçu du fichier', `<div class="aph"><b>${E(d.n)}</b><button type="button" class="btn" data-a="agrandir" aria-pressed="false">Agrandir</button></div><div class="ap" id="ap" tabindex="0" aria-label="Contenu du fichier"><p class="mut">Ouverture de l’aperçu…</p></div>${d.f === 'docx' || d.f === 'xlsx' ? `<p class="mut sm">Contenu du fichier. Les coupures de page peuvent différer dans ${d.f === 'docx' ? 'Word' : 'Excel'}.</p>` : ''}`, btn('garder', 'Télécharger', '', 'pri') + (d.part ? btn('partager', 'Partager', '', 'pri') : '') + (d.x ? btn('autrefmt', 'Changer de format') : '')]; },
  wa(d) { return ['WhatsApp : ' + E(ecole(d.e).nom), `<p class="mut">Le missionnaire remplit la fiche vierge dans WhatsApp. Vous collez ensuite sa réponse ici.</p><div class="acts" style="margin:14px 0">${btn('wacopy', 'Envoyer la fiche vierge vers…', 'data-v="1"')}</div><label class="f"><span>Coller la réponse reçue</span><textarea class="in" id="m-txt" data-m="txt" style="min-height:180px">${E(d.txt || '')}</textarea></label>${d.err ? `<p class="note neg" style="margin-top:10px">${E(d.err)}</p>` : ''}`, btn('waread', 'Remplir le CR', '', 'pri')]; },
  envoi(d) { return ['Envoyer vers…', `<label class="f"><span>Message (vous pouvez le modifier avant l’envoi)</span><textarea class="in" id="m-t2" data-m="t" style="min-height:250px">${E(d.t)}</textarea></label><label class="f" style="margin:12px 0"><span>Envoyer à un numéro précis (facultatif)</span><input class="in" id="m-num" data-m="num" inputmode="tel" list="nums" placeholder="07 00 00 00 00" value="${E(d.num)}"><datalist id="nums">${d.ms.filter(x => x.t).map(x => `<option value="${E(x.t)}">${E(x.n)}</option>`).join('')}</datalist></label><div id="liens">${liens()}</div>`, '']; },
  mdate(d) { return ['Date du CR de ' + lm(S.m), `<div class="grp">${fld('date', 'À rendre le', d.date, 'type="date"')}</div>`, btn('savedate', 'Enregistrer', '', 'pri')]; },
  texte(d) { return ['Copier le texte', `<textarea class="in" readonly style="min-height:260px" id="m-t">${E(d.t)}</textarea>`, '']; }
};
let opener;
function showModal(keep) {
  const s = $('sheet'); if (!S.modal) { if (!s.hidden) { s.hidden = true; opener?.focus?.(); } return; }
  const [t, b, f] = M[S.modal.k](S.modal.d), p = $('pn'), y = p.scrollTop; p.classList.toggle('apn', S.modal.k === 'apercu'); if (s.hidden) opener = document.activeElement;
  p.innerHTML = `<div class="ch"><h2 id="mt">${t}</h2><button type="button" class="x" data-a="close" aria-label="Fermer">×</button></div>${b}${f ? `<div class="acts" style="margin-top:16px">${f}</div>` : ''}`; p.setAttribute('aria-labelledby', 'mt'); s.hidden = false; if (keep) p.scrollTop = y; else p.focus();
}
const open = (k, d) => { S.modal = { k, d }; showModal(); };
const close = () => { S.modal = null; showModal(); render(true); };

/* tout fichier passe par ici : on le voit d'abord, puis on choisit de le télécharger ou de le partager */
let FIC = null;
function apercevoir(fic, x) {
  FIC = { filename: fic.filename, data: fic.data }; const f = fic.filename.split('.').pop();
  open('apercu', { n: fic.filename, f, x, part: !!dl?.peut?.(FIC) }); return Exports.apercu($('ap'), { f, data: fic.data, doc: fic.doc });
}

/* ---------- Actions ---------- */
const idF = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const patchR = (patch, e = S.e, m = S.m) => put('rapports', rid(e, m), patch, { annee: annee(m), mois: m, ecole: e, statut: 'cours' });
const A = {
  menu() { $('shell').parentNode.classList.toggle('open'); }, retry() { flushAll(); if (!Object.keys(pend).length) toast('Tout est enregistré.'); },
  step(d) { S.m = addM(S.m, +d.n); subscribe(); render(true); }, per(d) { S.m = addM(S.m, +d.n * { mois: 1, trim: 1, an: 12 }[S.per]); if (S.per === 'trim') { const t = tri(addM(S.m, -d.n)); while (tri(S.m) === t) S.m = addM(S.m, +d.n); } subscribe(); render(true); },
  set(d) { S[d.k] = d.v; render(true); }, sort(d) { if (S.tri === d.k) S.dir *= -1; else { S.tri = d.k; S.dir = -1; } render(true); },
  et(d) { S.et = +d.n; render(true); scrollTo(0, 0); },
  finenv(d) { if (statut(d.e, S.m) !== 't') A.statut({ s: 'termine' }); A.envcr(d); },
  goto(d) { $(d.i)?.scrollIntoView({ block: 'center' }); $(d.i)?.querySelector('input,textarea')?.focus({ preventScroll: true }); },
  meet(d) { const n = +d.n, l = tj(S.pd), i = l.indexOf(S.pt); if (l[i + n]) { S.pt = l[i + n]; return render(true); } const x = day(S.pd); do x.setDate(x.getDate() + n); while (!jours.includes(x.getDay())); S.pd = iso(x); const q = tj(S.pd); S.pt = n > 0 ? q[0] : q.at(-1); S.m = S.pd.slice(0, 7); subscribe(); render(true); },
  close, mdate() { open('mdate', { date: limite(S.m) }); }, savedate() { put('mois', S.m, { date: S.modal.d.date || '' }); close(); },
  action(d) { if (d.id) { const a = D.actions[d.id]; return open('action', { ...structuredClone(a), id: d.id, v: { ...a.v } }); } const m = S.m === NOW.slice(0, 7) ? NOW : iso(new Date(+S.m.slice(0, 4), +S.m.slice(5), 0, 12)); open('action', { dep: d.d, ecole: d.e || '', date: S.m > NOW.slice(0, 7) ? NOW : m, mois: S.m, type: 'act', v: {} }); },
  quand(b) {
    const d = S.modal.d, av = quandA(d); if (!av && d.date && annee(d.date.slice(0, 7)) === subY) d.mois = d.date.slice(0, 7);
    d.mensuel = b.v === 'm'; d.oubli = b.v === 'o'; if (!b.v && av) d.date = d.mois === NOW.slice(0, 7) ? NOW : finMois(d.mois);
    showModal(true); document.querySelector('[data-a=quand][aria-pressed=true]')?.focus();
  },
  saveaction() {
    const d = S.modal.d, v = {}; if (!d.ecole) return toast('Choisissez l’école.'); const me = !!d.mensuel, ou = !me && !!d.oubli; if (me) { if (NBT[d.type] && !num(d.nb)) return toast(`Indiquez le ${NBT[d.type][0].toLowerCase()} du mois.`); } else if (!ou && !d.date) return toast('Indiquez la date.');
    for (const k of TYPES[d.type][1]) { const s = d.v[k]; if (s !== undefined && s !== '' && s !== null && num(s) === null) return toast('Écrivez des nombres entiers dans les résultats.'); v[k] = num(s); }
    if (['fruit', 'jeune', 'dist'].includes(d.type) && !Object.values(v).some(x => x)) return toast('Indiquez au moins un nombre.');
    const m = me || ou ? d.mois : d.date.slice(0, 7); if (annee(m) !== subY) return toast(`Cette date est hors de l’année scolaire ${subY}-${subY + 1} affichée.`);
    const all = Object.fromEntries([...FLOW].map(k => [k, v[k] ?? null]));
    put('actions', d.id || db.collection('actions').doc().id, { annee: annee(m), mois: m, ecole: d.ecole, date: me ? finMois(m) : ou ? le30(m) : d.date, mensuel: me, oubli: ou, nb: me && NBT[d.type] ? num(d.nb) : null, type: d.type, titre: (d.titre || '').trim(), note: (d.note || '').trim(), v: all });
    if (m !== S.m) toast(`Action ajoutée au bilan de ${lm(m)}.`); else toast('Action ajoutée au bilan du mois.'); close();
  },
  delaction() { const d = S.modal.d; if (!d.sure) { d.sure = true; return showModal(true); } put('actions', d.id, { supprime: true }); toast('Action supprimée du bilan.'); close(); },
  suivre(d) { open('suivre', { dep: d.d, id: '', missionnaires: [{ n: '', t: '' }] }); },
  savesuivre() {
    const d = S.modal.d, x = D.ecoles[d.id]; if (!x) return toast('Choisissez une école dans la liste.');
    const ms = d.missionnaires.map(z => ({ n: (z.n || '').trim(), t: (z.t || '').trim() })).filter(z => z.n);
    put('ecoles', d.id, { suivi: true, ...(ms.length ? { missionnaires: ms } : {}) }); toast(`${x.nom} est ajoutée. Vous pouvez remplir son CR.`); close();
  },
  nesuit() { const d = S.modal.d; put('ecoles', d.id, { suivi: false }); toast('Cette école reste dans la base, mais aucun CR ne lui est demandé.'); S.modal = null; showModal(); if (S.v === 'fiche') location.hash = d.dep + '-saisies'; else render(true); },
  ecole(d) { const x = d.e ? structuredClone(D.ecoles[d.e]) : { dep: d.d || 'conq', suivi: !!d.s }; open('ecole', { ...x, id: d.e, missionnaires: x.missionnaires?.length ? x.missionnaires : d.e && !x.suivi || !d.e ? [{ n: '', t: '' }] : [], dir: x.dir || {} }); },
  addmiss() { S.modal.d.missionnaires.push({ n: '', t: '' }); showModal(true); $(`m-missionnaires-${S.modal.d.missionnaires.length - 1}-n`)?.focus(); }, delmiss(d) { S.modal.d.missionnaires.splice(+d.i, 1); showModal(true); },
  saveecole() {
    const d = S.modal.d, nom = (d.nom || '').trim(); if (!nom) return toast('Donnez un nom à l’école.');
    if (Object.entries(D.ecoles).some(([i, x]) => i !== d.id && !x.supprime && norm(x.nom) === norm(nom))) return toast('Une école porte déjà ce nom.');
    if (d.eleves !== undefined && d.eleves !== '' && d.eleves !== null && num(d.eleves) === null) return toast('Le nombre d’élèves doit être un nombre entier.');
    let id = d.id, k = 2; if (!id) { id = slug(nom); while (D.ecoles[id]) id = slug(nom) + '-' + k++; }
    const ms = d.missionnaires.map(x => ({ n: (x.n || '').trim(), t: (x.t || '').trim() })).filter(x => x.n);
    put('ecoles', id, { nom, officiel: (d.officiel || '').trim(), dep: d.dep, quartier: (d.quartier || '').trim(), eleves: num(d.eleves), missionnaires: ms, suivi: !!d.suivi || ms.length > 0, dir: { nom: d.dir.nom || '', classe: d.dir.classe || '', contact: d.dir.contact || '' } }); toast('École enregistrée.'); close();
  },
  delecole() { const d = S.modal.d; if (!d.sure) { d.sure = true; return showModal(true); } put('ecoles', d.id, { supprime: true }); S.modal = null; showModal(); if (S.v === 'fiche') location.hash = 'ecoles'; else render(true); },
  restore(d) { put('ecoles', d.e, { supprime: false }); render(true); },
  trif(d) { S.tf = d.k; render(true); },
  frere(d) { open('frere', { ...(d.i ? ecole(d.e).freres?.[d.i] : {}), e: d.e, i: d.i || '' }); if (!d.i) $('m-nom')?.focus(); },
  savefrere(b) {
    const d = S.modal.d, v = Object.fromEntries(FR.map(([k]) => [k, String(d[k] ?? '').trim()])); if (!v.nom) return toast('Écrivez le nom et les prénoms.');
    if (freres(d.e).some(([i, f]) => i !== d.i && norm(f.nom) === norm(v.nom) && norm(f.classe || '') === norm(v.classe))) return toast('Cette personne est déjà dans la liste de cette école.');
    if (!isReady()) return toast('Données non chargées : rien n’a été enregistré. Réessayez dans un instant.');
    put('ecoles', d.e, { freres: { [d.i || idF()]: v } }); toast(`${v.nom} : enregistré.`); if (b.n) { render(true); A.frere({ e: d.e }); } else close();
  },
  delfrere() { const d = S.modal.d; if (!d.sure) { d.sure = true; return showModal(true); } put('ecoles', d.e, { freres: { [d.i]: null } }); toast('Personne retirée de la liste.'); close(); },
  colf(d) { open('colf', { e: d.e, txt: '' }); $('m-txt').focus(); },
  savecolf() {
    const d = S.modal.d, { neufs } = triColle(d); if (!neufs.length) return toast('Aucun nouveau nom à ajouter.'); if (!isReady()) return toast('Données non chargées : rien n’a été enregistré. Réessayez dans un instant.');
    put('ecoles', d.e, { freres: Object.fromEntries(neufs.map(f => [idF(), Object.fromEntries(FR.map(([k]) => [k, f[k] || '']))])) }); toast(`${neufs.length} ${neufs.length > 1 ? 'personnes ajoutées' : 'personne ajoutée'}.`); close();
  },
  addcr() { patchR({ cr: [...crRows(S.e, S.m).map(({ repris, ...c }) => c), { n: '' }] }); render(true); }, delcr(d) { patchR({ cr: crRows(S.e, S.m).map(({ repris, ...c }) => c).filter((_, i) => i !== +d.i) }); render(true); },
  statut(d) { const cr = crRows(S.e, S.m).map(({ repris, ...c }) => c); patchR({ statut: d.s, ...(cr.length ? { cr } : {}) }); const q = manque(S.e, S.m); toast(d.s === 'termine' ? q.length ? 'CR terminé. Il manque encore : ' + q.map(x => x[0].toLowerCase()).join(', ') + '.' : 'CR terminé et complet.' : 'CR rouvert.'); render(true); },
  relance(d) { const r = suivies(d.d).filter(e => statut(e, S.m) !== 't'); envoyer(`Relance CR ${lm(S.m)}`, `*CR de ${lm(S.m)}*\n${limite(S.m) ? `Date du CR : ${fdate(limite(S.m))}.\n` : ''}\nNous attendons encore les comptes rendus de :\n${r.map(e => `- ${ecole(e).nom} : ${mlist(ecole(e))}`).join('\n')}\n\nMerci de les transmettre dès que possible.`); },
  wa(d) { open('wa', { e: d.e }); }, wacopy() { const e = S.modal.d.e; envoyer(`Fiche à remplir : ${ecole(e).nom}`, waFiche(e, S.m, true), ecole(e).missionnaires || []); },
  envcr(d) { envoyer(`CR ${ecole(d.e).nom} - ${lm(S.m)}`, waCR(d.e, S.m), ecole(d.e).missionnaires || []); }, copymsg() { copier(S.modal.d.t); },
  waread() {
    const d = S.modal.d, r = lireWa(d.txt || '', d.e, S.m); if (r.err) { d.err = r.err; return showModal(true); } if (!r.n) { d.err = 'Aucune réponse reconnue. Gardez les intitulés de la fiche vierge, suivis de deux-points.'; return showModal(true); }
const bas = appliquer(d.e, S.m, r); toast(bas.length ? `CR rempli. ${bas.length} total(aux) reçus sont inférieurs au journal : le journal est gardé.` : `CR rempli : ${r.n} rubriques lues. Vérifiez avant de terminer.`); close();
  },
  reua(d) { if (d.id) return open('reua', { ...D.actions[d.id], id: d.id }); const l = reunionsA(), m = S.m === NOWM ? NOW : S.m > NOWM ? NOW : finMois(S.m); open('reua', { num: Math.max(0, ...l.map(([, a]) => a.num || 0)) + 1, date: annee(m.slice(0, 7)) === subY ? m : finMois(S.m), ados: '', adultes: '', sujets: '' }); },
  savereua(b) {
    const d = S.modal.d, n = num(d.num); if (!isReady()) return toast('Données non chargées : rien n’a été enregistré. Réessayez dans un instant.');
    if (!n) return toast('Indiquez le numéro de la réunion.'); if (!d.date) return toast('Indiquez la date.');
    for (const k of ['ados', 'adultes']) if (String(d[k] ?? '').trim() !== '' && num(d[k]) === null) return toast('Écrivez des nombres entiers.'); if (totA(d) === null) return toast('Indiquez le nombre d’étudiants ou d’adultes.');
    const m = d.date.slice(0, 7); if (annee(m) !== subY) return toast(`Cette date est hors de l’année scolaire ${subY}-${subY + 1} affichée. Changez d’abord d’année.`);
    if (reunionsA().some(([i, a]) => i !== d.id && a.num === n)) return toast(`La réunion N° ${n} existe déjà cette année. Changez le numéro.`);
    const o = { annee: annee(m), mois: m, ecole: '', type: 'ados', num: n, date: d.date, ados: num(d.ados), adultes: num(d.adultes), sujets: (d.sujets || '').trim() };
    put('actions', d.id || db.collection('actions').doc().id, o); const q = perA(); if (o.date < q.d || o.date > q.f) S.ap = 'an'; close(); toast('Réunion enregistrée.'); if (b.env) envoyer(`Réunion avec DT N° ${n}`, waReu(o));
  },
  delreua() { const d = S.modal.d; if (!d.sure) { d.sure = true; return showModal(true); } put('actions', d.id, { supprime: true }); toast('Réunion supprimée.'); close(); },
  waados() { const l = reuP(), q = perA(); envoyer('Bilan des réunions avec DT', ['*CONQUÊTE DES GRANDES ÉCOLES*', `*${ADO[1].toUpperCase()}*`, '━━━━━━━━━━━━━━', `*Période :* ${q.x}`, `*Réunions :* ${l.length}`, '', '*MOYENNE DES PRÉSENCES*', ...CATA.map(([k, t]) => `• ${t} : *${aff(moyA(l, k))}*`), ...[...l].reverse().flatMap(([, a]) => ['', `*Réunion N° ${a.num}* (${dcourte(a.date)}) : ${aff(a.ados)} étudiants, ${aff(a.adultes)} adultes, total *${aff(totA(a))}*`, ...(a.sujets ? [a.sujets] : [])])].join('\n')); },
  async colpp() { try { const t = await navigator.clipboard.readText(); if (!t.trim()) throw 0; S.colT = t; A.collire(); } catch { toast('Touchez longuement la case, puis choisissez « Coller ».'); $('col-t').focus(); } },
  collire() {
    S.colV = true; const l = lireColle(S.colT).filter(x => !x.err), an = [...new Set(l.map(x => annee(x.m)))]; if (an.length > 1) { S.colV = false; toast('Ces CR sont de deux années scolaires : collez-les en deux fois.'); return render(true); }
    if (l.length && an[0] !== annee(S.m)) { S.m = l[0].m; subscribe(); } render(true); if (l.length) document.querySelector('#app .sec')?.scrollIntoView({ block: 'start' });
  },
  colvide() { S.colT = ''; S.colV = false; render(true); $('col-t').focus(); },
  colok() {
    if (!isReady()) return toast('Données non chargées : rien n’a été enregistré. Réessayez dans un instant.');
    const l = lireColle(S.colT).filter(x => !x.err), bas = l.flatMap(x => appliquer(x.e, x.m, x.r).map(k => `${ecole(x.e).nom} : ${LONG[k] || k}`)); S.colT = ''; S.colV = false; S.m = l[0].m;
    toast(bas.length ? `Enregistré, sauf ces totaux, inférieurs aux actions déjà notées : ${bas.join(', ')}.` : l.length > 1 ? `${l.length} CR enregistrés.` : 'CR enregistré. Vérifiez, puis terminez.'); if (l.length === 1) { S.v = 'fiche'; S.e = l[0].e; S.et = 6; location.hash = 'cr-' + l[0].e; } else render(true);
  },
  wabilan() { const b = bilan(); envoyer(`Bilan ${b.per}`, `*Bilan : ${b.per}*\n${S.ec ? ecole(S.ec).nom : S.dep ? DEP[S.dep][0] : 'Toutes les écoles'}\n\n` + (b.texte ? b.rows.map(r => r.filter(Boolean).join(' : ')).join('\n') : b.cols.filter(([k]) => b.tot[k] != null).map(([k, l]) => `${l} : ${fv(k, b.tot[k])}`).join('\n'))); },
  export(d) { open('export', { ...d }); }, autrefmt() { open('export', S.modal.d.x); },
  agrandir(d, b) { const g = $('ap').classList.toggle('grand'); b.setAttribute('aria-pressed', g); b.textContent = g ? 'Réduire' : 'Agrandir'; },
  async garder(d, b) { b.disabled = true; try { await dl.save(FIC); toast('Fichier téléchargé : ' + FIC.filename); } catch (e) { toast(e?.code === 'declined' ? 'Téléchargement annulé.' : 'Le téléchargement n’a pas pu se faire. Réessayez.'); } b.disabled = false; },
  async partager() { try { await dl.partager(FIC); } catch (e) { if (e?.name !== 'AbortError') toast('Le partage direct n’est pas possible ici. Téléchargez le fichier, puis joignez-le à votre message.'); } },
  voir(d) { S.dep = d.d; S.ec = ''; S.grp = 'ecole'; location.hash = d.v; },
  mois(d) { S.m = d.m; subscribe(); render(true); },
  serann(d) { S.m = addM(S.m, 12 * +d.n); subscribe(); render(true); }, fiche(d) { S.m = d.m; location.hash = 'cr-' + d.e; },
  serfin() { const l = serLignes().rows.filter(([e, m]) => aData(e, m) && statut(e, m) !== 't'); l.forEach(([e, m]) => patchR({ statut: 'termine' }, e, m)); toast(l.length ? `${l.length} CR marqués terminés.` : 'Aucun CR commencé à terminer dans ce tableau.'); render(true); },
  waglobal() { const g = globalData(), t = g.col[NG], L = ['*CONQUÊTE DES GRANDES ÉCOLES*', '*CR GLOBAL*', '━━━━━━━━━━━━━━', `*Période :* ${g.per}`]; for (const r of LIG) { const a = Object.entries(RUB[r][1]).filter(([k]) => t[k] != null); if (a.length) L.push('', `*${RUB[r][0].toUpperCase()}*`, ...a.map(([k, l]) => `• ${l} : *${fv(k, t[k])}*`)); } const sc = [...SC.map(([k, l]) => [l, k]), ['Temps en groupe', 'tg'], ['Temps individuel', 'ti'], ['Volume en groupe', 'vg'], ['Volume individuel', 'vi']].filter(([, k]) => scv(g.months, k) != null); if (sc.length) L.push('', '*SOUS-CHAMBRE DE PRIÈRE AU CCK*', ...sc.map(([l, k]) => `• ${l} : *${fv(k, scv(g.months, k))}*`)); envoyer(`CR global ${g.per}`, L.join('\n')); },
  async doexport(d) {
    const x = S.modal.d, st = t => { if ($('xst')) $('xst').textContent = t; }, doc = x.k === 'mois' ? docMois(x.d) : x.k === 'fiche' ? { fichier: `CR_${slug(ecole(x.e).nom)}_${S.m}`, parties: [{ nom: ecole(x.e).nom, blocs: ficheBlocs(x.e, S.m) }] } : x.k === 'pres' ? docPres() : x.k === 'global' ? docGlobal() : x.k === 'base' ? docBase() : x.k === 'ados' ? docAdos(x.id) : x.k === 'freres' ? docFreres(x.e) : x.k === 'stats' ? docStats() : docBilan();
    if (!dl) return st('Le téléchargement n’est pas disponible ici. Ouvrez l’application dans claude.ai.');
    document.querySelectorAll('.fmt button').forEach(b => b.disabled = true); st('Préparation du fichier…');
    try { const data = await Exports[d.f](doc); if (S.modal?.d === x) return void apercevoir({ filename: `${doc.fichier}.${d.f}`, data, doc }, x); }
    catch { st('Le fichier n’a pas pu être créé. Vérifiez la connexion, puis réessayez.'); }
    document.querySelectorAll('.fmt button').forEach(b => b.disabled = false);
  }
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset, b); else if (ev.target.id === 'sheet') close(); if (ev.target.closest('.nav a')) document.body.classList.remove('open'); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && S.modal) close(); if (ev.key === 'Enter' && ev.target.matches('[data-g]')) { const td = ev.target.closest('td'); td.parentNode.nextElementSibling?.cells[td.cellIndex]?.querySelector('input')?.focus(); }
  if (ev.key === 'Enter' && ev.target.matches('[data-p]')) { const a = [...document.querySelectorAll('[data-p]')]; a[a.indexOf(ev.target) + 1]?.focus(); }
  if (ev.key === 'Tab' && S.modal) { const a = [...$('pn').querySelectorAll('button,input,select,textarea')].filter(x => !x.disabled), f = ev.shiftKey ? a[0] : a.at(-1); if (document.activeElement === f) { ev.preventDefault(); (ev.shiftKey ? a.at(-1) : a[0]).focus(); } } });
document.addEventListener('input', ev => {
  const t = ev.target, d = t.dataset;
  if (d.m) { const ks = d.m.split('.'), l = ks.pop(); let o = S.modal.d; for (const k of ks) o = o[k] ||= {}; o[l] = t.value; if (d.m === 'type' || (S.modal.k === 'action' && quandA(S.modal.d) && ['ecole', 'mois'].includes(d.m))) { showModal(true); $('m-' + d.m)?.focus(); } if (S.modal.k === 'envoi') $('liens').innerHTML = liens(); if (S.modal.k === 'reua') $('ad-t').textContent = aff(totA(S.modal.d)); if (S.modal.k === 'colf') $('apf').innerHTML = apercu(S.modal.d);
    if (S.modal.k === 'frere' && d.m === 'assemblee') { const c = norm(t.value), z = c && tousF().map(x => x[2]).find(f => norm(f.assemblee || '') === c && (f.dirAss || f.zone)), m = S.modal.d; for (const k of ['dirAss', 'telDirAss', 'zone']) if (!m[k] || m.auto?.[k] === m[k]) { m[k] = z?.[k] || ''; (m.auto ||= {})[k] = m[k]; $('m-' + k).value = m[k]; } }
    return; }
  const kk = d.tot || d.sc || d.g?.split('|')[2]?.replace('x.', ''), bad = (d.r || d.p || d.g || d.tot || d.sc) && t.value.trim() !== '' && pv(kk, t.value) === null; t.setAttribute('aria-invalid', bad); if (bad) return toast(DUR.has(kk) ? 'Écrivez une durée en heures et minutes, par exemple 15:43.' : 'Écrivez un nombre entier.');
  if (d.g || d.tot) { const [e, m, pa] = d.tot ? [S.e, S.m, 'x.' + d.tot] : d.g.split('|'), v = pv(kk, t.value), j = pa === 'effFin' || PTK.includes(pa.slice(2)) ? 0 : jsum(e, m)[pa.slice(2)] || 0; if (v !== null && v < j) return t.setAttribute('aria-invalid', true); patchR(nest(pa, v === null || (j && v === j) ? null : v - j), e, m); if (d.g) return; }
  if (d.tot) { /* déjà enregistré ci-dessus */ }
  else if (d.r) patchR(nest(d.r, num(t.value)));
  else if (d.s) patchR({ [d.s]: t.value });
  else if (d.sc) { put('mois', S.m, { sc: { [d.sc]: pv(d.sc, t.value) } }); const z = a => fv('tg', sum(a.map(k => scv([S.m], k)))); $('sc-tt').textContent = z(['tg', 'ti']); $('sc-tv').textContent = z(['vg', 'vi']); }
  else if (d.l) { const a = Array.from({ length: d.l === 'tem' ? 2 : 4 }, (_, i) => D.rapports[rid(S.e, S.m)]?.[d.l]?.[i] || ''); a[d.i] = t.value; patchR({ [d.l]: a }); }
  else if (d.d) patchR({ crd: { [d.d]: t.value } });
  else if (d.c) { const a = crRows(S.e, S.m).map(({ repris, ...c }) => ({ ...c })); a[d.i][d.c] = t.value; patchR({ cr: a }); }
  else if (d.p) { const m = S.pd.slice(0, 7), ty = tj(S.pd).includes(S.pt) ? S.pt : tj(S.pd)[0], pid = S.pd + '_' + ty; put('presences', pid, { n: { [d.p]: num(t.value) } }, { annee: annee(m), mois: m, date: S.pd, type: ty }); document.querySelectorAll('[data-pm]').forEach(x => x.textContent = aff(r1(moy(x.dataset.pm, ty, [m])))); $('ptot').textContent = aff(sum(suivies('', [m]).map(e => D.presences[pid]?.n?.[e]))); }
  else if (t.id === 'col-t') S.colT = t.value;
  else if (t.id === 'f-q' || t.id === 'f-qf') { S[t.id.slice(2)] = t.value; const p = t.selectionStart; render(true); const i = $(t.id); i.focus(); i.setSelectionRange(p, p); return; }
  if (d.r || d.tot) { const f = full(S.e, S.m), r = D.rapports[rid(S.e, S.m)] || {}; document.querySelectorAll('[data-t]').forEach(x => x.textContent = x.dataset.t === 'vari' ? sg(f.vari) : x.dataset.t === 'auto' ? (r.effFin == null && f.effFin != null ? 'Calculé : ' + aff(f.effFin) + '. Écrivez un autre chiffre pour le corriger.' : '') : aff(f[x.dataset.t])); if ($('i-fin') && r.effFin == null) $('i-fin').placeholder = f.effFin ?? ''; }
});
document.addEventListener('change', ev => {
  const z = ev.target; if (z.dataset.tot || z.dataset.g?.includes('|x.')) { const [e, m, pa] = z.dataset.tot ? [S.e, S.m, 'x.' + z.dataset.tot] : z.dataset.g.split('|'), k = pa.slice(2), j = jsum(e, m)[k]; if (j != null && (pv(k, z.value) ?? 0) < j) { if (z.value.trim()) toast(`Le journal compte déjà ${j}. Pour baisser ce chiffre, modifiez l’action notée.`); z.value = full(e, m)[k]; z.removeAttribute('aria-invalid'); } }
  const t = ev.target, k = { 'f-rub': 'rub', 'f-dep': 'dep', 'f-ec': 'ec', 'f-grp': 'grp', 'f-ind': 'ind', 'f-se': 'se', 'f-sm': 'sm', 'a-t': 'at', 'a-m': 'am', 'a-1': 'ad1', 'a-2': 'ad2' }[t.id];
  if (k) { S[k] = t.value; if (k === 'dep') S.ec = ''; render(true); $(t.id)?.focus(); }
  if (t.id === 'pdate' && t.value) { if (!jours.includes(day(t.value).getDay())) { toast('Choisissez un jeudi (nuit de prière) ou un dimanche (prière avec les étudiants).'); t.value = S.pd; return; } S.pd = t.value; S.pt = tj(S.pd)[0]; S.m = S.pd.slice(0, 7); subscribe(); render(true); }
});
document.addEventListener('paste', ev => { /* coller un tableau Excel dans la grille */
  const t = ev.target; if (!t.matches?.('[data-g]')) return; const x = ev.clipboardData.getData('text/plain'); if (!/[\t\n]/.test(x.trim())) return; ev.preventDefault();
  const td = t.closest('td'); let tr = td.parentNode; for (const l of x.replace(/\r/g, '').replace(/\n$/, '').split('\n')) { if (!tr) break; l.split('\t').forEach((v, i) => { const q = tr.cells[td.cellIndex + i]?.querySelector('[data-g]'); if (q && v.trim() !== '') { q.value = v.trim(); q.dispatchEvent(new Event('input', { bubbles: true })); } }); tr = tr.nextElementSibling; }
});
const tip = ev => { const q = ev.target.closest?.('[data-tip]'), b = $('tip'); b.hidden = !q; if (q) { b.textContent = q.dataset.tip; const w = b.offsetWidth; b.style.left = Math.max(8, Math.min(innerWidth - w - 8, ev.clientX - w / 2)) + 'px'; b.style.top = Math.max(8, ev.clientY - 46) + 'px'; } };
addEventListener('pointermove', tip); addEventListener('click', tip); addEventListener('scroll', () => $('tip').hidden = true, { passive: true });
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => S.v === 'stats' && drawPres(), 150); });
addEventListener('pointerdown', () => down = true, true); for (const x of ['pointerup', 'pointercancel']) addEventListener(x, () => { down = false; setTimeout(() => stale && render(), 60); }, true);
addEventListener('focusout', () => setTimeout(() => stale && render(), 300));
addEventListener('pagehide', flushAll); document.addEventListener('visibilitychange', () => document.hidden && flushAll());

/* ---------- Affichage ---------- */
function render(force) {
  const a = document.activeElement; if (!force && (down || ($('app').contains(a) && a.matches('input,textarea,select')))) { stale = true; return; } stale = false;
  $('mlab2').textContent = S.v === 'accueil' ? '' : lm(S.m); sync();
  const cur = S.v === 'fiche' ? ecole(S.e).dep : S.v, l = (h, t, c, n) => `<a href="#${h}" ${cur === h ? 'aria-current="page"' : ''}><i ${c ? `style="background:${{ conq: '#e0574a', ados: '#1a9e7c' }[h]}"` : ''}></i>${t}${n || ''}</a>`;
  $('nav').innerHTML = l('accueil', 'Accueil') + '<p>Départements</p>' + Object.keys(DEP).map(k => { return l(k, DEP[k][0], 1); }).join('') + l('ados', ADO[0], 1) + l('global', 'CR global') + '<p>Outils</p>' + l('coller', 'Coller un CR') + l('presences', 'Présences') + l('freres', 'Listes des frères') + l('series', 'Mois passés') + l('stats', 'Graphiques') + l('bilans', 'Trier les bilans') + l('ecoles', 'Base des écoles') + (window.CR_EXT ? CR_EXT.nav(l) : '');
  if (!isReady()) { $('app').innerHTML = `<h1>CR Grandes Écoles</h1><p class="note" style="margin-top:16px">${msg}</p>`; return; }
  const y = scrollY; $('app').innerHTML = S.v === 'fiche' ? D.ecoles[S.e] ? V.fiche(S.e) : '<p class="empty">École introuvable.</p>' : DEP[S.v] ? V.dep(S.v) : V[S.v](); scrollTo(0, y); sync(); if (S.v === 'stats') drawPres();
}
let msg = 'Chargement des comptes rendus…';
function route() { const h = location.hash.slice(1); S.qf = ''; if (h === 'freres' || h.startsWith('freres-')) { S.v = 'freres'; S.fe = h.slice(7); } else if (h.startsWith('cr-')) { const e = h.slice(3); if (S.v !== 'fiche' || S.e !== e) S.et = statut(e, S.m) === 't' ? 6 : S.et && S.e === e ? S.et : 1; S.v = 'fiche'; S.e = e; } else { const [d, u] = h.split('-'); S.sub = DEP[d] && ['saisies', 'bilans'].includes(u) ? u : ''; S.v = DEP[d] ? d : ['ados', 'coller', 'presences', 'bilans', 'ecoles', 'global', 'stats', 'series', ...(window.CR_EXT ? ['utilisateurs'] : [])].includes(h) ? h : 'accueil'; } render(true); scrollTo(0, 0); }

/* ---------- Connexion aux données ---------- */
function listen(col, q) {
  ready[col] = false;
  return q.onSnapshot(s => {
    RAW[col] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); D[col] = { ...RAW[col] };
    for (const p in pend) { const [c, i] = p.split('/'); if (c === col) D[col][i] = merge(D[col][i] || {}, pend[p]); }
    if (!s.metadata.fromCache) ready[col] = true; if (S.modal) stale = true; else render();
  }, () => { dead = true; msg = 'La connexion aux données est perdue. Rechargez la page.'; toast(msg); sync(); });
}
let fixes = false;
function subscribe() {
  const a = annee(S.m); if (!db || a === subY) return; flushAll(); unsub.forEach(f => f()); subY = a;
  for (const c of ['rapports', 'actions', 'presences']) { D[c] = {}; RAW[c] = {}; }
  unsub = ['rapports', 'actions', 'presences'].map(c => listen(c, db.collection(c).where('annee', '==', a).limit(1000)));
  if (!fixes) { fixes = true; listen('ecoles', db.collection('ecoles').limit(500)); listen('mois', db.collection('mois').limit(500)); }
}
async function start(st) {
  if (st?.S) S = { ...S, ...st.S }; S = { ...S, ...window.CR_EXT?.reprise?.() };
  if (!window.CR_EXT && window.claude?.use) { const n = document.createElement('p'); n.className = 'note essai'; n.innerHTML = '<b>Version d’essai dans Claude.</b> Ce qui est saisi ici ne va pas dans l’application en ligne. <a href="https://konanremis-crypto.github.io/cr-grandes-ecoles/" target="_blank" rel="noopener">Ouvrir l’application en ligne</a>'; $('app').before(n); }
  $('splash').hidden = !!S.in; $('enter').onclick = () => { S.in = true; $('splash').classList.add('out'); setTimeout(() => $('splash').hidden = true, 420); };
  addEventListener('hashchange', route); route(); if (S.modal) showModal();
  const t = setTimeout(() => { if (!isReady()) { msg = 'Les données ne répondent pas encore. Vérifiez votre connexion ; l’affichage se fera dès qu’elles arrivent.'; render(true); } }, 10000);
  const C = window.claude; if (C?.use) { C.use('downloads').then(x => dl = x); db = await C.use('db'); }
  if (!db) { clearTimeout(t); msg = 'Connectez-vous à Claude pour ouvrir les comptes rendus.'; return render(true); }
  subscribe();
}
if (window.CR_EXT) { V.utilisateurs = () => CR_EXT.page(); Object.assign(A, CR_EXT.actions); Object.assign(M, CR_EXT.fenetres); window.CR = { E, head, btn, fld, open, close, showModal, toast, render, put, envoyer, apercevoir, isReady, modal: () => S.modal?.d, sync,
  /* rien en cours : ni fenêtre ouverte, ni saisie, ni enregistrement */
  fini: () => !Object.keys(pend).length && !Object.values(busy).some(x => x.run), libre: () => !S.modal && CR.fini() && !($('app').contains(document.activeElement) && document.activeElement.matches('input,textarea,select')), repere: () => ({ m: S.m, pd: S.pd, per: S.per }) }; }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S })); hot?.ready ? hot.ready(start) : start(hot?.data);
}
