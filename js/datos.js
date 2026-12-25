export const COSTOS = {
  accion: 10,
  rally: 5,
  saqueSalto: 15,
  defSinBloqueo: 15,
  liberoDefSinBloqueo: 10,
  liberoAccion: 5,
  bancaDescanso: 5
};

export const MAX_MANO = 7;

export const RIVALES_QUILICURA = [
  { id:'inifinitum', ronda:'Octavos', nombre:'Inifinitum', desc:'Niños que se creen buenos. Desordenados y predecibles.', ovrAjuste:-22, quimica:65, probBloqueoInteligente:0.25, umbralCambioRes:20, probUsarCarta:0.35 },
  { id:'memesis',    ronda:'Cuartos', nombre:'Mémesis',    desc:'Niños revoltosos. Ofensivos, apuran el ataque y gastan cartas.', ovrAjuste:-18, quimica:70, probBloqueoInteligente:0.35, umbralCambioRes:25, probUsarCarta:0.55 },
  { id:'eugenia',    ronda:'Semifinal', nombre:'Barrio Eugenia +35', desc:'Viejos mañosos. Buena defensa y cuidan su energía con Tiempo/Pizza.', ovrAjuste:-14, quimica:76, probBloqueoInteligente:0.45, umbralCambioRes:35, probUsarCarta:0.70 },
  { id:'bcc',        ronda:'Final',   nombre:'BCC',        desc:'Eterno campeón de Quilicura. Química alta, banca activa y juego completo.', ovrAjuste:-10, quimica:82, probBloqueoInteligente:0.55, umbralCambioRes:40, probUsarCarta:0.85 }
];

export const rolesR5 = ['Armador', 'Punta', 'Central', 'Opuesto', 'Punta', 'Central'];

export const poolPalmares = [
  { id:'p1', nombre:'Benja', rol:'Armador', saque:72, recepcion:68, armado:88, ataque:62, bloqueo:64, defensa:75, res:100, pasiva:'El Pegamento (Quím 80+: +1 todo)' },
  { id:'p2', nombre:'Seba', rol:'Armador', saque:76, recepcion:65, armado:82, ataque:66, bloqueo:61, defensa:72, res:100, pasiva:'Toque Sorpresa (+1 Pasada 2da)' },
  { id:'p3', nombre:'Pedro', rol:'Armador', saque:69, recepcion:70, armado:79, ataque:60, bloqueo:65, defensa:76, res:100, pasiva:'Incansable (gasta menos Res)' },
  { id:'p4', nombre:'Tincho', rol:'Punta', saque:76, recepcion:80, armado:65, ataque:82, bloqueo:71, defensa:77, res:100, pasiva:'De Fuego (abajo 3+: 5=crítico)' },
  { id:'p5', nombre:'Aaron', rol:'Punta', saque:70, recepcion:84, armado:64, ataque:76, bloqueo:69, defensa:81, res:100, pasiva:'Muralla Trasera (+1 Rec en 5/6)' },
  { id:'p6', nombre:'Milo', rol:'Punta', saque:81, recepcion:73, armado:60, ataque:85, bloqueo:72, defensa:70, res:100, pasiva:'Saque Bomba (+1 Saque)' },
  { id:'p7', nombre:'Gio', rol:'Punta', saque:74, recepcion:77, armado:66, ataque:78, bloqueo:68, defensa:75, res:100, pasiva:'Cruce Limpio (+1 en Pipe)' },
  { id:'p8', nombre:'Vicho', rol:'Punta', saque:68, recepcion:82, armado:62, ataque:75, bloqueo:66, defensa:80, res:100, pasiva:'Estable (ignora 1er bajón)' },
  { id:'p9', nombre:'Pancho', rol:'Punta', saque:79, recepcion:71, armado:59, ataque:84, bloqueo:70, defensa:69, res:100, pasiva:'Clutch (6 natural +1 daño)' },
  { id:'p10', nombre:'Cristóbal', rol:'Central', saque:68, recepcion:58, armado:55, ataque:80, bloqueo:88, defensa:62, res:100, pasiva:'Pared Inamovible (Doble Bloq gratis)' },
  { id:'p11', nombre:'Leandro', rol:'Central', saque:71, recepcion:59, armado:56, ataque:78, bloqueo:84, defensa:64, res:100, pasiva:'Lectura de Red (+1 Bloqueo)' },
  { id:'p12', nombre:'Ema', rol:'Central', saque:73, recepcion:55, armado:54, ataque:83, bloqueo:81, defensa:60, res:100, pasiva:'Primer Tiempo (+1 Cruce)' },
  { id:'p13', nombre:'Tommy', rol:'Central', saque:66, recepcion:57, armado:52, ataque:77, bloqueo:86, defensa:63, res:100, pasiva:'Techo Alto (bloqueo empata=gana)' },
  { id:'p14', nombre:'Martín', rol:'Central', saque:70, recepcion:60, armado:58, ataque:79, bloqueo:79, defensa:65, res:100, pasiva:'Versátil (+1 si rota)' },
  { id:'p15', nombre:'Claudio', rol:'Opuesto', saque:84, recepcion:60, armado:58, ataque:90, bloqueo:78, defensa:66, res:100, pasiva:'Cafeína (+2 sin bajón)' },
  { id:'p16', nombre:'Héctor', rol:'Opuesto', saque:80, recepcion:62, armado:60, ataque:86, bloqueo:75, defensa:68, res:100, pasiva:'Zaguero Letal (+1 desde Z1)' },
  { id:'p17', nombre:'Alhan', rol:'Opuesto', saque:82, recepcion:58, armado:55, ataque:88, bloqueo:80, defensa:63, res:100, pasiva:'Martillo (ignora cansancio)' },
  { id:'p18', nombre:'Miguel', rol:'Opuesto', saque:79, recepcion:60, armado:57, ataque:84, bloqueo:76, defensa:65, res:100, pasiva:'Enérgico (+10 Res inicial)' },
  { id:'p19', nombre:'Diego', rol:'Libero', saque:null, recepcion:91, armado:78, ataque:null, bloqueo:null, defensa:92, res:100, pasiva:'Motor Defensivo (gasto reducido)' }
];

export const poolRivalBase = [
  { id:'r1', nombre:'Matías', rol:'Armador', saque:72, recepcion:68, armado:88, ataque:62, bloqueo:64, defensa:75, res:100, pasiva:'El Pegamento' },
  { id:'r2', nombre:'Sebastián', rol:'Armador', saque:76, recepcion:65, armado:82, ataque:66, bloqueo:61, defensa:72, res:100, pasiva:'Toque Sorpresa' },
  { id:'r3', nombre:'Dusan', rol:'Punta', saque:76, recepcion:80, armado:65, ataque:82, bloqueo:71, defensa:77, res:100, pasiva:'De Fuego' },
  { id:'r4', nombre:'Vicente', rol:'Punta', saque:70, recepcion:84, armado:64, ataque:76, bloqueo:69, defensa:81, res:100, pasiva:'Muralla Trasera' },
  { id:'r5', nombre:'Noé', rol:'Punta', saque:74, recepcion:77, armado:66, ataque:78, bloqueo:68, defensa:75, res:100, pasiva:'Cruce Limpio' },
  { id:'r6', nombre:'Rafael', rol:'Punta', saque:79, recepcion:71, armado:59, ataque:84, bloqueo:70, defensa:69, res:100, pasiva:'Clutch' },
  { id:'r7', nombre:'Gabriel', rol:'Central', saque:68, recepcion:58, armado:55, ataque:80, bloqueo:88, defensa:62, res:100, pasiva:'Pared Inamovible' },
  { id:'r8', nombre:'Tomás', rol:'Central', saque:71, recepcion:59, armado:56, ataque:78, bloqueo:84, defensa:64, res:100, pasiva:'Lectura de Red' },
  { id:'r9', nombre:'Simón', rol:'Central', saque:66, recepcion:57, armado:52, ataque:77, bloqueo:86, defensa:63, res:100, pasiva:'Techo Alto' },
  { id:'r10', nombre:'Bastián', rol:'Opuesto', saque:84, recepcion:60, armado:58, ataque:90, bloqueo:78, defensa:66, res:100, pasiva:'Cafeína' },
  { id:'r11', nombre:'Ignacio', rol:'Opuesto', saque:80, recepcion:62, armado:60, ataque:86, bloqueo:75, defensa:68, res:100, pasiva:'Zaguero Letal' },
  { id:'r12', nombre:'Jaime', rol:'Libero', saque:null, recepcion:88, armado:82, ataque:null, bloqueo:null, defensa:89, res:100, pasiva:'Armador de Emergencia' }
];

export const cartasBase = [
  { nombre:'Saque con Salto', tipo:'Saque', bono:2, desc:'+2 Saque (15 Res; 1 nat = falta)' },
  { nombre:'Saque Dirigido', tipo:'Saque', bono:1, desc:'+1 Saque al peor receptor' },
  { nombre:'Saque en Cinta', tipo:'Saque', bono:1, desc:'+1 Saque; empate/+1 deja rival -2' },
  { nombre:'Pipe / Zaguero', tipo:'Ataque', bono:1, desc:'Solo ataca Punta zaguero Z6 (+1)' },
  { nombre:'Cruce Rápido', tipo:'Ataque', bono:1, desc:'Solo ataca el Central (+1), aun con mala recepción' },
  { nombre:'Block-Out', tipo:'Ataque', bono:1, desc:'+1 Ataque (empate = punto)' },
  { nombre:'Pasada de 2da', tipo:'Ataque', bono:1, desc:'Armador ataca en 2do toque (+1)' },
  { nombre:'Dejada / Amague', tipo:'Ataque', bono:0, desc:'Ignora bloqueo; def rival umbral -1' },
  { nombre:'Cruce Falso', tipo:'Ataque', bono:1, desc:'Solo ataca Punta o Central; anula el +1 del bloqueo (+1)' },
  { nombre:'Doble Bloqueo', tipo:'Bloqueo', bono:2, desc:'+2 Bloqueo si adivinas la zona' },
  { nombre:'Bloqueo con la Cara', tipo:'Bloqueo', bono:2, desc:'+2 Bloqueo (-15 Res al bloqueador)' },
  { nombre:'Defensa en Plancha', tipo:'Defensa', bono:2, desc:'+2 Defensa en Fase 3' },
  { nombre:'Defensa con el Pie', tipo:'Defensa', bono:1, desc:'+1 Defensa (5-6 nat = salva seguro)' },
  { nombre:'Tiempo Técnico', tipo:'Prep', bono:0, desc:'Solo Fase 0: titulares +20 Res' },
  { nombre:'Gatorade', tipo:'Prep', bono:0, desc:'Solo Fase 0: titulares +20 Res' },
  { nombre:'Calambrón', tipo:'Prep', bono:0, desc:'Solo Fase 0: rival -20 Res al azar' },
  { nombre:'Comer una Pizza', tipo:'Prep', bono:0, desc:'Solo Fase 0: +10 Quím y +15 Res' },
  { nombre:'Hinchada a Favor', tipo:'Prep', bono:0, desc:'Solo Fase 0: +15 Quím y roba 1 carta' },
  { nombre:'Pastilla Cafeína', tipo:'Prep', bono:0, desc:'Solo Fase 0: +15 Res al armador/sacador' }
];
