// Adaptador local: hace que app/index.html (la misma página que la pizarra online)
// funcione contra el servidor local. Imita la parte de window.claude.use('db') y
// window.claude.use('user') que usa la página. No hace falta tocarlo para cambiar la app.
(() => {
  'use strict';
  const PID = (location.pathname.match(/^\/p\/([a-z0-9-]+)/) || [])[1] || '';
  const BASE = '/api/p/' + PID;
  const api = (u, o) => fetch(u, Object.assign({ headers: { 'Content-Type': 'application/json' } }, o)).then(async (r) => {
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || r.statusText); e.code = r.status === 404 ? 'invalid_argument' : r.status >= 500 ? 'unavailable' : 'invalid_argument'; throw e; }
    return j;
  });
  const freeze = (o) => Object.freeze(JSON.parse(JSON.stringify(o)));
  const parentOf = (p) => p.split('/').slice(0, -1).join('/');
  const idOf = (p) => p.split('/').pop();
  const snapDoc = (id, data, meta) => ({ id, exists: !!data, data: () => data || undefined, metadata: meta || { fromCache: false, hasPendingWrites: false } });

  // ---- eventos del servidor ----
  const colListeners = new Map(); // ruta de colección -> Set de oyentes
  const docListeners = new Map(); // ruta de documento -> Set de oyentes
  let es = null;
  function ensureEvents() {
    if (es) return;
    es = new EventSource(BASE + '/events');
    es.onmessage = (m) => {
      let ev; try { ev = JSON.parse(m.data); } catch { return; }
      const col = parentOf(ev.path), id = idOf(ev.path);
      for (const l of colListeners.get(col) || []) l.apply(ev.op, id, ev.data);
      for (const l of docListeners.get(ev.path) || []) l(ev.op === 'delete' ? null : ev.data);
    };
    es.onerror = () => { /* EventSource reintenta solo */ };
    // Al reconectar (servidor reiniciado), se recargan las colecciones para no perder cambios.
    es.onopen = () => { for (const set of colListeners.values()) for (const l of set) l.reload && l.reload(); };
  }

  function makeCollection(colPath) {
    const ref = {
      path: colPath,
      doc(id) { return makeDoc(colPath + '/' + (id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)))); },
      async add(data) { const d = ref.doc(); await d.set(data); return d; },
      where() { return ref; }, orderBy() { return ref; }, limit() { return ref; },
      async get() {
        const { docs } = await api(BASE + '/list?col=' + encodeURIComponent(colPath));
        const ds = docs.map((d) => snapDoc(d.id, freeze(d.data)));
        return { docs: ds, size: ds.length, empty: !ds.length, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => ds.map((doc, i) => ({ type: 'added', doc, oldIndex: -1, newIndex: i })) };
      },
      onSnapshot(next, error) {
        ensureEvents();
        const cur = new Map(); let alive = true; let loaded = false; const queue = [];
        const emit = (changes) => {
          if (!alive) return;
          const ids = [...cur.keys()].sort();
          const docs = ids.map((id) => cur.get(id));
          next({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => changes });
        };
        const listener = {
          apply(op, id, data) {
            if (!loaded) { queue.push([op, id, data]); return; }
            if (op === 'delete') { const old = cur.get(id); if (!old) return; cur.delete(id); emit([{ type: 'removed', doc: old, oldIndex: -1, newIndex: -1 }]); return; }
            const had = cur.has(id); const d = snapDoc(id, freeze(data)); cur.set(id, d);
            emit([{ type: had ? 'modified' : 'added', doc: d, oldIndex: -1, newIndex: -1 }]);
          },
          async reload() {
            try {
              const { docs } = await api(BASE + '/list?col=' + encodeURIComponent(colPath));
              const seen = new Set(); const changes = [];
              for (const x of docs) {
                seen.add(x.id); const old = cur.get(x.id); const d = snapDoc(x.id, freeze(x.data));
                if (!old || JSON.stringify(old.data()) !== JSON.stringify(x.data)) { cur.set(x.id, d); changes.push({ type: old ? 'modified' : 'added', doc: d, oldIndex: -1, newIndex: -1 }); }
              }
              for (const [id, old] of [...cur]) if (!seen.has(id)) { cur.delete(id); changes.push({ type: 'removed', doc: old, oldIndex: -1, newIndex: -1 }); }
              if (!loaded) { loaded = true; emit(changes); for (const q of queue.splice(0)) listener.apply(...q); }
              else if (changes.length) emit(changes);
            } catch (e) { if (!loaded && error) error({ code: 'unavailable', message: String(e.message || e) }); }
          },
        };
        if (!colListeners.has(colPath)) colListeners.set(colPath, new Set());
        colListeners.get(colPath).add(listener);
        listener.reload();
        return () => { alive = false; colListeners.get(colPath)?.delete(listener); };
      },
    };
    return ref;
  }

  function makeDoc(docPath) {
    return {
      id: idOf(docPath), path: docPath,
      collection(sub) { return makeCollection(docPath + '/' + sub); },
      async get() { const r = await api(BASE + '/doc?path=' + encodeURIComponent(docPath)); return snapDoc(idOf(docPath), r.exists ? freeze(r.data) : null); },
      async set(data) { await api(BASE + '/doc?path=' + encodeURIComponent(docPath), { method: 'PUT', body: JSON.stringify({ data }) }); },
      async update(data) { await api(BASE + '/doc?path=' + encodeURIComponent(docPath), { method: 'PATCH', body: JSON.stringify({ data }) }); },
      async delete() { await api(BASE + '/doc?path=' + encodeURIComponent(docPath), { method: 'DELETE' }); },
      async acquire() { return { acquired: true }; },
      onSnapshot(next, error) {
        ensureEvents(); let alive = true;
        const l = (data) => alive && next(snapDoc(idOf(docPath), data ? freeze(data) : null));
        if (!docListeners.has(docPath)) docListeners.set(docPath, new Set());
        docListeners.get(docPath).add(l);
        this.get().then((s) => alive && next(s), (e) => error && error({ code: 'unavailable', message: String(e.message || e) }));
        return () => { alive = false; docListeners.get(docPath)?.delete(l); };
      },
    };
  }

  const db = Object.freeze({ doc: makeDoc, collection: makeCollection });

  // ---- usuario local ----
  let info = null;
  const infoP = api(BASE + '/info').then((i) => {
    info = i; document.title = i.name + ' · Pizarra de flujos';
    const put = () => {
      const h = document.querySelector('header h1'); if (h && h.firstChild) { h.firstChild.textContent = i.name; h.title = i.project; }
      if (h && !document.getElementById('homeBtn')) {
        const a = document.createElement('a'); a.id = 'homeBtn'; a.href = '/'; a.textContent = '‹ Proyectos'; a.title = 'Volver a la lista de proyectos';
        a.style.cssText = 'color:var(--hdT,#fff);text-decoration:none;border:1px solid var(--hdL,#423f53);background:var(--hdB,#2a2447);border-radius:8px;padding:6px 12px;font-size:14px;white-space:nowrap';
        h.parentNode.insertBefore(a, h);
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', put); else put();
    return i;
  });
  const user = Object.freeze({
    async id() { return (await infoP).me.id; },
    async me() { const i = await infoP; return { id: i.me.id, name: i.me.name }; },
    async isOwner() { return true; },
    async canEdit() { return true; },
    async can() { return true; },
    async profiles(ids) { const i = await infoP; const out = {}; for (const id of ids || []) out[id] = { id, name: id === i.me.id ? i.me.name : '' }; return out; },
    async search() { return []; },
  });

  addEventListener('DOMContentLoaded', () => { const s = document.createElement('script'); s.src = '/actualizar.js'; document.body.appendChild(s); });

  window.claude = Object.freeze({ use: async (name) => (name === 'db' ? db : name === 'user' ? user : null), local: true });
})();
