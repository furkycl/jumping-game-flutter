(args) => {
  const G = window.__kp; let [lvl, route0, maxT] = args; if (lvl === 'daily') { const D = window.__mk.makeDaily(args[3]); G.play(D); route0 = D.route; } else if (lvl === 'endless') { G.play(window.__mk.makeEndless(args[3] || 7)); route0 = G.L.route; } else G.play(lvl);
  const P = G.P, K = G.input.keys, dt = 1 / 120; let wi = 0, n = 0; const log = [];
  const expand = (r) => { const out = [];
    for (const w of r) {
      if (w[0] === 'MEM') { G.memPath.forEach((c, row) => out.push([(c - 1) * 2.4, 0, -5 - row * 2.4]));
        out.push([0, 0, -22.8], [1, 0, -24.6], [1, 0, -22.8], [-3, 0, -22.8], [-3, 0, -24.6], [-3, 0, -22.8], [3, 0, -22.8], [3, 0, -24.6], [3, 0, -22.8], [-1, 0, -22.8], [-1, 0, -24.6], [0, 0, -27], [0, 0, -34]); }
      else if (w[0] === 'SIMON') { const z = w[1], az = z + 1.5; for (const k of G.simonSeq) { const x = -3 + 2 * k; out.push([x, 0, az], [x, 0, z], [x, 0, az]); } }
      else if (w[0] === 'HUB') out.push([-3 + 2 * G.hubCorrect, 0, -2, 'tp']);
      else out.push(w);
    } return out; };
  let route = expand(route0);
  const ground = (qx, qz, py) => G.ents.some(e => e.h && G.solidNow(e) && e.s.t !== 'kill' && (e.cyl ? Math.hypot(qx - e.cx, qz - e.cz) < e.s.r : (Math.abs(qx - e.cx) < e.w / 2 && Math.abs(qz - e.cz) < e.d / 2)) && Math.abs((e.cy + e.h / 2) - py) < 0.35);
  let airT = 0, relAt = 0.4, hopping = false;
  for (n = 0; n < maxT * 120; n++) {
    if (G.finished) break;
    if (lvl === 'endless') { if (G.deaths >= 3) break; if (route.length !== G.L.route.length) route = G.L.route.slice(); }
    let w = route[Math.min(wi, route.length - 1)];
    if (w[0] === 'SHADOW') w = [(G.shadowReal - 1) * 2.5, 4, -46.5];
    const flags = (w[3] || '').split('|');
    const has = f => flags.find(x => x.startsWith(f));
    if (has('f')) { const fz = w[2]; const me = G.ents.find(e => e.s.t === 'move' && Math.abs(e.s.z - fz) < 0.01); if (me) w = [me.cx, w[1], me.cz, w[3]]; }
    const dx = w[0] - P.p.x, dz = w[2] - P.p.z, hd = Math.hypot(dx, dz), hov = !!has('hover');
    if (wi < route.length - 1 && !has('tp') && (hov ? (hd < 0.6 && P.p.y > w[1] - 0.8 && P.v.y < 1.5) : (hd < 0.9 && Math.abs(P.p.y - w[1]) < 0.5))) wi++;
    const cx = P.g ? P.platV.x * 0.5 : 0, cz = P.g ? P.platV.z * 0.5 : 0; G.input.yaw = Math.atan2(-(dx - cx), -(dz - cz));
    K.KeyW = hov ? hd > 0.25 : (hd > 0.25 || wi === route.length - 1);
    let fl;
    if ((fl = has('w')) && fl === 'w' && P.g) { const okS = G.ents.some(e => e.h && G.solidNow(e) && Math.abs(w[0] - e.cx) < 0.5 && Math.abs(w[2] - e.cz) < 0.6 && Math.abs(e.cy + e.h / 2 - w[1]) < 0.5 && (e.s.t !== 'blink' || (((G.t - e.s.on0) % e.s.per) + e.s.per) % e.s.per < e.s.onD - 0.6)); if (!okS) K.KeyW = false; }
    if ((fl = has('n')) && P.g && hd > +fl.slice(1)) K.KeyW = false;
    if ((fl = has('y')) && P.g && P.p.y < +fl.slice(1)) K.KeyW = false;
    if ((fl = has('f')) && P.g && hd > (+fl.slice(1) || 4.1)) K.KeyW = false;
    if ((fl = has('p')) && fl[1] !== 'r' && P.g) { const [per, rng] = fl.slice(1).split(':'); const [lo, hi] = rng.split('-').map(Number); const ph = (G.t % +per) / +per; if (!(ph >= lo && ph <= hi)) K.KeyW = false; }
    let hopNow = false;
    if (P.g && hopping && airT > 0.05) hopping = false;
    if ((fl = has('pre')) && P.g && G.parity !== +fl.slice(3)) { K.KeyW = false; hopNow = Math.hypot(P.v.x, P.v.z) < 0.4; if (hopNow) hopping = true; }
    if (hopping && !P.g) K.KeyW = false;
    // tehlike öngörüsü
    if (P.g && K.KeyW) { const ux = dx / (hd || 1), uz = dz / (hd || 1); let bad = false, nowBad = false;
      const always = e => e.s.t === 'laser' && e.s.per <= 0;
      const saved = G.ents.filter(always); saved.forEach(e => e.s._t = e.s.t); saved.forEach(e => e.s.t = 'x');
      for (let tau = 0; tau <= 0.6 && !bad; tau += 0.05) { const dd = Math.min(7 * tau, hd + 1); if (G.hazardAt(P.p.x + ux * dd, P.p.y, P.p.z + uz * dd, G.t + tau)) { if (tau === 0) nowBad = true; else bad = true; } }
      saved.forEach(e => e.s.t = e.s._t);
      if (bad && !nowBad) K.KeyW = false; }
    // zıplama kararı
    if (P.g || (P.lastG > G.t - 0.08 && P.v.y <= 0)) { const ux = dx / (hd || 1), uz = dz / (hd || 1);
      const gnd = ground(P.p.x + ux * 0.5, P.p.z + uz * 0.5, P.p.y);
      const higher = !hov && w[1] > P.p.y + 0.3 && hd < 3.2;
      const lowLaser = G.ents.some(e => e.s.t === 'laser' && e.s.per <= 0 && Math.abs(e.s.x - P.p.x) < e.s.w / 2 && e.s.y0 < P.p.y + 0.7 && (e.s.z - P.p.z) * uz > 0 && Math.abs(e.s.z - P.p.z) < 1.3);
      if (((!gnd || higher || lowLaser) && K.KeyW) || hopNow) { G.jumpPress(); airT = 0; const D = Math.max(0, hd - 0.3); relAt = (higher || lowLaser || hopNow) ? 0.4 : Math.max(0.02, Math.min(0.4, (D - 1.6) / 2.6 * 0.36)); } }
    if (!P.g) { airT += dt; if (airT > relAt) G.jumpRelease(); if (hd < 0.9 && P.p.y > w[1] - 0.2 && !hov) K.KeyW = false; }
    if (P.v.y < 0) G.jumpRelease();
    const sd = G.deaths, ox = P.p.x, oz = P.p.z; G.step(dt);
    if (G.deaths === sd && Math.hypot(P.p.x - ox, P.p.z - oz) > 2.5 && has('tp')) wi++;
    if (G.deaths > sd) { log.push(['die', +(n / 120).toFixed(1), wi, G.lastDeath]); route = expand(route0); let bi = 0, bd = 1e9; route.forEach((r, i) => { if (typeof r[0] !== 'number') return; const d = Math.hypot(r[0] - P.p.x, r[2] - P.p.z) + Math.abs(r[1] - P.p.y); if (d < bd) { bd = d; bi = i; } }); if (bd < 2.5) wi = bi + 1; else { wi = route.findIndex(r => typeof r[0] === 'number' && r[2] < P.p.z - 0.5); if (wi < 0) wi = 0; } }
  }
  K.KeyW = false;
  return { lvl, dist: Math.round(-P.p.z), fin: G.finished, deaths: G.deaths, t: +(n / 120).toFixed(2), runT: +G.runT.toFixed(2), wi, n: route.length, pos: [P.p.x, P.p.y, P.p.z].map(x => +x.toFixed(2)), log: log.slice(0, 8) };
}
