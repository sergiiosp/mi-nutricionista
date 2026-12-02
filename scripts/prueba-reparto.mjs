// Prueba del reparto que eligió Sergio el 2-dic tras «¿tiene sentido fuerza A y torso B el mismo día y luego nada?»:
// torso martes y jueves por la tarde, la fuerza de la mañana solo de pierna o de cadera, ritmos con su carrera real
// y su medio maratón, como mucho +15 % de km por semana y la semana del 10 km sin prisa después de la carrera.
const REAL = Date;
const ahora = '2026-12-02T09:00:00';
globalThis.Date = class extends REAL {
  constructor(...a) { super(...(a.length ? a : [ahora])); }
  static now() { return new REAL(ahora).getTime(); }
};
const get = (s) => { let v; s.subscribe((x) => (v = x))(); return v; };
const { estado, actualizar } = await import('../src/stores/estado.js');
const { reparto2026 } = await import('../src/lib/acciones.js');
const { planDe } = await import('../src/lib/hyrox/index.js');
const { ritmos, mmss } = await import('../src/lib/hyrox/ritmos.js');
const { EJERCICIOS } = await import('../src/data/hyrox.js');

let fallos = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) fallos++; };
const perfil = { sexo: 'h', edad: 30, altura: 178, peso: 89.55, grasa: 14.4, trabajo: 'no', entrena: true, diasEntreno: [1, 2, 3, 5, 6], horaEntreno: '10:00', objetivo: 'perder', ritmo: 'moderado', comidas: 4, alergias: [], noMeGusta: [], dieta: 'omnivora' };
const config = {
  inicio: '2026-11-16', fechaCarrera: null, categoria: 'doubles', nivel: 'intermedio', dias: [1, 2, 3, 5, 6], hora: '10:00', material: {}, lesiones: [], marcas: { t5k: 1440 }, enfoque: 'hyrox', exigencia: 'exigente',
  natacion: null, torso: { dias: [1, 5], hora: '18:00' }, espalda: true, masCarrera: { dias: [4], hora: '10:00' },
  ultimaCarrera: { fecha: '2026-11-11', categoria: 'doubles', t5k: 1440, km: [274, 277, 319, 306, 306, 313, 306, 314], estaciones: { ski: 254, push: 134, pull: 233, bbj: 151, row: 269, farmers: 107, lunges: 236, wallballs: 241 }, roxzone: 329 },
  objetivo: { categoria: 'doubles', km: Array(8).fill(270), estaciones: { ski: 225, push: 115, pull: 170, bbj: 130, row: 230, farmers: 85, lunges: 185, wallballs: 195 }, roxzone: 225 },
};
actualizar((e) => { e.perfil = perfil; e.hyrox = { config, registros: {}, movidas: {} }; e.agenda = { eventos: [{ id: 'diezk-2026-12-31', fecha: '2026-12-31', hora: '09:00', km: 10, nombre: '10 km' }], viajes: [] }; e.migraciones = {}; });

reparto2026();
const c = get(estado).hyrox.config;
ok(c.torso.dias.join() === '2,4' && c.espalda === false && c.marcas.tMedia === 7200, 'Torso martes y jueves, sin «Más espalda» y con su medio maratón (2:00)');
actualizar((x) => { x.hyrox.config.torso = { dias: [1, 3], hora: '19:00' }; });
reparto2026();
ok(get(estado).hyrox.config.torso.dias.join() === '1,3', 'Una sola vez: lo que cambie luego en Configurar se respeta');
actualizar((x) => { x.hyrox.config.torso = { dias: [2, 4], hora: '18:00' }; });

// Ritmos
const r = ritmos(get(estado).hyrox.config, perfil);
ok(mmss(r.hyrox) === '5:02' && mmss(r.hyroxObjetivo) === '4:30', `Ritmo HYROX ${mmss(r.hyrox)} (el de su carrera; antes 5:34) camino de ${mmss(r.hyroxObjetivo)}`);
ok(mmss(r.z2) === '6:39' && mmss(r.umbral) === '5:28', `Zona 2 a ${mmss(r.z2)} y umbral a ${mmss(r.umbral)} con su medio maratón (antes 6:14 y 5:08)`);
ok(mmss(r.intervalo) === '4:45' && mmss(r.cortas) === '4:31', 'Los ritmos de VO2 siguen saliendo de su 5 km');

// La semana
const plan = planDe(get(estado));
const w = plan.semanas[2];
const dia = (f) => w.sesiones.filter((s) => s.fecha === f).map((s) => `${s.hora} ${s.tipo}`).join(' + ');
ok(dia('2026-11-30') === '10:00 fuerza', `Lunes: solo fuerza de pierna (${dia('2026-11-30')})`);
ok(dia('2026-12-01') === '10:00 series + 18:00 torso' && dia('2026-12-03') === '10:00 rodaje + 18:00 torso', 'Martes: series y torso B por la tarde; jueves: rodaje y torso A por la tarde');
ok(dia('2026-12-04') === '10:00 fuerza', 'Viernes: solo fuerza de cadera');
const fuerzas = w.sesiones.filter((s) => s.tipo === 'fuerza');
const superior = fuerzas.flatMap((s) => s.ejercicios).filter((x) => ['espalda', 'pecho', 'hombro', 'biceps', 'triceps'].includes(EJERCICIOS[x.id]?.grupo));
ok(!superior.length && /pierna/.test(fuerzas[0].titulo) && /cadera/.test(fuerzas[1].titulo), `La fuerza de la mañana, sin tren superior (${fuerzas.map((s) => s.titulo).join(' · ')})`);
const series = {};
for (const s of w.sesiones) for (const x of s.ejercicios || []) { const g = EJERCICIOS[x.id]?.grupo; series[g] = (series[g] || 0) + x.series; }
ok(series.espalda <= 18 && series.pecho >= 10 && series.biceps >= 8, `Series a la semana: espalda ${series.espalda} (antes 28), pecho ${series.pecho}, bíceps ${series.biceps}`);
const carga = (f) => w.sesiones.filter((s) => s.fecha === f).reduce((a, s) => a + s.duracion * s.rpe, 0);
const cargas = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'].map(carga);
ok(Math.max(...cargas) < 1000, `Ningún día pasa de 1.000 de carga (antes 1.080): ${cargas.join(' · ')}`);

// Específica: 1 km a ritmo HYROX que se acerca al objetivo
const esp = plan.sesiones.filter((s) => /a ritmo HYROX$/.test(s.titulo)).map((s) => s.bloques[0].lineas[0]);
ok(esp.length && esp.every((l) => /Ritmo HYROX: 4:(4\d|5\d)\/km/.test(l)), `Series de la fase específica entre 4:40 y 4:59 (${esp.join(', ')})`);

// Como mucho +15 % de km sobre la semana más larga anterior
const RUN = ['rodaje', 'series', 'umbral', 'largo', 'compromised', 'simulacro', 'popular'];
const km = plan.semanas.map((x) => x.sesiones.filter((s) => RUN.includes(s.tipo)).reduce((a, s) => a + (s.distancia || 0), 0));
const saltos = plan.semanas.map((x, i) => (i && !x.deload && x.lunes > '2026-12-02' ? km[i] / Math.max(...km.slice(0, i).filter((_, j) => !plan.semanas[j].deload)) : 1));
ok(saltos.every((s) => s <= 1.16), `Km por semana: ${km.map((k) => k.toFixed(0)).join(', ')} (nunca más de +15 %)`);

// Semana del 10 km (jueves 31): el viernes, fuerza ligera; el sábado, 45 min suaves
const vie = plan.sesiones.filter((s) => s.fecha === '2027-01-01');
const sab = plan.sesiones.filter((s) => s.fecha === '2027-01-02');
ok(vie.every((s) => s.tipo !== 'fuerza' || /ligera/.test(s.titulo)) && sab.every((s) => s.tipo === 'rodaje' && s.duracion <= 45), `Tras el 10 km: ${[...vie, ...sab].map((s) => `${s.titulo} (${s.duracion}′)`).join(' · ')}`);

// Comida: 5 tomas con post-entreno, cena de verdad y déficit del −15 % (una sola vez)
const { comida2026, crearPlan } = await import('../src/lib/acciones.js');
const { calcularObjetivos, macrosComida } = await import('../src/lib/nutricion.js');
const { fijarPerfilRecetas } = await import('../src/lib/sustituciones.js');
actualizar((x) => { x.perfil = { ...x.perfil, comidas: 4, ritmo: 'moderado', hambreTarde: true, proteinaKg: 1.9, recena: true, despertar: '07:00', dormir: '23:30' }; });
const kcalAntes = calcularObjetivos(get(estado).perfil).kcal;
comida2026();
const pf = get(estado).perfil;
ok(pf.comidas === 5 && pf.ritmo === 'suave', '5 tomas y déficit suave (−15 %)');
const kcalAhora = calcularObjetivos(pf).kcal;
ok(kcalAhora > kcalAntes && kcalAhora - kcalAntes < 250, `Algo más de comida al día: ${kcalAntes} → ${kcalAhora} kcal`);
actualizar((x) => { x.perfil.comidas = 4; });
comida2026();
ok(get(estado).perfil.comidas === 4, 'Una sola vez: si vuelve a 4 comidas en Tu perfil, se respeta');
actualizar((x) => { x.perfil.comidas = 5; });
fijarPerfilRecetas(get(estado).perfil);
crearPlan('2026-12-02');
const menu = get(estado).plan.dias.slice(0, 7);
const lunesMenu = menu.find((d) => d.fecha === '2026-12-07') || menu[0];
const media = menu.filter((d) => planDe(get(estado)).porFecha[d.fecha]?.some((s) => s.hora === '10:00')).map((d) => d.comidas.find((c) => c.franja === 'media'));
ok(media.length && media.every((c) => c && c.hora >= '10:45' && c.hora <= '11:45'), `Post-entreno a media mañana los días de entreno a las 10:00 (${media.map((c) => c?.hora).join(', ')})`);
const reparto = menu.map((d) => { const k = (f) => macrosComida(d.comidas.find((c) => c.franja === f)?.ingredientes || []); const tot = d.comidas.reduce((a, c) => a + macrosComida(c.ingredientes).kcal, 0); return { comida: k('comida').kcal / tot, cena: k('cena').kcal / tot, pCena: k('cena').p }; });
ok(reparto.every((r) => r.comida <= 0.36 && r.cena >= 0.15), `La comida ya no se come el día: comida ${reparto.map((r) => Math.round(r.comida * 100)).join('/')} %, cena ${reparto.map((r) => Math.round(r.cena * 100)).join('/')} %`);
ok(reparto.every((r) => r.pCena >= 22), `Cena con proteína de verdad: ${reparto.map((r) => Math.round(r.pCena)).join(', ')} g (antes 17-23)`);

console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
globalThis.Date = REAL;
process.exit(fallos ? 1 : 0);
