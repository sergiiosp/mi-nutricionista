// Carta nueva (Sergio, 22-dic): 14 platos con más sabor (soja, miel, sésamo, ajo, pimentón, hierbas), casi todos en
// 20 minutos, con pollo, ternera y cerdo. Sin pavo, brócoli, jengibre, legumbre ni pimiento rojo. Y, debajo, las
// versiones sin pavo ni brócoli de los platos de siempre: con id propio, para que lo ya comido conserve su nombre.

export const RECETAS_CARTA = [
  // ── Asiáticos ──────────────────────────────────────────────────────────────
  {
    id: 'pollo-crujiente-miel-soja', emoji: '🍗', estilo: 'asiatico',
    nombre: 'Pollo crujiente con miel, soja y sésamo, con arroz',
    tipos: ['comida', 'cena'], tiempo: 20,
    ingredientes: [
      { a: 'pollo_pechuga', g: 150, rol: 'P' },
      { a: 'arroz', g: 75, rol: 'C' },
      { a: 'judias_verdes', g: 100 },
      { a: 'pan_rallado', g: 15 },
      { a: 'salsa_soja', g: 12 },
      { a: 'miel', g: 12 },
      { a: 'sesamo', g: 5 },
      { a: 'aceite', g: 7, rol: 'G' },
    ],
    especias: ['ajo_polvo', 'pimienta'],
    pasos: [
      'Pon el arroz a cocer. Corta el pollo en dados y mézclalo en un bol con el aceite, media cucharadita de ajo en polvo, pimienta y el pan rallado.',
      'Air fryer a 200 °C, 10-12 minutos, agitando a mitad. Las judías verdes, tapadas con un poco de agua, 4-5 minutos al microondas.',
      'Calienta la soja con la miel 20 segundos al microondas, baña el pollo recién hecho y echa el sésamo por encima.',
    ],
    consejo: 'La salsa, justo al servir: así el pollo sigue crujiente.',
  },
  {
    id: 'noodles-ternera-sesamo', emoji: '🍜', estilo: 'asiatico',
    nombre: 'Noodles de ternera con calabacín y sésamo',
    tipos: ['comida', 'cena'], tiempo: 15,
    ingredientes: [
      { a: 'ternera_filete', g: 140, rol: 'P' },
      { a: 'noodles_arroz', g: 75, rol: 'C' },
      { a: 'calabacin', g: 120 },
      { a: 'zanahoria', g: 50 },
      { a: 'ajo', g: 5 },
      { a: 'salsa_soja', g: 15 },
      { a: 'miel', g: 8 },
      { a: 'sesamo', g: 5 },
      { a: 'aceite', g: 8, rol: 'G' },
    ],
    especias: ['pimienta'],
    pasos: [
      'Prepara los noodles como diga el paquete y escúrrelos. Mezcla la soja con la miel.',
      'Sartén muy caliente con el aceite: calabacín y zanahoria en tiras finas, 5 minutos; añade el ajo picado y la ternera en tiras, 2 minutos más.',
      'Echa los noodles y la salsa, remueve 1 minuto y termina con el sésamo.',
    ],
  },
  {
    id: 'arroz-frito-pollo-huevo', emoji: '🍚', estilo: 'asiatico',
    nombre: 'Arroz frito con pollo y huevo',
    tipos: ['comida', 'cena'], tiempo: 20, batch: true,
    ingredientes: [
      { a: 'pollo_pechuga', g: 110, rol: 'P' },
      { a: 'huevo', g: 60, rol: 'P' },
      { a: 'arroz', g: 75, rol: 'C' },
      { a: 'zanahoria', g: 50 },
      { a: 'maiz', g: 40 },
      { a: 'ajo', g: 5 },
      { a: 'salsa_soja', g: 12 },
      { a: 'sesamo', g: 4 },
      { a: 'aceite', g: 8, rol: 'G' },
    ],
    especias: ['pimienta'],
    pasos: [
      'Cuece el arroz, escúrrelo y pásalo por agua fría (con arroz del día anterior queda aún mejor).',
      'En la sartén con el aceite, la zanahoria en daditos 4 minutos; añade el pollo en dados pequeños y el ajo picado, 5 minutos a fuego fuerte.',
      'Aparta todo a un lado, cuaja el huevo batido en el hueco y trocéalo. Echa el arroz, el maíz y la soja, saltea 2 minutos y acaba con el sésamo.',
    ],
  },
  {
    id: 'cerdo-agridulce-pina', emoji: '🍍', estilo: 'asiatico',
    nombre: 'Cerdo agridulce con piña y arroz',
    tipos: ['comida', 'cena'], tiempo: 20, batch: true,
    ingredientes: [
      { a: 'cerdo_solomillo', g: 150, rol: 'P' },
      { a: 'arroz', g: 75, rol: 'C' },
      { a: 'pina_su_jugo', g: 80 },
      { a: 'pimiento_verde', g: 60 },
      { a: 'cebolla', g: 50 },
      { a: 'tomate_frito', g: 30 },
      { a: 'salsa_soja', g: 10 },
      { a: 'vinagre', g: 10 },
      { a: 'aceite', g: 8, rol: 'G' },
    ],
    especias: ['ajo_polvo', 'pimienta'],
    pasos: [
      'Pon el arroz a cocer. Mezcla el tomate frito, la soja, el vinagre y 2 cucharadas del jugo de la piña: es la salsa.',
      'Dora el solomillo en dados con el aceite 4 minutos y resérvalo. En la misma sartén, el pimiento y la cebolla en trozos, 5 minutos.',
      'Vuelve a echar el cerdo, añade la piña en trozos y la salsa, y deja que espese 2 minutos. Sirve con el arroz.',
    ],
  },
  {
    id: 'bol-coreano-ternera', emoji: '🥢', estilo: 'asiatico',
    nombre: 'Bol coreano de ternera picada con pepino',
    tipos: ['comida', 'cena'], tiempo: 15,
    ingredientes: [
      { a: 'picada_vacuno', g: 130, rol: 'P' },
      { a: 'arroz', g: 80, rol: 'C' },
      { a: 'pepino', g: 100 },
      { a: 'zanahoria', g: 40 },
      { a: 'ajo', g: 5 },
      { a: 'salsa_soja', g: 12 },
      { a: 'miel', g: 8 },
      { a: 'sesamo', g: 4 },
      { a: 'aceite', g: 2, rol: 'G' },
    ],
    especias: ['pimienta'],
    pasos: [
      'Pon el arroz a cocer. Mezcla la soja con la miel.',
      'En la sartén con el aceite, la zanahoria en daditos 3 minutos; añade la carne y el ajo picado y dóralos 6 minutos a fuego fuerte, deshaciéndola.',
      'Echa la salsa y deja que se pegue a la carne 1 minuto. Sirve sobre el arroz con el pepino en rodajas y el sésamo.',
    ],
  },

  // ── Italianos ──────────────────────────────────────────────────────────────
  {
    id: 'gnocchi-pollo-tomate', emoji: '🍅', estilo: 'italiano',
    nombre: 'Gnocchi con pollo, tomate y albahaca',
    tipos: ['comida', 'cena'], tiempo: 15, batch: true,
    ingredientes: [
      { a: 'pollo_pechuga', g: 150, rol: 'P' },
      { a: 'gnocchi', g: 210, rol: 'C' },
      { a: 'tomate_triturado', g: 150 },
      { a: 'ajo', g: 5 },
      { a: 'queso_grana_padano', g: 10 },
      { a: 'aceite', g: 9, rol: 'G' },
    ],
    especias: ['albahaca', 'sal', 'pimienta'],
    pasos: [
      'Dora el pollo en dados con el aceite 5 minutos; añade el ajo laminado y, al minuto, el tomate, sal, pimienta y una cucharadita de albahaca.',
      'Deja la salsa 6 minutos a fuego medio. Mientras, cuece los gnocchi: están cuando suben a la superficie (2 minutos).',
      'Pásalos a la salsa con un poco del agua de cocción, remueve 1 minuto y sirve con el queso.',
    ],
  },
  {
    id: 'pollo-parmesana-espaguetis', emoji: '🍝', estilo: 'italiano',
    nombre: 'Pollo a la parmesana en air fryer con espaguetis',
    tipos: ['comida', 'cena'], tiempo: 25,
    ingredientes: [
      { a: 'pollo_pechuga', g: 150, rol: 'P' },
      { a: 'pasta_larga', g: 75, rol: 'C' },
      { a: 'tomate_frito', g: 80 },
      { a: 'pan_rallado', g: 15 },
      { a: 'queso_rallado', g: 20 },
      { a: 'aceite', g: 6, rol: 'G' },
    ],
    especias: ['oregano', 'ajo_polvo', 'sal'],
    pasos: [
      'Unta los filetes de pollo con el aceite, sal y media cucharadita de ajo en polvo, y pásalos por el pan rallado con orégano. Air fryer a 200 °C, 10 minutos.',
      'Mientras, cuece los espaguetis el tiempo del paquete.',
      'Pon sobre el pollo 2 cucharadas del tomate y el queso: 3 minutos más en la air fryer. Mezcla la pasta con el resto del tomate caliente.',
    ],
  },
  {
    id: 'tagliatelle-solomillo-champis', emoji: '🍄', estilo: 'italiano',
    nombre: 'Tagliatelle con solomillo de cerdo y champiñones',
    tipos: ['comida', 'cena'], tiempo: 20, batch: true,
    ingredientes: [
      { a: 'cerdo_solomillo', g: 145, rol: 'P' },
      { a: 'tagliatelle_fresca', g: 110, rol: 'C' },
      { a: 'champinones', g: 120 },
      { a: 'cebolla', g: 40 },
      { a: 'ajo', g: 5 },
      { a: 'queso_grana_padano', g: 10 },
      { a: 'aceite', g: 8, rol: 'G' },
    ],
    especias: ['tomillo', 'sal', 'pimienta'],
    pasos: [
      'Dora el solomillo en tiras con la mitad del aceite, 3 minutos a fuego fuerte, con sal y pimienta. Resérvalo.',
      'En la misma sartén, con el resto del aceite, la cebolla y el ajo picados 3 minutos; añade los champiñones y media cucharadita de tomillo, 5 minutos.',
      'Cuece la pasta fresca (3-4 minutos). Júntalo todo con medio vaso del agua de cocción y el queso, y remueve hasta que quede cremoso.',
    ],
  },
  {
    id: 'ternera-romero-patatas', emoji: '🥩', estilo: 'italiano',
    nombre: 'Ternera en tiras con patatas al romero y parmesano',
    tipos: ['comida', 'cena'], tiempo: 20,
    ingredientes: [
      { a: 'ternera_filete', g: 150, rol: 'P' },
      { a: 'patata', g: 290, rol: 'C' },
      { a: 'calabacin', g: 100 },
      { a: 'queso_grana_padano', g: 10 },
      { a: 'aceite', g: 9, rol: 'G' },
    ],
    especias: ['romero', 'ajo_polvo', 'limon', 'sal', 'pimienta'],
    pasos: [
      'Patatas en dados pequeños con la mitad del aceite, una cucharadita de romero, ajo en polvo y sal: air fryer a 200 °C, 16-18 minutos, agitando a mitad.',
      'El calabacín en rodajas a la plancha, 3 minutos por lado.',
      'La ternera en tiras con el resto del aceite, 1-2 minutos en la plancha muy caliente. Sirve con unas gotas de limón, pimienta y el queso por encima.',
    ],
  },

  // ── Españoles ──────────────────────────────────────────────────────────────
  {
    id: 'pollo-pimenton-patatas', emoji: '🥔', estilo: 'casero',
    nombre: 'Pollo al pimentón con patatas',
    tipos: ['comida', 'cena'], tiempo: 25, batch: true,
    ingredientes: [
      { a: 'pollo_contramuslo', g: 170, rol: 'P' },
      { a: 'patata', g: 290, rol: 'C' },
      { a: 'cebolla', g: 60 },
      { a: 'pimiento_verde', g: 60 },
      { a: 'aceite', g: 6, rol: 'G' },
    ],
    especias: ['pimenton', 'ajo_polvo', 'oregano', 'limon', 'sal'],
    pasos: [
      'En un bol: el aceite, una cucharadita de pimentón, media de ajo en polvo, media de orégano, sal y un chorrito de limón. Mezcla ahí el pollo en trozos y las patatas en dados.',
      'Todo a la air fryer con la cebolla y el pimiento en trozos: 200 °C, 20 minutos, agitando dos veces.',
      'Sírvelo con el jugo que suelta por encima.',
    ],
    consejo: 'Un solo bol y la cesta de la air fryer: nada más que fregar.',
  },
  {
    id: 'solomillo-ajillo-patatas', emoji: '🧄', estilo: 'casero',
    nombre: 'Solomillo de cerdo al ajillo con patatas',
    tipos: ['comida', 'cena'], tiempo: 20,
    ingredientes: [
      { a: 'cerdo_solomillo', g: 155, rol: 'P' },
      { a: 'patata_microondas', g: 290, rol: 'C' },
      { a: 'judias_verdes', g: 100 },
      { a: 'ajo', g: 15 },
      { a: 'vinagre', g: 5 },
      { a: 'aceite', g: 10, rol: 'G' },
    ],
    especias: ['perejil', 'pimenton', 'sal', 'pimienta'],
    pasos: [
      'Las patatas en su bolsa al microondas, 6-8 minutos. Después, las judías verdes tapadas con un poco de agua, 4-5 minutos.',
      'Dora el solomillo en medallones, 3 minutos por lado, y sácalo.',
      'En la misma sartén, el aceite y los ajos laminados 1 minuto, sin que se quemen; fuera del fuego, media cucharadita de pimentón y el vinagre. Échalo sobre la carne y las patatas, con perejil.',
    ],
  },
  {
    id: 'ternera-chimichurri-arroz', emoji: '🌿', estilo: 'casero',
    nombre: 'Filete de ternera con chimichurri suave y arroz',
    tipos: ['comida', 'cena'], tiempo: 15,
    ingredientes: [
      { a: 'ternera_filete', g: 155, rol: 'P' },
      { a: 'arroz', g: 75, rol: 'C' },
      { a: 'calabacin', g: 120 },
      { a: 'ajo', g: 5 },
      { a: 'vinagre', g: 10 },
      { a: 'aceite', g: 11, rol: 'G' },
    ],
    especias: ['perejil', 'oregano', 'pimenton', 'sal'],
    pasos: [
      'Pon el arroz a cocer. Chimichurri: el aceite con el ajo muy picado, 40 segundos al microondas; añade el vinagre, 2 cucharaditas de perejil, una de orégano, un cuarto de pimentón y sal.',
      'El calabacín en rodajas a la plancha, 3 minutos por lado.',
      'El filete, 1-2 minutos por lado en la plancha muy caliente. Córtalo en tiras y ponle el chimichurri por encima.',
    ],
    consejo: 'No pica. El ajo pasa por el microondas para que no vaya crudo.',
  },
  {
    id: 'lomo-adobado-huevo-patatas', emoji: '🍳', estilo: 'casero',
    nombre: 'Lomo adobado con huevo y patatas',
    tipos: ['comida', 'cena'], tiempo: 20,
    ingredientes: [
      { a: 'cerdo_lomo', g: 110, rol: 'P' },
      { a: 'huevo', g: 60, rol: 'P' },
      { a: 'patata', g: 290, rol: 'C' },
      { a: 'pimiento_verde', g: 60 },
      { a: 'aceite', g: 6, rol: 'G' },
    ],
    especias: ['pimenton', 'oregano', 'ajo_polvo', 'sal'],
    pasos: [
      'Adobo: una cucharadita de pimentón, media de orégano, media de ajo en polvo, sal y una cucharada de agua. Unta el lomo y déjalo ahí mientras haces las patatas.',
      'Patatas en bastones y pimiento en tiras con la mitad del aceite: air fryer a 200 °C, 16-18 minutos, agitando a mitad.',
      'El lomo a la plancha con el resto del aceite, 2-3 minutos por lado; el huevo, a la plancha, al lado.',
    ],
  },
  {
    id: 'arroz-meloso-pollo', emoji: '🥘', estilo: 'cuchara',
    nombre: 'Arroz meloso con pollo',
    tipos: ['comida', 'cena'], tiempo: 35, batch: true,
    ingredientes: [
      { a: 'pollo_contramuslo', g: 160, rol: 'P' },
      { a: 'arroz_redondo', g: 80, rol: 'C' },
      { a: 'caldo_pollo', g: 400 },
      { a: 'tomate_triturado', g: 60 },
      { a: 'cebolla', g: 50 },
      { a: 'pimiento_verde', g: 50 },
      { a: 'ajo', g: 5 },
      { a: 'aceite', g: 5, rol: 'G' },
    ],
    especias: ['pimenton', 'romero', 'sal'],
    pasos: [
      'Dora el pollo en trozos con el aceite 5 minutos. Añade la cebolla, el pimiento y el ajo picados, 5 minutos más.',
      'Echa el tomate y una cucharadita de pimentón, remueve 1 minuto, añade el arroz y el caldo caliente con una pizca de romero.',
      'Cuece 17-18 minutos a fuego medio, removiendo de vez en cuando, y déjalo reposar 2 minutos: tiene que quedar caldoso.',
    ],
    consejo: 'Con tu caldo del domingo queda mucho mejor. Para el táper, guarda un poco de caldo y añádelo al recalentar.',
  },
];

// ── Los de siempre, sin pavo ni brócoli ──────────────────────────────────────
// [plato de antes, id nuevo, { ingrediente: otro (o lista de { a, g }) }, nombre, [[texto, cambio]…], extra]
const JAMON = 'jamon_cocido_extra';
const POLLO = 'pechuga_pollo_lonchas';
const CAMBIOS = [
  ['tortitas-lomo-pavo', 'tortitas-lomo-jamon', { lomo_pavo: JAMON }, 'Tortitas de maíz con lomo embuchado y jamón cocido', [[/de pavo/, 'el jamón cocido']]],
  ['tostada-pavo-mandarinas', 'tostada-jamon-mandarinas', { pavo_fiambre: JAMON }, 'Tostadas de jamón cocido con mandarinas', [[/el pavo/, 'el jamón']]],
  ['crema-calabaza-pavo', 'crema-calabaza-pollo', { pavo_finas_lonchas: 'tiras_pollo_horno' }, 'Crema de calabaza con pollo y queso fresco', [[/pavo/, 'pollo']]],
  ['fuera-desayuno-cafeteria', 'fuera-desayuno-cafeteria-jamon', { pavo_fiambre: JAMON }, 'Desayuno de cafetería: café con leche y tostada con jamón cocido', [[/pavo o jamón york/, 'jamón york']]],
  ['viaje-pavo-tortitas-fruta', 'viaje-pollo-tortitas-fruta', { pavo_fiambre: POLLO }, 'Pollo en lonchas con tortitas y una fruta', [[/pavo/, 'pollo']]],
  ['tortilla-pavo-pan', 'tortilla-jamon-pan', { pavo_fiambre: JAMON }, 'Tortilla francesa de jamón cocido con tostada', [[/el pavo/, 'el jamón']]],
  ['tostada-burgos-tomate', 'tostada-burgos-tomate-jamon', { pavo_fiambre: JAMON }, 'Tostadas de queso fresco, tomate y jamón cocido', [[/pavo/, 'jamón cocido']]],
  ['tortitas-pavo-queso', 'tortitas-pollo-queso', { pavo_fiambre: POLLO }, 'Tortitas de arroz con queso fresco y pollo', [[/pavo/, 'pollo']]],
  ['pavo-curry-arroz', 'pollo-curry-arroz', { pavo_pechuga: 'pollo_pechuga' }, 'Pollo al curry suave con arroz', [[/pavo/, 'pollo'], [/el curry/, 'una cucharadita y media de curry']]],
  ['arroz-tres-delicias', 'arroz-tres-delicias-jamon', { pavo_fiambre: JAMON }, 'Arroz tres delicias con jamón cocido', [[/el pavo en tacos/, 'el jamón en tiras']]],
  ['pizza-tortilla', 'pizza-tortilla-jamon', { pavo_fiambre: JAMON }, 'Pizza rápida de tortilla de trigo con jamón y champiñones', [[/el pavo/, 'el jamón cocido']]],
  ['crema-verduras-pavo', 'crema-verduras-pollo', { pavo_pechuga: 'pollo_pechuga' }, 'Crema de verduras con pollo a la plancha', [[/el pavo a la plancha/, 'el pollo a la plancha con limón, ajo en polvo y orégano']], { especias: ['sal', 'pimienta', 'limon', 'ajo_polvo', 'oregano'] }],
  ['burrito-bowl-pavo', 'burrito-bowl-pollo', { pavo_pechuga: 'pollo_pechuga' }, 'Burrito bowl de pollo, alubias y maíz', [[/pavo/, 'pollo']]],
  ['bocadillo-pavo', 'bocadillo-jamon-cocido', { pavo_fiambre: JAMON }, 'Bocadillo de jamón cocido con tomate', [[/el pavo/, 'el jamón'], [/pavo/, 'jamón cocido']]],
  ['carga-tostadas-miel-zumo', 'carga-tostadas-miel-zumo-jamon', { pavo_fiambre: JAMON }, 'Tostadas con miel, plátano, zumo y jamón cocido', [[/pavo/, 'jamón cocido']]],
  ['carga-bocadillo-pavo-zumo', 'carga-bocadillo-jamon-zumo', { pavo_fiambre: JAMON }, 'Bocadillo de jamón cocido con zumo', [[/el pavo/, 'el jamón']]],
  ['carga-pasta-pavo', 'carga-pasta-pollo', { pavo_pechuga: 'pollo_pechuga' }, 'Macarrones con pollo y tomate', [[/pavo/, 'pollo']]],
  ['wrap-pavo-espinacas', 'wrap-pollo-espinacas', { pavo_pechuga: 'pollo_pechuga' }, 'Wrap caliente de pollo, espinacas y queso', [[/pavo/, 'pollo']]],
  ['bocadillo-tortilla-pavo', 'bocadillo-tortilla-jamon', { pavo_fiambre: JAMON }, 'Bocadillo de tortilla francesa con jamón cocido', [[/el pavo/, 'el jamón']]],
  ['tostadas-miel-pavo', 'tostadas-miel-jamon', { pavo_fiambre: JAMON }, 'Tostadas con miel y jamón cocido', [[/el pavo/, 'el jamón']]],
  // Las bolsas de verdura para wok llevan brócoli y pimiento rojo: calabacín y zanahoria frescos
  ['pavo-quinoa-salteado', 'pollo-quinoa-salteado', { pavo_pechuga: 'pollo_pechuga', wok_verduras: [{ a: 'calabacin', g: 100 }, { a: 'zanahoria', g: 50 }] }, 'Salteado de pollo con verduras y quinoa a la soja', [], { tiempo: 20, pasos: [
    'Calabacín y zanahoria en tiras finas a la plancha con la mitad del aceite, 5 minutos.',
    'Añade el resto del aceite y el pollo en tiras con media cucharadita de ajo en polvo, 5 minutos a fuego fuerte.',
    'Incorpora la quinoa (1 minuto al microondas) y la soja, y saltea 1 minuto todo junto.',
  ] }],
  ['wok-pollo-verduras', 'wok-pollo-calabacin', { wok_verduras: [{ a: 'calabacin', g: 130 }, { a: 'zanahoria', g: 60 }, { a: 'miel', g: 6 }] }, 'Wok de pollo con calabacín, zanahoria y arroz', [], { especias: ['ajo_polvo', 'pimienta'], pasos: [
    'Pon el arroz a cocer. Mezcla la soja, la miel y media cucharadita de ajo en polvo.',
    'Saltea el pollo en tiras a fuego muy fuerte con la mitad del aceite, 4 minutos, y resérvalo.',
    'En la misma sartén, el calabacín y la zanahoria en tiras con el resto del aceite, 5 minutos. Vuelve a echar el pollo, añade la salsa y dale 1 minuto.',
  ] }],
  ['pollo-airfryer-arroz-brocoli', 'pollo-airfryer-arroz-judias', { brocoli: 'judias_verdes' }, 'Pollo especiado en air fryer con arroz y judías verdes', [], { especias: ['pimenton', 'ajo_polvo', 'oregano', 'limon'], pasos: [
    'Corta el pollo en tiras y mézclalo con la mitad del aceite, sal, una cucharadita de pimentón, media de ajo en polvo, media de orégano y un chorrito de limón. Air fryer a 200 °C, 12 minutos, agitando a mitad.',
    'Mientras, las judías verdes en un bol tapado con un poco de agua: 4-5 minutos al microondas.',
    'Calienta el arroz de microondas 4-5 minutos y sirve todo con el resto del aceite por encima.',
  ] }],
  ['pollo-arroz-brocoli', 'pollo-ajillo-arroz-judias', { brocoli: 'judias_verdes' }, 'Pollo al ajillo con arroz y judías verdes', [], { tiempo: 20, especias: ['perejil', 'pimenton', 'sal', 'pimienta'], pasos: [
    'Cuece el arroz en abundante agua con sal, 15 minutos. Las judías verdes, tapadas con un poco de agua, 4-5 minutos al microondas.',
    'Saltea el pollo en dados salpimentado con la mitad del aceite, 6-8 minutos a fuego fuerte, y apártalo.',
    'Baja el fuego: el resto del aceite y los ajos laminados, 1 minuto. Fuera del fuego, media cucharadita de pimentón; mézclalo con el pollo y termina con perejil.',
  ] }],
  ['pollo-teriyaki-brocoli', 'pollo-teriyaki-arroz', { brocoli: 'judias_verdes' }, 'Contramuslos teriyaki a la plancha con arroz y judías verdes', [[/Brócoli 4 minutos/, 'Judías verdes 4-5 minutos']]],
];

/** Plato de antes (con pavo o brócoli) → su versión nueva. */
export const VERSION_NUEVA = Object.fromEntries(CAMBIOS.map(([de, a]) => [de, a]));

/** Las versiones nuevas, hechas a partir de los platos de siempre (misma foto). */
export function versionesNuevas(recetas) {
  const porId = Object.fromEntries(recetas.map((r) => [r.id, r]));
  return CAMBIOS.map(([de, id, ingredientes, nombre, textos, extra = {}]) => {
    const r = porId[de];
    const cambiar = (t) => textos.reduce((x, [re, por]) => x.replace(new RegExp(re.source, 'gi'), por), t);
    return {
      ...r, id, nombre, foto: de,
      ingredientes: r.ingredientes.flatMap((i) => {
        const otro = ingredientes[i.a];
        return !otro ? [i] : Array.isArray(otro) ? otro : [{ ...i, a: otro }];
      }),
      pasos: r.pasos.map(cambiar),
      ...(r.consejo ? { consejo: cambiar(r.consejo) } : {}),
      ...extra,
    };
  });
}
