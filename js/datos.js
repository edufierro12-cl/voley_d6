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

export const LIGAS = [
  {
    id: 'quilicura',
    recargas: [], recargasFinal: [], premioOficial: 2, premioAmistoso: 1,
    nombre: 'Liga de Quilicura',
    setsParaGanar: 1,
    puntosSet: 7,
    puntosFinal: 10,
    rivales: [
      { id:'q_inifinitum', ronda:'Octavos',   nombre:'Inifinitum',        desc:'Niños que se creen buenos. Desordenados y predecibles.', ovrAjuste:-22, quimica:62, probBloqueoInteligente:0.25, umbralCambioRes:20, probUsarCarta:0.35 },
      { id:'q_memesis',    ronda:'Cuartos',   nombre:'Mémesis',           desc:'Niños revoltosos. Ofensivos, apuran el ataque.', ovrAjuste:-18, quimica:68, probBloqueoInteligente:0.35, umbralCambioRes:25, probUsarCarta:0.50 },
      { id:'q_eugenia',    ronda:'Semifinal', nombre:'Barrio Eugenia +35',desc:'Viejos mañosos. Buena defensa y cuidan su energía.', ovrAjuste:-15, quimica:72, probBloqueoInteligente:0.42, umbralCambioRes:35, probUsarCarta:0.65 },
      { id:'q_bcc',        ronda:'Final',     nombre:'BCC',               desc:'Eterno campeón de Quilicura. Juego completo.', ovrAjuste:-12, quimica:76, probBloqueoInteligente:0.48, umbralCambioRes:40, probUsarCarta:0.75 }
    ]
  },
  {
    id: 'sanbernardo',
    recargas: [], recargasFinal: [], premioOficial: 3, premioAmistoso: 2,
    nombre: 'Liga de San Bernardo',
    setsParaGanar: 2,
    puntosSet: 5,
    puntosFinal: 7,
    rivales: [
      { id:'sb_tetra',   ronda:'Octavos',   nombre:'Tetracolor',       desc:'Equilibrados y ordenados con los cambios.', ovrAjuste:-10, quimica:74, probBloqueoInteligente:0.45, umbralCambioRes:35, probUsarCarta:0.65 },
      { id:'sb_urbanos', ronda:'Cuartos',   nombre:'Urbanos',          desc:'Juego rápido por el centro (Z3).', ovrAjuste:-8, quimica:77, probBloqueoInteligente:0.50, umbralCambioRes:35, probUsarCarta:0.70 },
      { id:'sb_peces',   ronda:'Semifinal', nombre:'Peces Infernales', desc:'Agresivos al saque buscando ACE.', ovrAjuste:-6, quimica:80, probBloqueoInteligente:0.52, umbralCambioRes:40, probUsarCarta:0.75 },
      { id:'sb_aboh',    ronda:'Final',     nombre:'ABOH',             desc:'Viejos crack. Letales en lectura de red.', ovrAjuste:-4, quimica:82, probBloqueoInteligente:0.58, umbralCambioRes:40, probUsarCarta:0.80 }
    ]
  },
  {
    id: 'a3',
    recargas: [5], recargasFinal: [5], premioOficial: 4, premioAmistoso: 3,
    nombre: 'Liga A3',
    setsParaGanar: 3,
    puntosSet: 5,
    puntosFinal: 7,
    rivales: [
      { id:'a3_maipu',    ronda:'Octavos',   nombre:'Vóley Maipú',        desc:'Defensivos, estiran todos los rallies.', ovrAjuste:-2, quimica:82, probBloqueoInteligente:0.55, umbralCambioRes:45, probUsarCarta:0.80 },
      { id:'a3_rancagua', ronda:'Cuartos',   nombre:'CD Rancagua Sur',    desc:'Muro central muy sólido en red.', ovrAjuste:0,  quimica:84, probBloqueoInteligente:0.60, umbralCambioRes:45, probUsarCarta:0.82 },
      { id:'a3_ubb',      ronda:'Semifinal', nombre:'Univ. del Bío-Bío',  desc:'Tácticos y cuidadosos con su mazo.', ovrAjuste:2,  quimica:86, probBloqueoInteligente:0.62, umbralCambioRes:45, probUsarCarta:0.85 },
      { id:'a3_villa',    ronda:'Final',     nombre:'Villa Alemana Vóley',desc:'Completo de ascenso, muy parejo.', ovrAjuste:4,  quimica:88, probBloqueoInteligente:0.65, umbralCambioRes:50, probUsarCarta:0.88 }
    ]
  },
  {
    id: 'a2',
    recargas: [5], recargasFinal: [3, 5], premioOficial: 5, premioAmistoso: 3,
    nombre: 'Liga A2',
    setsParaGanar: 3,
    puntosSet: 7,
    puntosFinal: 10,
    rivales: [
      { id:'a2_curico', ronda:'Octavos',   nombre:'Curicó Vóley',       desc:'Buena química y recepción firme.', ovrAjuste:5, quimica:88, probBloqueoInteligente:0.65, umbralCambioRes:50, probUsarCarta:0.88 },
      { id:'a2_temuco', ronda:'Cuartos',   nombre:'Temuco Sur',         desc:'Opuesto potente y saques con salto.', ovrAjuste:6, quimica:89, probBloqueoInteligente:0.68, umbralCambioRes:50, probUsarCarta:0.90 },
      { id:'a2_stgo',   ronda:'Semifinal', nombre:'Santiago Oriente',   desc:'Lectura de bloqueo casi perfecta.', ovrAjuste:7, quimica:90, probBloqueoInteligente:0.70, umbralCambioRes:50, probUsarCarta:0.90 },
      { id:'a2_conce',  ronda:'Final',     nombre:'Concepción Vóley',   desc:'Rival de final A2, sin puntos débiles.', ovrAjuste:8, quimica:92, probBloqueoInteligente:0.72, umbralCambioRes:55, probUsarCarta:0.92 }
    ]
  },
  {
    id: 'a1',
    recargas: [3, 5], recargasFinal: [4, 5], premioOficial: 5, premioAmistoso: 3,
    nombre: 'Liga A1',
    setsParaGanar: 3,
    puntosSet: 10,
    puntosFinal: 15,
    rivales: [
      { id:'a1_linares', ronda:'Octavos',   nombre:'Linares Vóley',   desc:'Potencia de primera división.', ovrAjuste:9,  quimica:92, probBloqueoInteligente:0.74, umbralCambioRes:55, probUsarCarta:0.92 },
      { id:'a1_excelsior',ronda:'Cuartos',  nombre:'Excélsior',       desc:'Gran defensa y contraataque rápido.', ovrAjuste:10, quimica:94, probBloqueoInteligente:0.76, umbralCambioRes:55, probUsarCarta:0.94 },
      { id:'a1_murano',  ronda:'Semifinal', nombre:'Club Murano',     desc:'Élite nacional en todas las fases.', ovrAjuste:11, quimica:95, probBloqueoInteligente:0.78, umbralCambioRes:55, probUsarCarta:0.95 },
      { id:'a1_stthomas',ronda:'Final',     nombre:'St. Thomas A1',   desc:'Campeón nacional. Nivel máximo.', ovrAjuste:13, quimica:98, probBloqueoInteligente:0.82, umbralCambioRes:60, probUsarCarta:0.98 }
    ]
  }
];

export const rolesR5 = ['Armador', 'Punta', 'Central', 'Opuesto', 'Punta', 'Central'];

// Valores iniciales de Palmares rebajados para que la campaña tenga dificultad real y evolución
export const poolPalmaresBase = [
  { id:'p1',  nombre:'Benja',     rol:'Armador', saque:60, recepcion:56, armado:72, ataque:50, bloqueo:52, defensa:61, res:100, pasiva:'El Pegamento (Quím sobre 80: +1 todo)' },
  { id:'p2',  nombre:'Seba',      rol:'Armador', saque:63, recepcion:54, armado:68, ataque:54, bloqueo:50, defensa:58, res:100, pasiva:'Toque Sorpresa (+1 con Pasada de 2da)' },
  { id:'p3',  nombre:'Pedro',     rol:'Armador', saque:58, recepcion:58, armado:65, ataque:49, bloqueo:53, defensa:62, res:100, pasiva:'Incansable (gasta la mitad de Res)' },
  { id:'p4',  nombre:'Tincho',    rol:'Punta',   saque:63, recepcion:66, armado:53, ataque:68, bloqueo:58, defensa:63, res:100, pasiva:'De Fuego (abajo 3+: dado 5-6 da +1)' },
  { id:'p5',  nombre:'Aaron',     rol:'Punta',   saque:58, recepcion:70, armado:52, ataque:63, bloqueo:56, defensa:67, res:100, pasiva:'Muralla Trasera (+1 Rec/Def en Z6)' },
  { id:'p6',  nombre:'Milo',      rol:'Punta',   saque:67, recepcion:60, armado:49, ataque:71, bloqueo:59, defensa:57, res:100, pasiva:'Saque Bomba (+1 Saque)' },
  { id:'p7',  nombre:'Gio',       rol:'Punta',   saque:61, recepcion:64, armado:54, ataque:65, bloqueo:55, defensa:62, res:100, pasiva:'Cruce Limpio (+1 en Pipe)' },
  { id:'p8',  nombre:'Vicho',     rol:'Punta',   saque:56, recepcion:68, armado:50, ataque:62, bloqueo:54, defensa:66, res:100, pasiva:'Estable (ignora el -1 de cansancio)' },
  { id:'p9',  nombre:'Pancho',    rol:'Punta',   saque:65, recepcion:58, armado:48, ataque:70, bloqueo:57, defensa:56, res:100, pasiva:'Clutch (dado 6 da +1)' },
  { id:'p10', nombre:'Cristóbal', rol:'Central', saque:56, recepcion:48, armado:46, ataque:66, bloqueo:72, defensa:51, res:100, pasiva:'Pared Inamovible (Doble Bloqueo sin gasto)' },
  { id:'p11', nombre:'Leandro',   rol:'Central', saque:59, recepcion:49, armado:47, ataque:64, bloqueo:69, defensa:52, res:100, pasiva:'Lectura de Red (+1 Bloqueo)' },
  { id:'p12', nombre:'Ema',       rol:'Central', saque:60, recepcion:46, armado:45, ataque:69, bloqueo:67, defensa:49, res:100, pasiva:'Primer Tiempo (+1 con cartas Cruce)' },
  { id:'p13', nombre:'Tommy',     rol:'Central', saque:55, recepcion:48, armado:44, ataque:63, bloqueo:71, defensa:51, res:100, pasiva:'Techo Alto (empate al bloquear = punto)' },
  { id:'p14', nombre:'Martín',    rol:'Central', saque:58, recepcion:50, armado:48, ataque:65, bloqueo:65, defensa:53, res:100, pasiva:'Versátil (+1 Def en Z5)' },
  { id:'p15', nombre:'Claudio',   rol:'Opuesto', saque:70, recepcion:49, armado:47, ataque:74, bloqueo:64, defensa:54, res:100, pasiva:'Cafeína (Pastilla Cafeína: +2 ese punto)' },
  { id:'p16', nombre:'Héctor',    rol:'Opuesto', saque:66, recepcion:51, armado:49, ataque:71, bloqueo:61, defensa:56, res:100, pasiva:'Zaguero Letal (+1 atacando Z1/Z6)' },
  { id:'p17', nombre:'Alhan',     rol:'Opuesto', saque:68, recepcion:48, armado:45, ataque:73, bloqueo:66, defensa:52, res:100, pasiva:'Martillo (no se cansa)' },
  { id:'p18', nombre:'Miguel',    rol:'Opuesto', saque:65, recepcion:50, armado:47, ataque:70, bloqueo:62, defensa:53, res:100, pasiva:'Enérgico (+10 Res: máximo 110)' },
  { id:'p19', nombre:'Diego',     rol:'Libero',  saque:null, recepcion:75, armado:64, ataque:null, bloqueo:null, defensa:76, res:100, pasiva:'Motor Defensivo (gasta la mitad)' }
];

export const poolRivalBase = [
  { id:'r1',  nombre:'Matías',    rol:'Armador', saque:72, recepcion:68, armado:88, ataque:62, bloqueo:64, defensa:75, res:100, pasiva:'El Pegamento (Quím sobre 80: +1 todo)' },
  { id:'r2',  nombre:'Sebastián', rol:'Armador', saque:76, recepcion:65, armado:82, ataque:66, bloqueo:61, defensa:72, res:100, pasiva:'Toque Sorpresa (+1 con Pasada de 2da)' },
  { id:'r3',  nombre:'Dusan',     rol:'Punta',   saque:76, recepcion:80, armado:65, ataque:82, bloqueo:71, defensa:77, res:100, pasiva:'De Fuego (abajo 3+: dado 5-6 da +1)' },
  { id:'r4',  nombre:'Vicente',   rol:'Punta',   saque:70, recepcion:84, armado:64, ataque:76, bloqueo:69, defensa:81, res:100, pasiva:'Muralla Trasera (+1 Rec/Def en Z6)' },
  { id:'r5',  nombre:'Noé',       rol:'Punta',   saque:74, recepcion:77, armado:66, ataque:78, bloqueo:68, defensa:75, res:100, pasiva:'Cruce Limpio (+1 en Pipe)' },
  { id:'r6',  nombre:'Rafael',    rol:'Punta',   saque:79, recepcion:71, armado:59, ataque:84, bloqueo:70, defensa:69, res:100, pasiva:'Clutch (dado 6 da +1)' },
  { id:'r7',  nombre:'Gabriel',   rol:'Central', saque:68, recepcion:58, armado:55, ataque:80, bloqueo:88, defensa:62, res:100, pasiva:'Pared Inamovible (Doble Bloqueo sin gasto)' },
  { id:'r8',  nombre:'Tomás',     rol:'Central', saque:71, recepcion:59, armado:56, ataque:78, bloqueo:84, defensa:64, res:100, pasiva:'Lectura de Red (+1 Bloqueo)' },
  { id:'r9',  nombre:'Simón',     rol:'Central', saque:66, recepcion:57, armado:52, ataque:77, bloqueo:86, defensa:63, res:100, pasiva:'Techo Alto (empate al bloquear = punto)' },
  { id:'r10', nombre:'Bastián',   rol:'Opuesto', saque:84, recepcion:60, armado:58, ataque:90, bloqueo:78, defensa:66, res:100, pasiva:'Cafeína (Pastilla Cafeína: +2 ese punto)' },
  { id:'r11', nombre:'Ignacio',   rol:'Opuesto', saque:80, recepcion:62, armado:60, ataque:86, bloqueo:75, defensa:68, res:100, pasiva:'Zaguero Letal (+1 atacando Z1/Z6)' },
  { id:'r12', nombre:'Jaime',     rol:'Libero',  saque:null, recepcion:88, armado:82, ataque:null, bloqueo:null, defensa:89, res:100, pasiva:'Armador de Emergencia (si defiende el armador, arma perfecto)' }
];

export const cartasBase = [
  { nombre:'Saque con Salto', tipo:'Saque', bono:2, desc:'+2 Saque (15 Res; 1 nat = falta)' },
  { nombre:'Saque Dirigido', tipo:'Saque', bono:1, desc:'+1 Saque al peor receptor' },
  { nombre:'Saque en Cinta', tipo:'Saque', bono:1, desc:'+1 Saque; empate/+1 deja rival -2' },
  { nombre:'Pipe / Zaguero', tipo:'Ataque', bono:1, desc:'Solo ataca Punta zaguero Z6 (+1)' },
  { nombre:'Cruce Rápido', tipo:'Ataque', bono:1, desc:'Solo ataca el Central (+1), aun con mala recepción' },
  { nombre:'Block-Out', tipo:'Ataque', bono:1, desc:'+1 Ataque (empate = punto)' },
  { nombre:'Pasada de 2da', tipo:'Ataque', bono:1, desc:'Armador ataca en 2do toque (+1)' },
  { nombre:'Dejada / Amague', copias:2, tipo:'Ataque', bono:0, desc:'Ignora bloqueo; def rival umbral -1' },
  { nombre:'Cruce Falso', tipo:'Ataque', bono:1, desc:'Solo ataca Punta o Central; anula el +1 del bloqueo (+1)' },
  { nombre:'Doble Bloqueo', tipo:'Bloqueo', bono:2, desc:'+2 Bloqueo si adivinas la zona' },
  { nombre:'Bloqueo con la Cara', tipo:'Bloqueo', bono:2, desc:'+2 Bloqueo (-15 Res al bloqueador)' },
  { nombre:'Defensa en Plancha', tipo:'Defensa', bono:2, desc:'+2 Defensa en Fase 3' },
  { nombre:'Defensa con el Pie', tipo:'Defensa', bono:1, desc:'+1 Defensa (5-6 nat = salva seguro)' },
  { nombre:'Tiempo Técnico', copias:2, tipo:'Prep', bono:0, desc:'Solo Fase 0: titulares +20 Res' },
  { nombre:'Gatorade', copias:2, tipo:'Prep', bono:0, desc:'Solo Fase 0: titulares +20 Res' },
  { nombre:'Calambrón', copias:2, tipo:'Prep', bono:0, desc:'Solo Fase 0: rival -20 Res al azar' },
  { nombre:'Comer una Pizza', copias:2, tipo:'Prep', bono:0, desc:'Solo Fase 0: +10 Quím y +15 Res' },
  { nombre:'Hinchada a Favor', copias:2, tipo:'Prep', bono:0, desc:'Solo Fase 0: +15 Quím y roba 1 carta' },
  { nombre:'Pastilla Cafeína', copias:2, tipo:'Prep', bono:0, desc:'Solo Fase 0: +15 Res al armador/sacador' }
];
