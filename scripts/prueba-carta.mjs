// Prueba del 22-dic (carta nueva): sin pavo, brócoli, alubias ni pimiento rojo; ningún plato repetido en la semana
// salvo el táper, proteínas repartidas, cenas cortas entre semana, la sopa del domingo y su caldo cada noche.
const REAL = Date;
let ahora = '2026-12-22T09:00:00';
globalThis.Date = class extends REAL {
  constructor(...a) { super(...(a.length ? a : [ahora])); }
  static now() { return new REAL(ahora).getTime(); }
};
const get = (s) => { let v; s.subscribe((x) => (v = x))(); return v; };
const { estado, actualizar } = await import('../src/stores/estado.js');
const A = await import('../src/lib/acciones.js');
const { recetaPorId, familiaPlato, sumarDias } = await import('../src/lib/planificador.js');
const { macrosComida, recetaPermitida } = await import('../src/lib/nutricion.js');
const { fijarPerfilRecetas } = await import('../src/lib/sustituciones.js');
const { listaCompra } = await import('../src/lib/compra.js');
const { planBatch } = await import('../src/lib/batch.js');
const { RECETAS } = await import('../src/data/recetas.js');
const { RECETAS_CARTA } = await import('../src/data/recetas-carta.js');
const { ALIMENTOS, ESPECIAS } = await import('../src/data/alimentos.js');

let fallos = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) fallos++; };
const perfil = { sexo: 'h', edad: 30, altura: 178, peso: 88, grasa: 15.9, trabajo: 'no', despertar: '07:30', dormir: '23:30', pasos: 'normal', entrena: true, deportes: ['fuerza', 'carrera', 'hiit'], diasEntreno: [1, 2, 3, 5, 6], horaEntreno: '18:30', duracionEntreno: 75, intensidad: 'moderada', objetivo: 'ganar', ritmo: 'suave', sobras: true, comidas: 5, recena: true, hambreTarde: true, alergias: ['cacahuete', 'nueces', 'avellana', 'anacardo', 'verdura_cruda', 'fruta_piel'], noMeGusta: ['lentejas', 'garbanzos', 'pimiento_rojo', 'salmon', 'salmon_ahumado', 'merluza', 'langostino'], dieta: 'omnivora', condiciones: [], leche: 'avena', whey: true, proteinaKg: 1.9, recenaP: 0.25, matcha: true, preLigera: true, atunSemana: 2, preferidasPre: ['tostadas-miel-pavo', 'batido-avena-whey-frutos'], comidasLibres: [{ fecha: '2026-12-24', franja: 'cena' }], aparatos: ['microondas', 'airfryer', 'plancha', 'olla'] };
actualizar((e) => { e.perfil = perfil; e.hyrox = { config: { inicio: '2026-11-16', fechaCarrera: null, categoria: 'doubles', nivel: 'intermedio', dias: [1, 2, 3, 5, 6], hora: '18:30', material: {}, lesiones: [], marcas: { t5k: 1440 }, enfoque: 'hyrox', exigencia: 'exigente', temporada: { vista: '2026-12-14', desde: '2027-01-07', hasta: '2027-04-04' } }, registros: {}, movidas: {} }; e.favoritas = ['ternera-pimientos-arroz', 'pavo-curry-arroz']; });
fijarPerfilRecetas(get(estado).perfil);
const plan = () => get(estado).plan;
const FUERA = /pavo|brocoli|alubias|wok_verduras|salteado_verduras|pimiento_rojo|pimientos_asados|pimiento_congelado|verduras_asadas|parrillada|menestra|pisto|lentejas|garbanzos/;
const ids = (d) => JSON.stringify(d.comidas.map((c) => [c.recetaId, c.ingredientes]));

// 1. El menú ya hecho
A.crearPlan('2026-12-21');
const poner = (i, f, r) => ok(A.ponerEnMenu(i, f, r), `   (menú de prueba: ${r})`);
poner(1, 'comida', 'tofu-wok-arroz'); poner(2, 'comida', 'tofu-wok-arroz'); // hoy cocina táper para mañana
poner(4, 'comida', 'chili-ternera-arroz'); poner(5, 'comida', 'chili-ternera-arroz');
poner(1, 'cena', 'pavo-curry-arroz'); poner(5, 'cena', 'pavo-curry-arroz'); poner(6, 'cena', 'pollo-arroz-brocoli');
A.reajustarPlan();
const antes = structuredClone(plan());
A.carta2026(); fijarPerfilRecetas(get(estado).perfil); A.reajustarPlan();
ok(ids(plan().dias[1]) === ids(antes.dias[1]), 'El menú de hoy, exactamente igual');
ok(plan().dias[2].comidas.find((c) => c.franja === 'comida').recetaId === 'tofu-wok-arroz', 'El táper de mañana, que ya cocina hoy, se queda');
const luego = plan().dias.slice(3).flatMap((d) => d.comidas.filter((c) => !c.libre));
ok(luego.every((c) => !['tofu-wok-arroz', 'chili-ternera-arroz'].includes(c.recetaId) && !c.ingredientes.some((i) => FUERA.test(i.a))), `Desde pasado mañana, nada de lo que no quiere ${luego.filter((c) => c.ingredientes.some((i) => FUERA.test(i.a))).map((c) => `${c.recetaId}: ${c.ingredientes.filter((i) => FUERA.test(i.a)).map((i) => i.a)}`).join(', ')}`);
ok(plan().dias[5].comidas.find((c) => c.franja === 'cena').recetaId === 'pollo-curry-arroz' && plan().dias[6].comidas.find((c) => c.franja === 'cena').recetaId === 'pollo-ajillo-arroz-judias', 'El mismo plato, con pollo en vez de pavo y judías verdes en vez de brócoli');
const com = (i) => plan().dias[i].comidas.find((c) => c.franja === 'comida').recetaId;
ok(com(4) === com(5) && com(4) !== 'chili-ternera-arroz', `El chili de dos días cambia por un solo plato para los dos (${com(4)})`);
ok(plan().dias[3].comidas.find((c) => c.franja === 'cena').libre === true, 'La cena del 24 sigue libre');
const iguales = plan().dias.slice(2).every((d, k) => d.comidas.every((c) => { const a = antes.dias[k + 2].comidas.find((x) => x.franja === c.franja); return a.recetaId === c.recetaId || a.ingredientes.some((i) => FUERA.test(i.a)); }));
ok(iguales, 'Lo demás del menú no cambia de plato (ya está comprado)');
ok(get(estado).favoritas.join() === 'ternera-pimientos-arroz,pollo-curry-arroz' && get(estado).perfil.preferidasPre[0] === 'tostadas-miel-jamon', 'Favoritas y meriendas de antes de entrenar, con su versión nueva');
const uno = JSON.stringify(plan()); A.carta2026(); ok(uno === JSON.stringify(plan()), 'Solo se hace una vez');

// 2. Los platos nuevos
ok(RECETAS_CARTA.length === 14 && new Set(RECETAS.map((r) => r.id)).size === RECETAS.length, `14 platos nuevos y ningún id repetido (${RECETAS.length} en total)`);
ok(RECETAS_CARTA.every((r) => recetaPermitida(r, get(estado).perfil) && r.ingredientes.every((i) => ALIMENTOS[i.a]) && r.especias.every((x) => ESPECIAS[x])), 'Todos compatibles con sus alergias y gustos, con ingredientes que existen');
ok(!/pavo|br[oó]coli|jengibre|pimiento rojo/i.test(JSON.stringify(RECETAS_CARTA.map((r) => [r.nombre, r.pasos, r.consejo]))), 'Ni en el texto: sin pavo, brócoli, jengibre ni pimiento rojo');

ok(['wok_verduras', 'salteado_verduras', 'verduras_asadas', 'parrillada_verduras', 'pimientos_asados', 'pimiento_congelado'].every((x) => get(estado).perfil.noMeGusta.includes(x)), 'Fuera las bolsas de verdura con brócoli o pimiento rojo');

// 3. Ocho semanas seguidas
const total = {}; const fam = {}; const vistos = new Set(); const falla = { rep: [], dia: 0, fuera: 0, largas: [], sopa: 0, caldo: 0, p: [], kcal: [], atun: [] };
const N = Number(process.env.SEMANAS || 8);
for (let w = 0; w < N; w++) {
  const f = sumarDias('2027-01-11', 7 * w); ahora = `${f}T09:00:00`; A.crearPlan(f);
  const dias = plan().dias; const cuenta = {}; let largas = 0; let atun = 0;
  dias.forEach((d, i) => {
    const [a, b] = ['comida', 'cena'].map((x) => d.comidas.find((c) => c.franja === x));
    if (dias[i - 1]?.comidas.find((c) => c.franja === 'comida').recetaId !== a.recetaId) cuenta[a.recetaId] = (cuenta[a.recetaId] || 0) + 1;
    cuenta[b.recetaId] = (cuenta[b.recetaId] || 0) + 1;
    for (const c of [a, b]) { total[c.recetaId] = (total[c.recetaId] || 0) + 1; const k = familiaPlato(recetaPorId[c.recetaId]); fam[k] = (fam[k] || 0) + 1; vistos.add(c.recetaId); if (k === 'atun') atun++; }
    if (familiaPlato(recetaPorId[a.recetaId]) === familiaPlato(recetaPorId[b.recetaId])) falla.dia++;
    if (d.comidas.some((c) => ['tofu-wok-arroz', 'chili-ternera-arroz'].includes(c.recetaId) || c.ingredientes.some((x) => FUERA.test(x.a)))) falla.fuera++;
    if (recetaPorId[b.recetaId].tiempo > 20) largas++;
    if (i === 6 && b.recetaId !== 'sopa-pollo-fideos') falla.sopa++;
    if (!b.ingredientes.some((x) => x.a === 'caldo_casero')) falla.caldo++;
    const m = macrosComida(d.comidas.flatMap((c) => c.ingredientes)); falla.p.push(m.p / d.objetivo.proteina); falla.kcal.push(m.kcal / d.objetivo.kcal);
  });
  falla.rep.push(Math.max(...Object.values(cuenta))); falla.largas.push(largas); falla.atun.push(atun);
}
console.log('  ', Object.entries(total).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${(n / N).toFixed(1)} ${id}`).join(' · '));
console.log('   Por semana:', Object.entries(fam).map(([k, n]) => `${k} ${(n / N).toFixed(1)}`).join(', '), '· largas', falla.largas.join(), '· atún', falla.atun.join());
const r = (l) => `${Math.min(...l).toFixed(2)}-${Math.max(...l).toFixed(2)}`;
console.log('   Proteína del día frente al objetivo', r(falla.p), 'media', (falla.p.reduce((a, b) => a + b, 0) / falla.p.length).toFixed(3), '· kcal', r(falla.kcal));
ok(falla.rep.every((x) => x === 1), `Ningún plato dos veces en la semana, salvo el táper (${falla.rep.join()})`);
ok(falla.dia <= N, `La comida y la cena casi nunca llevan la misma carne (${falla.dia} de ${7 * N} días)`);
ok(!falla.fuera, 'Nunca sale lo que no quiere');
ok(fam.pollo / N >= 4.5 && fam.pollo / N <= 7.5 && ['ternera', 'cerdo', 'huevo'].every((k) => fam[k] / N >= 1 && fam[k] / N <= 3.6), 'Mucho pollo, y ternera, cerdo y huevo cada semana');
ok(falla.atun.every((x) => x >= 1 && x <= 3), 'Atún, unas 2 veces por semana');
ok(falla.largas.every((x) => x <= 3), 'Como mucho 3 cenas de más de 20 minutos por semana');
ok(!falla.sopa && !falla.caldo, 'Sopa de pollo el domingo y caldo con todas las cenas');
ok(RECETAS_CARTA.filter((x) => vistos.has(x.id)).length >= Math.min(11, N * 2), `Salen los platos nuevos (${RECETAS_CARTA.filter((x) => vistos.has(x.id)).length} de 14)`);
ok(falla.p.every((x) => x > 0.9 && x < 1.28) && falla.kcal.every((x) => x > 0.9 && x < 1.1), 'La proteína y las kcal de cada día siguen cuadrando');

// 4. El caldo: en la compra, sus ingredientes; al preparar, solo el domingo
const l = listaCompra(plan()); const items = [...l.grupos.flatMap((g) => g.items), ...l.despensa];
ok(items.find((i) => i.id === 'carcasa_pollo')?.envases === 1 && ['puerro', 'apio'].every((x) => items.some((i) => i.id === x && i.platos.includes('tu caldo'))) && !items.some((i) => i.id === 'caldo_casero'), 'La compra lleva lo de una olla de caldo, no el caldo');
const domingo = plan().dias[6].fecha;
ok(planBatch(plan(), domingo, 1).tareas[0].titulo === 'Tu caldo de la semana' && !planBatch(plan(), plan().dias[0].fecha, 4).tareas.some((t) => /caldo/.test(t.titulo)), 'Y el domingo, el caldo es lo primero que se prepara');

console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
process.exitCode = fallos ? 1 : 0;
