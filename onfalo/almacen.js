/* Mis Sueños: guarda cada sueño por separado.
   Abierta en claude.ai usa la base privada de cada persona; abierta como archivo o en cualquier web,
   usa el almacenamiento del navegador. Lo que no se pudo enviar queda pendiente y se reintenta. */
const Almacen = (() => {
  const K = 'onfalo.suenos', KP = 'onfalo.pendientes';
  const leer = (k, x) => { try { return JSON.parse(localStorage.getItem(k)) ?? x; } catch { return x; } };
  const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  let col = null, avisar = () => {}, estado = 'conectando', enviando = false, reloj = 0;
  let suenos = leer(K, {});
  let pend = leer(KP, {});             // id -> 1: falta enviarlo o borrarlo en la base

  const local = () => { const a = escribir(K, suenos), b = escribir(KP, pend); return a && b; };
  const poner = (e, datos) => { estado = e; avisar(datos); };

  async function enviar() {
    if (!col || enviando) return;
    enviando = true;
    try {
      for (let id; (id = Object.keys(pend)[0]);) {
        const d = suenos[id], copia = d && JSON.stringify(d);
        if (d) await col.doc(id).set(JSON.parse(copia)); else await col.doc(id).delete();
        if (JSON.stringify(suenos[id]) === copia) delete pend[id];   // si cambió mientras viajaba, otra vuelta
        local();
      }
      poner('cuenta', false);
    } catch { poner('error', false); }
    enviando = false;
  }
  const pronto = ms => { clearTimeout(reloj); reloj = setTimeout(enviar, ms); };

  async function conectar(fn) {
    avisar = fn;
    if (!window.claude?.use) return poner(local() ? 'navegador' : 'memoria', false);
    let db, id;
    try {
      const [b, u] = await Promise.all([claude.use('db'), claude.use('user')]);
      id = b && u && await u.id(); db = b;
    } catch { /* sin permiso: se queda en el navegador */ }
    if (!db || !id) return poner(local() ? 'navegador' : 'memoria', false);
    col = db.collection('data/users/' + id);
    col.onSnapshot(s => {
      const nuevos = {};
      for (const d of s.docs) nuevos[d.id] = { ...d.data(), id: d.id };
      for (const k in pend) { if (suenos[k]) nuevos[k] = suenos[k]; else delete nuevos[k]; }
      if (s.metadata?.fromCache && !s.docs.length) return;
      suenos = nuevos; local();
      poner(Object.keys(pend).length ? estado : 'cuenta', true);
    }, () => poner('error', false));
    enviar();
  }
  addEventListener('online', enviar);
  document.addEventListener('visibilitychange', enviar);

  return {
    conectar,
    get estado() { return estado; },
    todos: () => Object.values(suenos).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || b.creado - a.creado),
    uno: id => suenos[id],
    guardar(d, ms = 0) { suenos[d.id] = d; pend[d.id] = 1; if (!local() && !col) estado = 'memoria'; pronto(ms); },
    borrar(id) { delete suenos[id]; pend[id] = 1; local(); pronto(0); }
  };
})();
