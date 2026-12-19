/* Les billets du deck : un dessin, trois couleurs (ce qui s'échappe, ce qui revient, ce que ça coûte).
   Billet imaginaire, sans valeur écrite : un retour vaut son vrai montant (points.js), pas 50 ou 100 €.
   Rien n'est tiré au hasard à l'affichage : même graine, même image. Donc un clic qui saute l'animation tombe toujours juste. */
const BILLETS = (() => {
  const PAL = {
    braise: { papier: '#e84524', encre: '#8f220c', clair: '#ffd0c0', tranches: ['#e84524', '#c93818', '#f4694a', '#ab2c10'], sangle: '#f5f2eb' },
    vert: { papier: '#1e8e5a', encre: '#0c4a2d', clair: '#c9f0dc', tranches: ['#1e8e5a', '#177a4c', '#35a872', '#11643d'], sangle: '#f5f2eb' },
    acier: { papier: '#9ba3aa', encre: '#4c5359', clair: '#eef0f2', tranches: ['#9ba3aa', '#878f96', '#b4bbc1', '#70777e'], sangle: '#f5f2eb' },
  };
  const APLAT = .15;                                  // hauteur du billet posé à plat, vu un peu d'en haut, sur sa largeur
  const hasard = g => () => ((g = (g * 1664525 + 1013904223) >>> 0) / 4294967296);
  const toile = (w, h, k) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k)); const x = c.getContext('2d'); x.scale(k, k); return [c, x]; };
  const doux = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

  /* La face, 2 pour 1. flou : pour les billets proches ou lointains de l'ouverture. */
  function face(nom, w, k, flou = 0) {
    const p = PAL[nom], h = w / 2, m = flou * 3, [c, x] = toile(w + 2 * m, h + 2 * m, k), U = w / 248;
    if (flou) x.filter = `blur(${flou * k}px)`;
    x.translate(m, m); x.scale(U, U);
    x.fillStyle = p.papier; x.beginPath(); x.roundRect(0, 0, 248, 124, 5); x.fill();
    x.save(); x.beginPath(); x.roundRect(0, 0, 248, 124, 5); x.clip();
    x.fillStyle = p.encre; x.globalAlpha = .3; x.fillRect(0, 0, 70, 124);
    x.globalAlpha = .55; x.strokeStyle = p.clair; x.lineWidth = 1.1;       // la rosace gravée
    for (let i = 0; i < 12; i++) { x.beginPath(); x.ellipse(70, 62, 46, 17, i * Math.PI / 12, 0, 6.2832); x.stroke(); }
    x.globalAlpha = .28; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(120, 18 + i * 11); x.bezierCurveTo(160, 2 + i * 11, 200, 34 + i * 11, 250, 18 + i * 11); x.stroke(); }
    x.restore();
    x.globalAlpha = .85; x.strokeStyle = p.clair; x.lineWidth = 2.2; x.strokeRect(8, 8, 232, 108);
    x.globalAlpha = 1; x.fillStyle = p.clair; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = "600 92px 'Barlow Condensed'"; x.fillText('€', 180, 66);
    x.font = "600 24px 'Barlow Condensed'"; x.fillText('€', 24, 26); x.fillText('€', 224, 100);
    c.marge = m; c.l = w; return c;
  }

  /* La tranche d'une pile de n billets. Une liasse = 100 billets, tenue par sa bande. */
  function pile(nom, w, n, dy, k, g) {
    const p = PAL[nom], al = hasard(g), H = n * dy, B = 5, [c, x] = toile(w + 2 * B, H, k);
    const dec = Array.from({ length: Math.ceil(n / 100) }, () => (al() - .5) * 5);
    for (let i = 0; i < n; i++) { x.fillStyle = p.tranches[Math.floor(al() * 4)]; x.fillRect(B + dec[Math.floor(i / 100)] + (al() - .5) * 2.4, H - (i + 1) * dy, w, dy + .35); }
    const o = x.createLinearGradient(B, 0, B + w, 0); o.addColorStop(0, 'rgba(0,0,0,.05)'); o.addColorStop(.3, 'rgba(0,0,0,0)'); o.addColorStop(1, 'rgba(0,0,0,.34)');
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = o; x.fillRect(0, 0, w + 2 * B, H);
    dec.forEach((d, b) => { const y1 = H - b * 100 * dy, h = Math.min(100, n - b * 100) * dy;
      x.fillStyle = p.sangle; x.fillRect(B + d + w * .4, y1 - h, w * .2, h); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(B + d + w * .57, y1 - h, w * .03, h);
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, y1 - 1.5, w + 2 * B, 1.5); });
    return { c, w, n, dy, B, H, k, dec, g };
  }

  /* La pile, remplie de ses `pose` premiers billets, et sa face du dessus. (x, bas) : son coin en bas à gauche. */
  function poser(ctx, P, F, x, bas, pose) {
    if (pose <= 0) return;
    const h = pose * P.dy, hp = Math.min(P.c.height, Math.round(h * P.k)), d = P.dec[Math.min(P.dec.length - 1, Math.floor((pose - 1) / 100))];
    ctx.drawImage(P.c, 0, P.c.height - hp, P.c.width, hp, x - P.B, bas - h, P.w + 2 * P.B, h);
    ctx.drawImage(F, x + d, bas - h - P.w * APLAT, P.w, P.w * APLAT);
  }

  /* Un billet en l'air : u va de 0 (en haut) à 1 (à plat sur sa pile). q : ses quatre tirages, fixés une fois pour toutes. */
  function tomber(ctx, F, w, xT, yT, u, q, large = 1500, haut = -120, ombre = false) {
    const s = Math.pow(u, 2.1), fin = doux((u - .8) / .2), tour = q[1] * 6.28 + u * (3.5 + q[2] * 5);
    const X = xT + w / 2 + (q[0] - .5) * large * (1 - s) + Math.sin(q[3] * 6.28 + u * 7) * 46 * (1 - s), Y = haut + (yT - haut) * Math.pow(u, 1.25);
    const ky = (.16 + .84 * Math.abs(Math.cos(tour))) * (1 - fin) + 2 * APLAT * fin, gr = 1.35 - .35 * s;
    ctx.save(); if (ombre) ctx.globalAlpha *= .22 + .78 * doux((Y - 330) / 130);      // derrière le montant et la phrase, il s'efface
    ctx.translate(X, Y); ctx.rotate((q[2] - .5) * 1.7 * (1 - s)); ctx.scale(gr, gr * ky);
    ctx.drawImage(F, -w / 2, -w / 4, w, w / 2); ctx.restore();
  }
  return { PAL, APLAT, hasard, face, pile, poser, tomber, doux };
})();
