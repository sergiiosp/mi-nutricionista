// Temporada de fuerza y músculo (7-ene a 4-abr-2027): semanas, bloques, kilos, WOD para dos, reajuste y migración.
const almacen = new Map();
globalThis.localStorage = { getItem: (k) => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k) };
const { generarPlanHyrox, FASES } = await import('../src/lib/hyrox/plan.js');
const { reajustarSemana, lineasWod } = await import('../src/lib/hyrox/temporada.js');
const { siguienteCarga, marcasFuerza, historialFuerza, ultimaVez, fuerzaSube } = await import('../src/lib/hyrox/fuerza.js');
const { copiaSesion } = await import('../src/lib/hyrox/sesiones.js');
const { porqueDe } = await import('../src/lib/hyrox/porque.js');
const { estadoRevision } = await import('../src/lib/revision.js');
const { recomendacion } = await import('../src/lib/progreso.js');
const { sumarDias } = await import('../src/lib/planificador.js');
const { get } = await import('svelte/store');
const { estado, actualizar } = await import('../src/stores/estado.js');
const A = await import('../src/lib/acciones.js');
let fallos = 0;
const ok = (c, t) => { console.log(`${c ? '✓' : '✗'} ${t}`); if (!c) fallos++; };

const config = { inicio: '2026-11-16', fechaCarrera: null, categoria: 'doubles', nivel: 'intermedio', dias: [0, 1, 2, 3, 4], hora: '09:00', marcas: { t5k: 1440 }, material: {}, lesiones: [], enfoque: 'equilibrado', exigencia: 'muy', puente: { desde: '2026-12-14', hasta: '2027-01-06' }, temporada: { vista: '2026-12-14', desde: '2027-01-07', hasta: '2027-04-04' } };
const cinco = (kg) => Array.from({ length: 5 }, () => ({ kg, reps: 5 }));
const registros = { 's6-pu12-28': { estado: 'completa', fecha: '2026-12-28', rpe: 7, series: { sentadilla: cinco(100), press_banca: cinco(80), press: cinco(50) } } };
const perfil = { sexo: 'h', edad: 30, peso: 88 };
const hacer = (extra = {}, hoy = '2027-01-10', cfg = config) => generarPlanHyrox({ config: cfg, registros, movidas: {}, ...extra }, perfil, hoy, { eventos: [], viajes: [] });
const p = hacer();
const sem = (l) => p.semanas.find((s) => s.lunes === l);
const T = p.semanas.filter((s) => s.lunes >= '2027-01-11');
const bloque = (s, re) => s.bloques.find((b) => re.test(b.titulo));

ok(p.fin === '2027-04-04' && T.length === 12, `12 semanas completas hasta el ${p.fin}`);
ok(T.map((s) => s.fase).join() === [...Array(4).fill('volumen'), ...Array(4).fill('tamano'), ...Array(4).fill('fuerza')].join() && p.semanas.every((s) => FASES[s.fase]), 'Tres bloques de 4 semanas');
ok(T.filter((s) => s.deload).map((s) => s.lunes).join() === '2027-02-01,2027-03-01,2027-03-29', 'Semanas suaves: 1-feb, 1-mar y 29-mar');
ok(T.every((s) => s.sesiones.map((x) => new Date(`${x.fecha}T12:00`).getDay()).join() === '1,2,3,4,6,6'), 'Lunes a jueves y sábado; viernes y domingo libres');
ok(T.every((s) => s.sesiones.filter((x) => x.temporada !== 'R' && x.temporada !== 'S').every((x) => x.hora === '18:30')), 'Entre semana, a las 18:30');
ok(p.sesiones.every((s) => s.fecha < '2027-01-07' || s.temporada), 'Desde el 7-ene no se cuela nada de la plantilla');
ok(sem('2027-01-04').sesiones.filter((s) => s.temporada).map((s) => s.fecha).join() === '2027-01-07,2027-01-09,2027-01-09', 'Toma de contacto: jueves y sábado');
ok(new Set(p.sesiones.map((s) => s.id)).size === p.sesiones.length, 'Sin identificadores repetidos');
ok(p.sesiones.filter((s) => s.temporada).every((s) => s.titulo && s.duracion > 0 && s.kcal > 0 && porqueDe(s) && !/undefined|NaN|null/.test(JSON.stringify(s.bloques) + s.notas.join())), 'Todas completas, sin huecos en los textos');

const wods = T.flatMap((s) => s.sesiones.filter((x) => bloque(x, /^WOD/)).map((x) => bloque(x, /^WOD/).lineas.join('|')));
ok(wods.length === 36 && new Set(wods).size === 36, '36 WOD y ninguno repetido');
ok(!wods.some((x) => /dobles|barra/.test(x)), 'Sin saltos dobles ni barra en los WOD');
const L1 = sem('2027-01-11').sesiones.find((s) => s.temporada === 'L');
const M = (l) => sem(l).sesiones.find((s) => s.temporada === 'M');
ok(p.marcas.sentadilla.kg === 116.5 && !p.marcas.peso_muerto, 'Marcas calculadas de los 5 × 5; peso muerto, vacío');
ok(L1.ejercicios[0].kg === 65 && L1.bloques[0].lineas[0].endsWith('4 × 8 · 65 kg'), 'Los kilos del press banca, calculados');
ok(M('2027-01-18').ejercicios.some((x) => x.id === 'peso_muerto') && M('2027-01-11').ejercicios.some((x) => x.id === 'pmr') && M('2027-01-25').ejercicios.some((x) => x.id === 'pmr'), 'Peso muerto y rumano se alternan');
ok(M('2027-02-01').ejercicios.length === 1 && M('2027-02-01').ejercicios[0].kg <= 70, 'Semana suave: solo el básico y con el 60 %');
const series = sem('2027-01-11').sesiones.find((s) => s.temporada === 'S').ejercicios.reduce((a, x) => a + x.series, 0);
ok(series === 26, `Sábado: ${series} series de torso`);
// Series por músculo y semana: más pierna y suben dentro de cada bloque
const cuenta = (l, plan = p) => { const g = {}; for (const x of plan.semanas.find((z) => z.lunes === l).sesiones) for (const y of x.ejercicios || []) g[y.grupo] = (g[y.grupo] || 0) + y.series; return g; };
const [v1, v2, v3, v4, f2, f3] = ['2027-01-11', '2027-01-18', '2027-01-25', '2027-02-01', '2027-03-15', '2027-03-22'].map((l) => cuenta(l));
console.log('  ', JSON.stringify(v1), JSON.stringify(v2), JSON.stringify(v3));
ok(v1.pierna === 13, 'Pierna: 13 series en la primera semana (antes 10)');
ok(Object.keys(v1).every((k) => v3[k] - v1[k] >= 1 && v3[k] - v1[k] <= 3 && v2[k] >= v1[k] && v3[k] >= v2[k]), 'De la 1.ª a la 3.ª semana, todos los músculos suben entre 1 y 3 series');
ok(Object.keys(v4).every((k) => v4[k] < v1[k]), 'La semana suave baja de verdad');
ok(JSON.stringify(f2) === JSON.stringify(f3), 'En el bloque de fuerza, la 3.ª semana sube kilos y no series');
ok(T.every((x) => x.sesiones.every((y) => !y.ejercicios?.length || new Set(y.ejercicios.map((z) => z.id)).size === y.ejercicios.length)), 'Ningún ejercicio repetido en la misma sesión');
ok(/rodilla/.test(M('2027-02-08').bloques[0].lineas[0]) && /suelo/.test(M('2027-03-08').bloques[0].lineas[0]), 'La cargada avanza cada bloque');
ok(new Set(T.map((s) => s.sesiones.find((x) => x.temporada === 'X').titulo.replace(/\d+/g, ''))).size >= 5, 'Las series del miércoles rotan');

const dos = hacer({ pareja: { 's8-tL': true, 's9-tL': true, 's8-tX': true, 's8-tS': true } });
const con = (id) => dos.sesiones.find((s) => s.id === id);
ok(bloque(con('s8-tL'), /WOD en equipo/) && bloque(con('s9-tL'), /WOD a competir/), 'Con compañero: en equipo una semana y a competir la siguiente');
ok(JSON.stringify(con('s8-tL').ejercicios) === JSON.stringify(L1.ejercicios), 'La fuerza no cambia');
ok(lineasWod({ f: 'amrap', min: 10, m: [[12, 'calorías de remo'], [10, 'flexiones']] }, 'competir', 'Ana').at(-1).includes('Ana hace 15 calorías de remo'), 'A competir, el otro hace más motor');

// No puedo entrenar
const S = (id) => p.sesiones.find((s) => s.id === id);
const mueve = (id, hoy) => reajustarSemana(p, S(id), hoy).mover.map((m) => `${m.id}>${m.fecha.slice(5)}`).join();
ok(mueve('s8-tM', '2027-01-12') === 's8-tM>01-15', 'Martes sin entrenar: al viernes');
ok(mueve('s8-tL', '2027-01-11') === 's8-tL>01-15,s8-tS>01-17,s8-tR>01-17', 'Lunes sin entrenar: al viernes y el torso del sábado al domingo');
ok(mueve('s8-tS', '2027-01-16') === 's8-tS>01-17,s8-tR>01-17', 'Sábado sin entrenar: al domingo con su rodaje');
const mov = hacer({ movidas: { 's8-tM': '2027-01-15' } });
ok(reajustarSemana(mov, mov.sesiones.find((s) => s.id === 's8-tJ'), '2027-01-14').mover.length === 0, 'Sin hueco bueno, no amontona');
ok(mov.sesiones.find((s) => s.id === 's8-tM').fecha === '2027-01-15', 'Y el plan la enseña en su día nuevo');

// Progresión
const hecho = { ...registros, 's11-tS': { estado: 'completa', fecha: '2027-02-06', rpe: 5, sesion: copiaSesion(S('s11-tS')), series: { press_inclinado: [{ kg: 14, reps: 10 }] } }, 's10-tS': { estado: 'completa', fecha: '2027-01-30', rpe: 8, sesion: copiaSesion(S('s10-tS')), series: { press_inclinado: [{ kg: 22, reps: 12 }, { kg: 22, reps: 12 }, { kg: 22, reps: 12 }] } } };
ok(ultimaVez(hecho, 'press_inclinado').kg === 22, 'La semana suave no sirve de referencia');
ok(siguienteCarga(ultimaVez(hecho, 'press_inclinado'), { id: 'press_inclinado', series: 3, reps: '8-12' }).motivo === 'subir', 'Todo en lo alto del rango: sube');
ok(marcasFuerza(historialFuerza(registros), { sentadilla: { kg: 130, fecha: '2027-01-02' } }).sentadilla.manual, 'Una marca tuya más alta manda');
// Con fecha de HYROX, las 8 últimas semanas vuelven a ser de su plan
const h = hacer({}, '2027-01-10', { ...config, fechaCarrera: '2027-04-18' });
ok(h.sesiones.some((s) => s.tipo === 'carrera') && !h.sesiones.some((s) => s.temporada && s.fecha > '2027-02-28') && h.sesiones.some((s) => s.fecha > '2027-03-10' && !s.temporada), 'Si pone fecha a una HYROX, sus 8 semanas entran solas');

ok(hacer({}, '2026-12-22', { ...config, puente: null, temporada: { vista: '2026-12-14', desde: '2026-12-21', hasta: '2027-05-30' } }).sesiones.some((s) => s.fecha > '2027-05-20' && s.temporada), 'Si se cambian las fechas o se alarga, no se rompe');

// Migración
actualizar((x) => { x.perfil = { ...x.perfil, nombre: 'x', peso: 88, sexo: 'h', edad: 30, objetivo: 'ganar' }; x.hyrox = { registros, movidas: {}, config: { ...config, temporada: undefined, crossfit: { dias: [0], desde: '2027-01-04', hora: '18:30' }, hyroxPrep: { dias: [2], desde: '2027-01-04', hora: '18:30' } } }; });
A.temporada2027(); A.temporada2027();
const e = get(estado);
ok(!e.hyrox.config.crossfit && !e.hyrox.config.hyroxPrep && e.hyrox.config.puente && e.hyrox.config.temporada.hasta === '2027-04-04' && Object.keys(e.hyrox.registros).length === 1, 'Migración: fuera el box, con lo registrado intacto');
A.guardarMarca('peso_muerto', 140); A.guardarCompanero(' Ana ');
ok(get(estado).hyrox.marcas.peso_muerto.kg === 140 && get(estado).hyrox.config.companero === 'Ana', 'Se guardan la marca y el nombre del compañero');
ok(e.perfil.pesoDesde === '2027-01-07', 'Las kcal no se tocan hasta tener pesajes desde el 7-ene');
const sem4 = (sube, desde = '2027-01-07') => [0, 7, 14, 21].map((d, i) => ({ fecha: sumarDias(desde, d), peso: 88 + sube * i }));
const g = { objetivo: 'ganar', pesoDesde: '2027-01-07' };
ok(recomendacion(sem4(0.05), g).ajuste === 100 && recomendacion(sem4(-0.05), g).ajuste === 150 && ['ok', 'ok'].join() === [0.13, 0.2].map((x) => recomendacion(sem4(x), g).tipo).join() && recomendacion(sem4(0.4), g).ajuste === -100, 'Entre 0,1 y 0,3 kg por semana no se toca; por debajo, algo más; por encima de 0,3, menos');
ok(recomendacion(sem4(0.05), g, null, { fuerza: true }).tipo === 'ok' && recomendacion(sem4(0.05), g, null, { fuerza: false }).ajuste === 100 && recomendacion(sem4(-0.3), g, null, { fuerza: true }).ajuste === 150, 'Si los kilos suben, no añade comida, salvo que estés perdiendo peso');
const reg = (kg2) => ({ a: { estado: 'completa', fecha: '2027-01-11', series: { press_banca: cinco(70), sentadilla: cinco(90) } }, b: { estado: 'completa', fecha: '2027-01-27', series: { press_banca: cinco(70 + kg2), sentadilla: cinco(90 + kg2) } } });
ok(fuerzaSube(reg(5), '2027-01-28') === true && fuerzaSube(reg(0), '2027-01-28') === false && fuerzaSube({}, '2027-01-28') === null, 'Sabe si tus kilos suben, y si no hay datos no se lo inventa');
ok(recomendacion(sem4(0, '2026-12-10'), g).tipo === 'info' && recomendacion(sem4(0.1).slice(0, 3), g).tipo === 'info', 'Antes, ni con Navidad por medio, no propone nada');
ok(recomendacion(sem4(0.05), { ...g, ajusteDesde: '2027-01-28' }).tipo === 'info', 'Tras subir las kcal, espera otras tres semanas');
const F = await import('../src/lib/feedback.js');
const antesK = get(estado).perfil.ajusteKcal || 0;
F.aplicarPropuestas([{ id: 'kcal', texto: '+150', aplicar: { ajusteKcal: 150 } }]);
ok(get(estado).perfil.ajusteKcal === antesK + 150 && get(estado).perfil.ajusteDesde, 'Al aceptar el cambio en el repaso, se guarda con su fecha');
const rev = (hoy, l = []) => estadoRevision({ ...e, pesos: [], revisiones: l }, hoy);
ok(!rev('2026-12-22', [{ fecha: '2026-11-16' }]).toca && !rev('2027-01-06').toca && rev('2027-01-07').toca && !rev('2027-01-20', [{ fecha: '2027-01-08' }]).toca && rev('2027-02-06', [{ fecha: '2027-01-08' }]).toca, 'Fotos y báscula: el 7-ene y en cada semana suave');
console.log(fallos ? `\n${fallos} fallos` : '\nTemporada OK');
process.exit(fallos ? 1 : 0);
