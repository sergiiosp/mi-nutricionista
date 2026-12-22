// Temporada de fuerza y músculo en el gimnasio (config.temporada = { vista, desde, hasta }): lunes, martes y jueves
// fuerza + músculo + WOD; miércoles series + estaciones; sábado torso y rodaje suave; viernes y domingo, libres.
// Bloques de 3 semanas y una suave. Cada WOD tiene versión para uno y para dos (en equipo o a competir).
import { ejercicio, EJERCICIOS } from '../../data/hyrox.js';
import { TIPOS, construirSesion, lineaPulso } from './sesiones.js';
import { mmss } from './ritmos.js';
import { siguienteCarga } from './fuerza.js';
import { sumarDias } from '../planificador.js';

const dias = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
const kg = (v) => `${String(v).replace('.', ',')} kg`;
const a25 = (v) => Math.round(v / 2.5) * 2.5;

/** Último día de la temporada: si pones fecha a una HYROX, las 8 últimas semanas son de su plan. */
export function finTemporada(config, carrera, lunesDe) {
  if (!config.temporada) return null;
  const limite = carrera ? sumarDias(lunesDe(carrera), -50) : null;
  return limite && limite < config.temporada.hasta ? limite : config.temporada.hasta;
}

// Los bloques, desde el lunes siguiente a la semana de contacto. Series, repeticiones y parte de tu marca del básico
const BLOQUES = [
  { fase: 'volumen', reps: '8-12', basico: [[4, 8, 0.7], [4, 8, 0.725], [4, 8, 0.75]] },
  { fase: 'tamano', reps: '6-10', basico: [[4, 6, 0.775], [4, 6, 0.8], [4, 6, 0.825]] },
  { fase: 'fuerza', reps: '5-8', basico: [[5, 5, 0.82], [5, 5, 0.845], [5, 5, 0.87]] },
];
const CONTACTO = { fase: 'contacto', reps: '8-12', basico: [3, 8, 0.65], bloque: 0, n: -1, contacto: true };

/** En qué punto de la temporada cae la semana que empieza en `lunes`: { fase, bloque, n (semana del bloque), suave }. */
export function puntoTemporada(config, lunes) {
  const t = config.temporada;
  if (!t || lunes < t.vista || lunes > t.hasta) return null;
  if (sumarDias(lunes, 6) < t.desde) return { fase: 'previa' };
  if (lunes < t.desde) return CONTACTO;
  const semana = Math.floor(dias(t.desde, lunes) / 7);
  const bloque = Math.min(BLOQUES.length - 1, Math.floor(semana / 4));
  const n = semana % 4;
  const b = BLOQUES[bloque];
  return { fase: b.fase, bloque, n, semana: semana + 1, suave: n === 3, reps: b.reps, basico: n === 3 ? [3, 5, 0.6] : b.basico[n] };
}

// ── WOD ── m: [cantidad, qué]; lo que va en calorías o metros es «de motor» (a competir, tu compañero hace más)
const am = (min, ...m) => ({ f: 'amrap', min, m });
const ro = (n, tope, ...m) => ({ f: 'rondas', n, tope, m });
const em = (...m) => ({ f: 'emom', min: m.length * 4, m });
const es = (...m) => ({ f: 'escalera', m });
const REMO = 'calorías de remo'; const SKI = 'calorías de SkiErg'; const MR = 'm de remo'; const MS = 'm de SkiErg';
const SW = 'swings con kettlebell'; const CAJON = 'subidas al cajón'; const WB = 'wall balls'; const COMBA = 'saltos simples de comba';
const SACO = 'zancadas con saco'; const FLEX = 'flexiones'; const BURP = 'burpees'; const PP = 'push press con mancuernas';

// La primera de cada lista es la semana de contacto; después, 12 semanas (la 4.ª, la 8.ª y la 12.ª, suaves)
const WODS = {
  // Tras press banca, remo y tríceps: piernas y motor
  L: [null,
    am(10, [12, REMO], [10, SACO], [30, COMBA]), ro(4, 12, [250, MS], [15, SW]), em([12, REMO], [10, CAJON], [15, 'sentadillas con kettlebell']), am(8, [8, SKI], [10, SW], [10, CAJON]),
    es(REMO, SW), am(12, [300, MR], [12, WB], [12, SACO]), ro(5, 12, [12, SKI], [10, 'saltos al cajón']), am(8, [250, MR], [10, 'sentadillas sin peso'], [20, COMBA]),
    em([14, SKI], [12, WB], [40, COMBA]), ro(3, 12, [400, MR], [20, SW], [15, CAJON]), am(10, [20, 'm empujando el trineo'], [10, WB], [10, REMO]), am(8, [8, REMO], [8, SW], [20, COMBA])],
  // Tras la sentadilla: tren superior y motor, sin machacar más la pierna
  M: [null,
    am(10, [12, SKI], [10, FLEX], [30, COMBA]), ro(4, 10, [200, MS], [10, 'remos con mancuernas']), em([10, SKI], [10, PP], [30, 'segundos de plancha']), am(8, [8, SKI], [8, FLEX], [20, COMBA]),
    ro(5, 12, [10, REMO], [8, BURP]), es(SKI, PP), am(12, [200, MS], [40, 'm de paseo del granjero'], [10, FLEX]), am(8, [200, MS], [20, 'segundos de plancha'], [20, COMBA]),
    em([12, SKI], [8, BURP], [40, COMBA]), ro(4, 12, [250, MR], [12, FLEX]), am(10, [5, 'cargadas con mancuernas'], [10, SKI], [30, COMBA]), am(8, [8, REMO], [6, FLEX], [20, COMBA])],
  // Tras press militar, dominadas y bíceps: pierna y motor (el viernes descansas)
  J: [am(8, [10, REMO], [10, SW], [20, COMBA]),
    ro(4, 12, [250, MR], [12, WB]), am(10, [8, BURP], [12, SW], [12, REMO]), em([20, 'm empujando el trineo'], [12, REMO], [12, SW]), am(8, [8, REMO], [10, CAJON], [10, SW]),
    am(12, [12, SACO], [12, SKI], [10, BURP]), ro(3, 12, [500, MR], [20, WB]), es(WB, REMO), am(8, [200, MS], [10, CAJON], [8, SW]),
    ro(5, 12, [40, 'm empujando el trineo'], [8, BURP]), am(10, [10, REMO], [10, 'saltos al cajón'], [10, SW]), em([14, REMO], [12, SACO], [8, BURP]), am(8, [8, SKI], [10, 'sentadillas sin peso'], [20, COMBA])],
};
const motor = (q) => /^calorías|^m de (remo|SkiErg)/.test(q);
const mas = (n, q) => (/^m /.test(q) ? Math.round((n * 1.25) / 50) * 50 : Math.ceil(n * 1.25));
const cap = (t) => t[0].toUpperCase() + t.slice(1);

/** Las líneas de un WOD. modo: 'solo' | 'equipo' | 'competir'. nombre: cómo llamar a tu compañero. */
export function lineasWod(w, modo = 'solo', nombre = 'Tu compañero', comodo = false) {
  const mov = w.m.map((x) => (Array.isArray(x) ? `${x[0]} ${x[1]}` : cap(x)));
  const ritmo = comodo ? ', a ritmo cómodo' : '';
  if (modo === 'equipo') {
    if (w.f === 'amrap') return [`En equipo, ${w.min + 4} min${ritmo}: una ronda cada uno, mientras el otro descansa`, ...mov, 'Contad las rondas entre los dos'];
    if (w.f === 'rondas') return [`En equipo, ${w.n * 2} rondas entre los dos, una cada uno (máximo ${w.tope * 2 - 6} min)`, ...mov];
    if (w.f === 'emom') return [`En equipo, ${w.min} min: un ejercicio cada minuto, los dos a la vez`, ...mov, `Tú empiezas por el primero y ${nombre === 'Tu compañero' ? 'tu compañero' : nombre} por el segundo; luego vais rotando`];
    return ['En equipo, 42, 30 y 18 repeticiones de cada, repartidas como queráis (máximo 12 min)', ...mov, 'Uno trabaja y el otro descansa: cambiad antes de fundiros'];
  }
  const base = w.f === 'amrap' ? [`Tantas rondas como puedas en ${w.min} min${ritmo}`, ...mov]
    : w.f === 'rondas' ? [`${w.n} rondas lo más rápido que puedas (máximo ${w.tope} min)`, ...mov]
    : w.f === 'emom' ? [`${w.min} min, un ejercicio cada minuto (${w.min / w.m.length} vueltas)`, ...mov, 'Lo que te sobre de cada minuto, descansas']
    : ['21, 15 y 9 repeticiones de cada, sin parar (máximo 10 min)', ...mov];
  if (modo !== 'competir') return base;
  // A competir: el mismo WOD y, para ir igualados, más motor para tu compañero
  const extra = w.f === 'escalera' ? w.m.filter(motor).map((q) => `27, 19 y 12 ${q}`) : w.m.filter((x) => motor(x[1])).map(([n, q]) => `${mas(n, q)} ${q}`);
  if (!extra.length) extra.push(...(w.f === 'escalera' ? [`27, 19 y 12 ${w.m[0]}`] : [`${mas(...w.m[0])} ${w.m[0][1]}`]));
  return ['A competir, los dos a la vez', ...base, `${nombre} hace ${extra.join(' y ')} para ir igualados`];
}

// ── Técnica ── 10 min antes de la fuerza, sin cansarte
const CARGADA = [
  ['Peso muerto con la barra vacía, espalda firme: 3 × 5', 'Tirón alto con la barra vacía: 3 × 5', 'Sentadilla frontal ligera, codos altos: 3 × 5'],
  ['Cargada desde la rodilla, con la barra vacía o poco más: 6 × 3', 'Sentadilla frontal ligera, codos altos: 3 × 5'],
  ['Cargada desde el suelo, ligera: 6 × 2', 'Sube kilos solo si las dos repeticiones salen limpias'],
];
const DOMINADA = [
  ['Balanceo en la barra, cuerpo tenso: 4 × 8', 'Colgado, sube y baja solo los hombros: 3 × 8'],
  ['Balanceo empujando con la cadera: 5 × 5', 'Si ya haces 8 dominadas estrictas seguidas, con impulso: 5 × 2'],
  ['Balanceo empujando con la cadera: 3 × 5', 'Si ya haces 8 dominadas estrictas seguidas, con impulso: 5 × 3'],
];

const TITULO = { L: 'Press banca + WOD', M: 'Sentadilla + WOD', J: 'Press militar + WOD', S: 'Pesas de torso' };
const BASICO = { L: 'press_banca', M: 'sentadilla', J: 'press' };
const DIA = { L: 0, M: 1, X: 2, J: 3, S: 5 };
const HORA = { S: '10:00', R: '11:20' };
// Qué sesión sin máquinas sustituye a cada una si ese día no puedes ir al gimnasio
const SIN_GYM = { L: ['torso', 'A'], M: ['fuerza', 'P'], J: ['torso', 'B'], S: ['torso', 'C'] };

// Las series suben dentro del bloque: a cada músculo, una más en la 2.ª semana y (casi siempre) otra en la 3.ª. En el
// bloque de fuerza la 3.ª se queda como la 2.ª: ahí lo que sube son los kilos
const SUBE = [
  { L: ['elevaciones'], M: ['zancadas'], S: ['press_inclinado', 'remo_mancuerna', 'curl_martillo', 'press_frances'] },
  { L: ['remo_barra', 'extension_triceps'], M: ['pmr'], J: ['bulgara', 'curl_escalera'], S: ['press_banca'] },
];
const seriesDeMas = (d, id, p) => SUBE.slice(0, Math.max(0, p.bloque === 2 ? Math.min(1, p.n) : p.n)).filter((x) => x[d]?.includes(id)).length;

function musculo(d, p) {
  const r = p.reps;
  if (d === 'L') return [['remo_barra', 4, r], ['elevaciones', 3, '12-15'], ['extension_triceps', 3, '10-12']];
  // El peso muerto pesado, semanas alternas en lugar del rumano
  if (d === 'M') return [p.n === 1 ? ['peso_muerto', 3, '5'] : ['pmr', 3, '8-10'], ['zancadas', 3, '10 por pierna']];
  // La segunda dosis de pierna de la semana, dos días después de la sentadilla
  if (d === 'J') return [['dominadas', 4, '6-10'], ['bulgara', 3, '10 por pierna'], ['curl_escalera', 2, '3-4-5-6-7']];
  return [['press_banca', 4, r], ['dominadas', 4, r], ['press_inclinado', 3, r], ['remo_mancuerna', 3, r], ['elevaciones', 3, '12-15'], ['face_pull', 3, '12-15'], ['curl_martillo', 3, '10-12'], ['press_frances', 3, '10-12']];
}

/**
 * Los kilos de un básico: la parte de tu marca que toca. Si la última vez completaste todas las series con esas
 * repeticiones y sin ir al límite, al menos 2,5 kg más (sin pasar de 5 sobre lo previsto).
 */
export function kilosDe(id, reps, pct, { marcas, hist }) {
  const marca = marcas?.[id]?.kg;
  if (!marca) return null;
  const previsto = a25(marca * pct);
  const ultima = [...(hist?.[id] || [])].reverse().find((x) => !x.suave && x.series.every((s) => Math.abs(s.reps - reps) <= 2));
  if (pct > 0.65 && ultima && ultima.series.every((s) => s.reps >= reps) && (ultima.rpe == null || ultima.rpe <= 8)) {
    return Math.max(previsto, Math.min(previsto + 5, ultima.kg + 2.5));
  }
  return previsto;
}

function fuerzaYWod(d, p, w, ctx) {
  const { lesiones, pareja, nombre, menos } = ctx;
  const ejercicios = []; const notas = []; const sinMarca = [];
  const linea = ([id, series, reps], pct = null) => {
    const e = ejercicio(id, lesiones);
    const peso = pct ? kilosDe(e.id, Number(/\d+/.exec(reps)[0]), pct, ctx) : null;
    if (pct && !peso) sinMarca.push(e.nombre.toLowerCase());
    // El resto, con los kilos que tocan según la última vez
    const ultima = pct ? null : (ctx.hist?.[e.id] || []).filter((x) => !x.suave).at(-1);
    const toca = ultima && !['curl_escalera', 'dominadas'].includes(e.id) ? siguienteCarga(ultima, { id: e.id, series, reps }, p.suave ? 0.7 : 1)?.kg : null;
    ejercicios.push({ id: e.id, nombre: e.nombre, grupo: e.grupo, series, reps, ...(peso ? { kg: peso, pct: Math.round(pct * 100) } : {}) });
    return `${e.nombre}: ${series} × ${reps}${peso || toca ? ` · ${kg(peso || toca)}` : ''}`;
  };
  const quitar = menos ? 1 : 0; // semana anterior floja o muy cargada: una serie menos en el músculo
  const cuantas = (id, s) => (menos ? Math.max(2, s - quitar) : s + seriesDeMas(d, id, p));
  const bloques = [];
  const suave = !!p.suave;
  if (d === 'S') {
    const lista = musculo('S', p).map(([id, s, r]) => [id, suave || p.contacto ? 2 : cuantas(id, s), r]);
    bloques.push({ titulo: 'Fuerza: lo primero y sin prisa', lineas: [...lista.slice(0, 2).map((x) => linea(x)), 'Descansa 2 min entre series'] });
    bloques.push({ titulo: 'Músculo', lineas: [...lista.slice(2, 4).map((x) => linea(x)), 'Descansa 60-90 s'] });
    bloques.push({ titulo: 'Hombro, en superserie', lineas: [...lista.slice(4, 6).map((x) => linea(x)), 'Una serie de cada seguida y descansa 60 s'] });
    bloques.push({ titulo: 'Brazos, en superserie', lineas: [...lista.slice(6).map((x) => linea(x)), 'Una serie de cada seguida y descansa 60 s'] });
    notas.push(suave ? 'Semana suave: dos series de cada con un 30 % menos de kilos y a casa.' : 'Cuando completes todas las series en lo alto del rango, te subiré 2,5 kg. Si te sobran las dominadas, cuélgate un disco.');
    if (pareja) notas.unshift(`Con ${nombre === 'Tu compañero' ? 'tu compañero' : nombre}: compartid barra y turnaos. Mientras uno hace la serie, el otro descansa y vigila.`);
  } else {
    if (d === 'M') bloques.push({ titulo: 'Técnica de cargada, 10 min', lineas: CARGADA[p.bloque] });
    if (d === 'J') bloques.push({ titulo: 'Técnica de dominada con impulso, 10 min', lineas: DOMINADA[p.bloque] });
    const [series, reps, pct] = p.basico;
    bloques.push({ titulo: 'Fuerza: lo primero y sin prisa', lineas: [linea([BASICO[d], series, String(reps)], pct), suave ? 'Descansa 2 min: hoy tiene que sobrarte' : 'Descansa de 2 a 3 min entre series'] });
    if (!suave) {
      bloques.push({ titulo: 'Músculo', lineas: [...musculo(d, p).map(([id, s, r]) => linea([id, p.contacto ? Math.max(2, s - 1) : cuantas(id, s), r], id === 'peso_muerto' ? 0.75 : null)), 'Descansa 60-90 s'] });
    }
    // Si la temporada se alarga más de 12 semanas, los WOD vuelven a empezar
    const wod = WODS[d][p.semana ? ((p.semana - 1) % 12) + 1 : 0] || WODS.J[0];
    const modo = !pareja ? 'solo' : (w + DIA[d]) % 2 ? 'competir' : 'equipo';
    bloques.push({ titulo: !pareja ? 'WOD' : modo === 'equipo' ? 'WOD en equipo' : 'WOD a competir', lineas: lineasWod(wod, modo, nombre, suave || p.contacto) });
    if (p.n === 2) notas.push(`Última semana del bloque: en la última serie de ${EJERCICIOS[BASICO[d]].nombre.toLowerCase()}, haz todas las que salgan dejando 1. Con ella se actualiza tu marca.`);
    if (suave) notas.push('Semana suave: menos series y menos kilos para que el cuerpo asimile. Acaba con ganas de más.');
    for (const x of sinMarca) notas.push(`Aún no tienes marca de ${x}: elige un peso que te deje 2 repeticiones y apúntalo.`);
    if (d === 'M' && p.bloque === 0) notas.push('La cargada se aprende mejor con alguien delante: una o dos clases de técnica ahora valen mucho. Si no, grábate de lado.');
    if (!suave) notas.push('Si vas justo de tiempo, quita el WOD y no las pesas.');
  }
  notas.push('Suelta el aire en la parte dura de cada repetición; no lo aguantes apretando.');
  const corto = suave || p.contacto;
  return {
    tipo: d === 'S' ? 'torso' : 'crossfit', enCasa: d !== 'S', titulo: `${TITULO[d]}${suave ? ' (suave)' : ''}`,
    emoji: TIPOS[d === 'S' ? 'torso' : 'crossfit'].emoji, color: TIPOS[d === 'S' ? 'torso' : 'crossfit'].color,
    rpe: suave ? 5 : p.contacto ? 6 : 8, duracion: corto ? (d === 'S' ? 45 : 55) : 75, distancia: 0, met: d === 'S' ? 5 : 6,
    calentamiento: ['5 min de remo o SkiErg suave', 'Movilidad de hombros, cadera y tobillos (3 min)', '2-3 series ligeras del primer ejercicio, subiendo peso'],
    bloques, suave, vueltaCalma: ['5 min de estiramientos de lo que más hayas trabajado'], notas, ejercicios, sinGym: false,
  };
}

// Series de VO2 que rotan: [fase, semana] elige el método en construirSesion (4×4, 400, 30/15, 1 km, fartlek, 15/15)
const VO2 = [['base', 8], ['construccion', 12], ['base', 9], ['base', 7], ['construccion', 14], ['base', 10]];
function seriesYEstaciones(p, w, ctx) {
  const { config, perfil, rit, pareja, nombre, conMaquinas } = ctx;
  const [fase, semana] = VO2[(w - 8 + 12) % VO2.length];
  const s = construirSesion({ tipo: 'series', fase, p: 0.5, factor: p.suave ? 0.5 : 0.7, semana, config, perfil, rit });
  const est = construirSesion({ tipo: 'estaciones', fase: 'base', p: 0.5, factor: p.suave ? 0.4 : 0.6, semana: w, config, perfil, rit });
  const otro = nombre === 'Tu compañero' ? 'tu compañero' : nombre;
  return {
    ...s, titulo: conMaquinas ? `${s.titulo} + estaciones` : s.titulo, rpe: p.suave ? 6 : 8,
    duracion: s.duracion + (conMaquinas ? 20 : 0),
    bloques: [...s.bloques.filter((b) => !/opcional/i.test(b.titulo)), ...(conMaquinas ? est.bloques.map((b) => ({ ...b, titulo: `Después: ${b.titulo}${pareja ? ' cada uno, alternando estaciones' : ''}` })) : [])],
    notas: [
      ...(pareja ? [`Con ${otro}: en las series, que tire delante y tú intenta no perderle. En las estaciones, mientras uno trabaja el otro descansa.`] : []),
      'Primero las series, con las piernas frescas; luego las estaciones, con técnica y sin ir a tope.',
      ...(p.suave ? ['Semana suave: corre a un punto menos de lo que puedes.'] : []),
    ],
    ejercicios: [],
  };
}

function rodaje(p, rit) {
  const dur = p.suave || p.contacto ? 30 : 35;
  return {
    tipo: 'rodaje', titulo: 'Rodaje suave tras las pesas', emoji: TIPOS.rodaje.emoji, color: TIPOS.rodaje.color, rpe: 3,
    duracion: dur, distancia: Math.round(((dur * 60) / rit.z2) * 10) / 10, calentamiento: ['Los primeros 5 min, muy suaves'],
    bloques: [{ titulo: `${dur} min suaves`, lineas: [`Ritmo ${mmss(rit.z2)}/km o más lento: debes poder hablar`, ...lineaPulso(rit)] }],
    vueltaCalma: ['Estira suave 5 min'], notas: ['Mantiene tu base sin restarle al músculo. Si llegas muy cargado, cámbialo por bici o un paseo.'], ejercicios: [], sinGym: false,
  };
}

/**
 * Las sesiones de la temporada en la semana que empieza en `lunes`.
 * ctx: { config, perfil, rit, marcas, hist, parejas {id: true}, sinGym(id, fecha, porDefecto), movida(id), menos, hasta }
 */
export function sesionesTemporada(ctx, { lunes, w }) {
  const { config, movida, rit, hasta } = ctx;
  const p = puntoTemporada(config, lunes);
  if (!p || p.fase === 'previa') return [];
  const nombre = config.companero || 'Tu compañero';
  const lista = [];
  const poner = (d, fecha, id, contenido, hora) => lista.push({ id, semana: w, fase: p.fase, fecha: movida(id) || fecha, fechaOriginal: fecha, hora, temporada: d, ...contenido });
  for (const [d, i] of Object.entries(DIA)) {
    const fecha = sumarDias(lunes, i);
    if (fecha < config.temporada.desde || fecha > hasta) continue;
    const id = `s${w}-t${d}`;
    const c = { ...ctx, lesiones: config.lesiones || [], nombre, pareja: !!ctx.parejas[id], conMaquinas: !ctx.sinGym(id, movida(id) || fecha) };
    let contenido = d === 'X' ? seriesYEstaciones(p, w, c) : fuerzaYWod(d, p, w, c);
    if (d !== 'X' && !c.conMaquinas) {
      const [tipo, variante] = SIN_GYM[d];
      contenido = construirSesion({ tipo, variante, fase: 'base', p: 0.5, factor: p.suave ? 0.7 : 1, semana: w, config, perfil: ctx.perfil, rit, sinGym: true });
    }
    poner(d, fecha, id, { ...contenido, pareja: c.pareja }, HORA[d] || '18:30');
    if (d === 'S') poner('R', fecha, `s${w}-tR`, rodaje(p, rit), HORA.R);
  }
  return lista;
}

/**
 * «Hoy no puedo entrenar»: cómo reordenar la semana sin perder lo importante.
 * Devuelve { mover: [{ id, fecha, original }], texto }; sin hueco, mover sale vacío.
 */
export function reajustarSemana(plan, s, hoy) {
  const semana = plan.semanas[s.semana];
  const lunes = semana.lunes;
  const viernes = sumarDias(lunes, 4); const domingo = sumarDias(lunes, 6);
  const libre = (f) => f > hoy && f > s.fecha && !semana.sesiones.some((x) => x.fecha === f);
  const pasar = (x, fecha) => ({ id: x.id, fecha, original: x.fechaOriginal });
  const finde = semana.sesiones.filter((x) => ['S', 'R'].includes(x.temporada) && x.fecha > hoy);
  if (['S', 'R'].includes(s.temporada)) {
    const deEse = semana.sesiones.filter((x) => ['S', 'R'].includes(x.temporada) && x.fecha === s.fecha);
    return libre(domingo) ? { mover: deEse.map((x) => pasar(x, domingo)), texto: 'La paso al domingo, con su rodaje.' }
      : { mover: [], texto: 'Esta semana ya no queda hueco. No la recuperes la que viene: sigue con lo que toque.' };
  }
  if (libre(viernes)) {
    const torso = ['L', 'J'].includes(s.temporada);
    // Dos días seguidos de torso rinden menos: las pesas del sábado pasan al domingo
    if (torso && finde.length && libre(domingo)) return { mover: [pasar(s, viernes), ...finde.map((x) => pasar(x, domingo))], texto: 'La paso al viernes y las pesas del sábado al domingo, para no juntar dos días de torso.' };
    return { mover: [pasar(s, viernes)], texto: 'La paso al viernes, que lo tienes libre.' };
  }
  if (libre(domingo) && ['M', 'X'].includes(s.temporada)) return { mover: [pasar(s, domingo)], texto: 'La paso al domingo, que lo tienes libre.' };
  return { mover: [], texto: 'Esta semana ya no queda un hueco bueno. Sáltatela y sigue con la siguiente: por una sesión no se pierde nada.' };
}
