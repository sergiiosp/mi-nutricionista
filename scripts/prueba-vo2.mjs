// Prueba de las notas del buzón del 27-nov y 2-dic: las series del martes rotan los métodos de VO2 máx que guardó
// Sergio, la natación se cambia por torso y brazos (lunes espalda y bíceps con el curl en escalera; viernes pecho,
// hombro y tríceps) y la tortita de avena se hace al microondas con una onza de chocolate negro.
const REAL = Date;
const ahora = '2026-12-02T09:00:00';
globalThis.Date = class extends REAL {
  constructor(...a) { super(...(a.length ? a : [ahora])); }
  static now() { return new REAL(ahora).getTime(); }
};
const get = (s) => { let v; s.subscribe((x) => (v = x))(); return v; };
const { estado, actualizar } = await import('../src/stores/estado.js');
const { fuerza2026 } = await import('../src/lib/acciones.js');
const { planDe } = await import('../src/lib/hyrox/index.js');
const { recetaPorId } = await import('../src/lib/planificador.js');
const { ALIMENTOS } = await import('../src/data/alimentos.js');
const { PRECIOS } = await import('../src/data/precios.js');

let fallos = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) fallos++; };
const perfil = { sexo: 'h', edad: 30, altura: 178, peso: 89.55, grasa: 14.4, trabajo: 'no', entrena: true, diasEntreno: [1, 2, 3, 5, 6], horaEntreno: '10:00', objetivo: 'perder', ritmo: 'moderado', comidas: 4, alergias: [], noMeGusta: [], dieta: 'omnivora' };
const config = { inicio: '2026-11-16', fechaCarrera: null, categoria: 'doubles', nivel: 'intermedio', dias: [1, 2, 3, 5, 6], hora: '10:00', material: {}, lesiones: [], marcas: { t5k: 1440 }, enfoque: 'hyrox', exigencia: 'exigente', natacion: { dias: [1, 5], hora: '18:00' }, espalda: true, masCarrera: { dias: [4], hora: '10:00' } };
actualizar((e) => { e.perfil = perfil; e.hyrox = { config, registros: {}, movidas: {} }; e.agenda = { eventos: [{ id: 'diezk-2026-12-31', fecha: '2026-12-31', hora: '09:00', km: 10, nombre: '10 km' }], viajes: [] }; e.migraciones = {}; });

// Natación fuera, torso dentro (una sola vez)
fuerza2026();
const c = get(estado).hyrox.config;
ok(!c.natacion && c.torso?.dias.join() === '1,5' && c.torso.hora === '18:00', 'Sin natación; torso y brazos lunes y viernes a las 18:00');
actualizar((x) => { x.hyrox.config.torso = null; });
fuerza2026();
ok(!get(estado).hyrox.config.torso, 'Una sola vez: si lo quita en Configurar, no vuelve');
actualizar((x) => { x.hyrox.config.torso = { dias: [1, 5], hora: '18:00' }; });

const plan = planDe(get(estado));
const semana = plan.semanas[2]; // la del 30-nov
const lunes = semana.sesiones.filter((s) => s.fecha === '2026-11-30');
const viernes = semana.sesiones.filter((s) => s.fecha === '2026-12-04');
const torL = lunes.find((s) => s.tipo === 'torso');
const torV = viernes.find((s) => s.tipo === 'torso');
ok(!plan.sesiones.some((s) => s.tipo === 'natacion'), 'Ninguna natación en el plan');
ok(torL?.hora === '18:00' && /espalda y bíceps/.test(torL.titulo) && lunes.some((s) => s.tipo === 'fuerza' && s.hora === '10:00'), `Lunes: fuerza a las 10:00 y «${torL?.titulo}» a las 18:00`);
ok(torV?.hora === '18:00' && /pecho, hombro y tríceps/.test(torV.titulo), `Viernes: «${torV?.titulo}» a las 18:00`);
ok(torL.ejercicios.some((x) => x.id === 'curl_escalera' && x.series === 2 && x.reps === '3-4-5-6-7') && torL.notas.some((n) => /escalera/.test(n) && /2:30/.test(n)), 'Curl en escalera: 2 rondas de 3-4-5-6-7, 15 s entre escalones y 2:30 entre rondas');
ok(semana.sesiones.filter((s) => ['fuerza', 'torso'].includes(s.tipo)).length === 4, 'Cuatro sesiones de fuerza a la semana (antes, dos)');
ok(torL.duracion >= 45 && torL.duracion <= 75, `Torso de ${torL.duracion} min`);

// Series: cada semana un método de VO2 máx distinto
const series = plan.semanas.slice(0, 9).map((w) => w.sesiones.find((s) => s.tipo === 'series')?.titulo || '—');
console.log('  ' + series.map((t, i) => `semana ${i + 1}: ${t}`).join('\n  '));
ok(/400 m/.test(series[0]) && /30\/15/.test(series[1]) && /Fartlek/.test(series[2]) && /15\/15/.test(series[3]), 'En la base: 8×400, 30/15, fartlek 3′/1′ y 15/15');
ok(series.slice(5, 9).some((t) => /4×4 noruego/.test(t)) && series.slice(5, 9).some((t) => /× 1 km/.test(t)), 'En la construcción: 4×4 noruego y 5×1 km');
const cuatro = plan.sesiones.find((s) => /4×4 noruego/.test(s.titulo));
ok(cuatro.bloques[0].lineas.some((l) => /90-95 %/.test(l) && /ppm/.test(l)) && cuatro.bloques[0].lineas.some((l) => /3 min de trote/.test(l)), '4×4: 4 min al 90-95 % del pulso máximo y 3 min de trote');
const fart = plan.sesiones.find((s) => /Fartlek/.test(s.titulo));
ok(fart.bloques.some((b) => /Tabata/.test(b.titulo) && b.lineas.some((l) => /20 s a tope \/ 10 s/.test(l))), 'El fartlek remata con un Tabata opcional (20/10 × 8)');
const q = plan.sesiones.find((s) => /15\/15/.test(s.titulo) && !s.historica);
ok(/^(15|20) min/.test(q.titulo), `15/15 de 20 min (15 en descarga): «${q.titulo}»`);
ok(plan.semanas.slice(0, 9).every((w) => w.sesiones.filter((s) => ['series', 'umbral'].includes(s.tipo)).length <= 1), 'Un solo día de calidad de carrera por semana');

// Tortita al microondas con chocolate negro
const r = recetaPorId['tortitas-avena-claras'];
ok(r.ingredientes.some((x) => x.a === 'chocolate_negro' && x.g === 10) && r.pasos.some((p) => /1 min 30 s a 800 W/.test(p)), 'Tortita: onza de chocolate negro y 1:30 a 800 W');
ok(PRECIOS[ALIMENTOS.chocolate_negro.mercadona]?.precio > 0, 'El chocolate negro 85 % tiene precio de Mercadona');

console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
globalThis.Date = REAL;
process.exit(fallos ? 1 : 0);
