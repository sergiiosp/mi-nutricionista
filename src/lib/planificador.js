// Generador de menús semanales: cada día tiene su horario y su objetivo (entreno o descanso).

import { RECETAS } from '../data/recetas.js';
import { ALIMENTOS } from '../data/alimentos.js';
import { escalarReceta, recetaPermitida, costeComida, macrosComida, objetivosDia, metaDia, calcularObjetivos } from './nutricion.js';
import { REPARTOS, horarioDia, objetivoFranja, esDiaEntreno } from './horario.js';
import { preferenciasAlimentos } from './salud.js';
import { comboDesdeId, esCombo, combosAleatorios, familiaDe } from './combos.js';
import { adaptarReceta, adaptarActiva } from './sustituciones.js';
import { platoCompleto, refinado } from './complementos.js';

// Versión de las reglas de los días de carga y de carrera (poca fibra, proteína justa, sin lácteo, pan blanco y
// desayuno según la hora de salida). Un día así creado con reglas anteriores rehace sus comidas pendientes al abrir.
export const REGLAS_CARRERA = 2;
/** ¿Es un día de carga de hidratos o de carrera? (su menú sigue reglas propias) */
export const diaEspecial = (objDia) => !!(objDia?.carga || objDia?.carrera);
/** La receta con pan, arroz y pasta blancos en vez de integrales (poca fibra antes y durante la carrera). */
function refinar(receta) {
  if (!receta.ingredientes.some((i) => refinado(i.a) !== i.a)) return receta;
  return { ...receta, ingredientes: receta.ingredientes.map((i) => ({ ...i, a: refinado(i.a) })) };
}

export { REPARTOS, objetivoFranja };

// Recetas del recetario y, además, las comidas montadas por ingredientes (ids «combo:…»)
const RECETARIO = Object.fromEntries(RECETAS.map((r) => [r.id, r]));
export const recetaPorId = new Proxy(RECETARIO, {
  // Las recetas salen ya adaptadas a tu perfil (frutos secos o leche que no tomas cambiados por otros)
  get: (t, k) => (t[k] ? adaptarActiva(t[k]) : esCombo(k) ? comboDesdeId(k) : undefined),
});

// Generador pseudoaleatorio con semilla (mulberry32) para que un plan sea reproducible
export function rng(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Proteína principal de una receta (para no repetir la misma en comida y cena)
export function proteinaPrincipal(receta) {
  const p = receta.ingredientes.filter((i) => i.rol === 'P').sort((a, b) => b.g - a.g)[0];
  return p ? p.a : null;
}

// Estilo del plato, para que la semana no repita el mismo tipo (las recetas nuevas lo traen puesto)
const ESTILOS = [
  ['mexicano', /fajita|burrito|taco|quesadilla|chili|nacho/i],
  ['asiatico', /wok|teriyaki|soja|tres delicias|oriental|salteado/i],
  ['indio', /curry|dal\b|tikka/i],
  ['italiano', /pizza|pasta|espagueti|macarr|bolo[ñn]esa|lasa[ñn]a/i],
  ['cuchara', /crema|sopa|lentejas|garbanzos|alubias|cocido|estofad|potaje/i],
];
export function estiloDe(receta) {
  return receta.estilo || ESTILOS.find(([, re]) => re.test(receta.nombre))?.[0] || 'casero';
}

// Familia de la proteína de un plato: para repartir la semana (perfil.proteinasSemana) y no repetir carne en el día
const FAMILIAS = [['pollo', /pollo/], ['ternera', /ternera|vacuno/], ['cerdo', /cerdo|jamon|lomo/], ['huevo', /huevo|claras/], ['atun', /atun/]];
export function familiaPlato(receta) {
  const p = proteinaPrincipal(receta);
  return p ? FAMILIAS.find(([, re]) => re.test(p))?.[0] || p : null;
}

/** Puntos por la variedad que pidió Sergio el 22-dic: su reparto de proteínas, ningún plato dos veces en la semana
 * (salvo el táper), carnes distintas en la comida y la cena, y cenas cortas entre semana. */
function puntosVariedad(receta, { franja, perfil, fecha, usos, semana, familias, familiasDia, largas, doble }) {
  const cuotas = perfil.proteinasSemana;
  if (!cuotas || !['comida', 'cena'].includes(franja.tipo)) return 0;
  let s = semana.has(receta.id) ? -20 : usos[receta.id] ? -5 : 0; // (y lo de la semana pasada, que espere)
  if (receta.carta) s += 3.5; // los platos nuevos, algo más a menudo
  const f = familiaPlato(receta);
  const van = familias[f] || 0;
  const suma = doble ? 2 : 1; // la comida se hace para dos días
  if (cuotas[f]) s += van + suma <= cuotas[f] ? 4 * (1 - van / cuotas[f]) : -7 * (van + suma - cuotas[f]);
  else s -= 4;
  if (familiasDia.includes(f)) s -= 8;
  const finde = [0, 6].includes(new Date(`${fecha}T12:00:00`).getDay());
  if (franja.tipo === 'cena') {
    if (receta.tiempo > 20) s -= largas >= 2 ? 10 : 1.5;
    if (receta.tiempo > 25 && !finde) s -= 8;
    // El domingo hace caldo: esa noche, sopa de verdad
    if (perfil.caldo && receta.id === 'sopa-pollo-fideos') s += new Date(`${fecha}T12:00:00`).getDay() === 0 ? 40 : -20;
  } else if (perfil.caldo && receta.id === 'sopa-pollo-fideos') s -= 20;
  return s;
}

export function candidatas(perfil, franja, { favoritas = [], viaje = null, especial = false } = {}) {
  const no = new Set(perfil.recetasNo || []); // platos que dijiste que no repetirías
  // Los platos de carga (tostadas con miel y zumo, arroz blanco con pollo…) solo en la carga y el día de carrera
  let lista = RECETAS.filter((r) => r.tipos.includes(franja.tipo) && !no.has(r.id) && (viaje || !r.fuera) && (especial || !r.soloCarga)).map((r) => adaptarReceta(r, perfil)).filter((r) => recetaPermitida(r, perfil));
  // De viaje: comer fuera (restaurante) y/o cosas del súper que no hay que cocinar
  if (viaje) {
    const modos = viaje.comida || ['fuera', 'super'];
    const fuera = modos.includes('fuera');
    const deViaje = lista.filter((r) => (fuera && r.fuera) || (modos.includes('super') && r.viaje) || (!fuera && !modos.includes('super') && r.tiempo <= 5));
    if (deViaje.length) return deViaje;
  }
  if (perfil.tiempoMax) {
    const rapidas = lista.filter((r) => r.tiempo <= perfil.tiempoMax);
    if (rapidas.length >= 3) lista = rapidas;
  }
  // Tus comidas favoritas (recetas o montadas por ti) también entran en el menú
  const ids = new Set(lista.map((r) => r.id));
  for (const id of favoritas) {
    const r = adaptarReceta(recetaPorId[id], perfil);
    if (r && !ids.has(id) && r.tipos.includes(franja.tipo) && recetaPermitida(r, perfil)) { lista.push(r); ids.add(id); }
  }
  // Si con tus alergias y gustos no queda ninguna receta, se monta una con lo que sí comes
  if (!lista.length) lista = combosAleatorios(perfil, familiaDe(franja.tipo), 8, franja.tipo.length * 7919);
  return lista;
}

// Fracción de las kcal de una receta que viene de la grasa (antes de entrenar, cuanto menos mejor)
// (y su fibra, y si lleva lácteo; con «refinada», como queda con pan, arroz y pasta blancos)
const grasaRelativaCache = {};
function grasaRelativa(r, refinada = false) {
  const k = `${r.id}|${refinada}`;
  if (!grasaRelativaCache[k]) {
    const ing = refinada ? refinar(r).ingredientes : r.ingredientes;
    const m = macrosComida(ing);
    const lacteo = ing.some((i) => ALIMENTOS[i.a]?.dieta === 'lacteo' && i.g >= 20);
    grasaRelativaCache[k] = { grasa: (m.g * 9) / Math.max(m.kcal, 1), fibra: m.f, lacteo };
  }
  return grasaRelativaCache[k];
}

// Legumbres: en los días de carga de hidratos, mejor otro plato (mucha fibra, pesadas antes de competir)
const LEGUMBRES = new Set(['garbanzos', 'lentejas', 'alubias', 'alubias_pintas', 'hummus', 'hummus_piquillo', 'edamame', 'pasta_lentejas', 'guisantes', 'crema_lentejas']);
const conLegumbre = (r) => r.ingredientes.some((i) => LEGUMBRES.has(i.a));

// Lo que tienes en casa (despensa): el menú y las alternativas tiran antes de ello
let DESPENSA = new Set();
export function fijarDespensa(ids) { DESPENSA = new Set(ids || []); }

const conAtun = (receta) => receta.ingredientes.some((i) => i.a === 'atun_natural');

function puntuar(receta, ctx) {
  const { franja, usos, proteinasDia, perfil, aleatorio, enUso, errorAjuste, prefs, favoritas, estilos, carga, carrera, platanosDia = 0 } = ctx;
  let s = aleatorio() * 3;
  const n = usos[receta.id] || 0;
  s -= n * (franja.tipo === 'desayuno' || franja.tipo === 'snack' ? 1.2 : 3.5);
  if (receta.prefiere && receta.prefiere !== franja.tipo) s -= 1.2;
  if (favoritas?.has(receta.id)) s += 4; // tus favoritas salen a menudo (sin repetirse cada día)
  // Un plátano al día como mucho: el resto de la fruta, variada (en la carga y el día de carrera sí vale más)
  if (platanosDia >= 1 && !carga && !carrera && receta.ingredientes.some((i) => i.a === 'platano')) s -= 6;
  const prot = proteinaPrincipal(receta);
  if (prot && proteinasDia.includes(prot)) s -= 2.5;
  if (['comida', 'cena'].includes(franja.tipo)) {
    // Variedad: el mismo estilo (mexicano, asiático…) pocas veces por semana, y los alimentos de la cesta,
    // mejor en un plato distinto que repitiendo el mismo
    const e = estiloDe(receta);
    s -= (estilos?.[e] || 0) * (e === 'casero' ? 0.4 : 1.2);
    if (prot && !n && enUso.has(prot)) s += 0.8;
  }
  s += puntosVariedad(receta, ctx);
  if (perfil.presupuesto === 'ajustado') s -= ctx.costeRelativo(receta) * 2;
  if (perfil.sobras && franja.tipo === 'comida' && receta.batch) s += 0.8;
  if (franja.etiqueta === 'pre') {
    // Antes de entrenar: poca grasa y poca fibra para no ir pesado
    const { grasa, fibra } = grasaRelativa(receta);
    s -= Math.max(0, grasa - 0.25) * 12 + Math.max(0, fibra - 8) * 0.3;
  }
  // Las meriendas de antes de entrenar que elegiste (perfil.preferidasPre), casi siempre
  if (franja.etiqueta === 'pre' && franja.tipo === 'snack' && perfil.preferidasPre?.includes(receta.id)) {
    // (alternándolas: la que ha salido más, espera)
    s += 12 - 6 * Math.max(0, n - Math.min(...perfil.preferidasPre.map((id) => usos[id] || 0)));
  }
  // Atún las veces por semana que pediste (perfil.atunSemana): hasta llegar, sale antes; después, no
  if (perfil.atunSemana && ['comida', 'cena'].includes(franja.tipo) && conAtun(receta)) s += (ctx.atun || 0) < perfil.atunSemana ? 5 : -12;
  if (carga || carrera) {
    const { grasa, fibra, lacteo } = grasaRelativa(receta, true);
    // Carga de hidratos (los dos días antes de la carrera): todo el día con poca grasa, muy poca fibra y sin legumbre
    if (carga) s -= Math.max(0, grasa - 0.2) * 15 + Math.max(0, fibra - 4) * 1.5 + (conLegumbre(receta) ? 8 : 0);
    // El día de la carrera, el estómago también agradece poca fibra y nada de legumbre (también después)
    else s -= Math.max(0, fibra - 6) * 0.8 + (conLegumbre(receta) ? 5 : 0);
    // Ni en la carga ni el día de la carrera, lácteo: puede sentar pesado
    if (lacteo) s -= 6;
    // Los platos pensados para la carga, antes que adaptar otros
    if (receta.soloCarga) s += 1.5;
  }
  // Recetas que encajan mal en los macros de la franja (aun escaladas) salen menos
  s -= errorAjuste(receta) * 8;
  for (const i of receta.ingredientes) {
    // Reaprovechar ingredientes ya comprados abarata la cesta y evita desperdicio
    if (!ALIMENTOS[i.a].despensa) s += enUso.has(i.a) ? 0.4 : -0.4;
    if (DESPENSA.has(i.a) && !ALIMENTOS[i.a].despensa) s += 1.2;
    // Ajustes por salud (hierro, sal, colesterol…)
    if (prefs.bonus.has(i.a)) s += 0.5;
    if (prefs.penal.has(i.a)) s -= 1;
  }
  return s;
}

/** La receta como se come ese día: en la carga y el día de carrera, con pan, arroz y pasta blancos (poca fibra). */
export const recetaDelDia = (receta, objDia) => (diaEspecial(objDia) && !receta.fuera ? refinar(receta) : receta);

function crearComida(receta, franja, objDia, obj = objetivoFranja(objDia, franja), perfil = null) {
  const r = recetaDelDia(receta, objDia);
  // Si el plato, sin desproporcionarse, no llega: un complemento que pegue (tortitas, pan, fruta, un batido…)
  let ingredientes = r.fuera ? escalarReceta(r, obj).ingredientes : platoCompleto(r, obj, franja.tipo, perfil, { ligera: franja.ligera, carga: objDia?.carga, carrera: objDia?.carrera });
  // Su caldo casero (perfil.caldo): en las cenas que llevan caldo, y si no, una taza aparte. Al mediodía no (son dos
  // raciones con el táper, y la olla da para las noches)
  if (perfil?.caldo && !r.fuera && !diaEspecial(objDia) && franja.tipo === 'cena') {
    if (ingredientes.some((i) => i.a === 'caldo_pollo' && i.g >= 200)) ingredientes = ingredientes.map((i) => (i.a === 'caldo_pollo' ? { ...i, a: 'caldo_casero' } : i));
    else ingredientes = [...ingredientes, { a: 'caldo_casero', g: 250, extra: true }];
  }
  return { franja: franja.id, recetaId: receta.id, ingredientes, hora: franja.horaTexto, etiqueta: franja.etiqueta };
}
// Kcal que pone el complemento, frente al objetivo de la comida (mejor un plato que llegue solo)
const pesoExtras = (comida, obj) => macrosComida(comida.ingredientes.filter((i) => i.extra)).kcal / Math.max(obj.kcal, 1);

/**
 * Lleva la cuenta del día comida a comida: si las anteriores se quedaron cortas (o se pasaron)
 * de kcal o proteína, las siguientes compensan una parte, para que el total del día cuadre.
 */
function balanceDia(objDia, franjas) {
  const objs = franjas.map((f) => objetivoFranja(objDia, f));
  const hecho = { kcal: 0, p: 0, objKcal: 0, objP: 0 };
  return {
    objetivo(idx) {
      const base = objs[idx];
      // La merienda ligera de antes de entrenar no compensa lo que faltó: para eso está la cena
      // (y nunca pasa de unas 340 kcal, aunque ese día pida muchos hidratos)
      if (franjas[idx].ligera) {
        const f = Math.min(1, 340 / base.kcal);
        return { kcal: Math.round(base.kcal * f), p: Math.round(base.p * f), c: Math.round(base.c * f), g: Math.round(base.g * f) };
      }
      const quedan = objs.slice(idx).reduce((s, o) => s + o.kcal, 0);
      const parte = base.kcal / Math.max(quedan, 1);
      const acotar = (v, min, max) => Math.min(max, Math.max(min, v));
      const dKcal = acotar((hecho.objKcal - hecho.kcal) * parte, -0.25 * base.kcal, 0.25 * base.kcal);
      const dP = acotar((hecho.objP - hecho.p) * parte, -0.25 * base.p, 0.4 * base.p);
      // El resto del cambio de kcal se reparte entre hidratos y grasa en su proporción
      const resto = base.c * 4 + base.g * 9;
      const k = Math.max(0.5, 1 + (dKcal - dP * 4) / Math.max(resto, 1));
      const p = base.p + dP;
      const c = base.c * k;
      const g = base.g * k;
      // Redondeado para que comidas escaladas con objetivos casi iguales se reaprovechen
      return { kcal: Math.round(p * 4 + c * 4 + g * 9), p: Math.round(p), c: Math.round(c), g: Math.round(g) };
    },
    anotar(idx, ingredientes) {
      const m = macrosComida(ingredientes);
      hecho.kcal += m.kcal;
      hecho.p += m.p;
      hecho.objKcal += objs[idx].kcal;
      hecho.objP += objs[idx].p;
    },
  };
}

// Desviación relativa de una comida respecto al objetivo de su franja.
// Quedarse corto de proteína pesa más que pasarse, y mucho más si falta más de un 25 %:
// con pocas recetas (dietas con restricciones) es mejor repetir plato que, por no repetir,
// elegir uno que no llega a la proteína del día.
// Pasarse de proteína (más de un 10 %) o de grasa (más de un 15 %) también pesa: el resto, mejor con hidratos.
function errorComida(ingredientes, obj) {
  const m = macrosComida(ingredientes);
  const dp = (m.p - obj.p) / Math.max(obj.p, 1);
  const prot = dp < 0 ? -1.6 * dp + 4 * Math.max(0, -dp - 0.25) : 0.8 * dp + 2 * Math.max(0, dp - 0.1);
  const grasa = 0.8 * Math.max(0, (m.g - obj.g) / Math.max(obj.g, 1) - 0.15);
  return Math.abs(m.kcal - obj.kcal) / obj.kcal + prot + grasa;
}

/** Datos de un día: si se entrena, su horario y su objetivo. */
/**
 * @param proveedor opcional (fecha) => sesiones del plan HYROX ese día; si existe, manda sobre los días fijos de entreno
 */
export function contextoDia(perfil, objetivos, fecha, proveedor = null, viajes = null) {
  const viaje = (viajes || []).find((v) => fecha >= v.desde && fecha <= v.hasta) || null;
  const sesiones = proveedor ? proveedor(fecha) : null;
  if (sesiones) {
    // Caminar o recuperar no es día de entreno (no hay pre ni post), pero su gasto sí cuenta
    const principal = sesiones.filter((s) => !s.carga && !['recuperacion', 'caminar'].includes(s.tipo)).sort((a, b) => b.duracion - a.duracion)[0];
    const entreno = !!principal;
    const objDia = metaDia(objetivos, sesiones, proveedor.fase?.(fecha) || null);
    const horario = horarioDia(perfil, entreno, principal ? { hora: principal.hora, duracion: principal.duracion, tipo: principal.tipo } : null, { sinRecena: diaEspecial(objDia) });
    return { entreno, horario, objDia, sesiones, viaje };
  }
  const entreno = esDiaEntreno(perfil, fecha);
  const horario = horarioDia(perfil, entreno);
  return { entreno, horario, objDia: objetivosDia(objetivos, entreno), viaje };
}

/**
 * Genera un plan de N días empezando en `inicio` (fecha ISO yyyy-mm-dd).
 * perfil.sobras = true → la comida se cocina para dos días seguidos (táper).
 */
export function generarPlan(perfil, objetivos, { inicio, dias = 7, semilla = Date.now(), proveedor = null, favoritas = [], viajes = null, recientes = [] } = {}) {
  const aleatorio = rng(semilla);
  // Los platos de la semana anterior cuentan como ya usados: la nueva no los repite si hay otros que encajen
  const usos = {};
  for (const id of recientes) usos[id] = (usos[id] || 0) + 1;
  const estilos = {};
  const prefs = preferenciasAlimentos(perfil);

  // Coste medio de cada receta a ración base, para la preferencia de presupuesto
  const costes = Object.fromEntries(RECETAS.map((r) => [r.id, costeComida(r.ingredientes)]));
  const medio = Object.values(costes).reduce((a, b) => a + b, 0) / RECETAS.length;
  const costeRelativo = (r) => (costes[r.id] ?? costeComida(r.ingredientes)) / medio - 1;

  // Cada receta se escala una vez por franja y objetivo
  const escaladas = {};
  const comidaEscalada = (receta, franja, objDia, obj) => {
    const k = `${obj.p}|${obj.c}|${obj.g}|${franja.id}|${franja.etiqueta}|${franja.horaTexto}|${receta.id}|${objDia.carga ? 'carga' : ''}|${objDia.carrera ? 'carrera' : ''}`;
    if (!escaladas[k]) {
      const comida = crearComida(receta, franja, objDia, obj, perfil);
      // Entre dos platos, el que llega por sí solo (sin complemento) sale antes: «otra cena» antes que añadidos
      escaladas[k] = { comida, error: errorComida(comida.ingredientes, obj) + 0.35 * pesoExtras(comida, obj) };
    }
    return escaladas[k];
  };

  const enUso = new Set();
  let atun = 0;
  const semana = new Set();
  const familias = {};
  let largas = 0;
  const resultado = [];
  for (let d = 0; d < dias; d++) {
    const fecha = sumarDias(inicio, d);
    const { entreno, horario, objDia, viaje } = contextoDia(perfil, objetivos, fecha, proveedor, viajes);
    const balance = balanceDia(objDia, horario.franjas);
    const proteinasDia = [];
    let platanosDia = 0;
    const familiasDia = [];
    const comidas = [];
    for (const [idx, franja] of horario.franjas.entries()) {
      const obj = balance.objetivo(idx);
      let receta;
      const anterior = resultado[d - 1]?.comidas.find((c) => c.franja === franja.id);
      if (perfil.sobras && !viaje && franja.tipo === 'comida' && d % 2 === 1 && anterior && !anterior.libre && !recetaPorId[anterior.recetaId]?.fuera) {
        receta = recetaPorId[anterior.recetaId]; // segundo día del táper
      } else {
        const lista = candidatas(perfil, franja, { favoritas, viaje, especial: diaEspecial(objDia) });
        if (lista.length) {
          const errorAjuste = (r) => comidaEscalada(r, franja, objDia, obj).error;
          const ctx = { franja, usos, proteinasDia, perfil, aleatorio, costeRelativo, enUso, errorAjuste, prefs, favoritas: new Set(favoritas), estilos, carga: !!objDia.carga, carrera: !!objDia.carrera, platanosDia, atun, fecha, semana, familias, familiasDia, largas, doble: !!perfil.sobras && !viaje && franja.tipo === 'comida' && d % 2 === 0 && d + 1 < dias };
          receta = lista.map((r) => [r, puntuar(r, ctx)]).sort((a, b) => b[1] - a[1])[0][0];
        }
      }
      if (!receta) continue;
      usos[receta.id] = (usos[receta.id] || 0) + 1;
      if (['comida', 'cena'].includes(franja.tipo)) estilos[estiloDe(receta)] = (estilos[estiloDe(receta)] || 0) + 1;
      if (['comida', 'cena'].includes(franja.tipo) && conAtun(receta)) atun++;
      if (['comida', 'cena'].includes(franja.tipo) && !esLibre(perfil, fecha, franja.id)) {
        const f = familiaPlato(receta);
        semana.add(receta.id);
        familias[f] = (familias[f] || 0) + 1;
        familiasDia.push(f);
        if (franja.tipo === 'cena' && receta.tiempo > 20) largas++;
      }
      const prot = proteinaPrincipal(receta);
      if (prot) proteinasDia.push(prot);
      for (const i of receta.ingredientes) enUso.add(i.a);
      const comida = structuredClone(comidaEscalada(receta, franja, objDia, obj).comida);
      balance.anotar(idx, comida.ingredientes);
      if (comida.ingredientes.some((i) => i.a === 'platano')) platanosDia++;
      if (esLibre(perfil, fecha, franja.id)) comida.libre = true;
      comidas.push(comida);
    }
    resultado.push({ fecha, entreno, sesion: horario.entreno, consejos: horario.consejos, objetivo: objDia, comidas, ...(viaje ? { viaje: { comida: viaje.comida || [] } } : {}), ...(diaEspecial(objDia) ? { reglasCarrera: REGLAS_CARRERA } : {}) });
  }
  return { version: 2, creado: new Date().toISOString(), inicio, semilla, comidasDia: perfil.comidas, dias: resultado };
}

/** Franja y macros objetivo de una comida concreta del plan. */
export function objetivoComida(plan, diaIdx, franjaId, perfil, objetivos, proveedor = null) {
  const dia = plan?.dias[diaIdx];
  if (!dia) return null;
  const { franja, objDia } = franjaDelDia(perfil, objetivos, dia, franjaId, proveedor);
  return franja ? { franja, obj: objetivoFranja(objDia, franja) } : null;
}

function franjaDelDia(perfil, objetivos, dia, franjaId, proveedor, viajes = null) {
  const ctx = contextoDia(perfil, objetivos, dia.fecha, proveedor, viajes);
  return { ...ctx, franja: ctx.horario.franjas.find((f) => f.id === franjaId) };
}

/** Alternativas para sustituir una comida concreta del plan, ordenadas por encaje. */
export function alternativas(plan, diaIdx, franjaId, perfil, objetivos, proveedor = null, favoritas = [], viajes = null) {
  const dia = plan.dias[diaIdx];
  const { franja, objDia, viaje } = franjaDelDia(perfil, objetivos, dia, franjaId, proveedor, viajes);
  if (!franja) return [];
  const actual = dia.comidas.find((c) => c.franja === franjaId)?.recetaId;
  const usos = {};
  for (const d of plan.dias) for (const c of d.comidas) usos[c.recetaId] = (usos[c.recetaId] || 0) + 1;
  const obj = objetivoFranja(objDia, franja);
  return candidatas(perfil, franja, { favoritas, viaje, especial: diaEspecial(objDia) })
    .filter((r) => r.id !== actual)
    .map((r) => {
      const comida = crearComida(r, franja, objDia, obj, perfil);
      const m = macrosComida(comida.ingredientes);
      const desvio = Math.abs(m.kcal - obj.kcal) / obj.kcal + Math.abs(m.p - obj.p) / Math.max(obj.p, 1) + 0.3 * pesoExtras(comida, obj);
      const especial = diaEspecial(objDia);
      const pre = franja.etiqueta === 'pre' ? Math.max(0, grasaRelativa(r, especial).grasa - 0.25) : 0;
      const enCasa = r.ingredientes.filter((i) => DESPENSA.has(i.a) && !ALIMENTOS[i.a]?.despensa).map((i) => i.a);
      // En la carga de hidratos, las legumbres al final de la lista; en la carga y la carrera, también el lácteo y la fibra
      const legumbre = objDia.carga && conLegumbre(r) ? 1 : 0;
      const { fibra, lacteo } = grasaRelativa(r, especial);
      const ligero = especial ? (lacteo ? 0.6 : 0) + Math.max(0, fibra - 4) * 0.05 : 0;
      return { comida, macros: m, usos: usos[r.id] || 0, enCasa, orden: desvio + (usos[r.id] || 0) * 0.15 + pre - enCasa.length * 0.08 + legumbre + ligero };
    })
    .sort((a, b) => a.orden - b.orden);
}

/** La comida de una franja del plan hecha con un plato concreto, a la medida de ese día. */
export function comidaConReceta(plan, diaIdx, franjaId, receta, perfil, objetivos, proveedor = null) {
  const dia = plan?.dias[diaIdx];
  if (!dia || !receta) return null;
  const { franja, objDia } = franjaDelDia(perfil, objetivos, dia, franjaId, proveedor);
  return franja ? crearComida(receta, franja, objDia, objetivoFranja(objDia, franja), perfil) : null;
}

/** Para comer fuera en esa comida: el plato de restaurante que mejor encaja con tu día (null si para esa franja no hay). */
export function opcionFuera(plan, diaIdx, franjaId, perfil, objetivos, proveedor = null) {
  const dia = plan?.dias[diaIdx];
  if (!dia) return null;
  const fuera = [{ desde: dia.fecha, hasta: dia.fecha, comida: ['fuera'] }];
  return alternativas(plan, diaIdx, franjaId, perfil, objetivos, proveedor, [], fuera).find((o) => recetaPorId[o.comida.recetaId]?.fuera)?.comida || null;
}

/** ¿Es una de tus comidas libres (perfil.comidasLibres: [{ fecha, franja }])? Sin menú, ni cuentas, ni compra. */
const esLibre = (perfil, fecha, franja) => !!perfil?.comidasLibres?.some((x) => x.fecha === fecha && x.franja === franja);

export function sustituir(plan, diaIdx, franjaId, comida) {
  const dia = plan.dias[diaIdx];
  // Si cambias una comida libre por un plato, ese plato manda (no vuelve a quedar libre al recalcular)
  dia.comidas = dia.comidas.map((c) => (c.franja === franjaId ? { ...comida, ...(c.libre || c.conPlato ? { conPlato: true } : {}) } : c));
}

/** Añade las comidas que falten en el plan (p. ej. un desayuno que no se pudo elegir). Devuelve cuántas. */
export function completarPlan(plan, perfil, objetivos, proveedor = null, favoritas = [], viajes = null) {
  let n = 0;
  plan.dias.forEach((dia, i) => {
    const { horario, objDia, viaje } = contextoDia(perfil, objetivos, dia.fecha, proveedor, viajes);
    for (const franja of horario.franjas) {
      if (dia.comidas.some((c) => c.franja === franja.id)) continue;
      const lista = candidatas(perfil, franja, { favoritas, viaje, especial: diaEspecial(objDia) });
      if (!lista.length) continue;
      const receta = lista[(i * 7 + franja.id.length) % lista.length];
      dia.comidas.push(crearComida(receta, franja, objDia, undefined, perfil));
      n++;
    }
    dia.comidas.sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
  });
  return n;
}

/** Recalcula horario y cantidades de todo el plan (mismas recetas) tras cambiar el perfil. */
export function reescalarPlan(plan, perfil, objetivos, proveedor = null, desde = hoyISO()) {
  for (const dia of plan.dias) {
    if (dia.fecha < desde) continue; // los días pasados (y hoy, si se pide desde mañana) se quedan como fueron
    // Un día «fijado» (p. ej. hoy, al apuntar un peso nuevo) sigue con el peso con el que se planificó
    const p = dia.perfilFijo ? { ...perfil, ...dia.perfilFijo } : perfil;
    const ctx = contextoDia(p, dia.perfilFijo ? calcularObjetivos(p) : objetivos, dia.fecha, proveedor);
    const { entreno, horario } = ctx;
    // Día libre (perfil.diaLibre): los días de antes ahorran kcal y esa comida tiene el margen extra
    const libre = diaLibreActivo(perfil.diaLibre, dia.fecha);
    const objDia = libre?.ahorro ? cambiarKcal(ctx.objDia, -libre.ahorro) : ctx.objDia;
    dia.entreno = entreno;
    dia.objetivo = libre?.extra ? cambiarKcal(objDia, libre.extra) : objDia;
    dia.ahorro = libre?.ahorro || 0;
    dia.libre = libre?.extra ? { franja: libre.franja, extra: libre.extra } : null;
    dia.sesion = horario.entreno;
    dia.consejos = horario.consejos;
    // Mismo reparto que al generar: en orden del día, compensando lo que va quedando
    const balance = balanceDia(objDia, horario.franjas);
    const porFranja = Object.fromEntries(dia.comidas.map((c) => [c.franja, c]));
    dia.comidas = horario.franjas
      .map((franja, idx) => {
        const receta = recetaPorId[porFranja[franja.id]?.recetaId];
        if (!receta) return null;
        const comida = crearComida(receta, franja, objDia, balance.objetivo(idx), p);
        balance.anotar(idx, comida.ingredientes);
        // Si esa comida es fuera, se recuerda el plato de casa para poder volver a él
        if (porFranja[franja.id].conPlato) comida.conPlato = true;
        else if (esLibre(perfil, dia.fecha, franja.id)) comida.libre = true;
        if (porFranja[franja.id].enCasa) comida.enCasa = porFranja[franja.id].enCasa;
        if (dia.libre?.franja === franja.id) {
          // La comida libre: el plato de base más el margen ahorrado (no va a la compra; comes lo que quieras)
          const m = macrosComida(comida.ingredientes);
          const meta = { p: m.p, c: m.c + (dia.libre.extra * 0.55) / 4, g: m.g + (dia.libre.extra * 0.45) / 9 };
          meta.kcal = meta.p * 4 + meta.c * 4 + meta.g * 9;
          // Es un hueco, no una receta que cocinar: se escala sin los límites normales para que cuadre el margen
          comida.ingredientes = escalarReceta(receta, meta, { P: [0.5, 6], C: [0.3, 8], G: [0.4, 8] }, { libre: true }).ingredientes;
          comida.libre = dia.libre.extra;
        }
        return comida;
      })
      .filter(Boolean);
  }
}

/** ¿Este día ahorra kcal o es el día libre? { ahorro } o { extra, franja } (null si no le toca). */
export function diaLibreActivo(dl, fecha) {
  if (!dl?.fecha || !dl.ahorro) return null;
  const dias = diasAhorro(dl);
  if (fecha === dl.fecha) return { extra: dl.ahorro * dias.length, franja: dl.franja || 'cena' };
  if (dias.includes(fecha)) return { ahorro: dl.ahorro };
  return null;
}
/** Días que ahorran: desde el día siguiente a crearlo hasta la víspera del día libre (máx. 6). */
export function diasAhorro(dl) {
  const lista = [];
  for (let f = dl.desde; f < dl.fecha && lista.length < 6; f = sumarDias(f, 1)) lista.push(f);
  return lista;
}
function cambiarKcal(obj, kcal) {
  return { ...obj, kcal: obj.kcal + kcal, hidratos: Math.max(0, Math.round(obj.hidratos + (kcal * 0.55) / 4)), grasa: Math.max(0, Math.round(obj.grasa + (kcal * 0.45) / 9)) };
}

export function sumarDias(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  const f = new Date(Date.UTC(y, m - 1, d + n));
  return f.toISOString().slice(0, 10);
}

export function hoyISO() {
  const f = new Date();
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
}
