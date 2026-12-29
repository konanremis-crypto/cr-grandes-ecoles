/* Un document = {titre, fichier, paysage, parties:[{nom, blocs:[...]}]}
   Blocs : {t:'titre'|'h'|'p', x:'texte'} , {t:'liste', x:[...]} , {t:'table', tete:[...], lignes:[[...]], total:bool} */
const Exports = (() => {
  const CDN = {
    docx: ['https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js'],
    pdf: ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js'],
    xlsx: ['https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'],
    vue: ['https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js']
  };
  const loaded = {};
  const load = src => loaded[src] ||= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; ko(new Error('chargement')); };
    document.head.append(s);
  });
  const txt = v => v === null || v === undefined ? '' : String(v).replace(/[\u202f\u00a0]/g, ' ');

  async function docx(d) {
    for (const s of CDN.docx) await load(s);
    const X = window.docx; let W;
    const cell = (v, w, o = {}) => new X.TableCell({
      width: { size: w, type: X.WidthType.DXA }, margins: { top: 30, bottom: 30, left: 60, right: 60 },
      shading: o.fond ? { fill: o.fond, type: X.ShadingType.CLEAR, color: 'auto' } : undefined,
      children: txt(v).split('\n').map(l => new X.Paragraph({ alignment: o.centre ? X.AlignmentType.CENTER : X.AlignmentType.LEFT, children: [new X.TextRun({ text: l, bold: o.gras, size: o.taille })] }))
    });
    const bloc = b => {
      if (b.t === 'titre') return [new X.Paragraph({ alignment: X.AlignmentType.CENTER, spacing: { after: 160 }, children: [new X.TextRun({ text: txt(b.x), bold: true, size: 30, underline: {} })] })];
      if (b.t === 'h') return [new X.Paragraph({ keepNext: true, spacing: { before: 200, after: 90 }, children: [new X.TextRun({ text: txt(b.x), bold: true, size: 24 })] })];
      if (b.t === 'p') return txt(b.x).split('\n').map(l => new X.Paragraph({ spacing: { after: 70 }, children: [new X.TextRun(l)] }));
      if (b.t === 'liste') return b.x.map(l => new X.Paragraph({ bullet: { level: 0 }, spacing: { after: 50 }, children: [new X.TextRun(txt(l))] }));
      const n = b.tete.length, first = n > 4 ? Math.round(W * .2) : Math.floor(W / n), w = n > 1 ? Math.floor((W - first) / (n - 1)) : W;
      const ws = b.larg ? b.larg.map(x => Math.round(W * x / 100)) : b.tete.map((_, i) => i ? w : first), ts = n > 8 ? 16 : 20;
      return [new X.Table({ width: { size: ws.reduce((a, c) => a + c, 0), type: X.WidthType.DXA }, columnWidths: ws, rows: [
        new X.TableRow({ tableHeader: true, cantSplit: true, children: b.tete.map((h, i) => cell(h, ws[i], { gras: true, fond: 'EFEBDD', centre: i > 0, taille: ts })) }),
        ...b.lignes.map((r, k) => new X.TableRow({ cantSplit: true, children: r.map((v, i) => cell(v, ws[i], { centre: i > 0 && !b.gauche, taille: ts, gras: b.total && k === b.lignes.length - 1 })) }))
      ] }), new X.Paragraph({ children: [new X.TextRun({ text: '', size: 8 })], spacing: { line: 120, lineRule: X.LineRuleType.EXACT } })];
    };
    const doc = new X.Document({
      styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
      sections: d.parties.map(p => { const land = d.paysage || p.paysage; W = land ? 15000 : 10100; return {
        properties: { page: { size: { width: 11906, height: 16838, ...(land ? { orientation: X.PageOrientation.LANDSCAPE } : {}) }, margin: { top: 700, bottom: 700, left: 900, right: 900 } } },
        footers: { default: new X.Footer({ children: [new X.Paragraph({ alignment: X.AlignmentType.CENTER, children: [new X.TextRun({ children: ['Page ', X.PageNumber.CURRENT, ' sur ', X.PageNumber.TOTAL_PAGES], size: 18 })] })] }) },
        children: p.blocs.flatMap(bloc)
      }; })
    });
    return X.Packer.toBlob(doc);
  }

  async function pdf(d) {
    for (const s of CDN.pdf) await load(s);
    const doc = new window.jspdf.jsPDF({ orientation: d.paysage || d.parties[0].paysage ? 'l' : 'p', unit: 'mm', format: 'a4' });
    const M = 14; let W, H, y = M, o;
    const mesure = () => { W = doc.internal.pageSize.getWidth(); H = doc.internal.pageSize.getHeight(); }; mesure();
    const need = h => { if (y + h > H - 14) { doc.addPage('a4', o); y = M; } };
    const write = (s, x, w, size, style, lh, align) => {
      doc.setFont('helvetica', style).setFontSize(size);
      for (const l of doc.splitTextToSize(txt(s), w)) { need(lh); doc.text(l, align ? W / 2 : x, y + lh * .75, align ? { align } : undefined); y += lh; }
    };
    d.parties.forEach((p, i) => {
      o = d.paysage || p.paysage ? 'l' : 'p'; if (i) { doc.addPage('a4', o); y = M; mesure(); }
      for (const b of p.blocs) {
        if (b.t === 'titre') { write(b.x, M, W - 2 * M, 15, 'bold', 7, 'center'); y += 3; }
        else if (b.t === 'h') { need(20); y += 3; write(b.x, M, W - 2 * M, 12, 'bold', 6); y += 1; }
        else if (b.t === 'p') { write(b.x, M, W - 2 * M, 10.5, 'normal', 5.2); y += 1; }
        else if (b.t === 'liste') for (const l of b.x) { need(6); doc.setFont('helvetica', 'normal').setFontSize(10.5); doc.text('•', M + 2, y + 3.9); write(l, M + 7, W - 2 * M - 7, 10.5, 'normal', 5.2); y += .6; }
        else {
          const n = b.tete.length;
          doc.autoTable({
            startY: y, margin: { left: M, right: M, top: M, bottom: 14 }, head: [b.tete.map(txt)], body: b.lignes.map(r => r.map(txt)), theme: 'grid', rowPageBreak: 'avoid',
            styles: { font: 'helvetica', fontSize: n > 10 ? 7 : n > 7 ? 8 : 10, cellPadding: 1.5, halign: b.gauche ? 'left' : 'center', textColor: 20, lineColor: 150, lineWidth: .15, overflow: 'linebreak' },
            headStyles: { fillColor: [239, 235, 221], textColor: 20, fontStyle: 'bold' }, columnStyles: b.larg ? Object.fromEntries(b.larg.map((x, i) => [i, { cellWidth: (W - 2 * M) * x / 100 }])) : { 0: { halign: 'left', cellWidth: n > 7 ? 32 : 'auto' } },
            didParseCell: c => { if (b.total && c.section === 'body' && c.row.index === b.lignes.length - 1) c.cell.styles.fontStyle = 'bold'; }
          });
          y = doc.lastAutoTable.finalY + 4;
        }
      }
    });
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) { doc.setPage(i); mesure(); doc.setFont('helvetica', 'normal').setFontSize(9); doc.text(`Page ${i} sur ${n}`, W / 2, H - 6, { align: 'center' }); }
    return doc.output('blob');
  }

  async function xlsx(d) {
    for (const s of CDN.xlsx) await load(s);
    const wb = new window.ExcelJS.Workbook(), used = new Set();
    for (const p of d.parties) {
      let nom = txt(p.nom).replace(/[\\/*?:[\]]/g, ' ').slice(0, 28).trim() || 'Feuille', k = 2, base = nom;
      while (used.has(nom.toLowerCase())) nom = base + ' ' + k++;
      used.add(nom.toLowerCase());
      const ws = wb.addWorksheet(nom, { pageSetup: { paperSize: 9, orientation: d.paysage || p.paysage ? 'landscape' : 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
      const cols = Math.max(4, ...p.blocs.filter(b => b.t === 'table').map(b => b.tete.length));
      const larg = p.blocs.find(b => b.larg)?.larg; for (let i = 1; i <= cols; i++) ws.getColumn(i).width = larg ? Math.max(8, larg[i - 1] * 1.25) : i === 1 ? 30 : 14;
      const ligne = (v, font) => { const r = ws.addRow([txt(v)]); ws.mergeCells(r.number, 1, r.number, cols); r.getCell(1).font = font; r.getCell(1).alignment = { wrapText: true, vertical: 'top' }; const w = 30 + 14 * (cols - 1); r.height = 17 * txt(v).split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / w)), 0); return r; };
      for (const b of p.blocs) {
        if (b.t === 'titre') ligne(b.x, { bold: true, size: 14 }).height = 24;
        else if (b.t === 'h') { ws.addRow([]); ligne(b.x, { bold: true, size: 12 }); }
        else if (b.t === 'p') ligne(b.x, {});
        else if (b.t === 'liste') b.x.forEach(l => ligne('• ' + l, {}));
        else [b.tete, ...b.lignes].forEach((r, i) => {
          const row = ws.addRow(r.map(v => typeof v === 'number' ? v : txt(v)));
          row.eachCell({ includeEmpty: true }, (c, j) => {
            c.border = Object.fromEntries(['top', 'left', 'bottom', 'right'].map(s => [s, { style: 'thin', color: { argb: 'FFA9A7A0' } }]));
            c.alignment = { wrapText: true, vertical: 'middle', horizontal: j === 1 || (b.gauche && i) ? 'left' : 'center' };
            if (!i) { c.font = { bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFEBDD' } }; }
            else if (b.total && i === b.lignes.length) c.font = { bold: true };
          });
        });
      }
    }
    return new Blob([await wb.xlsx.writeBuffer()]);
  }
  /* ---------- Aperçu à l'écran, avant de télécharger ou de partager ---------- */
  const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x !== undefined) e.textContent = txt(x); return e; };
  /* PDF : les vraies pages du fichier ; seules les pages proches de l'écran sont dessinées, pour ménager les téléphones */
  async function vuePdf(box, data) {
    for (const s of CDN.vue) await load(s);
    const L = window.pdfjsLib; L.GlobalWorkerOptions.workerSrc = CDN.vue[0].replace('pdf.min', 'pdf.worker.min');
    const tache = L.getDocument({ data: await data.arrayBuffer(), isEvalSupported: false }), f = await tache.promise, pages = [];
    for (let i = 1; i <= f.numPages; i++) { const p = await f.getPage(i), v = p.getViewport({ scale: 1 }), c = el('canvas', 'apg'); c.width = c.height = 0; c.style.aspectRatio = v.width + '/' + v.height; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${i} sur ${f.numPages}`); c.page = p; pages.push(c); }
    if (!box.isConnected) return tache.destroy();
    box.replaceChildren(...pages);
    const oeil = new IntersectionObserver(l => {
      if (!box.isConnected) { oeil.disconnect(); tache.destroy(); return; }
      for (const { target: c, isIntersecting: vu } of l) {
        if (vu && !c.dessin) { const v = c.page.getViewport({ scale: 1500 / c.page.getViewport({ scale: 1 }).width }); c.width = v.width; c.height = v.height; c.dessin = c.page.render({ canvasContext: c.getContext('2d'), viewport: v }); c.dessin.promise.catch(() => {}); }
        else if (!vu && c.dessin) { c.dessin.cancel(); c.dessin = null; c.width = c.height = 0; }
      }
    }, { root: box, rootMargin: '600px' });
    pages.forEach(c => oeil.observe(c));
  }
  /* Word, Excel et sauvegarde : le même contenu que le fichier, partie par partie */
  function vueDoc(box, d, f) {
    box.replaceChildren(...d.parties.map(p => {
      const g = el('section', 'apg apt' + (d.paysage || p.paysage ? ' pay' : '')); if (f === 'xlsx') g.append(el('p', 'apf', 'Feuille : ' + txt(p.nom)));
      for (const b of p.blocs) {
        if (b.t === 'liste') { const u = el('ul'); b.x.forEach(l => u.append(el('li', '', l))); g.append(u); }
        else if (b.t === 'table') {
          const t = el('table', (b.gauche ? 'ga' : '') + (b.total ? ' to' : '') + (b.tete.length > 8 ? ' pe' : '')), h = el('thead'), c = el('tbody'), r = (l, n) => { const x = el('tr'); l.forEach(v => x.append(el(n, '', v))); return x; };
          if (b.larg) { const q = el('colgroup'); b.larg.forEach(w => { const k = el('col'); k.style.width = w + '%'; q.append(k); }); t.append(q); }
          h.append(r(b.tete, 'th')); c.append(...b.lignes.map(l => r(l, 'td'))); t.append(h, c); g.append(t);
        } else g.append(el(b.t === 'titre' ? 'h3' : b.t === 'h' ? 'h4' : 'p', '', b.x));
      }
      return g;
    }));
  }
  async function apercu(box, { f, data, doc }) {
    if (f === 'pdf') try { return await vuePdf(box, data); } catch { /* lecteur PDF non chargé : on montre le contenu */ }
    if (box.isConnected) vueDoc(box, doc, f);
  }
  return { docx, pdf, xlsx, apercu };
})();
