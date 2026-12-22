// Prueba del 22-dic: entrenos tipo CrossFit en su gimnasio hasta el 6-ene, comidas de Navidad libres, 10 km por la
// tarde, matcha en vez de café, merienda ligera antes de entrenar y atún dos veces por semana.
const REAL = Date;
let ahora = '2026-12-22T09:00:00';
globalThis.Date = class extends REAL {
  constructor(...a) { super(...(a.length ? a : [ahora])); }
  static now() { return new REAL(ahora).getTime(); }
};
const get = (s) => { let v; s.subscribe((x) => (v = x))(); return v; };
const { estado, actualizar } = await import('../src/stores/estado.js');
const A = await import('../src/lib/acciones.js');
const { macrosComida, calcularObjetivos } = await import('../src/lib/nutricion.js');
const { planDe } = await import('../src/lib/hyrox/index.js');
const { fijarPerfilRecetas } = await import('../src/lib/sustituciones.js');
const { listaCompra } = await import('../src/lib/compra.js');
const { recomendaciones, recordatoriosDia } = await import('../src/lib/salud.js');

let fallos = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) fallos++; };
const perfil = { sexo: 'h', edad: 30, altura: 178, peso: 88, grasa: 15.9, trabajo: 'no', despertar: '07:30', dormir: '23:30', pasos: 'normal', entrena: true, deportes: ['fuerza', 'carrera', 'hiit'], diasEntreno: [1, 2, 3, 5, 6], horaEntreno: '10:00', duracionEntreno: 60, intensidad: 'moderada', objetivo: 'ganar', ritmo: 'suave', sobras: true, comidas: 5, recena: true, hambreTarde: true, alergias: ['cacahuete', 'nueces', 'avellana', 'anacardo', 'verdura_cruda', 'fruta_piel'], noMeGusta: ['lentejas', 'garbanzos', 'pimiento_rojo'], dieta: 'omnivora', condiciones: [], leche: 'avena', whey: true, proteinaKg: 1.9, aparatos: ['microondas', 'airfryer', 'plancha', 'olla'] };
const config = { inicio: '2026-11-16', fechaCarrera: null, categoria: 'doubles', nivel: 'intermedio', dias: [1, 2, 3, 5, 6], hora: '10:00', material: {}, lesiones: [], marcas: { t5k: 1440, tMedia: 7200 }, enfoque: 'hyrox', exigencia: 'exigente', crossfit: { dias: [1, 2, 4], hora: '18:30', desde: '2026-12-14', accesorios: [1, 4] }, hyroxPrep: { dias: [3, 5], hora: '18:30', desde: '2026-12-14' } };
actualizar((e) => { e.perfil = perfil; e.hyrox = { config, registros: { 's5-cf1': { estado: 'completa', rpe: 8, fecha: '2026-12-21', duracion: 60 } }, movidas: {} }; e.agenda = { eventos: [{ id: 'diezk-2026-12-31', fecha: '2026-12-31', hora: '09:00', km: 10, nombre: '10 km' }], viajes: [] }; e.migraciones = {}; });
fijarPerfilRecetas(perfil);
A.crearPlan('2026-12-21');
A.ponerEnMenu(3, 'cena', 'salmon-airfryer-arroz-esparragos'); A.ponerEnMenu(4, 'cena', 'salmon-airfryer-arroz-esparragos'); A.ponerEnMenu(1, 'cena', 'salmon-airfryer-arroz-esparragos');
const hoyAntes = JSON.stringify(get(estado).plan.dias[1].comidas.map((c) => c.recetaId));
A.navidad2026();
fijarPerfilRecetas(get(estado).perfil);
A.reajustarPlan();

const dias = (e = get(estado)) => { const m = {}; for (const s of planDe(e).sesiones) (m[s.fecha] ||= []).push(s); return m; };
let d = dias();
ok(!(d['2026-12-22'] || []).length, 'Hoy, 22-dic, sin entreno');
const esperado = { '2026-12-23': 'Press banca', '2026-12-24': 'Rodaje', '2026-12-25': 'Rodaje', '2026-12-26': 'Sentadilla', '2026-12-27': 'Dominadas', '2026-12-28': 'Press militar', '2026-12-30': 'Torso corto', '2026-12-31': '10 km', '2027-01-01': 'Rodaje', '2027-01-02': 'Sentadilla', '2027-01-04': 'Press banca', '2027-01-05': 'Sentadilla frontal' };
for (const [f, t] of Object.entries(esperado)) ok(d[f]?.length === 1 && d[f][0].titulo.startsWith(t), `${f}: ${d[f]?.map((s) => `${s.hora} ${s.titulo} (${s.duracion} min)`).join(' + ')}`);
ok(['2026-12-29', '2027-01-03', '2027-01-06'].every((f) => !d[f]), 'Descanso el 29, el 3 y el 6');
ok(['2026-12-14', '2026-12-15', '2026-12-17'].every((f) => !d[f]), 'Sin las clases del box a las que no fue');
ok(d['2026-12-21']?.length === 1, 'Lo que registró antes no se pierde');
A.temporada2027();
const conT = dias();
ok(conT['2027-01-07']?.[0].enCasa && conT['2027-01-07'][0].temporada === 'J' && conT['2027-01-11']?.[0].temporada === 'L', 'Desde el jueves 7, la temporada en su gimnasio');
const banca = d['2026-12-23'][0];
ok(banca.ejercicios[0].id === 'press_banca' && banca.ejercicios[0].series === 5 && banca.ejercicios.every((x) => x.nombre && x.grupo) && banca.bloques.at(-1).titulo === 'WOD', 'Cada entreno, con sus ejercicios para apuntar kilos y el WOD al final');
ok(d['2026-12-31'][0].hora === '18:00', 'El 10 km, por la tarde');
actualizar((x) => { x.hyrox.movidas = { [banca.id]: '2026-12-22' }; });
d = dias();
ok(d['2026-12-22']?.[0].id === banca.id && !d['2026-12-23'], 'Se pueden mover de día');
actualizar((x) => { x.hyrox.movidas = {}; x.hyrox.registros[banca.id] = { estado: 'completa', rpe: 8, duracion: 70, fecha: '2026-12-23' }; });
ok(dias()['2026-12-23'].length === 1, 'Y al registrarlos no salen repetidos');

const plan = () => get(estado).plan;
const comida = (f, fr) => plan().dias.find((x) => x.fecha === f)?.comidas.find((c) => c.franja === fr);
ok(comida('2026-12-24', 'cena').libre === true && comida('2026-12-25', 'comida').libre === true && !comida('2026-12-24', 'comida').libre, 'Libres: cena del 24 y comida del 25');
ok(JSON.stringify(plan().dias[1].comidas.map((c) => c.recetaId)) === hoyAntes, 'El menú de hoy no cambia de platos');
ok(plan().dias.slice(2).every((x) => x.comidas.every((c) => c.libre || !c.ingredientes.some((i) => /salmon|merluza|langostino/.test(i.a)))) && !JSON.stringify(listaCompra({ ...plan(), dias: plan().dias.slice(2) })).match(/salmon|merluza|langostino/), 'Desde mañana, el menú ya hecho se queda sin salmón');
// Más proteína antes de dormir: desde mañana, y el menú de hoy igual
{
  const datos = () => { const g = {}; for (const x of plan().dias.filter((y) => y.fecha > '2026-12-22')) for (const c of x.comidas) (g[c.franja] ||= []).push(macrosComida(c.ingredientes).p); return Object.fromEntries(Object.entries(g).map(([k, l]) => [k, Math.round(l.reduce((a, b) => a + b, 0) / l.length)])); };
  const hoyMenu = () => JSON.stringify(plan().dias.find((x) => x.fecha === '2026-12-22').comidas);
  A.reajustarPlan(); const antes = datos(); const h = hoyMenu();
  A.proteinaNoche2026(); A.proteinaNoche2026(); A.reajustarPlan(); A.reajustarPlan(); const luego = datos();
  console.log('  proteína por toma', JSON.stringify(antes), '→', JSON.stringify(luego));
  ok(luego.recena >= 25 && luego.recena <= 35 && luego.comida < antes.comida, 'Antes de dormir, unos 30 g de proteína que salen de la comida');
  const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  ok(Math.abs(total(luego) - total(antes)) <= 8, 'El total del día no cambia');
  ok(hoyMenu() === h, 'El menú de hoy, igual');
}
ok(comida('2026-12-23', 'merienda').recetaId === 'tostadas-miel-pavo', 'Y mañana, antes de entrenar, tostadas con miel');
const usados = (p) => Object.fromEntries([...listaCompra(p).grupos.flatMap((g) => g.items), ...listaCompra(p).despensa].map((i) => [i.id, i.gramos]));
const sin = structuredClone(plan()); for (const x of sin.dias) x.comidas = x.comidas.filter((c) => !c.libre);
ok(JSON.stringify(usados(plan())) === JSON.stringify(usados(sin)), 'Lo libre no entra en la compra');
A.ponerEnMenu(3, 'cena', 'tortilla-patata-calabacin'); A.reajustarPlan();
const cambiada = comida('2026-12-24', 'cena');
ok(cambiada.recetaId === 'tortilla-patata-calabacin' ? !cambiada.libre : true, 'Si pones un plato en una comida libre, se respeta');

const recs = recomendaciones(get(estado).perfil, calcularObjetivos(get(estado).perfil));
const rec = recordatoriosDia(recs, [{ id: 'desayuno', horaTexto: '08:00' }], { inicio: '18:30' });
ok(!recs.suplementos.some((s) => s.id === 'cafeina') && rec.some((r) => r.id === 'matcha' && r.hora === '08:00'), 'Sin café: matcha con el desayuno');
const conCafe = recomendaciones({ ...perfil }, calcularObjetivos(perfil));
ok(!recordatoriosDia(conCafe, [], { inicio: '18:30' }).some((r) => r.id === 'cafeina') && recordatoriosDia(conCafe, [], { inicio: '10:00' }).some((r) => r.id === 'cafeina'), 'Y a nadie se le recuerda la cafeína si entrena por la tarde');

// Semanas nuevas: merienda ligera, atún y nada de otro pescado
const pre = [], fibra = [], atunes = [], elegidas = {}, kcal = [], objs = []; let otros = 0;
for (const lunes of ['2026-12-28', '2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01']) {
  ahora = `${lunes}T07:00:00`; A.trabajo2027(); A.crearPlan(lunes);
  let n = 0;
  for (const x of plan().dias) {
    for (const c of x.comidas) {
      if (['comida', 'cena'].includes(c.franja) && c.ingredientes.some((i) => i.a === 'atun_natural')) n++;
      if (c.ingredientes.some((i) => /salmon|merluza|langostino/.test(i.a))) otros++;
      if (c.etiqueta === 'pre' && c.franja === 'merienda' && x.sesion?.inicio === '18:30') { const m = macrosComida(c.ingredientes); pre.push(Math.round(m.kcal)); fibra.push(Math.round(m.f || 0)); if (m.kcal > 380 || m.kcal < 240) console.log('  ', x.fecha, c.recetaId, Math.round(m.kcal), JSON.stringify(c.ingredientes)); elegidas[c.recetaId] = (elegidas[c.recetaId] || 0) + 1; }
    }
    kcal.push(x.comidas.reduce((s, c) => s + macrosComida(c.ingredientes).kcal, 0)); objs.push(x.objetivo.kcal);
  }
  atunes.push(n);
}
console.log('  merienda kcal', pre.join(' '), '\n  fibra', fibra.join(' '), '\n ', elegidas, '\n  atún', atunes.join(' '));
ok(pre.length > 15 && pre.every((k) => k >= 240 && k <= 380), 'Merienda antes de entrenar de unas 300-350 kcal');
ok(fibra.every((f) => f <= 9), 'Con poca fibra');
ok(atunes.every((n) => n >= 2 && n <= 3) && !otros, 'Atún 2 veces por semana (3 si repite táper) y ningún otro pescado');
const desv = kcal.map((k, i) => k / objs[i] - 1); const media = desv.reduce((a, b) => a + b, 0) / desv.length;
ok(Math.abs(media) < 0.04, `El día sigue cuadrando con el objetivo (${(media * 100).toFixed(1)} %)`);
ok(get(estado).perfil.trabajo === 'sentado', 'Desde el 25-ene, horario de oficina');
console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
