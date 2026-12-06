(() => {
  const me = Math.random().toString(36).slice(2, 10); const bc = new BroadcastChannel('mockroom');
  const peers = new Map(); let mine = {}; const subs = [];
  const mk = (peer, pres, isMe) => Object.freeze({ peer, by: 'u' + peer, isMe, sameTab: isMe, kind: 'viewer', guest: false, presence: Object.freeze(pres), updatedAt: Date.now() });
  peers.set(me, mk(me, {}, true));
  let pend = false; const notify = () => { if (pend) return; pend = true; setTimeout(() => { pend = false; const list = [...peers.values()]; subs.forEach(f => f({ peers: list, joined: [], left: [], updated: [] })); }, 16); };
  const send = () => bc.postMessage({ peer: me, pres: mine });
  bc.onmessage = e => { const d = e.data; if (d.leave) peers.delete(d.peer); else { const old = peers.get(d.peer); if (!old || JSON.stringify(old.presence) !== JSON.stringify(d.pres)) peers.set(d.peer, mk(d.peer, d.pres, false)); if (d.hello) send(); } notify(); };
  setInterval(send, 1000); addEventListener('beforeunload', () => bc.postMessage({ peer: me, leave: 1 }));
  const room = { presence: async p => { mine = { ...mine }; for (const k in p) { if (p[k] === null) delete mine[k]; else mine[k] = p[k]; } peers.set(me, mk(me, mine, true)); send(); notify(); },
    peers: () => [...peers.values()], onPeers: f => { subs.push(f); setTimeout(notify, 0); bc.postMessage({ peer: me, pres: mine, hello: 1 }); return () => {}; }, connected: () => true };
  const user = { id: async () => 'u' + me, profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: 'Oyuncu ' + i.slice(1, 4) }])), me: async () => ({}) };
  window.claude = { use: async n => n === 'room' ? room : n === 'user' ? user : null };
  window.__mockPeer = me;
})();
