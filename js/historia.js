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
    <ul><li><b>Seba</b>, armador</li><li><b>Gio</b> y <b>Pancho</b>, puntas</li><li><b>Ema</b> y <b>Leandro</b>, centrales</li><li><b>Héctor</b>, opuesto</li><li><b>Diego</b>, líbero</li></ul>
    <p>Hoy toca un amistoso contra el <b>club Palmares</b>. Es tu oportunidad para aprender a dirigir. El partido es a 5 puntos, con 2 de diferencia.</p>`,
    [['Jugar el amistoso', jugar], ['Saltar tutorial', saltar, 'sec']]);
}

export function fichaje(terminar) {
  const unido = () => escena(`<h2>¡Bienvenido a Palmares!</h2>
    <p><b>Seba, Gio, Ema, Héctor, Pancho, Leandro y Diego</b> se unieron al club contigo como entrenador.</p>
    <p>Ahora tienes la plantilla completa de Palmares para comenzar el Modo Historia.</p>`, [['Comenzar el Modo Historia', terminar]]);
  escena(`<h2>Una propuesta</h2>
    <p>Los jugadores de Palmares se acercan después del partido:</p>
    <p>«Nuestro entrenador se fue del país y necesitamos uno nuevo. ¿Quieres entrenarnos?»</p>`, [['SI', unido], ['ACEPTO', unido]]);
}

// ===== GLOBOS DEL TUTORIAL =====
// Sin "hacer": globo informativo, se cierra con "Entendido".
// Con "hacer": true: se cierra solo cuando el jugador hace la acción.
//   sel   = lo que se destaca y hay que tocar (el globo sale a su lado)
//   libre = otras cosas que también se pueden tocar mientras tanto
//   listo = condición extra para dar la acción por hecha
const GUIA = {
  draft: [
    { sel: '#btn-sortear', hacer: true, txt: 'Primero sortea quién saca: <b>pulsa este botón</b>. Hasta entonces no puedes armar el equipo.' },
    { sel: '#draft-grid', txt: 'Estas son las cartas de tus jugadores. Cada una muestra 6 estadísticas (saque, recepción, armado, ataque, bloqueo y defensa), la resistencia y la pasiva (★), su habilidad propia.' },
    { sel: '#draft-grid', hacer: true, libre: '#btn-auto-draft, #btn-reset-draft', listo: () => !document.getElementById('btn-confirmar-draft').disabled,
      txt: '<b>Toca a tus 6 titulares</b> para ocupar las zonas Z1 a Z6 (o usa «Llenar R5 Automático»). Z1 saca, Z2 a Z4 juegan en la red y Diego, el líbero, entra solo.' },
    { sel: '#btn-confirmar-draft', hacer: true, txt: 'Equipo listo. <b>Confirma</b> para empezar el partido.' }
  ],
  fase0: [
    { sel: '.court-wrap', txt: 'Esta es la cancha. El rival está arriba de la red y tu equipo abajo. El marcador y quién saca aparecen en la barra superior.' },
    { sel: '#fase-titulo', txt: 'Aquí ves la fase del punto y qué hacer. Cuando un jugador brille, tócalo para actuar.' },
    { sel: '#mano', txt: 'Esta es tu mano. Ahora (Fase 0) puedes usar 1 carta de Prep, que recupera energía o sube la química, o cambiar una carta con la ×.' },
    { sel: '#log', txt: 'El registro de jugadas anota cada dado, bono, carta y punto. Si no entiendes un resultado, míralo aquí.' },
    { sel: '#btn-banquillo', hacer: true, txt: 'Este es tu banquillo. <b>Pulsa «Ver»</b> para abrirlo.' },
    { sel: '#btn-cerrar-banquillo', hacer: true, txt: 'Aquí revisas suplentes, líbero, estadísticas y energía. Hoy no tienes suplentes: solo está Diego, que reemplaza a tu central del fondo. <b>Ciérralo</b> para seguir.' },
    { sel: '#btn-fase', hacer: true, libre: '#mano', txt: 'Si quieres, usa una carta de Prep. Luego <b>pulsa el botón verde</b> para seguir.' }
  ],
  saque: [
    { sel: '.sacador-slot', txt: 'Este es tu sacador. Cada acción es 1 dado (1 a 6) + bono de estadística: 59 o menos da -1, 60-69 da 0, 70-79 da +1, 80-89 da +2, 90 a 98 da +3 y 99 da +4.' },
    { sel: '#mano', txt: 'Antes de sacar puedes activar una carta de Saque: su bono se suma a tu tirada. Si tu saque supera a la recepción por 4 o más, es punto directo (ACE).' },
    { sel: '.sacador-slot', hacer: true, libre: '#mano', txt: '<b>Toca a tu sacador</b> para sacar.' }
  ],
  atq: [
    { sel: '#log', txt: '¡Atacas! El resultado es ataque menos bloqueo: 4 o más es punto tuyo; 2 o 3, el rival debe defender con 6; de -1 a 1, con 5; -2 o menos, te bloquean y es punto rival.' },
    { sel: '#mano', txt: 'Una carta de Ataque suma bono o cambia la jugada (quién ataca o cómo). Actívala antes de tocar al atacante.' },
    { sel: '.slot.elegible', hacer: true, libre: '#mano', txt: '<b>Toca a un jugador iluminado</b> para atacar. Sumas dado + ataque + armado + calidad de la recepción + carta + pasiva.' }
  ],
  blq: [
    { sel: '.slot.elegible', hacer: true, libre: '#mano', txt: 'Te atacan. <b>Toca al rival</b> que crees que va a atacar. Si aciertas tienes +1 y sirve tu carta de Bloqueo; si fallas, -1.' }
  ],
  def: [
    { sel: '#btn-fase', hacer: true, libre: '#mano', txt: 'El balón pasó tu bloqueo. Puedes activar una carta de Defensa. Tu dado + defensa + bonos debe llegar al umbral: si llega, contraatacas; si no, punto rival. <b>Pulsa el botón</b> para tirar.' }
  ],
  defRival: [
    { sel: '#btn-fase', hacer: true, txt: 'Tu ataque pasó el bloqueo. Si el rival no defiende, ganas el punto; si lo logra, contraataca. <b>Pulsa el botón</b>.' }
  ],
  finPunto: [
    { sel: '#score-top', txt: 'Punto terminado. Ganas puntos con un ACE, un remate o bloqueo directo, o si el rival no defiende o falla el saque. Los pierdes cuando le pasa a tu equipo.' },
    { sel: '.court-wrap', txt: 'Cada acción gasta resistencia: bajo 60% el jugador rinde -1 y bajo 30%, -2. Entre puntos puedes hacer cambios desde el banquillo.' },
    { sel: '#btn-fase', hacer: true, libre: '#pal-banca, #banquillo-panel, .slot, #mano', txt: '<b>Pulsa «Siguiente Punto»</b> para seguir jugando.' }
  ],
  rotacion: [
    { sel: '.court-wrap', txt: '¡Rotación! Si el equipo que recibía gana el punto, recupera el saque y todos avanzan una zona. El que llega a Z1 saca.' }
  ]
};

// estas cosas nunca se bloquean: el globo, los dados y la salida
const SIEMPRE = '#globo, #dados-capa, #escena, #btn-reload, #confirmar-salida';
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
  abierto.innerHTML = `<p>${p.txt}</p>` + (p.hacer ? '<div class="globo-pista">👆 Hazlo para continuar</div>' : '<button type="button" class="go mini">Entendido</button>');
  abierto.querySelector('button')?.addEventListener('click', siguiente);
  document.body.appendChild(abierto);
  el.scrollIntoView({ block: 'nearest' });
  enfocar();
}

// Coloca el globo al lado de lo que explica, tapando lo menos posible
function enfocar() {
  if (!abierto) return;
  document.querySelectorAll('.tuto-foco').forEach(e => e.classList.remove('tuto-foco'));
  abierto.style.visibility = document.getElementById('dados-capa') ? 'hidden' : '';
  const focos = [...document.querySelectorAll(paso.sel)];
  if (!focos.length) return siguiente();
  focos.forEach(e => e.classList.add('tuto-foco'));
  const rects = focos.map(e => e.getBoundingClientRect());
  const union = { left: Math.min(...rects.map(r => r.left)), top: Math.min(...rects.map(r => r.top)), right: Math.max(...rects.map(r => r.right)), bottom: Math.max(...rects.map(r => r.bottom)) };
  const libres = paso.libre ? [...document.querySelectorAll(paso.libre)].map(e => e.getBoundingClientRect()) : [];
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
  const esAccion = paso.hacer && ev.target.closest(paso.sel);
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
