<script>
  import Icono from '../../components/Icono.svelte';
  // Cuestionario HYROX: carrera, categoría, nivel, marcas, disponibilidad, material y lesiones
  import { get } from 'svelte/store';
  import Emoji from '../../components/Emoji.svelte';
  import { estado } from '../../stores/estado.js';
  import { avisar } from '../../stores/ui.js';
  import { CATEGORIAS, NIVELES, MATERIAL, LESIONES } from '../../data/hyrox.js';
  import { guardarHyrox } from '../../lib/acciones.js';
  import { hoyISO } from '../../lib/planificador.js';
  import { aSegundos, mmss, hms } from '../../lib/hyrox/ritmos.js';
  import { estimarCarrera, objetivoCarrera, nuevoObjetivo } from '../../lib/hyrox/carrera.js';
  import { fechaCorta } from '../../lib/formato.js';
  import CampoTiempo from '../../components/CampoTiempo.svelte';

  let { onguardado, oncancelar = null } = $props();
  const e = get(estado);
  const previa = e.hyrox?.config || {};
  const DIAS = [[1, 'L'], [2, 'M'], [3, 'X'], [4, 'J'], [5, 'V'], [6, 'S'], [0, 'D']];

  let sinFecha = $state(previa.inicio ? !previa.fechaCarrera : false);
  let fechaCarrera = $state(previa.fechaCarrera || '');
  let horaCarrera = $state(previa.horaCarrera || '10:00');
  let categoria = $state(previa.categoria || 'open');
  let nivel = $state(previa.nivel || 'intermedio');
  let t5k = $state(previa.marcas?.t5k ? mmss(previa.marcas.t5k) : '');
  let ski = $state(previa.marcas?.ski1000 ? mmss(previa.marcas.ski1000) : '');
  let row = $state(previa.marcas?.row1000 ? mmss(previa.marcas.row1000) : '');
  let media = $state(previa.marcas?.tMedia ? hms(previa.marcas.tMedia) : '');
  // Tu última HYROX (solo lectura) y tu objetivo de tiempo, en la categoría que tenías guardada
  const ultima = previa.ultimaCarrera?.km?.length === 8 ? previa.ultimaCarrera : null;
  const suma = (t) => ({ km: t.km.reduce((a, b) => a + b, 0), est: Object.values(t.estaciones).reduce((a, b) => a + b, 0), rox: t.roxzone });
  const ultimaSuma = ultima ? suma(ultima) : null;
  const objetivoIni = previa.inicio && objetivoCarrera(previa) ? hms(objetivoCarrera(previa).total) : '';
  let objetivoTxt = $state(objetivoIni);
  let dias = $state(previa.dias || (e.perfil.diasEntreno?.length ? [...e.perfil.diasEntreno] : [1, 2, 4, 6]));
  let hora = $state(previa.hora || e.perfil.horaEntreno || '19:00');
  let material = $state({ ski: true, row: true, sled: true, wallball: true, kettlebell: true, sandbag: true, ...(previa.material || {}) });
  let lesiones = $state(previa.lesiones || []);
  let natacion = $state([...(previa.natacion?.dias || [])]);
  let horaNatacion = $state(previa.natacion?.hora || '18:00');
  let espalda = $state(!!previa.espalda);
  let masCarrera = $state([...(previa.masCarrera?.dias || [])]);
  let horaCarreraExtra = $state(previa.masCarrera?.hora || previa.hora || '10:00');
  const alternarCarrera = (n) => (masCarrera = masCarrera.includes(n) ? masCarrera.filter((x) => x !== n) : [...masCarrera, n]);
  const alternarNatacion = (n) => (natacion = natacion.includes(n) ? natacion.filter((x) => x !== n) : [...natacion, n]);
  let crossfit = $state([...(previa.crossfit?.dias || [])]);
  let horaCrossfit = $state(previa.crossfit?.hora || previa.hora || '10:00');
  const alternarCrossfit = (n) => (crossfit = crossfit.includes(n) ? crossfit.filter((x) => x !== n) : [...crossfit, n]);
  let prep = $state([...(previa.hyroxPrep?.dias || [])]);
  let horaPrep = $state(previa.hyroxPrep?.hora || '18:30');
  const alternarPrep = (n) => (prep = prep.includes(n) ? prep.filter((x) => x !== n) : [...prep, n]);
  let torso = $state([...(previa.torso?.dias || [])]);
  let horaTorso = $state(previa.torso?.hora || '18:00');
  const alternarTorso = (n) => (torso = torso.includes(n) ? torso.filter((x) => x !== n) : [...torso, n]);
  let enfoque = $state(previa.enfoque || 'equilibrado');
  let exigencia = $state(previa.exigencia || 'muy');
  let error = $state('');

  const semanas = $derived(fechaCarrera ? Math.ceil((new Date(`${fechaCarrera}T12:00`) - new Date(`${hoyISO()}T12:00`)) / 604800000) : null);

  function alternarDia(d) {
    dias = dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d];
  }

  function guardar(ev) {
    ev.preventDefault();
    error = '';
    if (!sinFecha && !fechaCarrera) return (error = 'Pon la fecha de tu carrera o marca que aún no la tienes.');
    if (!sinFecha && fechaCarrera <= hoyISO()) return (error = 'La fecha de la carrera tiene que ser futura.');
    if (dias.length < 2) return (error = 'Necesito al menos 2 días de entreno por semana.');
    const marca = (txt, min, max) => {
      const s = aSegundos(txt);
      return s && s >= min && s <= max ? s : null;
    };
    const config = {
      ...previa,
      inicio: previa.inicio || hoyISO(),
      fechaCarrera: sinFecha ? null : fechaCarrera,
      horaCarrera,
      categoria, nivel, dias, hora, material, lesiones, enfoque, exigencia,
      natacion: natacion.length ? { dias: natacion, hora: horaNatacion } : null,
      torso: torso.length ? { dias: torso, hora: horaTorso } : null,
      crossfit: crossfit.length ? { ...(previa.crossfit || {}), desde: previa.crossfit?.desde || hoyISO(), dias: crossfit, hora: horaCrossfit } : null,
      hyroxPrep: prep.length ? { ...(previa.hyroxPrep || {}), desde: previa.hyroxPrep?.desde || hoyISO(), dias: prep, hora: horaPrep } : null,
      espalda,
      masCarrera: masCarrera.length ? { dias: masCarrera, hora: horaCarreraExtra } : null,
      marcas: { ...(previa.marcas || {}), t5k: marca(t5k, 900, 3600), ski1000: marca(ski, 150, 480), row1000: marca(row, 150, 480), tMedia: marca(media, 3600, 14400) },
    };
    // Objetivo nuevo (en la categoría elegida): se reparte por tramos como el que tenías o como tu estimación
    if (objetivoTxt !== objetivoIni) {
      const s = marca(objetivoTxt, 2400, 10800);
      config.objetivo = s ? nuevoObjetivo(config, estimarCarrera(config, e.perfil, e.hyrox?.registros || {}, e.tests || []), s) : null;
    }
    guardarHyrox(config);
    avisar(previa.inicio ? 'Plan HYROX actualizado' : '¡Tu plan HYROX está listo!', '🏆');
    onguardado?.();
  }
</script>

<form onsubmit={guardar}>
  <h2 class="seccion"><Emoji e="📅" tam={24} /> Tu carrera</h2>
  <div class="tarjeta">
    <label class="interruptor"><input type="checkbox" bind:checked={sinFecha} /><span><b>Aún no tengo fecha</b><small>Te preparo un bloque genérico de 12 semanas</small></span></label>
    {#if !sinFecha}
      <div class="fila-campos dos">
        <label class="campo"><span>Fecha</span><input type="date" bind:value={fechaCarrera} min={hoyISO()} /></label>
        <label class="campo"><span>Hora de salida</span><input type="time" bind:value={horaCarrera} step="900" /></label>
      </div>
      {#if semanas}<p class="pie-nota">Quedan {semanas} semanas{semanas < 6 ? ': plan corto, iremos directos a lo específico' : semanas > 24 ? ': empezaremos con una base larga' : ''}.</p>{/if}
    {/if}
  </div>

  <fieldset class="opciones dos"><legend>Categoría</legend>
    {#each Object.entries(CATEGORIAS) as [id, c] (id)}
      <label class="opcion"><input type="radio" name="categoria" value={id} bind:group={categoria} /><span><b>{c.nombre}</b><small>{c.desc}</small></span></label>
    {/each}
  </fieldset>

  <fieldset class="opciones lista"><legend>Tu nivel</legend>
    {#each Object.entries(NIVELES) as [id, n] (id)}
      <label class="opcion"><input type="radio" name="nivel" value={id} bind:group={nivel} /><span><i class="op-emoji"><Icono e={id === 'principiante' ? '🌱' : id === 'intermedio' ? '💪' : '🔥'} tam={22} /></i><b>{n.nombre}</b><small>{n.desc}</small></span></label>
    {/each}
  </fieldset>

  <h2 class="seccion"><Emoji e="⏱️" tam={24} /> Tus marcas</h2>
  <p class="pie-nota">Con ellas calculo tus ritmos y tu tiempo estimado. Si no las sabes, déjalas vacías y uso las de tu nivel.</p>
  <div class="lista-tiempos">
    <CampoTiempo etiqueta="5 km" bind:value={t5k} ejemplo="25:00" />
    <CampoTiempo etiqueta="SkiErg 1.000 m" bind:value={ski} ejemplo="4:30" />
    <CampoTiempo etiqueta="Remo 1.000 m" bind:value={row} ejemplo="4:10" />
    <CampoTiempo etiqueta="Medio maratón" bind:value={media} ejemplo="1:55:00" horas />
  </div>
  {#if ultima}
    <div class="tarjeta ultima-c">
      <span>Tu última HYROX · {CATEGORIAS[ultima.categoria]?.nombre} · {fechaCorta(ultima.fecha)}</span>
      <b class="cifra">{hms(ultimaSuma.km + ultimaSuma.est + ultimaSuma.rox)}</b>
      <small>{hms(ultimaSuma.km)} corriendo · {hms(ultimaSuma.est)} de estaciones · {mmss(ultimaSuma.rox)} de roxzone</small>
    </div>
  {/if}
  <div class="lista-tiempos">
    <CampoTiempo etiqueta="Tu objetivo de tiempo" bind:value={objetivoTxt} ejemplo="1:05:00" horas />
  </div>
  <p class="pie-nota">Para tu próxima HYROX, en la categoría de arriba. Lo reparto por tramos en Tu HYROX. Déjalo vacío si no quieres objetivo.</p>

  <h2 class="seccion"><Emoji e="🗓️" tam={24} /> Disponibilidad</h2>
  <fieldset class="dias-sel"><legend>Días que puedes entrenar</legend>
    {#each DIAS as [n, l] (n)}
      <label class="dia-check"><input type="checkbox" checked={dias.includes(n)} onchange={() => alternarDia(n)} /><span>{l}</span></label>
    {/each}
  </fieldset>
  <label class="campo"><span>Hora habitual de entreno</span><input type="time" bind:value={hora} step="900" /></label>

  <h2 class="seccion"><Icono n="biceps-flexed" tam={22} /> Tu objetivo con el entreno</h2>
  <fieldset class="opciones dos"><legend>Enfoque</legend>
    <label class="opcion"><input type="radio" name="enfoque" value="equilibrado" bind:group={enfoque} /><span><b>HYROX + físico</b><small>Pierna completa, 2 días de torso y brazos (pecho, espalda, hombro, bíceps y tríceps) y carrera y estaciones</small></span></label>
    <label class="opcion"><input type="radio" name="enfoque" value="hyrox" bind:group={enfoque} /><span><b>Solo HYROX</b><small>Fuerza para rendir en la carrera, más carrera y estaciones</small></span></label>
  </fieldset>
  <fieldset class="opciones tres"><legend>Exigencia</legend>
    <label class="opcion"><input type="radio" name="exigencia" value="normal" bind:group={exigencia} /><span><b>Normal</b><small>2-3 repeticiones en reserva</small></span></label>
    <label class="opcion"><input type="radio" name="exigencia" value="exigente" bind:group={exigencia} /><span><b>Exigente</b><small>Más series y volumen</small></span></label>
    <label class="opcion"><input type="radio" name="exigencia" value="muy" bind:group={exigencia} /><span><b>Muy exigente</b><small>Cerca del fallo, superseries y dropsets</small></span></label>
  </fieldset>
  <label class="opcion extra"><input type="checkbox" bind:checked={espalda} /><span><b>Más espalda</b><small>Jalón ancho y remo en tus días de fuerza, para ensanchar los dorsales</small></span></label>
  <fieldset class="dias-sel"><legend>Más carrera: un rodaje suave más (opcional; los largos también crecen)</legend>
    {#each DIAS as [n, l] (n)}
      <label class="dia-check"><input type="checkbox" checked={masCarrera.includes(n)} onchange={() => alternarCarrera(n)} /><span>{l}</span></label>
    {/each}
  </fieldset>
  {#if masCarrera.length}<label class="campo"><span>Hora del rodaje</span><input type="time" bind:value={horaCarreraExtra} step="900" /></label>{/if}
  <fieldset class="dias-sel"><legend>Natación suave por la tarde (opcional)</legend>
    {#each DIAS as [n, l] (n)}
      <label class="dia-check"><input type="checkbox" checked={natacion.includes(n)} onchange={() => alternarNatacion(n)} /><span>{l}</span></label>
    {/each}
  </fieldset>
  {#if natacion.length}<label class="campo"><span>Hora de la natación</span><input type="time" bind:value={horaNatacion} step="900" /></label>{/if}
  <fieldset class="dias-sel"><legend>CrossFit: tus clases en el box (sustituyen la fuerza y las estaciones)</legend>
    {#each DIAS as [n, l] (n)}
      <label class="dia-check"><input type="checkbox" checked={crossfit.includes(n)} onchange={() => alternarCrossfit(n)} /><span>{l}</span></label>
    {/each}
  </fieldset>
  {#if crossfit.length}<label class="campo"><span>Hora de la clase</span><input type="time" bind:value={horaCrossfit} step="900" /></label>{/if}
  <fieldset class="dias-sel"><legend>Hyrox prep en open (el primer día, series y estaciones; el segundo, rodaje y estaciones)</legend>
    {#each DIAS as [n, l] (n)}
      <label class="dia-check"><input type="checkbox" checked={prep.includes(n)} onchange={() => alternarPrep(n)} /><span>{l}</span></label>
    {/each}
  </fieldset>
  {#if prep.length}<label class="campo"><span>Hora del Hyrox prep</span><input type="time" bind:value={horaPrep} step="900" /></label>{/if}
  <fieldset class="dias-sel"><legend>Torso y brazos aparte (opcional; con dos días: espalda y bíceps el primero, pecho, hombro y tríceps el segundo)</legend>
    {#each DIAS as [n, l] (n)}
      <label class="dia-check"><input type="checkbox" checked={torso.includes(n)} onchange={() => alternarTorso(n)} /><span>{l}</span></label>
    {/each}
  </fieldset>
  {#if torso.length}<label class="campo"><span>Hora del torso</span><input type="time" bind:value={horaTorso} step="900" /></label>{/if}
  {#if enfoque === 'equilibrado' && dias.length < 6}<p class="pie-nota">Con 6 días tienes 2 sesiones de torso y brazos; con {dias.length}, {dias.length >= 3 ? 'una de torso completo' : 'ninguna'}.</p>{/if}

  <h2 class="seccion"><Emoji e="🏋️" tam={24} /> Material de tu gimnasio</h2>
  <div class="chips-sel">
    {#each Object.entries(MATERIAL) as [id, m] (id)}
      <label class="chip-check"><input type="checkbox" bind:checked={material[id]} /><span><Icono e={m.emoji} tam={15} /> {m.nombre}</span></label>
    {/each}
  </div>
  <p class="pie-nota">Lo que no tengas lo sustituyo por ejercicios equivalentes.</p>

  <fieldset class="chips-sel"><legend>Molestias o lesiones</legend>
    {#each Object.entries(LESIONES) as [id, n] (id)}
      <label class="chip-check no"><input type="checkbox" value={id} bind:group={lesiones} /><span>{n}</span></label>
    {/each}
  </fieldset>

  {#if error}<p class="error-form">{error}</p>{/if}
  <div class="botones">
    {#if oncancelar}<button type="button" class="boton boton-sec" onclick={oncancelar}>Cancelar</button>{/if}
    <button class="boton" type="submit">{previa.inicio ? 'Guardar cambios' : 'Crear mi plan'}</button>
  </div>
</form>

<style>
  .botones { display: flex; gap: 10px; margin: 20px 0 10px; }
  .botones .boton { flex: 1; }
  .fila-campos .campo input { padding-right: 12px; }
  .ultima-c { display: grid; gap: 2px; margin: 10px 0; }
  .ultima-c span, .ultima-c small { font-size: 0.8rem; color: var(--texto-2); }
  .ultima-c b { font-size: 1.5rem; font-weight: 600; letter-spacing: -0.03em; }
</style>
