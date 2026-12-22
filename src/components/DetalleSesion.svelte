<script>
  import { FOTOS_SESIONES } from '../data/fotos.js';
  import Icono from './Icono.svelte';
  import Emoji from './Emoji.svelte';
  import { estado } from '../stores/estado.js';
  import { abrirHoja, avisar } from '../stores/ui.js';
  import { planDe, proveedorDe } from '../lib/hyrox/index.js';
  import { calcularObjetivos, metaDia } from '../lib/nutricion.js';
  import { moverSesion, borrarRegistroSesion, alternarSinGym, alternarPareja, guardarCompanero, noPuedoEntrenar } from '../lib/acciones.js';
  import { TIPOS } from '../lib/hyrox/sesiones.js';
  import { hoyISO, sumarDias } from '../lib/planificador.js';
  import { mmss } from '../lib/hyrox/ritmos.js';
  import { EJERCICIOS } from '../data/hyrox.js';
  import { porqueDe } from '../lib/hyrox/porque.js';
  import { diaSemana, diaCorto, fechaLarga, capital, entero } from '../lib/formato.js';

  let { id } = $props();
  const hoy = hoyISO();
  const plan = $derived(planDe($estado));
  const s = $derived(plan?.sesiones.find((x) => x.id === id));
  const reg = $derived($estado.hyrox?.registros?.[id]);
  const pq = $derived(porqueDe(s));
  const meta = $derived(s ? metaDia(calcularObjetivos($estado.perfil), proveedorDe($estado)?.(s.fecha) || []) : null);
  const semana = $derived(s ? plan.semanas[s.semana] : null);
  const opcionesMover = $derived(semana ? Array.from({ length: 7 }, (_, i) => sumarDias(semana.lunes, i)).filter((f) => f >= hoy && (!plan.carrera || f < plan.carrera)) : []);
  let moviendo = $state(false);
  const ESTADO = { completa: 'Completada', parcial: 'A medias', no: 'No la hice' };
  const SENS = { bien: 'Bien', normal: 'Normal', mal: 'Mal' };

  // Las sesiones de fuerza y de estaciones se pueden hacer sin gimnasio
  const sinGymPosible = $derived(s && ['fuerza', 'hyrox'].includes(TIPOS[s.tipo]?.clase) && !['carrera', 'activacion'].includes(s.tipo) && (!s.fija || s.temporada));
  // Tu compañero de gimnasio: la fuerza no cambia, solo el final (en equipo o a competir)
  const companero = $derived($estado.hyrox?.config?.companero || '');
  const conPareja = $derived(s?.temporada && s.temporada !== 'R' && !s.sinGym && !reg);
  let nombre = $state('');
  function pareja() {
    const viene = alternarPareja(s.id);
    avisar(viene ? 'Hecho: el final ya es para dos' : 'Vuelve la versión para ti solo', '🏋️');
  }
  let recolocada = $state('');
  function noPuedo() {
    const r = noPuedoEntrenar(s.id);
    recolocada = r?.texto || '';
    if (r?.movidas) avisar('Semana recolocada', '🔀', () => { r.deshacer(); recolocada = ''; });
  }
  function sinGym() {
    const ahora = alternarSinGym(s.id, !!s.sinGym);
    avisar(ahora ? 'Sesión cambiada: sin máquinas, con peso corporal y una cuesta' : 'Vuelve la sesión de gimnasio', ahora ? '🏃' : '🏋️');
  }

  function mover(f) {
    moverSesion(s.id, f, s.fechaOriginal);
    moviendo = false;
    avisar(`Movida al ${diaSemana(f)}`, '🔀');
  }
  // Cómo se hace cada ejercicio de la sesión (antes vivía en la pestaña Estaciones)
  const tecnicas = $derived((s?.ejercicios || []).filter((x, i, l) => EJERCICIOS[x.id]?.tecnica && l.findIndex((y) => y.id === x.id) === i).map((x) => EJERCICIOS[x.id]));
  // Icono de cada bloque: pesas en fuerza, repetir en series y rondas, zapatillas en carrera
  const iconoBloque = (b) => (s.ejercicios?.length ? 'dumbbell' : /×|rondas|repet/i.test(b.titulo) ? 'repeat' : /km|min|rodaje|ritmo|trote|carrera/i.test(b.titulo) ? 'footprints' : 'zap');
  // «Sentadilla con barra: 4 × 8» → nombre a la izquierda y series × reps a la derecha
  function partir(l) {
    const i = l.indexOf(': ');
    return i > 0 && i < 60 ? [l.slice(0, i), l.slice(i + 2)] : [l, ''];
  }
</script>

{#if s}
  <div class="cab c-{s.color}">
    <img class="foto-fondo" src="img/sesiones/{FOTOS_SESIONES[s.tipo] ? s.tipo : 'registrada'}.webp" alt="" />
    <span class="tinte" aria-hidden="true"></span><span class="velo" aria-hidden="true"></span>
    <Emoji e={s.emoji} tam={64} />
    <div>
      <h2>{s.titulo}</h2>
      <p class="sobre">{capital(fechaLarga(s.fecha))} · {s.hora}</p>
      <div class="datos"><span><Icono e="⏱️" tam={18} /> {s.duracion} min</span>{#if s.distancia}<span><Icono e="📍" tam={18} /> {String(s.distancia).replace('.', ',')} km</span>{/if}<span><Icono e="💥" tam={18} /> Esfuerzo {s.rpe}/10</span></div>
    </div>
  </div>

  {#if pq}
    <section class="porque" aria-label="Por qué esta sesión">
      <h3><Icono n="target" tam={18} /> Por qué esta sesión</h3>
      <dl>
        <div><dt>Qué buscas</dt><dd>{pq.objetivo}</dd></div>
        <div><dt>Qué trabaja</dt><dd>{pq.estimulo}</dd></div>
        <div><dt>Cómo deberías acabar</dt><dd>{pq.acabar}</dd></div>
      </dl>
    </section>
  {/if}

  {#if reg}
    <div class="registro">
      <b>{ESTADO[reg.estado]}</b>{#if reg.rpe} · RPE {reg.rpe}{/if}{#if reg.sensacion} · {SENS[reg.sensacion]}{/if}
      {#if reg.tiempo}<br /><Icono e="⏱️" tam={18} /> Tiempo: {mmss(reg.tiempo)}{/if}{#if reg.ritmo} · Ritmo medio {mmss(reg.ritmo)}/km{/if}{#if reg.distancia} · {reg.distancia} km{/if}{#if reg.peso} · {reg.peso} kg{/if}
      {#if reg.series}
        <ul class="cargas">
          {#each Object.entries(reg.series) as [ej, l] (ej)}
            <li><span>{EJERCICIOS[ej]?.nombre || ej}</span><b>{l.map((x) => `${String(x.kg).replace('.', ',')}×${x.reps}`).join('  ')}</b></li>
          {/each}
        </ul>
      {/if}
      {#if reg.notas}<p>“{reg.notas}”</p>{/if}
      <div class="acciones-fila">
        <button class="boton boton-sec boton-peq" onclick={() => abrirHoja('registrarSesion', { id })}><Icono e="✏️" tam={18} /> Editar</button>
        <button class="boton boton-peligro boton-peq" onclick={() => borrarRegistroSesion(id)}>Borrar registro</button>
      </div>
    </div>
  {/if}

  {#if conPareja}
    <label class="interruptor viene"><input type="checkbox" checked={!!s.pareja} onchange={pareja} />
      <span><b>{companero ? `Hoy viene ${companero}` : 'Hoy entreno acompañado'}</b><small>Las pesas no cambian; el final pasa a ser para dos</small></span></label>
    {#if s.pareja && !companero}
      <form class="quien" onsubmit={(ev) => { ev.preventDefault(); if (nombre.trim()) guardarCompanero(nombre); }}>
        <label class="campo"><input bind:value={nombre} maxlength="24" enterkeyhint="done" placeholder="¿Cómo se llama?" aria-label="Nombre de tu compañero" /></label>
        <button class="boton boton-peq">Guardar</button>
      </form>
    {/if}
  {/if}

  <!-- La sesión, paso a paso (al estilo de Bevel): calentamiento, cada bloque y la vuelta a la calma -->
  <h3><Icono n="route" tam={18} /> La sesión, paso a paso</h3>
  <ol class="ruta">
    {#if s.calentamiento.length}
      <li class="paso"><span class="p-ic"><Icono n="flame" tam={16} grosor={2.2} /></span>
        <div class="p-cuerpo"><b>Calentamiento</b>{#each s.calentamiento as l (l)}<p>{l}</p>{/each}</div></li>
    {/if}
    {#each s.bloques as b (b.titulo)}
      <li class="paso"><span class="p-ic"><Icono n={iconoBloque(b)} tam={16} grosor={2.2} /></span>
        <div class="p-cuerpo"><b>{b.titulo}</b>
          <ul class="p-lineas">
            {#each b.lineas as l, i (i)}
              {@const [n, d] = partir(l)}
              <li><span>{n}</span>{#if d}<b class="cifra">{d}</b>{/if}</li>
            {/each}
          </ul>
        </div></li>
    {/each}
    {#if s.vueltaCalma.length}
      <li class="paso"><span class="p-ic"><Icono n="wind" tam={16} grosor={2.2} /></span>
        <div class="p-cuerpo"><b>Vuelta a la calma</b>{#each s.vueltaCalma as l (l)}<p>{l}</p>{/each}</div></li>
    {/if}
  </ol>
  {#if tecnicas.length}
    <details class="tecnica">
      <summary><Icono n="info" tam={18} /> Cómo se hace cada ejercicio <Icono n="chevron-down" tam={18} /></summary>
      {#each tecnicas as x (x.nombre)}<div class="tc"><b>{x.nombre}</b><p>{x.tecnica}</p></div>{/each}
    </details>
  {/if}
  {#each s.notas as n (n)}<p class="nota"><Icono e="💡" tam={18} /> {n}</p>{/each}

  {#if meta}
    <div class="comida">
      <Emoji e="🍝" tam={32} />
      <div><b>Tu comida este día</b><small>{entero(meta.kcal)} kcal · {meta.hidratos} g de hidratos · {meta.proteina} g de proteína. Tu menú ya lo tiene en cuenta, con comida pre y post-entreno.</small></div>
    </div>
  {/if}

  {#if s.tipo !== 'carrera'}
    <div class="botones">
      {#if s.fecha <= hoy}<button class="boton" onclick={() => abrirHoja('registrarSesion', { id })}><Icono e="📝" tam={18} /> {reg ? 'Editar registro' : 'Registrar sesión'}</button>{/if}
      <button class="boton boton-sec" aria-expanded={moviendo} onclick={() => (moviendo = !moviendo)}><Icono e="🔀" tam={18} /> {reg ? 'Mover de día' : 'Cambiar esta sesión'}</button>
    </div>
    {#if moviendo}
      <div class="mover">
        {#if s.temporada && !reg && s.fecha >= hoy}
          <button class="no-puedo" onclick={noPuedo}><Icono n="calendar-days" tam={18} /><span><b>{s.fecha === hoy ? 'Hoy' : 'Ese día'} no puedo entrenar</b><small>Recoloco la semana para no perder lo importante</small></span></button>
          {#if recolocada}<p class="recolocada" role="status">{recolocada}</p>{/if}
        {/if}
        {#if sinGymPosible}
          <label class="interruptor sin-gym"><input type="checkbox" checked={!!s.sinGym} onchange={sinGym} />
            <span><b>{s.fecha === hoy ? 'Hoy' : 'Ese día'} no puedo ir al gimnasio</b><small>Te cambio la sesión por una de peso corporal, parque y cuestas</small></span></label>
        {/if}
        <h4>Mover a otro día</h4>
        <p class="pie-nota">Elige otro día de esta semana. Si juntas dos sesiones duras seguidas, mejor separa la más intensa.</p>
        <div class="dias">
          {#each opcionesMover as f (f)}
            <button class:activo={f === s.fecha} onclick={() => mover(f)}><span>{diaCorto(f)}</span><b>{Number(f.slice(8))}</b>{#if (plan.porFecha[f] || []).some((x) => x.id !== s.id)}<i><Icono e="⚠️" tam={18} /></i>{/if}</button>
          {/each}
        </div>
        {#if s.fecha !== s.fechaOriginal}<button class="enlace" onclick={() => mover(s.fechaOriginal)}>Volver a su día original</button>{/if}
      </div>
    {/if}
  {/if}
  <button class="enlace comentar" onclick={() => abrirHoja('buzon', { objeto: { tipo: 'sesion', id: s.id } })}><Icono n="message-square-text" tam={17} /> Comentar esta sesión</button>
{/if}

<style>
  /* Cabecera en el color del tipo de sesión, como la portada de Entreno */
  .cab { --c: var(--lila); display: flex; gap: 14px; align-items: center; padding: 18px 56px 18px 16px; border-radius: var(--r-xl); color: #fff;
    background: radial-gradient(130% 90% at 100% 0%, color-mix(in srgb, var(--c) 50%, transparent), transparent 60%),
      linear-gradient(160deg, color-mix(in srgb, var(--c) 40%, #121218), color-mix(in srgb, var(--c) 14%, #0b0b0e)); }
  .c-azul { --c: var(--azul); } .c-coral { --c: var(--coral); } .c-lila { --c: var(--lila); }
  .c-amarillo { --c: var(--amarillo); } .c-primario { --c: var(--primario); } .c-gris { --c: var(--texto-3); }
  .cab .sobre { color: rgb(255 255 255 / 0.72); }
  .cab { position: relative; overflow: hidden; isolation: isolate; min-height: 190px; align-items: flex-end; }
  .cab > :not(.foto-fondo, .tinte, .velo) { position: relative; z-index: 2; }
  .foto-fondo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; filter: grayscale(1) contrast(1.2) brightness(0.85); }
  .tinte { position: absolute; inset: 0; z-index: 1; background: var(--c); mix-blend-mode: color; opacity: 0.85; }
  .velo { position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, rgb(8 8 12 / 0.1) 0%, rgb(8 8 12 / 0.85) 100%); }
  .cab .datos span { background: rgb(255 255 255 / 0.14); color: #fff; }
  .comentar { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; min-height: 44px; margin-top: 12px; font-size: 0.9rem; }
  .sobre { margin: 0 0 8px; font-size: 0.82rem; font-weight: 500; color: var(--texto-2); }
  h2 { margin: 0 0 2px; font-size: 1.3rem; line-height: 1.2; }
  .datos { display: flex; flex-wrap: wrap; gap: 6px; }
  .datos span { padding: 3px 9px; border-radius: 999px; background: var(--superficie); font-weight: 600; font-size: 0.78rem; }
  /* «ruta» y no «pasos»: .pasos es la lista numerada de las recetas (app.css) y aquí metía números y descuadraba el último paso */
  .ruta { list-style: none; margin: 0; padding: 0; display: grid; }
  .paso { position: relative; display: grid; grid-template-columns: 34px minmax(0, 1fr); gap: 12px; padding-bottom: 14px; }
  .paso:not(:last-child)::before { content: ""; position: absolute; left: 16px; top: 34px; bottom: 0; width: 2px; border-radius: 2px; background: color-mix(in srgb, var(--primario) 25%, transparent); }
  .p-ic { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--primario-claro); color: var(--primario-fuerte); }
  .p-cuerpo { display: grid; gap: 2px; padding: 10px 14px; border-radius: var(--r-m); background: var(--superficie); box-shadow: var(--sombra); }
  .p-cuerpo > b { font-size: 0.95rem; }
  .p-cuerpo > p { margin: 2px 0 0; font-size: 0.86rem; line-height: 1.4; color: var(--texto-2); }
  .p-lineas { list-style: none; margin: 4px 0 0; padding: 0; }
  .p-lineas li { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 6px 0; font-size: 0.88rem; }
  .p-lineas li + li { border-top: 1px solid var(--linea); }
  .p-lineas span { color: var(--texto); }
  .p-lineas b { flex-shrink: 0; max-width: 50%; text-align: right; font-weight: 600; }
  .porque dl { display: grid; margin: 0; padding: 2px 14px; border-radius: var(--r-m); background: var(--superficie); box-shadow: var(--sombra); }
  .porque dl div { padding: 10px 0; }
  .porque dl div + div { border-top: 1px solid var(--linea); }
  .porque dt { font-size: 0.74rem; font-weight: 600; color: var(--primario-fuerte); }
  .porque dd { margin: 2px 0 0; font-size: 0.9rem; line-height: 1.4; color: var(--texto); }
  .registro { margin-top: 12px; padding: 12px 14px; border-radius: var(--r-l); background: var(--primario-claro); font-weight: 500; font-size: 0.9rem; }
  .registro p { margin: 6px 0 0; font-style: italic; }
  .cargas { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 4px; font-size: 0.82rem; }
  .cargas li { display: flex; justify-content: space-between; gap: 10px; }
  .cargas span { color: var(--texto-2); font-weight: 500; }
  .cargas b { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .lista { margin: 0; padding: 12px 14px 12px 32px; border-radius: var(--r-m); background: var(--superficie); box-shadow: var(--sombra); display: grid; gap: 6px; font-weight: 500; font-size: 0.92rem; color: var(--texto-2); }
  /* Ejercicios: filas con el nombre y las series × reps alineadas, en cifras */
  .ejercicios { list-style: none; margin: 0; padding: 2px 14px; border-radius: var(--r-m); background: var(--superficie); box-shadow: var(--sombra); }
  .ejercicios span { font-weight: 500; color: var(--texto); }
  .tecnica { margin-top: 10px; padding: 12px 14px; border-radius: var(--r-m); background: var(--superficie); box-shadow: var(--sombra); }
  .tecnica summary { display: flex; align-items: center; gap: 10px; min-height: 28px; font-weight: 600; font-size: 0.92rem; list-style: none; cursor: pointer; }
  .tecnica summary::-webkit-details-marker { display: none; }
  .tecnica summary :global(svg:first-child) { color: var(--primario); }
  .tecnica summary :global(svg:last-child) { margin-left: auto; color: var(--texto-3); transition: transform 0.2s var(--ease-out); }
  .tecnica[open] summary :global(svg:last-child) { transform: rotate(180deg); }
  .tc { padding: 9px 0; border-top: 1px solid var(--linea); }
  .tc:first-of-type { margin-top: 8px; }
  .tc b { font-size: 0.9rem; }
  .tc p { margin: 2px 0 0; font-size: 0.86rem; line-height: 1.4; color: var(--texto-2); }
  .nota { padding: 10px 12px; border-radius: var(--r-m); background: var(--amarillo-claro); font-size: 0.88rem; font-weight: 500; }
  .comida { display: flex; gap: 12px; align-items: center; margin-top: 14px; padding: 12px 14px; border-radius: var(--r-l); background: linear-gradient(135deg, var(--primario-claro), var(--superficie)); }
  .comida small { display: block; color: var(--texto-2); font-weight: 500; }
  .botones { display: flex; gap: 8px; margin-top: 16px; }
  .botones .boton { flex: 1; }
  .viene { margin-top: 14px; }
  .quien { display: flex; gap: 8px; margin-top: 8px; }
  .quien { align-items: center; }
  .quien .campo { flex: 1; min-width: 0; margin: 0; }
  .recolocada { margin: 8px 4px 0; font-size: 0.9rem; line-height: 1.4; color: var(--texto-2); }
  .no-puedo { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px; margin-top: 10px; padding: 10px 14px; border: 0; border-radius: var(--r-m); background: var(--superficie); box-shadow: var(--sombra); color: var(--texto); font: inherit; text-align: left; cursor: pointer; }
  .no-puedo span { display: grid; }
  .no-puedo b { font-size: 0.94rem; font-weight: 600; }
  .no-puedo small { font-size: 0.82rem; color: var(--texto-2); }
  .mover { margin-top: 10px; }
  .mover h4 { margin: 16px 0 4px; font-size: 0.94rem; font-weight: 600; }
  .dias { display: flex; gap: 6px; flex-wrap: wrap; }
  .dias button { display: grid; justify-items: center; width: 52px; padding: 8px 0; border-radius: var(--r-m); border: 2px solid transparent; background: var(--superficie); box-shadow: var(--sombra); cursor: pointer; font-weight: 600; color: var(--texto); }
  .dias button.activo { border-color: var(--primario); background: var(--primario-claro); }
  .dias i { font-style: normal; font-size: 0.7rem; }
  /* Tema claro (al estilo de Cal AI): la foto en su color, sin tinte y con un velo neutro */
  :global(:root[data-theme="light"]) .tinte { display: none; }
  :global(:root[data-theme="light"]) .foto-fondo { filter: saturate(1.05) contrast(1.02); }
  :global(:root[data-theme="light"]) .velo { background: linear-gradient(180deg, rgb(0 0 0 / 0.25) 0%, rgb(0 0 0 / 0) 30%, rgb(0 0 0 / 0.55) 62%, rgb(0 0 0 / 0.82) 100%); }
</style>
