// Contenido de cada tipo de sesión: calentamiento, bloques con ritmos y pesos, y vuelta a la calma.
import { ESTACIONES, estacionPorId, pesoEstacion, ejercicio } from '../../data/hyrox.js';
import { mmss, pulsoMaximo } from './ritmos.js';

export const TIPOS = {
  rodaje: { nombre: 'Rodaje suave', emoji: '🏃', color: 'azul', rpe: 4, met: 8, carbos: 0, clase: 'carrera' },
  largo: { nombre: 'Rodaje largo', emoji: '🛣️', color: 'azul', rpe: 5, met: 8.5, carbos: 5, clase: 'carrera' },
  series: { nombre: 'Series', emoji: '⚡', color: 'coral', rpe: 8, met: 10.5, carbos: 4.5, clase: 'carrera' },
  umbral: { nombre: 'Umbral', emoji: '🔥', color: 'coral', rpe: 7, met: 10, carbos: 4.5, clase: 'carrera' },
  fuerza: { nombre: 'Fuerza', emoji: '🏋️', color: 'lila', rpe: 7, met: 5, carbos: 3.5, clase: 'fuerza' },
  torso: { nombre: 'Torso y brazos', emoji: '💪', color: 'lila', rpe: 7, met: 5, carbos: 3, clase: 'fuerza' },
  estaciones: { nombre: 'Estaciones', emoji: '🛷', color: 'amarillo', rpe: 7, met: 8, carbos: 4, clase: 'hyrox' },
  compromised: { nombre: 'Compromised running', emoji: '🔁', color: 'amarillo', rpe: 8, met: 9.5, carbos: 5, clase: 'hyrox' },
  simulacro: { nombre: 'Simulacro', emoji: '🏁', color: 'primario', rpe: 9, met: 9.5, carbos: 6, clase: 'hyrox' },
  recuperacion: { nombre: 'Recuperación activa', emoji: '🧘', color: 'gris', rpe: 2, met: 2.5, carbos: 0, clase: 'suave' },
  // Clase en un box de CrossFit (Configurar): fuerza, gimnásticos y metcon. Sergio se apuntó en diciembre de 2026
  crossfit: { nombre: 'CrossFit', emoji: '🏋️', color: 'coral', rpe: 8, met: 8, carbos: 4, clase: 'hyrox' },
  natacion: { nombre: 'Natación suave', emoji: '🏊', color: 'azul', rpe: 3, met: 6, carbos: 0, clase: 'suave' },
  activacion: { nombre: 'Activación pre-carrera', emoji: '🔋', color: 'primario', rpe: 4, met: 6, carbos: 7, clase: 'hyrox' },
  carrera: { nombre: 'HYROX', emoji: '🏆', color: 'primario', rpe: 10, met: 10, carbos: 6, clase: 'hyrox' },
  popular: { nombre: 'Carrera', emoji: '🏁', color: 'primario', rpe: 8, met: 10.5, carbos: 7, clase: 'carrera' },
  caminar: { nombre: 'Caminar', emoji: '🚶', color: 'azul', rpe: 2, met: 3.5, carbos: 0, clase: 'suave' },
  // Sesión que registraste en un día que el plan ya no tiene (cambiaste de días) y de la que no queda copia
  registrada: { nombre: 'Entreno registrado', emoji: '✅', color: 'gris', rpe: 6, met: 6, carbos: 3, clase: 'suave' },
};

/** Lo que se guarda de una sesión al registrarla, para que no cambie aunque cambie el plan. */
export function copiaSesion(s) {
  const { tipo, titulo, emoji, color, rpe, duracion, distancia, calentamiento, bloques, vueltaCalma, notas, ejercicios, sinGym, met, enCasa, temporada, suave, pareja } = s;
  return structuredClone({ ...(met ? { met } : {}), ...(enCasa ? { enCasa } : {}), ...(temporada ? { temporada } : {}), ...(suave ? { suave } : {}), ...(pareja ? { pareja } : {}), tipo, titulo, emoji, color, rpe, duracion, distancia, calentamiento, bloques, vueltaCalma, notas, ejercicios, sinGym });
}

const MATERIAL_DE = { ski: 'ski', push: 'sled', pull: 'sled', row: 'row', wallballs: 'wallball', farmers: 'kettlebell', lunges: 'sandbag' };
const SUSTITUTO_CORTO = {
  ski: 'remo o assault bike', push: 'prensa de piernas pesada o sprints en cuesta', pull: 'remo en polea pesado',
  row: 'bici o SkiErg', wallballs: 'thrusters con mancuernas', farmers: 'mancuernas o garrafas', lunges: 'zancadas con mancuernas',
};
// Sin gimnasio: cómo trabajar cada estación con el cuerpo, un parque o una cuesta
const SIN_GYM = {
  ski: ['20 burpees', '40 burpees'],
  push: ['4 × 20 m de sprint en cuesta', '6 × 20 m de sprint en cuesta'],
  pull: ['4 × 20 m de carrera hacia atrás en cuesta', '6 × 20 m de carrera hacia atrás en cuesta'],
  bbj: ['10 burpees con salto largo', '20 burpees con salto largo'],
  row: ['40 mountain climbers + 20 sentadillas con salto', '80 mountain climbers + 40 sentadillas con salto'],
  farmers: ['1 min de plancha + 100 m de carrera con paso corto', '2 × (1 min de plancha + 100 m de carrera)'],
  lunges: ['25 m de zancadas andando', '50 m de zancadas andando'],
  wallballs: ['25 sentadillas con salto', '50 sentadillas con salto'],
};
// Exigencia: series de más, cerca del fallo y técnicas de intensidad
const EXIGENCIA = {
  normal: { series: 0, rir: '2-3', duracion: 1, rpe: 0 },
  exigente: { series: 1, rir: '1-2', duracion: 1.15, rpe: 1 },
  muy: { series: 1, rir: '0-1', duracion: 1.3, rpe: 2, tecnicas: true },
};
// Ejercicios con series para apuntar kilos y repeticiones (los de tiempo o sprints no se registran)
function aRegistrables(lista, lesiones) {
  return lista
    .map(([id, series]) => {
      const e = ejercicio(id, lesiones);
      const m = /^(\d+) × (.+)$/.exec(series);
      return { id: e.id, nombre: e.nombre, grupo: e.grupo, series: m ? Number(m[1]) : 3, reps: (m ? m[2] : series).replace(/\s*\(.*\)$/, '') };
    })
    .filter((x) => x.grupo && !/\d\s*(s|m)\b/.test(x.reps) && x.id !== 'sprint_cuesta');
}
const masSeries = (txt, k) => (k ? txt.replace(/^(\d+) ×/, (_, n) => `${Math.max(2, Number(n) + k)} ×`) : txt);
// Si la alternativa por una lesión ya está en la lista, el ejercicio sale una sola vez
function sinRepetir(lista, lesiones) {
  const vistos = new Set();
  return lista.filter(([id]) => {
    const real = ejercicio(id, lesiones).id;
    if (vistos.has(real)) return false;
    vistos.add(real);
    return true;
  });
}

const MEDIA = { ski: '500 m', push: '25 m', pull: '25 m', bbj: '40 m', row: '500 m', farmers: '100 m', lunges: '50 m', wallballs: '50 reps' };
const COMPLETA = { ski: '1.000 m', push: '50 m', pull: '50 m', bbj: '80 m', row: '1.000 m', farmers: '200 m', lunges: '100 m', wallballs: '100 reps' };

const CALENTAMIENTO = {
  carrera: ['10 min de trote muy suave', 'Movilidad dinámica: balanceos de pierna, skipping, talones al glúteo (5 min)', '3-4 progresiones de 80 m acelerando poco a poco'],
  fuerza: ['5 min de remo o bici suave', 'Movilidad de cadera, tobillos y hombros (5 min)', '2 series de aproximación ligeras del primer ejercicio'],
  hyrox: ['10 min de trote suave + 5 min de remo o SkiErg suave', 'Movilidad dinámica de cuerpo entero (5 min)', 'Una ronda corta de las estaciones del día al 50 %'],
  suave: [],
};
const VUELTA_CALMA = {
  carrera: ['5-10 min caminando o trotando muy suave', 'Estiramientos suaves de gemelos, cuádriceps, isquios y cadera'],
  fuerza: ['5 min de estiramientos de las zonas trabajadas'],
  hyrox: ['10 min caminando o en bici suave hasta recuperar el pulso', 'Estiramientos suaves de cuerpo entero', 'Come algo con hidratos y proteína en la hora siguiente'],
  suave: [],
};

/**
 * @param ctx { tipo, fase, p (0-1 progreso en la fase), factor (volumen), semana, config, perfil, rit, mitad ('1-4'|'5-8'), completo }
 */
/** En los rodajes suaves, el pulso de zona 2 (del reloj) además del ritmo. */
export const lineaPulso = (rit) => (rit?.pulsoZ2 ? [`Pulso ${rit.pulsoZ2}${rit.pulsoEstimado ? ' (estimado por tu edad; pon tu máximo en Tu perfil)' : ''}`] : []);

export function construirSesion(ctx) {
  const { tipo, fase, p = 0, factor = 1, semana = 0, config, perfil, rit, sinGym = false, variante = 'A' } = ctx;
  const ex = EXIGENCIA[config.exigencia] || EXIGENCIA.normal;
  const T = TIPOS[tipo];
  // Sin gimnasio: como si no hubiera ninguna máquina
  const material = sinGym ? { ski: false, row: false, sled: false, wallball: false, kettlebell: false, sandbag: false } : config.material || {};
  const lesiones = config.lesiones || [];
  const vol = (a, b) => Math.max(1, Math.round((a + (b - a) * p) * factor));
  const nombreEst = (id) => {
    const e = estacionPorId[id];
    const falta = MATERIAL_DE[id] && material[MATERIAL_DE[id]] === false;
    return falta ? `${e.nombre} → ${SUSTITUTO_CORTO[id]}` : e.nombre;
  };
  const peso = (id) => {
    if (sinGym) return '';
    if (MATERIAL_DE[id] && material[MATERIAL_DE[id]] === false && id !== 'lunges' && id !== 'farmers') return ''; // el sustituto no usa ese peso
    const pe = pesoEstacion(estacionPorId[id], config.categoria, perfil?.sexo);
    return pe ? ` · ${pe}` : '';
  };
  const km = (s) => `${mmss(s)}/km`;
  const principiante = config.nivel === 'principiante';
  let titulo = T.nombre;
  let duracion = 45;
  let distancia = 0;
  const bloques = [];
  const notas = [];
  let ejercicios = [];

  switch (tipo) {
    case 'rodaje': {
      // El rodaje extra (Configurar → más carrera) es algo más corto: 30-40 min, suma kilómetros sin cansar
      duracion = ctx.extra ? vol(30, 40) : vol(30, 45);
      distancia = (duracion * 60) / rit.z2;
      bloques.push({ titulo: `${duracion} min en zona 2`, lineas: [`Ritmo ${km(rit.z2)} o más lento`, ...lineaPulso(rit), 'Debes poder hablar en frases completas'] });
      break;
    }
    case 'largo': {
      // Con «más carrera», los largos crecen más: es la base aeróbica que más falta hace (todo en zona 2)
      const [a, b] = config.masCarrera
        ? (fase === 'base' ? [50, 75] : fase === 'construccion' ? [60, 85] : [70, 90])
        : (fase === 'base' ? [40, 60] : fase === 'construccion' ? [50, 70] : [60, 80]);
      duracion = Math.max(30, vol(a, b) - (principiante ? 10 : 0));
      // Con «más carrera», nunca por encima del tope de la fase (la exigencia no estira el largo más allá)
      if (config.masCarrera) duracion = Math.min(duracion, b);
      distancia = (duracion * 60) / rit.z2;
      bloques.push({ titulo: `${duracion} min continuos`, lineas: [`Ritmo cómodo: ${km(rit.z2)}`, ...lineaPulso(rit), fase === 'especifico' ? 'Los últimos 10 min a ritmo HYROX' : 'Pulso bajo y constante: si sube, afloja'] });
      if (duracion >= 70) notas.push('Lleva agua y, si pasas de 75 min, algo de hidratos (plátano, gel o bebida isotónica).');
      break;
    }
    case 'series': {
      // VO2 máx: los métodos que Sergio guardó el 2-dic (4×4 noruego, 5×1 km, 8×400 m, fartlek 3′/1′, 30/15, 15/15 y
      // Tabata), uno distinto cada semana. En la base, los cortos; en la construcción, el 4×4 y el 5×1 km
      const fc = pulsoMaximo(perfil);
      const pulso9095 = fc ? [`Pulso ${Math.round(fc.fc * 0.9)}–${Math.round(fc.fc * 0.95)} ppm (90-95 % de tu máximo${fc.estimado ? ', estimado por tu edad' : ''})`] : ['Al 90-95 % de tu pulso máximo: duro, pero sostenible los 4 min'];
      // (en la construcción las series van en semanas alternas: se cambia de método cada dos semanas)
      const metodo = fase === 'base' ? ['400', '30-15', 'fartlek', '15-15'][semana % 4] : fase === 'construccion' ? ['4x4', '1km'][Math.floor(semana / 2) % 2] : null;
      // Cada método con sus repeticiones de siempre; en una semana de descarga, algo menos
      const descarga = factor < 0.9;
      if (metodo === '400') {
        const n = descarga ? 6 : 8;
        titulo = `Series ${n} × 400 m`;
        bloques.push({ titulo: `${n} × 400 m`, lineas: [`Ritmo ${km(rit.cortas)}, más rápido que tu 5 km`, '60 s de descanso entre series (andando o parado)'] });
        distancia = n * 0.4 + 4; duracion = 20 + n * 2.6;
      } else if (metodo === '30-15') {
        const bl = descarga ? 2 : 3;
        titulo = `${bl} × 13 de 30/15`;
        bloques.push({ titulo: `${bl} bloques de 13 × (30 s fuerte / 15 s suave)`, lineas: [`30 s a ${km(rit.cortas)} o algo más rápido`, '15 s de trote muy suave, sin parar', '3 min de trote suave entre bloques'] });
        distancia = 4 + (bl * 13 * (30 / rit.cortas + 15 / rit.z2)); duracion = 20 + bl * 13 * 0.75 + (bl - 1) * 3;
      } else if (metodo === 'fartlek') {
        const n = descarga ? 4 : 6;
        titulo = `Fartlek ${n} × 3′/1′`;
        bloques.push({ titulo: `${n} × (3 min fuerte / 1 min suave)`, lineas: [`3 min entre ${km(rit.r5k)} y ${km(rit.r5k * 1.04)} (tu ritmo de 5 a 10 km)`, '1 min de trote suave entre medias'] });
        bloques.push({ titulo: 'Remate opcional: Tabata', lineas: ['Si vas entero, 8 × (20 s a tope / 10 s parado) en bici, SkiErg o remo', '4 min en total; si las piernas no dan, sáltatelo'] });
        distancia = 4 + n * (180 / rit.r5k + 60 / rit.z2); duracion = 20 + n * 4 + 5;
      } else if (metodo === '15-15') {
        const min = descarga ? 15 : 20;
        titulo = `${min} min de 15/15`;
        bloques.push({ titulo: `${min} min de 15 s fuerte / 15 s suave`, lineas: [`15 s rápidos (más que ${km(rit.cortas)}), relajado de brazos`, '15 s de trote muy suave, sin parar'] });
        distancia = 4 + (min * 60) / ((rit.cortas + rit.z2) / 2); duracion = 20 + min;
      } else if (metodo === '4x4') {
        const n = descarga ? 3 : 4;
        titulo = `${n} × 4 min (4×4 noruego)`;
        bloques.push({ titulo: `${n} × 4 min fuertes`, lineas: [...pulso9095, `Ritmo orientativo ${km(rit.intervalo)}`, '3 min de trote suave entre series'] });
        distancia = 4 + n * (240 / rit.intervalo + 180 / rit.z2); duracion = 20 + n * 7;
      } else if (metodo === '1km') {
        const n = descarga ? 4 : 5;
        titulo = `Series ${n} × 1 km`;
        bloques.push({ titulo: `${n} × 1.000 m`, lineas: [`Ritmo de tu 5 km: ${km(rit.r5k)}`, '90 s de descanso entre series'] });
        distancia = n + 4; duracion = 20 + n * (rit.r5k / 60 + 1.5);
      } else if (fase === 'taper') {
        titulo = 'Series cortas de chispa';
        bloques.push({ titulo: '4 × 400 m', lineas: [`Ritmo ${km(rit.cortas)} sin forzar`, '2 min de descanso: tienes que acabar con ganas'] });
        distancia = 5; duracion = 35;
      } else {
        const n = Math.min(7, vol(5, 7));
        // Con un objetivo más rápido que tu carrera, el ritmo se acerca a él semana a semana (del 30 al 70 % del
        // camino): de 5:02 a unos 4:40 para Sergio, camino de los 4:30 del 1:02
        const r = rit.hyroxObjetivo ? rit.hyrox - (rit.hyrox - rit.hyroxObjetivo) * (0.3 + 0.4 * p) : rit.hyrox;
        titulo = `${n} × 1 km a ritmo HYROX`;
        bloques.push({ titulo: `${n} × 1.000 m`, lineas: [`Ritmo HYROX: ${km(r)}`, ...(rit.hyroxObjetivo ? [`Camino de tu objetivo (${km(rit.hyroxObjetivo)})`] : []), '75 s de descanso de pie (como en el roxzone)', 'Clava el ritmo en todas: ni la primera más rápida ni la última más lenta'] });
        distancia = n + 4; duracion = 20 + n * (r / 60 + 1.25);
      }
      break;
    }
    case 'umbral': {
      const bl = fase === 'especifico' ? 3 : vol(2, 3);
      const min = fase === 'especifico' ? 10 : vol(8, 15);
      titulo = `Umbral ${bl} × ${min} min`;
      bloques.push({ titulo: `${bl} × ${min} min`, lineas: [`Ritmo umbral: ${km(rit.umbral)} ("cómodamente duro")`, '3 min de trote suave entre bloques'] });
      duracion = 20 + bl * (min + 3);
      distancia = 4 + (bl * min * 60) / rit.umbral;
      break;
    }
    case 'fuerza': {
      // Dos sesiones por semana: A (pierna y empuje) y B (bisagra de cadera y tirón).
      // Con el enfoque HYROX + físico es una sola de pierna completa (P): el torso va aparte.
      const B = variante === 'B';
      const P = variante === 'P';
      const sled = material.sled === false ? ['zancadas', '3 × 12 por pierna'] : ['sled_pesado', '4 × 20 m'];
      const conGym = {
        base: B
          ? [['pmr', '4 × 8'], ['remo_barra', '4 × 8'], ['dominadas', '3 × 6-8'], ['hipthrust', '3 × 10'], ['farmer_pesado', '3 × 40 m']]
          : [['sentadilla', '4 × 8'], ['zancadas', '3 × 10 por pierna'], ['press', '3 × 8'], ['flexiones', '3 × 12'], ['plancha', '3 × 40 s']],
        construccion: B
          ? [['pmr', '4 × 6'], ['dominadas', '4 × 6-8'], ['remo_barra', '4 × 8'], ['farmer_pesado', '4 × 40 m'], ['plancha', '3 × 45 s']]
          : [['sentadilla', '4 × 6'], sled, ['thrusters', '3 × 10'], ['press', '3 × 6'], ['plancha', '3 × 45 s']],
        especifico: B
          ? [['pmr', '3 × 6'], ['dominadas', '3 × 8'], ['farmer_pesado', '3 × 50 m'], ['remo_barra', '3 × 8']]
          : [['sentadilla', '3 × 5 (pesado)'], ['cajon', '4 × 5'], ['thrusters', '3 × 12'], ['plancha', '3 × 45 s']],
        taper: [['sentadilla', '2 × 5 (ligero)'], ['cajon', '3 × 3'], ['plancha', '2 × 30 s']],
      }[fase] || [];
      const sinMaquinas = B
        ? [['pm_una_pierna', '4 × 10 por pierna'], ['remo_invertido', '4 × 8-10'], ['dominadas_parque', '4 × las que puedas (-2)'], ['puente', '3 × 12 por pierna'], ['plancha_lateral', '3 × 30 s por lado']]
        : [['bulgara', '4 × 10 por pierna'], ['zancada_salto', '3 × 10'], ['flexiones', '4 × las que puedas (-2)'], ['sprint_cuesta', '6 × 15 s'], ['plancha', '3 × 45 s']];
      const pierna = {
        base: [['sentadilla', '4 × 8'], ['pmr', '4 × 8'], ['zancadas', '3 × 10 por pierna'], ['hipthrust', '3 × 10'], ['plancha', '3 × 45 s']],
        construccion: [['sentadilla', '4 × 6'], ['pmr', '4 × 6'], sled, ['thrusters', '3 × 10'], ['farmer_pesado', '3 × 40 m']],
        especifico: [['sentadilla', '3 × 5 (pesado)'], ['pmr', '3 × 5'], ['cajon', '4 × 5'], ['thrusters', '3 × 12'], ['farmer_pesado', '3 × 50 m']],
        taper: [['sentadilla', '2 × 5 (ligero)'], ['cajon', '3 × 3'], ['plancha', '2 × 30 s']],
      }[fase] || [];
      const piernaSinGym = [['bulgara', '4 × 10 por pierna'], ['pm_una_pierna', '4 × 10 por pierna'], ['zancada_salto', '3 × 10'], ['sprint_cuesta', '6 × 15 s'], ['plancha', '3 × 45 s']];
      // Con torso y brazos aparte (Configurar), la fuerza es solo de tren inferior: A pierna (sentadilla, zancadas,
      // trineo) y B cadera (peso muerto rumano, hip thrust, farmers). Antes repetía press, remo, dominadas y jalón
      // del torso, y la espalda sumaba 28 series a la semana
      const soloPierna = !P && (config.torso?.dias?.length || 0) > 0;
      const inferior = {
        base: B
          ? [['pmr', '4 × 8'], ['hipthrust', '3 × 10'], ['farmer_pesado', '3 × 40 m'], ['plancha_lateral', '3 × 30 s por lado']]
          : [['sentadilla', '4 × 8'], ['zancadas', '3 × 10 por pierna'], sled, ['plancha', '3 × 40 s']],
        construccion: B
          ? [['pmr', '4 × 6'], ['hipthrust', '3 × 8'], ['farmer_pesado', '4 × 40 m'], ['plancha', '3 × 45 s']]
          : [['sentadilla', '4 × 6'], sled, ['thrusters', '3 × 10'], ['plancha', '3 × 45 s']],
        especifico: B
          ? [['pmr', '3 × 6'], ['hipthrust', '3 × 8'], ['farmer_pesado', '3 × 50 m']]
          : [['sentadilla', '3 × 5 (pesado)'], ['cajon', '4 × 5'], ['thrusters', '3 × 12'], ['plancha', '3 × 45 s']],
        taper: [['sentadilla', '2 × 5 (ligero)'], ['cajon', '3 × 3'], ['plancha', '2 × 30 s']],
      }[fase] || [];
      const inferiorSinGym = B
        ? [['pm_una_pierna', '4 × 10 por pierna'], ['puente', '3 × 12 por pierna'], ['plancha_lateral', '3 × 30 s por lado']]
        : [['bulgara', '4 × 10 por pierna'], ['zancada_salto', '3 × 10'], ['sprint_cuesta', '6 × 15 s'], ['plancha', '3 × 45 s']];
      let lista = P ? (sinGym && fase !== 'taper' ? piernaSinGym : pierna)
        : soloPierna ? (sinGym && fase !== 'taper' ? inferiorSinGym : inferior)
        : sinGym && fase !== 'taper' ? sinMaquinas : conGym;
      // En una semana de descarga, una serie menos en cada ejercicio (como dice el título del bloque)
      const menos = factor < 0.9 ? 1 : 0;
      if (fase !== 'taper') lista = lista.map(([id, s]) => [id, masSeries(s, ex.series - menos)]);
      // Más espalda (Configurar → «Más espalda»): jalón ancho y remo para ensanchar los dorsales, sin quitar nada
      if (config.espalda && !P && !soloPierna && !sinGym && fase !== 'taper') lista = [...lista, B ? ['jalon', `${3 - menos} × 10-12 (agarre ancho)`] : ['remo_mancuerna', `${3 - menos} × 10 por brazo`]];
      lista = sinRepetir(lista, lesiones);
      titulo = P
        ? (sinGym ? 'Pierna sin gimnasio' : fase === 'taper' ? 'Pierna ligera' : 'Pierna completa')
        : soloPierna
        ? (sinGym ? `Fuerza sin gimnasio: ${B ? 'cadera' : 'pierna'}` : fase === 'taper' ? 'Fuerza ligera'
          : `${fase === 'especifico' ? 'Fuerza y potencia' : 'Fuerza'} ${B ? 'B: cadera (peso muerto y glúteo)' : 'A: pierna (sentadilla y trineo)'}`)
        : sinGym
        ? (B ? 'Fuerza sin gimnasio: cadera y tirón' : 'Fuerza sin gimnasio: pierna y empuje')
        : fase === 'taper' ? 'Fuerza ligera'
          : `${{ base: 'Fuerza', construccion: 'Fuerza', especifico: 'Fuerza y potencia' }[fase] || 'Fuerza'} ${B ? 'B: cadera y tirón' : 'A: pierna y empuje'}`;
      bloques.push({
        titulo: factor < 0.9 ? 'Circuito (una serie menos en cada ejercicio)' : 'Ejercicios',
        lineas: lista.map(([id, series]) => {
          const e = ejercicio(id, lesiones);
          return `${e.nombre}: ${series}${e.alternativa ? ' (alternativa por tu lesión)' : ''}`;
        }),
      });
      ejercicios = aRegistrables(lista, lesiones);
      notas.push(sinGym ? 'Sin máquinas: haz las repeticiones lentas y controladas (3 s al bajar) para que cueste de verdad. Descansa 60-90 s.' : `Termina cada serie con ${ex.rir} repeticiones en reserva. Descansa 90-120 s en los ejercicios grandes.`);
      if (ex.tecnicas && fase !== 'taper') notas.push('Muy exigente: en la última serie de los dos últimos ejercicios haz un dropset (baja el peso un 25-30 % y sigue hasta el fallo técnico).');
      duracion = fase === 'taper' ? 30 : Math.round((soloPierna ? 45 : 55) * ex.duracion * Math.min(1, factor + 0.1));
      break;
    }
    case 'torso': {
      // Hipertrofia de torso y brazos: A (empuje: pecho, hombro y tríceps), B (tirón: espalda y bíceps) y,
      // si la semana solo tiene un día de torso, C (completo). Bíceps y tríceps entran en las tres.
      const V = ['A', 'B', 'C'].includes(variante) ? variante : 'A';
      const reps = fase === 'construccion' ? ['6-8', '8-10', '10-12'] : ['8-10', '10-12', '12-15'];
      const n = fase === 'especifico' ? 3 : 4; // en la fase específica, algo menos de volumen para llegar fresco a los simulacros
      const conGym = {
        A: [['press_banca', `${n} × ${reps[0]}`], ['press_inclinado', `3 × ${reps[1]}`], ['cruces_polea', `3 × ${reps[2]}`], ['press', `3 × ${reps[0]}`], ['elevaciones', '4 × 12-15'], ['fondos', `3 × ${reps[1]}`], ['extension_triceps', `3 × ${reps[2]}`], ['curl_barra', `3 × ${reps[1]}`]],
        B: [['dominadas', `${n} × ${reps[0]} (lastradas si te salen más)`], ['remo_mancuerna', `${n} × ${reps[1]}`], ['jalon', `3 × ${reps[2]}`], ['face_pull', '3 × 15'], ['curl_martillo', `3 × ${reps[1]}`], ['curl_escalera', '2 × 3-4-5-6-7'], ['press_frances', `3 × ${reps[1]}`]],
        C: [['press_banca', `${n} × ${reps[0]}`], ['dominadas', `${n} × ${reps[0]} (lastradas si te salen más)`], ['press_inclinado', `3 × ${reps[1]}`], ['remo_mancuerna', `3 × ${reps[1]}`], ['curl_martillo', `3 × ${reps[1]}`], ['curl_escalera', '2 × 3-4-5-6-7'], ['press_frances', `3 × ${reps[1]}`], ['extension_triceps', `3 × ${reps[2]}`]],
      }[V];
      const sinMaquinas = {
        A: [['flexiones', '5 × las que puedas (-1)'], ['flexiones_declinadas', '3 × las que puedas (-1)'], ['pike', '4 × 8-12'], ['flexiones_diamante', '3 × las que puedas (-1)'], ['fondos_banco', '3 × 12-20'], ['curl_mochila', '3 × 12-15']],
        B: [['dominadas_parque', '5 × las que puedas (-1)'], ['chin_ups', '4 × las que puedas (-1)'], ['remo_invertido', '4 × 10-15'], ['curl_mochila', '4 × 12-15'], ['extension_cuerpo', '3 × 10-15'], ['plancha', '3 × 45 s']],
        C: [['flexiones', '4 × las que puedas (-1)'], ['dominadas_parque', '4 × las que puedas (-1)'], ['pike', '3 × 8-12'], ['remo_invertido', '3 × 10-15'], ['curl_mochila', '4 × 12-15'], ['flexiones_diamante', '3 × las que puedas (-1)'], ['extension_cuerpo', '3 × 10-15']],
      }[V];
      const base = sinGym ? sinMaquinas : conGym;
      // Puesta a punto: los tres primeros, ligeros, y un ejercicio de bíceps y otro de tríceps
      const brazo = (g) => base.find(([id]) => ejercicio(id).grupo === g);
      const taper = [...base.slice(0, 3).map(([id]) => [id, '2 × 8 (ligero)']), ...['biceps', 'triceps'].map(brazo).filter((x) => x && !base.slice(0, 3).includes(x)).map(([id]) => [id, '2 × 10 (ligero)'])];
      let lista = fase === 'taper' ? taper : base;
      // La serie extra va a los dos ejercicios grandes (en el resto ya aprietan las técnicas); en una semana de
      // descarga, una serie menos en cada uno
      const menos = factor < 0.9 ? 1 : 0;
      if (fase !== 'taper') lista = lista.map(([id, s], i) => [id, masSeries(s, (i < 2 ? ex.series : 0) - menos)]);
      lista = sinRepetir(lista, lesiones);
      const NOMBRE = { A: 'A: pecho, hombro y tríceps', B: 'B: espalda y bíceps', C: 'completo: pecho, espalda y brazos' };
      titulo = V === 'C' && sinGym ? 'Torso completo sin gimnasio' : `${sinGym ? 'Torso sin gimnasio' : 'Torso'} ${NOMBRE[V]}`;
      bloques.push({
        titulo: factor < 0.9 ? 'Ejercicios (una serie menos en cada uno)' : 'Ejercicios',
        lineas: lista.map(([id, series]) => {
          const e = ejercicio(id, lesiones);
          return `${e.nombre}: ${series}${e.alternativa ? ' (alternativa por tu lesión)' : ''}`;
        }),
      });
      ejercicios = aRegistrables(lista, lesiones);
      notas.push(`Hipertrofia: controla la bajada (2-3 s) y termina cada serie con ${ex.rir} repeticiones en reserva. Descansa 60-90 s (2 min en los primeros ejercicios).`);
      if (sinGym && fase !== 'taper') notas.push('Sin máquinas: para el curl, llena una mochila (libros, botellas de agua) o usa garrafas. Repeticiones lentas, 3 s al bajar.');
      if (ex.tecnicas && fase !== 'taper' && !sinGym) notas.push('Muy exigente: haz bíceps y tríceps en superserie (uno detrás de otro, sin descanso) y un dropset en la última serie del último ejercicio de cada brazo.');
      // Curl en escalera (lo pidió Sergio el 2-dic): más tiempo bajo tensión con un peso que mueves limpio
      if (lista.some(([id]) => id === 'curl_escalera')) notas.push('Curl en escalera: 3, 4, 5, 6 y 7 repeticiones con 15 s de descanso entre escalones (sin soltar la barra o las mancuernas si puedes). Descansa 2:30 y repite. Usa un peso con el que harías 10-12 limpias.');
      notas.push('Sube peso o repeticiones cada semana que puedas: es lo que hace crecer el músculo.');
      duracion = fase === 'taper' ? 30 : Math.round((15 + lista.length * 6) * ex.duracion * Math.min(1, factor + 0.1));
      break;
    }
    case 'estaciones': {
      const rondas = factor < 0.9 ? 2 : vol(3, 4);
      const circuito = semana % 2 === 0
        ? [['ski', '500 m'], ['push', '15 m'], ['wallballs', '15 reps'], ['bbj', '10 m']]
        : [['row', '500 m'], ['pull', '25 m'], ['farmers', '100 m'], ['lunges', '25 m']];
      titulo = semana % 2 === 0 ? 'Estaciones A: ski, trineo, wall balls, burpees' : 'Estaciones B: remo, pull, carry, lunges';
      if (sinGym) titulo = `Estaciones sin gimnasio ${semana % 2 === 0 ? 'A' : 'B'}`;
      bloques.push({ titulo: `${rondas} rondas`, lineas: [...circuito.map(([id, d]) => (sinGym ? SIN_GYM[id][0] : `${d} ${nombreEst(id)}${peso(id)}`)), fase === 'base' ? '2 min de descanso entre rondas, foco en técnica' : '90 s de descanso, a ritmo de carrera'] });
      duracion = 25 + rondas * 9;
      break;
    }
    case 'compromised': {
      // Como mucho 5 rondas: con la exigencia alta salían 6 (88 min) y la semana saltaba de 28 a 38 km
      const rondas = factor < 0.9 ? 3 : Math.min(5, vol(3, 5));
      const ids = ESTACIONES.map((e) => e.id);
      const sel = Array.from({ length: rondas }, (_, i) => ids[(semana * 2 + i) % 8]);
      titulo = `Compromised running ${rondas} rondas`;
      bloques.push({
        titulo: `${rondas} rondas seguidas`,
        lineas: sel.flatMap((id) => [`1 km a ritmo HYROX (${km(rit.hyrox)})`, sinGym ? SIN_GYM[id][0] : `${MEDIA[id]} ${nombreEst(id)}${peso(id)}`]),
      });
      notas.push('Sin descanso entre la carrera y la estación: así aprendes a correr con las piernas cargadas. 1-2 min de pausa entre rondas.');
      duracion = 25 + rondas * (rit.hyrox / 60 + 5);
      distancia = rondas + 3;
      break;
    }
    case 'simulacro': {
      const completo = ctx.completo;
      const tramo = ctx.mitad === '5-8' ? ESTACIONES.slice(4) : ESTACIONES.slice(0, 4);
      const estaciones = completo ? ESTACIONES : tramo;
      titulo = completo ? 'Simulacro HYROX completo' : `Medio simulacro (estaciones ${ctx.mitad || '1-4'})`;
      bloques.push({
        titulo: completo ? '8 × (1 km + estación)' : '4 × (1 km + estación)',
        lineas: estaciones.flatMap((e) => [`1 km a ritmo HYROX (${km(rit.hyrox)})`, sinGym ? SIN_GYM[e.id][1] : `${COMPLETA[e.id]} ${nombreEst(e.id)}${peso(e.id)}`]),
      });
      notas.push('Cronometra cada tramo y apúntalo al registrar la sesión: así afino tu estimación de carrera.');
      if (completo) notas.push('Ensaya también la nutrición del día de carrera (desayuno, cafeína, gel).');
      duracion = completo ? 95 : 55;
      distancia = estaciones.length + 3;
      break;
    }
    case 'crossfit': {
      // La clase la marca el box: aquí solo cómo encajarla en el resto de la semana
      duracion = 60;
      titulo = factor < 0.9 ? 'CrossFit (semana de descarga)' : 'CrossFit';
      bloques.push({ titulo: 'La clase del box', lineas: ['Calentamiento y técnica con el grupo', 'Fuerza o halterofilia: la parte de fuerza de tu semana', 'WOD (metcon)'] });
      notas.push(factor < 0.9
        ? 'Semana de descarga: escala los pesos a un 70 % y haz el WOD a ritmo controlado, sin ir a tope.'
        : 'Escala lo que haga falta para acabar el WOD con técnica limpia. Al registrar, apunta el WOD y tu resultado: así se ve tu progreso.');
      // Accesorios al acabar la clase (Sergio, 14-dic): brazos y hombro para ganar músculo, ya sin sesión de torso
      if (ctx.accesorios && fase !== 'taper') {
        const lista = ctx.accesorios === 'A'
          ? [['curl_escalera', '2 × 3-4-5-6-7'], ['press_frances', '3 × 10-12'], ['elevaciones', '3 × 12-15']]
          : [['curl_martillo', '3 × 10-12'], ['extension_triceps', '3 × 12-15'], ['face_pull', '3 × 15']];
        const l = factor < 0.9 ? lista.map(([id, s]) => [id, s.replace(/^3 ×/, '2 ×')]) : lista;
        bloques.push({ titulo: 'Accesorios al acabar (15-20 min)', lineas: l.map(([id, s]) => `${ejercicio(id).nombre}: ${s}`) });
        ejercicios = aRegistrables(l, config.lesiones || []);
        duracion += 20;
        if (l.some(([id]) => id === 'curl_escalera')) notas.push('Curl en escalera: 3, 4, 5, 6 y 7 repeticiones con 15 s entre escalones; 2:30 y otra ronda. Un peso con el que harías 10-12 limpias.');
      }
      break;
    }
    case 'natacion': {
      // Suave y de técnica: trabajo aeróbico sin impacto y hombros sueltos (el día ya tiene fuerza)
      duracion = fase === 'taper' || factor < 0.9 ? 25 : 35;
      const largo = duracion >= 35;
      bloques.push({ titulo: `${duracion} min suaves`, lineas: ['200 m muy suave para calentar', `${largo ? 8 : 6} × 50 m de técnica (brazada larga y respirando a los dos lados), 20 s de pausa`, `${largo ? 400 : 200} m continuos a ritmo cómodo`, 'Sin forzar los hombros: hoy ya has hecho fuerza'] });
      notas.push('Suma trabajo aeróbico sin impacto en las piernas. Si notas los hombros cargados, cámbiala por 30 min de bici suave.');
      break;
    }
    case 'recuperacion': {
      bloques.push({ titulo: 'Suave de verdad', lineas: ['20-30 min de movilidad: cadera, tobillos, columna y hombros', '20 min de paseo o bici muy suave', 'Si tienes agujetas fuertes, hoy descanso total'] });
      duracion = 40;
      break;
    }
    case 'activacion': {
      bloques.push({ titulo: 'Activar sin cansar', lineas: ['15 min de trote suave', `4 × 200 m a ritmo HYROX (${km(rit.hyrox)}) con 1 min de pausa`, '1 ronda ligera: 250 m SkiErg + 10 wall balls + 10 m sled push', 'Terminas con ganas de más: perfecto'] });
      duracion = 35;
      distancia = 4;
      break;
    }
    case 'carrera': {
      titulo = `HYROX ${config.categoria === 'open' ? 'Open' : config.categoria === 'pro' ? 'Pro' : config.categoria === 'doubles' ? 'Doubles' : 'Relay'}`;
      bloques.push({ titulo: '¡Día de carrera!', lineas: ['Revisa tu estrategia y tu plan de nutrición en la pestaña Carrera', 'Calienta 15 min: trote, movilidad y 2 progresiones', 'Primer km controlado: la carrera empieza en el SkiErg'] });
      duracion = ctx.duracionCarrera || 90;
      distancia = 8;
      break;
    }
    default:
      break;
  }
  // Con la rutina de suelo pélvico: en lo pesado, sin aguantar el aire apretando (empuja hacia abajo)
  if (perfil?.sueloPelvico && ['fuerza', 'hyrox'].includes(T.clase) && !['carrera', 'activacion'].includes(tipo)) {
    notas.push('Suelo pélvico: en lo más pesado, suelta el aire al pasar la parte dura y no aguantes la respiración apretando más de lo justo.');
  }

  return {
    tipo,
    titulo,
    emoji: T.emoji,
    color: T.color,
    // En la puesta a punto, las series son de chispa (pocas y sin forzar): no cuentan como un día duro
    rpe: tipo === 'series' && fase === 'taper' ? 6 : Math.min(10, T.rpe + (T.clase === 'fuerza' && fase !== 'taper' ? ex.rpe : 0)),
    duracion: Math.round(duracion),
    distancia: Math.round(distancia * 10) / 10,
    calentamiento: sinGym && ['fuerza', 'hyrox'].includes(T.clase) ? ['8 min de trote suave', 'Movilidad dinámica de cadera, tobillos y hombros (5 min)', '10 sentadillas, 10 zancadas y 5 flexiones a ritmo suave'] : tipo === 'crossfit' ? ['Lo dirige el box: llega 5 min antes y suelta hombros, cadera y tobillos'] : CALENTAMIENTO[T.clase] || [],
    bloques,
    vueltaCalma: tipo === 'crossfit' ? ['5 min de estiramientos de lo que más haya trabajado el WOD', 'Come algo con hidratos y proteína en la hora siguiente'] : VUELTA_CALMA[T.clase] || [],
    notas,
    ejercicios,
    sinGym,
  };
}

/** kcal netas aproximadas de una sesión (MET) */
export function kcalSesionHyrox(sesion, peso) {
  const met = sesion.met || TIPOS[sesion.tipo]?.met || 6;
  return Math.round((met - 1) * peso * (sesion.duracion / 60));
}
