/* =========================================================================
   NUTRIIA ASSISTANT — Copiloto Clínico & de Interfaz (100% offline + Gemini opt.)
   ========================================================================= */

const NUTRIIA_KEY_STORAGE = 'nutriia_gemini_key';

function getNutriIaWorkflowStatus(px, c) {
  const hasMenu = (px.plan && Array.isArray(px.plan.dias)) && px.plan.dias.some((d) =>
    (d.comidas || []).some((m) => m && m.platillo && m.platillo.trim())
  );
  const hasFicha = Boolean(px.id && px.id.nombre && px.id.edad && c.peso > 0 && c.tallaCm > 0);
  const hasFat = c.fatPct > 0;
  const hasR24 = c.r24KcalSmae > 0;
  const hasSmae = c.distTotalKcal > 0;
  const hasWorkoutOrSoap = c.workoutMetrics.count > 0 && Boolean(px.soap && px.soap.p && px.soap.p.trim());

  return [
    { label: 'Ficha', ok: hasFicha, goto: 'hcn', sec: '#sec-ficha' },
    { label: '% Grasa', ok: hasFat, goto: 'hcn', sec: '#sec-antro' },
    { label: 'R24', ok: hasR24, goto: 'r24' },
    { label: 'SMAE', ok: hasSmae, goto: 'r24' },
    { label: 'Menú 7d', ok: hasMenu, goto: 'menu' },
    { label: 'Rutina/SOAP', ok: hasWorkoutOrSoap, goto: c.workoutMetrics.count > 0 ? 'soap' : 'entreno' },
  ];
}

function parseClinicalDictation(text, px) {
  const raw = String(text || '').trim();
  const low = raw.toLowerCase();
  const changes = [];

  const grabNum = (regex) => {
    const m = low.match(regex);
    if (!m || !m[1]) return null;
    const n = parseFloat(m[1].replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : null;
  };

  // Nombre
  const nameMatch = raw.match(/(?:paciente|nombre)\s*[:\-]?\s*([A-ZÁÉÍÓÚÑa-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑa-záéíóúñ]+){0,3})(?=\s*(?:,|\.|;|\b(?:hombre|mujer|femenin|masculin|edad|peso|talla|estatura|cintura|cadera|pcb|pct|pcse|pcsi)\b|$))/i);
  if (nameMatch && nameMatch[1]) {
    const cleanName = nameMatch[1].trim();
    if (cleanName.length >= 3 && !/^(nuevo|nueva|de|con)$/i.test(cleanName)) {
      px.id.nombre = cleanName;
      changes.push(`Nombre: ${cleanName}`);
    }
  }

  // Sexo biológico
  if (/\b(hombre|masculino|var[oó]n|sexo\s*[:=]?\s*m\b)/i.test(raw)) {
    px.id.sexo = 'M';
    changes.push('Sexo: Masculino');
  } else if (/\b(mujer|femenin[oa]|sexo\s*[:=]?\s*f\b)/i.test(raw)) {
    px.id.sexo = 'F';
    changes.push('Sexo: Femenino');
  }

  // Edad
  const edadVal = grabNum(/\bedad\s*[:=]?\s*(\d{1,2})\b/) || grabNum(/\b(\d{1,2})\s*(?:a[ñn]os|a\.?)\b/);
  if (edadVal && edadVal >= 5 && edadVal <= 105) {
    px.id.edad = String(Math.round(edadVal));
    changes.push(`Edad: ${px.id.edad} años`);
  }

  // Objetivo
  if (/\b(p[eé]rdida|bajar\s*de\s*peso|d[eé]ficit|definici[oó]n|adelgazar)\b/i.test(raw)) {
    px.id.objetivoTag = 'Pérdida de grasa';
    changes.push('Objetivo: Pérdida de grasa');
  } else if (/\b(hipertrofia|ganar\s*masa|subir\s*de\s*peso|volumen|super[aá]vit)\b/i.test(raw)) {
    px.id.objetivoTag = 'Hipertrofia';
    changes.push('Objetivo: Hipertrofia');
  } else if (/\b(recomposici[oó]n|recomp)\b/i.test(raw)) {
    px.id.objetivoTag = 'Recomposición';
    changes.push('Objetivo: Recomposición');
  } else if (/\b(rendimiento|deportista|atleta)\b/i.test(raw)) {
    px.id.objetivoTag = 'Rendimiento';
    changes.push('Objetivo: Rendimiento');
  } else if (/\b(cl[ií]nico|salud|control\s*m[eé]dico)\b/i.test(raw)) {
    px.id.objetivoTag = 'Salud / Clínico';
    changes.push('Objetivo: Salud / Clínico');
  }

  // Medidas antropométricas
  const fields = [
    { key: 'pesoHabitual', label: 'Peso habitual', unit: 'kg', rx: /\bpeso\s*habitual\s*[:=]?\s*(\d{2,3}(?:[.,]\d{1,2})?)/ },
    { key: 'pesoActual', label: 'Peso', unit: 'kg', rx: /\bpeso(?:\s*actual)?\s*[:=]?\s*(\d{2,3}(?:[.,]\d{1,2})?)/ },
    { key: 'talla', label: 'Talla', unit: 'cm', rx: /\b(?:talla|estatura|mide)\s*[:=]?\s*(\d(?:[.,]\d{1,2})|\d{3}(?:[.,]\d{1,2})?)/, isHeight: true },
    { key: 'cCintura', label: 'Cintura', unit: 'cm', rx: /\bcintura\s*[:=]?\s*(\d{2,3}(?:[.,]\d{1,2})?)/ },
    { key: 'cCadera', label: 'Cadera', unit: 'cm', rx: /\bcadera\s*[:=]?\s*(\d{2,3}(?:[.,]\d{1,2})?)/ },
    { key: 'cMuneca', label: 'Muñeca', unit: 'cm', rx: /\bmu[ñn]eca\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'cBrazoContraido', label: 'C. Brazo contr.', unit: 'cm', rx: /\bbrazo\s*contra[ií]do\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'cBrazo', label: 'C. Brazo rel.', unit: 'cm', rx: /\b(?:c\.?\s*)?brazo(?:\s*rel(?:ajado)?)?\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)(?!\s*contra)/ },
    { key: 'cPantorrilla', label: 'C. Pantorrilla', unit: 'cm', rx: /\bc\.?\s*pantorrilla\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'dHumero', label: 'D. Húmero', unit: 'cm', rx: /\b(?:d\.?\s*)?h[uú]mero\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'dFemur', label: 'D. Fémur', unit: 'cm', rx: /\b(?:d\.?\s*)?f[eé]mur\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    // Pliegues
    { key: 'pcb', label: 'PCB', unit: 'mm', rx: /\b(?:pcb|bicipital|b[ií]ceps)\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'pct', label: 'PCT', unit: 'mm', rx: /\b(?:pct|tricipital|tr[ií]ceps)\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'pcse', label: 'PCSE', unit: 'mm', rx: /\b(?:pcse|subescapular|subescap\.?)\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'pcsi', label: 'PCSI', unit: 'mm', rx: /\b(?:pcsi|suprailiaco|cresta\s*iliaca)\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'supraespinal', label: 'Supraespinal', unit: 'mm', rx: /\bsupraespinal\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'abdominal', label: 'Abdominal', unit: 'mm', rx: /\b(?:pliegue\s*)?abdominal\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'muslo', label: 'Muslo', unit: 'mm', rx: /\b(?:pliegue\s*)?muslo\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
    { key: 'pantorrillaPl', label: 'Pl. Pantorrilla', unit: 'mm', rx: /\b(?:pl(?:iegue)?\.?\s*pantorrilla|pantorrilla\s*pl)\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)/ },
  ];

  for (const f of fields) {
    let val = grabNum(f.rx);
    if (val === null) continue;
    if (f.key === 'cBrazo' && px.antro.cBrazoContraido && /\bbrazo\s*contra[ií]do/.test(low) && !/\bbrazo\s*rel/.test(low)) continue;
    if (f.isHeight && val > 0 && val < 3) val = Number((val * 100).toFixed(1));
    if (f.key === 'pesoActual' && val < 15) continue;
    px.antro[f.key] = String(val);
    changes.push(`${f.label}: ${val} ${f.unit}`);
  }

  return { count: changes.length, changes };
}

function formatAuditReply(px, c) {
  const missing = [];
  if (!px.id.nombre) missing.push('Nombre');
  if (!(c.edad > 0)) missing.push('Edad');
  if (!(c.peso > 0)) missing.push('Peso');
  if (!(c.tallaCm > 0)) missing.push('Talla');
  if (!(c.cintura > 0)) missing.push('Cintura');
  if (!(c.r24KcalSmae > 0)) missing.push('R24');

  const lines = [];
  lines.push(`**Resumen clínico de ${px.id.nombre || 'este paciente'}:**`);
  if (c.imc > 0) {
    let waistNote = '';
    if (c.cintura > 0) {
      const lim = c.sexo === 'M' ? 90 : 80;
      waistNote = c.cintura >= lim ? ` (cintura ${fmt(c.cintura, 1)} cm ≥ ${lim} cm, vigilar adiposidad abdominal)` : ` (cintura ${fmt(c.cintura, 1)} cm < ${lim} cm, sin riesgo abdominal)`;
    }
    lines.push(`• **IMC:** ${fmt(c.imc, 1)} kg/m² (${c.imcCat})${waistNote}${c.icc > 0 ? ` · ICC ${fmt(c.icc, 2)}` : ''}.`);
  } else {
    lines.push('• **Antropometría:** Falta peso y/o talla para calcular IMC.');
  }

  if (c.fatPct > 0) {
    const dcStr = c.fatDc > 0 ? ` · Dc ${c.fatDc.toFixed(4)} g/mL` : '';
    lines.push(`• **% Grasa:** **${fmt(c.fatPct, 1)}%** (${c.fatMethodUsed}${dcStr}) · MG ${fmt(c.masaGrasa, 1)} kg · MLG ${fmt(c.masaLibreGrasa, 1)} kg.`);
    if (c.fatCompare.length > 1) {
      lines.push(`  Comparativa: ${c.fatCompare.map((m) => `${m.shortLabel} ${fmt(m.pct, 1)}%`).join(' | ')}.`);
    }
    if (c.fatNote) lines.push(`  _Nota:_ ${c.fatNote}.`);
  } else {
    lines.push('• **% Grasa:** Captura al menos 2 pliegues (ej. PCT + PCSE) en **Antropometría**.');
  }

  if (c.somato.ready) {
    lines.push(`• **Somatotipo:** ${c.somato.endo} – ${c.somato.meso} – ${c.somato.ecto} (${c.somato.label}).`);
  } else if (c.somato.endoReady || c.somato.ectoReady) {
    lines.push(`• **Somatocarta parcial:** Endo ${c.somato.endoReady ? c.somato.endo : '—'} · Meso ${c.somato.mesoReady ? c.somato.meso : '—'} · Ecto ${c.somato.ectoReady ? c.somato.ecto : '—'}. Faltan: ${c.somato.missing.join(', ')}.`);
  }

  if (c.vetPrescrito > 0) {
    const adeq = c.r24KcalSmae > 0 ? ` (R24 = ${fmtInt(c.r24KcalSmae)} kcal, ${fmt((c.r24KcalSmae / c.vetPrescrito) * 100, 1)}% adecuación)` : ' (aún sin R24)';
    lines.push(`• **Energía:** Meta ${fmtInt(c.vetPrescrito)} kcal/día (${c.activeEq.label})${adeq}.`);
  }
  if (missing.length) lines.push(`• **Pendiente capturar:** ${missing.join(', ')}.`);

  const buttons = [
    { label: 'Ir a Pliegues', goto: 'hcn', sec: '#sec-antro' },
    { label: 'Ir a Cálculo SMAE', goto: 'r24' },
    { label: 'Auto-armar Dieta', action: 'auto_plan' },
  ];
  return { text: lines.join('\n'), buttons, updated: false };
}

function executeNutriIaQuickAction(action, px, state) {
  const c = computeAll(px);

  if (action === 'audit') return formatAuditReply(px, c);

  if (action === 'auto_plan') {
    const goal = (px.id.objetivoTag || '').toLowerCase();
    if (!parseNum(px.req.metaKcal)) {
      if (goal.includes('pérdida') || goal.includes('perdida')) {
        px.req.ajusteKcal = -350;
        px.req.pctHC = 45; px.req.pctL = 25; px.req.pctP = 30;
      } else if (goal.includes('hipertrofia')) {
        px.req.ajusteKcal = 250;
        px.req.pctHC = 50; px.req.pctL = 25; px.req.pctP = 25;
      } else {
        px.req.ajusteKcal = 0;
        px.req.pctHC = 50; px.req.pctL = 25; px.req.pctP = 25;
      }
      const c2 = computeAll(px);
      if (c2.getCalc > 0) px.req.metaKcal = Math.round(c2.getCalc / 50) * 50;
    }

    autoDistributeSmae(px);
    px.r24.diagnostico = draftR24Dx(px);
    px.req.justificacion = draftReqJust(px);
    px.req.justMacros = draftMacroJust(px);

    // Poblar menú de 7 días filtrando alergias/excluidos básicos
    const excl = `${px.dieteticos.alergias || ''} ${px.dieteticos.excluidos || ''}`.toLowerCase();
    const skipMilk = /lactosa|leche/.test(excl) && !/yogur/.test(excl);
    const skipFish = /pescado|at[uú]n|salm[oó]n|marisco|pulpo/.test(excl);
    const skipLeg = /leguminos|frijol|lenteja/.test(excl);
    const safePool = (cat) => {
      const list = RECIPE_CATALOG.filter((r) => {
        if (r.categoria !== cat) return false;
        const txt = `${r.nombre} ${r.ingredientes}`.toLowerCase();
        if (skipMilk && /\bleche\b/.test(txt)) return false;
        if (skipFish && /\b(at[uú]n|salm[oó]n|pescado|pulpo|camar[oó]n)\b/.test(txt)) return false;
        if (skipLeg && /\b(frijol|lenteja|garbanzo)\b/.test(txt)) return false;
        return true;
      });
      return list.length ? list : RECIPE_CATALOG.filter((r) => r.categoria === cat);
    };
    const pools = [safePool('Desayuno'), safePool('Colación'), safePool('Comida'), safePool('Colación'), safePool('Cena')];
    const cAfter = computeAll(px);
    px.plan.objetivo = `${fmtInt(cAfter.vetPrescrito)} kcal/día (${px.id.objetivoTag || 'Personalizado'})`;
    px.plan.dias.forEach((d, dIdx) => {
      d.titulo = d.titulo || `Día ${dIdx + 1} · ${px.id.objetivoTag || 'Balanceado'}`;
      MEAL_NAMES.forEach((_, mIdx) => {
        if (!(cAfter.tiempos[mIdx].pct > 0)) { d.comidas[mIdx] = { platillo: '', preparacion: '' }; return; }
        const list = pools[mIdx];
        const rec = list[dIdx % list.length];
        if (rec) d.comidas[mIdx] = { platillo: `${rec.nombre}: ${rec.ingredientes}`, preparacion: rec.preparacion || '' };
      });
    });

    return {
      text: `¡Listo, bro! Auto-cuadré el plan de **${px.id.nombre || 'tu paciente'}**:\n• **Meta:** ${fmtInt(cAfter.vetPrescrito)} kcal/día (${px.req.pctHC}% HC / ${px.req.pctL}% L / ${px.req.pctP}% P)\n• **Equivalentes SMAE:** ${fmtEq(cAfter.distTotalEq)} raciones (${fmtInt(cAfter.distTotalKcal)} kcal cuadradas)\n• **Menú semanal:** 7 días armados respetando alergias/exclusiones.\n• Justificaciones de GEB, Macros y R24 redactadas.`,
      buttons: [{ label: 'Ver Cálculo SMAE', goto: 'r24' }, { label: 'Ver Menú 7 días', goto: 'menu' }],
      updated: true,
      renderFull: true,
    };
  }

  if (action === 'auto_workout') {
    const goal = (px.id.objetivoTag || '').toLowerCase();
    let tpl = WORKOUT_TEMPLATES[0]; // Full body default
    if (goal.includes('hipertrofia')) tpl = WORKOUT_TEMPLATES[2] || WORKOUT_TEMPLATES[1]; // PPL / Torso-Pierna
    else if (goal.includes('recompos')) tpl = WORKOUT_TEMPLATES[1] || WORKOUT_TEMPLATES[0]; // Torso-Pierna
    else if (goal.includes('pérdida') || goal.includes('perdida')) tpl = WORKOUT_TEMPLATES[4] || WORKOUT_TEMPLATES[0]; // Cardio + Core o Full Body

    px.workout.objetivo = tpl.nombre;
    px.workout.nivel = tpl.nivel || px.workout.nivel;
    px.workout.pasosMeta = tpl.pasosMeta || px.workout.pasosMeta;
    px.workout.sesiones = JSON.parse(JSON.stringify(tpl.sesiones)).map((s) => ({ ...s, id: uid('ses') }));

    const addedSups = [];
    if (!px.supplements || !px.supplements.length) {
      const picks = [SUPPLEMENT_CATALOG[0], SUPPLEMENT_CATALOG[2]].filter(Boolean); // Creatina / Omega-3 o similar
      px.supplements = picks.map((s) => ({ ...s }));
      addedSups.push(...picks.map((s) => s.nombre));
    }
    const cAfter = computeAll(px);
    return {
      text: `Asignada rutina **${tpl.nombre}** (${cAfter.workoutMetrics.count} sesiones · ~${fmtInt(cAfter.workoutMetrics.kcalWeek)} kcal/sem por METs).${addedSups.length ? `\n• También sugerí suplementación base: ${addedSups.join(' y ')}.` : ''}\nTip: en la pestaña **Entreno** puedes tocar **⇄** para intercambiar cualquier ejercicio.`,
      buttons: [{ label: 'Abrir Entreno', goto: 'entreno' }, { label: 'Ver Suplementos', goto: 'menu' }],
      updated: true,
      renderFull: true,
    };
  }

  if (action === 'auto_soap') {
    px.pes = suggestPes(px);
    px.soap = draftSoap(px);
    return {
      text: `Listo: sugerí **${px.pes.length} diagnóstico(s) PES** y redacté la **Nota Nutricia SOAP** completa con antropometría, % de grasa (${c.fatPct ? fmt(c.fatPct, 1) + '%' : 'pendiente'}), R24, entreno y suplementos.`,
      buttons: [{ label: 'Ir a SOAP y PES', goto: 'soap' }],
      updated: true,
      renderFull: true,
    };
  }

  if (action === 'explain_somato') {
    const status = c.somato.ready
      ? `Ahora mismo tu paciente sale en **${c.somato.endo} – ${c.somato.meso} – ${c.somato.ecto} (${c.somato.label})**.`
      : `Aún falta capturar: **${c.somato.missing.join(', ')}** para poner el punto rojo en el triángulo.`;
    return {
      text: `**¿Qué es ese triángulo (Somatocarta Heath-Carter)?**\nEs la gráfica ISAK que también usan plataformas como NutriMind para ubicar el biotipo corporal en 3 ejes:\n• **Endomorfia (abajo izquierda):** qué tanta adiposidad/grasa relativa hay.\n• **Mesomorfia (arriba):** desarrollo músculo-esquelético (ocupa diámetros de **Húmero** y **Fémur**, más brazo contraído y pantorrilla).\n• **Ectomorfia (abajo derecha):** qué tan lineal/delgada es la persona respecto a su talla.\n\n${status}`,
      buttons: [{ label: 'Ir a Somatocarta', goto: 'hcn', sec: '#sec-evolucion' }, { label: 'Capturar diámetros', goto: 'hcn', sec: '#sec-antro' }],
      updated: false,
    };
  }

  if (action === 'guide_ui') {
    return {
      text: `**Guía rápida de NutriIA (6 pestañas):**\n1. **Inicio:** Perfil del consultorio, tus pacientes y agenda de citas con WhatsApp.\n2. **Expediente:** Ficha, antecedentes, bioquímicos, pliegues (**2, 4 y 6 pliegues + Siri**), Somatocarta y evolución.\n3. **Cálculo:** R24 con 17 grupos SMAE, ecuaciones (Mifflin, Valencia México, Harris, OMS, Katch) y botón **Auto-cuadrar SMAE**.\n4. **Menú:** Plantillas 7 días, recetario con *“Mis recetas”*, suplementos e intercambios.\n5. **Entreno:** Rutinas por plantilla, gasto calórico por METs e intercambio **⇄**.\n6. **SOAP:** Diagnósticos PES y nota S·O·A·P lista para Word.\n\n**Pro-tip:** También me puedes escribir o dictar datos directo aquí abajo, ej:\n_"Paciente Ana, mujer, 22 años, peso 62, talla 165, cintura 70, pct 16, pcse 12"_`,
      buttons: [{ label: 'Ir a Pliegues', goto: 'hcn', sec: '#sec-antro' }, { label: 'Ir a Cálculo', goto: 'r24' }, { label: 'Ir a Exportar', action: 'open_export' }],
      updated: false,
    };
  }

  return { text: 'Elige una acción rápida o escríbeme qué necesitas en el expediente.', buttons: [], updated: false };
}

async function handleNutriIaChat(userMsg, px, state) {
  const msg = String(userMsg || '').trim();
  if (!msg) return { text: 'Escríbeme o dicta datos del paciente, o pregúntame sobre la app.', buttons: [], updated: false };
  const low = msg.toLowerCase();

  // 1) Dictado / captura directa de datos clínicos
  const draftPx = JSON.parse(JSON.stringify(px));
  const parsed = parseClinicalDictation(msg, draftPx);
  const explicitFill = /\b(ponle|captura|registra|llena|actualiza|guarda|agrega|anota)\b/i.test(msg);
  if (parsed.count >= 2 || (explicitFill && parsed.count >= 1)) {
    Object.assign(px.id, draftPx.id);
    Object.assign(px.antro, draftPx.antro);
    const cNew = computeAll(px);
    const extra = [];
    if (cNew.imc > 0) extra.push(`IMC **${fmt(cNew.imc, 1)}** (${cNew.imcCat})`);
    if (cNew.fatPct > 0) extra.push(`% Grasa **${fmt(cNew.fatPct, 1)}%** (${cNew.fatMethodUsed})`);
    if (cNew.activeEq.geb > 0) extra.push(`GEB **${fmtInt(cNew.activeEq.geb)} kcal**`);
    return {
      text: `¡Anotado! Actualicé ${parsed.count} dato(s):\n• ${parsed.changes.join('\n• ')}${extra.length ? `\n\n**Recalculado en vivo:** ${extra.join(' · ')}.` : ''}`,
      buttons: [{ label: 'Ver Antropometría', goto: 'hcn', sec: '#sec-antro' }, { label: 'Auto-armar Dieta', action: 'auto_plan' }],
      updated: true,
      renderFull: true,
    };
  }

  // 2) Comandos directos de UI / navegación / explicación offline
  if (/somato|tri[aá]ngulo|endo|meso|ecto|imagen|gr[aá]fica/.test(low)) {
    return executeNutriIaQuickAction('explain_somato', px, state);
  }
  if (/revisa|audit|resumen|c[oó]mo\s*va|falta/.test(low)) {
    return executeNutriIaQuickAction('audit', px, state);
  }
  if (/arma.*dieta|haz.*men[uú]|auto.?plan|cuadra.*smae|genera.*men[uú]/.test(low)) {
    return executeNutriIaQuickAction('auto_plan', px, state);
  }
  if (/arma.*rutina|sugiere.*rutina|haz.*entreno|ejercicio|gimnasio/.test(low)) {
    return executeNutriIaQuickAction('auto_workout', px, state);
  }
  if (/redact.*soap|haz.*soap|genera.*soap|\bpes\b|nota\s*nutricia/.test(low)) {
    return executeNutriIaQuickAction('auto_soap', px, state);
  }
  if (/grasa|pliegue|siri|durnin|slaughter|faulkner|yuhasz|petroski|porcentaje/.test(low)) {
    const c = computeAll(px);
    const cmp = c.fatCompare.length
      ? `\n\nCon los datos actuales de **${px.id.nombre || 'este paciente'}**:\n• ${c.fatCompare.map((m) => `**${m.shortLabel}:** ${fmt(m.pct, 1)}%${m.dc ? ` (Dc ${m.dc.toFixed(4)})` : ''}`).join('\n• ')}`
      : '\n\nEn **Expediente → 5. Antropometría** pon al menos 2 pliegues (ej. PCT + PCSE) y se calcula automático.';
    return {
      text: `**¿Cómo funciona ahora el % de Grasa en NutriIA?**\nYa no se queda en blanco si falta algún pliegue o la edad:\n• **2 pliegues:** Slaughter (*PCT + PCSE* o *PCT + Pant.*) y **2 pliegues + Siri** (*Sloan / Wilmore / Durnin 2p*).\n• **4 pliegues:** **Durnin & Womersley + Siri** (si falta PCSI usa Supraespinal), Petroski + Siri y Faulkner.\n• **6 pliegues:** Yuhasz / Carter.\n• Si falta la **Edad**, usa **25 años** temporalmente y te avisa.${cmp}`,
      buttons: [{ label: 'Abrir Antropometría', goto: 'hcn', sec: '#sec-antro' }],
      updated: false,
    };
  }
  if (/word|docx|exporta|descarg|pdf|whatsapp|compartir/.test(low)) {
    return {
      text: 'Para generar tu **Word (.docx)**, **PDF** o mandar resumen por **WhatsApp**, abre el botón **Exportar** arriba a la derecha. Ahí eliges *Plan Integral*, *Solo Dieta* o *HCN Completa*.',
      buttons: [{ label: 'Abrir Exportar', action: 'open_export' }],
      updated: false,
    };
  }
  if (/gu[ií]a|ayuda|usa|pesta[ñn]a|ll[eé]vame|navega/.test(low)) {
    return executeNutriIaQuickAction('guide_ui', px, state);
  }

  // 3) Gemini API opcional (si el usuario guardó su propia API Key en localStorage)
  const apiKey = (() => { try { return localStorage.getItem(NUTRIIA_KEY_STORAGE) || ''; } catch { return ''; } })();
  if (apiKey) {
    try {
      const c = computeAll(px);
      // Contexto anonimizado: sin nombre ni teléfono del paciente
      const ctx = `Eres NutriIA, asistente clínico de nutrición deportiva y clínica en México (responde en español claro, breve y práctico, sin lenguaje robótico). Datos anonimizados del caso activo: edad=${px.id.edad || 'N/D'}, sexo=${px.id.sexo}, objetivo=${px.id.objetivoTag}, IMC=${c.imc ? fmt(c.imc, 1) : 'N/D'}, grasa=${c.fatPct ? fmt(c.fatPct, 1) + '%' : 'N/D'} (${c.fatMethodUsed || 'N/D'}), GET=${c.vetPrescrito ? Math.round(c.vetPrescrito) + ' kcal' : 'N/D'}, R24=${c.r24KcalSmae ? Math.round(c.r24KcalSmae) + ' kcal' : 'N/D'}, alergias=${px.dieteticos.alergias || 'ninguna'}.`;
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: ctx }] },
          contents: [{ role: 'user', parts: [{ text: msg }] }],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const reply = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
          ? data.candidates[0].content.parts.map((p) => p.text || '').join('')
          : '';
        if (reply) return { text: reply, buttons: [], updated: false };
      }
    } catch {}
  }

  // 4) Respuesta local amigable por defecto
  return {
    text: `Te leo, bro. En modo offline puedo:\n• **Capturar datos por mensaje** (ej. *"hombre 23 años peso 78 talla 174 pct 14 pcse 16"*).\n• **Revisar el expediente** o explicar **% de grasa** y **Somatocarta**.\n• **Auto-armar dieta + SMAE**, **sugerir rutina** o **redactar SOAP/PES**.\n\nSi quieres chat abierto tipo Gemini para cualquier duda clínica, agrega tu API Key opcional abajo en *Conexión IA opcional*.`,
    buttons: [
      { label: 'Revisar expediente', action: 'audit' },
      { label: 'Auto-armar dieta', action: 'auto_plan' },
      { label: 'Guía de la app', action: 'guide_ui' },
    ],
    updated: false,
  };
}
