// Prueba del 13-dic: Sergio se apunta a CrossFit 3 días (sustituye la fuerza y las estaciones; se quedan la carrera
// y el torso) y, del buzón, pimiento verde en vez de rojo, la ternera oriental favorita, manzana y pera peladas y
// como mucho un plátano al día.
const REAL = Date;
const ahora = '2026-12-13T09:00:00';
globalThis.Date = class extends REAL {
  constructor(...a) { super(...(a.length ? a : [ahora])); }
  static now() { return new REAL(ahora).getTime(); }
};
const get = (s) => { let v; s.subscribe((x) => (v = x))(); return v; };
const { estado, actualizar } = await import('../src/stores/estado.js');
const { crossfit2026, fruta2026, crearPlan } = await import('../src/lib/acciones.js');
const { planDe } = await import('../src/lib/hyrox/index.js');
const { adaptarReceta, fijarPerfilRecetas } = await import('../src/lib/sustituciones.js');
const { recetaPorId } = await import('../src/lib/planificador.js');

let fallos = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) fallos++; };
const perfil = { sexo: 'h', edad: 30, altura: 178, peso: 89, grasa: 14.1, trabajo: 'no', despertar: '07:00', dormir: '23:30', pasos: 'normal', entrena: true, deportes: ['fuerza', 'carrera', 'hiit'], diasEntreno: [1, 2, 3, 5, 6], horaEntreno: '10:00', duracionEntreno: 60, intensidad: 'moderada', objetivo: 'perder', ritmo: 'suave', comidas: 5, recena: true, alergias: ['fruta_piel'], noMeGusta: ['lentejas', 'garbanzos'], dieta: 'omnivora', condiciones: [], leche: 'avena', whey: true, proteinaKg: 1.9, hambreTarde: true };
const config = { inicio: '2026-11-16', fechaCarrera: null, categoria: 'doubles', nivel: 'intermedio', dias: [1, 2, 3, 5, 6], hora: '10:00', material: {}, lesiones: [], marcas: { t5k: 1440, tMedia: 7200 }, enfoque: 'hyrox', exigencia: 'exigente', natacion: null, torso: { dias: [2, 4], hora: '18:00' }, espalda: false, masCarrera: { dias: [4], hora: '10:00' } };
actualizar((e) => { e.perfil = perfil; e.hyrox = { config, registros: {}, movidas: {} }; e.agenda = { eventos: [{ id: 'diezk-2026-12-31', fecha: '2026-12-31', hora: '09:00', km: 10, nombre: '10 km' }], viajes: [] }; e.migraciones = {}; e.favoritas = []; });

// CrossFit
crossfit2026();
ok(get(estado).hyrox.config.crossfit?.dias.join() === '1,3,5' && get(estado).hyrox.config.crossfit.hora === '18:00' && get(estado).perfil.despertar === '08:00', 'CrossFit lunes, miércoles y viernes a las 18:00 y a levantarse a las 8:00 (se cambia en Configurar y en Tu perfil)');
actualizar((x) => { x.hyrox.config.crossfit = { dias: [2, 4, 6], hora: '19:00' }; });
crossfit2026();
ok(get(estado).hyrox.config.crossfit.dias.join() === '2,4,6', 'Una sola vez: sus días de verdad, cuando los ponga, se respetan');
actualizar((x) => { x.hyrox.config.crossfit = { dias: [1, 3, 5], hora: '18:00', desde: '2026-12-14' }; });
const plan = planDe(get(estado));
const pasada = plan.semanas.find((x) => x.lunes === '2026-12-07');
ok(!pasada.sesiones.some((s) => s.tipo === 'crossfit') && pasada.sesiones.some((s) => s.tipo === 'fuerza') && get(estado).hyrox.config.crossfit.desde === '2026-12-14', 'La semana del 7-dic, ya pasada, se queda como era: el CrossFit empieza el lunes 14');
const futuras = plan.semanas.filter((w) => w.lunes >= '2026-12-14');
ok(!futuras.some((w) => w.sesiones.some((s) => ['fuerza', 'estaciones', 'compromised', 'simulacro'].includes(s.tipo))), 'Sin fuerza, estaciones, compromised ni simulacro: los cubre el box');
const w = futuras[0];
const tipos = (f) => w.sesiones.filter((s) => s.fecha === f).map((s) => `${s.hora} ${s.tipo}`).join(' + ');
ok(tipos('2026-12-14') === '18:00 crossfit' && tipos('2026-12-16') === '18:00 crossfit' && tipos('2026-12-18') === '18:00 crossfit', 'Lunes, miércoles y viernes: CrossFit por la tarde');
ok(tipos('2026-12-15') === '10:00 series + 18:00 torso' && tipos('2026-12-17') === '10:00 rodaje + 18:00 torso' && tipos('2026-12-19') === '10:00 largo', 'Se quedan las series, el rodaje, el largo y el torso');
ok(futuras.filter((x) => x.lunes !== '2026-12-28').every((x) => x.sesiones.some((s) => s.tipo === 'largo')), 'Todas las semanas con su largo (el simulacro pasa a largo; la del 10 km, rodaje suave tras la carrera)');
const desc = futuras.find((x) => x.deload);
ok(desc && desc.sesiones.filter((s) => s.tipo === 'crossfit').every((s) => s.rpe === 7 && /descarga/.test(s.titulo)), 'En descarga, CrossFit más suave (esfuerzo 7)');
const tras = plan.sesiones.find((s) => s.fecha === '2027-01-01' && s.tipo === 'crossfit');
ok(tras && /suave/.test(tras.titulo) && tras.rpe === 6, `El día después del 10 km: «${tras?.titulo}»`);

// Fruta y pimiento
fruta2026();
const e = get(estado);
ok(e.perfil.noMeGusta.includes('pimiento_rojo') && e.favoritas.includes('ternera-pimientos-arroz'), 'Pimiento rojo en «No me gusta» y la ternera oriental, favorita');
const ternera = adaptarReceta(recetaPorId['ternera-pimientos-arroz'] ?? recetaPorId.ternera_pimientos_arroz, e.perfil);
ok(ternera.ingredientes.some((i) => i.a === 'pimiento_verde') && !ternera.ingredientes.some((i) => i.a === 'pimiento_rojo'), 'La ternera oriental, con pimiento verde');
const manz = adaptarReceta(recetaPorId['yogur-manzana-canela'], e.perfil);
ok(manz.ingredientes.some((i) => i.a === 'manzana_pelada') && /manzana pelada/.test(manz.nombre), `Con alergia a la piel, la manzana sale pelada: «${manz.nombre}»`);
fijarPerfilRecetas(e.perfil);
crearPlan('2026-12-14');
const dias = get(estado).plan.dias;
const platanos = dias.map((d) => d.comidas.filter((c) => c.ingredientes.some((i) => i.a === 'platano')).length);
ok(platanos.every((n) => n <= 1), `Como mucho un plátano al día: ${platanos.join(', ')}`);
const frutas = new Set(dias.flatMap((d) => d.comidas.flatMap((c) => c.ingredientes.map((i) => i.a))).filter((a) => ['mandarina', 'naranja', 'kiwi', 'manzana_pelada', 'pera_pelada', 'arandanos', 'frutos_rojos_congelados'].includes(a)));
ok(frutas.size >= 3, `Fruta variada en la semana: ${[...frutas].join(', ')}`);
ok(!dias.some((d) => d.comidas.some((c) => c.ingredientes.some((i) => ['pimiento_rojo', 'manzana', 'pera'].includes(i.a)))), 'Ni pimiento rojo ni manzana o pera con piel en el menú');

console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
globalThis.Date = REAL;
process.exit(fallos ? 1 : 0);
