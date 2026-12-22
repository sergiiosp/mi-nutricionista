// Qué foto lleva una receta: la suya o, si se adaptó a tus alergias cambiando algo que se ve
// (un fruto seco, la granola…), la de su versión adaptada. null si no hay ninguna fiel.
import { FOTOS_RECETAS } from '../data/fotos.js';

export function fotoReceta(receta) {
  const id = receta?.sinFoto ? receta.fotoAdaptada : FOTOS_RECETAS[receta?.id] ? receta.id : receta?.foto; // (o la del plato del que sale)
  return id && FOTOS_RECETAS[id] ? `img/recetas/${id}.webp` : null;
}
