import { COSTOS, MAX_MANO, LIGAS, rolesR5, poolPalmaresBase, poolRivalBase, cartasBase } from './datos.js';
import { mod, d6, azar, barajar, clamp, penRes, estadoRes, recuperarRes, zonaEspejo, calcularNum, colorNum, rotarEquipo, obtenerReceptores, calcularMalusArmadorEn1Recepcion, tienePasiva, resMax, costoReal, bonoPasiva, memoriaNueva, elegirBloqueo, recordarAtaque } from './motor.js';
import { EQUIPO_TUTORIAL, portada, historia, fichaje, guia, cerrarGuia, reiniciarGuia } from './historia.js';

let tutorial = false;
const miPool = () => tutorial ? poolPalmares.filter(p => EQUIPO_TUTORIAL.includes(p.id)) : poolPalmares;

const STORAGE_KEY = 'voley_d6_palmares_progreso_v1';
const poolPalmares = poolPalmaresBase.map(p => ({ ...p }));
const RIVALES = LIGAS.flatMap(l => l.rivales);

let ligaActual = LIGAS[0];
let rivalActual = null;
let poolRivalActual = [];
let modoAmistoso = false;
let modoEditor = false;
try { modoEditor = sessionStorage.getItem('voley_editor') === '1'; } catch {}
const resGlobal = {};
poolPalmares.forEach(p => { resGlobal[p.id] = resMax(p); });

function cargarProgreso() {
  const vacio = { historiaLista: false, rivalesGanados: [], ultimaMejora: null, mejoras: {}, amistososUsados: {}, sorteos: {}, ia: {}, ajustes: {}, bancaVista: false };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return vacio;
    const parsed = JSON.parse(raw);
    return {
      historiaLista: !!parsed.historiaLista,
      rivalesGanados: Array.isArray(parsed.rivalesGanados) ? parsed.rivalesGanados : [],
      ultimaMejora: parsed.ultimaMejora || null,
      mejoras: parsed.mejoras || {},
      amistososUsados: parsed.amistososUsados || {},
      sorteos: parsed.sorteos || {},
      ia: parsed.ia || {},
      ajustes: parsed.ajustes || {},
      bancaVista: !!parsed.bancaVista
    };
  } catch {
    return vacio;
  }
}

let progreso = cargarProgreso();
// Las mejoras pueden tener decimales (los suplentes ganan la mitad); en pantalla se usa el entero
const statsBase = Object.fromEntries(poolPalmaresBase.map(p => [p.id, p]));
function aplicarStat(p, stat) {
  const ajuste = modoEditor ? (progreso.ajustes[p.id]?.[stat] || 0) : 0; // los ajustes solo valen en Modo Editor
  p[stat] = clamp(statsBase[p.id][stat] + Math.floor(progreso.mejoras[p.id]?.[stat] || 0) + ajuste, 1, 99);
}
function aplicarTodasLasStats() {
  poolPalmares.forEach(p => ['saque', 'recepcion', 'armado', 'ataque', 'bloqueo', 'defensa'].forEach(s => { if (statsBase[p.id][s] != null) aplicarStat(p, s); }));
}
aplicarTodasLasStats();
const jugaron = new Set(); // quienes de Palmares jugaron al menos 1 punto en este partido
const STATS = ['saque', 'recepcion', 'armado', 'ataque', 'bloqueo', 'defensa'];
const usoStats = {}; // cuántas veces usó cada estadística cada jugador de Palmares en este partido
function usar(p, stat) {
  if (!p || !statsBase[p.id]) return;
  usoStats[p.id] ??= {};
  usoStats[p.id][stat] = (usoStats[p.id][stat] || 0) + 1;
}

function guardarProgreso() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progreso));
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

// Suma puntos a un jugador y devuelve los que no le cupieron por estar al tope (99)
function darPuntos(p, stat, n) {
  progreso.mejoras[p.id] ??= {};
  const actual = progreso.mejoras[p.id][stat] || 0;
  const sube = Math.max(0, Math.min(n, 99 - statsBase[p.id][stat] - actual));
  progreso.mejoras[p.id][stat] = actual + sube;
  aplicarStat(p, stat);
  return n - sube;
}

// Cada jugador sube 2 estadísticas: la que más usó y otra distinta al azar
function elegirStats(p) {
  const disponibles = STATS.filter(s => p[s] != null);
  const veces = s => usoStats[p.id]?.[s] || 0;
  const max = Math.max(...disponibles.map(veces));
  const principal = azar(disponibles.filter(s => veces(s) === max));
  return [principal, azar(disponibles.filter(s => s !== principal))];
}

// Titulares: +n en sus 2 estadísticas. El resto del plantel: la mitad.
// Si a un titular le toca una estadística que ya está al máximo, el mejor suplente de su puesto
// (si jugó al menos 1 punto) gana esos puntos completos (+n) EN VEZ de la mitad.
function subirStats(n) {
  const titulares = seleccionados.map(t => poolPalmares.find(x => x.id === t.id));
  const suplentes = poolPalmares.filter(p => !titulares.includes(p));
  const mejorDe = {};
  suplentes.forEach(p => { if (!mejorDe[p.rol] || calcularNum(p) > calcularNum(mejorDe[p.rol])) mejorDe[p.rol] = p; });
  const elegidas = new Map(titulares.map(t => [t, elegirStats(t)]));
  const alMaximo = titulares.flatMap(t => elegidas.get(t).filter(s => t[s] >= 99).map(s => ({ rol: t.rol, s })));

  const dar = (p, premios) => `${p.nombre}: ` + Object.entries(premios).map(([s, cant]) => {
    const dado = cant - darPuntos(p, s, cant);
    return dado > 0 ? `${s} +${dado}` : `${s} (al máximo)`;
  }).join(', ');

  const lineasSup = suplentes.map(p => {
    const [a, b] = elegirStats(p);
    const premios = { [a]: n / 2, [b]: n / 2 };
    if (p === mejorDe[p.rol] && jugaron.has(p.id)) {
      const heredadas = [...new Set(alMaximo.filter(x => x.rol === p.rol && p[x.s] != null).map(x => x.s))].slice(0, 2);
      heredadas.forEach(h => {
        if (!(h in premios)) delete premios[[b, a].find(s => s in premios && !heredadas.includes(s))];
        premios[h] = n;
      });
    }
    return dar(p, premios);
  });
  const lineasTit = titulares.map(t => dar(t, Object.fromEntries(elegidas.get(t).map(s => [s, n]))));
  return `Titulares (+${n}): ${lineasTit.join(' | ')}\nSuplentes (+${n / 2}): ${lineasSup.join(' | ')}`;
}

function aplicarMejoraAmistoso() {
  const n = ligaActual.premioAmistoso;
  const detalle = subirStats(n);
  const mejora = { tipo: 'Amistoso', n, detalle };
  progreso.ultimaMejora = mejora;
  guardarProgreso();
  return mejora;
}

// ===== LÍMITE DE AMISTOSOS =====
const ligaDe = rival => LIGAS.find(l => l.rivales.some(r => r.id === rival.id));
const ligaCompletada = liga => liga.rivales.every(r => progreso.rivalesGanados.includes(r.id));
const amistosoAgotado = rival => !modoEditor && ligaCompletada(ligaDe(rival)) && !!progreso.amistososUsados[rival.id];

// Los titulares que presenta un rival
function titularesRival(pool) {
  const sel = [];
  rolesR5.forEach(rol => {
    const c = pool.find(p => p.rol === rol && !sel.includes(p));
    if (c) sel.push(c);
  });
  return sel;
}
function textoPromedios(rival) {
  const t = titularesRival(construirPoolRival(rival));
  const prom = s => Math.round(t.reduce((a, p) => a + p[s], 0) / t.length);
  return `SAQ ${prom('saque')} · REC ${prom('recepcion')} · ARM ${prom('armado')}<br>ATQ ${prom('ataque')} · BLQ ${prom('bloqueo')} · DEF ${prom('defensa')}`;
}

function construirPoolRival(rival) {
  const aj = v => v === null ? null : clamp(v + rival.ovrAjuste, 45, 95);
  return poolRivalBase.map(p => ({
    ...p,
    saque: aj(p.saque), recepcion: aj(p.recepcion), armado: aj(p.armado),
    ataque: aj(p.ataque), bloqueo: aj(p.bloqueo), defensa: aj(p.defensa),
    res: 100
  }));
}

// Mazo de 50 cartas: 3 copias de cada una, salvo las que dicen "copias: 2"
function crearMazo() {
  const mazo = [];
  cartasBase.forEach(c => {
    for (let i = 0; i < (c.copias ?? 3); i++) mazo.push({ ...c, descartable: true });
  });
  return barajar(mazo);
}

let numSet = 1, sacaInicioSet = true, sacaPalmares = true, marcaSaquePendiente = true;
let seleccionados = [];
let opsAtqActuales = [], opsRivActuales = [], objRivActuales = [], cartaAtqRiv = null;

const eqData = {
  palmares: { nombre:'Palmares', cancha:[], libero:{...poolPalmares.find(p=>p.rol==='Libero')}, pila:[], banca:[], mazo:[], usadas:[], mano:[], cartaIdx:null, pts:0, sets:0, cambiosSet:0, quimica:82, color:'#60a5fa', prepUsado:false, paresFIVB:{}, modoNatural:false },
  rival:    { nombre:'Rival',    cancha:[], libero:{}, pila:[], banca:[], mazo:[], usadas:[], mano:[], cartaIdx:null, pts:0, sets:0, cambiosSet:0, quimica:70, color:'#f87171', prepUsado:false, paresFIVB:{}, modoNatural:false }
};

let fase = 0;
let ctxPunto = { calidadRec: 0, ataqueHecho: false, recMayorQueSaq: false, umbralDef: 6, atqKey: null, blqKey: null, rallyCount: 0, malusArm1: {} };
let dueloPaso = null, eleccionAtq = null, eleccionBlq = null, cambioPendiente = null, objetivoBlq = null;

const gastos = [];
let htmlEnergia = '';
function anotarGasto(p, cant) {
  if (!p || cant <= 0) return;
  const clave = `Set ${numSet} · ${eqData.palmares.pts}-${eqData.rival.pts}`;
  let g = gastos[0];
  if (!g || g.clave !== clave) { g = { clave, p: [], r: [] }; gastos.unshift(g); }
  g[p.id[0] === 'p' ? 'p' : 'r'].push(`${p.nombre} <b>-${cant}</b> (queda ${p.res - cant}%)`);
  // se muestra dentro del banquillo para no alargar la pantalla del partido
  htmlEnergia = '<details style="clear:both; margin-top:12px; font-size:12px;"><summary style="cursor:pointer; font-weight:800;">🔋 Gasto de energía (tester)</summary>' + gastos.map(x => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px;border-top:1px solid #334155"><div><b style="color:#60a5fa">${x.clave} · Palmares</b><br>${x.p.join('<br>') || '—'}</div><div><b style="color:#f87171">${eqData.rival.nombre}</b><br>${x.r.join('<br>') || '—'}</div></div>`).join('') + '</details>';
}

function gastarRes(p, cant, eq, esDefSinBloqueo = false, descansarBanca = true, carta = null) {
  if (!p) return;
  let gasto = cant;
  if (p.rol === 'Libero') gasto = esDefSinBloqueo ? COSTOS.liberoDefSinBloqueo : COSTOS.liberoAccion;
  gasto = costoReal(p, gasto, carta);
  anotarGasto(p, Math.min(p.res, gasto));
  p.res = Math.max(0, p.res - gasto);
  if (eq && descansarBanca) {
    eq.banca.forEach(b => recuperarRes(b, COSTOS.bancaDescanso));
    if (eq.libero && eq.libero !== p) recuperarRes(eq.libero, COSTOS.bancaDescanso);
  }
}

// ===== DADOS ANIMADOS =====
const PUNTOS_DADO = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const caraDado = n => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<i class="${PUNTOS_DADO[n].includes(i) ? 'on' : ''}"></i>`).join('');
let cerrarDados = null;

// [nombre, valor] de cada cosa que se suma al dado
const signo = n => n > 0 ? `+${n}` : `${n}`;
const linea = (nombre, n) => n ? [nombre, n] : null;
const lineaStat = (nombre, v) => [`${nombre} ${v}`, mod(v)];

const DADOS_VACIOS = `<div class="versus"><div class="dado-box"><div class="dado vacio">${caraDado(5)}</div></div><div class="dado-vs">VS</div><div class="dado-box rival"><div class="dado vacio">${caraDado(2)}</div></div></div><div class="dado-ayuda">Aquí verás el cálculo de cada jugada</div>`;

function limpiarDados() {
  cerrarDados?.();
  document.getElementById('dados-cuerpo').innerHTML = DADOS_VACIOS;
}

// umbral: en la defensa no hay un segundo dado, se compara contra un número
function mostrarDados(dados, veredicto = '', umbral = null) {
  cerrarDados?.();
  const cuerpo = document.getElementById('dados-cuerpo');
  const totales = dados.map(x => (x.partes || []).filter(Boolean).reduce((s, [, n]) => s + n, x.valor));
  const cajas = dados.map((x, i) => {
    const partes = (x.partes || []).filter(Boolean);
    return `<div class="dado-box ${x.equipo}">
      <div class="dado-texto">${x.texto}</div>
      <div class="dado girando">${caraDado(1)}</div>
      <div class="dado-total"><span class="dado-num">…</span></div>
      <ul class="desglose">${x.partes ? `<li><span>d6</span><b>${x.valor}</b></li>` : ''}${partes.map(([nombre, n]) => `<li><span>${nombre}</span><b>${signo(n)}</b></li>`).join('')}</ul>
    </div>`;
  });
  if (umbral !== null) cajas.push(`<div class="dado-box umbral"><div class="dado-texto">Necesita</div><div class="dado-objetivo">${umbral}</div></div>`);
  const dif = umbral !== null ? totales[0] - umbral : totales.length > 1 ? totales[0] - totales[1] : null;
  cuerpo.innerHTML = `<div class="versus">${cajas.join('<div class="dado-vs">VS</div>')}</div>
    <div class="dado-resultado">${dif === null ? '' : `<span class="dado-dif">Diferencia ${signo(dif)}</span> `}<span class="dado-veredicto">${veredicto}</span></div>`;

  const cubos = [...cuerpo.querySelectorAll('.dado')], numeros = [...cuerpo.querySelectorAll('.dado-num')];
  // mientras giran no se adelanta el resultado ni se puede seguir jugando
  document.body.classList.add('tirando');
  // las caras que se ven al girar son solo decorativas (no tocan el azar de la jugada)
  let giro = 0;
  const rodar = setInterval(() => { giro++; cubos.forEach((d, i) => { d.innerHTML = caraDado((giro * 5 + i * 2) % 6 + 1); }); }, 90);
  const frenar = () => {
    clearInterval(rodar); clearTimeout(parar); cerrarDados = null;
    cubos.forEach((d, i) => { d.classList.remove('girando'); d.innerHTML = caraDado(dados[i].valor); d.dataset.valor = dados[i].valor; numeros[i].textContent = totales[i]; });
    document.body.classList.remove('tirando');
    dispatchEvent(new Event('resize')); // el globo del tutorial vuelve a aparecer
  };
  const parar = setTimeout(frenar, 800);
  cerrarDados = frenar;
}

function log(msg) {
  const el = document.getElementById('log');
  el.innerHTML += msg + '<br>'; el.scrollTop = el.scrollHeight;
}

// Las cartas se muestran recién después de tirar los dados
function revelarCartas(...jugadas) {
  const t = jugadas.filter(([, c]) => c).map(([eq, c]) => `<b>${eq.nombre}</b>: ${c.nombre}`);
  if (t.length) log(`🃏 Cartas reveladas → ${t.join(' · ')}`);
}
function revelarPasivas(...bonos) {
  const t = bonos.flatMap(b => b.activas);
  if (t.length) log(`★ Pasivas: ${t.join(' · ')}`);
}

function robarCarta(eq, esInicial = true) {
  if (eq.mazo.length === 0) return null; // las usadas nunca vuelven al mazo
  const c = eq.mazo.pop();
  c.descartable = esInicial;
  return c;
}
function recargarMano(eq) {
  eq.mano.forEach(c => { c.descartable = true; });
  while (eq.mano.length < MAX_MANO) {
    const c = robarCarta(eq, true);
    if (!c) break;
    eq.mano.push(c);
  }
}
function mandarAUsadas(eq, c) { eq.usadas.push({ ...c }); }

function desbloqueado(id) {
  const i = RIVALES.findIndex(r => r.id === id);
  const g = progreso.rivalesGanados;
  return modoEditor || i === 0 || g.includes(id) || g.includes(RIVALES[i - 1].id);
}

// ===== REGLAS DE CADA LIGA =====
const recargasDe = (liga, esFinal) => esFinal ? liga.recargasFinal : liga.recargas;

function textoRecarga(sets) {
  return sets.length ? `las usadas vuelven al mazo al empezar el set ${sets.join(' y el set ')}` : 'sin recarga de cartas usadas';
}

// Crea (una sola vez) una caja de texto antes del elemento indicado
function caja(id, antesDe) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id; el.className = 'panel';
    el.style.cssText = 'margin:8px 0; font-size:12px; line-height:1.6; text-align:left;';
    const ref = document.getElementById(antesDe);
    ref.parentNode.insertBefore(el, ref);
  }
  return el;
}

// Pantalla de ligas: reglas completas
function renderReglasLiga() {
  const l = ligaActual, n = l.setsParaGanar;
  caja('reglas-liga', 'rivales-grid').innerHTML = `<b>📋 Reglas — ${l.nombre}</b><br>
    🏐 ${n === 1 ? 'Partido a 1 set' : `Gana quien consiga ${n} sets (máximo ${2 * n - 1})`}, con 2 puntos de diferencia<br>
    🎯 Puntos por set: <b>${l.puntosSet}</b> · en la final: <b>${l.puntosFinal}</b><br>
    🃏 Mazo de 50 cartas. Recarga: ${textoRecarga(l.recargas)}<br>
    🏆 En la final: ${textoRecarga(l.recargasFinal)}<br>
    ${n > 1 ? '😮‍💨 Entre sets los jugadores recuperan +25 de resistencia<br>' : ''}
    📈 Premio en 2 estadísticas: partido oficial +${l.premioOficial} (solo la primera victoria) · amistoso +${l.premioAmistoso}<br>
    🤝 Amistosos: sin límite hasta completar la liga; después, 1 por equipo`;
}

// Durante el partido: reglas de este encuentro
function renderReglasPartido() {
  if (!rivalActual) return;
  const l = ligaActual, esFinal = rivalActual.ronda === 'Final', n = l.setsParaGanar;
  const recargas = recargasDe(l, esFinal);
  const proxima = recargas.find(s => s > numSet);
  const html = `📋 <b>${l.nombre} · ${rivalActual.ronda}</b> — Set ${numSet}${n > 1 ? ` (gana ${n} sets, máx. ${2 * n - 1})` : ' (partido único)'} · a <b>${esFinal ? l.puntosFinal : l.puntosSet} puntos</b> con 2 de diferencia<br>
    🃏 ${textoRecarga(recargas)}${recargas.length ? (proxima ? ` · próxima recarga: <b>set ${proxima}</b>` : ' · ya no quedan recargas') : ''}`;
  const draft = caja('reglas-draft', 'r5-slots');
  draft.style.display = numSet === 1 ? '' : 'none';
  draft.innerHTML = html;
  return html;
}

function recargarUsadas() {
  if (!recargasDe(ligaActual, rivalActual.ronda === 'Final').includes(numSet)) return;
  ['palmares', 'rival'].forEach(k => {
    const eq = eqData[k];
    eq.mazo = barajar([...eq.mazo, ...eq.usadas.map(c => ({ ...c, descartable: true }))]);
    eq.usadas = [];
  });
  log(`🔄 <b>Set ${numSet}: las cartas usadas vuelven al mazo.</b>`);
}

function renderRivales() {
  renderReglasLiga();
  const confirmar = document.getElementById('btn-confirmar-equipo');
  confirmar.disabled = !rivalActual;
  confirmar.innerText = rivalActual ? `✔ Confirmar equipo: ${rivalActual.nombre}` : '✔ Confirmar equipo';
  document.getElementById('liga-top-nombre').innerText = ligaActual.nombre;
  const bar = document.getElementById('ligas-bar');
  bar.innerHTML = LIGAS.map(l => `<button type="button" data-lid="${l.id}" class="liga-btn ${l === ligaActual ? 'active' : ''} ${desbloqueado(l.rivales[0].id) ? '' : 'locked'}">${l.nombre}</button>`).join('');
  bar.querySelectorAll('[data-lid]').forEach(b => b.addEventListener('click', () => {
    const l = LIGAS.find(x => x.id === b.dataset.lid);
    if (!desbloqueado(l.rivales[0].id)) return;
    ligaActual = l;
    rivalActual = null;
    renderRivales();
  }));

  const grid = document.getElementById('rivales-grid');
  grid.innerHTML = ligaActual.rivales.map(r => {
    const vencido = progreso.rivalesGanados.includes(r.id);
    return `<div class="rival-card ${desbloqueado(r.id) ? '' : 'locked'} ${vencido ? 'ganado' : ''} ${rivalActual === r && !modoAmistoso ? 'selected' : ''}" data-id="${r.id}">
      <div class="rival-ronda">${r.ronda} ${vencido ? '· ✅ Vencido' : ''}</div>
      <div class="rival-nom">${r.nombre}</div>
      <div class="rival-desc">${r.desc}</div>
      <div style="font-size:10.5px; color:#93c5fd; margin-top:6px;">Lectura bloqueo: ${Math.round(r.probBloqueoInteligente*100)}% · Uso cartas: ${Math.round(r.probUsarCarta*100)}%</div>
      <div style="font-size:10.5px; margin-top:6px;"><b>Promedio titulares</b><br>${textoPromedios(r)}</div>
    </div>`;
  }).join('');
  grid.querySelectorAll('.rival-card').forEach(el => el.addEventListener('click', () => {
    if (desbloqueado(el.dataset.id)) seleccionarRival(el.dataset.id, false);
  }));
}

function renderAmistosos() {
  const grid = document.getElementById('amistosos-grid');
  if (!grid) return;
  const disponibles = RIVALES.filter(r => modoEditor || progreso.rivalesGanados.includes(r.id));
  if (disponibles.length === 0) {
    grid.innerHTML = '<span style="color:var(--muted); font-size:12px;">Aún no has vencido rivales en historia.</span>';
    return;
  }
  grid.innerHTML = disponibles.map(r => {
    const agotado = amistosoAgotado(r);
    const nota = agotado ? ' · ✔ ya jugado' : (ligaCompletada(ligaDe(r)) ? ' · queda 1' : ' · sin límite');
    return `<button type="button" class="sec mini" data-aid="${r.id}" ${agotado ? 'disabled style="opacity:.45;"' : ''}>🤝 ${r.nombre} (${r.ronda})${nota}</button>`;
  }).join('');
  grid.querySelectorAll('[data-aid]').forEach(btn => {
    btn.addEventListener('click', () => seleccionarRival(btn.dataset.aid, true));
  });
}

function seleccionarRival(id, esAmistoso = false) {
  if (esAmistoso && amistosoAgotado(RIVALES.find(r => r.id === id))) return;
  rivalActual = RIVALES.find(r => r.id === id);
  ligaActual = LIGAS.find(l => l.rivales.includes(rivalActual));
  modoAmistoso = esAmistoso;
  poolRivalActual = construirPoolRival(rivalActual);
  poolRivalActual.forEach(p => { resGlobal[p.id] = resMax(p); });
  eqData.rival.nombre = rivalActual.nombre;
  eqData.rival.quimica = rivalActual.quimica;
  eqData.rival.libero = { ...poolRivalActual.find(p => p.rol === 'Libero') };
  document.getElementById('nv-badge').innerText = rivalActual.nombre.toUpperCase();
  document.getElementById('score-top').innerText = `${modoAmistoso ? '[Amistoso] ' : ''}Palmares vs ${rivalActual.nombre}`;
  renderRivales();
}
// El sorteo de cada partido queda guardado hasta que el partido termina (así no se puede repetir recargando)
let sorteoHecho = false;
const claveSorteo = () => (modoAmistoso ? 'amistoso:' : 'oficial:') + rivalActual.id;

function mostrarSorteo() {
  const boton = document.getElementById('btn-sortear'), res = document.getElementById('sorteo-res');
  boton.style.display = numSet === 1 ? '' : 'none';
  boton.disabled = sorteoHecho && !modoEditor;
  if (!sorteoHecho) { res.innerHTML = '🔒 Sortea el saque para elegir tu alineación'; return; }
  const g = sacaPalmares ? eqData.palmares.nombre : rivalActual.nombre;
  res.innerHTML = `🪙 ¡Saca primero en el Set ${numSet}: <span style="color:${sacaPalmares?'#60a5fa':'#f87171'}">${g}</span>!`;
}

function aplicarSorteo(saca) {
  sacaInicioSet = saca;
  sacaPalmares = saca;
  marcaSaquePendiente = true;
  sorteoHecho = true;
}

function sortearSaque() {
  if (numSet !== 1 || (sorteoHecho && !modoEditor)) return;
  aplicarSorteo(tutorial || Math.random() < 0.5); // en el tutorial siempre sacas tú
  progreso.sorteos[claveSorteo()] = sacaInicioSet;
  guardarProgreso();
  mostrarSorteo();
  renderDraft();
}

function irADraftPalmares() {
  if (!rivalActual) return;
  renderReglasPartido();
  seleccionados = [];
  if (numSet === 1) {
    sorteoHecho = false;
    const guardado = progreso.sorteos[claveSorteo()];
    if (typeof guardado === 'boolean') aplicarSorteo(guardado);
  }
  document.getElementById('sorteo-screen').style.display = 'none';
  document.getElementById('set-screen').style.display = 'none';
  document.getElementById('draft-screen').style.display = 'block';
  document.getElementById('draft-titulo').innerText = `Set ${numSet}: Elige los 6 titulares de ${eqData.palmares.nombre} vs ${rivalActual.nombre}`;
  document.getElementById('btn-volver-ligas').style.display = numSet === 1 ? '' : 'none';
  mostrarSorteo();
  renderDraft();
  if (tutorial) { document.getElementById('btn-volver-ligas').style.display = 'none'; guia('draft'); }
}

function volverALigas() {
  document.getElementById('draft-screen').style.display = 'none';
  document.getElementById('sorteo-screen').style.display = 'block';
  renderRivales();
}

function renderDraft() {
  document.getElementById('r5-slots').innerHTML = rolesR5.map((rol, i) => {
    const p = seleccionados[i];
    return `<div class="r5-slot ${p ? 'filled' : ''}">
      <div style="color:var(--muted); font-weight:700;">Z${i+1} · ${rol}</div>
      <div style="margin-top:4px; font-weight:800;">${p ? p.nombre : '— Vacío —'}</div>
    </div>`;
  }).join('');
  const grid = document.getElementById('draft-grid');
  grid.innerHTML = miPool().filter(p => p.rol !== 'Libero').map(p => {
    const selIdx = seleccionados.findIndex(x => x && x.id === p.id);
    return cartaJugador(p, { completa: true, res: resGlobal[p.id], arriba: selIdx >= 0 ? `✅ Titular Z${selIdx+1}` : 'Disponible', clases: `p-card ${selIdx >= 0 ? 'selected' : ''}`, attrs: `data-id="${p.id}"` });
  }).join('');
  grid.querySelectorAll('.p-card').forEach(el => {
    el.addEventListener('click', () => toggleJugador(el.dataset.id));
  });
  grid.classList.toggle('bloqueado', !sorteoHecho);
  document.getElementById('btn-auto-draft').disabled = !sorteoHecho;
  document.getElementById('btn-reset-draft').disabled = !sorteoHecho;
  document.getElementById('btn-confirmar-draft').disabled = !sorteoHecho || seleccionados.filter(Boolean).length !== 6;
}

function toggleJugador(id) {
  if (!sorteoHecho) return;
  const idx = seleccionados.findIndex(x => x && x.id === id);
  if (idx >= 0) seleccionados[idx] = null;
  else {
    const j = poolPalmares.find(x => x.id === id);
    const k = rolesR5.findIndex((r, i) => r === j.rol && !seleccionados[i]);
    if (k >= 0) seleccionados[k] = j;
  }
  renderDraft();
}

function autoDraft() {
  if (!sorteoHecho) return;
  seleccionados = [];
  rolesR5.forEach(rol => {
    const c = miPool().find(p => p.rol === rol && !seleccionados.includes(p));
    if (c) seleccionados.push(c);
  });
  renderDraft();
}
function resetDraft() { seleccionados = []; renderDraft(); }

function prepararEquipo(eq, titulares, pool) {
  eq.cancha = titulares.map(p => ({ ...p, res: resGlobal[p.id] }));
  const usados = new Set(titulares.map(p => p.id));
  eq.pila = barajar(pool.filter(p => p.rol !== 'Libero' && !usados.has(p.id))).map(p => ({ ...p, res: resGlobal[p.id] }));
  eq.banca = []; eq.cambiosSet = 0; eq.paresFIVB = {}; eq.pts = 0; eq.cartaIdx = null; eq.modoNatural = false;
  if (numSet === 1) { eq.mazo = crearMazo(); eq.usadas = []; eq.mano = []; }
  recargarMano(eq);
}

function confirmarDraft() {
  const pal = eqData.palmares, riv = eqData.rival;
  const rivSel = titularesRival(poolRivalActual);
  // en una liga completada, el amistoso se gasta al empezar el partido
  if (numSet === 1 && modoAmistoso && !tutorial && !modoEditor && ligaCompletada(ligaActual)) {
    progreso.amistososUsados[rivalActual.id] = true;
    guardarProgreso();
  }
  prepararEquipo(pal, seleccionados, miPool());
  prepararEquipo(riv, rivSel, poolRivalActual);
  if (tutorial) {
    riv.cancha = rotarEquipo(rotarEquipo(rotarEquipo(riv.cancha))); // armador rival en la red
    pal.mano = ['Calambrón', 'Saque Dirigido', 'Bloqueo con la Cara', 'Defensa en Plancha', 'Block-Out', 'Cruce Rápido', 'Pipe / Zaguero']
      .map(nombre => ({ ...cartasBase.find(c => c.nombre === nombre), descartable: true }));
  }

  document.getElementById('draft-screen').style.display = 'none';
  document.getElementById('match-screen').style.display = 'block';
  log(`<hr style="border-color:#f59e0b"><b>=== SET ${numSet}: ${pal.nombre} vs ${riv.nombre} (Saca: ${sacaPalmares?pal.cancha[0].nombre:riv.cancha[0].nombre}) ===</b>`);
  limpiarDados();
  prepararNuevoPunto();
}

function aplicarEfectoPrep(eqProp, eqRiv, c) {
  if (c.nombre === 'Tiempo Técnico' || c.nombre === 'Gatorade') eqProp.cancha.forEach(p => recuperarRes(p, 20));
  else if (c.nombre === 'Calambrón') {
    const fuera = centralFuera(eqRiv === eqData.palmares ? 'palmares' : 'rival');
    gastarRes(tutorial ? eqRiv.cancha.find(p => p.rol === 'Armador') : azar(eqRiv.cancha.filter(p => p !== fuera)), 20, eqRiv);
  }
  else if (c.nombre === 'Comer una Pizza') { eqProp.quimica = Math.min(100, eqProp.quimica + 10); eqProp.cancha.forEach(p => recuperarRes(p, 15)); }
  else if (c.nombre === 'Hinchada a Favor') { eqProp.quimica = Math.min(100, eqProp.quimica + 15); if (eqProp.mano.length < MAX_MANO) { const ex = robarCarta(eqProp, false); if (ex) eqProp.mano.push(ex); } }
  else if (c.nombre === 'Pastilla Cafeína') { recuperarRes(eqProp.cancha[0], 15); eqProp.cafeina = true; }
}

function iaIntentarPrep() {
  const riv = eqData.rival;
  if (tutorial || riv.prepUsado) return;
  const resProm = riv.cancha.reduce((s, p) => s + p.res, 0) / 6;
  const idxPrep = riv.mano.findIndex(c => c.tipo === 'Prep');
  if (idxPrep >= 0 && (resProm < 65 || Math.random() < rivalActual.probUsarCarta * 0.5)) {
    const c = riv.mano.splice(idxPrep, 1)[0];
    mandarAUsadas(riv, c);
    riv.prepUsado = true;
    aplicarEfectoPrep(riv, eqData.palmares, c);
    log(`🤖 <b>${riv.nombre}</b> usó Prep <b>${c.nombre}</b>.`);
  }
}

function pasadaLegal(eq) { return eq.cancha.slice(1, 4).some(p => p.rol === 'Armador'); }
function pipeLegal(eq) { return [0, 4, 5].some(i => eq.cancha[i].rol === 'Punta'); } // necesita un punta zaguero

function iaIntentarCartaPorTipo(tipo) {
  if (tipo === 'Prep') return null;
  const riv = eqData.rival;
  if (tutorial) return tipo === 'Ataque' ? { ...cartasBase.find(c => c.nombre === 'Pasada de 2da') } : null;
  if (Math.random() > rivalActual.probUsarCarta) return null;
  const idx = riv.mano.findIndex(c => c.tipo === tipo && (c.nombre !== 'Pasada de 2da' || pasadaLegal(riv)) && (c.nombre !== 'Pipe / Zaguero' || pipeLegal(riv)));
  if (idx < 0) return null;
  const c = riv.mano.splice(idx, 1)[0];
  mandarAUsadas(riv, c);
  return c;
}

function iaElegirZonaAtaque(opciones) {
  if (Math.random() < 0.55) {
    return opciones.reduce((mejor, op) => (mod(op.stat) + penRes(op.jugador)) > (mod(mejor.stat) + penRes(mejor.jugador)) ? op : mejor, opciones[0]);
  }
  return azar(opciones);
}

function iaRevisarCambios() {
  const riv = eqData.rival;
  if (riv.cambiosSet >= 6 || riv.banca.length === 0) return;
  for (let ci = 0; ci < riv.cancha.length; ci++) {
    const tit = riv.cancha[ci];
    if (tit.res > rivalActual.umbralCambioRes) continue;
    const bi = riv.banca.findIndex(s => s.res >= 65 && s.rol === tit.rol && ((!riv.paresFIVB[tit.id] && !riv.paresFIVB[s.id]) || (riv.paresFIVB[tit.id]?.parId === s.id && riv.paresFIVB[s.id]?.parId === tit.id && riv.paresFIVB[s.id].regresos < 1)));
    if (bi < 0) continue;
    const entra = riv.banca.splice(bi, 1)[0];
    riv.cancha[ci] = entra; riv.banca.push(tit); riv.cambiosSet++;
    riv.paresFIVB[tit.id] = { parId: entra.id, regresos: riv.paresFIVB[tit.id] ? riv.paresFIVB[tit.id].regresos + 1 : 0 };
    riv.paresFIVB[entra.id] = { parId: tit.id, regresos: riv.paresFIVB[entra.id] ? riv.paresFIVB[entra.id].regresos + 1 : 0 };
    log(`🤖 Cambio FIVB en <b>${riv.nombre}</b> (${riv.cambiosSet}/6): entra <b>${entra.nombre}</b> por <b>${tit.nombre}</b>.`);
    return;
  }
}

function obtenerCanchaVisual(eq, eqKey) {
  let arr = [...eq.cancha];
  const estaSacando = (eqKey === 'palmares') === sacaPalmares;
  const armEn1Recibiendo = !estaSacando && arr[0]?.rol === 'Armador' && ctxPunto.rallyCount === 0 && !ctxPunto.ataqueHecho;

  if (eq.modoNatural && !marcaSaquePendiente && !armEn1Recibiendo) {
    const del = [arr[1], arr[2], arr[3]], zag = [arr[0], arr[4], arr[5]];
    const z2 = del.find(p => p.rol === 'Opuesto') || del.find(p => p.rol === 'Armador') || del[0];
    const restDel = del.filter(p => p !== z2);
    const z3 = restDel.find(p => p.rol === 'Central') || restDel[0];
    const z4 = restDel.find(p => p !== z3) || del[2];
    const z1 = zag.find(p => p.rol === 'Armador') || zag.find(p => p.rol === 'Opuesto') || zag[0];
    const restZag = zag.filter(p => p !== z1);
    const z6 = restZag.find(p => p.rol === 'Punta') || restZag[0];
    const z5 = restZag.find(p => p !== z6) || zag[2];
    arr = [z1, z2, z3, z4, z5, z6];
  }

  const centralSacando = estaSacando && eq.cancha[0].rol === 'Central';
  let liberoEnCancha = false, centralEnBanca = null;
  const slots = arr.map((p, i) => {
    const esZaguero = (i === 0 || i === 4 || i === 5);
    if (!centralSacando && !liberoEnCancha && p.rol === 'Central' && esZaguero) {
      liberoEnCancha = true; centralEnBanca = p;
      return { player: eq.libero, realIdx: -1, esLibero: true };
    }
    return { player: p, realIdx: eq.cancha.indexOf(p), esLibero: false };
  });
  return { slots, liberoEnCancha, centralEnBanca };
}

// Central que está en la banca porque entró el líbero (o null)
function centralFuera(eqKey) {
  return obtenerCanchaVisual(eqData[eqKey], eqKey).centralEnBanca;
}

function agregarSuplenteAutomatico(eqKey) {
  const eq = eqData[eqKey];
  if (eq.pila.length === 0) return;
  eq.banca.push(eq.pila.splice(Math.floor(Math.random() * eq.pila.length), 1)[0]);
}

function iniciarCambio(bancaIdx) {
  if (fase !== 4 || eqData.palmares.cambiosSet >= 6) return;
  cambioPendiente = (cambioPendiente === bancaIdx) ? null : bancaIdx;
  renderPartido();
}

function completarCambio(eqKey, canchaIdx) {
  if (eqKey !== 'palmares' || canchaIdx < 0 || fase !== 4 || cambioPendiente === null) return;
  const eq = eqData.palmares;
  const sale = eq.cancha[canchaIdx], entra = eq.banca[cambioPendiente];
  const regSale = eq.paresFIVB[sale.id], regEntra = eq.paresFIVB[entra.id];
  if (regSale && regSale.parId !== entra.id) { log(`🚫 Cambio ilegal FIVB.`); cambioPendiente = null; renderPartido(); return; }
  if (regEntra && (regEntra.parId !== sale.id || regEntra.regresos >= 1)) { log(`🚫 Reingreso ilegal FIVB.`); cambioPendiente = null; renderPartido(); return; }

  eq.banca.splice(cambioPendiente, 1); eq.cancha[canchaIdx] = entra; eq.banca.push(sale); eq.cambiosSet++;
  if (!regSale && !regEntra) {
    eq.paresFIVB[sale.id] = { parId: entra.id, regresos: 0 };
    eq.paresFIVB[entra.id] = { parId: sale.id, regresos: 0 };
  } else {
    eq.paresFIVB[sale.id].regresos++; eq.paresFIVB[entra.id].regresos++;
  }
  cambioPendiente = null;
  log(`⇄ Cambio FIVB (${eq.cambiosSet}/6) en <b>${eq.nombre}</b>: entra <b>${entra.nombre}</b> por <b>${sale.nombre}</b>.`);
  renderPartido();
}

function esPrimerTurnoDelPunto() { return fase === 0 || fase === 1; }
function cartaEsUsableEnFase(c) {
  if (!c) return false;
  if (c.tipo === 'Prep') return fase === 0 && !eqData.palmares.prepUsado;
  if (fase === 1) return sacaPalmares && c.tipo === 'Saque';
  if (fase === 2 && dueloPaso === 'atq') return c.tipo === 'Ataque' && (c.nombre !== 'Pasada de 2da' || pasadaLegal(eqData.palmares)) && (c.nombre !== 'Pipe / Zaguero' || pipeLegal(eqData.palmares));
  if (fase === 2 && dueloPaso === 'blq') return c.tipo === 'Bloqueo';
  if (fase === 3) return c.tipo === 'Defensa' && ctxPunto.blqKey === 'palmares';
  return false;
}

function descartarCarta(ev, idx) {
  ev.stopPropagation();
  if (!esPrimerTurnoDelPunto()) return;
  const eq = eqData.palmares, c = eq.mano[idx];
  if (!c || !c.descartable) return;
  const nueva = robarCarta(eq, false);
  if (!nueva) { log('🚫 No quedan cartas en el mazo para cambiar.'); return; }
  eq.mano[idx] = nueva;
  // la carta cambiada vuelve al mazo en una posición al azar
  eq.mazo.splice(Math.floor(Math.random() * (eq.mazo.length + 1)), 0, c);
  if (eq.cartaIdx === idx) eq.cartaIdx = null;
  log(`🔁 Cambiaste <b>${c.nombre}</b> por <b>${nueva.nombre}</b>.`);
  renderPartido();
}

function seleccionarCarta(idx) {
  const eq = eqData.palmares, c = eq.mano[idx];
  if (!c || !cartaEsUsableEnFase(c)) return;
  if (c.tipo === 'Prep') {
    eq.mano.splice(idx, 1); mandarAUsadas(eq, c); eq.cartaIdx = null; eq.prepUsado = true;
    aplicarEfectoPrep(eq, eqData.rival, c);
    log(`⏱️ Prep en Fase 0: <b>${c.nombre}</b>.`);
    renderPartido(); return;
  }
  eq.cartaIdx = eq.cartaIdx === idx ? null : idx;
  renderPartido();
  if (fase === 2 && dueloPaso === 'atq') mostrarDuelo();
}

function consumirCartaPalmares(tipoPermitido) {
  const eq = eqData.palmares;
  if (eq.cartaIdx === null) return null;
  const c = eq.mano[eq.cartaIdx];
  if (c.tipo !== tipoPermitido) return null;
  eq.mano.splice(eq.cartaIdx, 1); mandarAUsadas(eq, c); eq.cartaIdx = null;
  return c;
}

function obtenerOpcionesAtaque(eq, cartaAtq) {
  const slots = obtenerCanchaVisual(eq, eq === eqData.palmares ? 'palmares' : 'rival').slots;
  return opcionesBase(eq, cartaAtq).map(o => {
    const i = slots.findIndex(s => s.player === o.jugador);
    const zona = cartaAtq && cartaAtq.nombre === 'Pipe / Zaguero' ? 'Z6' : (i < 0 ? o.zona : 'Z' + (i + 1));
    return { ...o, zona, etiqueta: o.etiqueta.replace(/^Z\d/, zona) };
  });
}

function opcionesBase(eq, cartaAtq) {
  const delanteros = [eq.cancha[1], eq.cancha[2], eq.cancha[3]], zagueros = [eq.cancha[0], eq.cancha[4], eq.cancha[5]];
  const armador = eq.cancha.find(p => p.rol === 'Armador') || eq.cancha[0];
  const opuesto = eq.cancha.find(p => p.rol === 'Opuesto') || delanteros[0];
  const puntaDel = delanteros.find(p => p.rol === 'Punta') || eq.cancha[3];
  const puntaZag = zagueros.find(p => p.rol === 'Punta') || eq.cancha[5];
  const centralDel = delanteros.find(p => p.rol === 'Central') || eq.cancha[2];
  const opCentral = { zona: 'Z3', jugador: centralDel, etiqueta: `Z3: ${centralDel.nombre} (Cen)`, stat: centralDel.ataque };
  const opPunta = { zona: 'Z4', jugador: puntaDel, etiqueta: `Z4: ${puntaDel.nombre} (Pta)`, stat: puntaDel.ataque };
  if (cartaAtq?.nombre === 'Cruce Rápido') return [opCentral];
  if (cartaAtq?.nombre === 'Cruce Falso') return [opCentral, opPunta];
  if (cartaAtq?.nombre === 'Pasada de 2da') return [{ zona: 'Z3', jugador: armador, etiqueta: `Pasada de 2da: ${armador.nombre}`, stat: armador.armado }];
  if (cartaAtq?.nombre === 'Pipe / Zaguero') return [{ zona: 'Z4', jugador: puntaZag, etiqueta: `Pipe Z6: ${puntaZag.nombre}`, stat: puntaZag.ataque }];
  const opEsDel = delanteros.includes(opuesto);
  const opciones = [{ zona: opEsDel ? 'Z2' : 'Z4', jugador: opuesto, etiqueta: `${opEsDel ? 'Z2' : 'Z4'}: ${opuesto.nombre} (Op)`, stat: opuesto.ataque }];
  if (ctxPunto.recMayorQueSaq) opciones.push(opCentral);
  opciones.push(opPunta);
  return opciones;
}

function obtenerBloqueadorReal(eqBlqKey, zonaCubierta) {
  const nat = obtenerCanchaVisual(eqData[eqBlqKey], eqBlqKey).slots;
  if (zonaCubierta === 'Z4' || zonaCubierta === 'Z5') return { jugador: nat[1].player, zona: 'Z2' };
  if (zonaCubierta === 'Z2' || zonaCubierta === 'Z1') return { jugador: nat[3].player, zona: 'Z4' };
  return { jugador: nat[2].player, zona: 'Z3' };
}

function obtenerDefensoresPorRol(eq, estaSacando) {
  const zagueros = [eq.cancha[0], eq.cancha[4], eq.cancha[5]];
  const fuera = centralFuera(eq === eqData.palmares ? 'palmares' : 'rival');
  const enCancha = zagueros.filter(p => p !== fuera);
  const opArm = zagueros.find(p => p.rol === 'Opuesto' || p.rol === 'Armador') || enCancha[0];
  const puntaZ = zagueros.find(p => p.rol === 'Punta') || enCancha.find(p => p !== opArm) || opArm;
  const centralZ1Sac = estaSacando && eq.cancha[0].rol === 'Central';
  return [
    { jugador: opArm, zona: 'Z1' },
    { jugador: puntaZ, zona: 'Z6' },
    { jugador: centralZ1Sac ? eq.cancha[0] : eq.libero, zona: 'Z5' }
  ];
}

function prepararNuevoPunto() {
  fase = 0; dueloPaso = null; eleccionAtq = null; eleccionBlq = null; cambioPendiente = null;
  ctxPunto = { calidadRec: 0, ataqueHecho: false, recMayorQueSaq: false, umbralDef: 6, atqKey: null, blqKey: null, rallyCount: 0, malusArm1: {} };
  ['palmares', 'rival'].forEach(k => { eqData[k].prepUsado = false; eqData[k].cafeina = false; recargarMano(eqData[k]); agregarSuplenteAutomatico(k); });
  iaIntentarPrep();
  actualizarBannerFase(); renderPartido();
}

function actualizarBannerFase() {
  const t = document.getElementById('fase-titulo'), d = document.getElementById('fase-desc'), b = document.getElementById('btn-fase');
  b.disabled = false; b.style.display = '';
  const sacNombre = sacaPalmares ? eqData.palmares.cancha[0].nombre : eqData.rival.cancha[0].nombre;
  if (fase === 0) {
    t.innerHTML = `<span class="turno-chip" style="background:#1d4ed8">TU TURNO</span> SET ${numSet} · FASE 0: PREPARACIÓN (Saca ${sacNombre})`;
    d.innerText = `Usa 1 carta de Prep o cambia cartas (×) antes del saque.`;
    b.innerText = sacaPalmares ? '▶ Listo, ir a tu Saque' : '🎲 Resolver Saque Rival';
  } else if (fase === 1) {
    t.innerHTML = `<span class="turno-chip" style="background:#1d4ed8">SAQUE: ${sacNombre}</span> SET ${numSet} · FASE 1`;
    d.innerText = `Activa una carta de Saque si quieres y toca a ${sacNombre} para sacar (ACE ≥ +4).`;
    b.innerText = '🎲 Tirar Saque';
    if (sacaPalmares) { b.disabled = true; b.innerText = 'Toca a tu sacador'; }
  } else if (fase === 2) {
    const r = ctxPunto.rallyCount > 0 ? ` (Contraataque #${ctxPunto.rallyCount})` : '';
    const ataco = ctxPunto.atqKey === 'palmares';
    t.innerHTML = `<span class="turno-chip" style="background:#312e81">${ataco ? '⚔️ ATACAS' : '🧱 BLOQUEAS'}</span> SET ${numSet} · FASE 2${r}`;
    const carta = ataco && cartaActiva() ? ` Carta activa: ${cartaActiva().nombre}.` : '';
    d.innerText = (ataco ? 'Toca al jugador iluminado con el que quieres atacar.' : 'Toca al rival iluminado al que quieres bloquear. El rival no muestra su jugada.') + carta;
    b.disabled = true; b.innerText = 'Elige un jugador';
  } else if (fase === 3) {
    const defSoyYo = ctxPunto.blqKey === 'palmares';
    t.innerHTML = `<span class="turno-chip" style="background:${defSoyYo?'#1d4ed8':'#b91c1c'}">${defSoyYo?'DEFIENDES':'DEFIENDE IA'}</span> SET ${numSet} · FASE 3 (umbral ${ctxPunto.umbralDef})`;
    d.innerText = defSoyYo ? 'Activa una carta de Defensa si quieres y tira. Quién defiende sale al azar.' : `${eqData.rival.nombre} intentará defender.`;
    b.innerText = '🛡️ Tirar Defensa';
  } else if (fase === 5) {
    t.innerHTML = `🏁 FIN DEL SET ${numSet}`;
    d.innerText = 'Revisa la última jugada y sigue.';
    b.innerText = '▶ Ver resultado';
  } else {
    t.innerHTML = `FIN DE PUNTO (SET ${numSet})`;
    d.innerText = 'Cambios FIVB (⇄) habilitados ahora si quieres rotar suplentes.';
    b.innerText = '▶ Siguiente Punto';
  }
}

// Quiénes pueden atacar según lo que se ve en la cancha (sin saber la carta)
function posiblesAtacantes(eqKey) {
  return obtenerCanchaVisual(eqData[eqKey], eqKey).slots
    .map((s, i) => ({ jugador: s.player, zona: 'Z' + (i + 1), delantero: i >= 1 && i <= 3, lib: s.esLibero }))
    .filter(o => !o.lib && (o.delantero || o.jugador.rol === 'Punta' || o.jugador.rol === 'Opuesto'))
    .map(o => !o.delantero && o.jugador.rol === 'Punta' ? { ...o, zona: 'Z6' } : o);
}

const cartaActiva = () => eqData.palmares.cartaIdx !== null ? eqData.palmares.mano[eqData.palmares.cartaIdx] : null;

function mostrarDuelo() {
  if (ctxPunto.atqKey === 'palmares') {
    dueloPaso = 'atq';
    opsAtqActuales = obtenerOpcionesAtaque(eqData.palmares, cartaActiva());
  } else {
    dueloPaso = 'blq';
    cartaAtqRiv = iaIntentarCartaPorTipo('Ataque');
    opsRivActuales = obtenerOpcionesAtaque(eqData.rival, cartaAtqRiv);
    objRivActuales = posiblesAtacantes('rival').filter(o => !tutorial || o.jugador.rol === 'Armador');
  }
  actualizarBannerFase(); renderPartido();
}

// Qué jugadores se iluminan ahora, qué stat usan y qué pasa al tocarlos
function accionesJugadores() {
  const m = new Map(), pal = eqData.palmares;
  if (fase === 1 && sacaPalmares) {
    m.set(pal.cancha[0], { stat: 'saque', click: avanzarFase, texto: '👆 Sacar' });
  } else if (fase === 2 && dueloPaso === 'atq' && ctxPunto.atqKey === 'palmares') {
    const carta = cartaActiva()?.nombre;
    const stat = carta === 'Dejada / Amague' ? null : (carta === 'Pasada de 2da' ? 'armado' : 'ataque');
    opsAtqActuales.forEach((op, i) => m.set(op.jugador, { stat, click: () => jugadorEligeAtaque(i), texto: `👆 Atacar (${op.zona})` }));
    const armador = ctxPunto.armaEmergencia ? pal.libero : pal.cancha.find(p => p.rol === 'Armador');
    if (stat === 'ataque' && armador && !m.has(armador)) m.set(armador, { stat: 'armado', texto: 'Arma la jugada' });
  } else if (fase === 2 && dueloPaso === 'blq' && ctxPunto.atqKey === 'rival') {
    objRivActuales.forEach((o, i) => {
      const b = obtenerBloqueadorReal('palmares', o.zona).jugador;
      if (!m.has(b)) m.set(b, { stat: 'bloqueo', texto: 'Puede saltar' });
      m.set(o.jugador, { click: () => jugadorEligeBloqueo(i), texto: `👆 Bloquear (${o.zona}${o.delantero ? '' : ', zaguero'})`, nota: `salta ${b.nombre} · BLQ ${b.bloqueo}` });
    });
  } else if (fase === 3 && ctxPunto.blqKey === 'palmares') {
    obtenerDefensoresPorRol(pal, sacaPalmares).forEach(d => m.set(d.jugador, { stat: 'defensa', texto: 'Puede defender' }));
  }
  return m;
}

function jugadorEligeAtaque(i) {
  eleccionAtq = opsAtqActuales[i];
  if (tutorial) { // el rival se equivoca al bloquear y no aprende nada del tutorial
    objetivoBlq = posiblesAtacantes('palmares').find(o => o.jugador !== eleccionAtq.jugador);
    eleccionBlq = zonaEspejo(objetivoBlq.zona);
    resolverDueloFase2();
    return;
  }
  // La IA elige a quién bloquear SIN mirar tu carta
  const sinCarta = obtenerOpcionesAtaque(eqData.palmares, null);
  const memoria = progreso.ia[rivalActual.id] ??= memoriaNueva(); // cada equipo recuerda solo sus propios partidos
  objetivoBlq = Math.random() < rivalActual.probBloqueoInteligente
    ? elegirBloqueo(sinCarta.map(o => ({ ...o, rol: o.jugador.rol, amenaza: mod(o.stat) + penRes(o.jugador) })), memoria)
    : azar(posiblesAtacantes('palmares'));
  recordarAtaque(memoria, eleccionAtq.jugador.rol); // se anota DESPUÉS de decidir
  guardarProgreso();
  eleccionBlq = zonaEspejo(objetivoBlq.zona);
  resolverDueloFase2();
}

function jugadorEligeBloqueo(i) {
  objetivoBlq = objRivActuales[i];
  eleccionBlq = zonaEspejo(objetivoBlq.zona);
  eleccionAtq = iaElegirZonaAtaque(opsRivActuales);
  resolverDueloFase2();
}

function avanzarFase() {
  if (fase === 5) { finPendiente?.(); finPendiente = null; return; }
  if (fase === 4) { prepararNuevoPunto(); return; }
  const sacKey = sacaPalmares ? 'palmares' : 'rival', recKey = sacaPalmares ? 'rival' : 'palmares';
  if (fase === 0 && sacaPalmares) { fase = 1; actualizarBannerFase(); renderPartido(); return; }
  if (ctxPunto.atqKey === null) {
    fase = 1;
    log(`<hr style="border-color:#334155"><b>--- Nuevo Punto (Set ${numSet}: ${eqData.palmares.pts}-${eqData.rival.pts}) ---</b>`);
    const eqSac = eqData[sacKey], eqRec = eqData[recKey];
    const cartaSaq = sacKey === 'palmares' ? consumirCartaPalmares('Saque') : iaIntentarCartaPorTipo('Saque');
    const sacador = eqSac.cancha[0];
    const recs = obtenerReceptores(eqRec);
    const receptor = cartaSaq?.nombre === 'Saque Dirigido' ? recs.sort((a,b)=>a.recepcion-b.recepcion)[0] : azar(recs);
    const dadoSaq = tutorial ? 2 : d6(), dadoRec = tutorial ? 6 : d6();
    const dadoSacador = { texto: `Saque · ${sacador.nombre}`, valor: dadoSaq, equipo: sacKey };
    const costoSaq = cartaSaq?.nombre === 'Saque con Salto' ? COSTOS.saqueSalto : COSTOS.accion;
    if (cartaSaq?.nombre === 'Saque con Salto' && dadoSaq === 1) {
      usar(sacador, 'saque');
      gastarRes(sacador, costoSaq, eqSac);
      log(`1) Saca <b>${sacador.nombre}</b> (d6: ${dadoSaq})`);
      revelarCartas([eqSac, cartaSaq]);
      log('¡1 natural con Saque con Salto = falta!');
      mostrarDados([dadoSacador], '1 natural con Saque con Salto: falta');
      cerrarPunto(recKey, 'Error de saque'); return;
    }
    const slotRec = obtenerCanchaVisual(eqRec, recKey).slots.findIndex(s => s.player === receptor);
    const pasSaq = bonoPasiva(sacador, { accion: 'saque', eq: eqSac, rival: eqRec, dado: dadoSaq });
    const pasRec = bonoPasiva(receptor, { accion: 'recepcion', eq: eqRec, rival: eqSac, dado: dadoRec, zona: 'Z' + (slotRec + 1) });
    const tSaq = dadoSaq + mod(sacador.saque) + penRes(sacador) + (cartaSaq ? cartaSaq.bono : 0) + pasSaq.total;
    const tRec = dadoRec + mod(receptor.recepcion) + penRes(receptor) + pasRec.total;
    usar(sacador, 'saque'); usar(receptor, 'recepcion');
    gastarRes(sacador, costoSaq, eqSac);
    gastarRes(receptor, COSTOS.accion, eqRec);
    log(`1) Saca <b>${sacador.nombre}</b> (${eqSac.nombre}, d6: ${dadoSaq}) · Recibe <b>${receptor.nombre}</b> (d6: ${dadoRec})`);
    revelarCartas([eqSac, cartaSaq]);
    revelarPasivas(pasSaq, pasRec);
    log(`   Saque: <b>${tSaq}</b> vs Recepción: <b>${tRec}</b>`);
    mostrarDados([
      { ...dadoSacador, partes: [lineaStat('Saque', sacador.saque), linea('Cansancio', tSaq - dadoSaq - mod(sacador.saque) - (cartaSaq?.bono || 0) - pasSaq.total), linea(cartaSaq?.nombre, cartaSaq?.bono), linea('Pasiva', pasSaq.total)] },
      { texto: `Recepción · ${receptor.nombre}`, valor: dadoRec, equipo: recKey, partes: [lineaStat('Recepción', receptor.recepcion), linea('Cansancio', tRec - dadoRec - mod(receptor.recepcion) - pasRec.total), linea('Pasiva', pasRec.total)] }
    ], tSaq - tRec >= 4 ? '¡ACE! Punto directo del saque' : tRec - tSaq >= 2 ? '¡Recepción perfecta! El ataque sale con +2' : tRec < tSaq ? 'Recepción incómoda: el ataque sale con -1' : 'Recepción correcta: sigue el juego');
    if (tSaq - tRec >= 4) { cerrarPunto(sacKey, 'ACE'); return; }

    marcaSaquePendiente = false;
    eqSac.modoNatural = true;
    eqRec.modoNatural = true;

    ctxPunto.atqKey = recKey; ctxPunto.blqKey = sacKey; ctxPunto.rallyCount = 0;
    ctxPunto.recMayorQueSaq = tRec > tSaq;
    ctxPunto.calidadRec = (cartaSaq?.nombre === 'Saque en Cinta' && tSaq - tRec >= 0 && tSaq - tRec <= 1) ? -2 : (tRec - tSaq >= 2 ? 2 : (tRec < tSaq ? -1 : 0));
    ctxPunto.malusArm1 = calcularMalusArmadorEn1Recepcion(eqRec);
    fase = 2; mostrarDuelo();
  } else if (fase === 3) {
    const defKey = ctxPunto.blqKey, atqKey = ctxPunto.atqKey;
    const eqDef = eqData[defKey];
    const cartaDef = defKey === 'palmares' ? consumirCartaPalmares('Defensa') : iaIntentarCartaPorTipo('Defensa');
    const defensores = obtenerDefensoresPorRol(eqDef, defKey === sacKey);
    const defInfo = tutorial ? defensores[2] : azar(defensores);
    const dadoDef = tutorial ? 4 : d6();
    const eqOtro = eqData[atqKey];
    const pasDef = bonoPasiva(defInfo.jugador, { accion: 'defensa', eq: eqDef, rival: eqOtro, dado: dadoDef, zona: defInfo.zona });
    const tDef = dadoDef + mod(defInfo.jugador.defensa) + penRes(defInfo.jugador) + (cartaDef ? cartaDef.bono : 0) + pasDef.total;
    usar(defInfo.jugador, 'defensa');
    gastarRes(defInfo.jugador, COSTOS.defSinBloqueo, eqDef, true);
    const fuera = [centralFuera('palmares'), centralFuera('rival')];
    [...eqData.palmares.cancha, ...eqData.rival.cancha].forEach(p => {
      if (p === defInfo.jugador || fuera.includes(p)) return;
      const gasto = costoReal(p, COSTOS.rally);
      anotarGasto(p, Math.min(p.res, gasto));
      p.res = Math.max(0, p.res - gasto);
    });
    const salva = (cartaDef?.nombre === 'Defensa con el Pie' && dadoDef >= 5) || tDef >= ctxPunto.umbralDef;
    log(`3) Rally → Defiende <b>${defInfo.jugador.nombre}</b> (${defInfo.zona}, d6: ${dadoDef})`);
    revelarCartas([eqDef, cartaDef]);
    revelarPasivas(pasDef);
    log(`   Defensa: <b>${tDef}</b> vs umbral ${ctxPunto.umbralDef}`);
    mostrarDados([{ texto: `Defensa · ${defInfo.jugador.nombre}`, valor: dadoDef, equipo: defKey, partes: [lineaStat('Defensa', defInfo.jugador.defensa), linea('Cansancio', tDef - dadoDef - mod(defInfo.jugador.defensa) - (cartaDef?.bono || 0) - pasDef.total), linea(cartaDef?.nombre, cartaDef?.bono), linea('Pasiva', pasDef.total)] }],
      salva ? '¡Defendido! Sigue el punto' : `No llegó: punto para ${eqData[atqKey].nombre}`, ctxPunto.umbralDef);
    if (!salva) { cerrarPunto(atqKey, 'No llegó a la defensa'); return; }
    ctxPunto.rallyCount++; ctxPunto.atqKey = defKey; ctxPunto.blqKey = atqKey; ctxPunto.malusArm1 = {};
    ctxPunto.recMayorQueSaq = (tDef - ctxPunto.umbralDef) >= 2;
    ctxPunto.calidadRec = (tDef - ctxPunto.umbralDef) >= 2 ? 2 : 0;
    ctxPunto.armaEmergencia = defInfo.jugador.rol === 'Armador' && tienePasiva(eqDef.libero, 'Armador de Emergencia');
    if (ctxPunto.armaEmergencia) {
      ctxPunto.recMayorQueSaq = true; ctxPunto.calidadRec = 2;
      log(`★ Pasivas: Armador de Emergencia (${eqDef.libero.nombre}) arma perfecto`);
    }
    log(`   ↳ ¡Sigue el rally! Contraataque #${ctxPunto.rallyCount} de <b>${eqDef.nombre}</b>.`);
    fase = 2; mostrarDuelo();
  }
}

function resolverDueloFase2() {
  const atqKey = ctxPunto.atqKey, blqKey = ctxPunto.blqKey;
  const eqAtq = eqData[atqKey], eqBlq = eqData[blqKey];
  const cartaAtq = atqKey === 'palmares' ? consumirCartaPalmares('Ataque') : cartaAtqRiv;
  cartaAtqRiv = null;
  const cartaBlq = blqKey === 'palmares' ? consumirCartaPalmares('Bloqueo') : iaIntentarCartaPorTipo('Bloqueo');

  const adivino = eleccionAtq.jugador.id === objetivoBlq.jugador.id;
  const esDejada = cartaAtq?.nombre === 'Dejada / Amague';
  const ajusteBlq = adivino ? (cartaAtq?.nombre === 'Cruce Falso' ? 0 : 1) : -1;
  const bonoBlqCarta = cartaBlq && adivino ? cartaBlq.bono : 0;

  const armador = ctxPunto.armaEmergencia ? eqAtq.libero : (eqAtq.cancha.find(p => p.rol === 'Armador') || eqAtq.cancha[0]);
  const bloqInfo = obtenerBloqueadorReal(blqKey, eleccionAtq.zona);
  const bloqDel = bloqInfo.jugador;

  log((blqKey === 'palmares' ? '🎯 Tú elegiste' : '🎯 La IA eligió') + ' bloquear a <b>' + objetivoBlq.jugador.nombre + '</b><br>⚔️ Ataca: <b>' + eleccionAtq.jugador.nombre + '</b> (' + eleccionAtq.zona + ', ' + eqAtq.nombre + ')<br>🧱 Bloquea: <b>' + bloqDel.nombre + '</b> (' + bloqInfo.zona + ', ' + eqBlq.nombre + ')<br>' + (adivino ? '✅ <b>Acierto</b>: atacó el elegido (+1 al bloqueo)' : '❌ <b>Fallo</b>: atacó otro, bloquea quien está al frente (-1)'));
  ctxPunto.ataqueHecho = true; // ya pasó el ataque: cada uno va a su posición
  const dadoAtq = tutorial ? (atqKey === 'rival' ? 4 : 6) : d6(), dadoBlq = tutorial ? (atqKey === 'rival' ? 6 : 1) : d6();
  const dadoDeAtaque = { texto: `Ataque · ${eleccionAtq.jugador.nombre}`, valor: dadoAtq, equipo: atqKey };
  const dadoDeBloqueo = { texto: `Bloqueo · ${bloqDel.nombre}`, valor: dadoBlq, equipo: blqKey };

  gastarRes(eleccionAtq.jugador, COSTOS.accion, eqAtq, false, true);
  const costoBlq = cartaBlq?.nombre === 'Bloqueo con la Cara' ? 15 : COSTOS.accion;
  gastarRes(bloqDel, costoBlq, eqBlq, false, false, cartaBlq);
  log(`2) Dados → Ataque d6: ${dadoAtq} · Bloqueo d6: ${dadoBlq}`);
  revelarCartas([eqAtq, cartaAtq], [eqBlq, cartaBlq]);

  if (esDejada) usar(eleccionAtq.jugador, 'ataque');
  else {
    usar(bloqDel, 'bloqueo');
    if (cartaAtq?.nombre === 'Pasada de 2da') usar(eleccionAtq.jugador, 'armado');
    else { usar(eleccionAtq.jugador, 'ataque'); usar(armador, 'armado'); }
  }

  if (esDejada) {
    log(`¡<b>${eleccionAtq.jugador.nombre}</b> mete Dejada / Amague y salta el bloqueo!`);
    ctxPunto.armaEmergencia = false;
    mostrarDados([dadoDeAtaque, dadoDeBloqueo], 'Dejada: salta el bloqueo. La defensa necesita 4');
    ctxPunto.umbralDef = 4; fase = 3; actualizarBannerFase(); renderPartido(); return;
  }

  const malusArm1 = ctxPunto.malusArm1?.[eleccionAtq.jugador.id] || 0;
  const pasArm = bonoPasiva(armador, { accion: 'armado', eq: eqAtq, rival: eqBlq });
  const pasAtq = bonoPasiva(eleccionAtq.jugador, { accion: 'ataque', eq: eqAtq, rival: eqBlq, dado: dadoAtq, zona: eleccionAtq.zona, carta: cartaAtq });
  const pasBlq = bonoPasiva(bloqDel, { accion: 'bloqueo', eq: eqBlq, rival: eqAtq, dado: dadoBlq });
  const bonoArm = mod(armador.armado) + ctxPunto.calidadRec + pasArm.total;
  ctxPunto.armaEmergencia = false;
  const tAtq = dadoAtq + mod(eleccionAtq.stat) + penRes(eleccionAtq.jugador) + bonoArm + malusArm1 + (cartaAtq && (cartaAtq.nombre !== 'Cruce Rápido' || eleccionAtq.zona === 'Z3') ? cartaAtq.bono : 0) + pasAtq.total;
  const tBlq = dadoBlq + mod(bloqDel.bloqueo) + penRes(bloqDel) + ajusteBlq + bonoBlqCarta + pasBlq.total;
  const diff = tAtq - tBlq;

  revelarPasivas(pasArm, pasAtq, pasBlq);
  log(`   Ataque de ${eleccionAtq.jugador.nombre}: <b>${tAtq}</b> vs Bloqueo de ${bloqDel.nombre}: <b>${tBlq}</b>`);

  const bonoAtqCarta = cartaAtq && (cartaAtq.nombre !== 'Cruce Rápido' || eleccionAtq.zona === 'Z3') ? cartaAtq.bono : 0;
  const ganaAtq = (cartaAtq?.nombre === 'Block-Out' && diff === 0) || diff >= 4;
  const ganaBlq = !ganaAtq && ((diff === 0 && tienePasiva(bloqDel, 'Techo Alto')) || diff <= -2);
  mostrarDados([
    { ...dadoDeAtaque, partes: [lineaStat(cartaAtq?.nombre === 'Pasada de 2da' ? 'Armado' : 'Ataque', eleccionAtq.stat), linea('Armador', mod(armador.armado)), linea('Recepción', ctxPunto.calidadRec), linea(cartaAtq?.nombre, bonoAtqCarta), linea('Pasiva', pasArm.total + pasAtq.total), linea('Armador en Z1', malusArm1), linea('Cansancio', tAtq - dadoAtq - mod(eleccionAtq.stat) - bonoArm - malusArm1 - bonoAtqCarta - pasAtq.total)] },
    { ...dadoDeBloqueo, partes: [lineaStat('Bloqueo', bloqDel.bloqueo), linea(adivino ? 'Acertaste quién atacaba' : 'No acertó quién atacaba', ajusteBlq), linea(cartaBlq?.nombre, bonoBlqCarta), linea('Pasiva', pasBlq.total), linea('Cansancio', tBlq - dadoBlq - mod(bloqDel.bloqueo) - ajusteBlq - bonoBlqCarta - pasBlq.total)] }
  ], ganaAtq ? `${tAtq} contra ${tBlq}: ¡punto para ${eqAtq.nombre}!` : ganaBlq ? `${tAtq} contra ${tBlq}: ¡bloqueo, punto para ${eqBlq.nombre}!` : `${tAtq} contra ${tBlq}: el balón pasa. La defensa necesita ${diff <= 1 ? 5 : 6}`);

  if (cartaAtq?.nombre === 'Block-Out' && diff === 0) { cerrarPunto(atqKey, 'Block-Out'); return; }
  if (diff === 0 && tienePasiva(bloqDel, 'Techo Alto')) { cerrarPunto(blqKey, 'Techo Alto'); return; }
  if (diff >= 4) { cerrarPunto(atqKey, 'Remate imparable'); return; }
  if (diff <= -2) { cerrarPunto(blqKey, 'Bloqueo directo'); return; }
  ctxPunto.umbralDef = diff <= 1 ? 5 : 6;
  fase = 3; actualizarBannerFase(); renderPartido();
}

function cerrarPunto(ganoKey, motivo) {
  const sacabaKey = sacaPalmares ? 'palmares' : 'rival';
  const gano = eqData[ganoKey];
  obtenerCanchaVisual(eqData.palmares, 'palmares').slots.forEach(s => jugaron.add(s.player.id));
  gano.pts++;
  // cada punto fuera de la cancha, el central reemplazado recupera 5
  ['palmares', 'rival'].forEach(k => recuperarRes(centralFuera(k), COSTOS.bancaDescanso));
  eqData.palmares.modoNatural = false; eqData.rival.modoNatural = false;
  ctxPunto.atqKey = null;
  log(`<b style="color:${ganoKey==='palmares'?'#60a5fa':'#f87171'}">✔ Punto para ${gano.nombre} (${motivo}) · Set ${numSet}: ${eqData.palmares.pts}-${eqData.rival.pts}</b>`);
  ['palmares', 'rival'].forEach(k => {
    eqData[k].banca.forEach(p => recuperarRes(p, COSTOS.bancaDescanso));
    recuperarRes(eqData[k].libero, COSTOS.bancaDescanso);
  });

  const palPts = eqData.palmares.pts, rivPts = eqData.rival.pts;
  const meta = rivalActual.ronda === 'Final' ? ligaActual.puntosFinal : ligaActual.puntosSet;
  if (tutorial || ((palPts >= meta || rivPts >= meta) && Math.abs(palPts - rivPts) >= 2)) {
    gano.sets++;
    ['palmares', 'rival'].forEach(k => {
      [...eqData[k].cancha, ...eqData[k].banca, ...eqData[k].pila].forEach(p => { resGlobal[p.id] = p.res; });
      recuperarRes(eqData[k].libero, 25);
    });
    [...poolPalmares, ...poolRivalActual].forEach(p => { if (p.rol !== 'Libero') resGlobal[p.id] = Math.min(resMax(p), resGlobal[p.id] + 25); });

    finPendiente = () => {
      document.getElementById('match-screen').style.display = 'none';
      document.getElementById('set-screen').style.display = 'block';
    };
    const btn = document.getElementById('btn-set-accion');
    const mejEl = document.getElementById('set-mejoras');

    if (tutorial) {
      cerrarGuia();
      delete progreso.sorteos[claveSorteo()];
      document.getElementById('set-titulo').innerText = '🏆 ¡Punto para tu equipo!';
      document.getElementById('set-desc').innerText = 'Tutorial completado: ya sabes dirigir un partido.';
      document.getElementById('set-res').innerText = `${eqData.palmares.nombre} ${palPts} — ${rivPts} Palmares`;
      mejEl.innerText = 'Como sacabas tú, nadie rota. Si ganas un punto recibiendo, tu equipo rota una zona y saca.';
      btn.innerText = 'Continuar';
      btn.onclick = () => fichaje(terminarHistoria);
    } else if (gano.sets >= ligaActual.setsParaGanar) {
      cerrarGuia();
      let descFinal = `${ligaActual.nombre} — ${rivalActual.ronda}`;
      let mejorasTexto = '';
      delete progreso.sorteos[claveSorteo()];
      guardarProgreso();
      if (ganoKey === 'palmares') {
        if (modoAmistoso) {
          const m = aplicarMejoraAmistoso();
          descFinal = 'Amistoso completado (sin ascenso).';
          mejorasTexto = m.detalle;
        } else {
          if (!progreso.rivalesGanados.includes(rivalActual.id)) {
            const n = ligaActual.premioOficial; // solo partidos oficiales
            const detalle = subirStats(n);
            progreso.rivalesGanados.push(rivalActual.id);
            progreso.ultimaMejora = { tipo: 'Campeonato', n, detalle };
            mejorasTexto = detalle;
          }
          guardarProgreso();
          descFinal = `Victoria oficial contra ${rivalActual.nombre}. Ya disponible en Amistosos.`;
        }
      }
      document.getElementById('set-titulo').innerText = ganoKey === 'palmares'
        ? `🏆 ¡PALMARES VENCE A ${rivalActual.nombre.toUpperCase()}!`
        : `💔 ${rivalActual.nombre.toUpperCase()} GANA EL PARTIDO`;
      document.getElementById('set-desc').innerText = descFinal;
      document.getElementById('set-res').innerText = `Palmares ${eqData.palmares.sets} — ${eqData.rival.sets} ${rivalActual.nombre}`;
      if (mejEl) mejEl.innerText = mejorasTexto;
      btn.innerText = '↺ Volver a las Ligas';
      btn.onclick = () => recargar();
    } else {
      document.getElementById('set-titulo').innerText = `✅ SET ${numSet} PARA ${gano.nombre.toUpperCase()} (${palPts}-${rivPts})`;
      document.getElementById('set-desc').innerText = 'Descanso: +25 Res a todo el plantel.';
      document.getElementById('set-res').innerText = `Sets: Palmares ${eqData.palmares.sets} — ${eqData.rival.sets} ${rivalActual.nombre}`;
      if (mejEl) mejEl.innerText = '';
      btn.innerText = '▶ Elegir formación para el siguiente set';
      btn.onclick = iniciarSiguienteSet;
    }
    fase = 5; actualizarBannerFase(); renderPartido(); return;
  }

  if (ganoKey !== sacabaKey) {
    gano.cancha = rotarEquipo(gano.cancha);
    sacaPalmares = ganoKey === 'palmares';
    log(`↻ Rotación inmediata: <b>${gano.nombre}</b> rota R5 y queda con marca de saque (Z1) <b>${gano.cancha[0].nombre}</b>.`);
  }
  marcaSaquePendiente = true;
  iaRevisarCambios();
  fase = 4; actualizarBannerFase(); renderPartido();
}

function iniciarSiguienteSet() {
  numSet++; sacaInicioSet = !sacaInicioSet; sacaPalmares = sacaInicioSet; marcaSaquePendiente = true; recargarUsadas(); irADraftPalmares();
}

let accionesActuales = new Map();
let finPendiente = null; // cambia a la pantalla de resultado cuando el jugador quiera

// La misma carta se usa en la cancha, la formación, el plantel y el banquillo
const SILUETA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7.5" r="4.5"/><path d="M3 24c0-6 4-10 9-10s9 4 9 10z"/></svg>';
// si el jugador tiene "foto" en datos.js se muestra; si no, una silueta
const retrato = p => p.foto ? `<img src="${p.foto}" alt="">` : SILUETA;

// Dos formatos: la carta simplificada (en la cancha) y la carta completa (formación, plantel y banquillo)
const ORDEN_STATS = [['saque', 'SAQ'], ['recepcion', 'REC'], ['armado', 'ARM'], ['ataque', 'ATQ'], ['bloqueo', 'BLQ'], ['defensa', 'DEF']];
const COLOR_ROL = { Libero: 'Libero', Armador: 'Armador', Punta: 'Punta', Central: 'Central', Opuesto: 'Opuesto' };
// Número de colección: Palmares 001-019 y rivales desde el 020
const numeroCarta = p => String(Number(p.id.replace(/\D/g, '')) + (p.id.startsWith('r') ? 19 : 0)).padStart(3, '0');

function cartaJugador(p, { res = p.res, arriba = '', derecha = '', libero = false, malus = false, acc = null, completa = false, clases = '', attrs = '' } = {}) {
  const n = calcularNum(p), est = estadoRes(res);
  if (tienePasiva(p, 'Estable') && res >= 30 && res < 60) est.pen = '';
  const stats = ORDEN_STATS.map(([k, nombre]) => {
    const v = p[k], on = acc?.stat === k && v != null;
    return `<span class="${on ? 'stat-on' : ''}">${nombre}<b><i>${v ?? '—'}</i>${on ? `<small> ${signo(mod(v))}</small>` : ''}</b></span>`;
  }).join('');
  const rol = p.rol === 'Libero' ? 'Líbero' : p.rol;
  const nombre = `${p.nombre}${malus ? ' <span style="color:#fb923c;">-1</span>' : ''}`;
  const barra = `<div class="res-bar"><div class="res-fill" style="width:${Math.min(100, res)}%; background:${est.col};"></div></div>`;
  const energia = `<div class="res-txt"><span>${est.txt}${est.pen}</span><span>${res}%</span></div>`;
  const accion = acc ? `<div class="accion-tag ${acc.click ? '' : 'info'}">${acc.texto}${acc.nota ? `<small>${acc.nota}</small>` : ''}</div>` : '';
  const clase = `carta-j ${completa ? 'completa' : 'simple'} ${libero ? 'libero' : ''} ${clases}`;

  if (completa) {
    // tipoCarta, apodo e historia son opcionales: se pueden agregar a cada jugador en datos.js
    const tipo = p.tipoCarta || 'Carta base';
    const quien = p.apodo || (p.id.startsWith('r') ? 'Rival' : 'Palmares');
    return `<div ${attrs} class="${clase}"><div class="cj">
      <div class="cj-head">
        <div class="cj-id"><div class="nombre">${nombre}</div><div class="cj-sub">${tipo} - ${quien}</div></div>
        <div class="cj-media" title="Media"><b>${n}</b></div>
      </div>
      <div class="cj-foto">${retrato(p)}${arriba ? `<span class="cj-estado">${arriba}</span>` : ''}${accion}</div>
      <div class="cj-energia" title="${est.txt}${est.pen}">${barra}<span>${res}%</span></div>
      <div class="slot-stats">${stats}</div>
      <div class="pasiva-tag" title="${p.pasiva}">Pasiva: ${p.pasiva}</div>
      <div class="cj-pie"><span>${rol} - ${tipo}</span><span>No. ${numeroCarta(p)}/100</span></div>
      <div class="cj-historia">${p.historia || 'Historia por escribir.'}</div>
    </div></div>`;
  }

  return `<div ${attrs} class="${clase}"><div class="cj">
    <div class="cj-zona"><span>${arriba}</span>${derecha ? `<span class="cj-saca">${derecha}</span>` : ''}</div>
    <div class="cj-head">
      <div class="cj-id"><div class="nombre">${nombre}</div><span class="p-role ${COLOR_ROL[p.rol]}">${rol}</span></div>
      <div class="cj-media" title="Media"><b style="color:${colorNum(n)};">${n}</b></div>
    </div>
    <div class="cj-foto">${retrato(p)}${accion}</div>
    <div class="slot-stats">${stats}</div>
    <div class="res-wrap">${barra}${energia}</div>
    <div class="pasiva-tag" title="${p.pasiva}">★ ${p.pasiva}</div>
  </div></div>`;
}

function renderSlot(slotObj, zonaNum, esRed, activo, esSacador, eqKey, malus) {
  const p = slotObj.player, acc = accionesActuales.get(p);
  const enCambio = fase === 4 && eqKey === 'palmares' && cambioPendiente !== null && !slotObj.esLibero;
  return cartaJugador(p, {
    arriba: `Z${zonaNum} ${esRed ? 'Red' : 'Fondo'}`, derecha: esSacador ? '🟡 SACA' : '', libero: slotObj.esLibero, malus, acc,
    clases: `slot ${acc ? (acc.click ? 'elegible' : 'apoyo') : ''} ${esRed ? 'red' : ''} ${activo ? 'activo' : ''} ${esSacador ? 'sacador-slot' : ''} ${enCambio ? 'intercambio' : ''}`,
    attrs: `${acc?.click ? 'role="button" tabindex="0"' : ''} data-eq="${eqKey}" data-idx="${slotObj.realIdx}" data-zona="${zonaNum}"`
  });
}

// Carta pequeña de la banca
function miniCarta(p, { etiqueta = 'span', clases = '', attrs = '', nota = '', cambio = false } = {}) {
  const n = calcularNum(p), est = estadoRes(p.res);
  return `<${etiqueta} class="mini-j ${clases}" ${attrs} title="${p.nombre} · ${p.rol} · ${p.pasiva}">
    <span class="mini-foto">${retrato(p)}</span>
    <span class="mini-id"><b>${p.nombre}</b><small>${nota || (p.rol === 'Libero' ? 'Líbero' : p.rol)}</small></span>
    <span class="mini-ovr" style="color:${colorNum(n)}">${n}</span>
    ${cambio ? '<span class="mini-cambio">⇄</span>' : ''}
    <span class="mini-res"><i style="width:${Math.min(100, p.res)}%; background:${est.col}"></i></span><span class="mini-pct">${p.res}%</span>
  </${etiqueta}>`;
}

function renderBanca(eqKey, liberoEnCancha, centralEnBanca) {
  const eq = eqData[eqKey], mio = eqKey === 'palmares', puedeCambiar = mio && fase === 4 && eq.cambiosSet < 6;
  const libero = (liberoEnCancha && centralEnBanca)
    ? miniCarta(centralEnBanca, { clases: 'descansa', nota: 'Sale por líbero' })
    : miniCarta(eq.libero, { clases: 'libero' });
  const sups = eq.banca.map((p, idx) => mio
    ? miniCarta(p, { etiqueta: 'button', clases: `chip btn-cambio ${cambioPendiente === idx ? 'elegido' : ''}`, attrs: `type="button" data-bidx="${idx}" ${!puedeCambiar ? 'disabled' : ''}`, cambio: puedeCambiar })
    : miniCarta(p, { clases: 'chip' })).join('');
  const boton = mio ? `<button class="sec mini" id="btn-banquillo" type="button" title="Ver banquillo">${banquilloAbierto() ? '🙈' : '🪑'} Ver</button>` : '';
  return `${boton}${libero}<div class="chips">${sups}</div>`;
}

const banquilloAbierto = () => document.getElementById('banquillo-panel').style.display !== 'none';
function alternarBanquillo() {
  document.getElementById('banquillo-panel').style.display = banquilloAbierto() ? 'none' : 'block';
  renderPartido();
}

// Banquillo ampliado: suplentes, líbero y central reemplazado, con sus stats y pasivas
function renderBanquillo() {
  const panel = document.getElementById('banquillo-panel');
  if (panel.style.display === 'none') return;
  const tarjeta = (p, estado) => cartaJugador(p, { completa: true, arriba: estado });
  panel.innerHTML = `<button type="button" class="sec mini" id="btn-cerrar-banquillo">✖ Cerrar</button><div style="font-size:12px; line-height:1.6;">${renderReglasPartido()}</div>` + ['palmares', 'rival'].map(k => {
    const eq = eqData[k], fuera = centralFuera(k);
    const lista = eq.banca.map(p => tarjeta(p, 'Suplente'));
    if (fuera) lista.push(tarjeta(fuera, 'Sale por el líbero'));
    else lista.push(tarjeta(eq.libero, 'Líbero'));
    return `<strong style="display:block; margin-top:8px; color:${eq.color};">Banquillo de ${eq.nombre}</strong><div class="cartas-grid">${lista.join('')}</div>`;
  }).join('') + htmlEnergia;
  document.getElementById('btn-cerrar-banquillo').addEventListener('click', alternarBanquillo);
}

function renderPartido() {
  const pal = eqData.palmares, riv = eqData.rival, sacEq = sacaPalmares ? pal : riv;
  document.getElementById('sacador-top').innerText = `Saca: ${sacEq.cancha[0].nombre} (${sacEq.nombre})`;
  document.getElementById('score-top').innerHTML =
    `<span>SET ${numSet} | Sets: ${pal.sets}-${riv.sets} | </span>` +
    `<span style="color:#60a5fa">${pal.nombre === 'Palmares' ? 'Tu equipo (Palmares)' : pal.nombre} ${pal.pts}</span> — <span style="color:#f87171">${riv.pts} ${riv.nombre}</span>`;

  const palMalus = (fase === 2 && ctxPunto.atqKey === 'palmares') ? (ctxPunto.malusArm1 || {}) : {};
  const rivMalus = (fase === 2 && ctxPunto.atqKey === 'rival') ? (ctxPunto.malusArm1 || {}) : {};

  const nvVis = obtenerCanchaVisual(riv, 'rival'), palVis = obtenerCanchaVisual(pal, 'palmares');
  accionesActuales = accionesJugadores();
  const esSac = (vis, eq, sirve, i) => sirve && vis.slots[i].player === eq.cancha[0];
  document.getElementById('nv-fondo').innerHTML = [0,5,4].map(i => renderSlot(nvVis.slots[i], i+1, false, fase===1 && esSac(nvVis, riv, !sacaPalmares, i), esSac(nvVis, riv, !sacaPalmares, i), 'rival', rivMalus[nvVis.slots[i].player.id])).join('');
  document.getElementById('nv-red').innerHTML = [1,2,3].map(i => renderSlot(nvVis.slots[i], i+1, true, false, false, 'rival', rivMalus[nvVis.slots[i].player.id])).join('');
  document.getElementById('nv-banca').innerHTML = renderBanca('rival', nvVis.liberoEnCancha, nvVis.centralEnBanca);

  document.getElementById('pal-red').innerHTML = [3,2,1].map(i => renderSlot(palVis.slots[i], i+1, true, false, false, 'palmares', palMalus[palVis.slots[i].player.id])).join('');
  document.getElementById('pal-fondo').innerHTML = [4,5,0].map(i => renderSlot(palVis.slots[i], i+1, false, fase===1 && esSac(palVis, pal, sacaPalmares, i), esSac(palVis, pal, sacaPalmares, i), 'palmares', palMalus[palVis.slots[i].player.id])).join('');
  document.getElementById('pal-banca').innerHTML = renderBanca('palmares', palVis.liberoEnCancha, palVis.centralEnBanca) 
  const aviso = pal.cambiosSet >= 6 ? '🚫 Sin cambios' : fase !== 4 ? '' : cambioPendiente !== null ? '👆 Toca al titular que sale' : '⇄ Toca un suplente';
  document.getElementById('pal-info').innerText = aviso;

  document.querySelectorAll('.slot').forEach(el => {
    el.addEventListener('click', () => completarCambio(el.dataset.eq, Number(el.dataset.idx)));
  });
  const casillas = [...document.querySelectorAll('.slot')];
  const jugadorDe = el => (el.dataset.eq === 'palmares' ? palVis : nvVis).slots.find((s, i) => el.dataset.zona === String(i + 1)).player;
  casillas.filter(el => el.classList.contains('elegible')).forEach(el => {
    const accion = accionesActuales.get(jugadorDe(el));
    el.addEventListener('click', accion.click);
    el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); accion.click(); } });
  });
  document.getElementById('btn-banquillo').addEventListener('click', alternarBanquillo);
  document.querySelectorAll('.btn-cambio').forEach(btn => {
    btn.addEventListener('click', () => iniciarCambio(Number(btn.dataset.bidx)));
  });

  renderBanquillo();
  const jugadas = document.getElementById('acciones-jug');
  const posibles = [...accionesActuales].filter(([, acc]) => acc.click);
  jugadas.innerHTML = posibles.map(([p, acc]) => `<button type="button" class="btn-jugada"><b>${acc.texto.replace('👆 ', '')}</b><small>${p.nombre}${acc.stat && p[acc.stat] != null ? ` · ${p[acc.stat]}` : ''}${acc.nota ? ` · ${acc.nota}` : ''}</small></button>`).join('');
  jugadas.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', posibles[i][1].click));
  document.getElementById('btn-quitar').disabled = pal.cartaIdx === null;
  const clave = fase === 0 ? 'fase0' : fase === 1 ? 'saque' : fase === 2 ? dueloPaso : fase === 3 ? 'def' : null;
  if (tutorial && clave) queueMicrotask(() => guia(clave));
  // el banquillo se explica en el Modo Historia, la primera vez que tienes suplentes
  if (!tutorial && !progreso.bancaVista && progreso.historiaLista && pal.banca.length) {
    progreso.bancaVista = true; guardarProgreso();
    queueMicrotask(() => guia('banca'));
  }
  document.getElementById('mano-titulo').innerHTML = `Mano de <span style="color:#60a5fa">${pal.nombre}</span> (${pal.mano.length}/${MAX_MANO})${pal.prepUsado?' · Prep usada ✔':''}`;
  document.getElementById('mazo-stats').innerHTML = `<span class="mazo-pill">🃏 Mazo: <b>${pal.mazo.length}</b></span><span class="mazo-pill">♻ Descartes: <b>${pal.usadas.length}</b></span>`;
  const puedeDesc = esPrimerTurnoDelPunto();
  const manoEl = document.getElementById('mano');
  manoEl.innerHTML = pal.mano.map((c, i) => {
    const usable = cartaEsUsableEnFase(c);
    const btnDesc = (puedeDesc && c.descartable && !tutorial) ? `<button class="btn-descartar" data-didx="${i}" title="Cambiar por otra del mazo">×</button>` : '';
    const tagNueva = !c.descartable ? `<span class="badge-nueva">NUEVA</span>` : '';
    return `<div class="carta ${pal.cartaIdx === i ? 'activa' : (usable ? 'usable' : 'no-usable')}" data-cidx="${i}" data-tipo="${c.tipo}" data-nombre="${c.nombre}">
      ${btnDesc}<div class="ctipo">${c.tipo}${tagNueva}</div><strong>${c.nombre}</strong>
      <div class="c-art" aria-hidden="true">${{ Saque: '🏐', Ataque: '💥', Bloqueo: '🧱', Defensa: '🛡️', Prep: '⏱️' }[c.tipo]}</div>
      <div class="c-desc">${c.desc}</div>
    </div>`;
  }).join('');
  manoEl.querySelectorAll('.carta').forEach(el => {
    el.addEventListener('click', () => seleccionarCarta(Number(el.dataset.cidx)));
  });
  manoEl.querySelectorAll('.btn-descartar').forEach(btn => {
    btn.addEventListener('click', ev => descartarCarta(ev, Number(btn.dataset.didx)));
  });
}

// ===== TUTORIAL =====
function htmlTutorial() {
  const sec = (titulo, cuerpo, abierto = false) => `<details ${abierto ? 'open' : ''} style="margin-top:8px;"><summary style="cursor:pointer; font-weight:800;">${titulo}</summary><div style="margin:6px 0 0 12px;">${cuerpo}</div></details>`;
  const lista = items => `<ul style="margin:4px 0; padding-left:18px;">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
  const tabla = (cab, filas) => `<table style="border-collapse:collapse; width:100%;"><tr>${cab.map(c => `<th style="text-align:left; border-bottom:1px solid #334155; padding:3px 6px;">${c}</th>`).join('')}</tr>${filas.map(f => `<tr>${f.map(c => `<td style="border-bottom:1px solid #1e293b; padding:3px 6px; vertical-align:top;">${c}</td>`).join('')}</tr>`).join('')}</table>`;

  return `<strong style="font-size:15px;">📖 Cómo jugar Vóley d6</strong>` +
  sec('1. Objetivo y primeros pasos', `Diriges a <b>Palmares</b>. Gana los partidos para avanzar: Quilicura → San Bernardo → A3 → A2 → A1.` + lista([
    'Elige una liga y un rival desbloqueado, y toca <b>Confirmar equipo</b>.',
    'Toca <b>Sortear quién saca</b>. Hasta entonces la alineación está bloqueada. Se sortea una sola vez por partido (salvo en Modo Editor).',
    `Elige tus 6 titulares, en este orden de posiciones: ${rolesR5.map((r, i) => `Z${i + 1} ${r}`).join(', ')}. El líbero entra solo.`,
    'Toca <b>Confirmar</b> y el partido empieza.']), true) +
  sec('2. Cómo se juega un punto', lista([
    'En tu turno, los jugadores que puedes usar <b>brillan</b> y se resalta la estadística que van a usar. <b>Tócalos</b> para actuar.',
    '<b>Fase 0, preparación:</b> puedes usar 1 carta de Preparación y cambiar cartas.',
    '<b>Fase 1, saque:</b> si sacas tú, puedes activar una carta de Saque y tocar a tu sacador.',
    '<b>Fase 2, duelo en la red:</b> si atacas, tocas al jugador que ataca. Si defiendes, tocas al rival que quieres bloquear. Ninguno ve las cartas del otro hasta que caen los dados.',
    '<b>Fase 3, defensa:</b> si el balón pasa el bloqueo, el equipo que bloqueó intenta defenderlo (quién defiende sale al azar, no se elige). Si lo logra, contraataca.',
    '<b>Fin del punto:</b> puedes hacer cambios y tocar <b>Siguiente punto</b>.',
    'Si gana el punto el equipo que recibía, rota una posición y saca.'])) +
  sec('3. Dados y modificadores', `Cada acción es <b>1 dado de 6 caras + bonos</b>: estadística, cansancio, cartas y pasivas.` +
    tabla(['Estadística', 'Bono'], [['59 o menos', '-1'], ['60 a 69', '0'], ['70 a 79', '+1'], ['80 a 89', '+2'], ['90 a 98', '+3'], ['99 (al máximo)', '+4']])) +
  sec('4. Saque y recepción', `Recibe al azar uno de los puntas o el líbero.` + lista([
    'Si el saque supera a la recepción por <b>4 o más</b>, es punto directo (ACE).',
    'Si la recepción supera al saque, el central también puede atacar.',
    'Recepción 2 o más sobre el saque: +2 al ataque. Recepción menor que el saque: -1.',
    'Si tu armador está en Z1 al recibir, el opuesto y un punta tienen -1 en ese primer ataque.'])) +
  sec('5. Ataque, bloqueo y defensa', lista([
    'El ataque suma dado, ataque, bono del armado del armador, calidad de la recepción, carta y pasiva.',
    'Bloquea el jugador que está frente a la zona atacada: Z2 con Z4, Z3 con Z3.',
    'Cada equipo rival <b>aprende tus costumbres</b> en los partidos que juega contra ti (a quién atacas y en qué orden) y elige su bloqueo con eso. No ve tus cartas ni lo que aprendieron otros equipos.',
    'Si adivinaste quién atacaba: <b>+1</b> al bloqueo (y sirve la carta de bloqueo). Si no: <b>-1</b>.']) +
    tabla(['Resultado (ataque menos bloqueo)', 'Qué pasa'], [['4 o más', 'Punto del atacante'], ['2 o 3', 'Defensa debe sacar 6 o más'], ['-1, 0 o 1', 'Defensa debe sacar 5 o más'], ['-2 o menos', 'Punto del bloqueo']]) +
    lista(['Defiende al azar uno de tres jugadores del fondo.',
      'Si la defensa supera lo pedido por 2 o más, el contraataque sale con +2 y el central disponible.',
      'Excepciones: con Block-Out el empate es punto del atacante; con Techo Alto el empate es del bloqueo; con Dejada se salta el bloqueo y la defensa debe sacar 4.'])) +
  sec('6. Cansancio', tabla(['Resistencia', 'Efecto'], [['60% o más', 'Fresco'], ['30% a 59%', '-1 a sus acciones'], ['Menos de 30%', '-2 a sus acciones']]) + lista([
    `Gasto: sacar, recibir, atacar o bloquear ${COSTOS.accion}; saque con salto ${COSTOS.saqueSalto}; defender ${COSTOS.defSinBloqueo}; los demás en cancha ${COSTOS.rally} por cada defensa. El líbero gasta menos y no sufre penalización.`,
    'Los de la banca recuperan energía mientras no juegan.',
    'El líbero reemplaza solo a un central del fondo (salvo cuando ese central saca). El central que sale recupera 5 por punto.',
    'Entre sets todos recuperan +25.'])) +
  sec('7. Cambios y banquillo', lista([
    'En cada punto entra al banquillo un suplente al azar. Míralo con <b>🪑 Ver</b>.',
    'Los cambios se hacen solo al terminar un punto: toca al suplente y luego al titular.',
    'Máximo 6 por set. Un jugador solo puede volver por quien lo reemplazó, una vez.'])) +
  sec('8. Cartas', `Mazo de 50 cartas y hasta ${MAX_MANO} en la mano; se rellena en cada punto.` + lista([
    'Toca una carta para activarla y tócala otra vez para quitarla. Las de Preparación se usan al instante.',
    'Las cartas usadas van a <b>Usadas</b> y solo vuelven al mazo si la liga lo permite (ver tabla de ligas).',
    'La <b>×</b> cambia una carta por otra del mazo: solo antes del duelo y no en una carta recién recibida.']) +
    tabla(['Carta', 'Tipo', 'Efecto', 'Copias'], cartasBase.map(c => [`<b>${c.nombre}</b>`, c.tipo, c.desc, c.copias ?? 3]))) +
  sec('9. Pasivas y química', `La química solo importa para "El Pegamento" (sobre 80). La suben Pizza e Hinchada.` +
    tabla(['Jugador', 'Puesto', 'Pasiva'], poolPalmaresBase.map(p => [p.nombre, p.rol, p.pasiva]))) +
  sec('10. Ligas', tabla(['Liga', 'Sets para ganar', 'Puntos (normal / final)', 'Recarga de cartas (normal / final)'],
    LIGAS.map(l => [l.nombre, l.setsParaGanar, `${l.puntosSet} / ${l.puntosFinal}`,
      `${l.recargas.length ? 'set ' + l.recargas.join(' y ') : 'no hay'} / ${l.recargasFinal.length ? 'set ' + l.recargasFinal.join(' y ') : 'no hay'}`])) +
    'Todos los sets se ganan con 2 puntos de diferencia.') +
  sec('11. Mejoras de tu equipo', tabla(['Liga', 'Partido oficial', 'Amistoso'], LIGAS.map(l => [l.nombre, `+${l.premioOficial}`, `+${l.premioAmistoso}`])) + lista([
    'Cada jugador sube <b>2 estadísticas</b>: la que más usó en el partido y otra distinta al azar. Cada una recibe el premio de la tabla.',
    'Si no usó ninguna (no jugó), las dos salen al azar.',
    'Titulares: los 6 de la formación del último set. Todos los demás ganan la mitad (los medios puntos se acumulan).',
    'Tope: 99. Una estadística en 99 da <b>+4</b> al usarla.',
    'Si a un titular le toca una estadística que ya está en 99, el mejor suplente de su puesto gana esos puntos completos en vez de la mitad, si jugó al menos 1 punto.',
    'El oficial se entrega solo la primera vez que ganas a ese rival.',
    'El progreso se guarda en tu navegador. <b>Reset progreso</b> lo borra.'])) +
  sec('12. Amistosos', lista([
    'Se juegan contra rivales que ya venciste y solo dan premio si ganas.',
    'Mientras no completes una liga, puedes jugar todos los amistosos que quieras contra sus equipos.',
    'Al completar la liga, queda <b>1 amistoso por equipo</b>. Se gasta al empezar el partido, ganes o pierdas.']));
}

function crearTutorial() {
  const fila = document.getElementById('btn-amistosos').parentNode;
  const boton = document.createElement('button');
  boton.type = 'button'; boton.className = 'sec'; boton.id = 'btn-tutorial'; boton.innerText = '📖 Cómo jugar';
  fila.appendChild(boton);
  const panel = document.createElement('div');
  panel.id = 'tutorial-panel'; panel.className = 'panel';
  panel.style.cssText = 'display:none; margin:10px 0; text-align:left; font-size:13px; line-height:1.6;';
  fila.parentNode.insertBefore(panel, fila.nextSibling);
  boton.addEventListener('click', () => {
    const abrir = panel.style.display === 'none';
    if (abrir) panel.innerHTML = htmlTutorial();
    panel.style.display = abrir ? 'block' : 'none';
    boton.innerText = abrir ? '✖ Cerrar instrucciones' : '📖 Cómo jugar';
  });
}
crearTutorial();

function renderUltimasMejoras() {
  const el = document.getElementById('ultimas-mejoras');
  if (!el) return;
  const m = progreso.ultimaMejora;
  const texto = m && (m.detalle ? m.detalle.replace(/ \| /g, '<br>').replace(/\n/g, '<br>') : `+${m.n ?? 2} en ${m.stat} a ${m.jugadores.join(', ')}. ${m.extra ?? ''}`);
  el.innerHTML = m
    ? `<strong style="font-size:12px;">📈 Última mejora (${m.tipo}):</strong><div style="font-size:12px; color:#86efac;">${texto}</div>`
    : '<span style="color:var(--muted); font-size:12px;">Sin mejoras recientes. Gana un partido para subir stats.</span>';
}

function renderPlantelInicio() {
  const cont = document.getElementById('plantel-inicio');
  if (!cont) return;
  cont.innerHTML = poolPalmares.map(p => cartaJugador(p, { completa: true, res: resMax(p) })).join('');
}

document.getElementById('btn-sortear').addEventListener('click', sortearSaque);
document.getElementById('btn-confirmar-equipo').addEventListener('click', irADraftPalmares);
document.getElementById('btn-volver-ligas').addEventListener('click', volverALigas);
document.getElementById('btn-auto-draft').addEventListener('click', autoDraft);
document.getElementById('btn-reset-draft').addEventListener('click', resetDraft);
document.getElementById('btn-confirmar-draft').addEventListener('click', confirmarDraft);
document.getElementById('btn-fase').addEventListener('click', avanzarFase);
document.getElementById('btn-quitar').addEventListener('click', () => {
  eqData.palmares.cartaIdx = null;
  if (fase === 2 && dueloPaso === 'atq') mostrarDuelo(); else renderPartido();
});
document.getElementById('btn-reglas').addEventListener('click', () => {
  const panel = document.getElementById('reglas-panel');
  panel.innerHTML = `<button type="button" class="sec mini" id="btn-cerrar-reglas">✖ Cerrar</button>${htmlTutorial()}`;
  panel.style.display = 'block';
  document.getElementById('btn-cerrar-reglas').addEventListener('click', () => { panel.style.display = 'none'; });
});
const confirmarSalida = abrir => {
  document.getElementById('confirmar-salida').style.display = abrir ? 'flex' : 'none';
  document.getElementById('btn-reload').style.display = abrir ? 'none' : '';
  document.getElementById('salida-aviso').innerText = modoAmistoso && progreso.amistososUsados[rivalActual?.id]
    ? '¿Seguro? Se pierde el partido y este amistoso ya cuenta como jugado.'
    : '¿Seguro? Se pierde el avance de este partido.';
};
document.getElementById('btn-reload').addEventListener('click', () => confirmarSalida(true));
document.getElementById('btn-salir-no').addEventListener('click', () => confirmarSalida(false));
document.getElementById('btn-salir-si').addEventListener('click', () => recargar());

document.getElementById('btn-amistosos')?.addEventListener('click', () => {
  const panel = document.getElementById('amistosos-panel');
  if (!panel) return;
  const mostrar = panel.style.display !== 'block';
  panel.style.display = mostrar ? 'block' : 'none';
  if (mostrar) renderAmistosos();
});

document.getElementById('btn-modo-editor')?.addEventListener('click', (e) => {
  modoEditor = !modoEditor;
  e.currentTarget.innerText = `🛠️ Modo Editor: ${modoEditor ? 'ON' : 'OFF'}`;
  try { sessionStorage.setItem('voley_editor', modoEditor ? '1' : '0'); } catch {}
  refrescarStats();
  renderRivales();
  if (document.getElementById('amistosos-panel')?.style.display === 'block') renderAmistosos();
  if (document.getElementById('draft-screen').style.display === 'block') mostrarSorteo();
});

// ===== EDITOR DE ESTADÍSTICAS (solo con Modo Editor) =====
const NOMBRES_STATS = { saque: 'SAQ', recepcion: 'REC', armado: 'ARM', ataque: 'ATQ', bloqueo: 'BLQ', defensa: 'DEF' };
let pasoEditor = 5;

function refrescarStats() {
  aplicarTodasLasStats();
  const eq = eqData.palmares;
  [...eq.cancha, ...eq.banca, ...eq.pila, eq.libero].forEach(j => {
    const base = poolPalmares.find(p => p.id === j.id);
    if (base) STATS.forEach(s => { j[s] = base[s]; });
  });
  if (document.getElementById('match-screen').style.display === 'block') renderPartido();
  if (document.getElementById('plantel-inicio').style.display === 'flex') renderPlantelInicio();
  renderEditor();
}

function ajustar(jugadores, stats, delta) {
  jugadores.forEach(p => stats.forEach(s => {
    if (p[s] == null) return;
    const nuevo = clamp(p[s] + delta, 1, 99); // se ajusta desde lo que se ve en pantalla
    progreso.ajustes[p.id] ??= {};
    progreso.ajustes[p.id][s] = (progreso.ajustes[p.id][s] || 0) + nuevo - p[s];
  }));
  guardarProgreso();
  refrescarStats();
}

function renderEditor() {
  let el = document.getElementById('editor-stats');
  if (!el) {
    el = document.createElement('div');
    el.id = 'editor-stats'; el.className = 'panel';
    const ref = document.getElementById('ultimas-mejoras');
    ref.parentNode.insertBefore(el, ref);
  }
  el.style.display = modoEditor ? 'block' : 'none';
  if (!modoEditor) return;
  const scroll = el.querySelector('.editor-tabla')?.scrollTop || 0;
  const boton = (texto, datos) => `<button type="button" class="sec mini" ${datos}>${texto}</button>`;
  el.innerHTML = `<b>🛠️ Editor de estadísticas de tu equipo</b>
    <div class="editor-barra">Paso: ${[1, 5, 10].map(n => `<button type="button" class="${n === pasoEditor ? 'go' : 'sec'} mini" data-paso="${n}">${n}</button>`).join('')}
      ${boton(`Todo el equipo −${pasoEditor}`, 'data-todos="-1"')}${boton(`Todo el equipo +${pasoEditor}`, 'data-todos="1"')}${boton('↺ Quitar ajustes', 'data-limpiar')}</div>
    <div class="editor-tabla"><table><tr><th>Jugador</th>${STATS.map(s => `<th>${NOMBRES_STATS[s]}</th>`).join('')}</tr>
    ${poolPalmares.map(p => `<tr><th>${p.nombre}<br>${boton('−', `data-id="${p.id}" data-d="-1" title="Todas sus stats"`)} ${boton('+', `data-id="${p.id}" data-d="1" title="Todas sus stats"`)}</th>${STATS.map(s => p[s] == null ? '<td>—</td>'
      : `<td>${boton('−', `data-id="${p.id}" data-s="${s}" data-d="-1"`)}<b>${p[s]}</b>${boton('+', `data-id="${p.id}" data-s="${s}" data-d="1"`)}</td>`).join('')}</tr>`).join('')}</table></div>
    <div style="color:var(--muted); font-size:11px;">Los ajustes solo valen con el Modo Editor en ON. Al apagarlo vuelven tus estadísticas reales.</div>`;
  el.querySelector('.editor-tabla').scrollTop = scroll;
  el.querySelectorAll('[data-paso]').forEach(b => b.onclick = () => { pasoEditor = Number(b.dataset.paso); renderEditor(); });
  el.querySelectorAll('[data-todos]').forEach(b => b.onclick = () => ajustar(poolPalmares, STATS, pasoEditor * Number(b.dataset.todos)));
  el.querySelector('[data-limpiar]').onclick = () => { progreso.ajustes = {}; guardarProgreso(); refrescarStats(); };
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => ajustar([poolPalmares.find(p => p.id === b.dataset.id)], b.dataset.s ? [b.dataset.s] : STATS, pasoEditor * Number(b.dataset.d)));
}

document.getElementById('btn-toggle-plantel')?.addEventListener('click', () => {
  const cont = document.getElementById('plantel-inicio');
  if (!cont) return;
  const mostrar = cont.style.display !== 'flex';
  cont.style.display = mostrar ? 'flex' : 'none';
  if (mostrar) renderPlantelInicio();
});

document.getElementById('btn-reset-progreso')?.addEventListener('click', () => {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
  location.reload();
});

renderRivales();
renderUltimasMejoras();
if (modoEditor) document.getElementById('btn-modo-editor').innerText = '🛠️ Modo Editor: ON';
renderEditor();

// ===== HISTORIA Y TUTORIAL =====
// al volver a las ligas dentro de la misma sesión no se repite la portada
function recargar() {
  if (!tutorial) try { sessionStorage.setItem('voley_sin_portada', '1'); } catch {}
  location.reload();
}

function terminarHistoria() {
  progreso.historiaLista = true;
  guardarProgreso();
  tutorial = false;
  recargar();
}

function iniciarTutorial() {
  tutorial = true; modoAmistoso = true; reiniciarGuia();
  delete progreso.sorteos['amistoso:tutorial']; // el tutorial siempre parte de cero
  document.body.classList.add('tutorial');
  ligaActual = { ...LIGAS[0], puntosSet: 5 };
  rivalActual = { id: 'tutorial', ronda: 'Amistoso', nombre: 'Palmares', quimica: 78, probBloqueoInteligente: 0.3, umbralCambioRes: 30, probUsarCarta: 0.35 };
  // el resto del club; Vicho hace de líbero porque Diego juega contigo
  poolRivalActual = poolPalmaresBase.filter(p => !EQUIPO_TUTORIAL.includes(p.id)).map(p => ({ ...p, id: 't' + p.id, res: 100,
    ...(p.nombre === 'Vicho' ? { rol: 'Libero', saque: null, ataque: null, bloqueo: null, pasiva: 'Líbero del club' } : {}) }));
  poolRivalActual.forEach(p => { resGlobal[p.id] = resMax(p); });
  Object.assign(eqData.palmares, { nombre: 'Tu equipo' });
  Object.assign(eqData.rival, { nombre: 'Palmares', quimica: 78, libero: { ...poolRivalActual.find(p => p.rol === 'Libero') } });
  document.getElementById('nv-badge').innerText = 'PALMARES';
  document.querySelector('.badge-blue').innerText = 'TU EQUIPO';
  document.getElementById('score-top').innerText = 'Tu equipo vs Palmares';
  irADraftPalmares();
}

let sinPortada = false;
try { sinPortada = !!sessionStorage.getItem('voley_sin_portada'); sessionStorage.removeItem('voley_sin_portada'); } catch {}
if (!sinPortada) portada(() => { if (!progreso.historiaLista) historia(iniciarTutorial, terminarHistoria); });
