/* =========================================================================
   NUTRISTUDIO CATALOGS — SMAE, Recetas, Plantillas, Ejercicios, METs, Supl.
   ========================================================================= */

const SMAE_GROUPS = [
  { id: 'verduras',    name: 'Verduras',                      kcal: 25,  p: 2, l: 0, hc: 4 },
  { id: 'frutas',      name: 'Frutas',                        kcal: 60,  p: 0, l: 0, hc: 15 },
  { id: 'cyt_sg',      name: 'Cereales y tub. s/grasa',       kcal: 70,  p: 2, l: 0, hc: 15 },
  { id: 'cyt_cg',      name: 'Cereales y tub. c/grasa',       kcal: 115, p: 2, l: 5, hc: 15 },
  { id: 'leguminosas', name: 'Leguminosas',                   kcal: 120, p: 8, l: 1, hc: 20 },
  { id: 'aoa_mb',      name: 'AOA muy bajo aporte de grasa',  kcal: 40,  p: 7, l: 1, hc: 0 },
  { id: 'aoa_b',       name: 'AOA bajo aporte de grasa',      kcal: 55,  p: 7, l: 3, hc: 0 },
  { id: 'aoa_m',       name: 'AOA moderado aporte de grasa',  kcal: 75,  p: 7, l: 5, hc: 0 },
  { id: 'aoa_a',       name: 'AOA alto aporte de grasa',      kcal: 100, p: 7, l: 8, hc: 0 },
  { id: 'leche_desc',  name: 'Leche descremada',              kcal: 95,  p: 9, l: 2, hc: 12 },
  { id: 'leche_semi',  name: 'Leche semidescremada',          kcal: 110, p: 9, l: 4, hc: 12 },
  { id: 'leche_ent',   name: 'Leche entera',                  kcal: 150, p: 9, l: 8, hc: 12 },
  { id: 'leche_az',    name: 'Leche con azúcar',              kcal: 200, p: 8, l: 5, hc: 30 },
  { id: 'ayg_sp',      name: 'Aceites y grasas s/proteína',   kcal: 45,  p: 0, l: 5, hc: 0 },
  { id: 'ayg_cp',      name: 'Aceites y grasas c/proteína',   kcal: 70,  p: 3, l: 5, hc: 3 },
  { id: 'az_sg',       name: 'Azúcares s/grasa',              kcal: 40,  p: 0, l: 0, hc: 10 },
  { id: 'az_cg',       name: 'Azúcares c/grasa',              kcal: 85,  p: 0, l: 5, hc: 10 },
];

const QUICK_FOODS = [
  { label: 'Tortilla de maíz (1 pza)', group: 'cyt_sg', eq: 1 },
  { label: 'Tostada horneada (2 pzas)', group: 'cyt_sg', eq: 1 },
  { label: 'Pan integral (1 rebanada)', group: 'cyt_sg', eq: 1 },
  { label: 'Avena en hojuelas cruda (1/3 tz)', group: 'cyt_sg', eq: 1 },
  { label: 'Arroz cocido (1/4 tz)', group: 'cyt_sg', eq: 1 },
  { label: 'Pasta cocida (1/3 tz)', group: 'cyt_sg', eq: 1 },
  { label: 'Papa cocida (1/2 pza / 1/3 tz)', group: 'cyt_sg', eq: 1 },
  { label: 'Camote cocido (1/3 tz)', group: 'cyt_sg', eq: 1 },
  { label: 'Galletas habaneras (4 pzas)', group: 'cyt_sg', eq: 1 },
  { label: 'Quinoa cocida (1/4 tz)', group: 'cyt_sg', eq: 1 },
  { label: 'Pan dulce / concha (1/2 pza)', group: 'cyt_cg', eq: 1 },
  { label: 'Totopos fritos (30 g)', group: 'cyt_cg', eq: 1 },
  { label: 'Frijoles cocidos (1/2 tz)', group: 'leguminosas', eq: 1 },
  { label: 'Lentejas cocidas (1/2 tz)', group: 'leguminosas', eq: 1 },
  { label: 'Garbanzo cocido (1/2 tz)', group: 'leguminosas', eq: 1 },
  { label: 'Manzana (1 pza mediana)', group: 'frutas', eq: 1 },
  { label: 'Plátano (1/2 pza)', group: 'frutas', eq: 1 },
  { label: 'Fresas (1 tz)', group: 'frutas', eq: 1 },
  { label: 'Papaya picada (1 tz)', group: 'frutas', eq: 1 },
  { label: 'Arándanos / moras (3/4 tz)', group: 'frutas', eq: 1 },
  { label: 'Mango picado (1/2 tz)', group: 'frutas', eq: 1 },
  { label: 'Naranja (2 pzas) / Mandarina', group: 'frutas', eq: 1 },
  { label: 'Pera (1/2 pza)', group: 'frutas', eq: 1 },
  { label: 'Guayaba (3 pzas)', group: 'frutas', eq: 1 },
  { label: 'Espinaca cocida (1/2 tz)', group: 'verduras', eq: 1 },
  { label: 'Jitomate / ensalada mixta (1 tz)', group: 'verduras', eq: 1 },
  { label: 'Champiñones rebanados (1 tz)', group: 'verduras', eq: 1 },
  { label: 'Nopal cocido (1 tz)', group: 'verduras', eq: 1 },
  { label: 'Calabacita picada (1 tz)', group: 'verduras', eq: 1 },
  { label: 'Pepino / apio (1 tz)', group: 'verduras', eq: 1 },
  { label: 'Brócoli cocido (1/2 tz)', group: 'verduras', eq: 1 },
  { label: 'Pechuga de pollo cocida (30 g)', group: 'aoa_mb', eq: 1 },
  { label: 'Filete de pescado blanco (40 g)', group: 'aoa_mb', eq: 1 },
  { label: 'Atún en agua drenado (30 g)', group: 'aoa_mb', eq: 1 },
  { label: 'Claras de huevo (2 pzas)', group: 'aoa_mb', eq: 1 },
  { label: 'Bistec de res magro (30 g)', group: 'aoa_b', eq: 1 },
  { label: 'Jamón de pavo (2 rebanadas)', group: 'aoa_b', eq: 1 },
  { label: 'Queso panela (40 g)', group: 'aoa_b', eq: 1 },
  { label: 'Requesón (3 cdas)', group: 'aoa_b', eq: 1 },
  { label: 'Huevo entero (1 pza)', group: 'aoa_m', eq: 1 },
  { label: 'Salmón / carne semigrasa (30 g)', group: 'aoa_m', eq: 1 },
  { label: 'Leche descremada / yogur griego s/azúcar', group: 'leche_desc', eq: 1 },
  { label: 'Leche semidescremada (1 tz)', group: 'leche_semi', eq: 1 },
  { label: 'Leche entera (1 tz)', group: 'leche_ent', eq: 1 },
  { label: 'Aguacate Hass (1/3 pza)', group: 'ayg_sp', eq: 1 },
  { label: 'Aceite de oliva (1 cdita)', group: 'ayg_sp', eq: 1 },
  { label: 'Mantequilla (1 cdita)', group: 'ayg_sp', eq: 1 },
  { label: 'Almendras (10 pzas)', group: 'ayg_cp', eq: 1 },
  { label: 'Nueces (3 mitades)', group: 'ayg_cp', eq: 1 },
  { label: 'Cacahuate tostado (14 pzas)', group: 'ayg_cp', eq: 1 },
  { label: 'Crema de cacahuate natural (1 cda)', group: 'ayg_cp', eq: 1 },
  { label: 'Miel / azúcar (2 cditas)', group: 'az_sg', eq: 1 },
  { label: 'Chocolate amargo / mermelada c/grasa', group: 'az_cg', eq: 1 },
];

const SMAE_EXCHANGE_GUIDE = [
  { group: 'Verduras (25 kcal)', ejemplos: '1 tz jitomate, lechuga, pepino, nopal o champiñones; ½ tz calabacita, zanahoria, brócoli o espinaca cocida.' },
  { group: 'Frutas (60 kcal)', ejemplos: '1 manzana o pera mediana; ½ plátano; 1 tz papaya, melón o fresas; 2 mandarinas o 1 naranja; 3 guayabas; ¾ tz moras.' },
  { group: 'Cereales s/grasa (70 kcal)', ejemplos: '1 tortilla de maíz; 2 tostadas horneadas; 1 rebanada pan integral; ¼ tz arroz/quinoa cocida; ⅓ tz pasta o avena cruda; ½ papa chica.' },
  { group: 'Leguminosas (120 kcal)', ejemplos: '½ tz frijoles, lentejas, garbanzos, alubias o habas cocidas sin grasa.' },
  { group: 'AOA muy bajo (40 kcal)', ejemplos: '30 g pechuga de pollo, pavo o atún en agua; 40 g pescado blanco o camarón; 2 claras de huevo.' },
  { group: 'AOA bajo (55 kcal)', ejemplos: '30 g bistec magro de res o lomo de cerdo; 40 g queso panela; 2 rebanadas jamón de pavo; 3 cdas requesón.' },
  { group: 'AOA moderado (75 kcal)', ejemplos: '1 huevo entero; 30 g salmón, sardina o carne molida 90/10; 35 g queso Oaxaca o mozzarella.' },
  { group: 'Leche descremada (95 kcal)', ejemplos: '1 tz leche descremada/light (o deslactosada light); ¾ tz yogur griego natural sin azúcar.' },
  { group: 'Grasas s/proteína (45 kcal)', ejemplos: '1 cdita aceite de oliva, aguacate o canola; ⅓ pieza aguacate Hass; 1 cda aderezo ligero.' },
  { group: 'Grasas c/proteína (70 kcal)', ejemplos: '10 almendras; 3 mitades de nuez; 14 cacahuates; 18 pistaches; 1 cda crema de cacahuate o almendra natural.' },
];

const MEAL_NAMES = ['Desayuno', 'Colación Matutina', 'Comida', 'Colación Vespertina', 'Cena'];
const MEAL_NAME_PRESETS = [
  'Desayuno',
  'Almuerzo',
  'Colación Matutina',
  'Pre-entreno',
  'Intra-entreno',
  'Post-entreno',
  'Comida',
  'Merienda',
  'Colación Vespertina',
  'Cena',
  'Colación Nocturna',
  'Bebidas / Extras',
];
const DAY_LABELS = ['LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO', 'DOMINGO'];

const CLINICAL_REGIONS = [
  { key: 'aspecto', label: 'Aspecto general', signs: ['Apatía e irritabilidad', 'Edema', 'Obesidad', 'Astenia/adinamia'] },
  { key: 'cabello', label: 'Cabello',         signs: ['Reseco o falta de brillo', 'Signo de bandera'] },
  { key: 'piel',    label: 'Piel',            signs: ['Quebradiza y escamosa', 'Edema', 'Grietas', 'Despigmentación', 'Palidez'] },
  { key: 'unas',    label: 'Uñas',            signs: ['Despigmentación', 'Grietas', 'Coiloniquia'] },
  { key: 'ojos',    label: 'Ojos',            signs: ['Manchas de Bitot', 'Enrojecimiento', 'Palidez cutánea'] },
  { key: 'cara',    label: 'Cara',            signs: ['De luna llena', 'Parestesia facial', 'Despigmentación', 'Edema'] },
  { key: 'boca',    label: 'Boca',            signs: ['Glositis', 'Encías con edema/sangrantes', 'Queilosis', 'Atrofia lingual', 'Estomatitis angular'] },
  { key: 'dientes', label: 'Dientes',         signs: ['Fluorosis', 'Falta de piezas dentales', 'Caries'] },
  { key: 'cuello',  label: 'Cuello',          signs: ['Bocio', 'Acantosis nigricans'] },
];

const FREQ_GROUPS = ['Frutas', 'Verduras', 'Alimentos de origen animal', 'Leguminosas', 'Lácteos', 'Cereales', 'Grasas', 'Azúcares'];

const GOAL_TAGS = ['Recomposición', 'Pérdida de grasa', 'Hipertrofia', 'Salud / Clínico', 'Rendimiento'];

const NCPT_PRESETS = [
  'Ingesta energética insuficiente (NI-1.2)',
  'Ingesta energética excesiva (NI-1.3)',
  'Ingesta insuficiente de lípidos (NI-5.5.1)',
  'Ingesta inadecuada de proteínas (NI-5.7.1)',
  'Ingesta excesiva de hidratos de carbono (NI-5.8.2)',
  'Ingesta inadecuada de fibra (NI-5.8.5)',
  'Sobrepeso / Obesidad (NC-3.3)',
  'Valores de laboratorio alterados relacionados con la nutrición (NC-2.2)',
];

/* ── Recetario Integrado (estilo Avena.io) — 24+ recetas mexicanas/fitness ── */
const RECIPE_CATALOG = [
  { id: 'rec_1', nombre: 'Licuado de fresa, plátano y almendras', categoria: 'Desayuno', kcal: 355, p: 17, l: 9, hc: 52, equivalentesTexto: '2 Fruta · 1 Cereal s/g · 1 Leche desc. · 1 AyG c/p', ingredientes: '½ plátano + 1 tz fresas, 1/3 tz avena cruda, ¾ tz yogur griego s/azúcar, 10 almendras y 1 tz agua fría.', preparacion: 'Licúa todos los ingredientes con canela y hielo al gusto durante 1 minuto.' },
  { id: 'rec_2', nombre: 'Overnight oats de manzana y canela', categoria: 'Desayuno', kcal: 340, p: 15, l: 8, hc: 51, equivalentesTexto: '1 Fruta · 1.5 Cereal s/g · 1 Leche desc. · 1 AyG c/p', ingredientes: '½ tz avena en hojuelas, ¾ tz yogur griego s/azúcar, 1 manzana picada, 6 mitades de nuez y canela.', preparacion: 'Hidrata la avena desde la noche anterior con agua/leche; mezcla con yogur, manzana y nuez.' },
  { id: 'rec_3', nombre: 'Chilaquiles verdes ligeros con pollo', categoria: 'Desayuno', kcal: 390, p: 26, l: 11, hc: 46, equivalentesTexto: '3 Cereal s/g · 2 Verdura · 2 AOA mb · 1.5 AyG s/p', ingredientes: '6 tostadas horneadas en trozos, 60 g pollo deshebrado, 1 tz salsa verde casera, 1/3 aguacate y cebolla.', preparacion: 'Calienta la salsa verde, baña las tostadas al momento de servir y corona con pollo, cebolla y aguacate.' },
  { id: 'rec_4', nombre: 'Molletes integrales con panela y pico de gallo', categoria: 'Desayuno', kcal: 365, p: 22, l: 10, hc: 46, equivalentesTexto: '2 Cereal s/g · 1 Legum. · 1.5 AOA b · 1 Verdura', ingredientes: '2 rebanadas pan integral tostado, ½ tz frijoles machacados, 60 g queso panela, ½ tz pico de gallo.', preparacion: 'Unta frijoles sobre el pan, agrega panela al comal y termina con pico de gallo fresco.' },
  { id: 'rec_5', nombre: 'Huevos a la mexicana con nopal y tortillas', categoria: 'Desayuno', kcal: 350, p: 19, l: 15, hc: 36, equivalentesTexto: '2 AOA m · 2 Cereal s/g · 1.5 Verdura · 1 AyG s/p', ingredientes: '2 huevos enteros, 1 nopal asado, ½ tz jitomate y cebolla, 2 tortillas de maíz y 1/3 aguacate.', preparacion: 'Acitrona verduras en sartén antiadherente, agrega los huevos y acompaña con tortillas y aguacate.' },
  { id: 'rec_6', nombre: 'Hot cakes de avena y plátano', categoria: 'Desayuno', kcal: 380, p: 18, l: 9, hc: 56, equivalentesTexto: '2 Cereal s/g · 2 Fruta · 1 AOA m · 2 claras', ingredientes: '½ tz avena molida, ½ plátano, 1 huevo + 2 claras, canela y ½ tz frutos rojos.', preparacion: 'Licúa avena, huevo, claras y plátano; cocina en sartén antiadherente y decora con frutos rojos.' },
  { id: 'rec_7', nombre: 'Yogur griego con moras y crema de cacahuate', categoria: 'Colación', kcal: 235, p: 14, l: 9, hc: 24, equivalentesTexto: '1 Leche desc. · 1 Fruta · 1 AyG c/p', ingredientes: '¾ tz yogur griego natural s/azúcar, ¾ tz moras o fresas y 1 cda crema de cacahuate natural.', preparacion: 'Sirve en tazón y mezcla antes de consumir; espolvorea canela.' },
  { id: 'rec_8', nombre: 'Ensalada de pasta fusilli con pollo a las hierbas', categoria: 'Colación', kcal: 440, p: 25, l: 11, hc: 59, equivalentesTexto: '3.5 Cereal s/g · 2 AOA mb · 2 Verdura · 1.5 AyG s/p', ingredientes: '1 ¾ tz pasta cocida, 60 g pechuga de pollo asada, 2 tz lechuga, cherry y pimiento, 1 ½ cdita aceite oliva.', preparacion: 'Combina pasta fría con pollo y verduras; aliña con aceite de oliva, limón y orégano.' },
  { id: 'rec_9', nombre: 'Tostadas de atún con aguacate', categoria: 'Colación', kcal: 260, p: 21, l: 9, hc: 24, equivalentesTexto: '2 AOA mb · 1.5 Cereal s/g · 1 Verdura · 1 AyG s/p', ingredientes: '60 g atún en agua drenado, 3 tostadas horneadas, 1 tz jitomate, pepino y cilantro, 1/3 aguacate.', preparacion: 'Mezcla atún con verduras y limón; sirve sobre las tostadas con aguacate.' },
  { id: 'rec_10', nombre: 'Manzana en gajos con almendras', categoria: 'Colación', kcal: 130, p: 3, l: 5, hc: 18, equivalentesTexto: '1 Fruta · 1 AyG c/p', ingredientes: '1 manzana mediana en gajos y 10 almendras tostadas (o 1 cda crema de almendra).', preparacion: 'Corta la manzana, agrega canela y acompaña con las almendras.' },
  { id: 'rec_11', nombre: 'Bowl proteico de pepino, jícama y edamames/pollo', categoria: 'Colación', kcal: 215, p: 17, l: 6, hc: 23, equivalentesTexto: '1.5 AOA mb · 2 Verdura · 1 Fruta · 1 AyG s/p', ingredientes: '1 tz pepino y jícama, ½ mango en cubos, 45 g pollo frío deshebrado, limón y chile piquín bajo en sodio.', preparacion: 'Arma en recipiente hermético; ideal para llevar entre clases o al trabajo.' },
  { id: 'rec_12', nombre: 'Sándwich integral de jamón de pavo y panela', categoria: 'Colación', kcal: 270, p: 18, l: 8, hc: 32, equivalentesTexto: '2 Cereal s/g · 2 AOA b · 1 Verdura', ingredientes: '2 rebanadas pan integral, 2 rebanadas jamón de pavo, 40 g panela, espinaca y jitomate.', preparacion: 'Tuesta ligeramente el pan y arma con mostaza natural, verdura, jamón y panela.' },
  { id: 'rec_13', nombre: 'Bistec de res con papas, espinaca y aguacate', categoria: 'Comida', kcal: 555, p: 27, l: 17, hc: 74, equivalentesTexto: '2 AOA b · 3.5 Cereal s/g · 2 Verdura · 2 AyG s/p · 1 Fruta', ingredientes: '60 g bistec magro, 2/3 tz papa cocida, 3 tostadas horneadas, 2 tz espinaca/jitomate/cebolla, 1/3 aguacate, 1 cdita aceite y 1 manzana.', preparacion: 'Sella el bistec con aceite, jitomate y cebolla; añade papa y espinaca. Sirve con aguacate, tostadas y manzana.' },
  { id: 'rec_14', nombre: 'Fajitas de pollo con champiñones y arroz rojo', categoria: 'Comida', kcal: 520, p: 32, l: 12, hc: 70, equivalentesTexto: '3 AOA mb · 3 Cereal s/g · 2 Verdura · 1.5 AyG s/p · 1 Fruta', ingredientes: '90 g pechuga de pollo, ½ tz arroz rojo, 2 tortillas de maíz, 2 tz pimiento y champiñones, 1/3 aguacate y 1 tz fresas.', preparacion: 'Saltea pollo en julianas con pimientos, cebolla y champiñones; acompaña con arroz y tortillas.' },
  { id: 'rec_15', nombre: 'Filete de pescado a la veracruzana con arroz', categoria: 'Comida', kcal: 510, p: 30, l: 12, hc: 69, equivalentesTexto: '2.5 AOA mb · 3.5 Cereal s/g · 2 Verdura · 2 AyG s/p · 1 Fruta', ingredientes: '100 g filete de pescado blanco, ½ tz arroz blanco, 2 tortillas, salsa veracruzana casera, 1/3 aguacate y 1 naranja.', preparacion: 'Sella el filete con 1 cdita de aceite de oliva y báñalo con salsa de jitomate, pimiento y aceitunas opcionales.' },
  { id: 'rec_16', nombre: 'Tinga casera de pollo con tostadas horneadas', categoria: 'Comida', kcal: 530, p: 29, l: 12, hc: 76, equivalentesTexto: '3 AOA mb · 3.5 Cereal s/g · 2 Verdura · 2 AyG s/p · 1 Fruta', ingredientes: '90 g pollo deshebrado, 5 tostadas horneadas, 1/3 tz papa cocida, jitomate, cebolla fileteada, lechuga, 1/3 aguacate y 1 tz papaya.', preparacion: 'Acitrona cebolla, añade pollo, papa y salsa de jitomate con toque suave de chipotle. Sirve sobre tostadas.' },
  { id: 'rec_17', nombre: 'Alambre mexicano de res con pimientos', categoria: 'Comida', kcal: 540, p: 28, l: 16, hc: 70, equivalentesTexto: '2.5 AOA b · 3.5 Cereal s/g · 2 Verdura · 2 AyG s/p · 1 Fruta', ingredientes: '75 g bistec magro en cubos, ½ tz papa cocida, 2 tortillas, 2 tz pimiento/cebolla/champiñones, 1/3 aguacate y 1 manzana.', preparacion: 'Asa la carne con verduras y papa en plancha con 1 cdita de aceite; sirve para taquear.' },
  { id: 'rec_18', nombre: 'Salmón a la plancha con camote y ensalada', categoria: 'Comida', kcal: 580, p: 30, l: 22, hc: 65, equivalentesTexto: '3 AOA m · 3 Cereal s/g · 2 Verdura · 1 AyG s/p · 1 Fruta', ingredientes: '90 g salmón, 1 tz camote cocido al horno, 2 tz ensalada verde, 1 cdita aceite oliva y ½ pera.', preparacion: 'Asa el salmón 3–4 min por lado con limón y eneldo; acompaña con camote y ensalada.' },
  { id: 'rec_19', nombre: 'Bowls de pollo, frijol negro, arroz y aguacate', categoria: 'Comida', kcal: 590, p: 36, l: 14, hc: 78, equivalentesTexto: '3 AOA mb · 1 Legum. · 3 Cereal s/g · 2 Verdura · 2 AyG s/p', ingredientes: '90 g pechuga asada, ½ tz frijoles negros, ¾ tz arroz integral, 2 tz verduras picadas y 1/3 aguacate.', preparacion: 'Sirve en tazón por capas con salsa pico de gallo y limón.' },
  { id: 'rec_20', nombre: 'Omelette caprese de espinaca y jitomate', categoria: 'Cena', kcal: 360, p: 19, l: 13, hc: 40, equivalentesTexto: '2 AOA m · 2 Cereal s/g · 1.5 Verdura · 0.5 AyG c/p', ingredientes: '2 huevos enteros, 1 ½ tz espinaca y jitomate, albahaca, 4 tostadas horneadas y 5 almendras.', preparacion: 'Cuaja el omelette en sartén antiadherente sin aceite; rellena con jitomate, espinaca y albahaca.' },
  { id: 'rec_21', nombre: 'Quesadillas integrales de panela y champiñones', categoria: 'Cena', kcal: 330, p: 20, l: 10, hc: 39, equivalentesTexto: '2 Cereal s/g · 2 AOA b · 1.5 Verdura · 1 AyG s/p', ingredientes: '2 tortillas de maíz o integrales, 80 g queso panela, 1 ½ tz champiñones con epazote y 1/3 aguacate.', preparacion: 'Asa al comal las tortillas con panela y champiñones salteados; sirve con salsa verde.' },
  { id: 'rec_22', nombre: 'Tostadas de pollo deshebrado con calabacita', categoria: 'Cena', kcal: 315, p: 26, l: 8, hc: 34, equivalentesTexto: '3 AOA mb · 2 Cereal s/g · 1.5 Verdura · 1 AyG s/p', ingredientes: '90 g pechuga deshebrada, 4 tostadas horneadas, 1 ½ tz calabacita con jitomate y 1/3 aguacate.', preparacion: 'Calienta pollo con calabacita salteada y monta sobre las tostadas.' },
  { id: 'rec_23', nombre: 'Huevos divorciados sobre tortilla (sin freír)', categoria: 'Cena', kcal: 360, p: 19, l: 14, hc: 38, equivalentesTexto: '2 AOA m · 2 Cereal s/g · 1.5 Verdura · 0.5 AyG c/p', ingredientes: '2 huevos al comal, 2 tortillas al comal, 1 tz salsa roja/verde, 1 nopal asado y 3 mitades de nuez.', preparacion: 'Cocina huevos en sartén antiadherente sobre las tortillas calientes y baña con salsa tibia.' },
  { id: 'rec_24', nombre: 'Ensalada tibia de atún y papa cocida', categoria: 'Cena', kcal: 335, p: 24, l: 9, hc: 39, equivalentesTexto: '2.5 AOA mb · 2 Cereal s/g · 2 Verdura · 1.5 AyG s/p', ingredientes: '75 g atún en agua, 1 papa mediana cocida en cubos, 2 tz ejotes/espinaca/jitomate y 1 ½ cdita aceite de oliva.', preparacion: 'Mezcla todos los ingredientes tibios con limón, pimienta negra y perejil picado.' },
];

/* ── Plantillas de Plan 7 Días (estilo Avena/NutriMind) ── */
const DIET_TEMPLATES = [
  {
    id: 'tpl_1500_def',
    nombre: 'Déficit ligero · 1,500 kcal',
    descripcion: 'Pérdida de grasa gradual · 45% HC / 25% Líp / 30% Prot · 4 tiempos',
    metaKcal: 1500, pctHC: 45, pctL: 25, pctP: 30,
    tiempos: [
      { nombre: 'Desayuno', hora: '08:00 h', pct: 25 },
      { nombre: 'Colación Matutina', hora: '11:30 h', pct: 15 },
      { nombre: 'Comida', hora: '14:30 h', pct: 35 },
      { nombre: 'Colación Vespertina', hora: '', pct: 0 },
      { nombre: 'Cena', hora: '20:00 h', pct: 25 },
    ],
    recIdx: [4, 9, 13, null, 21],
  },
  {
    id: 'tpl_1700_rec',
    nombre: 'Recomposición · 1,700 kcal',
    descripcion: 'Mantenimiento / recomposición · 55% HC / 25% Líp / 20% Prot · 4 tiempos',
    metaKcal: 1700, pctHC: 55, pctL: 25, pctP: 20,
    tiempos: [
      { nombre: 'Desayuno', hora: '07:40 h', pct: 20 },
      { nombre: 'Colación Matutina', hora: '11:00 h', pct: 25 },
      { nombre: 'Comida', hora: '16:00 h', pct: 35 },
      { nombre: 'Colación Vespertina', hora: '', pct: 0 },
      { nombre: 'Cena', hora: '20:00 h', pct: 20 },
    ],
    recIdx: [0, 7, 12, null, 19],
  },
  {
    id: 'tpl_2200_hip',
    nombre: 'Hipertrofia / Activo · 2,200 kcal',
    descripcion: 'Superávit controlado · 50% HC / 25% Líp / 25% Prot · 5 tiempos',
    metaKcal: 2200, pctHC: 50, pctL: 25, pctP: 25,
    tiempos: [
      { nombre: 'Desayuno', hora: '07:30 h', pct: 22 },
      { nombre: 'Colación Matutina', hora: '10:30 h', pct: 13 },
      { nombre: 'Comida', hora: '14:00 h', pct: 30 },
      { nombre: 'Colación Vespertina', hora: '17:30 h', pct: 13 },
      { nombre: 'Cena', hora: '20:30 h', pct: 22 },
    ],
    recIdx: [5, 11, 18, 6, 17],
  },
];

/* ── Compendio de Actividades METs (estilo NutriMind) ── */
const MET_ACTIVITIES = [
  { key: 'pesas_mod',  label: 'Pesas / fuerza moderada',         met: 5.0 },
  { key: 'pesas_int',  label: 'Pesas / fuerza intensa (hipertrofia)', met: 6.0 },
  { key: 'hiit',       label: 'Circuito funcional / HIIT',       met: 8.0 },
  { key: 'casa_func',  label: 'Entrenamiento en casa (calistenia)', met: 4.5 },
  { key: 'cam_suave',  label: 'Caminata recreativa',             met: 3.3 },
  { key: 'cam_rapida', label: 'Caminata rápida / inclinada',     met: 4.3 },
  { key: 'trote',      label: 'Trote / running (8 km/h)',        met: 8.0 },
  { key: 'ciclismo',   label: 'Ciclismo / spinning moderado',    met: 7.0 },
  { key: 'natacion',   label: 'Natación recreativa / moderada',  met: 6.0 },
  { key: 'box',        label: 'Boxeo / artes marciales',         met: 7.8 },
  { key: 'equipo',     label: 'Fútbol / básquetbol / voleibol',  met: 7.5 },
  { key: 'yoga',       label: 'Yoga / pilates / movilidad',      met: 3.0 },
  { key: 'eliptica',   label: 'Elíptica / escaladora',           met: 5.5 },
  { key: 'baile',      label: 'Baile / zumba / cardio rítmico',  met: 5.8 },
];

/* ── Biblioteca de Ejercicios (46 ejercicios con patrón de intercambio y video) ── */
function ytSearchUrl(name) {
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent('tecnica correcta ' + name);
}

const EXERCISE_CATALOG = [
  // Pierna (Cuádriceps)
  { id: 'ex_1',  nombre: 'Sentadilla con barra / Goblet',   grupo: 'Pierna',   equipo: 'Barra / mancuerna', patron: 'rodilla', seriesDef: '4', repsDef: '8–10',  descansoDef: '90 s',  notaDef: 'Pecho arriba, bajar controlado.' },
  { id: 'ex_2',  nombre: 'Prensa de piernas 45°',           grupo: 'Pierna',   equipo: 'Máquina',           patron: 'rodilla', seriesDef: '3', repsDef: '12',    descansoDef: '90 s',  notaDef: 'Sin bloquear rodillas arriba.' },
  { id: 'ex_3',  nombre: 'Zancadas / desplantes caminando', grupo: 'Pierna',   equipo: 'Mancuernas',        patron: 'uni_leg', seriesDef: '3', repsDef: '10 c/l', descansoDef: '60 s', notaDef: 'Paso largo y torso estable.' },
  { id: 'ex_4',  nombre: 'Sentadilla búlgara',              grupo: 'Pierna',   equipo: 'Mancuernas / banco', patron: 'uni_leg', seriesDef: '3', repsDef: '10 c/l', descansoDef: '75 s', notaDef: 'Ligera inclinación hacia delante.' },
  { id: 'ex_5',  nombre: 'Extensión de cuádriceps',         grupo: 'Pierna',   equipo: 'Máquina',           patron: 'iso_quad', seriesDef: '3', repsDef: '12–15', descansoDef: '60 s', notaDef: 'Pausa 1 seg en contracción.' },
  { id: 'ex_6',  nombre: 'Sentadilla en pared (isométrica)', grupo: 'Pierna',  equipo: 'Peso corporal',     patron: 'rodilla', seriesDef: '3', repsDef: '40 s',  descansoDef: '60 s',  notaDef: 'Rodillas a 90°, espalda pegada.' },
  // Glúteo e Isquios
  { id: 'ex_7',  nombre: 'Hip thrust con barra',            grupo: 'Glúteo/Isq', equipo: 'Barra / banco',   patron: 'empuje_cad', seriesDef: '4', repsDef: '10–12', descansoDef: '90 s', notaDef: 'Pausa 1 seg arriba, mirada al frente.' },
  { id: 'ex_8',  nombre: 'Puente de glúteo a una pierna',   grupo: 'Glúteo/Isq', equipo: 'Peso corporal / mancuerna', patron: 'empuje_cad', seriesDef: '3', repsDef: '12 c/l', descansoDef: '60 s', notaDef: 'Empuje desde el talón.' },
  { id: 'ex_9',  nombre: 'Peso muerto rumano (RDL)',        grupo: 'Glúteo/Isq', equipo: 'Barra / mancuernas', patron: 'bisagra', seriesDef: '4', repsDef: '8–10',  descansoDef: '90 s', notaDef: 'Espalda neutra, cadera atrás.' },
  { id: 'ex_10', nombre: 'Peso muerto con mancuernas',      grupo: 'Glúteo/Isq', equipo: 'Mancuernas',        patron: 'bisagra', seriesDef: '3', repsDef: '12',    descansoDef: '75 s', notaDef: 'Bajar rozando muslos.' },
  { id: 'ex_11', nombre: 'Curl femoral acostado o sentado', grupo: 'Glúteo/Isq', equipo: 'Máquina',           patron: 'iso_ham', seriesDef: '3', repsDef: '12–15', descansoDef: '60 s', notaDef: 'Fase excéntrica lenta (2–3 s).' },
  { id: 'ex_12', nombre: 'Patada de glúteo en polea',       grupo: 'Glúteo/Isq', equipo: 'Polea',             patron: 'empuje_cad', seriesDef: '3', repsDef: '15 c/l', descansoDef: '45 s', notaDef: 'Evitar arquear lumbar.' },
  { id: 'ex_13', nombre: 'Abducción de cadera en máquina',  grupo: 'Glúteo/Isq', equipo: 'Máquina / liga',    patron: 'abd_cad', seriesDef: '3', repsDef: '15',    descansoDef: '45 s', notaDef: 'Controlar el regreso.' },
  { id: 'ex_14', nombre: 'Elevación de talones (gemelos)',  grupo: 'Glúteo/Isq', equipo: 'Peso corporal / máquina', patron: 'gemelo', seriesDef: '4', repsDef: '15', descansoDef: '45 s', notaDef: 'Rango completo y pausa arriba.' },
  // Espalda
  { id: 'ex_15', nombre: 'Jalón al pecho en polea',         grupo: 'Espalda',  equipo: 'Polea',             patron: 'tiron_vert', seriesDef: '4', repsDef: '10–12', descansoDef: '75 s', notaDef: 'Deprimir escápulas antes de jalar.' },
  { id: 'ex_16', nombre: 'Dominadas asistidas o libres',    grupo: 'Espalda',  equipo: 'Barra / máquina',   patron: 'tiron_vert', seriesDef: '3', repsDef: '6–10',  descansoDef: '90 s', notaDef: 'Rango completo controlado.' },
  { id: 'ex_17', nombre: 'Remo con barra inclinado',        grupo: 'Espalda',  equipo: 'Barra',             patron: 'tiron_horiz', seriesDef: '4', repsDef: '10',   descansoDef: '90 s', notaDef: 'Torso estable a ~45°.' },
  { id: 'ex_18', nombre: 'Remo en polea baja (gironda)',    grupo: 'Espalda',  equipo: 'Polea',             patron: 'tiron_horiz', seriesDef: '3', repsDef: '12',   descansoDef: '75 s', notaDef: 'Apretar escápulas 1 seg.' },
  { id: 'ex_19', nombre: 'Remo a una mano con mancuerna',   grupo: 'Espalda',  equipo: 'Mancuerna / banco', patron: 'tiron_horiz', seriesDef: '3', repsDef: '10–12 c/l', descansoDef: '60 s', notaDef: 'Llevar codo hacia la cadera.' },
  { id: 'ex_20', nombre: 'Face pull en polea alta',         grupo: 'Espalda',  equipo: 'Polea / liga',      patron: 'delto_post', seriesDef: '3', repsDef: '15',  descansoDef: '45 s', notaDef: 'Rotación externa al final.' },
  // Pecho
  { id: 'ex_21', nombre: 'Press de banca con mancuernas',   grupo: 'Pecho',    equipo: 'Mancuernas / banco', patron: 'emp_horiz', seriesDef: '4', repsDef: '8–10', descansoDef: '90 s', notaDef: 'Escápulas retraídas.' },
  { id: 'ex_22', nombre: 'Press de banca plano con barra',  grupo: 'Pecho',    equipo: 'Barra / banco',     patron: 'emp_horiz', seriesDef: '4', repsDef: '8',     descansoDef: '90 s', notaDef: 'Bajar suave al pecho.' },
  { id: 'ex_23', nombre: 'Press inclinado con mancuernas',  grupo: 'Pecho',    equipo: 'Mancuernas / banco', patron: 'emp_incl', seriesDef: '3', repsDef: '10–12', descansoDef: '75 s', notaDef: 'Banco a 30°.' },
  { id: 'ex_24', nombre: 'Lagartijas / push-ups (o rodillas)', grupo: 'Pecho', equipo: 'Peso corporal',     patron: 'emp_horiz', seriesDef: '3', repsDef: '10–15', descansoDef: '60 s', notaDef: 'Cuerpo alineado, core activo.' },
  { id: 'ex_25', nombre: 'Aperturas en polea / máquina (pec deck)', grupo: 'Pecho', equipo: 'Polea / máquina', patron: 'iso_chest', seriesDef: '3', repsDef: '12–15', descansoDef: '60 s', notaDef: 'Codos ligeramente flexionados.' },
  // Hombro
  { id: 'ex_26', nombre: 'Press militar con mancuernas',    grupo: 'Hombro',   equipo: 'Mancuernas',        patron: 'emp_vert', seriesDef: '3', repsDef: '10',    descansoDef: '75 s', notaDef: 'No hiperextender lumbar.' },
  { id: 'ex_27', nombre: 'Press Arnold sentado',            grupo: 'Hombro',   equipo: 'Mancuernas',        patron: 'emp_vert', seriesDef: '3', repsDef: '10–12', descansoDef: '75 s', notaDef: 'Giro suave al subir.' },
  { id: 'ex_28', nombre: 'Elevaciones laterales',           grupo: 'Hombro',   equipo: 'Mancuernas / polea', patron: 'delto_lat', seriesDef: '3', repsDef: '12–15', descansoDef: '45 s', notaDef: 'Subir sin encoger trapecio.' },
  { id: 'ex_29', nombre: 'Pájaros con mancuernas',          grupo: 'Hombro',   equipo: 'Mancuernas',        patron: 'delto_post', seriesDef: '3', repsDef: '15',   descansoDef: '45 s', notaDef: 'Hombro posterior.' },
  // Brazos
  { id: 'ex_30', nombre: 'Curl de bíceps con mancuernas',   grupo: 'Brazos',   equipo: 'Mancuernas',        patron: 'biceps',   seriesDef: '3', repsDef: '12',    descansoDef: '60 s', notaDef: 'Codos fijos al costado.' },
  { id: 'ex_31', nombre: 'Curl martillo',                   grupo: 'Brazos',   equipo: 'Mancuernas',        patron: 'biceps',   seriesDef: '3', repsDef: '12',    descansoDef: '60 s', notaDef: 'Agarre neutro.' },
  { id: 'ex_32', nombre: 'Extensión de tríceps en polea',   grupo: 'Brazos',   equipo: 'Polea / cuerda',    patron: 'triceps',  seriesDef: '3', repsDef: '12–15', descansoDef: '60 s', notaDef: 'Abrir cuerda al final.' },
  { id: 'ex_33', nombre: 'Fondos en banco (tríceps)',       grupo: 'Brazos',   equipo: 'Banco / peso corp.', patron: 'triceps', seriesDef: '3', repsDef: '10–12', descansoDef: '60 s', notaDef: 'Hombros abajo.' },
  // Core
  { id: 'ex_34', nombre: 'Plancha frontal (plank)',         grupo: 'Core',     equipo: 'Colchoneta',        patron: 'core_est', seriesDef: '3', repsDef: '45 s',  descansoDef: '45 s', notaDef: 'Glúteos y abdomen apretados.' },
  { id: 'ex_35', nombre: 'Dead bug controlado',             grupo: 'Core',     equipo: 'Colchoneta',        patron: 'core_est', seriesDef: '3', repsDef: '10 c/l', descansoDef: '45 s', notaDef: 'Espalda baja pegada al piso.' },
  { id: 'ex_36', nombre: 'Bird-dog',                        grupo: 'Core',     equipo: 'Colchoneta',        patron: 'core_est', seriesDef: '3', repsDef: '10 c/l', descansoDef: '45 s', notaDef: 'Sin rotar la cadera.' },
  { id: 'ex_37', nombre: 'Crunch en polea o suelo',         grupo: 'Core',     equipo: 'Polea / colchoneta', patron: 'core_flex', seriesDef: '3', repsDef: '15',  descansoDef: '45 s', notaDef: 'Exhalar al contraer.' },
  { id: 'ex_38', nombre: 'Elevación de piernas / rodillas', grupo: 'Core',     equipo: 'Barra / colchoneta', patron: 'core_flex', seriesDef: '3', repsDef: '12',  descansoDef: '45 s', notaDef: 'Bajada lenta sin balanceo.' },
  // Cardio y Funcional
  { id: 'ex_39', nombre: 'Caminata inclinada en banda (8–12%)', grupo: 'Cardio', equipo: 'Caminadora',     patron: 'cardio_low', seriesDef: '1', repsDef: '20 min', descansoDef: '—', notaDef: 'Sin sostenerse de los barandales.' },
  { id: 'ex_40', nombre: 'Bicicleta estática zona 2',       grupo: 'Cardio',   equipo: 'Bicicleta',         patron: 'cardio_low', seriesDef: '1', repsDef: '25 min', descansoDef: '—', notaDef: 'Esfuerzo conversacional.' },
  { id: 'ex_41', nombre: 'Intervalos HIIT en bici o remo',  grupo: 'Cardio',   equipo: 'Bici / remo',       patron: 'cardio_hi', seriesDef: '8', repsDef: '30s / 60s', descansoDef: '60 s', notaDef: '30s intenso + 60s suave.' },
  { id: 'ex_42', nombre: 'Jumping jacks / trote en sitio',  grupo: 'Cardio',   equipo: 'Peso corporal',     patron: 'cardio_hi', seriesDef: '4', repsDef: '45 s',  descansoDef: '30 s', notaDef: 'Impacto controlado.' },
  { id: 'ex_43', nombre: 'Burpees modificados (sin salto)', grupo: 'Cardio',   equipo: 'Peso corporal',     patron: 'cardio_hi', seriesDef: '3', repsDef: '10',    descansoDef: '45 s', notaDef: 'Control de respiración.' },
  { id: 'ex_44', nombre: 'Paseo de granjero (Farmer walk)', grupo: 'Cardio',   equipo: 'Mancuernas',        patron: 'core_est', seriesDef: '3', repsDef: '40 m',  descansoDef: '60 s', notaDef: 'Hombros atrás y firmes.' },
  { id: 'ex_45', nombre: 'Movilidad cadera y columna torácica', grupo: 'Cardio', equipo: 'Colchoneta',      patron: 'mov',      seriesDef: '1', repsDef: '8 min', descansoDef: '—', notaDef: 'Calentamiento o vuelta a la calma.' },
];

function mkEx(exId, overrides = {}) {
  const e = EXERCISE_CATALOG.find((x) => x.id === exId) || EXERCISE_CATALOG[0];
  return {
    nombre: e.nombre,
    grupo: e.grupo,
    patron: e.patron,
    series: overrides.series || e.seriesDef,
    reps: overrides.reps || e.repsDef,
    carga: overrides.carga || 'Moderada',
    descanso: overrides.descanso || e.descansoDef,
    notas: overrides.notas || e.notaDef,
    videoUrl: ytSearchUrl(e.nombre),
  };
}

const WORKOUT_TEMPLATES = [
  {
    id: 'wt_fullbody3',
    nombre: 'Full Body · 3 días',
    nivel: 'Principiante',
    descripcion: 'Ideal para recomposición e inicio en gimnasio (Lun / Mié / Vie).',
    pasosMeta: '8,000 pasos/día',
    sesiones: [
      { dia: 'Lunes',     nombre: 'Full Body A', lugar: 'Gimnasio', metKey: 'pesas_mod', metVal: 5.0, duracionMin: 45, calentamiento: '5 min movilidad articular + 5 min caminadora suave', enfriamiento: '5 min estiramientos estáticos', ejercicios: [mkEx('ex_1'), mkEx('ex_21'), mkEx('ex_15'), mkEx('ex_9'), mkEx('ex_34')] },
      { dia: 'Miércoles', nombre: 'Full Body B', lugar: 'Gimnasio', metKey: 'pesas_mod', metVal: 5.0, duracionMin: 45, calentamiento: '5 min elíptica + movilidad de cadera', enfriamiento: '5 min estiramiento lumbar y glúteo', ejercicios: [mkEx('ex_7'), mkEx('ex_23'), mkEx('ex_18'), mkEx('ex_26'), mkEx('ex_35')] },
      { dia: 'Viernes',   nombre: 'Full Body C', lugar: 'Gimnasio', metKey: 'pesas_mod', metVal: 5.0, duracionMin: 45, calentamiento: '5 min movilidad de hombro y cadera', enfriamiento: '10 min caminata ligera', ejercicios: [mkEx('ex_2'), mkEx('ex_3'), mkEx('ex_19'), mkEx('ex_28'), mkEx('ex_32'), mkEx('ex_30')] },
    ],
  },
  {
    id: 'wt_torso_pierna4',
    nombre: 'Torso / Pierna · 4 días',
    nivel: 'Intermedio',
    descripcion: 'Recomposición corporal balanceada con énfasis en fuerza y glúteo.',
    pasosMeta: '8,500–10,000 pasos/día',
    sesiones: [
      { dia: 'Lunes',  nombre: 'Pierna A (Cuádriceps/Glúteo)', lugar: 'Gimnasio', metKey: 'pesas_mod', metVal: 5.0, duracionMin: 50, calentamiento: '5 min bici + movilidad tobillo/cadera', enfriamiento: '5 min estiramiento tren inferior', ejercicios: [mkEx('ex_1'), mkEx('ex_7'), mkEx('ex_3'), mkEx('ex_5'), mkEx('ex_14'), mkEx('ex_34')] },
      { dia: 'Martes', nombre: 'Torso A (Empuje/Tirón)',       lugar: 'Gimnasio', metKey: 'pesas_mod', metVal: 5.0, duracionMin: 45, calentamiento: '5 min banda elástica hombros', enfriamiento: '5 min estiramiento pectoral y dorsal', ejercicios: [mkEx('ex_21'), mkEx('ex_15'), mkEx('ex_26'), mkEx('ex_18'), mkEx('ex_28'), mkEx('ex_32')] },
      { dia: 'Jueves', nombre: 'Pierna B (Glúteo/Isquios)',    lugar: 'Gimnasio', metKey: 'pesas_mod', metVal: 5.0, duracionMin: 50, calentamiento: '5 min caminadora inclinada + puente glúteo', enfriamiento: '5 min estiramiento isquios/cadera', ejercicios: [mkEx('ex_9'), mkEx('ex_2'), mkEx('ex_4'), mkEx('ex_11'), mkEx('ex_13'), mkEx('ex_35')] },
      { dia: 'Viernes', nombre: 'Torso B + Core',              lugar: 'Gimnasio', metKey: 'pesas_mod', metVal: 5.0, duracionMin: 45, calentamiento: '5 min movilidad torácica', enfriamiento: '10 min caminata inclinada', ejercicios: [mkEx('ex_23'), mkEx('ex_17'), mkEx('ex_25'), mkEx('ex_20'), mkEx('ex_30'), mkEx('ex_37')] },
    ],
  },
  {
    id: 'wt_ppl5',
    nombre: 'Push / Pull / Legs · 5 días',
    nivel: 'Intermedio / Avanzado',
    descripcion: 'Mayor volumen para hipertrofia muscular y ganancia de fuerza.',
    pasosMeta: '8,000 pasos/día',
    sesiones: [
      { dia: 'Lunes',     nombre: 'Push (Pecho/Hombro/Tríceps)', lugar: 'Gimnasio', metKey: 'pesas_int', metVal: 6.0, duracionMin: 55, calentamiento: 'Rotación hombros + 2 series ligeras', enfriamiento: 'Estiramiento pectoral/hombro', ejercicios: [mkEx('ex_22'), mkEx('ex_23'), mkEx('ex_26'), mkEx('ex_25'), mkEx('ex_28'), mkEx('ex_32')] },
      { dia: 'Martes',    nombre: 'Pull (Espalda/Bíceps)',       lugar: 'Gimnasio', metKey: 'pesas_int', metVal: 6.0, duracionMin: 55, calentamiento: 'Escápulas colgadas + movilidad', enfriamiento: 'Estiramiento dorsal', ejercicios: [mkEx('ex_16'), mkEx('ex_17'), mkEx('ex_18'), mkEx('ex_20'), mkEx('ex_30'), mkEx('ex_31')] },
      { dia: 'Miércoles', nombre: 'Legs (Pierna completa)',      lugar: 'Gimnasio', metKey: 'pesas_int', metVal: 6.0, duracionMin: 60, calentamiento: 'Movilidad cadera/tobillo', enfriamiento: 'Estiramiento completo piernas', ejercicios: [mkEx('ex_1'), mkEx('ex_9'), mkEx('ex_2'), mkEx('ex_11'), mkEx('ex_14'), mkEx('ex_34')] },
      { dia: 'Viernes',   nombre: 'Torso superior hipertrofia',  lugar: 'Gimnasio', metKey: 'pesas_int', metVal: 6.0, duracionMin: 55, calentamiento: '5 min remo/elíptica', enfriamiento: '5 min movilidad', ejercicios: [mkEx('ex_21'), mkEx('ex_15'), mkEx('ex_27'), mkEx('ex_19'), mkEx('ex_29'), mkEx('ex_33')] },
      { dia: 'Sábado',    nombre: 'Glúteo/Pierna + Core',        lugar: 'Gimnasio', metKey: 'pesas_int', metVal: 6.0, duracionMin: 55, calentamiento: 'Activación glúteo con liga', enfriamiento: '5 min estiramiento', ejercicios: [mkEx('ex_7'), mkEx('ex_4'), mkEx('ex_10'), mkEx('ex_13'), mkEx('ex_38'), mkEx('ex_44')] },
    ],
  },
  {
    id: 'wt_casa4',
    nombre: 'En Casa · 4 días',
    nivel: 'Principiante / Intermedio',
    descripcion: 'Sin máquinas; usa peso corporal y/o mancuernas básicas.',
    pasosMeta: '8,000 pasos/día',
    sesiones: [
      { dia: 'Lunes',  nombre: 'Tren inferior en casa', lugar: 'Casa', metKey: 'casa_func', metVal: 4.5, duracionMin: 35, calentamiento: '5 min movilidad + marcha en sitio', enfriamiento: '5 min estiramientos', ejercicios: [mkEx('ex_1', { nombre: 'Sentadilla copa / peso corporal' }), mkEx('ex_8'), mkEx('ex_3'), mkEx('ex_6'), mkEx('ex_14')] },
      { dia: 'Martes', nombre: 'Tren superior y core',  lugar: 'Casa', metKey: 'casa_func', metVal: 4.5, duracionMin: 35, calentamiento: 'Círculos de brazos + plancha suave', enfriamiento: '5 min estiramientos', ejercicios: [mkEx('ex_24'), mkEx('ex_19'), mkEx('ex_26'), mkEx('ex_33'), mkEx('ex_35'), mkEx('ex_34')] },
      { dia: 'Jueves', nombre: 'Circuito metabólico',   lugar: 'Casa', metKey: 'hiit',      metVal: 8.0, duracionMin: 30, calentamiento: '5 min movilidad', enfriamiento: '5 min respiración y estiramiento', ejercicios: [mkEx('ex_42'), mkEx('ex_43'), mkEx('ex_10'), mkEx('ex_36'), mkEx('ex_37')] },
      { dia: 'Sábado', nombre: 'Movilidad + caminata',  lugar: 'Parque / Casa', metKey: 'cam_rapida', metVal: 4.3, duracionMin: 40, calentamiento: '5 min caminata suave', enfriamiento: '10 min estiramientos', ejercicios: [mkEx('ex_45'), mkEx('ex_39', { nombre: 'Caminata a paso firme al aire libre', reps: '30 min' })] },
    ],
  },
  {
    id: 'wt_cardio_core4',
    nombre: 'Cardio + Core Metabólico · 4 días',
    nivel: 'Todos los niveles',
    descripcion: 'Enfocado en gasto calórico, salud cardiovascular y abdomen.',
    pasosMeta: '10,000 pasos/día',
    sesiones: [
      { dia: 'Lunes',     nombre: 'Zona 2 + Core',          lugar: 'Gimnasio / Parque', metKey: 'cam_rapida', metVal: 4.3, duracionMin: 40, calentamiento: '5 min marcha ligera', enfriamiento: '5 min estiramiento', ejercicios: [mkEx('ex_39'), mkEx('ex_34'), mkEx('ex_35')] },
      { dia: 'Miércoles', nombre: 'HIIT controlado + Core', lugar: 'Gimnasio',          metKey: 'hiit',       metVal: 8.0, duracionMin: 30, calentamiento: '5 min bici suave', enfriamiento: '5 min recuperación', ejercicios: [mkEx('ex_41'), mkEx('ex_36'), mkEx('ex_37')] },
      { dia: 'Viernes',   nombre: 'Bicicleta / elíptica',   lugar: 'Gimnasio',          metKey: 'ciclismo',   metVal: 7.0, duracionMin: 35, calentamiento: '5 min suave', enfriamiento: '5 min estiramiento', ejercicios: [mkEx('ex_40'), mkEx('ex_44')] },
      { dia: 'Sábado',    nombre: 'Movilidad y recuperación', lugar: 'Casa',            metKey: 'yoga',       metVal: 3.0, duracionMin: 30, calentamiento: 'Respiración diafragmática', enfriamiento: 'Relajación final', ejercicios: [mkEx('ex_45')] },
    ],
  },
];

/* ── Catálogo de Suplementación (estilo Avena.io) ── */
const SUPPLEMENT_CATALOG = [
  { nombre: 'Creatina monohidratada', dosis: '3–5 g/día (constante)', horario: 'Cualquier hora (ideal post-entreno)', indicacion: 'Fuerza, masa muscular y recuperación energética.' },
  { nombre: 'Proteína Whey / Aislada', dosis: '1 scoop (24–25 g prot)', horario: 'Post-entreno o colación', indicacion: 'Alcanzar requerimiento diario de proteína.' },
  { nombre: 'Proteína vegetal (chícharo/arroz)', dosis: '1 scoop (20–24 g prot)', horario: 'Colación o licuado', indicacion: 'Alternativa sin lácteos para cubrir meta proteica.' },
  { nombre: 'Omega-3 (EPA + DHA)', dosis: '1,000–2,000 mg/día EPA+DHA', horario: 'Con comida principal', indicacion: 'Perfil lipídico, inflamación y salud cardiovascular.' },
  { nombre: 'Vitamina D3', dosis: '1,000–2,000 UI/día (ajustar por lab)', horario: 'Con comida con grasa', indicacion: 'Salud ósea, inmune y función muscular.' },
  { nombre: 'Magnesio bisglicinato', dosis: '200–400 mg/día', horario: '60 min antes de dormir', indicacion: 'Relajación muscular y calidad de sueño.' },
  { nombre: 'Cafeína anhidra / café', dosis: '3 mg/kg (máx. según tolerancia)', horario: '30–45 min pre-entreno (no tarde)', indicacion: 'Rendimiento deportivo y foco.' },
  { nombre: 'Electrolitos sin azúcar', dosis: '1 porción en 500–750 mL agua', horario: 'Durante o después del ejercicio', indicacion: 'Reposición hídrica y sodio en sudoración alta.' },
  { nombre: 'Fibra Psyllium husk', dosis: '5 g en 250 mL de agua', horario: 'Con comida (iniciar gradual)', indicacion: 'Tránsito intestinal, saciedad y control glucémico.' },
  { nombre: 'Multivitamínico clínico', dosis: '1 tableta/día', horario: 'Con el desayuno', indicacion: 'Respaldo de micronutrimentos en dietas hipocalóricas.' },
];
