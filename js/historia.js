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

// ===== GLOBOS DEL TUTORIAL: [elemento a destacar, texto] =====
const GUIA = {
  draft: [
    ['#btn-sortear', 'Primero sortea quién saca. Hasta entonces no puedes armar el equipo.'],
    ['#draft-grid', 'Cada carta muestra 6 estadísticas: saque, recepción, armado, ataque, bloqueo y defensa. También la resistencia y la pasiva (★), una habilidad propia.'],
    ['#r5-slots', 'Toca a tus 6 titulares para ocupar las zonas Z1 a Z6 (o usa «Llenar R5 Automático»). Z1 saca, Z2 a Z4 juegan en la red y Diego, el líbero, entra solo. Luego confirma.']
  ],
  fase0: [
    ['.court-wrap', 'Esta es la cancha. El rival está arriba de la red y tu equipo abajo. El marcador y quién saca aparecen en la barra superior.'],
    ['#fase-titulo', 'Aquí ves la fase del punto y qué hacer. El botón de abajo avanza. Cuando brille un jugador, tócalo para actuar.'],
    ['#mano', 'Tu mano de cartas. Ahora (Fase 0) puedes usar 1 carta de Prep, que recupera energía o sube la química, o cambiar una carta con la ×.'],
    ['#log', 'El registro de jugadas anota cada dado, bono, carta y punto. Si no entiendes un resultado, míralo aquí.'],
    ['#pal-banca', 'El banquillo: toca «Ver» para revisar suplentes, líbero, estadísticas y energía. Hoy no tienes suplentes: solo está Diego, que reemplaza a tu central del fondo.']
  ],
  saque: [
    ['.sacador-slot', 'Toca a tu sacador. Cada acción es 1 dado (1 a 6) + bono de estadística: 59 o menos da -1, 60-69 da 0, 70-79 da +1, 80-89 da +2, 90 o más da +3 (99 da +4).'],
    ['#mano', 'Antes de sacar puedes activar una carta de Saque: su bono se suma a tu tirada. Si tu saque supera a la recepción por 4 o más, es punto directo (ACE).']
  ],
  atq: [
    ['.slot.elegible', '¡Atacas! Toca al jugador iluminado. Sumas dado + ataque + armado + calidad de la recepción + carta + pasiva.'],
    ['#mano', 'Una carta de Ataque suma bono o cambia la jugada (quién ataca o cómo). Actívala antes de tocar al atacante.'],
    ['#log', 'Ataque menos bloqueo: 4 o más es punto tuyo; 2 o 3, defienden con 6; de -1 a 1, defienden con 5; -2 o menos, te bloquean y es punto rival.']
  ],
  blq: [
    ['.slot.elegible', 'Te atacan. Toca al rival que crees que va a atacar. Si aciertas tienes +1 y sirve tu carta de Bloqueo; si fallas, -1.']
  ],
  def: [
    ['#btn-fase', 'El balón pasó tu bloqueo. Puedes activar una carta de Defensa y tirar. Tu dado + defensa + bonos debe llegar al umbral. Si llega, contraatacas; si no, punto rival.']
  ],
  defRival: [
    ['#btn-fase', 'Tu ataque pasó el bloqueo. El rival intenta defender: si falla, ganas el punto; si lo logra, contraataca.']
  ],
  finPunto: [
    ['#score-top', 'Punto terminado. Ganas puntos con un ACE, un remate o bloqueo directo, o si el rival no defiende o falla el saque. Los pierdes cuando le pasa a tu equipo.'],
    ['.court-wrap', 'Cada acción gasta resistencia: bajo 60% el jugador rinde -1 y bajo 30%, -2. Entre puntos puedes hacer cambios desde el banquillo. Sigue con «Siguiente Punto».']
  ],
  rotacion: [
    ['.court-wrap', '¡Rotación! Si el equipo que recibía gana el punto, recupera el saque y todos avanzan una zona. El que llega a Z1 saca.']
  ]
};

let vistos = new Set(), cola = [], abierto = null;
export function cerrarGuia() {
  abierto?.remove(); abierto = null; cola = [];
  document.querySelectorAll('.tuto-foco').forEach(e => e.classList.remove('tuto-foco'));
}
export function reiniciarGuia() { cerrarGuia(); vistos = new Set(); }
export function guia(clave) {
  if (!vistos.has(clave)) { vistos.add(clave); cola.push(...GUIA[clave]); }
  // espera a que la pantalla termine de dibujarse
  queueMicrotask(() => abierto ? enfocar() : siguiente());
}
function enfocar() {
  if (!abierto) return;
  document.querySelectorAll('.tuto-foco').forEach(e => e.classList.remove('tuto-foco'));
  const foco = document.querySelector(abierto.dataset.sel);
  if (!foco) return;
  foco.classList.add('tuto-foco');
  foco.scrollIntoView({ block: 'nearest' });
  const r = foco.getBoundingClientRect();
  abierto.classList.toggle('arriba', r.top + r.height / 2 > innerHeight / 2);
}
function siguiente() {
  abierto?.remove(); abierto = null;
  document.querySelectorAll('.tuto-foco').forEach(e => e.classList.remove('tuto-foco'));
  const paso = cola.shift();
  if (!paso) return;
  abierto = document.createElement('div');
  abierto.id = 'globo'; abierto.dataset.sel = paso[0];
  abierto.innerHTML = `<p>${paso[1]}</p><button type="button" class="go mini">Entendido</button>`;
  abierto.querySelector('button').onclick = siguiente;
  document.body.appendChild(abierto);
  enfocar();
}
