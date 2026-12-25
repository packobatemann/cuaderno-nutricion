/* =========================================================================
   NUTRIIA ENGINE — Schema, Migración, Cálculos, Pliegues 2/4/6 & Somatocarta
   ========================================================================= */

const STORAGE_KEY = 'hcn_cuaderno_clinico_v2';
const IDB_NAME = 'CuadernoNutricionDB';
const IDB_STORE = 'kv';
const IDB_KEY = 'state';
const LIVE_URL = 'https://packobatemann.github.io/cuaderno-nutricion/';

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function emptySmaeMap() {
  const m = {};
  for (const g of SMAE_GROUPS) m[g.id] = { eq: 0, notas: '' };
  return m;
}

function emptyDistMap() {
  const m = {};
  for (const g of SMAE_GROUPS) m[g.id] = [0, 0, 0, 0, 0];
  return m;
}

function parseNum(v) {
  if (v === null || v === undefined || v === '') return 0;
  const n = parseFloat(String(v).replace(/,/g, '.').trim());
  return Number.isFinite(n) ? n : 0;
}

function fmt(val, dec = 1) {
  return Number.isFinite(val) ? val.toFixed(dec) : '—';
}

function fmtInt(val) {
  return Number.isFinite(val) ? Math.round(val).toLocaleString('es-MX') : '—';
}

function fmtEq(val) {
  if (!Number.isFinite(val) || val === 0) return '0';
  return Number.isInteger(val) ? val.toFixed(1) : val.toFixed(2).replace(/0$/, '');
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function getPath(obj, path) {
  return path.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : ''), obj);
}

function setPath(obj, path, val) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!cur[keys[i]] || typeof cur[keys[i]] !== 'object') cur[keys[i]] = {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = val;
}

function defaultProfile() {
  return {
    consultorio: 'NutriIA · Mi Consultorio',
    nombre: '',
    especialidad: 'Nutrición Clínica y Deportiva',
    cedula: '',
    contacto: '',
  };
}

function createBlankPatient() {
  const signos = {};
  const signosNotas = {};
  for (const r of CLINICAL_REGIONS) { signos[r.key] = []; signosNotas[r.key] = ''; }

  return {
    idKey: uid('px'),
    updatedAt: new Date().toISOString(),
    id: {
      fecha: todayISO(), folio: '', nombre: '', edad: '', sexo: 'F',
      edoCivil: '', escolaridad: '', ocupacion: '', motivo: '',
      objetivoTag: 'Recomposición', telefono: '',
    },
    ant: { ahf: '', toxicomanias: '', actividadFisica: '', suenoTrabajo: '', padecimientos: '', dxMedico: '', farmacos: '' },
    signos, signosNotas,
    vitales: { fc: '', fr: '', ta: '', temp: '' },
    bio: [
      { nombre: 'Glucosa capilar / sérica', valor: '', ref: '70–99 mg/dL', interp: '' },
      { nombre: 'Triglicéridos', valor: '', ref: '< 150 mg/dL', interp: '' },
      { nombre: 'Colesterol total', valor: '', ref: '< 200 mg/dL', interp: '' },
    ],
    antro: {
      pesoActual: '', pesoHabitual: '', talla: '',
      cBrazo: '', cBrazoContraido: '', cCintura: '', cCadera: '', cMuneca: '', cPantorrilla: '',
      dHumero: '', dFemur: '',
      pcb: '', pct: '', pcse: '', pcsi: '', supraespinal: '', abdominal: '', muslo: '', pantorrillaPl: '',
      formulaGrasa: 'durnin', grasaManual: '', interpretacion: '',
    },
    history: [],
    dieteticos: {
      numComidas: '4', entreComidas: '', alergias: '', excluidos: '',
      salExtra: '', grasaCocinar: '', aguaDia: '', bebidas: '',
      horariosEstablecidos: '', metodos: '', suplementos: '', horasPantalla: '',
    },
    dietaHabitual: MEAL_NAMES.map((nombre) => ({ nombre, hora: '', texto: '' })),
    frecuencia: FREQ_GROUPS.map((g) => ({ grupo: g, tipo: '', dias: '' })),
    r24: { comidas: MEAL_NAMES.map((nombre) => ({ nombre, hora: '', texto: '' })), smae: emptySmaeMap(), diagnostico: '' },
    req: {
      ecuacion: 'mifflin', pesoUsar: 'actual', metodo: 'suma',
      etaPct: 10, afPct: 15, fa: 1.375, fe: 1.0, ajusteKcal: 0, metaKcal: '',
      sumarEntreno: false,
      justificacion: '', pctHC: 55, pctL: 25, pctP: 20, justMacros: '',
      tiempos: [
        { nombre: 'Desayuno',            hora: '08:00 h', pct: 25 },
        { nombre: 'Colación Matutina',   hora: '11:30 h', pct: 10 },
        { nombre: 'Comida',              hora: '14:30 h', pct: 35 },
        { nombre: 'Colación Vespertina', hora: '17:30 h', pct: 10 },
        { nombre: 'Cena',                hora: '20:30 h', pct: 20 },
      ],
      justTiempos: '', distSmae: emptyDistMap(),
    },
    pes: [{ p: '', e: '', s: '' }],
    soap: { s: '', o: '', a: '', p: '' },
    supplements: [],
    workout: {
      objetivo: 'Recomposición corporal',
      nivel: 'Principiante',
      pasosMeta: '8,000 pasos/día',
      notasGenerales: 'Mantener técnica controlada, hidratarse con 500–750 mL de agua durante la sesión y descansar 7–8 horas por noche.',
      sesiones: [],
    },
    plan: {
      objetivo: '', hidratacion: '', omitidos: '', grasasCoccion: '', medicamentosCuidado: '',
      incluirIntercambios: true,
      recomendaciones: [{ titulo: 'Horarios y organización', texto: '' }],
      dias: DAY_LABELS.map((dia) => ({
        dia, titulo: '',
        comidas: MEAL_NAMES.map(() => ({ platillo: '', preparacion: '' })),
      })),
    },
  };
}

function normalizeMealLogs(rawArr, fallbackArr) {
  if (!Array.isArray(rawArr) || rawArr.length === 0) return fallbackArr;
  return rawArr.map((item, idx) => ({
    nombre: (item && item.nombre !== undefined && String(item.nombre).trim())
      ? String(item.nombre)
      : (MEAL_NAMES[idx] || `Comida ${idx + 1}`),
    hora: (item && item.hora !== undefined) ? String(item.hora) : '',
    texto: (item && item.texto !== undefined) ? String(item.texto) : '',
  }));
}

function normalizePatient(raw) {
  const base = createBlankPatient();
  if (!raw || typeof raw !== 'object') return base;
  const p = {
    ...base,
    ...raw,
    idKey: raw.idKey || base.idKey,
    id: { ...base.id, ...(raw.id || {}) },
    ant: { ...base.ant, ...(raw.ant || {}) },
    signos: { ...base.signos, ...(raw.signos || {}) },
    signosNotas: { ...base.signosNotas, ...(raw.signosNotas || {}) },
    vitales: { ...base.vitales, ...(raw.vitales || {}) },
    bio: Array.isArray(raw.bio) ? raw.bio : base.bio,
    antro: { ...base.antro, ...(raw.antro || {}) },
    history: Array.isArray(raw.history) ? raw.history : [],
    dieteticos: { ...base.dieteticos, ...(raw.dieteticos || {}) },
    dietaHabitual: normalizeMealLogs(raw.dietaHabitual, base.dietaHabitual),
    frecuencia: Array.isArray(raw.frecuencia) && raw.frecuencia.length ? raw.frecuencia : base.frecuencia,
    r24: {
      comidas: normalizeMealLogs(raw.r24 && raw.r24.comidas, base.r24.comidas),
      smae: { ...emptySmaeMap(), ...((raw.r24 && raw.r24.smae) || {}) },
      diagnostico: (raw.r24 && raw.r24.diagnostico) || '',
    },
    req: {
      ...base.req,
      ...(raw.req || {}),
      sumarEntreno: Boolean(raw.req && raw.req.sumarEntreno),
      tiempos: (raw.req && Array.isArray(raw.req.tiempos) && raw.req.tiempos.length === 5) ? raw.req.tiempos : base.req.tiempos,
      distSmae: { ...emptyDistMap(), ...((raw.req && raw.req.distSmae) || {}) },
    },
    pes: Array.isArray(raw.pes) && raw.pes.length ? raw.pes : base.pes,
    soap: { ...base.soap, ...(raw.soap || {}) },
    supplements: Array.isArray(raw.supplements) ? raw.supplements : [],
    workout: {
      ...base.workout,
      ...(raw.workout || {}),
      sesiones: (raw.workout && Array.isArray(raw.workout.sesiones)) ? raw.workout.sesiones.map((s) => ({
        id: s.id || uid('ses'),
        dia: s.dia || 'Día',
        nombre: s.nombre || 'Sesión',
        lugar: s.lugar || 'Gimnasio',
        metKey: s.metKey || 'pesas_mod',
        metVal: parseNum(s.metVal) || 5.0,
        duracionMin: parseNum(s.duracionMin) || 45,
        calentamiento: s.calentamiento || '',
        enfriamiento: s.enfriamiento || '',
        ejercicios: Array.isArray(s.ejercicios) ? s.ejercicios.map((ex) => ({
          nombre: ex.nombre || '',
          grupo: ex.grupo || 'General',
          patron: ex.patron || 'general',
          series: ex.series || '3',
          reps: ex.reps || '10–12',
          carga: ex.carga || '',
          descanso: ex.descanso || '60 s',
          notas: ex.notas || '',
          videoUrl: ex.videoUrl || ytSearchUrl(ex.nombre || 'ejercicio'),
        })) : [],
      })) : [],
    },
    plan: {
      ...base.plan,
      ...(raw.plan || {}),
      incluirIntercambios: raw.plan && raw.plan.incluirIntercambios !== undefined ? Boolean(raw.plan.incluirIntercambios) : true,
      recomendaciones: (raw.plan && Array.isArray(raw.plan.recomendaciones)) ? raw.plan.recomendaciones : base.plan.recomendaciones,
      dias: (raw.plan && Array.isArray(raw.plan.dias) && raw.plan.dias.length === 7) ? raw.plan.dias : base.plan.dias,
    },
  };
  return p;
}

function normalizeState(raw) {
  if (!raw || !Array.isArray(raw.patients) || raw.patients.length === 0) {
    const demo = createDemoPatient();
    return {
      activeId: demo.idKey,
      lastSavedAt: Date.now(),
      profile: defaultProfile(),
      appointments: [
        { id: uid('cita'), patientId: demo.idKey, patientName: demo.id.nombre, fecha: todayISO(), hora: '10:00', tipo: 'Seguimiento', estado: 'Confirmada', notas: 'Revisar medidas, evolución y apego a rutina.' },
      ],
      customRecipes: [],
      customDietTemplates: [],
      customWorkoutTemplates: [],
      patients: [demo],
    };
  }
  const patients = raw.patients.map(normalizePatient);
  const activeId = patients.some((p) => p.idKey === raw.activeId) ? raw.activeId : patients[0].idKey;
  const mergedProfile = { ...defaultProfile(), ...(raw.profile || {}) };
  if (mergedProfile.consultorio === 'NutriStudio · Mi Consultorio') {
    mergedProfile.consultorio = 'NutriIA · Mi Consultorio';
  }
  return {
    activeId,
    lastSavedAt: raw.lastSavedAt || Date.now(),
    profile: mergedProfile,
    appointments: Array.isArray(raw.appointments) ? raw.appointments : [],
    customRecipes: Array.isArray(raw.customRecipes) ? raw.customRecipes : [],
    customDietTemplates: Array.isArray(raw.customDietTemplates) ? raw.customDietTemplates : [],
    customWorkoutTemplates: Array.isArray(raw.customWorkoutTemplates) ? raw.customWorkoutTemplates : [],
    patients,
  };
}

function createDemoPatient() {
  const p = createBlankPatient();
  p.idKey = 'px_elena_demo';
  p.id = {
    fecha: todayISO(),
    folio: 'EJ-001',
    nombre: 'Elena Morales Vega (Ejemplo)',
    edad: '19',
    sexo: 'F',
    edoCivil: 'Soltera',
    escolaridad: 'Universidad',
    ocupacion: 'Estudiante y trabajo de medio tiempo',
    motivo: 'Mejorar hábitos de alimentación y composición corporal',
    objetivoTag: 'Recomposición',
    telefono: '',
  };
  p.ant = {
    ahf: 'Madre con antecedente de hipotiroidismo',
    toxicomanias: 'No',
    actividadFisica: 'Gym 3–4 veces por semana, 40–50 min por sesión',
    suenoTrabajo: 'Duerme 9:30 pm y despierta 6:30 am (aprox. 9 h)',
    padecimientos: 'Acidez ocasional cuando pasa muchas horas sin comer',
    dxMedico: 'Gastritis funcional leve',
    farmacos: 'Omeprazol 20 mg en ayuno (según indicación médica)',
  };
  p.antro = {
    pesoActual: '64.5', pesoHabitual: '', talla: '156.3',
    cBrazo: '28.5', cBrazoContraido: '29.6', cCintura: '71.3', cCadera: '106.5', cMuneca: '15.2', cPantorrilla: '36.2',
    dHumero: '6.2', dFemur: '9.1',
    pcb: '8', pct: '17', pcse: '11', pcsi: '15', supraespinal: '13', abdominal: '18', muslo: '24', pantorrillaPl: '15',
    formulaGrasa: 'durnin', grasaManual: '',
    interpretacion: 'IMC de 26.4 kg/m² (numéricamente en sobrepeso); sin embargo, PCT de 17 mm (percentil 50, normalidad), cintura de 71.3 cm (< 80 cm, sin riesgo cardiometabólico) e ICC de 0.67 (distribución ginoide), descartando exceso de adiposidad visceral.',
  };
  p.history = [
    { fecha: '2026-10-15', peso: 66.2, pctGrasa: 28.4, mlg: 47.4, cintura: 74.0, imc: 27.1, sumPliegues: 129, nota: 'Valoración inicial (ejemplo)' },
    { fecha: '2026-11-18', peso: 65.3, pctGrasa: 27.3, mlg: 47.5, cintura: 72.5, imc: 26.7, sumPliegues: 123, nota: 'Control 1 — mejor adherencia' },
    { fecha: todayISO(),  peso: 64.5, pctGrasa: 26.5, mlg: 47.4, cintura: 71.3, imc: 26.4, sumPliegues: 121, nota: 'Control 2 — recomposición favorable' },
  ];
  p.dieteticos = {
    numComidas: '4', entreComidas: 'NO', alergias: 'SI — Pulpo',
    excluidos: 'Leguminosas, leche líquida y verduras crucíferas (brócoli, coliflor, col)',
    salExtra: 'NO', grasaCocinar: 'Aceite de oliva y mantequilla', aguaDia: '3.5 lt',
    bebidas: 'Agua natural y té sin azúcar', horariosEstablecidos: 'NO',
    metodos: 'Plancha, asado, vapor', suplementos: 'No', horasPantalla: '',
  };
  p.dietaHabitual = [
    { nombre: 'Desayuno', hora: '7:40 am', texto: 'Licuado en agua de fresa y plátano con avena y almendras' },
    { nombre: 'Colación Matutina', hora: '11:00 am', texto: 'Pasta con verdura y pollo' },
    { nombre: 'Comida', hora: '4:00–5:00 pm', texto: 'Guisados como papa con pollo; ocasionalmente fruta o gelatina s/azúcar' },
    { nombre: 'Colación Vespertina', hora: '', texto: '' },
    { nombre: 'Cena', hora: '8:30 pm', texto: 'Omelette de huevo con jamón y jitomate + té de manzanilla s/azúcar' },
  ];
  p.frecuencia = [
    { grupo: 'Frutas', tipo: 'Plátano, fresa, papaya, manzana', dias: '7' },
    { grupo: 'Verduras', tipo: 'No crucíferas', dias: '7' },
    { grupo: 'Alimentos de origen animal', tipo: 'Pollo, pescado, res', dias: '5' },
    { grupo: 'Leguminosas', tipo: 'No consume', dias: '0' },
    { grupo: 'Lácteos', tipo: 'Queso y yogur griego', dias: '3' },
    { grupo: 'Cereales', tipo: 'Avena, arroz, tortilla, quinoa', dias: '7' },
    { grupo: 'Grasas', tipo: 'Aceite de oliva, frutos secos y aguacate', dias: '7' },
    { grupo: 'Azúcares', tipo: 'Jugos ocasionales', dias: '3' },
  ];
  p.r24.comidas = [
    { nombre: 'Desayuno', hora: '7:40', texto: '1 licuado de agua: ½ plátano, 1 tz fresas, 1/3 tz avena, 5 almendras' },
    { nombre: 'Colación Matutina', hora: '10:40–11:00 am', texto: '1 tz pasta, 90 g pollo, 2 tz verdura (lechuga, jitomate, pimiento)' },
    { nombre: 'Comida', hora: '4:00 pm', texto: '2/3 tz papa, 15 champiñones, 1 tz espinaca, 150 g pollo' },
    { nombre: 'Colación Vespertina', hora: '', texto: '' },
    { nombre: 'Cena', hora: '8:00 pm', texto: '2 huevos revueltos, 2 rebanadas jamón, ½ jitomate' },
  ];
  p.r24.smae.verduras = { eq: 6.0, notas: '2 tz mixta, 15 champiñones, 1 tz espinaca, ½ jitomate' };
  p.r24.smae.frutas   = { eq: 2.0, notas: '½ plátano, 1 tz fresas' };
  p.r24.smae.cyt_sg   = { eq: 5.0, notas: '1/3 tz avena cruda, 1 tz pasta, 2/3 tz papa' };
  p.r24.smae.aoa_mb   = { eq: 8.0, notas: '240 g pechuga de pollo' };
  p.r24.smae.aoa_b    = { eq: 1.0, notas: '2 rebanadas jamón de pavo' };
  p.r24.smae.aoa_m    = { eq: 2.0, notas: '2 huevos enteros' };
  p.r24.smae.ayg_cp   = { eq: 0.5, notas: '5 almendras' };
  p.r24.diagnostico = 'La paciente ficticia de ejemplo consume 1,180 kcal/día por tabla SMAE (1,135.5 kcal por 4-4-9), ingesta inferior a su GEB, con proporción elevada de proteínas (35.4% del VET; 1.56 g/kg) y déficit marcado de lípidos (18.6% del VET; 23.5 g).';

  p.req = {
    ecuacion: 'mifflin', pesoUsar: 'actual', metodo: 'suma',
    etaPct: 10, afPct: 15, fa: 1.375, fe: 1.0, ajusteKcal: 0, metaKcal: 1700,
    sumarEntreno: false,
    justificacion: 'Se elige Mifflin-St Jeor con peso actual (64.5 kg) ya que PCT (17 mm) y cintura (71.3 cm) descartan exceso de adiposidad visceral. Se prescribe un plan normocalórico de 1,700 kcal/día para normalizar disponibilidad energética y favorecer recomposición corporal.',
    pctHC: 55, pctL: 25, pctP: 20,
    justMacros: 'Distribución dentro de rangos AMDR del IOM: 55% HC (233.8 g) para rendimiento escolar y entrenamiento, 25% lípidos (47.2 g) para revertir el déficit previo y 20% proteínas (85.0 g; 1.32 g/kg) para preservar masa magra.',
    tiempos: [
      { nombre: 'Desayuno',            hora: '7:40 h',          pct: 20 },
      { nombre: 'Colación Matutina',   hora: '11:00 h',         pct: 25 },
      { nombre: 'Comida',              hora: '16:00 – 17:00 h', pct: 35 },
      { nombre: 'Colación Vespertina', hora: '',                pct: 0 },
      { nombre: 'Cena',                hora: '20:00 – 20:30 h', pct: 20 },
    ],
    justTiempos: 'Plan fraccionado en 4 tiempos respetando horarios escolares y laborales; colación matutina (25%) y comida (35%) sostienen la energía durante la tarde, con cena ligera (~20%) para favorecer la tolerancia gástrica.',
    distSmae: emptyDistMap(),
  };
  p.req.distSmae.verduras   = [0, 2,   2,   0, 1.5];
  p.req.distSmae.frutas     = [2, 0,   1,   0, 0];
  p.req.distSmae.cyt_sg     = [1, 3.5, 3.5, 0, 2];
  p.req.distSmae.aoa_mb     = [0, 2,   0,   0, 0];
  p.req.distSmae.aoa_b      = [0, 0,   2,   0, 0];
  p.req.distSmae.aoa_m      = [0, 0,   0,   0, 2];
  p.req.distSmae.leche_desc = [1, 0,   0,   0, 0];
  p.req.distSmae.ayg_sp     = [0, 1.5, 2,   0, 0];
  p.req.distSmae.ayg_cp     = [1, 0,   0,   0, 0.5];

  p.pes = [
    {
      p: 'Ingesta energética insuficiente (NI-1.2)',
      e: 'un patrón de alimentación restrictivo o limitado en variedad',
      s: 'un recordatorio de 24 horas con 1,180 kcal/día frente a un GET estimado de 1,700 kcal/día (Mifflin-St Jeor, 69.4% de adecuación)',
    },
    {
      p: 'Ingesta insuficiente de lípidos (NI-5.5.1)',
      e: 'baja inclusión de fuentes de grasas saludables',
      s: 'un R24 con 23.5 g/día (18.6% del VET) frente a 47.2 g/día (25% del VET) prescritos (49.8% de adecuación)',
    },
  ];

  p.supplements = [
    { nombre: 'Creatina monohidratada', dosis: '3–5 g/día (constante)', horario: 'Con comida principal o post-entreno', indicacion: 'Apoyo en fuerza y recomposición corporal.' },
    { nombre: 'Omega-3 (EPA + DHA)', dosis: '1,000 mg/día', horario: 'Con comida', indicacion: 'Salud cardiovascular y antiinflamatorio.' },
  ];

  const tplW = WORKOUT_TEMPLATES[1]; // Torso / Pierna 4 días
  p.workout = {
    objetivo: 'Recomposición corporal y fuerza',
    nivel: tplW.nivel,
    pasosMeta: tplW.pasosMeta,
    notasGenerales: 'Mantener técnica controlada, hidratarse con 500–750 mL de agua durante el entrenamiento y respetar 48 h de recuperación por grupo muscular.',
    sesiones: JSON.parse(JSON.stringify(tplW.sesiones)).map((s) => ({ ...s, id: uid('ses') })),
  };

  p.soap = {
    s: 'Paciente femenino de 19 años (caso ficticio de ejemplo), soltera, estudiante; acude para mejorar hábitos y composición corporal. Antecedente materno de hipotiroidismo y gastritis funcional leve tratada con omeprazol 20 mg en ayuno. Sin toxicomanías; realiza gimnasio 4 días/semana (45–50 min) y duerme ~9 h.\nRealiza 4 tiempos de comida al día. Alergia al pulpo; excluye leguminosas, leche líquida y crucíferas. Consume 3.5 L agua/día.',
    o: 'A (Antropométricos): Peso 64.5 kg; talla 156.3 cm; IMC 26.4 kg/m²; PCT 17 mm; PCSE 11 mm; cintura 71.3 cm; cadera 106.5 cm; ICC 0.67.\nB (Bioquímicos): Sin laboratorios recientes.\nC (Clínicos): Sin signos carenciales.\nD (Dietéticos): R24 con 1,180 kcal/día (100.5 g P, 23.5 g L, 130.5 g HC). Mifflin-St Jeor: GEB 1,365.9 kcal y GET prescrito 1,700 kcal/día.',
    a: 'IMC 26.4 kg/m² con PCT en p50 (17 mm), cintura 71.3 cm e ICC 0.67 (distribución ginoide), descartando exceso de adiposidad visceral. R24 hipocalórico (69.4% adecuación) y bajo en lípidos (49.8%).\nPES 1: Ingesta energética insuficiente (NI-1.2) relacionado con patrón restrictivo, evidenciado por R24 de 1,180 kcal vs 1,700 kcal GET (69.4%).\nPES 2: Ingesta insuficiente de lípidos (NI-5.5.1) relacionado con baja inclusión de grasas saludables, evidenciado por 23.5 g vs 47.2 g prescritos (49.8%).',
    p: 'Plan alimenticio normocalórico de 1,700 kcal/día (55% HC [233.8 g], 25% L [47.2 g], 20% P [85.0 g]) en 4 tiempos. Exclusiones: sin pulpo, crucíferas, leguminosas ni leche líquida.\nEntrenamiento: Rutina Torso/Pierna 4 días/semana (45–50 min/sesión) + meta 8,500–10,000 pasos/día.\nSuplementación: Creatina monohidratada 3–5 g/día y Omega-3 1,000 mg/día.\nSeguimiento en 2–4 semanas.',
  };

  p.plan = {
    objetivo: '1,700 kcal/día (Mantenimiento y recomposición corporal)',
    hidratacion: '3.0 a 3.5 litros de agua natural distribuida en el día',
    omitidos: 'Libre de pulpo (alergia), sin crucíferas (brócoli, coliflor, col), sin leguminosas y sin leche líquida',
    grasasCoccion: 'Aceite de oliva medido en cucharaditas; preparaciones a la plancha, asadas o al vapor; aguacate, almendras y nueces',
    medicamentosCuidado: 'Tomar omeprazol en ayuno 30 min antes del desayuno; evitar irritantes y cenas pesadas',
    incluirIntercambios: true,
    recomendaciones: [
      { titulo: 'Horarios y organización', texto: 'Tu plan está dividido en 4 comidas fáciles de llevar. El licuado matutino se prepara con agua, yogur griego, fruta y avena para salir rápido.' },
      { titulo: 'Grasas saludables', texto: 'Mide el aceite de oliva con cucharadita e incluye aguacate, almendras o nueces para cubrir energía y salud hormonal.' },
      { titulo: 'Entrenamiento y recuperación', texto: 'Cumple tus 4 sesiones Torso/Pierna y prioriza 7–8 horas de sueño para potenciar la recomposición corporal.' },
      { titulo: 'Cuidado gástrico', texto: 'Evita ayunos mayores a 5 horas y toma el omeprazol 30 min antes del desayuno según indicación médica.' },
    ],
    dias: [
      {
        dia: 'LUNES', titulo: 'Clásico Mexicano y Pasta Fresca',
        comidas: [
          { platillo: 'Licuado de fresa, plátano y almendras: ½ plátano + 1 tz fresas, 1/3 tz avena cruda, ¾ tz yogur griego s/azúcar, 10 almendras + 1 tz agua', preparacion: 'Licúa todos los ingredientes con agua fría y canela durante 1 minuto.' },
          { platillo: 'Ensalada de pasta fusilli con pollo: 1 ¾ tz pasta cocida, 60 g pechuga en fajitas, 2 tz lechuga, cherry y pimiento, 1 ½ cdita aceite oliva', preparacion: 'Mezcla pasta fría con pollo asado y verduras; aliña con aceite, limón y orégano.' },
          { platillo: 'Bistec con papas, espinaca y aguacate: 60 g bistec magro, 2/3 tz papa + 3 tostadas horneadas, 2 tz espinaca, jitomate y cebolla, 1/3 aguacate + 1 cdita aceite, 1 manzana', preparacion: 'Sella el bistec con cebolla y jitomate; agrega papa cocida y espinaca. Sirve con aguacate y tostadas.' },
          { platillo: '', preparacion: '' },
          { platillo: 'Huevos a la mexicana con tostadas y nueces: 2 huevos, 1 ½ tz jitomate, cebolla y calabacita, 4 tostadas horneadas, 3 mitades de nuez', preparacion: 'Acitrona verduras, agrega huevos batidos y acompaña con tostadas y nueces.' },
        ],
      },
      {
        dia: 'MARTES', titulo: 'Sabores Tropicales y Fajitas',
        comidas: [
          { platillo: 'Smoothie de papaya, plátano y nuez: 1 tz papaya + ½ plátano, 1/3 tz avena cruda, ¾ tz yogur griego s/azúcar, 6 mitades de nuez + 1 tz agua', preparacion: 'Procesa en licuadora con un toque de vainilla.' },
          { platillo: 'Bowl de arroz blanco, pollo y aguacate: 1 tz arroz + 3 galletas habaneras, 60 g pollo deshebrado, 2 tz pepino, zanahoria y espinaca, 1/3 aguacate', preparacion: 'Coloca arroz como base, encima pollo con limón, verduras frescas y aguacate.' },
          { platillo: 'Fajitas de pollo con champiñones: 70 g pollo, ½ tz arroz rojo + 2 tortillas, 2 tz champiñones y pimientos, 1 cdita aceite + 1/3 aguacate, 1 tz fresas', preparacion: 'Saltea pollo en tiras con pimiento, cebolla y champiñones; sirve con arroz y tortillas.' },
          { platillo: '', preparacion: '' },
          { platillo: 'Omelette de espinaca y champiñón: 2 huevos, ½ tz espinaca y 1 tz champiñones, 2 rebanadas pan integral tostado, 5 almendras', preparacion: 'Cuaja el omelette en sartén antiadherente y rellena con verduras salteadas.' },
        ],
      },
      {
        dia: 'MIÉRCOLES', titulo: 'Bowl de Manzana y Picadillo Casero',
        comidas: [
          { platillo: 'Licuado o bowl de manzana, fresa y canela: 1 manzana + 1 tz fresas, 1/3 tz avena, ¾ tz yogur griego s/azúcar, 10 almendras', preparacion: 'Licúa con agua y canela, o sirve en tazón.' },
          { platillo: 'Ensalada de atún con coditos: 1 ¾ tz pasta coditos, 60 g atún en agua, 2 tz jitomate, apio, lechuga y pimiento, 1 cdita aceite + 1/6 aguacate', preparacion: 'Mezcla pasta fría con atún drenado, verduras, aceite de oliva y limón.' },
          { platillo: 'Picadillo de res con verduras: 60 g carne magra, ½ tz papa + 2 tortillas, 2 tz zanahoria, chayote y calabacita, 1 cdita aceite + 1/3 aguacate, 2 guayabas', preparacion: 'Cuece la carne en caldillo de jitomate con las verduras en cubos.' },
          { platillo: '', preparacion: '' },
          { platillo: 'Huevos revueltos con ejotes: 2 huevos, 1 ½ tz ejotes y jitomate, 2 tortillas calientes, 3 nueces', preparacion: 'Saltea ejotes con jitomate y cebolla, agrega huevos y sirve en taquitos.' },
        ],
      },
      {
        dia: 'JUEVES', titulo: 'Frutos Rojos y Pescado a la Veracruzana',
        comidas: [
          { platillo: 'Licuado de frutos rojos y avena: 1 tz fresas + ½ plátano, 1/3 tz avena, ¾ tz yogur griego s/azúcar, 10 almendras + 1 tz agua', preparacion: 'Licúa hasta obtener consistencia suave.' },
          { platillo: 'Salpicón ligero de pollo: 7 tostadas horneadas, 60 g pechuga deshebrada, 2 tz lechuga, jitomate, pepino y zanahoria, 1 cdita aceite + 1/6 aguacate', preparacion: 'Mezcla pollo con verduras, aceite de oliva y limón.' },
          { platillo: 'Filete de pescado a la veracruzana: 80 g filete blanco + 20 g panela, 70 g arroz + 2 tortillas, 2 tz jitomate, pimiento y calabacita, 1 cdita aceite + 1/3 aguacate, 1 naranja', preparacion: 'Sella el filete y báñalo en salsa casera de jitomate y pimiento.' },
          { platillo: '', preparacion: '' },
          { platillo: 'Huevos divorciados al comal: 2 huevos, 2 tortillas al comal, 1 tz salsa y 1 nopal asado, 3 mitades de nuez', preparacion: 'Cocina sin aceite sobre tortillas calientes y baña con salsa tibia.' },
        ],
      },
      {
        dia: 'VIERNES', titulo: 'Quinoa Fresca y Alambre Mexicano',
        comidas: [
          { platillo: 'Licuado de papaya, fresa y almendras: 1 tz papaya + 1 tz fresas, 1/3 tz avena, ¾ tz yogur griego s/azúcar, 10 almendras + 1 tz agua', preparacion: 'Bate durante 1 minuto hasta integrar.' },
          { platillo: 'Ensalada de quinoa y pasta con pollo: 1 tz pasta + ¾ tz quinoa/arroz, 60 g pollo, 2 tz espinaca, pepino y jitomate, 1 ½ cdita aceite oliva', preparacion: 'Combina todo con limón y hierbas finas.' },
          { platillo: 'Alambre de res con pimientos: 60 g bistec magro, ½ tz papa + 2 tortillas, 2 tz pimiento, cebolla y champiñones, 1 cdita aceite + 1/3 aguacate, 1 manzana', preparacion: 'Asa la res con las verduras y la papa hasta dorar.' },
          { platillo: '', preparacion: '' },
          { platillo: 'Huevos con calabacitas a la mexicana: 2 huevos, 1 ½ tz calabacita y jitomate, 2 rebanadas pan integral tostado, 5 almendras', preparacion: 'Cuece la calabacita con jitomate y agrega huevo batido a fuego bajo.' },
        ],
      },
      {
        dia: 'SÁBADO', titulo: 'Overnight Oats y Tinga de Pollo',
        comidas: [
          { platillo: 'Overnight oats de manzana y plátano: 1 manzana + ½ plátano, 1/3 tz avena hidratada, ¾ tz yogur griego s/azúcar, 6 mitades de nuez', preparacion: 'Remoja avena con agua y canela desde la noche anterior.' },
          { platillo: 'Pasta fría primavera con pollo: 1 ¾ tz pasta, 60 g pechuga a la plancha, 2 tz zanahoria, chayote y espinaca, 1 cdita aceite + 1/6 aguacate', preparacion: 'Mezcla pasta con verduras al dente y pollo; aliña con aceite y limón.' },
          { platillo: 'Tinga casera de pollo: 70 g pollo deshebrado, 5 tostadas + 1/3 tz papa, 2 tz jitomate, cebolla y lechuga, 1 cdita aceite + 1/3 aguacate, 1 tz papaya', preparacion: 'Acitrona cebolla, agrega pollo, papa y salsa de jitomate suave.' },
          { platillo: '', preparacion: '' },
          { platillo: 'Omelette caprese: 2 huevos, 1 ½ tz jitomate y espinaca, 4 tostadas horneadas, 5 almendras', preparacion: 'Prepara el omelette sin aceite y rellena con jitomate, espinaca y albahaca.' },
        ],
      },
      {
        dia: 'DOMINGO', titulo: 'Licuado Dominical y Puntas en Salsa Verde',
        comidas: [
          { platillo: 'Licuado de fresa, plátano y almendras: ½ plátano + 1 tz fresas, 1/3 tz avena, ¾ tz yogur griego s/azúcar, 10 almendras + 1 tz agua', preparacion: 'Licúa hasta obtener textura espumosa.' },
          { platillo: 'Guisado ligero de pollo con calabacitas: 1 tz arroz + 1 ½ tortillas, 60 g pollo, 2 tz calabacita, jitomate y pimiento, 1 cdita aceite + 1/6 aguacate', preparacion: 'Saltea pollo con verduras hasta lograr un guisado jugoso.' },
          { platillo: 'Puntas de res en salsa verde: 60 g res magra, 2/3 tz papa + 1 ½ tortillas, 2 tz nopales, tomate verde y espinaca, 1 cdita aceite + 1/3 aguacate, 1 pera', preparacion: 'Dora las puntas y vierte salsa verde con espinaca, nopales y papa.' },
          { platillo: '', preparacion: '' },
          { platillo: 'Huevos con champiñones al epazote: 2 huevos, 1 ½ tz champiñones y jitomate, 2 rebanadas pan integral tostado, 3 mitades de nuez', preparacion: 'Saltea champiñones con epazote y añade huevos.' },
        ],
      },
    ],
  };
  return p;
}

/* =========================================================================
   CLINICAL, SOMATOTYPE & METS CALCULATIONS
   ========================================================================= */
function classifyIMC(imc) {
  if (!imc) return '';
  if (imc < 18.5) return 'Bajo peso';
  if (imc < 25.0) return 'Normopeso';
  if (imc < 30.0) return 'Sobrepeso';
  if (imc < 35.0) return 'Obesidad grado I';
  if (imc < 40.0) return 'Obesidad grado II';
  return 'Obesidad grado III';
}

function classifySomatotype(endo, meso, ecto) {
  const diff = 0.5;
  if (Math.abs(endo - meso) <= diff && Math.abs(meso - ecto) <= diff && Math.abs(endo - ecto) <= diff) return 'Central';
  if (endo > meso && endo > ecto) {
    if (Math.abs(meso - ecto) <= diff) return 'Endomorfo balanceado';
    return meso > ecto ? 'Endo-mesomorfo' : 'Endo-ectomorfo';
  }
  if (meso > endo && meso > ecto) {
    if (Math.abs(endo - ecto) <= diff) return 'Mesomorfo balanceado';
    return endo > ecto ? 'Meso-endomorfo' : 'Meso-ectomorfo';
  }
  if (ecto > endo && ecto > meso) {
    if (Math.abs(endo - meso) <= diff) return 'Ectomorfo balanceado';
    return meso > endo ? 'Ecto-mesomorfo' : 'Ecto-endomorfo';
  }
  if (Math.abs(endo - meso) <= diff) return 'Mesomorfo-endomorfo';
  if (Math.abs(meso - ecto) <= diff) return 'Mesomorfo-ectomorfo';
  return 'Endomorfo-ectomorfo';
}

function calcHeathCarter(antro, peso, tallaCm) {
  const tri = parseNum(antro.pct);
  const sub = parseNum(antro.pcse);
  const supEff = parseNum(antro.supraespinal) || parseNum(antro.pcsi);
  const calPl = parseNum(antro.pantorrillaPl);
  const hum = parseNum(antro.dHumero);
  const fem = parseNum(antro.dFemur);
  const armCEff = parseNum(antro.cBrazoContraido) || parseNum(antro.cBrazo);
  const calfC = parseNum(antro.cPantorrilla);

  const missing = [];
  if (!(peso > 0)) missing.push('Peso');
  if (!(tallaCm > 0)) missing.push('Talla');
  if (!(tri > 0)) missing.push('PCT');
  if (!(sub > 0)) missing.push('PCSE');
  if (!(supEff > 0)) missing.push('Supraespinal / PCSI');
  if (!(calPl > 0)) missing.push('Pl. Pantorrilla');
  if (!(hum > 0)) missing.push('D. Húmero');
  if (!(fem > 0)) missing.push('D. Fémur');
  if (!(armCEff > 0)) missing.push('C. Brazo contr.');
  if (!(calfC > 0)) missing.push('C. Pantorrilla');

  // Endomorfia
  const endoReady = tallaCm > 0 && tri > 0 && sub > 0 && supEff > 0;
  let endo = 0;
  if (endoReady) {
    const Xc = (tri + sub + supEff) * (170.18 / tallaCm);
    endo = Math.max(0.1, -0.7182 + 0.1451 * Xc - 0.00068 * Xc * Xc + 0.0000014 * Xc * Xc * Xc);
  }

  // Mesomorfia
  const mesoReady = tallaCm > 0 && tri > 0 && calPl > 0 && hum > 0 && fem > 0 && armCEff > 0 && calfC > 0;
  let meso = 0;
  if (mesoReady) {
    const cArm = armCEff - (tri / 10);
    const cCalf = calfC - (calPl / 10);
    meso = Math.max(0.1, 0.858 * hum + 0.601 * fem + 0.188 * cArm + 0.161 * cCalf - 0.131 * tallaCm + 4.5);
  }

  // Ectomorfia (Índice ponderal)
  const ectoReady = peso > 0 && tallaCm > 0;
  let ecto = 0;
  if (ectoReady) {
    const hwr = tallaCm / Math.cbrt(peso);
    if (hwr >= 40.75) ecto = 0.732 * hwr - 28.58;
    else if (hwr > 38.25) ecto = 0.463 * hwr - 17.63;
    else ecto = 0.1;
    ecto = Math.max(0.1, ecto);
  }

  const ready = endoReady && mesoReady && ectoReady;
  const somatoX = ready ? ecto - endo : 0;
  const somatoY = ready ? 2 * meso - (endo + ecto) : 0;

  return {
    ready,
    endoReady,
    mesoReady,
    ectoReady,
    endo: endoReady ? Number(endo.toFixed(1)) : 0,
    meso: mesoReady ? Number(meso.toFixed(1)) : 0,
    ecto: ectoReady ? Number(ecto.toFixed(1)) : 0,
    x: ready ? Number(somatoX.toFixed(2)) : 0,
    y: ready ? Number(somatoY.toFixed(2)) : 0,
    label: ready ? classifySomatotype(endo, meso, ecto) : (endoReady || ectoReady || mesoReady ? 'Cálculo parcial' : 'Sin medidas'),
    missing,
  };
}

function durninCoeffs(sexo, edadEff) {
  if (sexo === 'M') {
    if (edadEff < 17) return { c: 1.1533, m: 0.0643 };
    if (edadEff <= 19) return { c: 1.1620, m: 0.0630 };
    if (edadEff <= 29) return { c: 1.1631, m: 0.0632 };
    if (edadEff <= 39) return { c: 1.1422, m: 0.0544 };
    if (edadEff <= 49) return { c: 1.1620, m: 0.0700 };
    return { c: 1.1715, m: 0.0779 };
  }
  if (edadEff < 17) return { c: 1.1369, m: 0.0598 };
  if (edadEff <= 19) return { c: 1.1549, m: 0.0678 };
  if (edadEff <= 29) return { c: 1.1599, m: 0.0717 };
  if (edadEff <= 39) return { c: 1.1423, m: 0.0632 };
  if (edadEff <= 49) return { c: 1.1333, m: 0.0612 };
  return { c: 1.1339, m: 0.0645 };
}

function siriFromDc(dc) {
  return dc > 0 ? Math.max(2, (495 / dc) - 450) : 0;
}

function calcBodyFat(antro, sexo, edad) {
  const pcb = parseNum(antro.pcb);
  const pct = parseNum(antro.pct);
  const pcse = parseNum(antro.pcse);
  const pcsi = parseNum(antro.pcsi);
  const supra = parseNum(antro.supraespinal);
  const abd = parseNum(antro.abdominal);
  const muslo = parseNum(antro.muslo);
  const pantPl = parseNum(antro.pantorrillaPl);

  const siEff = pcsi > 0 ? pcsi : supra;
  const supEff = supra > 0 ? supra : pcsi;
  const usedDefaultAge = !(edad > 0);
  const edadEff = edad > 0 ? edad : 25;

  const allFolds = [
    { key: 'pcb', label: 'PCB', val: pcb },
    { key: 'pct', label: 'PCT', val: pct },
    { key: 'pcse', label: 'PCSE', val: pcse },
    { key: 'pcsi', label: 'PCSI', val: pcsi },
    { key: 'supraespinal', label: 'Supraesp.', val: supra },
    { key: 'abdominal', label: 'Abd.', val: abd },
    { key: 'muslo', label: 'Muslo', val: muslo },
    { key: 'pantorrillaPl', label: 'Pant.', val: pantPl },
  ];
  const capturedFolds = allFolds.filter((f) => f.val > 0);
  const sum2 = pct + pcse;
  const sum4Clin = pcb + pct + pcse + siEff;
  const sum4Faulk = pct + pcse + supEff + abd;
  const sum6 = pct + pcse + supEff + abd + muslo + pantPl;
  const sum8 = pcb + pct + pcse + pcsi + supra + abd + muslo + pantPl;

  const methods = {};

  // 1) Slaughter 2 pliegues
  if (pct > 0 && pcse > 0) {
    const s2 = pct + pcse;
    let pctVal = 0;
    if (sexo === 'M') {
      const kEdad = edadEff < 14 ? 1.7 : (edadEff < 16 ? 3.4 : 5.5);
      pctVal = s2 > 35 ? (0.783 * s2 + 1.6) : (1.21 * s2 - 0.008 * s2 * s2 - kEdad);
    } else {
      pctVal = s2 > 35 ? (0.546 * s2 + 9.7) : (1.33 * s2 - 0.013 * s2 * s2 - 2.5);
    }
    methods.slaughter2 = {
      key: 'slaughter2', ready: true, shortLabel: 'Slaughter 2p',
      label: '2 pliegues — Slaughter (PCT + PCSE)',
      pct: Math.max(2, pctVal), dc: 0, usesAge: sexo === 'M' && s2 <= 35,
    };
  } else if (pct > 0 && pantPl > 0) {
    const s2p = pct + pantPl;
    const pctVal = sexo === 'M' ? (0.735 * s2p + 1.0) : (0.610 * s2p + 5.1);
    methods.slaughter2 = {
      key: 'slaughter2', ready: true, shortLabel: 'Slaughter 2p',
      label: '2 pliegues — Slaughter (PCT + Pantorrilla)',
      pct: Math.max(2, pctVal), dc: 0, usesAge: false,
    };
  } else {
    methods.slaughter2 = { key: 'slaughter2', ready: false, shortLabel: 'Slaughter 2p', label: '2 pliegues — Slaughter' };
  }

  // 2) 2 pliegues + Siri (Sloan / Wilmore / Durnin 2p)
  if (sexo === 'F' && pct > 0 && siEff > 0) {
    const dc = 1.0764 - 0.00081 * siEff - 0.00088 * pct;
    methods.siri2 = {
      key: 'siri2', ready: dc > 0, shortLabel: 'Siri 2p (Sloan)',
      label: `2 pliegues + Siri — Sloan (${pcsi > 0 ? 'PCT + PCSI' : 'PCT + Supraesp.'})`,
      pct: siriFromDc(dc), dc, usesAge: false,
    };
  } else if (sexo === 'M' && muslo > 0 && pcse > 0) {
    const dc = 1.1043 - 0.001327 * muslo - 0.00131 * pcse;
    methods.siri2 = {
      key: 'siri2', ready: dc > 0, shortLabel: 'Siri 2p (Sloan)',
      label: '2 pliegues + Siri — Sloan (Muslo + PCSE)',
      pct: siriFromDc(dc), dc, usesAge: false,
    };
  } else if (abd > 0 && muslo > 0) {
    const dc = 1.08543 - 0.000886 * abd - 0.0004 * muslo;
    methods.siri2 = {
      key: 'siri2', ready: dc > 0, shortLabel: 'Siri 2p (Wilmore)',
      label: '2 pliegues + Siri — Wilmore (Abd. + Muslo)',
      pct: siriFromDc(dc), dc, usesAge: false,
    };
  } else if (capturedFolds.length >= 2) {
    let pair = null;
    if (pct > 0 && pcse > 0) pair = [allFolds[1], allFolds[2]];
    else if (pcb > 0 && pct > 0) pair = [allFolds[0], allFolds[1]];
    else pair = [capturedFolds[0], capturedFolds[1]];
    const pairSum = pair[0].val + pair[1].val;
    const { c, m } = durninCoeffs(sexo, edadEff);
    const dc = c - m * Math.log10(2 * pairSum);
    methods.siri2 = {
      key: 'siri2', ready: dc > 0, shortLabel: 'Durnin 2p + Siri',
      label: `2 pliegues + Siri — Durnin (${pair[0].label} + ${pair[1].label})`,
      pct: siriFromDc(dc), dc, usesAge: true,
    };
  } else {
    methods.siri2 = { key: 'siri2', ready: false, shortLabel: 'Siri 2p', label: '2 pliegues + Siri' };
  }

  // 3) Durnin & Womersley 4 pliegues + Siri (permite Supraespinal si falta PCSI)
  if (pcb > 0 && pct > 0 && pcse > 0 && siEff > 0) {
    const { c, m } = durninCoeffs(sexo, edadEff);
    const dc = c - m * Math.log10(sum4Clin);
    const supraNote = pcsi === 0 && supra > 0 ? ' (usando Supraesp.)' : '';
    methods.durnin = {
      key: 'durnin', ready: dc > 0, shortLabel: 'Durnin 4p + Siri',
      label: `4 pliegues — Durnin & Womersley + Siri${supraNote}`,
      pct: siriFromDc(dc), dc, usesAge: true,
      substituted: pcsi === 0 && supra > 0 ? 'Supraesp.→PCSI' : '',
    };
  } else {
    methods.durnin = { key: 'durnin', ready: false, shortLabel: 'Durnin 4p + Siri', label: '4 pliegues — Durnin & Womersley + Siri' };
  }

  // 4) Petroski 4 pliegues + Siri
  if (pct > 0 && pcse > 0 && siEff > 0 && pantPl > 0) {
    const s4p = pct + pcse + siEff + pantPl;
    const dc = sexo === 'M'
      ? (1.10726863 - 0.00081201 * s4p + 0.00000212 * s4p * s4p - 0.00041761 * edadEff)
      : (1.1954713 - 0.07513507 * Math.log10(s4p) - 0.00041072 * edadEff);
    methods.petroski = {
      key: 'petroski', ready: dc > 0, shortLabel: 'Petroski 4p + Siri',
      label: '4 pliegues — Petroski + Siri',
      pct: siriFromDc(dc), dc, usesAge: true,
    };
  } else {
    methods.petroski = { key: 'petroski', ready: false, shortLabel: 'Petroski 4p + Siri', label: '4 pliegues — Petroski + Siri' };
  }

  // 5) Faulkner 4 pliegues
  if (pct > 0 && pcse > 0 && supEff > 0 && abd > 0) {
    methods.faulkner = {
      key: 'faulkner', ready: true, shortLabel: 'Faulkner 4p',
      label: '4 pliegues — Faulkner',
      pct: Math.max(2, (sum4Faulk * 0.153) + 5.783), dc: 0, usesAge: false,
    };
  } else {
    methods.faulkner = { key: 'faulkner', ready: false, shortLabel: 'Faulkner 4p', label: '4 pliegues — Faulkner' };
  }

  // 6) Yuhasz / Carter 6 pliegues
  if (pct > 0 && pcse > 0 && supEff > 0 && abd > 0 && muslo > 0 && pantPl > 0) {
    methods.yuhasz = {
      key: 'yuhasz', ready: true, shortLabel: 'Yuhasz 6p',
      label: '6 pliegues — Yuhasz / Carter',
      pct: Math.max(2, sexo === 'M' ? (sum6 * 0.1051) + 2.585 : (sum6 * 0.1548) + 3.58),
      dc: 0, usesAge: false,
    };
  } else {
    methods.yuhasz = { key: 'yuhasz', ready: false, shortLabel: 'Yuhasz 6p', label: '6 pliegues — Yuhasz / Carter' };
  }

  // 7) Respaldo Durnin para cualesquiera 4+ pliegues capturados
  if (capturedFolds.length >= 4) {
    const pick4 = capturedFolds.slice(0, 4);
    const sAny4 = pick4.reduce((a, f) => a + f.val, 0);
    const { c, m } = durninCoeffs(sexo, edadEff);
    const dc = c - m * Math.log10(sAny4);
    methods.durnin4any = {
      key: 'durnin4any', ready: dc > 0, shortLabel: '4p est. + Siri',
      label: `4 pliegues est. + Siri (${pick4.map((f) => f.label).join('+')})`,
      pct: siriFromDc(dc), dc, usesAge: true,
    };
  } else {
    methods.durnin4any = { key: 'durnin4any', ready: false, shortLabel: '4p est. + Siri', label: '4 pliegues est. + Siri' };
  }

  const selectedKey = antro.formulaGrasa || 'durnin';
  let fatPct = 0;
  let fatDc = 0;
  let fatMethodUsed = '';
  let fatMethodKey = selectedKey;
  const notes = [];

  if (selectedKey === 'manual') {
    fatPct = parseNum(antro.grasaManual);
    fatMethodUsed = 'Manual (% directo / BIA)';
  } else if (methods[selectedKey] && methods[selectedKey].ready) {
    const m = methods[selectedKey];
    fatPct = m.pct;
    fatDc = m.dc || 0;
    fatMethodUsed = m.label;
    fatMethodKey = m.key;
    if (m.substituted) notes.push(`Usando ${m.substituted}`);
    if (usedDefaultAge && m.usesAge) notes.push('Edad vacía → usando 25a (captura Edad en Ficha)');
  } else if (capturedFolds.length >= 2) {
    const order = capturedFolds.length >= 4
      ? ['durnin', 'petroski', 'faulkner', 'yuhasz', 'durnin4any', 'slaughter2', 'siri2']
      : (selectedKey === 'slaughter2' ? ['slaughter2', 'siri2'] : ['siri2', 'slaughter2']);
    const fallbackKey = order.find((k) => methods[k] && methods[k].ready);
    if (fallbackKey) {
      const m = methods[fallbackKey];
      fatPct = m.pct;
      fatDc = m.dc || 0;
      fatMethodUsed = m.label;
      fatMethodKey = m.key;
      const reqMissing = selectedKey === 'durnin'
        ? ['pcb', 'pct', 'pcse', 'pcsi'].filter((k) => (k === 'pcsi' ? !(siEff > 0) : !(parseNum(antro[k]) > 0))).map((k) => k.toUpperCase()).join('/')
        : '';
      if (reqMissing) notes.push(`Falta ${reqMissing} p/ Durnin 4p · usando ${m.shortLabel}`);
      else notes.push(`Auto-respaldo: usando ${m.shortLabel}`);
      if (usedDefaultAge && m.usesAge) notes.push('Edad vacía → usando 25a (captura Edad en Ficha)');
    }
  }

  const compareKeys = ['slaughter2', 'siri2', 'durnin', 'petroski', 'faulkner', 'yuhasz'];
  const fatCompare = compareKeys
    .filter((k) => methods[k] && methods[k].ready)
    .map((k) => ({ key: k, shortLabel: methods[k].shortLabel, pct: methods[k].pct, dc: methods[k].dc || 0 }));

  return {
    pcb, pct, pcse, pcsi, supra, abd, muslo, pantPl,
    sum2, sum4Clin, sum4Faulk, sum6, sum8,
    foldsCount: capturedFolds.length,
    fatPct, fatDc, fatMethodUsed, fatMethodKey,
    fatNote: notes.join(' · '),
    fatCompare,
  };
}

function calcWorkoutMetrics(px, pesoKg) {
  const w = pesoKg > 0 ? pesoKg : 65;
  const sesiones = (px.workout && Array.isArray(px.workout.sesiones)) ? px.workout.sesiones : [];
  let minWeek = 0;
  let kcalWeek = 0;
  const detalle = sesiones.map((s) => {
    const met = parseNum(s.metVal) || 5.0;
    const dur = parseNum(s.duracionMin) || 0;
    const kcal = (met * 3.5 * w / 200) * dur;
    minWeek += dur;
    kcalWeek += kcal;
    return { id: s.id, met, dur, kcal };
  });
  return {
    count: sesiones.length,
    minWeek,
    kcalWeek,
    kcalDayAvg: kcalWeek / 7,
    detalle,
  };
}

function computeAll(px) {
  const edad = parseNum(px.id.edad);
  const sexo = px.id.sexo || 'F';
  const peso = parseNum(px.antro.pesoActual);
  const pesoHab = parseNum(px.antro.pesoHabitual);
  const rawTalla = parseNum(px.antro.talla);
  const tallaCm = (rawTalla > 0 && rawTalla < 3) ? rawTalla * 100 : rawTalla;
  const tallaM = tallaCm / 100;
  const cintura = parseNum(px.antro.cCintura);
  const cadera = parseNum(px.antro.cCadera);
  const muneca = parseNum(px.antro.cMuneca);

  const imc = (peso > 0 && tallaM > 0) ? peso / (tallaM * tallaM) : 0;
  const imcCat = classifyIMC(imc);
  const pctPesoHab = (peso > 0 && pesoHab > 0) ? (peso / pesoHab) * 100 : 0;

  const inchesOver5ft = tallaCm > 0 ? (tallaCm / 2.54) - 60 : 0;
  const pesoIdeal = tallaCm > 0 ? (sexo === 'M' ? 50 + 2.3 * inchesOver5ft : 45.5 + 2.3 * inchesOver5ft) : 0;
  const pesoAjustado = (peso > 0 && pesoIdeal > 0) ? pesoIdeal + 0.25 * (peso - pesoIdeal) : 0;

  const icc = (cintura > 0 && cadera > 0) ? cintura / cadera : 0;
  let iccCat = '';
  if (icc > 0) {
    if (sexo === 'M') iccCat = icc < 0.90 ? 'Bajo riesgo' : (icc <= 0.99 ? 'Riesgo moderado' : 'Riesgo alto');
    else iccCat = icc < 0.80 ? 'Ginoide / bajo riesgo' : (icc <= 0.85 ? 'Riesgo moderado' : 'Riesgo alto');
  }
  const ice = (cintura > 0 && tallaCm > 0) ? cintura / tallaCm : 0;
  const iceCat = ice > 0 ? (ice < 0.50 ? 'Sin riesgo (< 0.50)' : 'Riesgo aumentado (≥ 0.50)') : '';

  const rComp = (tallaCm > 0 && muneca > 0) ? tallaCm / muneca : 0;
  let compCat = '';
  if (rComp > 0) {
    if (sexo === 'M') compCat = rComp > 10.4 ? 'Pequeña' : (rComp >= 9.6 ? 'Mediana' : 'Grande');
    else compCat = rComp > 11.0 ? 'Pequeña' : (rComp >= 10.1 ? 'Mediana' : 'Grande');
  }

  const bf = calcBodyFat(px.antro, sexo, edad);
  const {
    pcb, pct, pcse, pcsi, supra, abd, muslo, pantPl,
    sum2, sum4Clin, sum4Faulk, sum6, sum8, foldsCount,
    fatPct, fatDc, fatMethodUsed, fatMethodKey, fatNote, fatCompare,
  } = bf;
  const masaGrasa = (peso > 0 && fatPct > 0) ? peso * (fatPct / 100) : 0;
  const masaLibreGrasa = (peso > 0 && fatPct > 0) ? peso - masaGrasa : 0;

  // Heath-Carter Somatotype
  const somato = calcHeathCarter(px.antro, peso, tallaCm);

  // Workout METs
  const workoutMetrics = calcWorkoutMetrics(px, peso);

  // R24 SMAE
  let r24Eq = 0, r24KcalSmae = 0, r24P = 0, r24L = 0, r24HC = 0;
  const r24Rows = SMAE_GROUPS.map((g) => {
    const entry = (px.r24 && px.r24.smae && px.r24.smae[g.id]) || { eq: 0, notas: '' };
    const eq = parseNum(entry.eq);
    const kcal = eq * g.kcal, p = eq * g.p, l = eq * g.l, hc = eq * g.hc;
    r24Eq += eq; r24KcalSmae += kcal; r24P += p; r24L += l; r24HC += hc;
    return { g, eq, notas: entry.notas || '', kcal, p, l, hc };
  });
  const r24KcalHC = r24HC * 4, r24KcalL = r24L * 9, r24KcalP = r24P * 4;
  const r24Kcal449 = r24KcalHC + r24KcalL + r24KcalP;

  // Energy
  const pesoUsar = px.req.pesoUsar || 'actual';
  const wCalc = pesoUsar === 'ideal' && pesoIdeal > 0 ? pesoIdeal : (pesoUsar === 'ajustado' && pesoAjustado > 0 ? pesoAjustado : peso);
  const wTag = pesoUsar === 'ideal' ? 'peso ideal' : (pesoUsar === 'ajustado' ? 'peso ajustado' : 'peso actual');
  const hasBase = wCalc > 0 && edad > 0;
  const hasHT = hasBase && tallaCm > 0;

  const mifflin = hasHT ? (sexo === 'M' ? 10 * wCalc + 6.25 * tallaCm - 5 * edad + 5 : 10 * wCalc + 6.25 * tallaCm - 5 * edad - 161) : 0;
  const mifflinStr = hasHT ? `(10 × ${fmt(wCalc, 1)}) + (6.25 × ${fmt(tallaCm, 1)}) − (5 × ${edad}) ${sexo === 'M' ? '+ 5' : '− 161'}` : 'Requiere peso, talla y edad';

  const harris = hasHT
    ? (sexo === 'M' ? 88.362 + 13.397 * wCalc + 4.799 * tallaCm - 5.677 * edad : 447.593 + 9.247 * wCalc + 3.098 * tallaCm - 4.330 * edad)
    : 0;
  const harrisStr = hasHT
    ? (sexo === 'M' ? `88.362 + (13.397 × ${fmt(wCalc, 1)}) + (4.799 × ${fmt(tallaCm, 1)}) − (5.677 × ${edad})` : `447.593 + (9.247 × ${fmt(wCalc, 1)}) + (3.098 × ${fmt(tallaCm, 1)}) − (4.330 × ${edad})`)
    : 'Requiere peso, talla y edad';

  let valencia = 0, valenciaStr = 'Requiere peso y edad';
  if (hasBase) {
    if (sexo === 'M') {
      if (edad <= 29) { valencia = 13.37 * wCalc + 747; valenciaStr = `(13.37 × ${fmt(wCalc, 1)}) + 747`; }
      else if (edad <= 59) { valencia = 13.08 * wCalc + 693; valenciaStr = `(13.08 × ${fmt(wCalc, 1)}) + 693`; }
      else { valencia = 14.21 * wCalc + 429; valenciaStr = `(14.21 × ${fmt(wCalc, 1)}) + 429`; }
    } else {
      if (edad <= 29) { valencia = 11.02 * wCalc + 679; valenciaStr = `(11.02 × ${fmt(wCalc, 1)}) + 679`; }
      else if (edad <= 59) { valencia = 10.92 * wCalc + 677; valenciaStr = `(10.92 × ${fmt(wCalc, 1)}) + 677`; }
      else { valencia = 10.98 * wCalc + 520; valenciaStr = `(10.98 × ${fmt(wCalc, 1)}) + 520`; }
    }
  }

  let oms = 0, omsStr = 'Requiere peso y edad';
  if (hasBase) {
    if (sexo === 'M') {
      if (edad < 18) { oms = 17.5 * wCalc + 651; omsStr = `(17.5 × ${fmt(wCalc, 1)}) + 651`; }
      else if (edad <= 30) { oms = 15.3 * wCalc + 679; omsStr = `(15.3 × ${fmt(wCalc, 1)}) + 679`; }
      else if (edad <= 60) { oms = 11.6 * wCalc + 879; omsStr = `(11.6 × ${fmt(wCalc, 1)}) + 879`; }
      else { oms = 13.5 * wCalc + 487; omsStr = `(13.5 × ${fmt(wCalc, 1)}) + 487`; }
    } else {
      if (edad < 18) { oms = 12.2 * wCalc + 746; omsStr = `(12.2 × ${fmt(wCalc, 1)}) + 746`; }
      else if (edad <= 30) { oms = 14.7 * wCalc + 496; omsStr = `(14.7 × ${fmt(wCalc, 1)}) + 496`; }
      else if (edad <= 60) { oms = 8.7 * wCalc + 829; omsStr = `(8.7 × ${fmt(wCalc, 1)}) + 829`; }
      else { oms = 10.5 * wCalc + 596; omsStr = `(10.5 × ${fmt(wCalc, 1)}) + 596`; }
    }
  }

  const katch = masaLibreGrasa > 0 ? 370 + 21.6 * masaLibreGrasa : 0;
  const katchStr = masaLibreGrasa > 0 ? `370 + (21.6 × ${fmt(masaLibreGrasa, 1)} kg MLG)` : 'Requiere pliegues o % grasa manual';

  const eqMap = {
    mifflin:  { label: 'Mifflin-St Jeor (1990)',   geb: mifflin,  expr: mifflinStr },
    valencia: { label: 'Valencia (2004 — México)', geb: valencia, expr: valenciaStr },
    harris:   { label: 'Harris-Benedict (1984)',   geb: harris,   expr: harrisStr },
    oms:      { label: 'OMS / FAO / UNU (1985)',   geb: oms,      expr: omsStr },
    katch:    { label: 'Katch-McArdle (MLG)',      geb: katch,    expr: katchStr },
  };

  const activeEqKey = px.req.ecuacion || 'mifflin';
  const activeEq = eqMap[activeEqKey] || eqMap.mifflin;
  const etaPct = parseNum(px.req.etaPct), afPct = parseNum(px.req.afPct);
  const fa = parseNum(px.req.fa) || 1.2, fe = parseNum(px.req.fe) || 1.0;
  const ajusteKcal = parseNum(px.req.ajusteKcal);
  const sumarEntreno = Boolean(px.req.sumarEntreno);
  const entrenoKcalAdd = sumarEntreno ? workoutMetrics.kcalDayAvg : 0;

  let etaKcal = 0, afKcal = 0, getCalc = 0;
  if (activeEq.geb > 0) {
    if ((px.req.metodo || 'suma') === 'suma') {
      etaKcal = activeEq.geb * (etaPct / 100);
      afKcal = activeEq.geb * (afPct / 100);
      getCalc = activeEq.geb + etaKcal + afKcal + entrenoKcalAdd + ajusteKcal;
    } else {
      const baseFA = activeEq.geb * fa * fe;
      etaKcal = baseFA * (etaPct / 100);
      afKcal = baseFA - activeEq.geb;
      getCalc = baseFA + etaKcal + entrenoKcalAdd + ajusteKcal;
    }
  }

  const manualMeta = parseNum(px.req.metaKcal);
  const vetPrescrito = manualMeta > 0 ? manualMeta : Math.round(getCalc);

  const pctHC = parseNum(px.req.pctHC), pctL = parseNum(px.req.pctL), pctP = parseNum(px.req.pctP);
  const pctSum = pctHC + pctL + pctP;
  const metaKcalHC = vetPrescrito * (pctHC / 100);
  const metaKcalL = vetPrescrito * (pctL / 100);
  const metaKcalP = vetPrescrito * (pctP / 100);
  const metaHC = metaKcalHC / 4, metaL = metaKcalL / 9, metaP = metaKcalP / 4;

  const tiempos = (px.req.tiempos || []).map((t, idx) => {
    const pctT = parseNum(t.pct);
    const kcal = vetPrescrito * (pctT / 100);
    return { idx, nombre: t.nombre || MEAL_NAMES[idx], hora: t.hora || '', pct: pctT, kcal, hc: kcal * (pctHC / 100) / 4, p: kcal * (pctP / 100) / 4, l: kcal * (pctL / 100) / 9 };
  });

  const mealKcal = [0, 0, 0, 0, 0];
  let distTotalKcal = 0, distTotalP = 0, distTotalL = 0, distTotalHC = 0, distTotalEq = 0;
  const distRows = SMAE_GROUPS.map((g) => {
    const arr = (px.req.distSmae && px.req.distSmae[g.id]) || [0, 0, 0, 0, 0];
    const eqs = [0, 1, 2, 3, 4].map((i) => parseNum(arr[i]));
    const sumEq = eqs.reduce((a, b) => a + b, 0);
    eqs.forEach((e, i) => { mealKcal[i] += e * g.kcal; });
    const kcal = sumEq * g.kcal, p = sumEq * g.p, l = sumEq * g.l, hc = sumEq * g.hc;
    distTotalEq += sumEq; distTotalKcal += kcal; distTotalP += p; distTotalL += l; distTotalHC += hc;
    return { g, eqs, sumEq, kcal, p, l, hc };
  });

  return {
    edad, sexo, peso, pesoHab, tallaCm, cintura, cadera, muneca,
    imc, imcCat, pctPesoHab, pesoIdeal, pesoAjustado,
    icc, iccCat, ice, iceCat, rComp, compCat,
    pcb, pct, pcse, pcsi, supra, abd, muslo, pantPl,
    sum2, sum4Clin, sum4Faulk, sum6, sum8, foldsCount,
    fatPct, fatDc, fatMethodUsed, fatMethodKey, fatNote, fatCompare,
    masaGrasa, masaLibreGrasa,
    somato, workoutMetrics,
    r24Rows, r24Eq, r24KcalSmae, r24P, r24L, r24HC,
    r24KcalHC, r24KcalL, r24KcalP, r24Kcal449,
    wCalc, wTag, eqMap, activeEqKey, activeEq,
    etaPct, afPct, fa, fe, ajusteKcal, sumarEntreno, entrenoKcalAdd, etaKcal, afKcal, getCalc, vetPrescrito,
    pctHC, pctL, pctP, pctSum, metaKcalHC, metaKcalL, metaKcalP, metaHC, metaL, metaP,
    tiempos, distRows, mealKcal, distTotalEq, distTotalKcal, distTotalP, distTotalL, distTotalHC,
  };
}

function adeqClass(pct, tight = false) {
  if (pct <= 0) return 'badge-neutral';
  if (pct < (tight ? 95 : 90)) return 'badge-warn';
  if (pct > (tight ? 105 : 110)) return 'badge-high';
  return 'badge-ok';
}

function adeqTdClass(pct, tight = false) {
  if (pct <= 0) return '';
  if (pct < (tight ? 95 : 90)) return 'td-warn';
  if (pct > (tight ? 105 : 110)) return 'td-high';
  return 'td-ok';
}

/* =========================================================================
   AUTO-SOLVER DE EQUIVALENTES SMAE (estilo NutriMind)
   ========================================================================= */
function roundHalf(n) {
  return Math.max(0, Math.round(n * 2) / 2);
}

function autoDistributeSmae(px) {
  const c = computeAll(px);
  const vet = c.vetPrescrito > 0 ? c.vetPrescrito : 1700;
  const exclText = `${px.dieteticos.alergias || ''} ${px.dieteticos.excluidos || ''} ${px.plan.omitidos || ''}`.toLowerCase();
  const skipMilk = /lactosa|leche|lácteo|lacteo/.test(exclText) && !/yogur|deslact/.test(exclText);
  const skipLeg = /leguminos|frijol|lenteja/.test(exclText);

  const totals = emptyDistMap();
  const daily = {
    verduras: roundHalf(Math.max(3, Math.min(6, vet / 340))),
    frutas: roundHalf(Math.max(2, Math.min(5, (c.metaHC * 0.22) / 15))),
    leche_desc: skipMilk ? 0 : (vet >= 2100 ? 2 : 1),
    leguminosas: skipLeg ? 0 : (vet >= 1800 ? 1 : 0.5),
  };

  const gById = (id) => SMAE_GROUPS.find((g) => g.id === id);
  const usedHC = daily.verduras * 4 + daily.frutas * 15 + daily.leche_desc * 12 + daily.leguminosas * 20;
  const usedP  = daily.verduras * 2 + daily.leche_desc * 9 + daily.leguminosas * 8;
  const usedL  = daily.leche_desc * 2 + daily.leguminosas * 1;

  // Cereales s/grasa cubren el HC restante
  daily.cyt_sg = roundHalf(Math.max(1, (c.metaHC - usedHC) / 15));
  const pAfterCer = usedP + daily.cyt_sg * 2;

  // Proteína restante repartida en AOA muy bajo y bajo (y moderado si falta grasa)
  const pRem = Math.max(0, c.metaP - pAfterCer);
  const totalAoaEq = roundHalf(pRem / 7);
  daily.aoa_mb = roundHalf(totalAoaEq * 0.5);
  daily.aoa_b  = roundHalf(totalAoaEq - daily.aoa_mb);
  if (daily.aoa_b >= 2 && c.metaL > 45) {
    daily.aoa_b = roundHalf(daily.aoa_b - 1);
    daily.aoa_m = 1;
  } else {
    daily.aoa_m = 0;
  }

  // Lípidos restantes repartidos en aceites s/p y c/p
  const lUsed = usedL + daily.aoa_mb * 1 + daily.aoa_b * 3 + daily.aoa_m * 5;
  const lRem = Math.max(0, c.metaL - lUsed);
  const totalFatEq = roundHalf(lRem / 5);
  daily.ayg_cp = totalFatEq >= 2 ? 1 : 0;
  daily.ayg_sp = roundHalf(Math.max(0, totalFatEq - daily.ayg_cp));

  // Fine-tune kcal using cyt_sg or ayg_sp (±0.5 eq steps)
  const calcTotalKcal = () => Object.entries(daily).reduce((acc, [k, v]) => acc + v * gById(k).kcal, 0);
  let iter = 0;
  while (iter < 10) {
    const diff = vet - calcTotalKcal();
    if (Math.abs(diff) <= 35) break;
    if (diff > 35) {
      if (diff >= 55) daily.cyt_sg = roundHalf(daily.cyt_sg + 0.5);
      else daily.ayg_sp = roundHalf(daily.ayg_sp + 0.5);
    } else {
      if (daily.ayg_sp >= 0.5 && Math.abs(diff) <= 50) daily.ayg_sp = roundHalf(daily.ayg_sp - 0.5);
      else if (daily.cyt_sg >= 1) daily.cyt_sg = roundHalf(daily.cyt_sg - 0.5);
      else break;
    }
    iter++;
  }

  // Distribuir por tiempos de comida activos según %
  const activeIdx = c.tiempos.filter((t) => t.pct > 0).map((t) => t.idx);
  if (!activeIdx.length) activeIdx.push(0, 2, 4);
  const sumPct = activeIdx.reduce((s, i) => s + (c.tiempos[i].pct || 25), 0);

  for (const [gid, totalVal] of Object.entries(daily)) {
    if (!totalVal || totalVal <= 0) continue;
    let remainingHalfs = Math.round(totalVal * 2);
    const weights = activeIdx.map((i) => ({ i, raw: (c.tiempos[i].pct || 25) / sumPct * remainingHalfs }));
    weights.sort((a, b) => b.raw - a.raw);
    // Initial floor allocation in 0.5 steps
    for (const w of weights) {
      const take = Math.min(remainingHalfs, Math.floor(w.raw));
      totals[gid][w.i] = take / 2;
      remainingHalfs -= take;
    }
    // Distribute remainder half-equivalents by fractional part
    weights.sort((a, b) => (b.raw - Math.floor(b.raw)) - (a.raw - Math.floor(a.raw)));
    let idx = 0;
    while (remainingHalfs > 0) {
      const target = weights[idx % weights.length].i;
      totals[gid][target] = Number((totals[gid][target] + 0.5).toFixed(1));
      remainingHalfs--;
      idx++;
    }
  }

  px.req.distSmae = totals;
  return computeAll(px);
}

/* =========================================================================
   PURE INLINE SVG CHARTS — SPARKLINES, SOMATOCARTA & EVOLUCIÓN (ONYX DARK)
   ========================================================================= */
function renderOnyxSparklineSvg(points, uidSuffix = 'sp') {
  const arr = Array.isArray(points) && points.length >= 2 ? points.map((v) => Number(v) || 0) : [42, 48, 45, 56, 53, 64, 62, 74, 78];
  const W = 200, H = 56, padX = 6, padY = 9;
  let minV = Math.min(...arr), maxV = Math.max(...arr);
  if (minV === maxV) { minV -= 1; maxV += 1; }
  const plotW = W - padX * 2, plotH = H - padY * 2;
  const coords = arr.map((v, i) => ({
    x: padX + (i / (arr.length - 1)) * plotW,
    y: padY + ((maxV - v) / (maxV - minV)) * plotH,
  }));

  // Smooth quadratic mid-point path matching Stitch sparklines
  let d = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const mx = ((p0.x + p1.x) / 2).toFixed(1);
    const my = ((p0.y + p1.y) / 2).toFixed(1);
    d += ` Q ${p0.x.toFixed(1)},${p0.y.toFixed(1)} ${mx},${my}`;
  }
  const last = coords[coords.length - 1];
  d += ` T ${last.x.toFixed(1)},${last.y.toFixed(1)}`;
  const areaD = `${d} L ${last.x.toFixed(1)},${H} L ${coords[0].x.toFixed(1)},${H} Z`;
  const gradId = `onyxSparkGrad_${String(uidSuffix).replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#9D79FF" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#9D79FF" stop-opacity="0.0"/>
      </linearGradient>
    </defs>
    <path d="${areaD}" fill="url(#${gradId})"/>
    <path d="${d}" fill="none" stroke="#9D79FF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="7.5" fill="#9D79FF" fill-opacity="0.28"/>
    <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.8" fill="#B598FF" stroke="#F8F7FA" stroke-width="1.2"/>
  </svg>`;
}

function renderSomatocartaSvg(somato) {
  // Coordinate system mapping Heath-Carter (X in [-8,8], Y in [-10,16]) to SVG 320x250
  const W = 320, H = 250;
  const cx = 160, cy = 168;
  const sx = 16.5, sy = 8.4;
  const mapX = (x) => cx + x * sx;
  const mapY = (y) => cy - y * sy;

  // Triangle vertices in Somatocarta coordinates
  const endoPt = [mapX(-7), mapY(-7)];
  const mesoPt = [mapX(0),  mapY(12)];
  const ectoPt = [mapX(7),  mapY(-7)];

  // Soft curved Reuleaux-style boundary paths
  const path = `M ${mesoPt[0]},${mesoPt[1]} Q ${mapX(-5.2)},${mapY(5)} ${endoPt[0]},${endoPt[1]} Q ${mapX(0)},${mapY(-9.6)} ${ectoPt[0]},${ectoPt[1]} Q ${mapX(5.2)},${mapY(5)} ${mesoPt[0]},${mesoPt[1]} Z`;

  let pointSvg = '';
  if (somato && somato.ready) {
    const px = Math.max(24, Math.min(W - 24, mapX(somato.x)));
    const py = Math.max(22, Math.min(H - 22, mapY(somato.y)));
    pointSvg = `
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="13" fill="#9D79FF" fill-opacity="0.28"/>
      <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="#9D79FF" stroke="#F8F7FA" stroke-width="2"/>
      <text x="${(px + (somato.x > 3 ? -10 : 12)).toFixed(1)}" y="${(py - 8).toFixed(1)}" font-size="11.5" font-weight="700" fill="#F8F7FA" text-anchor="${somato.x > 3 ? 'end' : 'start'}">${esc(somato.x.toFixed(1))}, ${esc(somato.y.toFixed(1))}</text>`;
  } else {
    pointSvg = `<text x="${cx}" y="${mapY(1.2)}" font-size="10.5" font-weight="600" fill="#C4AEFF" text-anchor="middle">Faltan diámetros/perímetros</text>
      <text x="${cx}" y="${mapY(-0.8)}" font-size="10" fill="#AEADB1" text-anchor="middle">para ubicar el punto en el triángulo</text>`;
  }

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Somatocarta Heath-Carter">
    <rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
    <path d="${path}" fill="#261E3D" fill-opacity="0.72" stroke="#6E56B8" stroke-width="1.8"/>
    <line x1="${mapX(-8)}" y1="${cy}" x2="${mapX(8)}" y2="${cy}" stroke="#3D3A49" stroke-dasharray="4 3" stroke-width="1.1"/>
    <line x1="${cx}" y1="${mapY(-10)}" x2="${cx}" y2="${mapY(14)}" stroke="#3D3A49" stroke-dasharray="4 3" stroke-width="1.1"/>
    <text x="${mesoPt[0]}" y="${mesoPt[1] - 10}" font-size="10.5" font-weight="700" fill="#61DF84" text-anchor="middle">MESOMORFIA (músculo)</text>
    <text x="${endoPt[0] + 2}" y="${endoPt[1] + 18}" font-size="10" font-weight="700" fill="#FFC047" text-anchor="start">ENDOMORFIA (grasa)</text>
    <text x="${ectoPt[0] - 2}" y="${ectoPt[1] + 18}" font-size="10" font-weight="700" fill="#B79CFF" text-anchor="end">ECTOMORFIA (lineal)</text>
    ${pointSvg}
  </svg>`;
}

function renderEvolutionChartSvg(history, metricKey, unit, color = '#9D79FF') {
  const rows = (history || [])
    .map((h) => ({ fecha: h.fecha || '', val: parseNum(h[metricKey]) }))
    .filter((r) => r.val > 0)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  const W = 380, H = 190, padL = 42, padR = 20, padT = 22, padB = 34;
  if (!rows.length) {
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Sin datos de evolución">
      <text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="12" fill="#AEADB1">Guarda al menos 2 mediciones para ver la curva</text>
    </svg>`;
  }
  const vals = rows.map((r) => r.val);
  let minV = Math.min(...vals), maxV = Math.max(...vals);
  if (minV === maxV) { minV -= 1; maxV += 1; }
  const margin = (maxV - minV) * 0.18;
  minV -= margin; maxV += margin;

  const plotW = W - padL - padR, plotH = H - padT - padB;
  const xOf = (i) => rows.length === 1 ? padL + plotW / 2 : padL + (i / (rows.length - 1)) * plotW;
  const yOf = (v) => padT + ((maxV - v) / (maxV - minV)) * plotH;

  const pts = rows.map((r, i) => `${xOf(i).toFixed(1)},${yOf(r.val).toFixed(1)}`).join(' ');
  const areaPts = rows.length > 1
    ? `${xOf(0).toFixed(1)},${(padT + plotH).toFixed(1)} ${pts} ${xOf(rows.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)}`
    : '';

  const gridLines = [0, 0.5, 1].map((t) => {
    const v = maxV - t * (maxV - minV);
    const y = padT + t * plotH;
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#2B2A31" stroke-width="1.2"/>
            <text x="${padL - 6}" y="${(y + 4).toFixed(1)}" font-size="10.5" fill="#AEADB1" text-anchor="end">${v.toFixed(1)}</text>`;
  }).join('');

  const dots = rows.map((r, i) => {
    const x = xOf(i), y = yOf(r.val);
    const shortDate = r.fecha ? r.fecha.slice(5) : `#${i + 1}`;
    return `
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="${color}" fill-opacity="0.22"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${color}" stroke="#F8F7FA" stroke-width="1.6"/>
      <text x="${x.toFixed(1)}" y="${(y - 10).toFixed(1)}" font-size="10.5" font-weight="700" fill="#F8F7FA" text-anchor="middle">${r.val.toFixed(1)}${unit}</text>
      <text x="${x.toFixed(1)}" y="${H - 12}" font-size="10" fill="#AEADB1" text-anchor="middle">${esc(shortDate)}</text>`;
  }).join('');

  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfica de evolución">
    ${gridLines}
    ${areaPts ? `<polygon points="${areaPts}" fill="${color}" fill-opacity="0.18"/>` : ''}
    ${rows.length > 1 ? `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
    ${dots}
  </svg>`;
}

/* =========================================================================
   AUTO-DRAFTERS (R24 Dx, Justificaciones, PES, SOAP con Entreno + Supl.)
   ========================================================================= */
function draftR24Dx(px) {
  const c = computeAll(px);
  if (!c.r24KcalSmae) return 'Sin alimentos registrados en el R24.';
  const adeqK = c.vetPrescrito > 0 ? (c.r24KcalSmae / c.vetPrescrito) * 100 : 0;
  const pct = (kc) => c.r24Kcal449 ? (kc / c.r24Kcal449) * 100 : 0;
  const evalK = c.vetPrescrito > 0
    ? (adeqK < 90 ? 'ingesta hipocalórica / insuficiente' : (adeqK > 110 ? 'ingesta hipercalórica / excesiva' : 'ingesta energética adecuada'))
    : 'ingesta cuantificada';
  return `Consumo actual de ${fmtInt(c.r24KcalSmae)} kcal/día por SMAE (${fmt(c.r24Kcal449, 1)} kcal 4-4-9)` +
    (c.vetPrescrito > 0 ? `, equivalente a ${fmt(adeqK, 1)}% de adecuación respecto a ${fmtInt(c.vetPrescrito)} kcal/día (${evalK})` : '') +
    `. Macros: HC ${fmt(c.r24HC, 1)} g (${fmt(pct(c.r24KcalHC), 1)}%), Líp ${fmt(c.r24L, 1)} g (${fmt(pct(c.r24KcalL), 1)}%), Prot ${fmt(c.r24P, 1)} g (${fmt(pct(c.r24KcalP), 1)}%; ${c.peso ? fmt(c.r24P / c.peso, 2) + ' g/kg' : '—'}).`;
}

function draftReqJust(px) {
  const c = computeAll(px);
  const entTxt = c.sumarEntreno && c.entrenoKcalAdd > 0 ? ` + ${fmtInt(c.entrenoKcalAdd)} kcal/día por rutina (METs)` : '';
  return `Se utiliza ${c.activeEq.label} con ${c.wTag} (${fmt(c.wCalc, 1)} kg): GEB ${fmt(c.activeEq.geb, 1)} kcal/día y GET estimado ${fmt(c.getCalc, 1)} kcal/día ` +
    `(${px.req.metodo === 'suma' ? `${c.etaPct}% ETA + ${c.afPct}% AF` : `FA ${c.fa} × FE ${c.fe} + ${c.etaPct}% ETA`}${entTxt}). Meta prescrita: ${fmtInt(c.vetPrescrito)} kcal/día.`;
}

function draftMacroJust(px) {
  const c = computeAll(px);
  return `Distribución dentro de rangos AMDR del IOM: ${fmt(c.pctHC, 0)}% HC (${fmt(c.metaHC, 1)} g), ${fmt(c.pctL, 0)}% lípidos (${fmt(c.metaL, 1)} g) y ${fmt(c.pctP, 0)}% proteínas (${fmt(c.metaP, 1)} g; ${c.peso ? fmt(c.metaP / c.peso, 2) + ' g/kg' : '—'}).`;
}

function suggestPes(px) {
  const c = computeAll(px);
  const out = [];
  if (c.r24KcalSmae > 0 && c.vetPrescrito > 0) {
    const ak = (c.r24KcalSmae / c.vetPrescrito) * 100;
    if (ak < 90) out.push({ p: 'Ingesta energética insuficiente (NI-1.2)', e: 'patrón alimentario restrictivo o limitado en tiempos de comida', s: `R24 de ${fmtInt(c.r24KcalSmae)} kcal/día frente a ${fmtInt(c.vetPrescrito)} kcal/día GET (${fmt(ak, 1)}% adecuación)` });
    else if (ak > 110) out.push({ p: 'Ingesta energética excesiva (NI-1.3)', e: 'consumo frecuente de alimentos densamente energéticos', s: `R24 de ${fmtInt(c.r24KcalSmae)} kcal/día frente a ${fmtInt(c.vetPrescrito)} kcal/día GET (${fmt(ak, 1)}% adecuación)` });
    if (c.metaL > 0 && (c.r24L / c.metaL) * 100 < 85) out.push({ p: 'Ingesta insuficiente de lípidos (NI-5.5.1)', e: 'baja inclusión de grasas saludables', s: `R24 con ${fmt(c.r24L, 1)} g/día vs ${fmt(c.metaL, 1)} g/día prescritos (${fmt((c.r24L / c.metaL) * 100, 1)}% adecuación)` });
    if (c.metaP > 0 && (c.r24P / c.metaP) * 100 < 85) out.push({ p: 'Ingesta inadecuada de proteínas (NI-5.7.1)', e: 'bajo aporte proteico en comidas principales', s: `R24 con ${fmt(c.r24P, 1)} g/día vs ${fmt(c.metaP, 1)} g/día prescritos (${fmt((c.r24P / c.metaP) * 100, 1)}% adecuación)` });
  }
  if (c.imc >= 25 && (!c.cintura || (c.sexo === 'F' ? c.cintura >= 80 : c.cintura >= 90))) {
    out.push({ p: 'Sobrepeso / Obesidad (NC-3.3)', e: 'balance energético positivo crónico', s: `IMC ${fmt(c.imc, 1)} kg/m² (${c.imcCat})${c.cintura ? ' y cintura ' + fmt(c.cintura, 1) + ' cm' : ''}` });
  }
  if (!out.length) out.push({ p: 'Ingesta adecuada de nutrimentos', e: 'hábitos alineados al requerimiento estimado', s: `IMC ${c.imc ? fmt(c.imc, 1) + ' kg/m²' : '—'} y R24 acorde a la meta` });
  return out;
}

function draftAntroInterp(px) {
  const c = computeAll(px);
  const parts = [];
  if (c.imc > 0) {
    let antroLine = `IMC de ${fmt(c.imc, 1)} kg/m² (${c.imcCat})`;
    if (c.fatPct > 0) {
      antroLine += `, con ${fmt(c.fatPct, 1)}% de grasa corporal (${c.fatMethodUsed || 'pliegues'})`;
      if (c.masaGrasa > 0 && c.masaLibreGrasa > 0) {
        antroLine += `, MG ${fmt(c.masaGrasa, 1)} kg y MLG ${fmt(c.masaLibreGrasa, 1)} kg`;
      }
    }
    if (c.cintura > 0) {
      const lim = c.sexo === 'M' ? 90 : 80;
      antroLine += `; cintura de ${fmt(c.cintura, 1)} cm (${c.cintura >= lim ? `≥ ${lim} cm, riesgo cardiometabólico abdominal` : `< ${lim} cm, sin riesgo abdominal`})`;
    }
    if (c.icc > 0) antroLine += ` e ICC ${fmt(c.icc, 2)} (${c.iccCat})`;
    if (c.somato && c.somato.ready) antroLine += `. Biotipo Heath-Carter: ${c.somato.endo}–${c.somato.meso}–${c.somato.ecto} (${c.somato.label})`;
    parts.push(antroLine + '.');
  }

  const bioFilled = (px.bio || []).filter((b) => b.valor && String(b.valor).trim());
  if (bioFilled.length) {
    parts.push(`Bioquímicos: ${bioFilled.map((b) => `${b.nombre} ${b.valor}${b.interp ? ' (' + b.interp + ')' : ''}`).join('; ')}.`);
  }

  const sigPos = CLINICAL_REGIONS.map((r) => {
    const arr = (px.signos && px.signos[r.key]) || [];
    return arr.length ? `${r.label}: ${arr.join(', ')}` : '';
  }).filter(Boolean);
  if (sigPos.length) {
    parts.push(`Clínicos relevantes: ${sigPos.join('; ')}.`);
  }

  const dhAct = (px.dietaHabitual || []).filter((m) => m && m.texto && m.texto.trim());
  if (dhAct.length || px.dieteticos.aguaDia || px.dieteticos.alergias) {
    const hab = [];
    if (dhAct.length) hab.push(`${dhAct.length} tiempos registrados en dieta habitual (${dhAct.map((m) => m.nombre || 'Comida').join(', ')})`);
    if (px.dieteticos.aguaDia) hab.push(`hidratación ${px.dieteticos.aguaDia}`);
    if (px.dieteticos.alergias) hab.push(`alergias/intolerancias: ${px.dieteticos.alergias}`);
    parts.push(`Dietéticos: ${hab.join(', ')}.`);
  }

  return parts.length ? parts.join(' ') : 'Captura medidas antropométricas, laboratorios y dieta habitual arriba para autogenerar la interpretación integral.';
}

function draftSoap(px) {
  const c = computeAll(px);
  const sexoTxt = px.id.sexo === 'M' ? 'masculino' : 'femenino';
  const dhAct = (px.dietaHabitual || []).filter((m) => m && m.texto && m.texto.trim());
  const r24MealsAct = (px.r24 && px.r24.comidas || []).filter((m) => m && m.texto && m.texto.trim());
  const s = [
    `Paciente ${sexoTxt} de ${px.id.edad || '—'} años${px.id.edoCivil ? ', ' + px.id.edoCivil.toLowerCase() : ''}${px.id.ocupacion ? ', ' + px.id.ocupacion.toLowerCase() : ''}; acude por: ${px.id.motivo || 'evaluación nutricional'}.`,
    px.ant.ahf ? `AHF: ${px.ant.ahf}.` : '',
    `APNP: toxicomanías ${px.ant.toxicomanias || 'negadas'}; AF: ${px.ant.actividadFisica || 'no especificada'}; sueño/trabajo: ${px.ant.suenoTrabajo || 'no especificado'}.`,
    (px.ant.dxMedico || px.ant.farmacos) ? `APP: ${px.ant.dxMedico || 'sin dx médico referido'}${px.ant.farmacos ? '. Fármacos: ' + px.ant.farmacos : ''}.` : 'APP: sin diagnósticos ni fármacos referidos.',
    `Hábitos: ${dhAct.length || px.dieteticos.numComidas || '—'} comidas/día${dhAct.length ? ' (' + dhAct.map((m) => m.nombre || 'Comida').join(', ') + ')' : ''}, agua ${px.dieteticos.aguaDia || '—'}. Alergias: ${px.dieteticos.alergias || 'negadas'}${px.dieteticos.excluidos ? '. Excluye: ' + px.dieteticos.excluidos : ''}.`,
  ].filter(Boolean).join('\n');

  const bioStr = (px.bio || []).filter((b) => b.valor && String(b.valor).trim()).map((b) => `${b.nombre}: ${b.valor}${b.interp ? ' (' + b.interp + ')' : ''}`).join('; ') || 'Sin laboratorios reportados.';
  const sigPos = CLINICAL_REGIONS.map((r) => {
    const arr = (px.signos && px.signos[r.key]) || [];
    return arr.length ? `${r.label}: ${arr.join(', ')}` : '';
  }).filter(Boolean).join('; ');
  const vitStr = [px.vitales.fc && `FC ${px.vitales.fc}`, px.vitales.fr && `FR ${px.vitales.fr}`, px.vitales.ta && `T/A ${px.vitales.ta}`, px.vitales.temp && `Temp ${px.vitales.temp}°C`].filter(Boolean).join(', ');
  const r24Txt = r24MealsAct.length ? ` (${r24MealsAct.length} tiempos en R24: ${r24MealsAct.map((m) => m.nombre || 'Comida').join(', ')})` : '';
  const o = [
    `A (Antropométricos): Peso ${c.peso ? fmt(c.peso, 1) + ' kg' : '—'}; talla ${c.tallaCm ? fmt(c.tallaCm, 1) + ' cm' : '—'}; IMC ${c.imc ? fmt(c.imc, 1) + ' kg/m² (' + c.imcCat + ')' : '—'}${c.cintura ? '; cintura ' + fmt(c.cintura, 1) + ' cm' : ''}${c.cadera ? '; cadera ' + fmt(c.cadera, 1) + ' cm' : ''}${c.icc ? '; ICC ' + fmt(c.icc, 2) + ' (' + c.iccCat + ')' : ''}${c.pct ? '; PCT ' + fmt(c.pct, 1) + ' mm' : ''}${c.pcse ? '; PCSE ' + fmt(c.pcse, 1) + ' mm' : ''}${c.fatPct ? `; % grasa ${fmt(c.fatPct, 1)}% (${c.fatMethodUsed || 'pliegues'})` : ''}${c.somato.ready ? `; Somatotipo ${c.somato.endo}-${c.somato.meso}-${c.somato.ecto} (${c.somato.label})` : ''}.`,
    `B (Bioquímicos): ${bioStr}`,
    `C (Clínicos): ${sigPos || 'Sin signos físicos de deficiencia'}${vitStr ? '. Vitales: ' + vitStr : ''}.`,
    `D (Dietéticos): R24${r24Txt} con ${fmtInt(c.r24KcalSmae)} kcal/día por SMAE (${fmt(c.r24P, 1)} g P, ${fmt(c.r24L, 1)} g L, ${fmt(c.r24HC, 1)} g HC). Requerimiento (${c.activeEq.label}): GEB ${fmt(c.activeEq.geb, 1)} kcal y GET prescrito ${fmtInt(c.vetPrescrito)} kcal/día.`,
  ].join('\n');

  const pesLines = (px.pes || []).filter((x) => x.p || x.e || x.s).map((x, i) => `PES ${i + 1}: ${x.p} relacionado con ${x.e}, evidenciado por ${x.s}.`).join('\n');
  const a = [
    px.antro.interpretacion || draftAntroInterp(px),
    c.r24KcalSmae > 0 && c.vetPrescrito > 0 ? `R24 refleja ${fmtInt(c.r24KcalSmae)} kcal/día (${fmt((c.r24KcalSmae / c.vetPrescrito) * 100, 1)}% adecuación).` : '',
    pesLines || 'Sin diagnósticos PES redactados.',
  ].filter(Boolean).join('\n');

  const actT = c.tiempos.filter((t) => t.pct > 0);
  const wM = c.workoutMetrics;
  const supList = (px.supplements || []).filter((x) => x.nombre).map((x) => `${x.nombre} (${x.dosis || 'dosis estándar'})`).join(', ');
  const p = [
    `Prescripción dietética: ${fmtInt(c.vetPrescrito)} kcal/día (${fmt(c.pctHC, 0)}% HC [${fmt(c.metaHC, 1)} g], ${fmt(c.pctL, 0)}% lípidos [${fmt(c.metaL, 1)} g], ${fmt(c.pctP, 0)}% proteínas [${fmt(c.metaP, 1)} g]) en ${actT.length} tiempos (${actT.map((t) => `${t.nombre} ${fmt(t.pct, 0)}%`).join(', ')}).`,
    px.plan.omitidos ? `Exclusiones: ${px.plan.omitidos}.` : '',
    px.plan.hidratacion ? `Hidratación: ${px.plan.hidratacion}.` : '',
    wM.count > 0 ? `Entrenamiento: ${wM.count} sesiones/sem (${wM.minWeek} min/sem, gasto estimado ~${fmtInt(wM.kcalWeek)} kcal/sem por METs)${px.workout.pasosMeta ? ' · NEAT: ' + px.workout.pasosMeta : ''}.` : '',
    supList ? `Suplementación: ${supList}.` : '',
    px.plan.medicamentosCuidado ? `Fármaco-nutrimento: ${px.plan.medicamentosCuidado}.` : '',
    `Monitoreo: revisión de apego, evolución antropométrica y rutina en 2–4 semanas.`,
  ].filter(Boolean).join('\n');

  return { s, o, a, p };
}
