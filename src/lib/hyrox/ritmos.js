// Ritmos de entrenamiento a partir de tus marcas (o de tu nivel si aún no las tienes).
import { NIVELES } from '../../data/hyrox.js';

export function mmss(s) {
  if (!Number.isFinite(s)) return '—';
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
export function hms(s) {
  const t = Math.round(s);
  const h = Math.floor(t / 3600);
  return h ? `${h}:${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` : mmss(t);
}
/** "25:30", "1:25:30" o "90" (segundos) → segundos */
export function aSegundos(texto) {
  if (texto === '' || texto == null) return null;
  const partes = String(texto).trim().replace(',', '.').split(':').map(Number);
  if (partes.some((x) => !Number.isFinite(x))) return null;
  return partes.reduce((acc, x) => acc * 60 + x, 0);
}

const SKI = { principiante: 300, intermedio: 270, avanzado: 240 };
const ROW = { principiante: 285, intermedio: 255, avanzado: 228 };

/**
 * @param ajusteSeg segundos a restar (si vas sobrado) o sumar (si vas cargado) por km
 */
/** Pulso máximo: el tuyo (Tu perfil) o, si no lo has puesto, estimado por tu edad (Tanaka: 208 − 0,7 × edad). */
export function pulsoMaximo(perfil) {
  const tuyo = Number(perfil?.fcMax);
  if (tuyo >= 140 && tuyo <= 220) return { fc: Math.round(tuyo), estimado: false };
  const edad = Number(perfil?.edad);
  return edad >= 14 && edad <= 90 ? { fc: Math.round(208 - 0.7 * edad), estimado: true } : null;
}

function zona2(perfil) {
  const max = pulsoMaximo(perfil);
  if (!max) return { pulsoZ2: null };
  return { pulsoZ2: `${Math.round(max.fc * 0.65)}–${Math.round(max.fc * 0.75)} ppm`, pulsoEstimado: max.estimado };
}

export function ritmos(config, perfil, ajusteSeg = 0) {
  const nivel = NIVELES[config.nivel] || NIVELES.intermedio;
  const mujer = perfil?.sexo === 'm';
  const m = config.marcas || {};
  const t5k = m.t5k || nivel.t5k * (mujer ? 1.12 : 1);
  const r5k = t5k / 5 + ajusteSeg;
  const ski = (m.ski1000 || SKI[config.nivel] * (mujer ? 1.12 : 1)) / 2;
  const row = (m.row1000 || ROW[config.nivel] * (mujer ? 1.12 : 1)) / 2;
  // Con un medio maratón, los ritmos de fondo salen también de él y manda el más lento: un 5 km rápido no
  // convierte la zona 2 en un ritmo que no aguantas una hora (Sergio: 5 km en 24:00 y medio en 2:00)
  const rMedia = m.tMedia ? m.tMedia / 21.0975 + ajusteSeg : null;
  // Ritmo HYROX: el de tu última carrera (de media por km), ajustado si tu 5 km ha mejorado desde entonces; sin
  // carrera, la fórmula por nivel. Antes salía 5:34 para quien ya había corrido a 5:02 en carrera
  const ult = config.ultimaCarrera;
  const kmReal = ult?.km?.length ? ult.km.reduce((a, b) => a + b, 0) / ult.km.length : null;
  const hyroxReal = kmReal ? kmReal * (m.t5k && ult.t5k ? m.t5k / ult.t5k : 1) + ajusteSeg : null;
  const obj = config.objetivo?.km?.length ? config.objetivo.km.reduce((a, b) => a + b, 0) / config.objetivo.km.length : null;
  return {
    t5k,
    r5k,
    z2: Math.max(r5k * 1.3, rMedia ? rMedia * 1.17 : 0),
    umbral: Math.max(r5k * 1.07, rMedia ? rMedia * 0.96 : 0),
    intervalo: r5k * 0.99,
    cortas: r5k * 0.94,
    hyrox: hyroxReal || r5k * nivel.carrera,
    // El ritmo por km de tu objetivo (4:30 para el 1:02 en Doubles): la fase específica se acerca a él
    hyroxObjetivo: obj && hyroxReal && obj < hyroxReal ? obj : null,
    ski500: ski,
    row500: row,
    estimado: !m.t5k,
    // Zona 2 (rodajes suaves): del 65 al 75 % del pulso máximo
    ...zona2(perfil),
  };
}
