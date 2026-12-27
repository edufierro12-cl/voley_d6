export const mod = v => v === null ? null : v <= 59 ? -1 : v <= 69 ? 0 : v <= 79 ? 1 : v <= 89 ? 2 : v <= 98 ? 3 : 4; // 99 (al máximo) = +4
export const d6 = () => Math.floor(Math.random() * 6) + 1;
export const azar = arr => arr[Math.floor(Math.random() * arr.length)];
export const barajar = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// ===== PASIVAS =====
export const tienePasiva = (p, nombre) => !!p?.pasiva && p.pasiva.split(' (')[0] === nombre;
export const resMax = p => tienePasiva(p, 'Enérgico') ? 110 : 100;

// Cuánta resistencia gasta de verdad un jugador
export function costoReal(p, cant, carta = null) {
  if (tienePasiva(p, 'Martillo')) return 0;
  if (tienePasiva(p, 'Pared Inamovible') && carta?.nombre === 'Doble Bloqueo') return 0;
  if (tienePasiva(p, 'Incansable') || tienePasiva(p, 'Motor Defensivo')) return Math.ceil(cant / 2);
  return cant;
}

// Bonos de pasiva. accion: 'saque' | 'recepcion' | 'armado' | 'ataque' | 'bloqueo' | 'defensa'
export function bonoPasiva(p, { accion, eq, rival, dado = null, zona = null, carta = null }) {
  let total = 0;
  const activas = [];
  const sumar = (nombre, n) => { total += n; activas.push(`${nombre} +${n} (${p.nombre})`); };
  const tiene = nombre => tienePasiva(p, nombre);

  if (tiene('El Pegamento') && eq.quimica > 80) sumar('El Pegamento', 1);
  if (tiene('De Fuego') && rival.pts - eq.pts >= 3 && dado >= 5) sumar('De Fuego', 1);
  if (tiene('Clutch') && dado === 6) sumar('Clutch', 1);
  if (tiene('Cafeína') && eq.cafeina) sumar('Cafeína', 2);
  if (tiene('Toque Sorpresa') && accion === 'ataque' && carta?.nombre === 'Pasada de 2da') sumar('Toque Sorpresa', 1);
  if (tiene('Muralla Trasera') && (accion === 'recepcion' || accion === 'defensa') && zona === 'Z6') sumar('Muralla Trasera', 1);
  if (tiene('Saque Bomba') && accion === 'saque') sumar('Saque Bomba', 1);
  if (tiene('Cruce Limpio') && accion === 'ataque' && zona === 'Z6') sumar('Cruce Limpio', 1);
  if (tiene('Lectura de Red') && accion === 'bloqueo') sumar('Lectura de Red', 1);
  if (tiene('Primer Tiempo') && accion === 'ataque' && (carta?.nombre === 'Cruce Rápido' || carta?.nombre === 'Cruce Falso')) sumar('Primer Tiempo', 1);
  if (tiene('Versátil') && accion === 'defensa' && zona === 'Z5') sumar('Versátil', 1);
  if (tiene('Zaguero Letal') && accion === 'ataque' && (zona === 'Z1' || zona === 'Z6')) sumar('Zaguero Letal', 1);
  return { total, activas };
}

export function penRes(p) {
  if (p.rol === 'Libero') return 0;
  if (p.res >= 60) return 0;
  if (p.res >= 30) return tienePasiva(p, 'Estable') ? 0 : -1;
  return -2;
}
export function estadoRes(r) {
  if (r >= 60) return { txt:'Fresco', col:'#22c55e', pen:'' };
  if (r >= 30) return { txt:'Cansado', col:'#f59e0b', pen:' (-1)' };
  return { txt:'Fundido', col:'#ef4444', pen:' (-2)' };
}
export function recuperarRes(p, cant) {
  if (!p) return;
  p.res = Math.min(resMax(p), p.res + cant);
}
export function zonaEspejo(z) {
  return { Z1:'Z4', Z2:'Z4', Z3:'Z3', Z4:'Z2', Z5:'Z2', Z6:'Z3' }[z];
}
export function calcularNum(p) {
  if (p.rol === 'Libero') return Math.round(p.recepcion * 0.4 + p.defensa * 0.4 + p.armado * 0.2);
  const pesos = {
    Armador: { armado: 0.45, defensa: 0.15, saque: 0.15, recepcion: 0.1, bloqueo: 0.1, ataque: 0.05 },
    Opuesto: { ataque: 0.45, saque: 0.2, bloqueo: 0.2, defensa: 0.1, recepcion: 0.025, armado: 0.025 },
    Punta:   { ataque: 0.3, recepcion: 0.25, defensa: 0.15, saque: 0.15, bloqueo: 0.1, armado: 0.05 },
    Central: { bloqueo: 0.45, ataque: 0.35, saque: 0.1, defensa: 0.05, recepcion: 0.025, armado: 0.025 }
  };
  const w = pesos[p.rol];
  return Math.round(p.saque * w.saque + p.recepcion * w.recepcion + p.armado * w.armado +
                    p.ataque * w.ataque + p.bloqueo * w.bloqueo + p.defensa * w.defensa);
}
export function colorNum(n) { return n >= 85 ? '#f59e0b' : n >= 78 ? '#38bdf8' : n >= 70 ? '#4ade80' : '#94a3b8'; }
export function rotarEquipo(arr) { const [z1, z2, z3, z4, z5, z6] = arr; return [z2, z3, z4, z5, z6, z1]; }
export function obtenerReceptores(eq) { return [...eq.cancha.filter(p => p.rol === 'Punta'), eq.libero]; }
export function calcularMalusArmadorEn1Recepcion(eq) {
  const malus = {};
  if (eq.cancha[0]?.rol === 'Armador') {
    const opu = eq.cancha.find(p => p.rol === 'Opuesto');
    const pun = eq.cancha.find(p => p.rol === 'Punta');
    if (opu) malus[opu.id] = -1;
    if (pun) malus[pun.id] = -1;
  }
  return malus;
}
