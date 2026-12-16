// Prueba del 16-dic: con el CrossFit, ganar músculo en suave (+5 %) en lugar del déficit, táper de casa para dos
// días y a levantarse a las 7:30 desde el lunes 21-dic.
const REAL = Date;
let ahora = '2026-12-16T09:00:00';
globalThis.Date = class extends REAL {
  constructor(...a) { super(...(a.length ? a : [ahora])); }
  static now() { return new REAL(ahora).getTime(); }
};
const get = (s) => { let v; s.subscribe((x) => (v = x))(); return v; };
const { estado, actualizar } = await import('../src/stores/estado.js');
const { volumen2026, despertar2026 } = await import('../src/lib/acciones.js');
const { calcularObjetivos } = await import('../src/lib/nutricion.js');
const { generarPlan } = await import('../src/lib/planificador.js');

let fallos = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) fallos++; };
const perfil = { pesoObjetivo: 84, sexo: 'h', edad: 30, altura: 178, peso: 89, grasa: 14.1, trabajo: 'no', despertar: '08:00', dormir: '23:30', pasos: 'normal', entrena: true, deportes: ['fuerza', 'carrera', 'hiit'], diasEntreno: [1, 2, 3, 4, 5, 6], horaEntreno: '18:30', duracionEntreno: 60, intensidad: 'intensa', objetivo: 'perder', ritmo: 'suave', comidas: 5, recena: true, alergias: ['fruta_piel'], noMeGusta: ['lentejas', 'garbanzos', 'pimiento_rojo'], dieta: 'omnivora', condiciones: [], leche: 'avena', whey: true, proteinaKg: 1.9, sobras: false, aparatos: ['microondas', 'airfryer', 'plancha', 'olla'] };
actualizar((e) => { e.perfil = perfil; e.migraciones = {}; });
const antes = calcularObjetivos(get(estado).perfil);

volumen2026();
const p = get(estado).perfil;
ok(p.objetivo === 'ganar' && p.ritmo === 'suave' && p.sobras === true && !p.pesoObjetivo, 'Ganar músculo en suave, la comida para dos días (táper) y sin el peso objetivo de 84 kg');
const ahoraObj = calcularObjetivos(p);
console.log(`  kcal ${antes.kcal} → ${ahoraObj.kcal} · proteína ${antes.proteina} → ${ahoraObj.proteina} g · grasa ${antes.grasa} → ${ahoraObj.grasa} g · hidratos ${antes.hidratos} → ${ahoraObj.hidratos} g · ${ahoraObj.cambioSemanalKg} kg/sem`);
ok(Math.abs(ahoraObj.kcal / antes.kcal - 1.05 / 0.85) < 0.03, `Unas ${ahoraObj.kcal - antes.kcal} kcal más al día: del −15 % al +5 % sobre lo que gastas`);
ok(Math.abs(ahoraObj.proteina - 89 * 1.9) <= 2, 'La proteína sigue en 1,9 g por kilo (no sube por el riñón)');
ok(ahoraObj.hidratos > antes.hidratos, 'Lo que sube va sobre todo a hidratos');
ok(ahoraObj.cambioSemanalKg > 0 && ahoraObj.cambioSemanalKg <= 0.15, `Sube despacio: ${ahoraObj.cambioSemanalKg} kg por semana (unos 0,6 kg al mes como mucho)`);

actualizar((x) => { x.perfil = { ...x.perfil, objetivo: 'mantener' }; });
volumen2026();
ok(get(estado).perfil.objetivo === 'mantener', 'Una sola vez: lo que cambies en Tu perfil se respeta');
actualizar((x) => { x.perfil = { ...x.perfil, objetivo: 'ganar' }; });

// Táper: el martes, el jueves y el sábado se come lo cocinado el día antes
const plan = generarPlan(get(estado).perfil, calcularObjetivos(get(estado).perfil), { inicio: '2026-12-21', dias: 7, semilla: 7 });
const comida = (d) => plan.dias[d].comidas.find((c) => c.franja === 'comida')?.recetaId;
ok([1, 3, 5].every((d) => comida(d) && comida(d) === comida(d - 1)), 'Martes, jueves y sábado: táper con la comida del día anterior');

// Despertar
despertar2026();
ok(get(estado).perfil.despertar === '08:00', 'Hasta el domingo 20 sigue a las 8:00');
ahora = '2026-12-21T07:30:00';
despertar2026();
ok(get(estado).perfil.despertar === '07:30', 'Desde el lunes 21-dic, a las 7:30');
actualizar((x) => { x.perfil = { ...x.perfil, despertar: '07:15' }; });
despertar2026();
ok(get(estado).perfil.despertar === '07:15', 'Una sola vez: si lo cambias luego, se respeta');

console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
