// Acciones de alto nivel sobre el estado (marcar comidas, saltar, cambiar platos, crear menús).
import { VERSION_NUEVA } from '../data/recetas-carta.js';
import { get } from 'svelte/store';
import { estado, actualizar, registroDePlan, borrarRegistro, anotarDiario, horaActual } from '../stores/estado.js';
import { avisar, celebrar } from '../stores/ui.js';
import { calcularObjetivos, alimentoPermitido, alimento } from './nutricion.js';
const alimentoBruto = (id) => { try { return alimento(id).rendimiento || 1; } catch { return 1; } };
import { generarPlan, sustituir, reescalarPlan, completarPlan, alternativas, hoyISO, sumarDias, opcionFuera, comidaConReceta, recetaPorId, contextoDia, diaEspecial, REGLAS_CARRERA } from './planificador.js';
import { estadoDia } from './dia.js';
import { crearRegistro } from './registro.js';
import { proveedorDe, planDe } from './hyrox/index.js';
import { copiaSesion } from './hyrox/sesiones.js';
import { reajustarSemana } from './hyrox/temporada.js';
import { gastoReal, ajusteGasto } from './gasto.js';
import { marcasDeTests, testPorId } from './hyrox/tests.js';
import { mmss } from './hyrox/ritmos.js';
import { grasaReferencia } from './cuerpo.js';
import { num } from './formato.js';
import { resumenRevision } from './revision.js';
import { lunesDe, paraProbar } from './probar.js';

export const objetivosActuales = () => calcularObjetivos(get(estado).perfil);
export const viajesDe = (x) => x?.agenda?.viajes || [];

/** Borra un registro del día con opción de deshacer (vuelve a su sitio en la lista). */
export function quitarRegistro(fecha, id, texto) {
  const lista = get(estado).registros[fecha] || [];
  const pos = lista.findIndex((r) => r.id === id);
  if (pos === -1) return;
  const registro = lista[pos];
  borrarRegistro(fecha, id);
  avisar(texto || `Borrado: ${registro.nombre}`, '🗑️', () => {
    actualizar((x) => {
      const dia = (x.registros[fecha] ||= []);
      if (!dia.some((r) => r.id === id)) dia.splice(Math.min(pos, dia.length), 0, registro);
    });
  });
}

export function marcarHecha(fecha, comida) {
  const e = get(estado);
  const ya = (e.registros[fecha] || []).find((r) => r.tipo === 'plan' && r.franja === comida.franja);
  if (ya) {
    quitarRegistro(fecha, ya.id, 'Comida desmarcada');
    return;
  }
  actualizar((x) => {
    delete x.saltadas[`${fecha}|${comida.franja}`];
    (x.registros[fecha] ||= []).push(registroDePlan(comida, fecha, comida.ingredientes));
  });
  if (!comida.libre) consumirDespensa(comida.ingredientes);
  // ¿Día completo? pequeña celebración
  const d = estadoDia(get(estado), objetivosActuales(), fecha);
  if (d.comidas.length && d.comidas.every((c) => c.situacion !== 'pendiente')) {
    celebrar();
    avisar('¡Día completado!', '🎉');
  }
}

/**
 * Te saltas una comida pero te tomas un batido de proteína (whey) en su lugar: se apunta en esa
 * comida y deja de contar como saltada, así no pierdes la proteína del día.
 */
export function tomarBatido(fecha, franja, gramos = 30) {
  const r = crearRegistro({ item: { tipo: 'alimento', id: 'proteina_whey' }, cantidad: gramos, fecha, franja });
  r.nombre = 'Batido de proteína';
  actualizar((x) => {
    delete x.saltadas[`${fecha}|${franja}`];
    (x.registros[fecha] ||= []).push(r);
  });
  avisar(`Batido apuntado · ${Math.round(r.macros.p)} g de proteína`, '🥤');
}

/** Una comida que sobraba hoy (cambio a descanso…): tomarla igualmente. */
export function mantenerComida(fecha, franja) {
  actualizar((x) => { x.mantener ||= {}; x.mantener[`${fecha}|${franja}`] = true; });
}

/** Marca o desmarca un suplemento como tomado ese día (creatina, vitamina…). */
export function alternarToma(fecha, id) {
  actualizar((x) => {
    const dia = ((x.tomas ||= {})[fecha] ||= {});
    if (dia[id]) delete dia[id];
    else dia[id] = true;
  });
}

export function alternarSaltada(fecha, franja) {
  actualizar((x) => {
    const k = `${fecha}|${franja}`;
    if (x.saltadas[k]) delete x.saltadas[k];
    else x.saltadas[k] = true;
  });
}

/**
 * Menú nuevo. Hoy y los días pasados se quedan como estaban (el plan del día no cambia por sorpresa);
 * solo se cambia una comida de hoy, aún sin hacer, si ahora lleva algo que ya no puedes o no quieres comer.
 */
export function crearPlan(inicio = hoyISO()) {
  actualizar((x) => {
    const hoy = hoyISO();
    const objetivos = calcularObjetivos(x.perfil);
    const prov = proveedorDe(x);
    const previos = x.plan?.dias || [];
    // Los platos de los últimos 7 días, para que la semana nueva no los repita
    const recientes = previos.filter((d) => d.fecha < inicio).slice(-7).flatMap((d) => d.comidas.map((c) => c.recetaId));
    const nuevo = generarPlan(x.perfil, objetivos, { inicio, semilla: Math.floor(Math.random() * 1e9), proveedor: prov, favoritas: x.favoritas || [], viajes: viajesDe(x), recientes });
    nuevo.dias = nuevo.dias.map((d) => (d.fecha <= hoy && previos.find((v) => v.fecha === d.fecha)) || d);
    const i = nuevo.dias.findIndex((d) => d.fecha === hoy);
    if (i >= 0 && previos.some((v) => v.fecha === hoy)) {
      const hechas = new Set((x.registros[hoy] || []).filter((r) => r.tipo === 'plan').map((r) => r.franja));
      for (const c of [...nuevo.dias[i].comidas]) {
        if (c.libre || hechas.has(c.franja) || c.ingredientes.every((ing) => alimentoPermitido(ing.a, x.perfil))) continue;
        const alt = alternativas(nuevo, i, c.franja, x.perfil, objetivos, prov, x.favoritas || [], viajesDe(x))[0];
        if (alt) sustituir(nuevo, i, c.franja, alt.comida);
      }
    }
    // La compra marcada solo se reinicia al empezar semana (si el menú anterior ya terminó)
    if (!previos.length || previos[previos.length - 1].fecha < hoy) x.compra.marcados = {};
    x.plan = nuevo;
    x.compra.envases = {};
  });
}

/**
 * No vas a comprar un alimento: sale de la lista y las comidas que quedan por hacer y lo usan
 * se cambian por otras que cuadren igual tus macros. Devuelve cuántas comidas han cambiado.
 */
export function quitarDeCompra(id) {
  const e = get(estado);
  if (!e.plan) return 0;
  const { plan, n } = sinAlimentos(e, [id]);
  actualizar((x) => {
    x.plan = plan;
    x.compra.quitados = { ...(x.compra.quitados || {}), [id]: true };
  });
  return n;
}

/** El menú desde hoy sin esos alimentos: lo que quede por comer y los lleve se cambia por algo con los mismos macros. */
function sinAlimentos(e, ids, hoy = hoyISO()) {
  const fuera = [...(e.perfil.noMeGusta || []), ...Object.keys(e.compra?.quitados || {}), ...ids];
  const perfil = { ...e.perfil, noMeGusta: fuera };
  const objetivos = calcularObjetivos(e.perfil);
  const prov = proveedorDe(e);
  const copia = structuredClone(e.plan);
  let n = 0;
  copia.dias.forEach((d, i) => {
    if (d.fecha < hoy) return;
    for (const c of [...d.comidas]) {
      if (c.libre || !c.ingredientes.some((x) => ids.includes(x.a))) continue; // una comida libre sigue libre: no hay plato que cambiar
      if ((e.registros[d.fecha] || []).some((r) => r.tipo === 'plan' && r.franja === c.franja)) continue; // ya la comiste
      const alt = alternativas(copia, i, c.franja, perfil, objetivos, prov, e.favoritas || [], viajesDe(e))
        .find((x) => !x.comida.ingredientes.some((y) => fuera.includes(y.a)));
      if (alt) { sustituir(copia, i, c.franja, alt.comida); n++; }
    }
  });
  return { plan: copia, n };
}

// Lentejas y garbanzos le dan gases a Sergio: fuera de sus menús desde el 19-nov (nota del buzón). El hummus sí le
// sienta bien y se queda. Van a «No me gusta» de Tu perfil, donde se pueden volver a poner. Una sola vez
const LEGUMBRES_FUERA = ['lentejas', 'garbanzos'];
export function legumbres2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.legumbres2026) return;
  const cambio = e.plan ? sinAlimentos(e, LEGUMBRES_FUERA) : null;
  actualizar((x) => {
    x.perfil = { ...x.perfil, noMeGusta: [...new Set([...(x.perfil.noMeGusta || []), ...LEGUMBRES_FUERA])] };
    if (cambio) x.plan = cambio.plan;
    x.migraciones = { ...x.migraciones, legumbres2026: true };
  });
}

/** Vuelve a poner en la lista algo que habías quitado (el menú no se toca). */
export function devolverACompra(id) {
  actualizar((x) => { if (x.compra.quitados) delete x.compra.quitados[id]; });
}

/** Cuántos envases vas a coger de verdad (null = los que pide el menú). */
export function cambiarEnvases(id, n) {
  actualizar((x) => {
    x.compra.envases ||= {};
    if (n == null) delete x.compra.envases[id];
    else x.compra.envases[id] = Math.max(0, n);
  });
}

/** Algo que quieres comprar aunque no esté en el menú. */
export function añadirACompra(id, delta = 1) {
  actualizar((x) => {
    x.compra.extra ||= {};
    x.compra.extra[id] = (x.compra.extra[id] || 0) + delta;
    if (x.compra.extra[id] <= 0) delete x.compra.extra[id];
  });
}
export function quitarExtra(id) {
  actualizar((x) => { if (x.compra.extra) delete x.compra.extra[id]; });
}

/** Guarda o quita una comida (receta o montada) de tus favoritas. Devuelve si queda guardada. */
export function alternarFavorita(id) {
  let guardada = false;
  actualizar((x) => {
    const lista = x.favoritas || [];
    guardada = !lista.includes(id);
    x.favoritas = guardada ? [...lista, id] : lista.filter((f) => f !== id);
  });
  return guardada;
}

/**
 * Valoras un plato al comerlo. Me gusta: entra en tus favoritas y sale más a menudo. No me gusta:
 * deja de salir (perfil.recetasNo) y se cambia desde mañana por otra comida que cuadre igual.
 * Tocar otra vez la misma valoración la deshace.
 */
export function valorarPlato(id, v) {
  const e = get(estado);
  const quitar = v === 1 ? (e.favoritas || []).includes(id) : (e.perfil.recetasNo || []).includes(id);
  actualizar((x) => {
    x.favoritas = (x.favoritas || []).filter((f) => f !== id);
    x.perfil.recetasNo = (x.perfil.recetasNo || []).filter((f) => f !== id);
    if (!quitar) (v === 1 ? x.favoritas : x.perfil.recetasNo).push(id);
  });
  if (quitar) return;
  if (v === 1) { avisar('Apuntado: te lo pondré más a menudo', '👍'); return; }
  const n = cambiarProximas(id);
  avisar(n ? `No volverá a salir: cambiado en ${n} ${n === 1 ? 'comida' : 'comidas'} de esta semana` : 'No volverá a salir en tus menús', '👎');
}

/** Cambia por otra cada vez que ese plato sale en el menú a partir de mañana. Devuelve cuántas. */
function cambiarProximas(id) {
  const e = get(estado);
  if (!e.plan) return 0;
  const hoy = hoyISO();
  const objetivos = calcularObjetivos(e.perfil);
  const prov = proveedorDe(e);
  const copia = structuredClone(e.plan);
  let n = 0;
  copia.dias.forEach((d, i) => {
    if (d.fecha <= hoy) return;
    for (const c of [...d.comidas]) {
      if (c.libre || c.recetaId !== id) continue;
      const alt = alternativas(copia, i, c.franja, e.perfil, objetivos, prov, e.favoritas || [], viajesDe(e)).find((x) => x.comida.recetaId !== id);
      if (alt) { sustituir(copia, i, c.franja, alt.comida); n++; }
    }
  });
  if (n) actualizar((x) => { x.plan = copia; });
  return n;
}

export function sustituirComida(diaIdx, franja, comida) {
  actualizar((x) => sustituir(x.plan, diaIdx, franja, comida));
}

/**
 * Esa comida la haces fuera: pasa a un plato de restaurante a la medida de tu día (no va a la compra ni al
 * batch) y se recuerda el de casa por si al final no sales. Devuelve false si para esa franja no hay opción.
 */
export function comerFuera(diaIdx, franja) {
  const e = get(estado);
  const actual = e.plan?.dias[diaIdx]?.comidas.find((c) => c.franja === franja);
  const fuera = actual && !recetaPorId[actual.recetaId]?.fuera ? opcionFuera(e.plan, diaIdx, franja, e.perfil, objetivosActuales(), proveedorDe(e)) : null;
  if (!fuera) return false;
  actualizar((x) => sustituir(x.plan, diaIdx, franja, { ...fuera, hora: actual.hora, etiqueta: actual.etiqueta, enCasa: actual.recetaId }));
  return true;
}

/** Al final comes en casa: vuelve el plato que tenías, con las cantidades de ese día. */
export function volverACasa(diaIdx, franja) {
  const e = get(estado);
  const actual = e.plan?.dias[diaIdx]?.comidas.find((c) => c.franja === franja);
  const comida = actual?.enCasa ? comidaConReceta(e.plan, diaIdx, franja, recetaPorId[actual.enCasa], e.perfil, objetivosActuales(), proveedorDe(e)) : null;
  if (!comida) return false;
  actualizar((x) => sustituir(x.plan, diaIdx, franja, { ...comida, hora: actual.hora, etiqueta: actual.etiqueta }));
  return true;
}

/** Pone un plato concreto en una comida del menú (p. ej. uno de «Para probar»), con las cantidades de ese día. */
export function ponerEnMenu(diaIdx, franja, recetaId) {
  const e = get(estado);
  const actual = e.plan?.dias[diaIdx]?.comidas.find((c) => c.franja === franja);
  const comida = actual ? comidaConReceta(e.plan, diaIdx, franja, recetaPorId[recetaId], e.perfil, objetivosActuales(), proveedorDe(e)) : null;
  if (!comida) return false;
  actualizar((x) => sustituir(x.plan, diaIdx, franja, { ...comida, hora: actual.hora, etiqueta: actual.etiqueta }));
  return true;
}

/** Un plato de «Para probar» a tu menú: se pone en esa comida y queda marcado en la lista de la semana. */
export function probarEnMenu(diaIdx, franja, recetaId, hoy = hoyISO()) {
  // La lista de la semana se guarda antes de tocar el menú: así no cambia al quitar el plato que había
  const lista = paraProbar(get(estado), hoy).map((x) => x.receta.id);
  if (!ponerEnMenu(diaIdx, franja, recetaId)) return false;
  const fecha = get(estado).plan.dias[diaIdx].fecha;
  const lunes = lunesDe(hoy);
  actualizar((x) => {
    const antes = x.probar?.lunes === lunes ? x.probar : null;
    x.probar = { lunes, lista: antes?.lista?.length ? antes.lista : lista, puestas: { ...(antes?.puestas || {}), [recetaId]: { fecha, franja } } };
  });
  return true;
}

/**
 * Rutina de suelo pélvico: empieza hoy (fase «Aprender») y sale cada noche en Tu día. Por las hemorroides, tus
 * próximos menús llevan algo más de fibra (condición «hemorroides»).
 */
export function activarSuelo() {
  actualizar((x) => {
    x.perfil.sueloPelvico = { inicio: hoyISO() };
    x.perfil.condiciones = [...new Set([...(x.perfil.condiciones || []), 'hemorroides'])];
    x.propuestasVistas = { ...(x.propuestasVistas || {}), 'suelo-pelvico': true };
  });
  anotarDiario('suelo', 'Rutina de suelo pélvico', '5 minutos cada noche, por fases, y algo más de fibra en tus menús.');
}
/** Dejar la rutina (la fibra del menú sigue mientras tengas la condición en tu perfil). */
export function desactivarSuelo() {
  actualizar((x) => { delete x.perfil.sueloPelvico; });
}

/** Lo que llevas preparado del batch de un día (se guarda para que no se pierda al cerrar la hoja). */
export function marcarPreparado(desde, titulo) {
  actualizar((x) => {
    const p = x.preparar?.desde === desde ? x.preparar : { desde, hechas: {} };
    x.preparar = { ...p, hechas: { ...p.hechas, [titulo]: !p.hechas[titulo] } };
  });
}
/** «Hoy no»: la tarjeta de preparar desaparece hasta el próximo día de preparar. */
export function ocultarPreparar(desde) {
  actualizar((x) => { x.preparar = { ...(x.preparar?.desde === desde ? x.preparar : { desde, hechas: {} }), oculto: true }; });
}

/** Cambia si un día entrenas o descansas (null = lo que diga el plan) y recalcula la comida. */
export function marcarEntrenoDia(fecha, valor) {
  actualizar((x) => {
    x.entrenoDia ||= {};
    if (valor) x.entrenoDia[fecha] = valor;
    else delete x.entrenoDia[fecha];
    // Se olvidan los cambios de días ya pasados de hace más de dos semanas
    const limite = sumarDias(hoyISO(), -14);
    for (const f of Object.keys(x.entrenoDia)) if (f < limite) delete x.entrenoDia[f];
  });
  reajustarPlan();
}

/**
 * Una vez por semana: calcula tu gasto real con lo que comes y la tendencia del peso, y ajusta las kcal.
 * Hoy se queda como estaba (las cantidades nuevas, desde mañana). Devuelve la estimación.
 */
/**
 * Gasto real con tus datos (una vez por semana). Solo lo calcula y lo guarda: desde el 11-nov-2026 el ajuste de
 * kcal lo decides en el repaso del domingo (aplicar: true lo aplica directamente, como antes).
 */
export function revisarGasto(forzar = false, { aplicar = false } = {}) {
  const e = get(estado);
  if (!e.perfil) return null;
  const hoy = hoyISO();
  if (!forzar && e.gasto?.fecha && sumarDias(e.gasto.fecha, 7) > hoy) return e.gasto;
  const objetivos = calcularObjetivos({ ...e.perfil, ajusteGasto: 0 });
  const est = gastoReal(e, objetivos, hoy);
  const antes = e.perfil.ajusteGasto || 0;
  const sugerido = ajusteGasto(est, objetivos, antes);
  const nuevo = aplicar ? sugerido : antes;
  const registro = { fecha: hoy, ...est, formula: objetivos.get, ajuste: nuevo, sugerido };
  actualizar((x) => {
    x.gasto = registro;
    x.gastoHistorial = [...(x.gastoHistorial || []).filter((g) => g.fecha !== hoy), registro].slice(-26);
    if (nuevo !== antes) {
      const dHoy = x.plan?.dias.find((d) => d.fecha === hoy);
      if (dHoy && !('ajusteGasto' in (dHoy.perfilFijo || {}))) dHoy.perfilFijo = { ...(dHoy.perfilFijo || {}), ajusteGasto: antes };
      x.perfil.ajusteGasto = nuevo;
    }
  });
  if (nuevo !== antes) {
    reajustarPlan();
    avisar(`Tu gasto real es ~${est.tdee} kcal: desde mañana ${nuevo > antes ? 'subo' : 'bajo'} ${Math.abs(nuevo - antes)} kcal`, '📈');
    anotarDiario('gasto', `${nuevo > antes ? 'Subo' : 'Bajo'} ${Math.abs(nuevo - antes)} kcal al día`, `Con tus comidas y tu peso de las últimas semanas, gastas unas ${est.tdee} kcal (la fórmula decía ${objetivos.get}).`);
  }
  return registro;
}

/**
 * Día libre: ahorras `ahorro` kcal al día desde mañana hasta la víspera y esa comida (cena por defecto)
 * tiene todo ese margen. Hoy no cambia.
 */
export function guardarDiaLibre({ fecha, franja = 'cena', ahorro }) {
  const desde = sumarDias(hoyISO(), 1);
  actualizar((x) => { x.perfil.diaLibre = { fecha, franja, ahorro, desde }; });
  reajustarPlan(desde);
  anotarDiario('libre', `Día libre el ${fecha.slice(8)}/${fecha.slice(5, 7)}`, `Ahorras ${ahorro} kcal al día hasta la víspera para tener margen en esa ${franja}.`);
}
export function quitarDiaLibre() {
  actualizar((x) => { delete x.perfil.diaLibre; });
  reajustarPlan(sumarDias(hoyISO(), 1));
  anotarDiario('libre', 'Día libre quitado', 'El menú vuelve a lo normal desde mañana.');
}

/**
 * Cómo llegas hoy al entreno (sueño, agujetas, energía: 0-2 cada uno). Con 4 o más, la sesión va tal cual;
 * con 2-3, más suave; con 0-1, de mantenimiento. Devuelve el nivel.
 */
export function guardarForma(fecha, datos) {
  const total = (datos.sueno ?? 1) + (datos.agujetas ?? 1) + (datos.energia ?? 1);
  const nivel = total >= 4 ? 'bien' : total >= 2 ? 'suave' : 'muy-suave';
  actualizar((x) => {
    if (!x.hyrox) return;
    x.hyrox.forma = { ...(x.hyrox.forma || {}), [fecha]: { ...datos, nivel } };
  });
  if (nivel !== 'bien') anotarDiario('forma', nivel === 'suave' ? 'Sesión de hoy más suave' : 'Sesión de hoy de mantenimiento', `Me dijiste que llegabas ${nivel === 'suave' ? 'algo tocado' : 'fundido'} (sueño, agujetas y energía): menos volumen y algo menos de peso.`);
  return nivel;
}
export function borrarForma(fecha) {
  actualizar((x) => { if (x.hyrox?.forma) delete x.hyrox.forma[fecha]; });
}

// ── Despensa: lo cogido en la compra entra; lo que comes del menú sale ─────────

/** Suma (o resta) gramos de un alimento en tu despensa. */
export function ajustarDespensa(id, gramos) {
  actualizar((x) => {
    x.despensa ||= {};
    const g = Math.round((x.despensa[id]?.g || 0) + gramos);
    if (g <= 0) delete x.despensa[id];
    else x.despensa[id] = { g, fecha: gramos > 0 ? hoyISO() : x.despensa[id]?.fecha || hoyISO() };
  });
}
/** Lo que te comes sale de la despensa (en crudo, tal como se compra). */
export function consumirDespensa(ingredientes) {
  actualizar((x) => {
    for (const i of ingredientes || []) {
      const d = x.despensa?.[i.a];
      if (!d) continue;
      const g = d.g - i.g / (alimentoBruto(i.a) || 1);
      if (g <= 5) delete x.despensa[i.a];
      else d.g = Math.round(g);
    }
  });
}
export function quitarDeDespensa(id) {
  actualizar((x) => { if (x.despensa) delete x.despensa[id]; });
}

/**
 * Apunta un test (5 km, SkiErg, remo o una estación). Si es de los que marcan los ritmos, tus ritmos de
 * entreno y el predictor se actualizan con él.
 */
export function guardarTest(fecha, id, seg) {
  const antes = get(estado).tests?.filter((t) => t.id === id).sort((a, b) => a.fecha.localeCompare(b.fecha)).at(-1);
  actualizar((x) => {
    x.tests = [...(x.tests || []).filter((t) => !(t.fecha === fecha && t.id === id)), { fecha, id, seg }];
    if (x.hyrox?.config) x.hyrox.config = { ...x.hyrox.config, marcas: { ...(x.hyrox.config.marcas || {}), ...marcasDeTests(x.tests) } };
  });
  const dif = antes ? seg - antes.seg : null;
  anotarDiario(`test-${id}`, `Test de ${testPorId[id]?.corto || id}: ${mmss(seg)}`, dif == null ? 'Primera marca: a partir de aquí verás si mejoras.' : `${dif < 0 ? 'Mejoras' : 'Empeoras'} ${mmss(Math.abs(dif))} respecto al ${antes.fecha.slice(8)}/${antes.fecha.slice(5, 7)}.${['5k', 'ski1000', 'row1000'].includes(id) ? ' Tus ritmos de entreno se ajustan a esta marca.' : ''}`);
  reajustarPlan();
  return dif;
}
export function borrarTest(fecha, id) {
  actualizar((x) => {
    x.tests = (x.tests || []).filter((t) => !(t.fecha === fecha && t.id === id));
    if (x.hyrox?.config) x.hyrox.config = { ...x.hyrox.config, marcas: { ...(x.hyrox.config.marcas || {}), ...marcasDeTests(x.tests) } };
  });
}

/**
 * Apunta un peso (y lo que quieras de la báscula). Hoy se queda con el peso con el que se planificó: si cambian
 * tus kcal, las cantidades nuevas van desde mañana y queda en el diario del coach. Devuelve el texto del aviso.
 */
export function guardarPeso(fecha, p, extra = {}) {
  const hoy = hoyISO();
  const antes = get(estado).perfil;
  const kcalAntes = calcularObjetivos(antes).kcal;
  actualizar((e) => {
    const dHoy = e.plan?.dias.find((d) => d.fecha === hoy);
    if (dHoy && !('peso' in (dHoy.perfilFijo || {}))) dHoy.perfilFijo = { ...(dHoy.perfilFijo || {}), peso: antes.peso, grasa: antes.grasa ?? null };
    e.pesos = e.pesos.filter((x) => x.fecha !== fecha).concat([{ fecha, peso: p, ...extra }]);
    e.perfil.peso = [...e.pesos].sort((a, b) => a.fecha.localeCompare(b.fecha)).at(-1).peso;
    const g = grasaReferencia(e.pesos, hoy);
    if (g) e.perfil.grasa = g;
  });
  revisarGasto();
  const ahora = get(estado).perfil;
  const kcalAhora = calcularObjetivos(ahora).kcal;
  const salto = Math.abs(ahora.peso - antes.peso);
  if (Math.abs(kcalAhora - kcalAntes) < 30 && salto < 2) return 'Peso guardado';
  reajustarPlan();
  anotarDiario('peso', `Tu plan pasa de ${kcalAntes} a ${kcalAhora} kcal`, salto >= 2 ? `Tu peso real (${num(ahora.peso, 1)} kg) era ${num(salto, 1)} kg distinto del que tenía.` : `Con tu peso${extra.grasa ? ' y tu grasa' : ''} de hoy (${num(p, 1)} kg${extra.grasa ? `, ${num(extra.grasa, 1)} %` : ''}).`);
  return salto >= 2 ? `Tu peso real difiere ${num(salto, 1)} kg del que tenía: cantidades nuevas desde mañana` : `Guardado: tu plan pasa a ${kcalAhora} kcal desde mañana`;
}

/** Revisión del mes: empezar (o seguir la que está a medias) y terminar. */
export function empezarRevision() {
  actualizar((x) => { x.revision ||= { inicio: hoyISO() }; x.revisionPospuesta = null; });
}
export function posponerRevision() {
  actualizar((x) => { x.revisionPospuesta = hoyISO(); });
}
export function terminarRevision() {
  const e = get(estado);
  const inicio = e.revision?.inicio || hoyISO();
  const r = resumenRevision(e, inicio);
  const cambios = r.filas.filter((f) => f.dif != null && f.dif !== 0).map((f) => `${f.nombre.toLowerCase()} ${f.dif > 0 ? '+' : '−'}${f.unidad === 'seg' ? mmss(Math.abs(f.dif)) : `${num(Math.abs(f.dif), f.dec)} ${f.unidad}`}`);
  actualizar((x) => {
    x.revisiones = [...(x.revisiones || []).filter((v) => v.fecha !== hoyISO()), { fecha: hoyISO(), inicio }];
    x.revision = null;
  });
  anotarDiario('revision', 'Revisión del mes hecha', cambios.length ? `${r.titular} Desde la anterior: ${cambios.join(', ')}.` : r.titular);
  return r;
}

/** Rellena las comidas que le falten al menú actual (sin tocar las demás). */
export function completarMenu() {
  const e = get(estado);
  if (!e.plan || !e.perfil) return 0;
  const copia = structuredClone(e.plan);
  const n = completarPlan(copia, e.perfil, calcularObjetivos(e.perfil), proveedorDe(e), e.favoritas || [], viajesDe(e));
  if (n) actualizar((x) => { x.plan = copia; });
  return n;
}

// Ajuste puntual que pidió Sergio por el buzón (10-nov-2026): la HYROX del 11 de noviembre sale a las 11:00.
// Una sola vez: si luego cambias la hora en Tu HYROX, se respeta.
export function horaHyrox2026() {
  const e = get(estado);
  const c = e.hyrox?.config;
  if (!c || c.fechaCarrera !== '2026-11-11' || e.migraciones?.horaHyrox2026) return;
  actualizar((x) => {
    x.hyrox.config.horaCarrera = '11:00';
    x.migraciones = { ...x.migraciones, horaHyrox2026: true };
  });
}

// Lo que pidió Sergio el 15-nov, mientras está de baja: entrenar a las 10:00, sin horario de trabajo (se guarda el
// de antes para recuperarlo) y merienda más contundente (le entra hambre a media tarde). Una sola vez
export function mananas2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.mananas2026) return;
  actualizar((x) => {
    const p = x.perfil;
    x.perfil = { ...p, horaEntreno: '10:00', trabajo: 'no', trabajoAntes: { trabajo: p.trabajo, inicio: p.trabajoInicio, fin: p.trabajoFin }, hambreTarde: true };
    if (x.hyrox?.config) x.hyrox.config = { ...x.hyrox.config, hora: '10:00' };
    x.migraciones = { ...x.migraciones, mananas2026: true };
  });
}

// Tu HYROX con la carrera real (buzón, 15-nov-2026): la pestaña estimaba con fórmulas genéricas en vez de con la
// HYROX Doubles del 11-nov (1:12:49). Objetivo «ambicioso ambicioso» elegido: 1:02 en Doubles, con los km a 4:30,
// estaciones en 22:15 (sled pull, sandbag y wall balls mejor repartidos) y roxzone en 3:45. Una sola vez; el
// objetivo se cambia en Tu HYROX → Configurar
export function hyroxReal2026() {
  const e = get(estado);
  if (!e.hyrox?.config || e.migraciones?.hyroxReal2026) return;
  actualizar((x) => {
    x.hyrox.config = {
      ...x.hyrox.config,
      ultimaCarrera: { fecha: '2026-11-11', categoria: 'doubles', t5k: x.hyrox.config.marcas?.t5k || null, km: [274, 277, 319, 306, 306, 313, 306, 314], estaciones: { ski: 254, push: 134, pull: 233, bbj: 151, row: 269, farmers: 107, lunges: 236, wallballs: 241 }, roxzone: 329 },
      objetivo: { categoria: 'doubles', km: [270, 270, 270, 270, 270, 270, 270, 270], estaciones: { ski: 225, push: 115, pull: 170, bbj: 130, row: 230, farmers: 85, lunges: 185, wallballs: 195 }, roxzone: 225 },
    };
    x.migraciones = { ...x.migraciones, hyroxReal2026: true };
  });
}

// Más carrera: rodaje suave el martes por la tarde (18:00) y largos más largos. Lo aceptó Sergio el 15-nov al ver que
// el plan corría poco (14-25 km/semana). Una sola vez; después se cambia en Tu HYROX → Configurar
export function carrera2026() {
  const e = get(estado);
  if (!e.hyrox?.config || e.migraciones?.carrera2026) return;
  actualizar((x) => {
    x.hyrox.config = { ...x.hyrox.config, masCarrera: { dias: [2], hora: '18:00' } };
    x.migraciones = { ...x.migraciones, carrera2026: true };
  });
}

// El rodaje extra pasa al jueves por la mañana, en su día libre: Sergio no le vio sentido a correr por la tarde tras
// las series de la mañana (nota del buzón del 15-nov; lo eligió el 19-nov). Una sola vez y solo si seguía en el martes
export function jueves2026() {
  const e = get(estado);
  if (!e.hyrox?.config || e.migraciones?.jueves2026) return;
  actualizar((x) => {
    const m = x.hyrox.config.masCarrera;
    if (m && m.dias?.length === 1 && m.dias[0] === 2) x.hyrox.config = { ...x.hyrox.config, masCarrera: { dias: [4], hora: x.hyrox.config.hora || '10:00' } };
    x.migraciones = { ...x.migraciones, jueves2026: true };
  });
}

// Fruta y pimiento (buzón del 2 y del 11-dic): el pimiento rojo no le gusta (las recetas lo cambian por verde), la
// ternera salteada estilo oriental le encanta (favorita) y la manzana y la pera las toma peladas. Una sola vez
export function fruta2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.fruta2026) return;
  actualizar((x) => {
    x.perfil = { ...x.perfil, noMeGusta: [...new Set([...(x.perfil.noMeGusta || []), 'pimiento_rojo'])] };
    x.favoritas = [...new Set([...(x.favoritas || []), 'ternera-pimientos-arroz'])];
    x.migraciones = { ...x.migraciones, fruta2026: true };
  });
}

// CrossFit (Sergio, 13 y 14-dic): el CrossFit manda sobre la HYROX. Lunes, martes y jueves a las 18:30, clase con
// monitor (lunes y jueves, con accesorios de brazos al acabar, en lugar del torso); miércoles y viernes a las 18:30,
// Hyrox prep en open (miércoles series de VO2 + estaciones; viernes rodaje suave + estaciones); sábado, largo.
// Se levanta a las 8:00 para dormir más. Se cambia en Configurar. Una sola vez
export function crossfit2026() {
  const e = get(estado);
  if (!e.hyrox?.config || e.migraciones?.crossfit2026) return;
  actualizar((x) => {
    const c = x.hyrox.config;
    if (!c.crossfit) {
      x.hyrox.config = {
        ...c,
        crossfit: { dias: [1, 2, 4], hora: '18:30', desde: '2026-12-14', accesorios: [1, 4] },
        hyroxPrep: { dias: [3, 5], hora: '18:30', desde: '2026-12-14' },
        torso: null, masCarrera: null, natacion: null,
      };
    }
    // Por la tarde para dormir más: se levanta a las 8:00 (antes a las 7:00)
    if (!x.perfil.despertar || x.perfil.despertar < '08:00') x.perfil = { ...x.perfil, despertar: '08:00' };
    x.migraciones = { ...x.migraciones, crossfit2026: true };
  });
}

// Volumen (Sergio, 16-dic): con el CrossFit quiere ponerse «grandote pero fibrado» y le dicen que se le ve más
// delgado. Deja el déficit y pasa a ganar músculo en suave (+5 % sobre el gasto, unos 0,25-0,5 kg al mes) y la
// comida se cocina para dos días: táper de casa para la oficina (tiene microondas). Una sola vez
export function volumen2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.volumen2026) return;
  actualizar((x) => {
    // Sin peso objetivo: el de 84-85 kg era del bloque de definición y ahora se trata de subir
    x.perfil = { ...x.perfil, objetivo: 'ganar', ritmo: 'suave', sobras: true, pesoObjetivo: '' };
    x.migraciones = { ...x.migraciones, volumen2026: true };
  });
}

// A las 7:30 desde el lunes 21-dic (lo pidió el 16-dic): entra a trabajar a las 9:00 el 19-ene y quiere coger el
// ritmo antes. Una sola vez, ese día o después
export function despertar2026() {
  const e = get(estado);
  if (hoyISO() < '2026-12-21' || !e.perfil || e.migraciones?.despertar2026) return;
  actualizar((x) => {
    x.perfil = { ...x.perfil, despertar: '07:30' };
    x.migraciones = { ...x.migraciones, despertar2026: true };
  });
}

// Hasta el box (Sergio, 22-dic): empieza CrossFit el 6-ene (la primera clase, el jueves 7), así que hasta entonces
// hace entrenos tipo CrossFit en su gimnasio (lib/hyrox/puente.js). Comidas de Navidad libres, el 10 km por la
// tarde, matcha en vez de café, merienda ligera antes de entrenar y atún dos veces por semana como único pescado
const PESCADOS = ['salmon', 'salmon_ahumado', 'merluza', 'langostino'];
export function navidad2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.navidad2026) return;
  actualizar((x) => {
    const c = x.hyrox?.config;
    if (c?.crossfit?.desde === '2026-12-14') {
      x.hyrox.config = {
        ...c, puente: { desde: '2026-12-14', hasta: '2027-01-06' },
        crossfit: { ...c.crossfit, desde: '2027-01-04' },
        ...(c.hyroxPrep ? { hyroxPrep: { ...c.hyroxPrep, desde: '2027-01-04' } } : {}),
      };
    }
    const evs = x.agenda?.eventos || [];
    if (evs.some((ev) => ev.id === DIEZ_K.id && ev.hora === '09:00')) x.agenda.eventos = evs.map((ev) => (ev.id === DIEZ_K.id ? { ...ev, hora: '18:00' } : ev));
    x.perfil = {
      ...x.perfil, horaEntreno: '18:30', cafeina: false, matcha: true, preLigera: true, atunSemana: 2,
      preferidasPre: ['tostadas-miel-pavo', 'batido-avena-whey-frutos'],
      noMeGusta: [...new Set([...(x.perfil.noMeGusta || []), ...PESCADOS])],
      comidasLibres: [['2026-12-24', 'cena'], ['2026-12-25', 'comida'], ['2026-12-31', 'cena'], ['2027-01-01', 'comida'], ['2027-01-05', 'cena'], ['2027-01-06', 'comida']].map(([fecha, franja]) => ({ fecha, franja })),
    };
    x.migraciones = { ...x.migraciones, navidad2026: true };
  });
  if (!get(estado).plan) return;
  // El menú ya hecho, desde mañana (el de hoy no se toca): sin ese pescado y con sus meriendas de antes de entrenar
  const manana = sumarDias(hoyISO(), 1);
  reajustarPlan();
  const cambio = sinAlimentos(get(estado), PESCADOS, manana);
  if (cambio.n) actualizar((x) => { x.plan = cambio.plan; });
  let n = 0;
  get(estado).plan.dias.forEach((d, i) => {
    const c = d.fecha >= manana && d.comidas.find((y) => y.franja === 'merienda' && y.etiqueta === 'pre' && !y.libre);
    if (c && ponerEnMenu(i, 'merienda', get(estado).perfil.preferidasPre[n % 2])) n++;
  });
}

// Temporada de fuerza y músculo en su gimnasio, del 7-ene al 4-abr (Sergio, 22-dic: en vez del box): sin las clases,
// tres bloques con su semana suave, y las fotos y la báscula al final de cada bloque. Una sola vez
export function temporada2027() {
  const e = get(estado);
  if (!e.hyrox?.config || e.migraciones?.temporada2027) return;
  actualizar((x) => {
    const c = x.hyrox.config;
    if (!c.fechaCarrera) {
      x.hyrox.config = { ...c, crossfit: null, hyroxPrep: null, temporada: { vista: '2026-12-14', desde: '2027-01-07', hasta: '2027-04-04' } };
      x.perfil = { ...x.perfil, pesoDesde: '2027-01-07' }; // las kcal no se tocan hasta tener 3 semanas de pesajes desde el 7-ene
      x.revisionFechas = ['2027-01-07', '2027-02-06', '2027-03-06', '2027-04-03'];
    }
    x.migraciones = { ...x.migraciones, temporada2027: true };
  });
}

// Más proteína antes de dormir, que sale de la comida (Sergio, 22-dic). El menú de hoy no cambia. Una sola vez
export function proteinaNoche2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.proteinaNoche2026) return;
  actualizar((x) => {
    const dHoy = x.plan?.dias.find((d) => d.fecha === hoyISO());
    if (dHoy) dHoy.perfilFijo = { ...(dHoy.perfilFijo || {}), recenaP: null };
    x.perfil = { ...x.perfil, recenaP: 0.25 };
    x.migraciones = { ...x.migraciones, proteinaNoche2026: true };
  });
}

// Carta nueva (Sergio, 22-dic): fuera el pavo, el brócoli (y las bolsas de verdura que lo llevan), las alubias, el
// tofu crujiente y el chili; reparto de proteínas por semana y su caldo casero con la cena. En el menú ya hecho,
// desde mañana, solo cambian los platos que llevan algo de eso (lo demás ya está comprado); el de hoy no se toca y el
// segundo táper de lo que ya cocinó hoy, tampoco. Una sola vez
const PAVO = ['pavo_fiambre', 'pavo_pechuga', 'pavo_finas_lonchas', 'pavo_bajo_sal', 'pavo_extrafino', 'lomo_pavo', 'jamon_pavo', 'longaniza_pavo', 'pavo_horno_lena', 'pavo_marinado', 'solomillo_pavo_congelado'];
// Bolsas y preparados que suelen llevar brócoli o pimiento rojo: tampoco como cambio de otro alimento
const MEZCLAS = ['wok_verduras', 'salteado_verduras', 'verduras_asadas', 'parrillada_verduras', 'menestra', 'coliflor_brocoli_zanahoria', 'pimiento_congelado', 'pimientos_asados', 'pisto', 'pisto_congelado', 'salteado_rustico', 'arroz_verduras_congelado', 'gnocchi_pollo_verduras', 'relleno_fajitas_pollo', 'salteado_pollo', 'hummus_piquillo'];
const FUERA_CARTA = [...PAVO, ...MEZCLAS, 'brocoli', 'brocoli_fresco', 'alubias', 'alubias_pintas'];
export function carta2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.carta2026) return;
  const hoy = hoyISO();
  const nueva = (id) => VERSION_NUEVA[id] || id;
  actualizar((x) => {
    const dHoy = x.plan?.dias.find((d) => d.fecha === hoy);
    if (dHoy) dHoy.perfilFijo = { ...(dHoy.perfilFijo || {}), caldo: false };
    x.perfil = {
      ...x.perfil, caldo: true, proteinasSemana: { pollo: 6, ternera: 2, cerdo: 2, huevo: 2, atun: 2 },
      noMeGusta: [...new Set([...(x.perfil.noMeGusta || []), ...FUERA_CARTA])],
      recetasNo: [...new Set([...(x.perfil.recetasNo || []), 'tofu-wok-arroz', 'chili-ternera-arroz'])],
      ...(x.perfil.preferidasPre ? { preferidasPre: x.perfil.preferidasPre.map(nueva) } : {}),
    };
    x.favoritas = [...new Set((x.favoritas || []).map(nueva))];
    x.migraciones = { ...x.migraciones, carta2026: true };
  });
  if (!get(estado).plan) return;
  const plan = structuredClone(get(estado).plan); // como estaba antes de cambiar nada
  const comidaDe = (d) => d?.comidas.find((c) => c.franja === 'comida');
  let antes = null; // el táper: si el de ayer cambió, el de hoy cambia por el mismo plato
  plan.dias.forEach((d, i) => {
    if (d.fecha <= hoy) return;
    for (const c of d.comidas) {
      if (c.libre || c.ingredientes.every((ing) => !FUERA_CARTA.includes(ing.a))) continue;
      const ayer = plan.dias[i - 1];
      const segundo = c.franja === 'comida' && comidaDe(ayer)?.recetaId === c.recetaId && !comidaDe(ayer)?.libre;
      if (segundo && ayer.fecha === hoy) continue; // ya está cocinado
      let id = segundo && antes ? antes : VERSION_NUEVA[c.recetaId];
      if (!id) {
        const y = get(estado);
        id = alternativas(y.plan, i, c.franja, y.perfil, calcularObjetivos(y.perfil), proveedorDe(y), y.favoritas || [], viajesDe(y))[0]?.comida.recetaId;
      }
      if (c.franja === 'comida') antes = id;
      if (id) ponerEnMenu(i, c.franja, id);
    }
  });
}

// Vuelta al trabajo el lunes 25-ene-2027, de 9:00 a 17:15 (iba a ser el 19; lo cambió el 22-dic): desde ese día el menú cuenta con la
// jornada (comida a mediodía, merienda antes de entrenar a las 18:30). Una sola vez, ese día o después
export function trabajo2027() {
  const e = get(estado);
  if (hoyISO() < '2027-01-25' || !e.perfil || e.migraciones?.trabajo2027) return;
  actualizar((x) => {
    const antes = x.perfil.trabajoAntes || {};
    const trabajo = antes.trabajo && antes.trabajo !== 'no' ? antes.trabajo : 'sentado';
    x.perfil = { ...x.perfil, trabajo, trabajoInicio: '09:00', trabajoFin: '17:15' };
    x.migraciones = { ...x.migraciones, trabajo2027: true };
  });
}

// Comida (Sergio, 2-dic): 5 tomas, con un tentempié post-entreno a media mañana (entrena a las 10:00 y no comía
// hasta las 14:00) y una cena de verdad, y déficit suave (−15 %) porque ahora prioriza ganar músculo. Una sola vez
export function comida2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.comida2026) return;
  actualizar((x) => {
    x.perfil = { ...x.perfil, comidas: x.perfil.comidas === 4 ? 5 : x.perfil.comidas, ritmo: x.perfil.objetivo === 'perder' && x.perfil.ritmo === 'moderado' ? 'suave' : x.perfil.ritmo };
    x.migraciones = { ...x.migraciones, comida2026: true };
  });
}

// Semana mejor repartida (Sergio, 2-dic: «¿tiene sentido fuerza A y torso B el mismo día y luego nada?»): el torso
// pasa al martes y al jueves por la tarde, la fuerza de la mañana queda solo de pierna (sin «Más espalda», que
// duplicaba remo y jalón) y su medio maratón (2:00, 25-oct) ancla la zona 2 y el umbral. Una sola vez
export function reparto2026() {
  const e = get(estado);
  if (!e.hyrox?.config || e.migraciones?.reparto2026) return;
  actualizar((x) => {
    const c = x.hyrox.config;
    const torso = c.torso?.dias?.join() === '1,5' ? { ...c.torso, dias: [2, 4] } : c.torso;
    x.hyrox.config = { ...c, torso, espalda: torso ? false : c.espalda, marcas: { ...(c.marcas || {}), tMedia: c.marcas?.tMedia || 7200 } };
    x.migraciones = { ...x.migraciones, reparto2026: true };
  });
}

// Sin natación (no la hacía) y, en su lugar, torso y brazos esos días por la tarde: Sergio quiere más músculo y ve
// poca fuerza (buzón del 2-dic). Lunes: espalda y bíceps (con el curl en escalera); viernes: pecho, hombro y tríceps.
// Una sola vez y solo si la natación seguía como se puso el 15-nov
export function fuerza2026() {
  const e = get(estado);
  if (!e.hyrox?.config || e.migraciones?.fuerza2026) return;
  actualizar((x) => {
    const n = x.hyrox.config.natacion;
    if (n && n.dias?.join() === '1,5') x.hyrox.config = { ...x.hyrox.config, natacion: null, torso: { dias: [1, 5], hora: n.hora || '18:00' } };
    x.migraciones = { ...x.migraciones, fuerza2026: true };
  });
}

// Natación suave lunes y viernes por la tarde (18:00) y más espalda en los días de fuerza: lo que eligió Sergio el
// 15-nov para «fibrar y ensanchar la espalda». Una sola vez; después se cambia en Tu HYROX → Configurar
export function natacion2026() {
  const e = get(estado);
  if (!e.hyrox?.config || e.migraciones?.natacion2026) return;
  actualizar((x) => {
    x.hyrox.config = { ...x.hyrox.config, natacion: { dias: [1, 5], hora: '18:00' }, espalda: true };
    x.migraciones = { ...x.migraciones, natacion2026: true };
  });
}

// Proteína a 1,9 g por kilo, lo que eligió Sergio el 14-nov (entre 184 y 160 g, sin forzar el riñón). Una sola vez:
// si luego la cambia en Tu perfil, se respeta
export function proteina2026() {
  const e = get(estado);
  if (!e.perfil || e.migraciones?.proteina2026) return;
  actualizar((x) => {
    if (x.perfil.proteinaKg == null) x.perfil = { ...x.perfil, proteinaKg: 1.9 };
    x.migraciones = { ...x.migraciones, proteina2026: true };
  });
}

// Bloque tras la HYROX del 11-nov, el que eligió Sergio ese día: desde el lunes 16, perder grasa a ritmo moderado,
// plan «Solo HYROX» (más carrera y estaciones, fuerza para rendir) con exigencia «exigente» y su 10 km del 31-dic.
// Una sola vez: lo que cambie después en Tu HYROX o en Tu perfil se respeta.
const DIEZ_K = { id: 'diezk-2026-12-31', fecha: '2026-12-31', hora: '09:00', km: 10, nombre: '10 km' };
const configBloque2026 = (c) => {
  const { fechaCarrera, horaCarrera, duracionEstimada, ...config } = c;
  return { ...config, inicio: '2026-11-16', enfoque: 'hyrox', exigencia: 'exigente' };
};
export function bloqueTrasHyrox2026() {
  const e = get(estado);
  const c = e.hyrox?.config;
  // Se activa desde el domingo 15 (Sergio quiso verlo ya en Entreno); el plan empieza el lunes 16
  if (hoyISO() < '2026-11-15' || !c || c.fechaCarrera !== '2026-11-11' || e.migraciones?.bloque2026) return;
  actualizar((x) => {
    x.hyrox.config = configBloque2026(x.hyrox.config);
    x.perfil = { ...x.perfil, objetivo: 'perder', ritmo: 'moderado' };
    if (!x.agenda.eventos.some((ev) => ev.fecha === DIEZ_K.fecha)) {
      x.agenda.eventos = [...x.agenda.eventos, DIEZ_K].sort((a, b) => a.fecha.localeCompare(b.fecha));
    }
    // Fotos y báscula de partida ese mismo lunes: la referencia para comparar a mediados de diciembre
    x.revisionDesde = '2026-11-16';
    x.migraciones = { ...x.migraciones, bloque2026: true };
  });
  anotarDiario('bloque-2026-11-16', 'Bloque nuevo: definición y agilidad', 'Perder grasa a ritmo moderado (unos 0,5 kg por semana), más carrera, fuerza de mantenimiento y tu 10 km del 31 de diciembre.');
}

/**
 * Días de carga de hidratos y de carrera creados con reglas anteriores (REGLAS_CARRERA): se rehacen sus comidas
 * pendientes con las de ahora (poca fibra, proteína justa, sin lácteo, desayuno según la hora de salida).
 * Se quedan como estaban las que ya apuntaste, saltaste o cambiaste por otra cosa, y las de hoy cuya hora ya pasó.
 */
export function rehacerDiasCarrera() {
  const e = get(estado);
  if (!e.plan || !e.perfil) return 0;
  const hoy = hoyISO();
  const ahora = horaActual();
  const objetivos = calcularObjetivos(e.perfil);
  const prov = proveedorDe(e);
  const copia = structuredClone(e.plan);
  let cambios = 0;
  copia.dias.forEach((d) => {
    if (d.fecha < hoy || d.reglasCarrera === REGLAS_CARRERA) return;
    if (!diaEspecial(contextoDia(e.perfil, objetivos, d.fecha, prov, viajesDe(e)).objDia)) return;
    // Los platos de los días de alrededor cuentan como usados, para no repetir el mismo plato seguido
    const recientes = copia.dias.filter((x) => x.fecha !== d.fecha && x.fecha >= sumarDias(d.fecha, -2) && x.fecha <= sumarDias(d.fecha, 1)).flatMap((x) => x.comidas.map((c) => c.recetaId));
    const nuevo = generarPlan(e.perfil, objetivos, { inicio: d.fecha, dias: 1, semilla: Math.floor(Math.random() * 1e9), proveedor: prov, favoritas: e.favoritas || [], viajes: viajesDe(e), recientes }).dias[0];
    const registros = e.registros[d.fecha] || [];
    const seQueda = (c) => registros.some((r) => r.franja === c.franja) || e.saltadas[`${d.fecha}|${c.franja}`] || (d.fecha === hoy && c.hora && c.hora <= ahora);
    const fijas = d.comidas.filter(seQueda);
    const franjasFijas = new Set(fijas.map((c) => c.franja));
    d.comidas = [...fijas, ...nuevo.comidas.filter((c) => !franjasFijas.has(c.franja))].sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
    Object.assign(d, { entreno: nuevo.entreno, sesion: nuevo.sesion, consejos: nuevo.consejos, objetivo: nuevo.objetivo, reglasCarrera: REGLAS_CARRERA });
    cambios++;
  });
  if (cambios) actualizar((x) => { x.plan = copia; });
  return cambios;
}

/** Tras cambiar perfil o peso: mismas recetas, nuevas cantidades y horario (desde hoy o la fecha que digas). */
export function reajustarPlan(desde = hoyISO()) {
  actualizar((x) => {
    if (x.plan) reescalarPlan(x.plan, x.perfil, calcularObjetivos(x.perfil), proveedorDe(x), desde);
  });
}

// ── Agenda: carreras populares y viajes ───────────────────────────────────

/**
 * Rehace el menú de los días que cambian de modo (empiezan o dejan de ser de viaje), desde mañana
 * (o desde hoy si aún no has comido nada); el resto del menú se queda igual y se recalculan cantidades.
 */
function rehacerDiasViaje() {
  const e = get(estado);
  if (!e.plan) return;
  const hoy = hoyISO();
  const viajes = viajesDe(e);
  const objetivos = calcularObjetivos(e.perfil);
  const prov = proveedorDe(e);
  const copia = structuredClone(e.plan);
  let cambios = 0;
  copia.dias.forEach((d, i) => {
    if (d.fecha < hoy || (d.fecha === hoy && (e.registros[hoy] || []).length)) return;
    const debe = viajes.some((v) => d.fecha >= v.desde && d.fecha <= v.hasta);
    if (debe === !!d.viaje) return;
    const nuevo = generarPlan(e.perfil, objetivos, { inicio: d.fecha, dias: 1, semilla: Math.floor(Math.random() * 1e9), proveedor: prov, favoritas: e.favoritas || [], viajes }).dias[0];
    copia.dias[i] = nuevo;
    cambios++;
  });
  if (cambios) actualizar((x) => { x.plan = copia; });
}

export function guardarEvento(ev) {
  actualizar((x) => {
    x.agenda ||= { eventos: [], viajes: [] };
    x.agenda.eventos = [...x.agenda.eventos.filter((y) => y.id !== ev.id), ev].sort((a, b) => a.fecha.localeCompare(b.fecha));
  });
  reajustarPlan();
  anotarDiario(`ev-${ev.id}`, `${ev.nombre || 'Carrera'} el ${ev.fecha.slice(8)}/${ev.fecha.slice(5, 7)}`, Number(ev.km) >= 15 ? 'Semana de puesta a punto antes, carga de hidratos la víspera y recuperación el día después.' : 'La sesión de ese día se sustituye por la carrera.');
}
export function guardarViaje(v) {
  actualizar((x) => {
    x.agenda ||= { eventos: [], viajes: [] };
    x.agenda.viajes = [...x.agenda.viajes.filter((y) => y.id !== v.id), v].sort((a, b) => a.desde.localeCompare(b.desde));
  });
  rehacerDiasViaje();
  reajustarPlan();
  const entreno = { sinGym: 'entrenos sin máquinas y caminar', gym: 'tu entreno de siempre' }[v.entreno] || 'caminar en vez de entrenar';
  anotarDiario(`vi-${v.id}`, `Viaje del ${v.desde.slice(8)} al ${v.hasta.slice(8)}/${v.hasta.slice(5, 7)}`, `Esos días: ${entreno} y menú para comer fuera o del súper.`);
}
export function borrarDeAgenda(id) {
  actualizar((x) => {
    if (!x.agenda) return;
    x.agenda.eventos = x.agenda.eventos.filter((y) => y.id !== id);
    x.agenda.viajes = x.agenda.viajes.filter((y) => y.id !== id);
  });
  rehacerDiasViaje();
  reajustarPlan();
}

// ── HYROX ─────────────────────────────────────────────────────────────────

/** Guarda la configuración HYROX, sincroniza el perfil de entreno y adapta el menú. */
export function guardarHyrox(config) {
  actualizar((x) => {
    const previo = x.hyrox || {};
    x.hyrox = { registros: {}, movidas: {}, ...previo, config: { ...config, inicio: previo.config?.inicio || config.inicio || hoyISO() } };
    const deportes = new Set([...(x.perfil.deportes || []), 'carrera', 'hiit']);
    x.perfil = { ...x.perfil, entrena: true, deportes: [...deportes], diasEntreno: config.dias, horaEntreno: config.hora, duracionEntreno: 60, intensidad: 'moderada', compite: true, fechaCompeticion: config.fechaCarrera || '' };
  });
  reajustarPlan();
}

/**
 * Un plan nuevo (el bloque del 16-nov, p. ej.) numera sus sesiones igual que el anterior (s0-1, s0-2… y «carrera»):
 * lo registrado o movido en el plan viejo se colaba en el nuevo (la Fuerza B y el largo de su primera semana salían
 * el 17 y 18 de octubre, y el largo como hecho). Lo de antes del inicio del plan pasa a tu historial con su fecha y
 * un id propio, y los cambios de día de entonces se olvidan. Se mira en cada arranque (si no hay nada, no toca nada).
 */
export function separarPlanAnterior() {
  const e = get(estado);
  const c = e.hyrox?.config;
  if (!c?.inicio) return 0;
  const inicio = lunesDe(c.inicio);
  // (lo ya separado lleva «@fecha» y no se vuelve a tocar)
  const delPlan = (id) => !id.includes('@') && /^s\d+-|^carrera$|^vuelta-\d+$/.test(id);
  const viejos = Object.entries(e.hyrox.registros || {}).filter(([id, r]) => r && delPlan(id) && ((r.fecha && r.fecha < inicio) || (r.fechaRegistro && r.fechaRegistro < inicio)));
  const movidas = Object.entries(e.hyrox.movidas || {}).filter(([, f]) => f < inicio);
  if (!viejos.length && !movidas.length) return 0;
  actualizar((x) => {
    for (const [id, r] of viejos) {
      const fecha = r.fecha && r.fecha < inicio ? r.fecha : r.fechaRegistro;
      delete x.hyrox.registros[id];
      x.hyrox.registros[`${id}@${fecha}`] = { ...r, fecha };
    }
    for (const [id] of movidas) delete x.hyrox.movidas[id];
  });
  return viejos.length + movidas.length;
}

/** Guarda una copia de cada sesión ya registrada que aún no la tenga (datos de versiones anteriores). */
export function congelarSesiones() {
  const e = get(estado);
  const regs = e.hyrox?.registros || {};
  const faltan = Object.keys(regs).filter((id) => regs[id] && !regs[id].sesion);
  const plan = faltan.length ? planDe(e) : null;
  if (!plan) return;
  actualizar((x) => {
    for (const id of faltan) {
      const s = plan.sesiones.find((y) => y.id === id && !y.historica);
      if (!s) continue;
      x.hyrox.registros[id].sesion = copiaSesion(s);
      x.hyrox.registros[id].fecha ||= s.fecha;
    }
  });
}

export function registrarSesion(id, datos) {
  actualizar((x) => { x.hyrox.registros[id] = { ...datos, fechaRegistro: hoyISO() }; });
  reajustarPlan();
}

export function borrarRegistroSesion(id) {
  const anterior = get(estado).hyrox?.registros?.[id];
  actualizar((x) => { delete x.hyrox.registros[id]; });
  reajustarPlan();
  if (anterior) {
    avisar('Registro de la sesión borrado', '🗑️', () => {
      actualizar((x) => { if (x.hyrox) x.hyrox.registros[id] = anterior; });
      reajustarPlan();
    });
  }
}

/**
 * Marca (o desmarca) que una sesión la harás sin gimnasio: peso corporal, parque y cuestas. Se guarda también
 * el «con gimnasio», para que en un viaje sin máquinas puedas decir que ese día sí tienes uno.
 */
export function alternarSinGym(id, actual = false) {
  const ahora = !actual;
  actualizar((x) => {
    x.hyrox.sinGym ||= {};
    x.hyrox.sinGym[id] = ahora;
  });
  reajustarPlan();
  return ahora;
}

/** «Hoy viene tu compañero»: el final de la sesión, en equipo o a competir. */
export function alternarPareja(id) {
  actualizar((x) => {
    x.hyrox.pareja = { ...(x.hyrox.pareja || {}) };
    if (x.hyrox.pareja[id]) delete x.hyrox.pareja[id]; else x.hyrox.pareja[id] = true;
  });
  return !!get(estado).hyrox.pareja[id];
}
export function guardarCompanero(nombre) {
  actualizar((x) => { x.hyrox.config = { ...x.hyrox.config, companero: nombre.trim().slice(0, 24) || null }; });
}
/** Tu marca (1RM) de un ejercicio, escrita por ti. */
export function guardarMarca(id, kg) {
  actualizar((x) => { x.hyrox.marcas = { ...(x.hyrox.marcas || {}), [id]: { kg, fecha: hoyISO() } }; });
}
/** «No puedo entrenar»: recoloca la sesión en la semana. Devuelve { movidas, texto, deshacer }. */
export function noPuedoEntrenar(id) {
  const plan = planDe(get(estado));
  const s = plan?.sesiones.find((x) => x.id === id);
  if (!s) return null;
  const r = reajustarSemana(plan, s, hoyISO());
  const antes = { ...(get(estado).hyrox.movidas || {}) };
  if (r.mover.length) {
    actualizar((x) => {
      x.hyrox.movidas = { ...(x.hyrox.movidas || {}) };
      for (const m of r.mover) { if (m.fecha === m.original) delete x.hyrox.movidas[m.id]; else x.hyrox.movidas[m.id] = m.fecha; }
    });
    reajustarPlan();
  }
  return { movidas: r.mover.length, texto: r.texto, deshacer: r.mover.length ? () => { actualizar((x) => { x.hyrox.movidas = antes; }); reajustarPlan(); } : null };
}
export function moverSesion(id, fecha, fechaOriginal) {
  actualizar((x) => {
    if (fecha === fechaOriginal) delete x.hyrox.movidas[id];
    else x.hyrox.movidas[id] = fecha;
  });
  reajustarPlan();
}

export function reiniciarHyrox() {
  actualizar((x) => { x.hyrox = null; });
  reajustarPlan();
}
