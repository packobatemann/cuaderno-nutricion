/* =========================================================================
   NUTRIIA EXPORT — Real OpenXML .docx, Rich HTML/PDF & WhatsApp Summary
   Modes: 'integral' (Plan + Rutina + Supl + Intercambios), 'patient', 'full'
   ========================================================================= */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function createZipStore(files) {
  const encoder = new TextEncoder();
  const chunks = [];
  const central = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = typeof file.data === 'string' ? encoder.encode(file.data) : file.data;
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);
    chunks.push(lh, dataBytes);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);
    central.push(ch);
    offset += lh.length + size;
  }

  const centralSize = central.reduce((s, a) => s + a.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const out = new Uint8Array(offset + centralSize + eocd.length);
  let pos = 0;
  for (const b of chunks) { out.set(b, pos); pos += b.length; }
  for (const b of central) { out.set(b, pos); pos += b.length; }
  out.set(eocd, pos);
  return out;
}

function xmlEsc(str) {
  return String(str ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wRun(text, opts = {}) {
  const rPr = ['<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>'];
  if (opts.bold) rPr.push('<w:b/>');
  if (opts.italic) rPr.push('<w:i/>');
  if (opts.color) rPr.push(`<w:color w:val="${opts.color}"/>`);
  if (opts.size) rPr.push(`<w:sz w:val="${opts.size}"/><w:szCs w:val="${opts.size}"/>`);
  const inner = String(text ?? '').split('\n').map((line, i) =>
    `${i > 0 ? '<w:br/>' : ''}<w:t xml:space="preserve">${xmlEsc(line)}</w:t>`
  ).join('');
  return `<w:r><w:rPr>${rPr.join('')}</w:rPr>${inner}</w:r>`;
}

function wPara(runs, opts = {}) {
  const pPr = [];
  if (opts.align) pPr.push(`<w:jc w:val="${opts.align}"/>`);
  if (opts.spaceBefore !== undefined || opts.spaceAfter !== undefined) {
    pPr.push(`<w:spacing w:before="${opts.spaceBefore ?? 0}" w:after="${opts.spaceAfter ?? 80}" w:line="260" w:lineRule="auto"/>`);
  }
  if (opts.bottomBorder) pPr.push(`<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="3" w:color="${opts.bottomBorder}"/></w:pBdr>`);
  if (opts.keepNext) pPr.push('<w:keepNext/>');
  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${typeof runs === 'string' ? wRun(runs, opts) : runs}</w:p>`;
}

function wPageBreak() {
  return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
}

function wHeading(text, isMain = false) {
  if (isMain) return wPara(text, { bold: true, size: 32, color: '262523', spaceBefore: 30, spaceAfter: 50, keepNext: true });
  return wPara(text, { bold: true, size: 22, color: '4E7363', spaceBefore: 190, spaceAfter: 70, bottomBorder: 'C8D9D0', keepNext: true });
}

function wBrandStamp(profile) {
  if (!profile) return '';
  const line = [profile.consultorio, profile.nombre, profile.cedula ? `Céd. ${profile.cedula}` : '', profile.contacto].filter(Boolean).join('  ·  ');
  return line ? wPara(line, { size: 16, color: '75726C', spaceBefore: 0, spaceAfter: 80, bottomBorder: 'E6E3DC' }) : '';
}

function wTable(rows, colWidthsPct) {
  const totalTwips = 10080;
  const grid = (colWidthsPct || []).map((pct) => `<w:gridCol w:w="${Math.round(totalTwips * pct / 100)}"/>`).join('');
  const tblPr = `<w:tblPr>
    <w:tblW w:w="5000" w:type="pct"/>
    <w:tblBorders>
      <w:top w:val="single" w:sz="4" w:space="0" w:color="D5DDD8"/>
      <w:left w:val="single" w:sz="4" w:space="0" w:color="D5DDD8"/>
      <w:bottom w:val="single" w:sz="4" w:space="0" w:color="D5DDD8"/>
      <w:right w:val="single" w:sz="4" w:space="0" w:color="D5DDD8"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E7E4"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E7E4"/>
    </w:tblBorders>
    <w:tblCellMar>
      <w:top w:w="65" w:type="dxa"/><w:left w:w="95" w:type="dxa"/>
      <w:bottom w:w="65" w:type="dxa"/><w:right w:w="95" w:type="dxa"/>
    </w:tblCellMar>
  </w:tblPr>`;

  const body = rows.map((row) => {
    const tcs = row.map((cell) => {
      const obj = typeof cell === 'string' ? { text: cell } : (cell || { text: '' });
      const tcPr = [];
      if (obj.colspan && obj.colspan > 1) tcPr.push(`<w:gridSpan w:val="${obj.colspan}"/>`);
      if (obj.fill) tcPr.push(`<w:shd w:val="clear" w:color="auto" w:fill="${obj.fill}"/>`);
      tcPr.push('<w:vAlign w:val="top"/>');
      return `<w:tc><w:tcPr>${tcPr.join('')}</w:tcPr>${wPara(obj.text ?? '', {
        bold: obj.bold, color: obj.color || '262523', size: obj.size || 18,
        align: obj.align, spaceBefore: 0, spaceAfter: 0,
      })}</w:tc>`;
    }).join('');
    return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${tcs}</w:tr>`;
  }).join('');

  return `<w:tbl>${tblPr}<w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
}

function buildDocxUint8Array(px, mode = 'integral', profile = null) {
  const c = computeAll(px);
  const parts = [];
  const hdr = (text, align) => ({ text, bold: true, fill: 'EDF2EF', color: '385447', align, size: 17 });
  const lbl = (text) => ({ text, bold: true, fill: 'F5F4F0', color: '4A4843', size: 17 });
  const activeTiempos = c.tiempos.filter((t) => t.pct > 0);
  const includeExtras = mode === 'integral' || mode === 'full';

  if (mode === 'full') {
    parts.push(wBrandStamp(profile));
    parts.push(wHeading('Historia Clínica Nutricional', true));
    parts.push(wPara(`Folio: ${px.id.folio || '—'}   ·   Fecha: ${px.id.fecha || todayISO()}   ·   Objetivo: ${px.id.objetivoTag || '—'}`, { size: 18, color: '75726C', spaceAfter: 90 }));

    parts.push(wHeading('Ficha de identificación'));
    parts.push(wTable([
      [lbl('Nombre'), px.id.nombre || '—', lbl('Edad / Sexo'), `${px.id.edad || '—'} años | ${px.id.sexo === 'M' ? 'Masculino' : 'Femenino'}`],
      [lbl('Edo. civil / Escolaridad'), `${px.id.edoCivil || '—'} / ${px.id.escolaridad || '—'}`, lbl('Ocupación'), px.id.ocupacion || '—'],
      [lbl('Motivo'), { text: px.id.motivo || '—', colspan: 3 }],
    ], [22, 28, 22, 28]));

    parts.push(wHeading('Antecedentes'));
    parts.push(wTable([
      [lbl('Heredofamiliares'), px.ant.ahf || '—'],
      [lbl('No patológicos'), `Toxicomanías: ${px.ant.toxicomanias || '—'} | AF: ${px.ant.actividadFisica || '—'} | Sueño: ${px.ant.suenoTrabajo || '—'}`],
      [lbl('Patológicos y fármacos'), `Dx médico: ${px.ant.dxMedico || '—'} | Fármacos: ${px.ant.farmacos || '—'}${px.ant.padecimientos ? ' | Síntomas: ' + px.ant.padecimientos : ''}`],
    ], [25, 75]));

    parts.push(wHeading('Indicadores clínicos y bioquímicos'));
    const sigRows = CLINICAL_REGIONS.map((r) => {
      const arr = (px.signos && px.signos[r.key]) || [];
      return [lbl(r.label), arr.length ? arr.join(', ') : 'Sin alteraciones', (px.signosNotas && px.signosNotas[r.key]) || ''];
    });
    parts.push(wTable([[hdr('Región'), hdr('Signos'), hdr('Observaciones')], ...sigRows], [22, 48, 30]));
    parts.push(wPara(`FC: ${px.vitales.fc || '—'}  ·  FR: ${px.vitales.fr || '—'}  ·  T/A: ${px.vitales.ta || '—'}  ·  Temp: ${px.vitales.temp || '—'}`, { size: 17, spaceAfter: 60 }));

    parts.push(wTable([
      [hdr('Paraclínico'), hdr('Valor', 'right'), hdr('Referencia'), hdr('Interpretación')],
      ...(px.bio || []).map((b) => [b.nombre || '—', { text: b.valor || '—', align: 'right' }, b.ref || '—', b.interp || '—']),
    ], [30, 18, 24, 28]));

    parts.push(wHeading('Antropometría y somatotipo'));
    parts.push(wTable([
      [lbl('Peso actual'), c.peso ? `${fmt(c.peso, 1)} kg` : '—', lbl('Talla'), c.tallaCm ? `${fmt(c.tallaCm, 1)} cm` : '—'],
      [lbl('IMC'), c.imc ? `${fmt(c.imc, 1)} kg/m² (${c.imcCat})` : '—', lbl('ICC / ICE'), `${c.icc ? fmt(c.icc, 2) + ' (' + c.iccCat + ')' : '—'} / ${c.ice ? fmt(c.ice, 2) : '—'}`],
      [lbl('Cintura / Cadera'), `${c.cintura || '—'} / ${c.cadera || '—'} cm`, lbl('% Grasa / MLG'), `${c.fatPct ? fmt(c.fatPct, 1) + '%' + (c.fatMethodUsed ? ' (' + c.fatMethodUsed + ')' : '') : '—'} / ${c.masaLibreGrasa ? fmt(c.masaLibreGrasa, 1) + ' kg' : '—'}`],
      [lbl('Somatotipo Heath-Carter'), { text: c.somato.ready ? `${c.somato.endo} – ${c.somato.meso} – ${c.somato.ecto} (${c.somato.label}) · X=${c.somato.x}, Y=${c.somato.y}` : 'No capturado completo', colspan: 3 }],
    ], [23, 27, 23, 27]));
    if (px.antro.interpretacion) parts.push(wPara(px.antro.interpretacion, { size: 18, spaceAfter: 70 }));

    if (px.history && px.history.length) {
      parts.push(wHeading('Historial de evolución'));
      parts.push(wTable([
        [hdr('Fecha'), hdr('Peso (kg)', 'right'), hdr('% Grasa', 'right'), hdr('Cintura (cm)', 'right'), hdr('IMC', 'right'), hdr('Nota')],
        ...px.history.map((h) => [h.fecha || '—', { text: fmt(parseNum(h.peso), 1), align: 'right' }, { text: h.pctGrasa ? fmt(parseNum(h.pctGrasa), 1) : '—', align: 'right' }, { text: h.cintura ? fmt(parseNum(h.cintura), 1) : '—', align: 'right' }, { text: h.imc ? fmt(parseNum(h.imc), 1) : '—', align: 'right' }, h.nota || '']),
      ], [16, 13, 13, 14, 11, 33]));
    }

    const dhFilled = (px.dietaHabitual || []).filter((m) => itemHasText(m && m.texto) || itemHasText(m && m.hora));
    if (dhFilled.length) {
      parts.push(wHeading('Dieta habitual'));
      parts.push(wTable([
        [hdr('Tiempo / Comida'), hdr('Horario'), hdr('Alimentos habituales')],
        ...dhFilled.map((m, idx) => [lbl(m.nombre || `Comida ${idx + 1}`), m.hora || '—', m.texto || '—']),
      ], [24, 18, 58]));
    }

    parts.push(wHeading('Diagnósticos PES y Nota Nutricia (SOAP)'));
    (px.pes || []).filter((x) => x.p || x.e || x.s).forEach((x, i) => {
      parts.push(wPara(wRun(`PES ${i + 1}: `, { bold: true, size: 18, color: '385447' }) + wRun(`${x.p} relacionado con ${x.e}, evidenciado por ${x.s}.`, { size: 18 }), { spaceAfter: 50 }));
    });
    parts.push(wTable([
      [{ text: 'S', bold: true, fill: 'EDF2EF', color: '4E7363', align: 'center', size: 22 }, px.soap.s || '—'],
      [{ text: 'O', bold: true, fill: 'EDF2EF', color: '4E7363', align: 'center', size: 22 }, px.soap.o || '—'],
      [{ text: 'A', bold: true, fill: 'EDF2EF', color: '4E7363', align: 'center', size: 22 }, px.soap.a || '—'],
      [{ text: 'P', bold: true, fill: 'EDF2EF', color: '4E7363', align: 'center', size: 22 }, px.soap.p || '—'],
    ], [9, 91]));

    parts.push(wHeading('R24 (comidas y SMAE) y cálculo energético'));
    const r24MealsFilled = ((px.r24 && px.r24.comidas) || []).filter((m) => itemHasText(m && m.texto) || itemHasText(m && m.hora));
    if (r24MealsFilled.length) {
      parts.push(wTable([
        [hdr('Tiempo R24'), hdr('Horario'), hdr('Alimentos y porciones')],
        ...r24MealsFilled.map((m, idx) => [lbl(m.nombre || `Comida ${idx + 1}`), m.hora || '—', m.texto || '—']),
      ], [24, 18, 58]));
    }
    const r24Act = c.r24Rows.filter((r) => r.eq > 0 || r.notas);
    parts.push(wTable([
      [hdr('Grupo SMAE'), hdr('Eq.', 'right'), hdr('Kcal', 'right'), hdr('P (g)', 'right'), hdr('L (g)', 'right'), hdr('HC (g)', 'right')],
      ...(r24Act.length ? r24Act.map((r) => [r.g.name + (r.notas ? ` (${r.notas})` : ''), { text: fmtEq(r.eq), align: 'right' }, { text: fmt(r.kcal, 1), align: 'right' }, { text: fmt(r.p, 1), align: 'right' }, { text: fmt(r.l, 1), align: 'right' }, { text: fmt(r.hc, 1), align: 'right' }]) : [[{ text: 'Sin registros', colspan: 6 }]]),
      [hdr('TOTAL R24'), hdr(fmtEq(c.r24Eq), 'right'), hdr(fmt(c.r24KcalSmae, 1), 'right'), hdr(fmt(c.r24P, 1), 'right'), hdr(fmt(c.r24L, 1), 'right'), hdr(fmt(c.r24HC, 1), 'right')],
    ], [44, 10, 12, 11, 11, 12]));

    parts.push(wTable([
      [lbl(`GEB — ${c.activeEq.label}`), c.activeEq.expr, { text: `${fmt(c.activeEq.geb, 1)} kcal`, bold: true, align: 'right' }],
      [lbl('Meta VET / Macros'), `HC ${fmt(c.pctHC, 0)}% (${fmt(c.metaHC, 1)} g) · Líp ${fmt(c.pctL, 0)}% (${fmt(c.metaL, 1)} g) · Prot ${fmt(c.pctP, 0)}% (${fmt(c.metaP, 1)} g)`, { text: `${fmtInt(c.vetPrescrito)} kcal/día`, bold: true, align: 'right' }],
    ], [26, 52, 22]));

    parts.push(wPageBreak());
  }

  // Patient Deliverable (Plan de Alimentación)
  parts.push(wBrandStamp(profile));
  parts.push(wHeading(mode === 'integral' ? 'Plan Integral de Alimentación y Entrenamiento' : 'Plan de Alimentación Personalizado', true));
  parts.push(wPara(`Elaborado el ${px.id.fecha || todayISO()}`, { size: 18, color: '75726C', spaceAfter: 90 }));

  parts.push(wTable([
    [hdr('Paciente'), hdr('Valor actual'), hdr('Meta del plan'), hdr('Detalle')],
    [lbl('Nombre'), px.id.nombre || '—', lbl('Meta energética'), px.plan.objetivo || `${fmtInt(c.vetPrescrito)} kcal/día`],
    [lbl('Edad y sexo'), `${px.id.edad || '—'} años | ${px.id.sexo === 'M' ? 'Masculino' : 'Femenino'}`, lbl('Tiempos'), activeTiempos.map((t) => `${t.nombre}${t.hora ? ' (' + t.hora + ')' : ''}`).join(', ') || '—'],
    [lbl('Peso / Talla'), `${c.peso ? fmt(c.peso, 1) + ' kg' : '—'} / ${c.tallaCm ? fmt(c.tallaCm, 1) + ' cm' : '—'}`, lbl('Macros'), `${fmt(c.pctHC, 0)}% HC (${fmt(c.metaHC, 1)}g) | ${fmt(c.pctL, 0)}% L (${fmt(c.metaL, 1)}g) | ${fmt(c.pctP, 0)}% P (${fmt(c.metaP, 1)}g)`],
    [lbl('IMC / ICC'), `${c.imc ? fmt(c.imc, 1) : '—'} kg/m² / ${c.icc ? fmt(c.icc, 2) : '—'}`, lbl('Hidratación'), px.plan.hidratacion || '—'],
    [lbl('Actividad física'), px.ant.actividadFisica || '—', lbl('Exclusiones'), px.plan.omitidos || 'Ninguna'],
    [lbl('Grasas y cocción'), px.plan.grasasCoccion || '—', lbl('Medicamentos'), px.plan.medicamentosCuidado || 'Sin interacciones'],
  ], [20, 25, 20, 35]));

  const recs = (px.plan.recomendaciones || []).filter((r) => r.titulo || r.texto);
  if (recs.length) {
    parts.push(wHeading('Recomendaciones prácticas'));
    recs.forEach((r, i) => {
      parts.push(wPara(wRun(`${i + 1}. ${r.titulo || 'Nota'}: `, { bold: true, size: 18, color: '385447' }) + wRun(r.texto || '', { size: 18 }), { spaceAfter: 50 }));
    });
  }

  // Menu 7 days
  (px.plan.dias || []).forEach((day, dIdx) => {
    const mealRows = [];
    MEAL_NAMES.forEach((mName, mIdx) => {
      const it = (day.comidas && day.comidas[mIdx]) || {};
      if (!it.platillo && !itemHasText(it.preparacion)) return;
      const tInfo = c.tiempos[mIdx];
      const kcal = c.mealKcal[mIdx] ? ` · ${fmt(c.mealKcal[mIdx], 1)} kcal` : '';
      mealRows.push([
        { text: `${mName}\n${tInfo.hora || ''}${kcal}`, bold: true, fill: 'F5F4F0', color: '4A4843', size: 17 },
        { text: it.platillo || '', size: 17 },
        { text: it.preparacion || '', size: 17 },
      ]);
    });
    if (!mealRows.length) return;
    parts.push(wPageBreak());
    parts.push(wHeading(`DÍA ${dIdx + 1} — ${day.dia}${day.titulo ? ' (' + day.titulo + ')' : ''}`));
    parts.push(wTable([[hdr('Tiempo'), hdr('Platillo e ingredientes (medidas caseras)'), hdr('Preparación breve')], ...mealRows], [20, 44, 36]));
  });

  // Extras: Guía de intercambios SMAE, Suplementación y Rutina de Ejercicio
  if (includeExtras && px.plan.incluirIntercambios) {
    parts.push(wPageBreak());
    parts.push(wHeading('Guía de intercambios SMAE (Equivalencias)'));
    parts.push(wPara('Puedes intercambiar alimentos dentro del mismo grupo respetando las porciones indicadas:', { size: 18, color: '75726C', spaceAfter: 80 }));
    parts.push(wTable([
      [hdr('Grupo SMAE'), hdr('Ejemplos por 1 equivalente')],
      ...SMAE_EXCHANGE_GUIDE.map((item) => [lbl(item.group), item.ejemplos]),
    ], [28, 72]));
  }

  if (includeExtras && px.supplements && px.supplements.length) {
    parts.push(wHeading('Protocolo de suplementación'));
    parts.push(wTable([
      [hdr('Suplemento'), hdr('Dosis'), hdr('Horario'), hdr('Indicación')],
      ...px.supplements.map((s) => [lbl(s.nombre || '—'), s.dosis || '—', s.horario || '—', s.indicacion || '—']),
    ], [25, 22, 23, 30]));
  }

  if (includeExtras && px.workout && px.workout.sesiones && px.workout.sesiones.length) {
    const wM = c.workoutMetrics;
    parts.push(wPageBreak());
    parts.push(wHeading('Plan de entrenamiento semanal', true));
    parts.push(wPara(`Objetivo: ${px.workout.objetivo || '—'}  ·  Nivel: ${px.workout.nivel || '—'}  ·  Meta diaria: ${px.workout.pasosMeta || '—'}`, { size: 18, color: '4A4843', spaceAfter: 40 }));
    parts.push(wPara(`Volumen semanal: ${wM.count} sesiones · ${wM.minWeek} min/sem · Gasto estimado: ~${fmtInt(wM.kcalWeek)} kcal/sem (${fmtInt(wM.kcalDayAvg)} kcal/día prom.)`, { size: 17, color: '75726C', spaceAfter: 80 }));
    if (px.workout.notasGenerales) parts.push(wPara(px.workout.notasGenerales, { size: 17, spaceAfter: 80 }));

    px.workout.sesiones.forEach((ses, sIdx) => {
      const mInfo = wM.detalle[sIdx] || { kcal: 0, met: ses.metVal || 5, dur: ses.duracionMin || 45 };
      parts.push(wHeading(`${ses.dia || 'Sesión ' + (sIdx + 1)} — ${ses.nombre || 'Entrenamiento'} (${mInfo.dur} min · ~${fmtInt(mInfo.kcal)} kcal)`));
      if (ses.calentamiento) parts.push(wPara(`Calentamiento: ${ses.calentamiento}`, { size: 17, color: '4A4843', spaceAfter: 40 }));
      parts.push(wTable([
        [hdr('Ejercicio'), hdr('Grupo'), hdr('Series', 'center'), hdr('Reps', 'center'), hdr('Carga / RIR', 'center'), hdr('Descanso', 'center'), hdr('Notas')],
        ...(ses.ejercicios && ses.ejercicios.length
          ? ses.ejercicios.map((ex) => [lbl(ex.nombre || '—'), ex.grupo || '—', { text: ex.series || '—', align: 'center' }, { text: ex.reps || '—', align: 'center' }, { text: ex.carga || '—', align: 'center' }, { text: ex.descanso || '—', align: 'center' }, ex.notas || ''])
          : [[{ text: 'Sin ejercicios asignados', colspan: 7 }]]),
      ], [28, 12, 8, 11, 11, 10, 20]));
      if (ses.enfriamiento) parts.push(wPara(`Vuelta a la calma: ${ses.enfriamiento}`, { size: 17, color: '75726C', spaceAfter: 60 }));
    });
  }

  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${parts.join('\n')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1000" w:right="960" w:bottom="1000" w:left="960" w:header="600" w:footer="600" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:color w:val="262523"/></w:rPr></w:rPrDefault></w:docDefaults>
</w:styles>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  return createZipStore([
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: relsXml },
    { name: 'word/document.xml', data: docXml },
    { name: 'word/styles.xml', data: stylesXml },
    { name: 'word/_rels/document.xml.rels', data: docRelsXml },
  ]);
}

function itemHasText(s) {
  return Boolean(s && String(s).trim().length > 0);
}

function buildDocxFilename(px, mode) {
  const slug = (px.id.nombre || 'Paciente').replace(/\(Ejemplo\)/gi, '').trim().replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]+/g, '_').replace(/^_|_$/g, '') || 'Paciente';
  if (mode === 'integral') return `${slug}_Plan_Integral.docx`;
  if (mode === 'patient') return `${slug}_Plan_Alimentacion.docx`;
  return `${slug}_HCN_Completa.docx`;
}

function buildDocxBlob(px, mode, profile) {
  return new Blob([buildDocxUint8Array(px, mode, profile)], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

function buildRichHtml(px, mode = 'integral', profile = null) {
  const c = computeAll(px);
  const cell = (content, opts = {}) => `<${opts.th ? 'th' : 'td'}${opts.colspan ? ` colspan="${opts.colspan}"` : ''} style="border:1px solid #D5DDD8;padding:6px 8px;vertical-align:top;${opts.align ? `text-align:${opts.align};` : ''}${opts.bg ? `background:${opts.bg};` : ''}${opts.bold ? 'font-weight:bold;' : ''}${opts.color ? `color:${opts.color};` : ''}">${content}</${opts.th ? 'th' : 'td'}>`;
  const hdr = (t) => `<h2 style="font-size:12pt;color:#4E7363;border-bottom:1px solid #C8D9D0;padding-bottom:3px;margin:13px 0 6px;">${esc(t)}</h2>`;
  const tbl = (inner) => `<table style="width:100%;border-collapse:collapse;margin-bottom:9px;font-size:9pt;">${inner}</table>`;
  const activeTiempos = c.tiempos.filter((t) => t.pct > 0);
  const includeExtras = mode === 'integral' || mode === 'full';
  const brandLine = profile ? [profile.consultorio, profile.nombre, profile.cedula ? `Céd. ${profile.cedula}` : '', profile.contacto].filter(Boolean).join(' · ') : '';
  const stamp = brandLine ? `<p style="font-size:8pt;color:#75726C;border-bottom:1px solid #E6E3DC;padding-bottom:4px;margin:0 0 8px;">${esc(brandLine)}</p>` : '';

  let out = '';
  if (mode === 'full') {
    out += `${stamp}<h1 style="font-family:Georgia,serif;font-size:16pt;color:#262523;margin:0 0 4px;">Historia Clínica Nutricional</h1>
      <p style="color:#75726C;font-size:8.5pt;margin:0 0 10px;">Folio: ${esc(px.id.folio || '—')} · Fecha: ${esc(px.id.fecha || todayISO())}</p>
      ${hdr('Identificación y Antecedentes')}
      ${tbl(`
        <tr>${cell('Nombre', { bg: '#F5F4F0', bold: true })}${cell(esc(px.id.nombre || '—'))}${cell('Edad / Sexo', { bg: '#F5F4F0', bold: true })}${cell(`${esc(px.id.edad || '—')} años | ${px.id.sexo === 'M' ? 'M' : 'F'}`)}</tr>
        <tr>${cell('AHF', { bg: '#F5F4F0', bold: true })}${cell(esc(px.ant.ahf || '—'), { colspan: 3 })}</tr>
        <tr>${cell('Dx y Fármacos', { bg: '#F5F4F0', bold: true })}${cell(`${esc(px.ant.dxMedico || '—')} | ${esc(px.ant.farmacos || '—')}`, { colspan: 3 })}</tr>`)}
      ${hdr('Antropometría y Somatotipo')}
      ${tbl(`
        <tr>${cell('Peso / Talla', { bg: '#F5F4F0', bold: true })}${cell(`${c.peso || '—'} kg / ${c.tallaCm || '—'} cm`)}${cell('IMC / ICC', { bg: '#F5F4F0', bold: true })}${cell(`${c.imc ? fmt(c.imc, 1) : '—'} (${c.imcCat}) / ${c.icc ? fmt(c.icc, 2) : '—'}`)}</tr>
        <tr>${cell('% Grasa / MLG', { bg: '#F5F4F0', bold: true })}${cell(`${c.fatPct ? fmt(c.fatPct, 1) + '%' + (c.fatMethodUsed ? ' (' + esc(c.fatMethodUsed) + ')' : '') : '—'} / ${c.masaLibreGrasa ? fmt(c.masaLibreGrasa, 1) + ' kg' : '—'}`)}${cell('Somatotipo', { bg: '#F5F4F0', bold: true })}${cell(c.somato.ready ? `${c.somato.endo}-${c.somato.meso}-${c.somato.ecto} (${esc(c.somato.label)})` : '—')}</tr>`)}
      ${px.antro.interpretacion ? `<p style="font-size:9pt;margin:4px 0 8px;"><strong>Interpretación:</strong> ${esc(px.antro.interpretacion)}</p>` : ''}
      ${(() => {
        const dhRows = (px.dietaHabitual || []).filter((m) => itemHasText(m && m.texto) || itemHasText(m && m.hora));
        if (!dhRows.length) return '';
        return `${hdr('Dieta Habitual')}${tbl(`<thead><tr>${cell('Comida', { th: true, bg: '#EDF2EF' })}${cell('Horario', { th: true, bg: '#EDF2EF' })}${cell('Alimentos habituales', { th: true, bg: '#EDF2EF' })}</tr></thead><tbody>${dhRows.map((m, idx) => `<tr>${cell(esc(m.nombre || `Comida ${idx + 1}`), { bg: '#F5F4F0', bold: true })}${cell(esc(m.hora || '—'))}${cell(esc(m.texto || '—').replace(/\n/g, '<br>'))}</tr>`).join('')}</tbody>`)}`;
      })()}
      ${hdr('Nota Nutricia (SOAP)')}
      ${tbl(`
        <tr>${cell('S', { bg: '#EDF2EF', color: '#4E7363', bold: true, align: 'center' })}${cell(esc(px.soap.s || '').replace(/\n/g, '<br>'))}</tr>
        <tr>${cell('O', { bg: '#EDF2EF', color: '#4E7363', bold: true, align: 'center' })}${cell(esc(px.soap.o || '').replace(/\n/g, '<br>'))}</tr>
        <tr>${cell('A', { bg: '#EDF2EF', color: '#4E7363', bold: true, align: 'center' })}${cell(esc(px.soap.a || '').replace(/\n/g, '<br>'))}</tr>
        <tr>${cell('P', { bg: '#EDF2EF', color: '#4E7363', bold: true, align: 'center' })}${cell(esc(px.soap.p || '').replace(/\n/g, '<br>'))}</tr>`)}
      ${(() => {
        const r24Rows = ((px.r24 && px.r24.comidas) || []).filter((m) => itemHasText(m && m.texto) || itemHasText(m && m.hora));
        if (!r24Rows.length) return '';
        return `${hdr('Recordatorio de 24 Horas (Tiempos)')}${tbl(`<thead><tr>${cell('Comida', { th: true, bg: '#EDF2EF' })}${cell('Horario', { th: true, bg: '#EDF2EF' })}${cell('Alimentos y porciones', { th: true, bg: '#EDF2EF' })}</tr></thead><tbody>${r24Rows.map((m, idx) => `<tr>${cell(esc(m.nombre || `Comida ${idx + 1}`), { bg: '#F5F4F0', bold: true })}${cell(esc(m.hora || '—'))}${cell(esc(m.texto || '—').replace(/\n/g, '<br>'))}</tr>`).join('')}</tbody>`)}`;
      })()}
      <div class="page-break"></div>`;
  }

  out += `${stamp}<h1 style="font-family:Georgia,serif;font-size:16pt;color:#262523;margin:0 0 4px;">${mode === 'integral' ? 'Plan Integral de Alimentación y Entrenamiento' : 'Plan de Alimentación Personalizado'}</h1>
    ${tbl(`
      <thead><tr>${cell('Paciente', { th: true, bg: '#EDF2EF', color: '#385447' })}${cell('Valor', { th: true, bg: '#EDF2EF' })}${cell('Meta', { th: true, bg: '#EDF2EF' })}${cell('Detalle', { th: true, bg: '#EDF2EF' })}</tr></thead>
      <tbody>
        <tr>${cell('Nombre', { bg: '#F5F4F0', bold: true })}${cell(esc(px.id.nombre || '—'))}${cell('Energía', { bg: '#F5F4F0', bold: true })}${cell(esc(px.plan.objetivo || `${fmtInt(c.vetPrescrito)} kcal/día`))}</tr>
        <tr>${cell('Peso / Talla', { bg: '#F5F4F0', bold: true })}${cell(`${c.peso || '—'} kg / ${c.tallaCm || '—'} cm`)}${cell('Macros', { bg: '#F5F4F0', bold: true })}${cell(`${fmt(c.pctHC, 0)}% HC (${fmt(c.metaHC, 1)}g) · ${fmt(c.pctL, 0)}% L (${fmt(c.metaL, 1)}g) · ${fmt(c.pctP, 0)}% P (${fmt(c.metaP, 1)}g)`)}</tr>
        <tr>${cell('Tiempos', { bg: '#F5F4F0', bold: true })}${cell(esc(activeTiempos.map((t) => `${t.nombre} (${t.hora || '—'})`).join(', ')), { colspan: 3 })}</tr>
        <tr>${cell('Exclusiones', { bg: '#F5F4F0', bold: true })}${cell(esc(px.plan.omitidos || 'Ninguna'))}${cell('Hidratación', { bg: '#F5F4F0', bold: true })}${cell(esc(px.plan.hidratacion || '—'))}</tr>
      </tbody>`)}
    ${hdr('Menú Semanal')}
    ${(px.plan.dias || []).map((day, dIdx) => {
      const rows = MEAL_NAMES.map((mName, mIdx) => {
        const it = (day.comidas && day.comidas[mIdx]) || {};
        if (!it.platillo && !it.preparacion) return '';
        return `<tr>${cell(`<strong>${esc(mName)}</strong>`, { bg: '#F5F4F0' })}${cell(esc(it.platillo || '').replace(/\n/g, '<br>'))}${cell(esc(it.preparacion || '').replace(/\n/g, '<br>'))}</tr>`;
      }).join('');
      if (!rows) return '';
      return `<div class="page-break"></div>${hdr(`DÍA ${dIdx + 1} — ${day.dia}${day.titulo ? ' (' + day.titulo + ')' : ''}`)}${tbl(`<thead><tr>${cell('Tiempo', { th: true, bg: '#EDF2EF' })}${cell('Platillo e ingredientes', { th: true, bg: '#EDF2EF' })}${cell('Preparación', { th: true, bg: '#EDF2EF' })}</tr></thead><tbody>${rows}</tbody>`)}`;
    }).join('')}`;

  if (includeExtras && px.plan.incluirIntercambios) {
    out += `<div class="page-break"></div>${hdr('Guía de Intercambios SMAE')}${tbl(`<thead><tr>${cell('Grupo', { th: true, bg: '#EDF2EF' })}${cell('Ejemplos por 1 equivalente', { th: true, bg: '#EDF2EF' })}</tr></thead><tbody>${SMAE_EXCHANGE_GUIDE.map((x) => `<tr>${cell(esc(x.group), { bg: '#F5F4F0', bold: true })}${cell(esc(x.ejemplos))}</tr>`).join('')}</tbody>`)}`;
  }

  if (includeExtras && px.supplements && px.supplements.length) {
    out += `${hdr('Suplementación')}${tbl(`<thead><tr>${cell('Suplemento', { th: true, bg: '#EDF2EF' })}${cell('Dosis', { th: true, bg: '#EDF2EF' })}${cell('Horario', { th: true, bg: '#EDF2EF' })}${cell('Indicación', { th: true, bg: '#EDF2EF' })}</tr></thead><tbody>${px.supplements.map((s) => `<tr>${cell(esc(s.nombre), { bg: '#F5F4F0', bold: true })}${cell(esc(s.dosis))}${cell(esc(s.horario))}${cell(esc(s.indicacion))}</tr>`).join('')}</tbody>`)}`;
  }

  if (includeExtras && px.workout && px.workout.sesiones && px.workout.sesiones.length) {
    const wM = c.workoutMetrics;
    out += `<div class="page-break"></div>${hdr(`Plan de Entrenamiento (${wM.count} sesiones · ~${fmtInt(wM.kcalWeek)} kcal/sem)`)}`;
    px.workout.sesiones.forEach((ses, sIdx) => {
      const mInfo = wM.detalle[sIdx] || { dur: ses.duracionMin, kcal: 0 };
      out += `<h3 style="font-size:10.5pt;color:#262523;margin:10px 0 4px;">${esc(ses.dia)} — ${esc(ses.nombre)} (${mInfo.dur} min · ~${fmtInt(mInfo.kcal)} kcal)</h3>`;
      out += tbl(`<thead><tr>${cell('Ejercicio', { th: true, bg: '#EDF2EF' })}${cell('Series', { th: true, bg: '#EDF2EF', align: 'center' })}${cell('Reps', { th: true, bg: '#EDF2EF', align: 'center' })}${cell('Carga', { th: true, bg: '#EDF2EF', align: 'center' })}${cell('Desc.', { th: true, bg: '#EDF2EF', align: 'center' })}${cell('Notas', { th: true, bg: '#EDF2EF' })}</tr></thead><tbody>${(ses.ejercicios || []).map((ex) => `<tr>${cell(esc(ex.nombre), { bg: '#F5F4F0', bold: true })}${cell(esc(ex.series), { align: 'center' })}${cell(esc(ex.reps), { align: 'center' })}${cell(esc(ex.carga), { align: 'center' })}${cell(esc(ex.descanso), { align: 'center' })}${cell(esc(ex.notas))}</tr>`).join('')}</tbody>`);
    });
  }

  return out;
}

function buildWhatsAppSummary(px, profile) {
  const c = computeAll(px);
  const wM = c.workoutMetrics;
  const activeT = c.tiempos.filter((t) => t.pct > 0);
  const lines = [
    profile && profile.consultorio ? `*${profile.consultorio}*` : '*Plan Nutricional*',
    `Hola ${px.id.nombre ? px.id.nombre.split(' ')[0] : ''}! Te comparto el resumen de tu plan (${px.id.fecha || todayISO()}):`,
    '',
    `• *Meta:* ${fmtInt(c.vetPrescrito)} kcal/día (${fmt(c.pctHC, 0)}% HC / ${fmt(c.pctL, 0)}% Líp / ${fmt(c.pctP, 0)}% Prot)`,
    `• *Horarios:* ${activeT.map((t) => `${t.nombre} ${t.hora || ''}`).join(' · ')}`,
    px.plan.hidratacion ? `• *Agua:* ${px.plan.hidratacion}` : '',
    px.plan.omitidos ? `• *Evitar:* ${px.plan.omitidos}` : '',
  ];
  if (wM.count > 0) {
    lines.push(`• *Entreno:* ${wM.count} días/sem (${wM.minWeek} min · ~${fmtInt(wM.kcalWeek)} kcal/sem)${px.workout.pasosMeta ? ' · Meta: ' + px.workout.pasosMeta : ''}`);
  }
  if (px.supplements && px.supplements.length) {
    lines.push(`• *Suplementos:* ${px.supplements.map((s) => `${s.nombre} ${s.dosis}`).join(', ')}`);
  }
  if (profile && profile.nombre) {
    lines.push('', `— ${profile.nombre}${profile.contacto ? ' · ' + profile.contacto : ''}`);
  }
  return lines.filter((l) => l !== '').join('\n');
}
