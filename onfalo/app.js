{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const VISTAS = ['oraculo', 'lectura', 'historia', 'suenos', 'biblioteca'];
const hoy = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const fechaLarga = f => { const [a, m, d] = String(f).split('-').map(Number); return a && d ? new Date(a, m - 1, d).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const recordar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const recuerdo = k => { try { return localStorage.getItem(k); } catch { return null; } };

const E = { texto: '', tono: '', editando: null, actual: null, voz: 'yo', rama: 'simbolos' };
let vista = '', ojoPrevio = null;
const actual = () => { const d = Almacen.uno(E.actual); return d || (E.actual = null, Almacen.todos()[0]); };
const simsDe = d => (Array.isArray(d.simbolos) ? d.simbolos : []).filter(i => SIM[i]);
const datos = d => ({ simbolos: simsDe(d), tono: d.tono });
const minus = s => s.charAt(0).toLowerCase() + s.slice(1);
const ir = v => { if (location.hash === '#' + v) pintar(); else location.hash = v; };
const persistir = () => recordar('onfalo.estado', JSON.stringify(E));
const GUARDADO = {
  conectando: 'Conectando con tu cuenta…', cuenta: 'Guardado en tu cuenta, solo para ti.', navegador: 'Guardado solo en este navegador.',
  memoria: 'Este navegador no permite guardar: copia lo que quieras conservar.', error: 'Sin conexión: quedó en este navegador y se enviará después.'
};
const ponerEstado = () => $$('.estado').forEach(e => e.textContent = GUARDADO[Almacen.estado]);

let relojNota;
function avisar(txt, accion, fn) {
  const n = $('#nota'); n.textContent = txt; n.hidden = false;
  if (accion) { const b = document.createElement('button'); b.textContent = accion; b.onclick = () => { n.hidden = true; fn(); }; n.append(b); }
  clearTimeout(relojNota); relojNota = setTimeout(() => n.hidden = true, accion ? 8000 : 3000);
}

/* --- Oráculo --- */
function ojo() {
  const ids = detectar(E.texto).map(x => x.id), k = ids.join();
  if (k !== ojoPrevio) { ojoPrevio = k; $('#ojo').innerHTML = mandala(ids); }
}
function formulario() {
  if ($('#texto').value !== E.texto) $('#texto').value = E.texto;
  $$('#tonos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tono === E.tono));
  $('#consultar').textContent = E.editando ? 'Guardar y volver a leer' : 'Consultar al oráculo';
  $('#nuevo').hidden = !E.editando && !E.texto;
  ojo(); persistir();
}
function limpiar() { E.texto = E.tono = ''; E.editando = null; $('#aviso').textContent = ''; formulario(); }

$('#tonos').innerHTML = TONOS.map(t => `<button type="button" data-tono="${t.id}">${t.n}</button>`).join('');
$('#ejemplos').innerHTML = EJEMPLOS.map((e, i) => `<button type="button" class="mini" data-ej="${i}">${e[0]}</button>`).join('');
$('#tonos').onclick = e => { const t = e.target.dataset.tono; if (t) { E.tono = E.tono === t ? '' : t; formulario(); } };
$('#ejemplos').onclick = e => {
  const x = EJEMPLOS[e.target.dataset.ej]; if (!x) return;
  const antes = { texto: E.texto, tono: E.tono, editando: E.editando };
  Object.assign(E, { texto: x[2], tono: x[1], editando: null }); $('#aviso').textContent = ''; formulario();
  if (antes.texto.trim() && !EJEMPLOS.some(j => j[2] === antes.texto)) avisar('Cargué el ejemplo.', 'Recuperar mi texto', () => { Object.assign(E, antes); formulario(); });
};
let relojOjo;
$('#texto').oninput = e => {
  E.texto = e.target.value; $('#aviso').textContent = ''; $('#nuevo').hidden = !E.editando && !E.texto; persistir();
  clearTimeout(relojOjo); relojOjo = setTimeout(ojo, 250);
};
$('#nuevo').onclick = () => {
  const antes = { texto: E.texto, tono: E.tono, editando: E.editando };
  limpiar(); $('#texto').focus();
  avisar('Página en blanco.', 'Deshacer', () => { Object.assign(E, antes); formulario(); });
};
$('#f').onsubmit = e => {
  e.preventDefault();
  const texto = E.texto.trim();
  if (!texto) { $('#aviso').textContent = 'Escribe al menos una imagen del sueño, aunque sea una frase.'; return $('#texto').focus(); }
  const previo = E.editando && Almacen.uno(E.editando), hallados = detectar(texto).map(x => x.id);
  let d;
  if (previo) {
    /* Al reescribir se respetan los símbolos que la persona añadió o quitó a mano. */
    const antes = detectar(previo.texto).map(x => x.id), suyos = simsDe(previo);
    const quitados = antes.filter(i => !suyos.includes(i)), puestos = suyos.filter(i => !antes.includes(i));
    const simbolos = [...new Set([...hallados.filter(i => !quitados.includes(i)), ...puestos])];
    d = { ...previo, texto, tono: E.tono, simbolos, titulo: previo.titulo === titular(suyos) ? titular(simbolos) : previo.titulo };
  } else d = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), creado: Date.now(), fecha: hoy(), texto, tono: E.tono, simbolos: hallados, titulo: titular(hallados), historia: '' };
  Almacen.guardar(d); E.actual = d.id; limpiar(); ir('lectura');
};

/* --- Piezas comunes --- */
const lazoSim = id => `<button class="lazo" data-sim="${id}">${glifo(id)}${mayus(SIM[id].n)}</button>`;
const lazoArq = id => `<button class="lazo" data-arq="${id}">${ARQ[id].n}</button>`;
const mitoHTML = (m, ids) => `<article class="mito"><p class="cult">${m.c}</p><h3>${m.t}</h3><p>${m.h}</p><p class="eco">${m.e}</p><div class="vinc">${ids.map(lazoSim).join('')}</div></article>`;
const polos = a => `<p><b>Su luz:</b> ${minus(a.luz)}</p><p><b>Su abismo:</b> ${minus(a.abismo)}</p>`;
const nada = (t, p) => `<div class="banda teal"><div class="ancho"><div class="vacio">${mandala([], { fino: false })}<h1>${t}</h1><p class="voz">${p}</p><button class="fuerte" data-ir="oraculo">Escribir un sueño</button></div></div></div>`;

/* --- Lectura --- */
function lectura() {
  const d = actual(), v = $('#v-lectura');
  if (!d) return v.innerHTML = nada('Todavía no hay lectura', 'Cuéntale un sueño al oráculo y aquí aparecerán sus símbolos, sus arquetipos y los mitos que lo acompañan.');
  E.actual = d.id; persistir();
  const ids = simsDe(d), { S, arquetipos, mitos, lectura: L } = interpretar(datos(d));
  v.innerHTML = `
  <div class="banda teal"><div class="lee"><div>
    <h1>${esc(d.titulo)}</h1>
    ${S.length ? L.map(p => `<p class="voz">${p}</p>`).join('') : '<p class="voz">No reconocí ningún símbolo en tus palabras. Eso no significa que no los haya: elige abajo las imágenes que más se parezcan a lo que viste.</p>'}
    <div class="fila"><button class="fuerte" data-ir="historia">Convertirlo en historia</button><button class="suave" data-editar="${esc(d.id)}">Editar el sueño</button></div>
    <p class="estado"></p>
  </div>${mandala(ids)}</div></div>
  <div class="banda crema"><div class="ancho"><h2>Lo que soñaste</h2><p class="relato">${subrayar(String(d.texto ?? ''), ids)}</p>
    <div class="datos"><label class="largo" for="titulo">Título<input id="titulo" maxlength="120" value="${esc(d.titulo)}"></label><label for="fecha">Noche del<input id="fecha" type="date" value="${esc(d.fecha)}"></label></div></div></div>
  <div class="banda menta"><div class="ancho"><h2>Los símbolos</h2>
    <div class="sims">${S.map(s => `<article class="sim">${glifo(s.id)}<h3>${mayus(s.n)}</h3><p>${s.sig}</p><p><i>${s.q}</i></p><div class="fila"><button class="mini" data-quitar="${s.id}" aria-label="Quitar ${s.n} de la lectura">Quitar</button></div></article>`).join('')}</div>
    <details ${S.length ? '' : 'open'}><summary>Añadir un símbolo que falta</summary><div class="fila">${SIMBOLOS.filter(s => !ids.includes(s.id)).map(s => `<button class="mini" data-poner="${s.id}">${mayus(s.n)}</button>`).join('')}</div></details></div></div>
  ${S.length ? `<div class="banda rosa"><div class="ancho"><h2>Quiénes te visitaron</h2><div class="arqs">${arquetipos.map((a, i) => `<article class="${i ? '' : 'rey'}"><h3>${a.n}</h3><p class="lema">${a.l}</p><p>${a.d}</p>${i ? '' : `${polos(a)}`}</article>`).join('')}</div></div></div>
  <div class="banda crema"><div class="ancho"><h2>Otros ya soñaron algo parecido</h2><div class="mitos">${mitos.map(x => mitoHTML(x.m, x.comunes.map(s => s.id))).join('')}</div></div></div>
  <div class="banda azafran"><div class="ancho"><p class="pregunta">${arquetipos[0].q}</p><p class="voz">No hace falta que respondas. Puedes escribirlo como si le hubiera pasado a otra persona.</p><div class="fila"><button class="fuerte" data-ir="historia">Escribir la historia</button></div></div></div>` : ''}`;
  $('#titulo').oninput = e => { cambiar({ titulo: e.target.value.trim() || titular(ids) }, 700); $('#v-lectura h1').textContent = actual().titulo; };
  $('#fecha').onchange = e => { if (e.target.value) cambiar({ fecha: e.target.value }); };
  ponerEstado();
}
function cambiar(x, ms = 0) { const d = actual(); if (d) Almacen.guardar({ ...d, ...x }, ms); }
function cambiarSimbolos(f, foco) {
  const d = actual(), s = simsDe(d), n = f(s), y = scrollY, abierto = $('#v-lectura details').open;
  cambiar({ simbolos: n, titulo: d.titulo === titular(s) ? titular(n) : d.titulo });
  lectura(); $('#v-lectura details').open = abierto || !n.length; scrollTo(0, y);
  $(foco)?.focus({ preventScroll: true });
}

/* --- Historia --- */
function historia() {
  const d = actual(), v = $('#v-historia');
  if (!d) return v.innerHTML = nada('Aún no hay de qué escribir', 'Las historias nacen de un sueño. Escribe el tuyo y vuelve con sus símbolos bajo el brazo.');
  E.actual = d.id; persistir();
  const ids = simsDe(d), todos = Almacen.todos();
  v.innerHTML = `<div class="banda naranja"><div class="ancho"><h1>Crear historia</h1><div class="taller">
    <div><label for="cual">A partir del sueño</label><select id="cual">${todos.map(x => `<option value="${esc(x.id)}" ${x.id === d.id ? 'selected' : ''}>${esc(x.titulo)}, ${esc(fechaLarga(x.fecha))}</option>`).join('')}</select>
      <label for="cuento" class="oculto">Tu relato</label><textarea id="cuento" placeholder="Empieza por la imagen que no se te va de la cabeza…">${esc(d.historia)}</textarea>
      <div class="pie"><span><span id="palabras"></span> <span class="estado"></span></span><button id="copiar">Copiar relato</button></div></div>
    <div><h2>Sembrar un comienzo</h2>
      ${ids.length ? `<p>Elige quién cuenta. Es solo tierra removida: bórralo, tuércelo, hazlo tuyo.</p>
      <div class="fila" id="voces">${[['yo', 'Yo'], ['alguien', 'Alguien'], ['simbolo', mayus(SIM[ids[0]].n)]].map(([k, t]) => `<button data-voz="${k}" aria-pressed="${E.voz === k}">${t}</button>`).join('')}</div>
      <button class="fuerte" id="sembrar">Sembrar</button>
      <h2>Giros</h2><p>Toca uno para dejarlo caer donde esté el cursor.</p>${giros(datos(d)).map((g, i) => `<button class="giro" data-giro="${i}"><b>${g.t}</b><span>${g.d}</span></button>`).join('')}`
      : '<p>Este sueño no tiene símbolos todavía. Añádelos en la lectura y aquí aparecerán comienzos y giros.</p><button data-ir="lectura">Ir a la lectura</button>'}
      <details><summary>Releer el sueño</summary><p class="relato">${esc(d.texto)}</p></details></div>
  </div></div></div>`;
  const c = $('#cuento');
  const contar = () => { const n = (c.value.match(/\S+/g) || []).length; $('#palabras').textContent = n === 1 ? '1 palabra.' : `${n} palabras.`; };
  const guardar = ms => { cambiar({ historia: c.value }, ms); contar(); };
  const insertar = (txt, a, b) => {
    const antes = c.value, pre = antes.slice(0, a).trimEnd(), post = antes.slice(b).trimStart();
    c.value = [pre, txt, post].filter(Boolean).join('\n\n'); guardar();
    const p = (pre ? pre.length + 2 : 0) + txt.length; c.focus(); c.setSelectionRange(p, p);
    if (antes.trim()) avisar('Añadido a tu relato.', 'Deshacer', () => { if (c.isConnected) { c.value = antes; guardar(); } });
  };
  c.oninput = () => guardar(700);
  $('#cual').onchange = e => { E.actual = e.target.value; historia(); };
  $('#copiar').onclick = async () => {
    try { await navigator.clipboard.writeText(c.value); avisar('Relato copiado.'); } catch { c.focus(); c.select(); avisar('Quedó seleccionado: cópialo con tu teclado.'); }
  };
  if (ids.length) {
    $('#voces').onclick = e => { if (e.target.dataset.voz) { E.voz = e.target.dataset.voz; persistir(); $$('#voces button').forEach(b => b.setAttribute('aria-pressed', b.dataset.voz === E.voz)); } };
    $('#sembrar').onclick = () => insertar(sembrar(datos(d), E.voz), c.value.length, c.value.length);
    const G = giros(datos(d));
    $$('[data-giro]').forEach(b => b.onclick = () => insertar(G[b.dataset.giro].d, c.selectionStart, c.selectionEnd));
  }
  contar(); ponerEstado();
}

/* --- Mis sueños --- */
function suenos() {
  const T = Almacen.todos(), v = $('#v-suenos');
  if (!T.length) return v.innerHTML = nada('Aquí dormirán tus sueños', 'Cada sueño que consultes se guarda solo, con su lectura, su historia y un mandala que es solo suyo.');
  const cuenta = {}; T.forEach(d => simsDe(d).forEach(i => cuenta[i] = (cuenta[i] || 0) + 1));
  const rec = Object.entries(cuenta).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5);
  v.innerHTML = `<div class="banda teal"><div class="ancho"><h1>Mis sueños</h1>
    ${rec.length ? `<div><p class="voz">Símbolos que regresan</p><div class="vinc">${rec.map(([i, n]) => `<button class="lazo" data-sim="${i}">${glifo(i)}${mayus(SIM[i].n)}, ${n} veces</button>`).join('')}</div></div>` : ''}
    <p class="estado"></p>
    <div class="album">${T.map(d => `<article class="pag"><a href="#lectura" data-abrir="${esc(d.id)}">${mandala(simsDe(d), { fino: false })}<h3>${esc(d.titulo)}</h3><span>${esc(fechaLarga(d.fecha))}${TON[d.tono] ? `, con ${TON[d.tono].n.toLowerCase()}` : ''}</span><span class="recorte">${esc(d.texto)}</span></a>
      <div class="fila"><button class="mini" data-contar="${esc(d.id)}">${d.historia ? 'Seguir la historia' : 'Crear historia'}</button><button class="mini" data-borrar="${esc(d.id)}" aria-label="Borrar ${esc(d.titulo)}">Borrar</button></div></article>`).join('')}</div></div></div>`;
  ponerEstado();
}

/* --- Biblioteca --- */
const RAMAS = [['simbolos', 'Símbolos'], ['arquetipos', 'Arquetipos'], ['mitos', 'Mitos']];
$('#ramas').innerHTML = RAMAS.map(([k, t]) => `<button data-rama="${k}">${t}</button>`).join('');
$('#region').innerHTML = '<option value="">Todo el mundo</option>' + [...new Set(MITOS.map(m => m.r))].sort().map(r => `<option>${r}</option>`).join('');
$('#ramas').onclick = e => { if (e.target.dataset.rama) { E.rama = e.target.dataset.rama; persistir(); biblioteca(); } };
$('#busca').oninput = $('#region').onchange = () => biblioteca();
function biblioteca() {
  $$('#ramas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.rama === E.rama));
  $('#region').hidden = E.rama !== 'mitos';
  const q = llano($('#busca').value.normalize('NFC').trim()), va = (...t) => llano(t.join(' ')).includes(q), reg = $('#region').value;
  const H = {
    simbolos: () => { const x = SIMBOLOS.filter(s => va(s.n, s.f, s.sig) || (q && detectar(q).some(d => d.id === s.id))); return x.length && `<div class="losas">${x.map(s => `<button class="losa" data-sim="${s.id}">${glifo(s.id)}${mayus(s.n)}</button>`).join('')}</div>`; },
    arquetipos: () => { const x = ARQUETIPOS.filter(a => va(a.n, a.l, a.d)); return x.length && `<div class="mitos">${x.map(a => `<article class="mito"><h2>${a.n}</h2><p class="lema">${a.l}</p><p>${a.d}</p><div class="vinc">${simsArq(a.id).slice(0, 4).map(lazoSim).join('')}</div></article>`).join('')}</div>`; },
    mitos: () => { const x = MITOS.filter(m => (!reg || m.r === reg) && va(m.t, m.c, m.h, m.s.split(' ').map(i => SIM[i].n).join(' '))); return x.length && `<div class="mitos">${x.map(m => mitoHTML(m, m.s.split(' '))).join('')}</div>`; }
  };
  $('#estante').innerHTML = H[E.rama]() || '<p class="voz">Nada en este estante responde a esa palabra. Prueba con otra, o mira en las otras dos secciones.</p>';
}
const simsArq = id => SIMBOLOS.filter(s => s.a[id]).sort((a, b) => b.a[id] - a.a[id]).map(s => s.id);

/* --- Ficha --- */
function ficha(tipo, id) {
  const s = tipo === 'sim' ? SIM[id] : ARQ[id], f = $('#ficha');
  const cab = (g, t) => `<div class="f-cab">${g}<h2 id="ficha-t">${t}</h2><button class="cerrar" data-cerrar>Cerrar</button></div>`;
  f.innerHTML = tipo === 'sim'
    ? cab(glifo(id), mayus(s.n)) + `<div class="f-cue"><p class="lema">${mayus(s.f)}</p><p>${s.sig}</p><p class="eco">${s.q}</p><h3>Arquetipos cercanos</h3><div class="vinc">${Object.keys(s.a).sort((a, b) => s.a[b] - s.a[a]).map(lazoArq).join('')}</div><h3>En los mitos</h3>${MITOS.filter(m => m.s.split(' ').includes(id)).map(m => `<details><summary>${m.t} · ${m.c}</summary><p>${m.h}</p></details>`).join('')}</div>`
    : cab('', s.n) + `<div class="f-cue"><p class="lema">${s.l}</p><p>${s.d}</p>${polos(s)}<p class="eco">${s.q}</p><h3>Símbolos que lo traen</h3><div class="vinc">${simsArq(id).map(lazoSim).join('')}</div></div>`;
  if (!f.open) f.showModal();
  f.scrollTop = 0;
}
$('#ficha').onclick = e => { if (e.target.id === 'ficha' || 'cerrar' in e.target.dataset) $('#ficha').close(); };

/* --- Toques y rutas --- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sim],[data-arq],[data-ir],[data-editar],[data-quitar],[data-poner],[data-abrir],[data-contar],[data-borrar]');
  if (!b) return;
  const x = b.dataset;
  if (x.sim) ficha('sim', x.sim);
  else if (x.arq) ficha('arq', x.arq);
  else if (x.ir) ir(x.ir);
  else if (x.quitar) cambiarSimbolos(s => s.filter(i => i !== x.quitar), '#v-lectura summary');
  else if (x.poner) cambiarSimbolos(s => [...s, x.poner], '#v-lectura summary');
  else if (x.abrir) { E.actual = x.abrir; persistir(); }
  else if (x.contar) { E.actual = x.contar; persistir(); ir('historia'); }
  else if (x.editar) { const d = Almacen.uno(x.editar); if (d) { Object.assign(E, { texto: d.texto, tono: d.tono, editando: d.id }); formulario(); ir('oraculo'); } }
  else if (x.borrar) {
    const d = Almacen.uno(x.borrar); if (!d) return;
    Almacen.borrar(d.id); if (E.editando === d.id) E.editando = null; suenos(); formulario();
    avisar('Sueño borrado.', 'Deshacer', () => { Almacen.guardar(d); pintar(false); });
  }
});
function pintar(arriba = true) {
  const h = location.hash.slice(1); vista = VISTAS.includes(h) ? h : 'oraculo';
  $('#ficha').open && $('#ficha').close();
  $$('main>section').forEach(s => s.hidden = s.dataset.v !== vista);
  $$('nav a').forEach(a => a.hash === '#' + vista ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  ({ oraculo: formulario, lectura, historia, suenos, biblioteca })[vista]();
  if (arriba) scrollTo(0, 0);
}
addEventListener('hashchange', () => pintar());

function empezar(previo) {
  let g = previo?.E; if (!g) try { g = JSON.parse(recuerdo('onfalo.estado')); } catch {}
  if (g) for (const k in E) if (typeof g[k] === typeof E[k] || E[k] === null) E[k] = g[k] ?? E[k];
  pintar();
  Almacen.conectar(llegaron => {
    ponerEstado();
    /* No se redibuja lo que alguien está escribiendo. */
    const escribe = /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement?.tagName);
    if (llegaron && vista !== 'oraculo' && vista !== 'biblioteca' && !escribe && !$('#ficha').open) { const y = scrollY; pintar(false); scrollTo(0, y); }
  });
}
window.claude?.hot?.snapshot?.(() => ({ E }));
window.claude?.hot?.ready ? window.claude.hot.ready(empezar) : empezar(window.claude?.hot?.data);
}
