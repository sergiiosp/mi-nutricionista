// Entrenos propios por fechas (config.puente = { desde, hasta }): hasta empezar en el box, sesiones tipo CrossFit
// para hacer en el gimnasio, con la fuerza primero. Sustituyen a lo que tocaría en el plan entre esas fechas.
import { ejercicio } from '../../data/hyrox.js';
import { TIPOS, lineaPulso } from './sesiones.js';
import { mmss } from './ritmos.js';

const WOD10 = 'Tantas rondas como puedas en 10 min:';
const ENTRENOS = {
  '2026-12-23': {
    titulo: 'Press banca + WOD', basico: ['press_banca', '5 × 5'],
    musculo: [['press_inclinado', '3 × 8-10'], ['remo_mancuerna', '3 × 10'], ['elevaciones', '3 × 15']],
    wod: [WOD10, '10 calorías de remo', '12 swings con kettlebell', '10 subidas al cajón'],
  },
  '2026-12-26': {
    titulo: 'Sentadilla + WOD', basico: ['sentadilla', '5 × 5'],
    musculo: [['pmr', '3 × 8-10'], ['zancadas', '3 × 10 por pierna']],
    wod: ['4 rondas lo más rápido que puedas (máximo 12 min):', '250 m de SkiErg', '12 wall balls'],
  },
  '2026-12-27': {
    titulo: 'Dominadas + WOD', basico: ['dominadas', '5 × 5'], nota: 'Dominadas: si te sobran más de 2 repeticiones, añade lastre.',
    musculo: [['remo_barra', '4 × 8'], ['press', '4 × 6-8'], ['curl_escalera', '2 × 3-4-5-6-7']],
    wod: ['12 min, un ejercicio cada minuto (4 vueltas):', 'Minuto 1: 10 calorías de remo', 'Minuto 2: 12 flexiones', 'Minuto 3: 40 saltos simples de comba'],
  },
  '2026-12-28': {
    titulo: 'Press militar + WOD', basico: ['press', '5 × 5'],
    musculo: [['press_banca', '4 × 8-10'], ['dominadas', '4 × 6'], ['extension_triceps', '3 × 12']],
    wod: [WOD10, '12 calorías de SkiErg', '10 push press con mancuernas', '40 saltos simples de comba'],
  },
  '2026-12-30': {
    titulo: 'Torso corto', basico: ['remo_barra', '4 × 10'], duracion: 45, rpe: 6,
    musculo: [['press_inclinado', '4 × 10'], ['curl_barra', '3 × 12'], ['extension_triceps', '3 × 12']],
    nota: 'Mañana corres el 10 km: nada de piernas ni WOD. Acaba con ganas de más.',
  },
  '2027-01-02': {
    titulo: 'Sentadilla + WOD', basico: ['sentadilla', '5 × 5'], nota: 'Si el día 26 completaste las 5 series, sube 2,5 kg.',
    musculo: [['pmr', '3 × 8'], ['zancadas', '3 × 10 por pierna']],
    wod: ['21, 15 y 9 repeticiones, sin parar (máximo 10 min):', 'Wall balls', 'Calorías de remo'],
  },
  '2027-01-04': {
    titulo: 'Press banca + WOD', basico: ['press_banca', '5 × 5'], nota: 'Si el día 23 completaste las 5 series, sube 2,5 kg.',
    musculo: [['dominadas', '4 × 6'], ['remo_mancuerna', '3 × 10'], ['elevaciones', '3 × 15'], ['curl_escalera', '2 × 3-4-5-6-7']],
    wod: [WOD10, '8 cargadas con mancuernas (del suelo a los hombros)', '8 flexiones', '200 m de SkiErg'],
  },
  '2027-01-05': {
    titulo: 'Sentadilla frontal + WOD', basico: ['sentadilla_frontal', '4 × 6'],
    musculo: [['hipthrust', '3 × 10']], extra: ['Arrastre de trineo: 4 tramos de 20 m'],
    wod: ['12 min a ritmo cómodo, sin ir a tope:', '500 m de remo', '20 swings con kettlebell', '15 subidas al cajón'],
    nota: 'El jueves es tu primera clase en el box: hoy guarda algo.',
  },
};
const RODAJES = { '2026-12-24': 35, '2026-12-25': 35, '2027-01-01': 25 };

const finde = (f) => new Date(`${f}T12:00:00`).getDay() % 6 === 0;
const linea = ([id, s], lesiones) => `${ejercicio(id, lesiones).nombre}: ${s}`;
function registrable([id, s], lesiones) {
  const e = ejercicio(id, lesiones);
  const [, n, reps] = /^(\d+) × (.+)$/.exec(s);
  return { id: e.id, nombre: e.nombre, grupo: e.grupo, series: Number(n), reps };
}

function entreno(x, lesiones) {
  const bloques = [
    { titulo: 'Fuerza: lo primero y sin prisa', lineas: [linea(x.basico, lesiones), 'Descansa de 2 a 3 min entre series'] },
    { titulo: 'Músculo', lineas: [...x.musculo.map((m) => linea(m, lesiones)), ...(x.extra || []), 'Descansa 60-90 s'] },
  ];
  if (x.wod) bloques.push({ titulo: 'WOD', lineas: x.wod });
  return {
    tipo: 'crossfit', enCasa: true, titulo: x.titulo, emoji: TIPOS.crossfit.emoji, color: TIPOS.crossfit.color,
    rpe: x.rpe || 8, duracion: x.duracion || 75, distancia: 0, met: 6,
    calentamiento: ['5 min de remo o SkiErg suave', 'Movilidad de hombros, cadera y tobillos (3 min)', '2-3 series ligeras del primer ejercicio, subiendo peso'],
    bloques,
    vueltaCalma: ['5 min de estiramientos de lo que más hayas trabajado'],
    notas: [
      ...(x.nota ? [x.nota] : []),
      'Usa un peso con el que podrías hacer 1 o 2 repeticiones más. Apunta los kilos: con ellos saldrán tus marcas para el box.',
      'Suelta el aire en la parte dura de cada repetición; no lo aguantes apretando.',
      ...(x.wod ? ['Si vas justo de tiempo, quita el WOD y no las pesas.'] : []),
    ],
    ejercicios: [x.basico, ...x.musculo].map((m) => registrable(m, lesiones)), sinGym: false,
  };
}

function rodaje(dur, rit) {
  return {
    tipo: 'rodaje', titulo: 'Rodaje suave de fiesta', emoji: TIPOS.rodaje.emoji, color: TIPOS.rodaje.color, rpe: 3,
    duracion: dur, distancia: Math.round(((dur * 60) / rit.z2) * 10) / 10,
    calentamiento: ['5 min caminando o trotando muy suave'],
    bloques: [{ titulo: `${dur} min suaves`, lineas: [`Ritmo ${mmss(rit.z2)}/km o más lento: debes poder hablar`, ...lineaPulso(rit)] }],
    vueltaCalma: ['Estira suave 5 min'], notas: ['Por la mañana y sin forzar: luego, a disfrutar de la comida.'], ejercicios: [], sinGym: false,
  };
}

/** ¿Cae esta fecha entre los entrenos propios? */
export const enPuente = (config, fecha) => !!config.puente && fecha >= config.puente.desde && fecha <= config.puente.hasta;

/** Las sesiones propias de la semana que empieza en `lunes` (hasta `domingo`). `movida(id)` = nuevo día o null. */
export function sesionesPuente({ config, lunes, domingo, w, fase, rit, movida }) {
  const lista = [];
  for (const [fecha, x] of [...Object.entries(ENTRENOS), ...Object.entries(RODAJES)]) {
    if (fecha < lunes || fecha > domingo || !enPuente(config, fecha)) continue;
    const id = `s${w}-pu${fecha.slice(5)}`;
    const corre = typeof x === 'number';
    lista.push({ id, semana: w, fase, fecha: movida(id) || fecha, fechaOriginal: fecha, hora: corre ? '10:00' : finde(fecha) ? '11:00' : '18:30', fija: true, ...(corre ? rodaje(x, rit) : entreno(x, config.lesiones || [])) });
  }
  return lista;
}
