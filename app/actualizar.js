// Aviso de versión nueva en la pizarra local (lo cargan el inicio y cada flujo).
(async () => {
  const get = () => fetch('/api/update', { cache: 'no-store' }).then((r) => r.json());
  let st; try { st = await get(); } catch { return; }
  if (!st || !st.available) return;
  const box = document.createElement('div');
  box.setAttribute('role', 'status');
  box.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:200;display:flex;flex-wrap:wrap;align-items:center;gap:12px;max-width:calc(100% - 24px);background:#181232;color:#fff;border-radius:12px;padding:10px 12px 10px 16px;box-shadow:0 8px 30px rgba(0,0,0,.3);font:14px "IBM Plex Sans",sans-serif';
  const msg = document.createElement('span'); msg.textContent = `Hay una versión nueva de la pizarra (${st.latest}).`;
  const button = (t, strong) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.style.cssText = `font:inherit;cursor:pointer;border-radius:8px;padding:6px 14px;border:1px solid #fff5;background:${strong ? '#fff' : 'transparent'};color:${strong ? '#181232' : '#fff'};font-weight:${strong ? 700 : 400}`; return b; };
  const go = button('Actualizar', true), later = button('Luego', false);
  later.onclick = () => box.remove();
  go.onclick = async () => {
    go.disabled = true; later.remove(); msg.textContent = 'Actualizando… no cierres la ventana.';
    try {
      const r = await fetch('/api/update', { method: 'POST', headers: { 'X-Pizarra': '1' } });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'no se ha podido');
      for (let i = 0; i < 60; i++) { // el servidor se reinicia solo
        await new Promise((ok) => setTimeout(ok, 1000));
        try { if ((await get()).current === j.version) return location.reload(); } catch { /* aún arrancando */ }
      }
      msg.textContent = 'Actualizada. Cierra la ventana del servidor y vuelve a abrir la pizarra.'; go.remove();
    } catch (e) { msg.textContent = 'No se ha actualizado: ' + e.message; go.disabled = false; go.textContent = 'Reintentar'; box.append(later); }
  };
  box.append(msg, go, later);
  document.body.appendChild(box);
})();
