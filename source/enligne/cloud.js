/* CR Grandes Écoles, version en ligne : connexion par mot de passe et données Firebase en temps réel.
   Ce script remplace la couche « window.claude » de la version Claude par Firebase (Auth + Firestore). */
(function () {
  'use strict';
  const CFG = /*FIREBASE*/null/*FIN*/;
  const VERSION = '/*VERSION*/';
  /* responsables principaux : leur compte se crée seul à la première connexion */
  const ADMINS = /*ADMINS*/[]/*FIN*/, admin = m => ADMINS.find(a => a.mail === m);
  const ROLES = { lecteur: 'Lecteur : consulte seulement', missionnaire: 'Missionnaire : remplit les CR', responsable: 'Responsable : tout, y compris les utilisateurs' };
  const RC = { lecteur: 'Lecteur', missionnaire: 'Missionnaire', responsable: 'Responsable' };
  const $ = id => document.getElementById(id);
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = t => window.CR?.toast(t), redraw = () => window.CR?.render();
  let me = null, membres = [], connu = false, veut = false, pret;
  const ready = new Promise(r => pret = r);
  /* après une mise à jour, on revient là où on était */
  let nouvelle = '', maj = null; try { maj = JSON.parse(sessionStorage.getItem('cr-maj')); sessionStorage.removeItem('cr-maj'); if (maj && Date.now() - maj.t > 60000) maj = null; } catch { /* stockage fermé */ }
  if (maj?.dedans) veut = true;
  /* à chaque ouverture, ENTRER passe par la connexion ; seule une mise à jour automatique garde la personne dans l'application */
  let passe = !!maj?.dedans, fait = false;
  const reprise = () => maj?.s || {};

  const css = document.createElement('style');
  css.textContent = `.lg{display:grid;gap:10px;width:min(400px,100%)}.spi .lg{margin:0 auto 0 0}.lg b{font:800 20px/1.2 Montserrat,system-ui,sans-serif}.spi .lg p{display:block;margin:0;font-size:16px}.lg label{display:grid;gap:4px;font-size:15px;text-align:left}.lg input{min-height:50px;padding:0 14px;border-radius:12px;border:1px solid #ffffff66;background:#ffffff14;color:#fff;font-size:17px}.lg input:focus{outline:3px solid #f3c34e}.spi .lg button[type=submit]{width:100%}.spi .lg .lk{min-width:0;min-height:40px;background:none;box-shadow:none;color:#fff;text-decoration:underline;font:600 15px "Source Sans 3",system-ui,sans-serif;letter-spacing:0}.spi .lg .er{color:#ffc2b8;min-height:1.3em;font-size:15px}.spi .lg .er.ok{color:#bff0d2}
  .moi{border-top:1px solid #ffffff30;padding:12px 8px 0;font-size:14px;display:grid;gap:8px}.moi b{display:block;font-size:16px;color:#fff}.moi button{min-height:40px;border:1px solid #ffffff40;background:none;color:#fff;border-radius:9px;font-weight:600;font-size:14px}
  .spi .inst button{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-width:220px;min-height:52px;margin-top:16px;background:#ffffff14;color:#fff;border:1.5px solid #f3c34e;box-shadow:none;font:700 17px "Source Sans 3",system-ui,sans-serif;letter-spacing:0;padding:0 22px}.inst button:hover{background:#ffffff26}.inst svg{width:22px;height:22px;fill:none;stroke:#ffd768;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
  #guide{position:fixed;inset:0;z-index:80;background:#050f2bd9;display:grid;place-items:center;padding:16px}#guide[hidden]{display:none}#guide>div{background:var(--bg);color:var(--ink);border-radius:18px;padding:24px;max-width:440px;width:100%}#guide ol{padding-left:24px;font-size:18px;display:grid;gap:12px;margin:16px 0 22px}#guide .btn{width:100%;min-height:52px;font-size:17px}
  .etl{position:sticky;top:0;z-index:7;background:#f3c34e;color:#0b2550;padding:8px 16px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center;text-align:center;font-weight:600}.etl[hidden]{display:none}.etl button{min-height:40px;border:0;border-radius:9px;background:#0a1f4d;color:#fff;font-weight:700;padding:0 16px}@media(max-width:899px){.etl{top:56px}}
  @media(max-width:760px),(orientation:portrait){.spi .lg{margin:auto}.spi .inst button{margin-top:10px;width:min(400px,100%)}.splash>img{max-height:calc(100svh - 200px)}.splash.cnx>img{max-height:34svh;object-fit:cover;object-position:top}}`;
  document.head.append(css);

  /* ---------- Écran de connexion ---------- */
  const splash = $('splash'), go = $('enter'), box = document.createElement('div');
  go.after(box);
  const form = (titre, champs, bouton, plus, envoi) => {
    go.hidden = true; splash.classList.add('cnx');
    box.innerHTML = `<form class="lg" novalidate><b>${titre}</b>${champs}<button type="submit">${bouton}</button>${plus}<p class="er" role="alert"></p></form>`;
    const f = box.firstChild; f.onsubmit = e => { e.preventDefault(); envoi(f); }; ([...f.querySelectorAll('input')].find(i => !i.value))?.focus({ preventScroll: true }); return f;
  };
  const dire = (t, ok) => { const e = box.querySelector('.er'); if (e) { e.textContent = t; e.className = 'er' + (ok ? ' ok' : ''); } };
  const entrer = () => { box.innerHTML = ''; splash.classList.remove('cnx'); go.hidden = false; go.click(); };
  go.addEventListener('click', e => {
    if (fait) return;
    e.stopImmediatePropagation(); veut = true;
    if (!CFG || !window.firebase) { form('Installation à terminer', '<p>La base de données n’est pas encore reliée à cette page.</p>', 'Recharger', '', () => location.reload()); return; }
    if (passe && me?.mustChange) premierMdp(); else if (passe && !connu) go.textContent = 'CONNEXION…'; else connexion();
  }, true);

  /* ---------- Installer l'application sur l'appareil ---------- */
  let bip = null; const installee = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ua = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), AND = /Android/i.test(ua), INTEGRE = /FBAN|FBAV|Instagram|WhatsApp|; wv\)/.test(ua);
  const bi = document.createElement('div'); bi.className = 'inst'; box.after(bi);
  const guide = () => {
    const l = INTEGRE && !bip ? ['Touchez le menu <b>⋮</b> ou <b>…</b> en haut de l’écran.', `Choisissez <b>« Ouvrir dans ${IOS ? 'Safari' : 'Chrome'} »</b>.`, 'Touchez de nouveau <b>« Installer l’application »</b>.']
      : IOS ? ['Ouvrez cette page dans <b>Safari</b>.', 'Touchez <b>Partager</b>, le carré avec une flèche vers le haut.', 'Choisissez <b>« Sur l’écran d’accueil »</b>, puis <b>Ajouter</b>.']
      : AND ? ['Ouvrez cette page dans <b>Chrome</b>.', 'Touchez le menu <b>⋮</b> en haut à droite.', 'Choisissez <b>« Ajouter à l’écran d’accueil »</b>, puis <b>Installer</b>.']
      : ['Ouvrez cette page dans <b>Chrome</b> ou <b>Edge</b>.', 'Cliquez sur l’icône d’installation, à droite de la barre d’adresse.', 'Confirmez avec <b>Installer</b>.'];
    let d = $('guide'); if (!d) { d = document.createElement('div'); d.id = 'guide'; document.body.append(d); }
    d.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="gt"><h2 id="gt">Installer l’application</h2><ol>${l.map(x => `<li>${x}</li>`).join('')}</ol><button type="button" class="btn pri">J’ai compris</button></div>`;
    d.hidden = false; const b = d.querySelector('button'); b.focus(); b.onclick = () => d.hidden = true; d.onclick = e => { if (e.target === d) d.hidden = true; };
  };
  async function installer() { if (!bip) return guide(); const p = bip; bip = null; p.prompt(); const c = await p.userChoice; if (c?.outcome !== 'accepted') bip = p; montrer(); }
  function montrer() { bi.innerHTML = installee() ? '' : '<button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 11l5 5 5-5M5 20h14"/></svg>Installer l’application</button>'; const b = bi.querySelector('button'); if (b) b.onclick = installer; pied(); }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; montrer(); });
  addEventListener('appinstalled', () => { bip = null; bi.innerHTML = ''; toast('L’application est installée sur cet appareil.'); });

  const erreur = e => { const c = e?.code || ''; return /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c) ? 'Identifiant ou mot de passe incorrect.' : /too-many/.test(c) ? 'Trop d’essais. Attendez quelques minutes.' : /network/.test(c) ? 'Pas de connexion Internet. Vérifiez le réseau, puis réessayez.' : /invalid-email/.test(c) ? 'Cet identifiant n’est pas valable.' : /user-disabled/.test(c) ? 'Ce compte est désactivé.' : /already-in-use/.test(c) ? 'Cet identifiant a déjà un compte.' : /weak-password/.test(c) ? 'Mot de passe trop court.' : 'Connexion impossible pour le moment. Réessayez.'; };
  /* on se connecte avec un e-mail ou un numéro de téléphone ; le numéro devient une adresse interne */
  const DOM = '@tel.cr-grandes-ecoles.app';
  const ident = s => { s = String(s || '').trim().toLowerCase(); if (s.includes('@')) return s; let n = s.replace(/\D/g, '').replace(/^00/, ''); if (n.length === 13 && n.startsWith('225')) n = n.slice(3); return n.length >= 8 ? n + DOM : ''; };
  const lisible = m => String(m || '').endsWith(DOM) ? m.slice(0, -DOM.length).replace(/(\d\d)(?=\d)/g, '$1 ') : m;

  function connexion(msg) {
    go.textContent = 'ENTRER';
    const f = form('Connexion', `<label>Téléphone ou e-mail<input id="lg-i" autocomplete="username" autocapitalize="none" value="${E(me ? lisible(me.mail) : '')}"></label><label>Mot de passe<input id="lg-p" type="password" autocomplete="current-password"></label>`, 'SE CONNECTER', '<button type="button" class="lk" id="lg-o">Mot de passe oublié ?</button>', async f => {
      const m = ident($('lg-i').value), p = $('lg-p').value; if (!m || !p) return dire('Écrivez votre téléphone (ou e-mail) et votre mot de passe.');
      const b = f.querySelector('[type=submit]'); b.disabled = true; dire('Connexion…', true);
      passe = false;
      /* on n'entre qu'une fois le mot de passe accepté, même si l'appareil connaît déjà la personne */
      const ok = c => { passe = true; if (me?.uid === c.user.uid) suite(); };
      try { ok(await auth.signInWithEmailAndPassword(m, p)); }
      catch (e) {
        /* première connexion de l'administrateur : son compte est créé à ce moment */
        if (admin(m) && /invalid-credential|user-not-found|invalid-login/.test(e?.code || '') && p.length >= 8) { try { ok(await auth.createUserWithEmailAndPassword(m, p)); return; } catch (x) { if (!/already-in-use/.test(x?.code || '')) e = x; } }
        b.disabled = false; dire(erreur(e)); if (/network/.test(e?.code || '')) sansReseau(true);
      }
    });
    sansReseau();
    $('lg-o').onclick = async () => {
      const m = ident($('lg-i').value); if (!m) return dire('Écrivez d’abord votre téléphone ou votre e-mail.');
      if (m.endsWith(DOM)) return dire('Avec un numéro de téléphone, demandez un nouvel accès au responsable.');
      try { await auth.sendPasswordResetEmail(m); } catch (e) { if (/network|too-many/.test(e?.code || '')) return dire(erreur(e)); }
      dire('Si ce compte existe, un e-mail vient de partir. Regardez aussi dans les indésirables.', true);
    };
    if (msg) dire(msg); return f;
  }
  /* sans Internet le mot de passe ne peut pas être vérifié : la personne déjà connue de cet appareil peut continuer à saisir */
  function sansReseau(panne) {
    const f = box.querySelector('form'), x = $('lg-h'), k = me && !me.mustChange && f && $('lg-i') && (panne || navigator.onLine === false);
    if (!k) { x?.remove(); return; } if (x) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'lg-h'; b.className = 'lk'; b.textContent = `Pas de connexion : continuer hors ligne (${me.nom})`; b.onclick = () => { passe = true; suite(); }; f.querySelector('.er').before(b);
  }
  for (const x of ['online', 'offline']) addEventListener(x, () => sansReseau());
  function suite() {
    if (!me || !passe || fait) return; if (me.mustChange) { veut = true; return premierMdp(); }
    fait = true; pret(); entrer(); if (maj) toast('Application mise à jour.'); if (me.role === 'responsable') creerBase();
  }
  function premierMdp() {
    form(`Bienvenue ${E(me.nom)}`, '<p>Choisissez votre mot de passe personnel (8 caractères au moins).</p><label>Nouveau mot de passe<input id="lg-a" type="password" autocomplete="new-password"></label><label>Encore une fois<input id="lg-b" type="password" autocomplete="new-password"></label>', 'ENREGISTRER', '<button type="button" class="lk" id="lg-q">Changer de compte</button>', async f => {
      const a = $('lg-a').value; if (a.length < 8) return dire('Il faut au moins 8 caractères.'); if (a !== $('lg-b').value) return dire('Les deux mots de passe sont différents.');
      const b = f.querySelector('[type=submit]'); b.disabled = true;
      try { await auth.currentUser.updatePassword(a); await fs.doc('membres/' + me.uid).set({ mustChange: false }, { merge: true }); me.mustChange = false; suite(); }
      catch (e) { b.disabled = false; dire(/recent-login/.test(e?.code || '') ? 'Reconnectez-vous, puis choisissez votre mot de passe.' : erreur(e)); }
    });
    $('lg-q').onclick = sortir;
  }
  montrer(); if (location.hash === '#installer') { history.replaceState(null, '', location.pathname); setTimeout(() => bip || installee() || guide(), 1500); }
  if (!CFG || !window.firebase) { window.claude = { use: () => new Promise(() => {}) }; window.CR_EXT = null; return; }

  /* ---------- Firebase ---------- */
  firebase.initializeApp(CFG);
  const auth = firebase.auth(), fs = firebase.firestore();
  try { fs.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch { /* navigation privée */ }
  auth.languageCode = 'fr';
  let quitte = false;
  async function sortir() { quitte = true; try { await auth.signOut(); } catch { /* on recharge quand même */ } location.replace(location.pathname); }
  let uMoi, uTous;
  auth.onAuthStateChanged(async u => {
    if (!u) { if (me && !quitte) return location.replace(location.pathname); connu = true; passe = false; if (veut && !$('lg-i')) connexion(); return; }
    const ref = fs.doc('membres/' + u.uid), mail = String(u.email || '').toLowerCase();
    try {
      let d = await ref.get(), m = d.exists ? d.data() : null;
      if (!m && admin(mail)) { m = { mail, nom: admin(mail).nom, role: 'responsable', actif: true, mustChange: false, cree: Date.now() }; await ref.set(m); }
      connu = true;
      if (!m || m.actif === false) { me = null; passe = false; await auth.signOut(); veut = true; return connexion(m ? 'Cet accès est désactivé. Contactez le responsable.' : 'Ce compte n’a pas encore d’accès. Contactez le responsable.'); }
      me = { uid: u.uid, mail, nom: m.nom || mail, role: RC[m.role] ? m.role : 'lecteur', mustChange: !!m.mustChange };
      uMoi?.(); uMoi = ref.onSnapshot(x => { const v = x.data(); if (!x.metadata.fromCache && (!v || v.actif === false)) sortir(); else if (v && v.role !== me.role) recharger(); }, () => {});
      uTous?.(); uTous = null; membres = []; if (me.role === 'responsable') { uTous = fs.collection('membres').onSnapshot(s => { membres = s.docs.map(x => ({ ...x.data(), uid: x.id })); redraw(); }, () => {}); }
      suite(); sansReseau(); if (!passe && $('lg-i') && !$('lg-i').value && document.activeElement !== $('lg-i')) $('lg-i').value = lisible(mail);
    } catch (e) { connu = true; veut = true; passe = false; connexion('Connexion impossible pour le moment. Vérifiez le réseau, puis réessayez.'); }
  });

  /* base vide : la liste des écoles (noms seulement) est créée toute seule à la première connexion du responsable */
  async function creerBase() {
    try {
      if ((await fs.collection('ecoles').limit(1).get({ source: 'server' })).docs.length) return;
      const o = await (await fetch('ecoles.json')).json(), b = fs.batch(); for (const c of ['ecoles', 'mois']) for (const [i, v] of Object.entries(o[c])) b.set(fs.doc(c + '/' + i), v, { merge: true });
      await b.commit(); toast(`Base créée : ${Object.keys(o.ecoles).length} écoles.`);
    } catch { /* hors ligne : on réessaiera à la prochaine ouverture */ }
  }

  /* ---------- Données : même interface que la version Claude ---------- */
  /* écriture : on fusionne toujours, pour ne jamais effacer ce qu'un autre appareil a saisi ; hors ligne, Firebase garde et enverra plus tard */
  const ecrire = (path, d) => { const p = fs.doc(path).set(d, { merge: true }).catch(e => { if (fini) { toast('Une saisie a été refusée par le serveur. Rechargez la page.'); return; } throw e?.code === 'permission-denied' ? { code: 'invalid_argument' } : e; }); let fini = false; return Promise.race([p, new Promise(r => setTimeout(() => { fini = true; r(); }, 2500))]); };
  /* état réel de la synchronisation : ce qui n'est pas encore arrivé au serveur est signalé */
  const suivis = new Set(), etl = document.createElement('div'); etl.className = 'etl'; etl.hidden = true; etl.setAttribute('role', 'status'); $('app').before(etl);
  const horsLigne = () => navigator.onLine === false || [...suivis].some(x => x.loin), attente = () => [...suivis].some(x => x.att);
  const etat = () => horsLigne() ? ['', attente() ? 'Hors ligne : saisies gardées, à envoyer' : 'Hors ligne'] : attente() ? ['', 'Envoi en cours…'] : ['ok', 'Tout est synchronisé'];
  function bandeau() {
    const h = !!me && horsLigne(), k = h ? 'h' : nouvelle ? 'n' : ''; window.CR?.sync(); etl.hidden = !k; if (!k) return;
    if (k === 'h') etl.textContent = attente() ? 'Pas de connexion. Vos saisies sont gardées sur cet appareil et partiront seules au retour du réseau.' : 'Pas de connexion. Vous voyez les dernières données reçues ; vous pouvez continuer à saisir.';
    else if (!etl.querySelector('button')) { etl.innerHTML = '<span>Une nouvelle version de l’application est prête.</span><button type="button">Mettre à jour</button>'; etl.querySelector('button').onclick = async ev => { ev.target.disabled = true; for (let i = 0; i < 30 && !CR.fini(); i++) await new Promise(r => setTimeout(r, 100)); recharger(); }; }
  }
  for (const x of ['online', 'offline']) addEventListener(x, bandeau);
  const lire = q => ({
    where: (a, b, c) => lire(q.where(a, b, c)), limit: n => lire(q.limit(n)), doc: id => ({ id: id || fs.collection('x').doc().id }),
    onSnapshot(ok, ko) { let t, der; const suivi = { att: false, loin: false }; suivis.add(suivi); const un = q.onSnapshot({ includeMetadataChanges: true }, s => { der = s; clearTimeout(t); suivi.att = !!s.metadata.hasPendingWrites; if (!s.metadata.fromCache) suivi.loin = false; ok(s); bandeau(); if (s.metadata.fromCache) t = setTimeout(() => { suivi.loin = true; bandeau(); ok({ docs: der.docs, metadata: { fromCache: false } }); }, navigator.onLine === false ? 300 : 5000); }, ko); return () => { clearTimeout(t); suivis.delete(suivi); un(); }; }
  });
  const db = { collection: c => lire(fs.collection(c)), doc: p => ({ set: d => ecrire(p, d), update: d => ecrire(p, d) }) };

  /* ---------- Fichiers : on peut enregistrer ou partager directement ---------- */
  const MIME = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', json: 'application/json' };
  const fichier = ({ filename, data }) => new File([data], filename, { type: MIME[filename.split('.').pop()] || 'application/octet-stream' });
  const downloads = {
    peut(f) { try { return !!navigator.canShare?.({ files: [fichier(f)] }); } catch { return false; } },
    partager: f => navigator.share({ files: [fichier(f)], title: f.filename }),
    async save(f) { const a = document.createElement('a'); a.href = URL.createObjectURL(fichier(f)); a.download = f.filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { status: 'saved' }; }
  };
  window.claude = { use: n => ready.then(() => n === 'db' ? db : n === 'downloads' ? downloads : null) };

  /* ---------- Utilisateurs ---------- */
  const resp = () => me?.role === 'responsable';
  const provisoire = () => { const c = 'abcdefghjkmnpqrstuvwxyz23456789', a = crypto.getRandomValues(new Uint32Array(8)); return [...a].map(x => c[x % c.length]).join(''); };
  const COLS = ['ecoles', 'mois', 'rapports', 'actions', 'presences'];
  /* aperçu lisible de la sauvegarde : ce qu'elle contient, école par école */
  const resume = o => {
    const vus = c => Object.values(o[c]).filter(x => !x.supprime), n = c => vus(c).length, cr = e => vus('rapports').filter(r => r.ecole === e).length;
    return { parties: [{ nom: 'Sauvegarde', blocs: [{ t: 'titre', x: 'SAUVEGARDE DU ' + new Date(o.date).toLocaleDateString('fr-FR') }, { t: 'table', tete: ['Contenu', 'Nombre'], lignes: [['Écoles', n('ecoles')], ['CR mensuels', n('rapports')], ['Actions et réunions notées', n('actions')], ['Relevés de présences', n('presences')], ['Mois avec réglages ou sous-chambre', n('mois')]] },
      { t: 'h', x: 'Détail par école' }, { t: 'table', tete: ['École', 'Missionnaires', 'Frères inscrits', 'CR mensuels'], lignes: Object.entries(o.ecoles).filter(([, x]) => !x.supprime).sort((a, b) => String(a[1].nom).localeCompare(b[1].nom, 'fr')).map(([i, x]) => [x.nom, (x.missionnaires || []).length, Object.values(x.freres || {}).filter(Boolean).length, cr(i)]) }] }] };
  };
  window.CR_EXT = {
    etat, reprise,
    nav: l => resp() ? l('utilisateurs', 'Utilisateurs') : '',
    page() {
      if (!resp()) return '<p class="empty">Cette page est réservée aux responsables.</p>';
      const { head, btn } = CR;
      return head('Utilisateurs', 'Chaque personne a son propre accès.', btn('xnew', 'Ajouter une personne', '', 'pri')) +
        membres.slice().sort((a, b) => String(a.nom).localeCompare(b.nom, 'fr')).map(m => `<button type="button" class="row" data-a="xmod" data-u="${E(m.uid)}"><span><b>${E(m.nom)}</b><small>${E(lisible(m.mail))}</small></span><span class="sm">${RC[m.role] || ''}</span><span class="chip ${m.actif === false ? 'r' : m.mustChange ? 'e' : 't'}">${m.actif === false ? 'Désactivé' : m.mustChange ? 'Pas encore connecté' : 'Actif'}</span></button>`).join('') +
        `<section class="sec" style="margin-top:34px"><h2>Sauvegarde</h2><p class="mut">Gardez une copie de toutes les données, ou reprenez celles d’un fichier.</p><div class="acts" style="margin-top:10px">${btn('xexp', 'Voir et télécharger une copie')}<label class="btn">Reprendre un fichier<input type="file" accept=".json,application/json" id="ximp" style="position:absolute;opacity:0;width:1px;height:1px"></label></div></section>`;
    },
    fenetres: {
      xnew: d => ['Ajouter une personne', `<div class="grp">${CR.fld('nom', 'Nom et prénoms', d.nom, 'wide')}${CR.fld('mail', 'Téléphone ou e-mail', d.mail, 'wide')}<label class="f w"><span>Ce que cette personne peut faire</span><select class="in" id="m-role" data-m="role">${Object.entries(ROLES).map(([k, t]) => `<option value="${k}" ${d.role === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>`, CR.btn('xadd', 'Créer l’accès', '', 'pri')],
      xmod: d => [E(d.nom), `<p class="mut">${E(lisible(d.mail))}</p><label class="f" style="margin-top:12px"><span>Ce que cette personne peut faire</span><select class="in" id="m-role" data-m="role" ${d.uid === me.uid ? 'disabled' : ''}>${Object.entries(ROLES).map(([k, t]) => `<option value="${k}" ${d.role === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`, d.uid === me.uid ? '' : CR.btn('xsave', 'Enregistrer', '', 'pri') + CR.btn('xactif', d.actif === false ? 'Réactiver l’accès' : 'Désactiver l’accès', '', 'dan')]
    },
    actions: {
      xout: () => sortir(),
      xnew: () => CR.open('xnew', { nom: '', mail: '', role: 'missionnaire' }), xmod: d => CR.open('xmod', { ...membres.find(m => m.uid === d.u) }),
      async xadd(_, b) {
        const d = CR.modal(), mail = ident(d.mail), nom = (d.nom || '').trim(); if (!nom) return toast('Écrivez le nom.'); if (!mail) return toast('Écrivez un numéro de téléphone ou un e-mail valable.');
        b.disabled = true; const mdp = provisoire(); let app;
        try {
          app = firebase.initializeApp(CFG, 'ajout' + Date.now()); await app.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
          const r = await app.auth().createUserWithEmailAndPassword(mail, mdp);
          await fs.doc('membres/' + r.user.uid).set({ mail, nom, role: d.role, actif: true, mustChange: true, cree: Date.now() });
          const tel = mail.endsWith(DOM) ? lisible(mail) : '';
          CR.envoyer('Accès à CR Grandes Écoles', `*CR Grandes Écoles*\nBonjour ${nom},\nVoici votre accès pour remplir les comptes rendus.\n\nInstaller l’application : ${location.origin + location.pathname}#installer\nIdentifiant : ${lisible(mail)}\nMot de passe provisoire : ${mdp}\n\nÀ la première connexion, vous choisirez votre propre mot de passe.`, tel ? [{ n: nom, t: tel }] : []); if (tel) { CR.modal().num = tel; CR.showModal(); }
        } catch (e) { b.disabled = false; toast(e?.code === 'permission-denied' ? 'Création refusée : seul un responsable peut ajouter une personne.' : erreur(e)); }
        app?.delete?.();
      },
      async xsave() { const d = CR.modal(); try { await fs.doc('membres/' + d.uid).set({ role: d.role }, { merge: true }); toast('Enregistré.'); CR.close(); } catch { toast('Modification refusée.'); } },
      async xactif() { const d = CR.modal(); try { await fs.doc('membres/' + d.uid).set({ actif: d.actif === false }, { merge: true }); CR.close(); } catch { toast('Modification refusée.'); } },
      async xexp() { const o = { format: 'cr-grandes-ecoles-1', date: new Date().toISOString() }; try { for (const c of COLS) o[c] = Object.fromEntries((await fs.collection(c).get()).docs.map(x => [x.id, x.data()])); CR.apercevoir({ filename: `CR_Grandes-Ecoles_sauvegarde_${new Date().toLocaleDateString('fr-CA')}.json`, data: JSON.stringify(o), doc: resume(o) }); } catch { toast('Copie impossible pour le moment.'); } }
    }
  };
  document.addEventListener('change', async ev => {
    if (ev.target.id !== 'ximp' || !ev.target.files[0]) return;
    try {
      const o = JSON.parse(await ev.target.files[0].text()); if (o.format !== 'cr-grandes-ecoles-1') throw 0;
      const l = COLS.flatMap(c => Object.entries(o[c] || {}).map(([i, v]) => [c + '/' + i, v])); if (!l.length) throw 0;
      for (let i = 0; i < l.length; i += 400) { const b = fs.batch(); l.slice(i, i + 400).forEach(([p, v]) => b.set(fs.doc(p), v, { merge: true })); await b.commit(); }
      toast(`${l.length} éléments repris.`);
    } catch (e) { toast(e?.code === 'permission-denied' ? 'Reprise refusée : il faut être responsable.' : 'Ce fichier n’est pas une sauvegarde de CR Grandes Écoles.'); }
    ev.target.value = '';
  });
  /* compte de la personne, en bas du menu ; installation sur le téléphone */
  function pied() { const s = document.querySelector('.side'); let d = $('moi'); if (!me || !s) return; if (!d) { d = document.createElement('div'); d.id = 'moi'; d.className = 'moi'; s.append(d); } d.innerHTML = `<span><b>${E(me.nom)}</b>${RC[me.role]}</span>${installee() ? '' : '<button type="button" id="inst">Installer l’application</button>'}<button type="button" data-a="xout">Se déconnecter</button>`; const i = $('inst'); if (i) i.onclick = installer; }
  ready.then(pied);
  /* ---------- Mise à jour automatique ----------
     L'application compare sa version à celle en ligne. Elle se recharge seule quand on l'ouvre, quand on y revient ou
     quand on ne s'en sert pas ; jamais pendant une saisie : un bouton est alors proposé. */
  let agi = Date.now(), vu = Date.now(), enCours = false; for (const x of ['pointerdown', 'keydown', 'scroll', 'input']) addEventListener(x, () => agi = Date.now(), { passive: true, capture: true });
  const calme = () => { if (!splash.hidden && !splash.classList.contains('out')) return ![...splash.querySelectorAll('input')].some(i => i.value && (i.type === 'password' || i === document.activeElement)); return !!window.CR?.libre() && !attente() && (document.hidden || Date.now() - vu < 4000 || Date.now() - agi > 30000); };
  function recharger() { try { sessionStorage.setItem('cr-maj', JSON.stringify({ t: Date.now(), dedans: fait, s: window.CR?.repere() })); } catch { /* stockage fermé */ } location.reload(); }
  async function verifier() {
    if (enCours || navigator.onLine === false) return; enCours = true;
    try {
      if (!nouvelle) { const v = (await (await fetch('version.json?' + Date.now(), { cache: 'no-store' })).json()).version; if (v && v !== VERSION && (await (await fetch(location.pathname, { cache: 'reload' })).text()).includes(`VERSION = '${v}'`)) nouvelle = v; }
      if (nouvelle) { if (calme()) recharger(); else bandeau(); }
    } catch { /* réseau absent : on réessaiera */ } enCours = false;
  }
  if (location.protocol === 'https:' || window.__essaiMaj) { setTimeout(verifier, 1500); setInterval(verifier, window.__essaiMaj || 120000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { vu = Date.now(); verifier(); } else if (nouvelle) verifier(); }); addEventListener('online', verifier); }
  if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
