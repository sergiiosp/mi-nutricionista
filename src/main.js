import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { iniciarNube } from './lib/nube/sincro.js';
import { iniciarAvisos } from './lib/nube/avisos.js';
import { completarMenu, congelarSesiones, reajustarPlan, revisarGasto, horaHyrox2026, rehacerDiasCarrera, bloqueTrasHyrox2026, proteina2026, mananas2026, natacion2026, carrera2026, hyroxReal2026, jueves2026, legumbres2026, separarPlanAnterior, fuerza2026, reparto2026, comida2026, crossfit2026, fruta2026, trabajo2027, volumen2026, despertar2026, navidad2026, temporada2027, proteinaNoche2026, carta2026 } from './lib/acciones.js';
import { get } from 'svelte/store';
import { estado } from './stores/estado.js';
import { hoja } from './stores/ui.js';
import { copiarHoy, pedirAlmacenamientoPersistente } from './lib/copias.js';
import { fijarPerfilRecetas } from './lib/sustituciones.js';
import { fijarDespensa } from './lib/planificador.js';

// Enlace del QR para vincular este dispositivo (#vincular=CLAVE): se guarda y se quita de la barra
const vincular = location.hash.match(/^#vincular=([\w-]{32})$/);
if (vincular) {
  sessionStorage.setItem('vincular', vincular[1]);
  history.replaceState(null, '', `${location.pathname}#ajustes/conectar`);
}

// Las recetas se adaptan a tu perfil (frutos secos o leche que no tomas)
estado.subscribe((e) => { fijarPerfilRecetas(e.perfil); fijarDespensa(Object.keys(e.despensa || {})); });

// Copia del día antes de tocar nada (Ajustes → Copias en este móvil) y que el móvil no borre los datos
pedirAlmacenamientoPersistente();
copiarHoy().finally(() => {
  // Lo registrado o movido en un plan anterior no se cuela en el de ahora (antes de congelar nada)
  separarPlanAnterior();
  // Las sesiones registradas guardan su copia (para que no cambien si cambia el plan)
  congelarSesiones();
  // Si al menú le falta alguna comida (p. ej. el desayuno o la de antes de dormir), se completa al abrir
  // y se recalculan las cantidades para que el reparto del día siga cuadrando
  // (y siempre se recalculan cantidades: si el plan de entreno cambió con una versión nueva, el menú lo sigue)
  horaHyrox2026();
  // Desde el lunes 16-nov, el bloque que elegiste tras la HYROX (perder grasa, más carrera y tu 10 km)
  bloqueTrasHyrox2026();
  // La proteína que elegiste (1,9 g por kilo): el menú se recalcula justo después
  proteina2026();
  // De baja: entreno a las 10:00, sin horario de trabajo y merienda más fuerte
  mananas2026();
  // Natación lunes y viernes por la tarde y más espalda en la fuerza
  natacion2026();
  // Más carrera: rodaje suave el martes por la tarde y largos más largos
  carrera2026();
  // Tu HYROX: la carrera real del 11-nov y el objetivo de 1:02 en Doubles
  hyroxReal2026();
  // El rodaje extra, al jueves por la mañana (no por la tarde de las series)
  jueves2026();
  // Sin lentejas ni garbanzos: le dan gases
  legumbres2026();
  // Sin natación: torso y brazos lunes y viernes por la tarde
  fuerza2026();
  // Torso martes y jueves, fuerza solo de pierna y ritmos con su medio maratón
  reparto2026();
  // 5 tomas (post-entreno y cena de verdad) y déficit del −15 %
  comida2026();
  // CrossFit 3 días en lugar de la fuerza y las estaciones
  crossfit2026();
  // Pimiento verde en vez de rojo y la ternera oriental, favorita
  fruta2026();
  // Desde el 25-ene, vuelta al trabajo (9:00-17:15)
  trabajo2027();
  // Ganar músculo en suave (+5 %) y táper para dos días
  volumen2026();
  // A las 7:30 desde el lunes 21-dic
  despertar2026();
  // Entrenos en su gimnasio hasta el box, comidas de Navidad libres, matcha y merienda ligera
  navidad2026();
  // Del 7-ene al 4-abr, temporada de fuerza y músculo en su gimnasio en lugar del box
  temporada2027();
  // Más proteína antes de dormir, desde mañana
  proteinaNoche2026();
  // Carta nueva: sin pavo ni brócoli, proteínas repartidas y su caldo con la cena
  carta2026();
  completarMenu();
  // Los días de carga y de carrera hechos con reglas anteriores rehacen lo que te queda por comer
  rehacerDiasCarrera();
  reajustarPlan();
  // Una vez por semana, el gasto real con tus datos reajusta las kcal (desde mañana)
  revisarGasto();
});

// iOS solo aplica :active (la respuesta al pulsar) si la página escucha toques
document.addEventListener('touchstart', () => {}, { passive: true });

const app = mount(App, { target: document.getElementById('app') });

// Fuera la pantalla de carga
setTimeout(() => {
  const carga = document.getElementById('carga');
  carga?.classList.add('fuera');
  setTimeout(() => carga?.remove(), 400);
}, 60);

// Service worker (solo en producción): la app funciona sin conexión y recibe recordatorios
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const habiaVersion = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    // Al volver a la app se mira si hay versión nueva publicada
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  // Versión nueva: se estrena en un momento tranquilo (al volver a la app sin nada a medias),
  // nunca mientras registras algo, para no perder lo que estás escribiendo
  let nueva = false;
  const tranquilo = () => !get(hoja) && !document.querySelector('.cuestionario') && !document.activeElement?.matches?.('input, textarea, select');
  const estrenar = () => { if (nueva && tranquilo()) { nueva = false; location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habiaVersion) nueva = true; });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(estrenar, 300); });
  navigator.serviceWorker.addEventListener('message', (ev) => {
    if (ev.data?.tipo === 'ir') location.hash = new URL(ev.data.url).hash;
  });
}

// Sincronización con tus otros dispositivos y recordatorios
iniciarNube();
iniciarAvisos();

export default app;
