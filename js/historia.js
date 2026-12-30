// Portada, historia, tutorial guiado y fichaje en Palmares
export const EQUIPO_TUTORIAL = ['p2', 'p7', 'p12', 'p16', 'p9', 'p11', 'p19']; // Seba, Gio, Ema, Héctor, Pancho, Leandro, Diego

function escena(html, botones, clase = '') {
  document.getElementById('escena')?.remove();
  const el = document.createElement('div');
  el.id = 'escena'; el.className = clase;
  el.innerHTML = `<div class="escena-caja">${html}<div class="escena-botones"></div></div>`;
  botones.forEach(([texto, accion, estilo = 'go']) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = estilo; b.textContent = texto;
    b.onclick = () => { el.remove(); accion(); };
    el.querySelector('.escena-botones').appendChild(b);
  });
  document.body.appendChild(el);
}

export function portada(comenzar) {
  escena('<img src="img/portada.jpeg" alt="Volley Coach Simulator: simulador de entrenador de volleyball">', [['Comenzar', comenzar]], 'portada');
}

export function historia(jugar, saltar) {
  escena(`<h2>Tu pequeño equipo</h2>
    <p>Eres el entrenador de un equipo chico: seis jugadores y un líbero.</p>
    <p>Hoy toca un amistoso contra el club <b>Palmares</b>. Es tu oportunidad para aprender a dirigir. El partido es a 5 puntos, con 2 de diferencia.</p>`,
    [['Jugar el amistoso', jugar], ['Saltar tutorial', saltar, 'sec']]);
}

export function fichaje(terminar) {
  const unido = () => escena(`<h2>¡Bienvenido a Palmares!</h2>
    <p><b>Seba, Gio, Ema, Héctor, Pancho, Leandro y Diego</b> se unieron al club contigo como entrenador.</p>
    <p>Ahora tienes la plantilla completa de Palmares para comenzar el Modo Historia.</p>`, [['Comenzar el Modo Historia', terminar]]);
  escena(`<h2>¡Nadie lo puede creer!</h2>
    <p>Los jugadores de Palmares se acercan sorprendidos:</p>
    <p>«¿Cómo dirigiste ese punto? ¡Nunca habíamos visto algo así! Nuestro entrenador se fue del país... ¿Quieres unirte a Palmares, junto con tus jugadores?»</p>`, [['SI', unido], ['ACEPTO', unido]]);
}

// ===== GLOBOS DEL TUTORIAL =====
// Sin "hacer": globo informativo, se cierra con "Entendido".
// Con "hacer": true: se cierra solo cuando el jugador hace la acción.
//   sel   = lo que se destaca y hay que tocar (el globo sale a su lado)
//   libre = otras cosas que también se pueden tocar mientras tanto
//   listo = condición extra para dar la acción por hecha
const carta = nombre => `.carta[data-nombre="${nombre}"]`;
const tablaBonos = () => {
  const fila = (t, v) => `<tr><th>${t}</th>${v.map(x => `<td>${x}</td>`).join('')}</tr>`;
  return `<b>¿Cómo se calcula una jugada?</b>
    <div class="globo-formula">🎲 Dado + ⭐ Bono + 🃏 Carta = <b>tu número</b></div>
    El rival hace lo mismo y se comparan los dos números.<br>El <b>bono</b> depende de tu estadística:
    <table class="globo-tabla">${fila('Stat', ['0-59', '60-69', '70-79', '80-89', '90-98', '99'])}${fila('Bono', ['-1', '0', '+1', '+2', '+3', '+4'])}</table>`;
};

const GUIA = {
  draft: [
    { sel: '#btn-sortear', hacer: true, txt: 'Primero sortea quién saca: <b>pulsa este botón</b>. Hasta entonces no puedes armar el equipo.' },
    { sel: '#draft-grid', hacer: true, libre: '#btn-auto-draft, #btn-reset-draft', listo: () => !document.getElementById('btn-confirmar-draft').disabled,
      txt: 'Selecciona a tus jugadores en orden, <b>«ATENTO QUE TIENEN ESTADÍSTICAS Y PASIVAS DIFERENTES»</b>.' },
    { sel: '#btn-confirmar-draft', hacer: true, txt: 'Equipo listo. <b>Confirma</b> para empezar el partido.' }
  ],
  fase0: [
    { sel: '.court-wrap', txt: 'Esta es la cancha. El rival está arriba de la red y tu equipo abajo. El marcador y quién saca aparecen en la barra superior.' },
    { sel: '#fase-titulo', txt: 'Aquí ves la fase del punto. Primero viene la <b>preparación</b>, antes del saque.' },
    { sel: carta('Calambrón'), hacer: true, txt: 'Las cartas de Prep se usan ahora. <b>Toca «Calambrón»</b> para cansar a un rival.' },
    { sel: '#log', txt: 'El registro anota todo: un rival perdió 20 de <b>resistencia</b>. Bajo 60% un jugador rinde -1 y bajo 30%, -2.' },
    { sel: '#btn-fase', hacer: true, txt: '<b>Pulsa el botón</b> para ir a tu saque.' }
  ],
  saque: [
    { sel: '.sacador-slot', txt: tablaBonos },
    { sel: carta('Saque Dirigido'), hacer: true, txt: '<b>Toca «Saque Dirigido»</b>: suma +1 y obliga a recibir al peor receptor rival.' },
    { sel: '.sacador-slot', tambien: '.btn-jugada', hacer: true, txt: '<b>Toca a tu sacador</b> para sacar.' }
  ],
  blq: [
    { sel: '#dados-panel', txt: 'Aquí se ve el cálculo de cada jugada. ¡Recepción perfecta del rival! Su ataque sale con <b>+2</b>. Ahora te toca bloquear.' },
    { sel: carta('Bloqueo con la Cara'), hacer: true, txt: '<b>Toca «Bloqueo con la Cara»</b>: +2 al bloqueo si adivinas quién ataca (gasta más resistencia).' },
    { sel: '.slot.elegible', tambien: '.btn-jugada', hacer: true, txt: 'Su armador está en la red y puede pasar de segunda. <b>Tócalo para bloquearlo</b>: si aciertas, sumas +1.' }
  ],
  def: [
    { sel: carta('Defensa en Plancha'), hacer: true, txt: 'El balón pasó tu bloqueo. <b>Toca «Defensa en Plancha»</b>: +2 a la defensa.' },
    { sel: '#btn-fase', hacer: true, txt: '<b>Tira la defensa</b>. Quién defiende sale al azar y debe llegar al número que pide la jugada.' }
  ],
  atq: [
    { sel: '#dados-panel', txt: '¡Defendiste! Ahora <b>contraatacas</b>. Si tu ataque supera al bloqueo por 4 o más, es punto directo.' },
    { sel: '.carta.usable[data-tipo="Ataque"]', hacer: true, txt: '<b>Elige una carta de Ataque</b>, la que quieras.' },
    { sel: '.slot.elegible', tambien: '.btn-jugada', hacer: true, txt: '<b>Toca a un jugador iluminado</b> para rematar.' }
  ],
  banca: [
    { sel: '#btn-banquillo', hacer: true, txt: 'Ya tienes suplentes. <b>Pulsa «Ver»</b> para abrir tu banquillo.' },
    { sel: '#btn-cerrar-banquillo', hacer: true, txt: 'Aquí revisas suplentes, líbero, estadísticas y energía. Los cambios se hacen al terminar un punto. <b>Ciérralo</b> para seguir.' }
  ]
};

// estas cosas nunca se bloquean: el globo, los dados y la salida
const SIEMPRE = '#globo, #escena, #btn-reload, #confirmar-salida';
let vistos = new Set(), cola = [], abierto = null, paso = null;

function quitarGlobo() {
  abierto?.remove(); abierto = null; paso = null;
  document.querySelectorAll('.tuto-foco').forEach(e => e.classList.remove('tuto-foco'));
}
export function cerrarGuia() { quitarGlobo(); cola = []; }
export function reiniciarGuia() { cerrarGuia(); vistos = new Set(); }
export function guia(clave) {
  if (!vistos.has(clave)) { vistos.add(clave); cola.push(...GUIA[clave]); }
  // espera a que la pantalla termine de dibujarse
  queueMicrotask(() => abierto ? enfocar() : siguiente());
}

function siguiente() {
  quitarGlobo();
  const p = cola.shift();
  if (!p) return;
  // una acción que ya no se puede (o no hace falta) hacer se salta, para no trabar el tutorial
  const el = document.querySelector(p.sel);
  if (!el || (p.hacer && (el.disabled || p.listo?.()))) return siguiente();
  paso = p;
  abierto = document.createElement('div');
  abierto.id = 'globo';
  abierto.innerHTML = `<div class="globo-texto">${typeof p.txt === 'function' ? p.txt() : p.txt}</div>` + (p.hacer ? '<div class="globo-pista">👆 Hazlo para continuar</div>' : '<button type="button" class="go mini">Entendido</button>');
  abierto.querySelector('button')?.addEventListener('click', siguiente);
  document.body.appendChild(abierto);
  el.scrollIntoView({ block: 'nearest' });
  enfocar();
}

// Coloca el globo al lado de lo que explica, tapando lo menos posible
function enfocar() {
  if (!abierto) return;
  document.querySelectorAll('.tuto-foco').forEach(e => e.classList.remove('tuto-foco'));
  abierto.style.visibility = document.body.classList.contains('tirando') ? 'hidden' : '';
  const focos = [...document.querySelectorAll(paso.sel)];
  if (!focos.length) return siguiente();
  focos.forEach(e => e.classList.add('tuto-foco'));
  const rects = focos.map(e => e.getBoundingClientRect());
  const union = { left: Math.min(...rects.map(r => r.left)), top: Math.min(...rects.map(r => r.top)), right: Math.max(...rects.map(r => r.right)), bottom: Math.max(...rects.map(r => r.bottom)) };
  const libres = paso.libre ? [...document.querySelectorAll(paso.libre)].map(e => e.getBoundingClientRect()) : [];
  // que tampoco tape los dados
  const dados = document.getElementById('dados-panel')?.getBoundingClientRect();
  if (dados?.width && !focos.some(e => e.id === 'dados-panel')) libres.push(dados);
  const w = abierto.offsetWidth, h = abierto.offsetHeight, M = 8, S = 16;
  const limite = (v, min, max) => Math.max(min, Math.min(v, max));
  const tapa = (x, y, r) => Math.max(0, Math.min(x + w, r.right) - Math.max(x, r.left)) * Math.max(0, Math.min(y + h, r.bottom) - Math.max(y, r.top));
  let mejor = null;
  [union, ...rects].forEach((t, n) => {
    const cx = (t.left + t.right) / 2, cy = (t.top + t.bottom) / 2;
    [['der', t.right + S, cy - h / 2], ['izq', t.left - w - S, cy - h / 2], ['abajo', cx - w / 2, t.bottom + S], ['arriba', cx - w / 2, t.top - h - S]].forEach(([lado, x0, y0], i) => {
      const x = limite(x0, M, innerWidth - w - M), y = limite(y0, M, innerHeight - h - M);
      const tapado = rects.reduce((a, r) => a + tapa(x, y, r), 0) * 4 + libres.reduce((a, r) => a + tapa(x, y, r), 0) * 2;
      const puntos = tapado / (w * h) * 1000 + Math.hypot(x - x0, y - y0) + i * 2 + n;
      if (!mejor || puntos < mejor.puntos) mejor = { puntos, lado, x, y, cx, cy };
    });
  });
  abierto.style.left = `${mejor.x}px`;
  abierto.style.top = `${mejor.y}px`;
  abierto.dataset.lado = mejor.lado;
  abierto.style.setProperty('--fx', `${limite(mejor.cx - mejor.x, 22, w - 22)}px`);
  abierto.style.setProperty('--fy', `${limite(mejor.cy - mejor.y, 22, h - 22)}px`);
}

// Mientras hay un globo, solo se puede tocar lo que el globo pide
function vigilar(ev) {
  if (!paso || ev.target.closest(SIEMPRE)) return;
  const esAccion = paso.hacer && (ev.target.closest(paso.sel) || (paso.tambien && ev.target.closest(paso.tambien)));
  if (!esAccion && !(paso.hacer && paso.libre && ev.target.closest(paso.libre))) {
    ev.stopPropagation(); ev.preventDefault();
    abierto.classList.remove('llama'); void abierto.offsetWidth; abierto.classList.add('llama');
    return;
  }
  const actual = paso;
  // con condición (elegir 6 titulares) se revisa después de que el juego reaccione
  if (actual.listo) setTimeout(() => { if (paso !== actual) return; actual.listo() ? siguiente() : enfocar(); });
  else if (esAccion) { quitarGlobo(); setTimeout(() => { if (!abierto) siguiente(); }); }
  else setTimeout(enfocar);
}
document.addEventListener('click', vigilar, true);
document.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest?.('.slot')) vigilar(ev); }, true);
addEventListener('resize', enfocar);
addEventListener('scroll', enfocar, true);
// mientras giran los dados el globo se esconde
new MutationObserver(enfocar).observe(document.body, { childList: true });
