<script>
  // Entreno → Marcas: tu máximo de cada básico y los kilos de cada porcentaje. Salen solas de tus series
  // (estimación del 1RM) y también puedes escribirlas tú.
  import Icono from '../../components/Icono.svelte';
  import { estado } from '../../stores/estado.js';
  import { avisar } from '../../stores/ui.js';
  import { planDe } from '../../lib/hyrox/index.js';
  import { MARCAS } from '../../lib/hyrox/fuerza.js';
  import { EJERCICIOS } from '../../data/hyrox.js';
  import { guardarMarca } from '../../lib/acciones.js';
  import { fechaCorta } from '../../lib/formato.js';

  const PORCENTAJES = [60, 65, 70, 75, 80, 85, 90, 95];
  const FALTA = {
    peso_muerto: 'Haz una serie de 5 y saldrá sola',
    sentadilla_frontal: 'Saldrá con tu entreno del 5 de enero',
    cargada: 'Primero la técnica; ponla cuando la hagas limpia',
    arrancada: 'Sin prisa: primero la cargada',
  };
  const marcas = $derived(planDe($estado)?.marcas || {});
  let abierta = $state(null);
  let nueva = $state('');
  const kg = (v) => String(v).replace('.', ',');
  const redondo = (v) => Math.round(v / 2.5) * 2.5;

  function abrir(id) {
    abierta = abierta === id ? null : id;
    nueva = '';
  }
  function guardar(ev, id) {
    ev.preventDefault();
    const v = Number(String(nueva).replace(',', '.'));
    if (!(v >= 10 && v <= 400)) return avisar('Escribe los kilos, entre 10 y 400', '✏️');
    guardarMarca(id, v);
    nueva = '';
    avisar(`${EJERCICIOS[id].nombre}: ${kg(v)} kg. Tus próximos entrenos ya la usan`, '🏋️');
  }
</script>

<p class="intro">Lo máximo que moverías una vez. Se calculan con tus series, sin que tengas que probar un máximo, y de ahí salen los kilos de cada entreno.</p>
<div class="tarjeta lista">
  {#each MARCAS as id (id)}
    {@const m = marcas[id]}
    <button class="fila" onclick={() => abrir(id)} aria-expanded={abierta === id}>
      <span class="n">{EJERCICIOS[id].nombre}<small>{m ? `${m.manual ? 'La pusiste tú' : 'Por tus series'} el ${fechaCorta(m.fecha)}` : FALTA[id] || 'Saldrá con tu próxima serie'}</small></span>
      <b class="cifra" class:vacia={!m}>{m ? `${kg(m.kg)} kg` : '—'}</b>
      <span class="flecha" class:girada={abierta === id}><Icono n="chevron-down" tam={18} /></span>
    </button>
    {#if abierta === id}
      <div class="detalle">
        {#if m}
          <ul class="pct">
            {#each PORCENTAJES as p (p)}<li><small>{p} %</small><b class="cifra">{kg(redondo((m.kg * p) / 100))}</b></li>{/each}
          </ul>
        {/if}
        <form onsubmit={(ev) => guardar(ev, id)}>
          <label class="campo"><input type="text" inputmode="decimal" enterkeyhint="done" bind:value={nueva} placeholder={m ? 'Otra marca, en kg' : 'Tu marca, en kg'} aria-label="Tu marca de {EJERCICIOS[id].nombre.toLowerCase()} en kilos" /></label>
          <button class="boton boton-peq">Guardar</button>
        </form>
      </div>
    {/if}
  {/each}
</div>
<p class="pie-nota">Los kilos van redondeados a 2,5. Si escribes una marca, vale hasta que tus series la superen.</p>

<style>
  .intro { margin: 14px 2px 12px; font-size: 0.92rem; line-height: 1.45; color: var(--texto-2); }
  .lista { padding: 4px 16px; }
  .fila { width: 100%; display: flex; align-items: center; gap: 10px; min-height: 62px; padding: 10px 0; border: 0; border-top: 1px solid var(--linea); background: none; color: var(--texto); font: inherit; text-align: left; cursor: pointer; }
  .fila:first-child { border-top: 0; }
  .n { flex: 1; min-width: 0; display: grid; font-weight: 600; }
  .n small { font-weight: 400; font-size: 0.8rem; color: var(--texto-2); }
  .fila > b { font-size: 1.2rem; font-weight: 600; letter-spacing: -0.02em; white-space: nowrap; }
  .fila > b.vacia { color: var(--texto-3); }
  .flecha { display: grid; color: var(--texto-3); transition: transform 0.2s var(--ease-out); }
  .girada { transform: rotate(180deg); }
  .detalle { padding: 0 0 16px; }
  .pct { list-style: none; margin: 0 0 12px; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  .pct li { display: grid; justify-items: center; padding: 9px 4px; border-radius: var(--r-m); background: var(--superficie-2); }
  .pct small { font-size: 0.75rem; color: var(--texto-2); }
  .pct b { font-size: 1rem; font-weight: 600; }
  form { display: flex; align-items: center; gap: 8px; }
  form .campo { flex: 1; min-width: 0; margin: 0; }
</style>
