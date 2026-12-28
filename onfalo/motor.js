/* El oráculo: funciones puras, sin pantalla ni almacenamiento. */
const SIM = Object.fromEntries(SIMBOLOS.map(s => [s.id, s]));
const ARQ = Object.fromEntries(ARQUETIPOS.map(a => [a.id, a]));
const MIT = Object.fromEntries(MITOS.map(m => [m.id, m]));
const TON = Object.fromEntries(TONOS.map(t => [t.id, t]));

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
/* Quita tildes letra a letra: el texto conserva su largo y las posiciones sirven para subrayar. */
const llano = s => s.replace(/[À-ſ]/g, c => c.normalize('NFD')[0]).toLowerCase();
const lista = xs => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + (/^h?i(?!e)/i.test(xs.at(-1)) ? ' e ' : ' y ') + xs.at(-1);

function semilla(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9 | 0;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
}

/* Lo que actúa en el sueño (criaturas, sucesos) pesa más que el lugar donde ocurre. */
const VIVOS = new Set('serpiente ave lobo felino arana pez caballo monstruo anciano nino vuelo persecucion muerte dientes espejo mascara'.split(' '));
const FONDO = new Set('noche sol laberinto barco casa'.split(' '));
const peso = x => x.marcas.length + (VIVOS.has(x.id) ? 1.5 : FONDO.has(x.id) ? -.5 : 0);

/* Símbolos presentes en el texto, del más sobresaliente al menos. */
function detectar(texto) {
  const t = llano(texto.normalize('NFC'));
  return SIMBOLOS.map(s => {
    const marcas = [...t.matchAll(new RegExp(`\\b(?:${s.re})\\b`, 'g'))].map(m => [m.index, m.index + m[0].length]);
    return { id: s.id, marcas };
  }).filter(x => x.marcas.length)
    .sort((a, b) => peso(b) - peso(a) || a.marcas[0][0] - b.marcas[0][0]);
}

/* El sueño en HTML, con las palabras simbólicas marcadas. */
function subrayar(texto, ids) {
  const t = texto.normalize('NFC');
  const m = detectar(t).filter(x => ids.includes(x.id)).flatMap(x => x.marcas.map(([a, b]) => [a, b, x.id])).sort((a, b) => a[0] - b[0]);
  let i = 0, h = '';
  for (const [a, b, id] of m) {
    if (a < i) continue;
    h += esc(t.slice(i, a)) + `<button class="marca" data-sim="${id}">${esc(t.slice(a, b))}</button>`;
    i = b;
  }
  return h + esc(t.slice(i));
}

function titular(ids) {
  return ids.length ? mayus(lista(ids.slice(0, 3).map(i => SIM[i].n))) : 'Un sueño sin nombre';
}

function interpretar({ simbolos, tono }) {
  const S = simbolos.map(i => SIM[i]).filter(Boolean);
  const orden = i => 1 + (S.length - i) / S.length;

  const arq = {};
  S.forEach((s, i) => { for (const a in s.a) arq[a] = (arq[a] || 0) + s.a[a] * orden(i); });
  if (S.length) for (const a in TON[tono]?.a) arq[a] = (arq[a] || 0) + TON[tono].a[a];
  const arquetipos = Object.entries(arq).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => ARQ[id]);

  /* Mitos: pesa cuántos símbolos comparten, y se elige uno por cultura para abrir el abanico. */
  const vistos = new Set(), mitos = [];
  const candidatos = MITOS.map(m => {
    const suyos = m.s.split(' ');
    const comunes = S.filter(s => suyos.includes(s.id));
    return { m, comunes, p: comunes.reduce((x, s) => x + orden(S.indexOf(s)), 0) - suyos.length * .05 };
  }).filter(x => x.comunes.length).sort((a, b) => b.p - a.p);
  for (const x of candidatos) {
    if (mitos.length === 4) break;
    if (vistos.has(x.m.c)) continue;
    vistos.add(x.m.c); mitos.push(x);
  }

  const lectura = [];
  if (S.length > 1) lectura.push(`En tu sueño se encuentran ${S[0].f} y ${S[1].f}: ${S[0].n} y ${S[1].n} comparten escena, y ninguna de las dos imágenes significa lo mismo sin la otra.`);
  else if (S.length) lectura.push(`Tu sueño gira alrededor de una sola imagen: ${S[0].n}, ${S[0].f}. Cuando un símbolo llega sin compañía, pide toda la atención.`);
  if (S.length > 2) lectura.push(`Alrededor aparece también ${lista(S.slice(2, 5).map(s => s.f))}.`);
  if (TON[tono] && S.length) lectura.push(TON[tono].d);
  if (arquetipos[0]) lectura.push(`Quien preside la escena es ${arquetipos[0].n}${arquetipos[1] ? `, con ${arquetipos[1].n} muy cerca` : ''}.`);
  return { S, arquetipos, mitos, lectura };
}

/* Un comienzo de relato, para reescribir. `voz`: yo, alguien o el propio símbolo. */
function sembrar(sueno, voz) {
  const { S, mitos, arquetipos } = interpretar(sueno);
  if (!S.length) return '';
  const [a, b = S[0], c] = S, mito = mitos[0]?.m;
  if (voz === 'simbolo') return [
    `Me llaman ${a.n}. Soy ${a.f}, y esa noche alguien soñó conmigo.`,
    b !== a ? `No estaba a solas. También había acudido ${b.n}, porque ciertas visitas se hacen en compañía.` : 'No había nadie más. Así suelo preferirlo.',
    `Vi llegar a quien soñaba y le dije: «${a.v}»`,
    'Entonces ocurrió algo que ninguno de los dos esperaba.'].join('\n\n');
  const yo = voz === 'yo';
  return [
    yo ? `Aquella noche entré en el sueño como se entra siempre: sin recordar la puerta. Lo primero que vi fue ${a.n}.`
      : `Había una vez alguien que cada noche llegaba al mismo lugar sin recordar la puerta. Lo primero que veía era ${a.n}.`,
    b !== a ? `Un poco más allá esperaba ${b.n}. ${yo ? 'Supe' : 'Supo'}, sin que nadie lo dijera, que tendría que pasar por ahí.` : `${yo ? 'Me acerqué' : 'Se acercó'} despacio, hasta oír su respiración.`,
    `«${a.v.replace(/\.$/, '')}», ${yo ? 'escuché' : 'escuchó'}.`,
    `${c ? `Fue entonces cuando apareció ${c.n}, y ` : 'Y '}${yo ? 'tuve' : 'tuvo'} que elegir${mito ? `, igual que en la vieja historia que algunos llaman «${mito.t}»` : ''}.`,
    arquetipos[0] ? `La pregunta quedó en el aire: ${arquetipos[0].q.toLowerCase()}` : ''].filter(Boolean).join('\n\n');
}

/* Provocaciones para continuar el relato. */
function giros(sueno) {
  const { S, arquetipos, mitos } = interpretar(sueno);
  const g = [];
  for (const s of S.slice(0, 3)) g.push({ t: `Habla ${s.n}`, d: `«${s.v}»` });
  for (const { m } of mitos.slice(0, 2)) g.push({ t: `Irrumpe un mito: ${m.t}`, d: m.e });
  for (const a of arquetipos.slice(0, 2)) g.push({ t: `Entra ${a.n}`, d: a.q });
  g.push({ t: 'Cambia el final', d: 'Esta vez no despertaste. ¿Qué pasó después?' });
  return g;
}

/* --- Dibujo --- */
const TINTAS = ['#ff4f8b', '#ffc22e', '#ff6a2b', '#6fd6c0', '#fff0d6', '#e02d4f'];
const TINTA = '#0b2b2e';
const glifo = (id, x = '') => `<svg class="glifo" viewBox="0 0 48 48" aria-hidden="true" ${x}><path d="${SIM[id].g}"/></svg>`;

/* Mandala: anillos líquidos en torno a un ojo. La misma lista de símbolos da siempre el mismo dibujo. */
function mandala(ids, { fino = true } = {}) {
  const az = semilla(ids.join('|') || 'ónfalo'), n = fino ? 200 : 90, C = 300;
  const lob = 5 + Math.floor(az() * 5), giro = (az() - .5) * 1.1, amp = .07 + az() * .07;
  const cols = [...TINTAS].sort(() => az() - .5);
  const onda = (R, k, a, f) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      const t = i / n * Math.PI * 2, r = R * (1 + a * Math.cos(k * t + f) + a * .35 * Math.cos(2 * k * t - f * 1.7));
      d += (i ? 'L' : 'M') + (C + r * Math.cos(t)).toFixed(1) + ' ' + (C + r * Math.sin(t)).toFixed(1);
    }
    return d + 'Z';
  };
  const radios = [262, 238, 214, 190, 166, 142, 122, 104];
  const anillo = (R, i) => `<path d="${onda(R, lob, amp * (1 - i * .06), i * giro)}" fill="${i % 2 ? TINTA : cols[(i / 2) % cols.length]}"/>`;
  const fuera = radios.slice(0, 4).map(anillo).join(''), dentro = radios.slice(4).map((R, i) => anillo(R, i + 4)).join('');
  const pet = Array.from({ length: lob * 2 }, (_, i) => `<path d="M300 212q17 24 0 48q-17-24 0-48" fill="${cols[(i % 2) + 3]}" transform="rotate(${i * 180 / lob} 300 300)"/>`).join('');
  const m = ids.slice(0, 8);
  const orb = m.map((id, i) => {
    const t = i / m.length * Math.PI * 2 - Math.PI / 2, x = C + 178 * Math.cos(t), y = C + 178 * Math.sin(t);
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="37" fill="${TINTA}"/><circle r="32" fill="${TINTAS[(i * 2 + 1) % 5]}"/><path d="${SIM[id].g}" transform="translate(-22 -22) scale(.92)" fill="none" stroke="${TINTA}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  }).join('');
  return `<svg class="mandala" viewBox="0 0 600 600" aria-hidden="true"><g class="gira">${fuera}</g><g class="gira al">${dentro}${pet}</g>
  <path d="M212 300q88-88 176 0q-88 88-176 0" fill="#fff0d6" stroke="${TINTA}" stroke-width="7" stroke-linejoin="round"/>
  <g class="iris"><circle cx="300" cy="300" r="40" fill="${cols[0] === '#fff0d6' ? cols[1] : cols[0]}" stroke="${TINTA}" stroke-width="6"/><circle cx="300" cy="300" r="19" fill="${TINTA}"/><circle cx="289" cy="288" r="7" fill="#fff0d6"/></g>${orb}</svg>`;
}

if (typeof module !== 'undefined') module.exports = { detectar, interpretar, sembrar, giros, titular, subrayar, mandala };
