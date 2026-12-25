/* =========================================================================
   NUTRIIA APP — Persistence, State Rendering, AI Drawer & Service Worker
   ========================================================================= */

let appState = normalizeState(null);
let activeSheet = 'inicio';
let activeMenuDay = 'all';
let exportMode = 'integral';
let activeWorkoutSessionIdx = 0;
let activeWorkoutExIdx = 0;
let saveTimer = null;
let idbInstance = null;
let deferredInstallPrompt = null;

/* ── IndexedDB + localStorage Dual Persistence ── */
function openIdb() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

function idbReadState(db) {
  return new Promise((resolve) => {
    if (!db) return resolve(null);
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

function idbWriteState(db, snapshot) {
  if (!db) return;
  try { db.transaction(IDB_STORE, 'readwrite').objectStore(IDB_STORE).put(snapshot, IDB_KEY); } catch {}
}

function readLocalStorageState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.patients) && parsed.patients.length > 0) return parsed;
  } catch {}
  return null;
}

function persistNow() {
  appState.lastSavedAt = Date.now();
  let lsOk = false;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); lsOk = true; } catch {}
  idbWriteState(idbInstance, appState);
  setSaveVisual(lsOk || !!idbInstance ? 'saved' : 'warn');
  updateStorageNote();
}

function scheduleSave() {
  const px = currentPx();
  if (px) px.updatedAt = new Date().toISOString();
  setSaveVisual('saving');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { persistNow(); updatePatientPill(); }, 160);
}

function flushOnExit() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  if (appState.patients && appState.patients.length) persistNow();
}

function currentPx() {
  return appState.patients.find((p) => p.idKey === appState.activeId) || appState.patients[0];
}

function setSaveVisual(state) {
  ['save-dot', 'mobile-save-dot'].forEach((id) => {
    const dot = document.getElementById(id);
    if (!dot) return;
    dot.classList.remove('saving', 'warn');
    if (state === 'saving') dot.classList.add('saving');
    else if (state === 'warn') dot.classList.add('warn');
  });
  const sub = document.getElementById('pill-px-sub');
  if (sub) {
    const px = currentPx();
    const sex = px && px.id.sexo === 'M' ? 'H' : 'M';
    const age = px && px.id.edad ? `${sex} · ${px.id.edad} años` : '';
    const stateTxt = state === 'saving' ? 'Guardando…' : (state === 'warn' ? 'Respalda .json' : 'Guardado');
    sub.textContent = [age, stateTxt].filter(Boolean).join(' · ');
  }
}

function updateStorageNote() {
  const el = document.getElementById('storage-status-text');
  if (el) {
    const n = appState.patients.length;
    el.textContent = `Guardado automático activo en este teléfono (${n} ${n === 1 ? 'paciente' : 'pacientes'}). Se guarda al escribir y al cerrar.`;
  }
}

async function bootPersistence() {
  const lsRaw = readLocalStorageState();
  appState = normalizeState(lsRaw);
  renderEverything();

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  idbInstance = await openIdb();
  const idbRaw = await idbReadState(idbInstance);
  if (idbRaw && Array.isArray(idbRaw.patients) && idbRaw.patients.length > 0) {
    const lsTs = lsRaw ? (lsRaw.lastSavedAt || 0) : -1;
    const idbTs = idbRaw.lastSavedAt || 0;
    if (!lsRaw || idbTs > lsTs) {
      appState = normalizeState(idbRaw);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch {}
      renderEverything();
    } else {
      idbWriteState(idbInstance, appState);
    }
  } else {
    persistNow();
  }
}

/* ── Helpers ── */
function runTransition(fn) {
  if (typeof document.startViewTransition === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    try { document.startViewTransition(fn); return; } catch {}
  }
  fn();
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

function canShareFiles() {
  try {
    if (!navigator.canShare || typeof File === 'undefined') return false;
    return navigator.canShare({ files: [new File(['ok'], 't.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })] });
  } catch { return false; }
}

function triggerDownloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function patientInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'PX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function goalTileClass(goalTag) {
  const g = String(goalTag || '').toLowerCase();
  if (g.includes('pérdida') || g.includes('perdida')) return 'tile-coral';
  if (g.includes('hipertrofia')) return 'tile-sky';
  if (g.includes('rendimiento')) return 'tile-amber';
  if (g.includes('clínico') || g.includes('clinico') || g.includes('salud')) return 'tile-lavender';
  return 'tile-mint';
}

function mealTileClass(idx) {
  const pal = ['tile-amber', 'tile-mint', 'tile-coral', 'tile-olive', 'tile-lavender', 'tile-sky'];
  return pal[Math.abs(Number(idx) || 0) % pal.length];
}

function nextSuggestedMealName(arr) {
  const used = new Set((arr || []).map((m) => String((m && m.nombre) || '').trim().toLowerCase()));
  const presets = (typeof MEAL_NAME_PRESETS !== 'undefined' && Array.isArray(MEAL_NAME_PRESETS))
    ? MEAL_NAME_PRESETS
    : [...MEAL_NAMES, 'Pre-entreno', 'Post-entreno', 'Colación Nocturna', 'Bebidas / Extras'];
  for (const p of presets) {
    if (!used.has(p.toLowerCase())) return p;
  }
  return `Comida ${(arr ? arr.length : 0) + 1}`;
}

function foldAccents(str) {
  return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function highlightMatchHtml(name, query) {
  const raw = String(name || '');
  const q = foldAccents(query).trim();
  if (!q) return esc(raw);
  // Map each character index in raw to its folded lowercase string
  const chars = Array.from(raw);
  const foldedChars = chars.map((ch) => foldAccents(ch));
  const foldedFull = foldedChars.join('');
  const idx = foldedFull.indexOf(q);
  if (idx < 0) return esc(raw);
  // Convert folded index span back to char span
  let pos = 0;
  let startChar = 0;
  let endChar = chars.length;
  for (let i = 0; i < chars.length; i++) {
    if (pos === idx) startChar = i;
    pos += foldedChars[i].length;
    if (pos === idx + q.length) { endChar = i + 1; break; }
  }
  return `${esc(chars.slice(0, startChar).join(''))}<mark>${esc(chars.slice(startChar, endChar).join(''))}</mark>${esc(chars.slice(endChar).join(''))}`;
}

function getAgendaPatientSuggestions(query, patients, appointments) {
  const q = foldAccents(query).trim();
  const seen = new Set();
  const pool = [];

  (patients || []).forEach((p) => {
    const nombre = String((p && p.id && p.id.nombre) || '').trim();
    if (!nombre) return;
    const key = foldAccents(nombre);
    if (seen.has(key)) return;
    seen.add(key);
    pool.push({
      idKey: p.idKey || '',
      nombre,
      folded: key,
      folio: (p.id && p.id.folio) || '',
      objetivo: (p.id && p.id.objetivoTag) || '',
      edad: (p.id && p.id.edad) || '',
      isActive: Boolean(appState && p.idKey === appState.activeId),
      isSavedPx: true,
    });
  });

  (appointments || []).forEach((a) => {
    const nombre = String((a && a.patientName) || '').trim();
    if (!nombre) return;
    const key = foldAccents(nombre);
    if (seen.has(key)) return;
    seen.add(key);
    pool.push({
      idKey: a.patientId || '',
      nombre,
      folded: key,
      folio: '',
      objetivo: 'Cita previa',
      edad: '',
      isActive: false,
      isSavedPx: false,
    });
  });

  if (!q) {
    return pool
      .sort((a, b) => (Number(b.isActive) - Number(a.isActive)) || (Number(b.isSavedPx) - Number(a.isSavedPx)) || a.nombre.localeCompare(b.nombre, 'es'))
      .slice(0, 8);
  }

  const matches = [];
  for (const item of pool) {
    let rank = 0;
    if (item.folded.startsWith(q)) rank = 1;
    else if (item.folded.split(/\s+/).some((w) => w.startsWith(q))) rank = 2;
    else if (item.folded.includes(q) || foldAccents(item.folio).includes(q)) rank = 3;
    if (rank > 0) matches.push({ ...item, rank });
  }

  return matches
    .sort((a, b) => (a.rank - b.rank) || (Number(b.isSavedPx) - Number(a.isSavedPx)) || a.nombre.localeCompare(b.nombre, 'es'))
    .slice(0, 8);
}

function updatePatientPill() {
  const px = currentPx();
  const displayName = (px && px.id.nombre && px.id.nombre.trim()) || 'Paciente nuevo';
  const countTxt = String(appState.patients.length);
  const pillName = document.getElementById('pill-px-name');
  if (pillName) pillName.textContent = displayName;
  const pxCount = document.getElementById('px-count');
  if (pxCount) pxCount.textContent = countTxt;
  const mobName = document.getElementById('mobile-px-name');
  if (mobName) mobName.textContent = displayName;
  const mobCount = document.getElementById('mobile-px-count');
  if (mobCount) mobCount.textContent = countTxt;
  const avatar = document.getElementById('sidebar-px-avatar');
  if (avatar) avatar.textContent = patientInitials(px && px.id.nombre);
  const folio = document.getElementById('sidebar-folio');
  if (folio) folio.textContent = (px && px.id.folio && px.id.folio.trim()) || 'HCN';
  const sideGoal = document.getElementById('side-fact-goal');
  if (sideGoal) sideGoal.textContent = (px && px.id.objetivoTag) || 'General';
  setSaveVisual('saved');
}

function syncBoundInputs(px) {
  document.querySelectorAll('[data-bind]').forEach((el) => {
    if (document.activeElement !== el) el.value = getPath(px, el.dataset.bind) ?? '';
  });
  document.querySelectorAll('[data-prof]').forEach((el) => {
    if (document.activeElement !== el) el.value = (appState.profile && appState.profile[el.dataset.prof]) || '';
  });
  const chkEnt = document.getElementById('chk-sumar-entreno');
  if (chkEnt) chkEnt.checked = Boolean(px.req.sumarEntreno);
  const chkInt = document.getElementById('chk-incluir-intercambios');
  if (chkInt) chkInt.checked = px.plan.incluirIntercambios !== false;
}

/* ── Onyx helpers: clinical readiness, workout stepper, profile hero ── */
function computePatientProgressPct(px, c) {
  if (!px) return 0;
  const hasTxt = (arr) => (arr || []).some((m) => m && m.texto && String(m.texto).trim());
  const milestones = [
    Boolean(c.peso > 0 && c.tallaCm > 0),
    Boolean(c.fatPct > 0),
    hasTxt(px.dietaHabitual) || hasTxt(px.r24 && px.r24.comidas) || c.r24KcalSmae > 0,
    Boolean(c.vetPrescrito > 0 && c.distTotalEq > 0),
    (px.pes || []).some((x) => x && (x.p || x.e || x.s)) || Boolean(px.soap && Object.values(px.soap).some((v) => String(v || '').trim())),
    ((px.plan && px.plan.dias) || []).some((d) => (d.comidas || []).some((m) => m && m.platillo && m.platillo.trim())) || ((px.workout && px.workout.sesiones) || []).length > 0,
  ];
  return Math.round((milestones.filter(Boolean).length / milestones.length) * 100);
}

function renderWorkoutStepper(px) {
  const wrap = document.getElementById('workout-stepper-wrap');
  if (!wrap) return;
  const sesiones = (px.workout && px.workout.sesiones) || [];
  if (!sesiones.length) { wrap.innerHTML = ''; return; }
  activeWorkoutSessionIdx = Math.max(0, Math.min(activeWorkoutSessionIdx, sesiones.length - 1));
  const ses = sesiones[activeWorkoutSessionIdx];
  const exs = ses.ejercicios || [];
  const dayPills = sesiones.map((s, idx) => `<button type="button" class="day-btn" data-wk-step-ses="${idx}" aria-pressed="${idx === activeWorkoutSessionIdx}">Día ${idx + 1}${s.dia ? ' · ' + esc(s.dia) : ''}</button>`).join('');
  if (!exs.length) {
    wrap.innerHTML = `<div class="onyx-stepper-card"><div class="day-tabs" style="margin-bottom:12px">${dayPills}</div><p style="color:var(--muted);margin:0">Este día aún no tiene ejercicios. Agrégalos en la tabla de abajo con “+ Ejercicio”.</p></div>`;
    return;
  }
  activeWorkoutExIdx = Math.max(0, Math.min(activeWorkoutExIdx, exs.length - 1));
  const ex = exs[activeWorkoutExIdx];
  const pct = Math.round(((activeWorkoutExIdx + 1) / exs.length) * 100);
  const isLast = activeWorkoutExIdx === exs.length - 1;
  wrap.innerHTML = `
    <div class="onyx-stepper-card" aria-live="polite">
      <div class="day-tabs" style="margin-bottom:14px">${dayPills}</div>
      <div class="onyx-stepper-meta">
        <span>Ejercicio ${activeWorkoutExIdx + 1} de ${exs.length} · ${esc(ses.nombre || ses.dia || 'Sesión')}</span>
        <span class="badge badge-neutral">${isLast ? 'Último' : 'En curso'}</span>
      </div>
      <div class="onyx-progress-track" role="progressbar" aria-label="Progreso de la rutina" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div class="onyx-progress-fill" style="width:${pct}%"></div></div>
      <h3 class="onyx-stepper-title">${esc(ex.nombre || 'Ejercicio')}</h3>
      <p class="onyx-stepper-cue">${esc(ex.notas || 'Mantén control postural, rango completo de movimiento y tempo controlado en cada repetición.')}</p>
      <div class="onyx-equip-chips">
        <span class="onyx-equip-chip">${esc(ex.series || '3')} series × ${esc(ex.reps || '10')} reps</span>
        <span class="onyx-equip-chip">Carga: ${esc(ex.carga || 'RIR 2')}</span>
        <span class="onyx-equip-chip">Descanso: ${esc(ex.descanso || '60–90 s')}</span>
        <span class="onyx-equip-chip">Grupo: ${esc(ex.grupo || 'General')}</span>
        <a class="onyx-equip-chip" href="${esc(ex.videoUrl || ytSearchUrl(ex.nombre))}" target="_blank" rel="noopener">▶ Ver técnica</a>
      </div>
      <div class="onyx-stepper-nav">
        <button type="button" class="btn" style="width:100%" data-wk-step-move="-1" ${activeWorkoutExIdx === 0 ? 'disabled' : ''}>‹ Anterior</button>
        <button type="button" class="btn btn-accent" style="width:100%" data-wk-step-move="1">${isLast ? 'Siguiente día ›' : 'Siguiente ›'}</button>
      </div>
    </div>`;
}

function renderOnyxProfileAndOverview(px, c) {
  const hero = document.getElementById('hcn-profile-hero');
  if (hero) {
    hero.innerHTML = `
      <div class="onyx-profile-orb" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 16 0v1"/></svg></div>
      <h2 class="onyx-profile-name">${esc((px.id.nombre && px.id.nombre.trim()) || 'Paciente nuevo')}</h2>
      <div class="onyx-profile-sub">${esc(px.id.objetivoTag || 'Evaluación clínica')} (${c.vetPrescrito ? fmtInt(c.vetPrescrito) + ' kcal' : 'GET pendiente'}) · ${esc(px.id.folio || 'HCN')}</div>
      <div class="onyx-profile-tri">
        <div><strong>${c.peso ? fmt(c.peso, 1) + ' kg' : '—'}</strong><span>Peso</span></div>
        <div><strong>${c.fatPct > 0 ? fmt(c.fatPct, 1) + '%' : '—'}</strong><span>Grasa</span></div>
        <div><strong>${c.masaLibreGrasa > 0 ? fmt(c.masaLibreGrasa, 1) + ' kg' : '—'}</strong><span>Masa (MLG)</span></div>
      </div>
      <button type="button" class="btn btn-accent btn-lg-pill" data-goto-sheet="soap">Continuar a PES y Nota SOAP →</button>`;
  }
  const ov = document.getElementById('r24-onyx-overview');
  if (ov) {
    const protNow = c.distTotalP || c.r24P || 0;
    const protPct = c.metaP ? Math.round((protNow / c.metaP) * 100) : 0;
    const kcalNow = c.distTotalKcal || c.r24KcalSmae || 0;
    const kcalPct = c.vetPrescrito ? Math.round((kcalNow / c.vetPrescrito) * 100) : 0;
    const activeRows = (c.distRows || []).filter((r) => r.sumEq > 0);
    const mini = (lbl, val, pct, foot) => `
      <div class="onyx-goal-mini">
        <div class="g-lbl">${lbl}</div>
        <div class="g-val">${val}</div>
        <div class="stat-goal-bar"><div class="stat-goal-fill" style="width:${Math.max(0, Math.min(100, pct))}%"></div></div>
        <div class="stat-foot"><span class="stat-foot-pct">${pct}%</span><span class="stat-foot-sub">⚑ ${foot}</span></div>
      </div>`;
    const distTxt = activeRows.length
      ? activeRows.slice(0, 4).map((r) => `${fmtEq(r.sumEq)} ${r.g.name}`).join(', ') + (activeRows.length > 4 ? '…' : '')
      : 'Usa “Auto-cuadrar equivalentes SMAE” abajo';
    const pes0 = (px.pes || []).find((x) => x && (x.p || x.e));
    const pesTxt = pes0 ? `${pes0.p || '[P]'} rel. a ${pes0.e || '[E]'}` : (c.vetPrescrito && c.r24KcalSmae ? `R24 cubre ${kcalPct}% del GET` : 'Pendiente en pestaña SOAP');
    ov.innerHTML = `
      <div class="onyx-goals-trio">
        ${mini('Proteína meta', c.metaP ? fmt(c.metaP, 0) + 'g' : '—', protPct, c.peso && c.metaP ? fmt(c.metaP / c.peso, 1) + ' g/kg' : 'meta')}
        ${mini('Porciones SMAE', `${fmtEq(c.distTotalEq || c.r24Eq || 0)} eq`, kcalPct, `${activeRows.length} grupos`)}
        ${mini('Calorías meta', c.vetPrescrito ? fmtInt(c.vetPrescrito) : '—', kcalPct, 'kcal/día')}
      </div>
      <div class="onyx-kv-summary-card">
        <div class="onyx-kv-row"><span class="onyx-kv-key">Fórmula energética</span><span class="onyx-kv-val">${esc(c.activeEq.label)} · ${c.vetPrescrito ? fmtInt(c.vetPrescrito) + ' kcal GET' : 'Pendiente'}</span></div>
        <div class="onyx-kv-row"><span class="onyx-kv-key">Distribución de equivalentes</span><span class="onyx-kv-val">${esc(distTxt)}</span></div>
        <div class="onyx-kv-row"><span class="onyx-kv-key">Diagnóstico PES</span><span class="onyx-kv-val">${esc(pesTxt)}</span></div>
      </div>`;
  }
}

/* ── TAB 1: INICIO ── */
function renderHome() {
  const prof = appState.profile || defaultProfile();
  document.getElementById('home-title').textContent = prof.consultorio || 'NutriIA';
  document.getElementById('home-subtitle').textContent = [prof.nombre, prof.especialidad].filter(Boolean).join(' · ') || 'Plataforma clínica de nutrición, evaluación antropométrica y entrenamiento';

  const hr = new Date().getHours();
  const greetEl = document.getElementById('home-greeting');
  if (greetEl) greetEl.textContent = `${hr < 12 ? 'Buen día' : (hr < 19 ? 'Buenas tardes' : 'Buenas noches')} · Modo Nutriólogo`;

  const totalPx = appState.patients.length;
  const upcoming = (appState.appointments || []).filter((a) => a.fecha >= todayISO() && a.estado !== 'Cancelada').length;
  const actPx = currentPx();
  const actC = computeAll(actPx);
  const progPct = computePatientProgressPct(actPx, actC);
  const soapReadyCount = appState.patients.filter((p) =>
    (p.pes || []).some((x) => x && (x.p || x.e || x.s)) ||
    (p.soap && Object.values(p.soap).some((v) => String(v || '').trim()))
  ).length;
  const adeqDisplay = actC.distTotalKcal && actC.vetPrescrito
    ? Math.round((actC.distTotalKcal / actC.vetPrescrito) * 100)
    : (actC.r24KcalSmae && actC.vetPrescrito ? Math.round((actC.r24KcalSmae / actC.vetPrescrito) * 100) : progPct);

  // Featured active patient hero card (Onyx Dashboard)
  const hero = document.getElementById('home-hero-card');
  if (hero) {
    const agua = (actPx.dieteticos && actPx.dieteticos.aguaDia) || '—';
    const porciones = actC.distTotalEq > 0 ? `${fmtEq(actC.distTotalEq)} eq` : `${(actPx.dietaHabitual || []).length} tiempos`;
    const entreno = actC.workoutMetrics.count > 0 ? `${actC.workoutMetrics.count} días/sem` : 'Por iniciar';
    hero.innerHTML = `
      <div class="onyx-eyebrow">Paciente activo · Progreso clínico</div>
      <h2 class="onyx-hero-name">${esc((actPx.id.nombre && actPx.id.nombre.trim()) || 'Paciente nuevo')}</h2>
      <div class="onyx-hero-sub">${esc(actPx.id.objetivoTag || 'Evaluación general')} · Meta ${actC.vetPrescrito ? fmtInt(actC.vetPrescrito) + ' kcal/día' : 'pendiente'}</div>
      <div class="onyx-progress-block">
        <div class="onyx-progress-label"><span>Avance del expediente y plan</span><strong>${progPct}%</strong></div>
        <div class="onyx-progress-track" role="progressbar" aria-label="Avance del expediente" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progPct}"><div class="onyx-progress-fill has-knob" style="width:${progPct}%"></div></div>
      </div>
      <div class="onyx-hero-metrics">
        <div class="onyx-hero-metric"><strong>${esc(agua)}</strong><span>Hidratación</span></div>
        <div class="onyx-hero-metric"><strong>${esc(porciones)}</strong><span>Porciones</span></div>
        <div class="onyx-hero-metric"><strong>${esc(entreno)}</strong><span>Entreno</span></div>
      </div>
      <div class="onyx-hero-actions">
        <button type="button" class="btn btn-accent" data-goto-sheet="hcn">Abrir expediente</button>
        <button type="button" class="btn" data-goto-sheet="soap">PES / SOAP</button>
        <button type="button" class="btn" data-goto-sheet="r24">Desglose SMAE</button>
        <button type="button" class="btn" data-goto-sheet="entreno">Rutina</button>
      </div>`;
  }

  const sparkFrom = (seed, end) => {
    const pts = []; let v = Math.max(8, end * 0.55);
    for (let i = 0; i < 9; i++) { v += ((Math.sin(seed * 7.3 + i * 1.9) + 1.1) * (Math.max(end, 10) * 0.08)); pts.push(v); }
    pts[pts.length - 1] = Math.max(v, end); return pts;
  };
  const histW = [...(actPx.history || [])].sort((a, b) => a.fecha.localeCompare(b.fecha)).map((h) => parseNum(h.pctGrasa) || parseNum(h.peso)).filter((v) => v > 0);
  const soapPct = totalPx ? Math.round((soapReadyCount / totalPx) * 100) : 0;
  const kpi = (label, val, spark, barPct, footPct, footSub, uid) => `
    <div class="stat-tile">
      <div><div class="stat-label">${label}</div><div class="stat-val">${val}</div></div>
      <div class="stat-spark-wrap" aria-hidden="true">${renderOnyxSparklineSvg(spark, uid)}</div>
      <div class="stat-goal-bar"><div class="stat-goal-fill" style="width:${Math.max(0, Math.min(100, barPct))}%"></div></div>
      <div class="stat-foot"><span class="stat-foot-pct">${footPct}</span><span class="stat-foot-sub">⚑ ${footSub}</span></div>
    </div>`;
  document.getElementById('home-stats').innerHTML =
    kpi('Pacientes activos', totalPx, sparkFrom(1, totalPx), 100, '100%', 'en este dispositivo', 'kp1') +
    kpi('Adecuación SMAE', `${adeqDisplay}%`, histW.length >= 2 ? histW : sparkFrom(2, adeqDisplay), Math.min(100, adeqDisplay), `${adeqDisplay}%`, 'meta 95–105%', 'kp2') +
    kpi('Consultas agendadas', upcoming, sparkFrom(3, upcoming), upcoming ? Math.min(100, upcoming * 25) : 12, `${(appState.appointments || []).length} total`, 'agenda local', 'kp3') +
    kpi('Notas SOAP / PES', soapReadyCount, sparkFrom(4, soapReadyCount), soapPct, `${soapPct}%`, `de ${totalPx} exp.`, 'kp4');

  // Filter select
  const fSel = document.getElementById('home-px-filter');
  if (fSel.options.length <= 1) {
    GOAL_TAGS.forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g; opt.textContent = g; fSel.appendChild(opt);
    });
  }

  const q = (document.getElementById('home-px-search').value || '').trim().toLowerCase();
  const tagFilter = fSel.value;
  const filtered = appState.patients.filter((p) => {
    if (tagFilter && p.id.objetivoTag !== tagFilter) return false;
    if (!q) return true;
    return [p.id.nombre, p.id.folio, p.id.motivo, p.ant.dxMedico].join(' ').toLowerCase().includes(q);
  });

  const grid = document.getElementById('home-px-grid');
  if (!filtered.length) {
    grid.innerHTML = `
      <div class="onyx-empty-state" style="grid-column:1/-1">
        <div class="onyx-empty-orb" aria-hidden="true">✦</div>
        <strong style="font-family:var(--font-display);font-size:17px">Sin pacientes que coincidan</strong>
        <span style="color:var(--muted);font-size:13px">Ajusta la búsqueda o crea un expediente nuevo.</span>
        <button type="button" class="btn btn-accent" data-empty-new-px>+ Crear expediente</button>
      </div>`;
  } else {
    grid.innerHTML = filtered.map((p) => {
      const c = computeAll(p);
      const isAct = p.idKey === appState.activeId;
      const wM = c.workoutMetrics;
      const pxProg = computePatientProgressPct(p, c);
      return `
        <div class="px-card ${isAct ? 'is-active' : ''}">
          <div class="onyx-px-row-top">
            <span class="onyx-check-badge ${isAct || pxProg >= 65 ? 'checked' : ''}" aria-hidden="true">✓</span>
            <div style="min-width:0;flex:1">
              <div class="px-card-name">${esc((p.id.nombre && p.id.nombre.trim()) || 'Paciente sin nombre')}</div>
              <div class="px-card-meta">${esc(p.id.objetivoTag || 'General')} (${c.vetPrescrito ? fmtInt(c.vetPrescrito) + ' kcal' : 'GET pendiente'}) · ${esc(p.id.folio || 'HCN')}</div>
            </div>
            ${isAct ? '<span class="badge badge-ok">Activo</span>' : ''}
          </div>
          <div class="onyx-progress-label" style="font-size:11.5px"><span>${p.id.edad ? p.id.edad + ' años' : 'Edad pendiente'} · ${esc(p.id.fecha || '')}</span><strong>${pxProg}%</strong></div>
          <div class="onyx-progress-track" style="height:5px"><div class="onyx-progress-fill" style="width:${pxProg}%"></div></div>
          <div class="px-card-metrics">
            <span class="metric-chip">IMC <strong>${c.imc ? fmt(c.imc, 1) : '—'}</strong></span>
            <span class="metric-chip">Grasa <strong>${c.fatPct > 0 ? fmt(c.fatPct, 1) + '%' : '—'}</strong></span>
            <span class="metric-chip">Entreno <strong>${wM.count}d</strong></span>
          </div>
          <div class="px-card-actions">
            <button type="button" class="btn btn-sm btn-accent" data-open-px="${esc(p.idKey)}" data-goto="hcn">Expediente</button>
            <button type="button" class="btn btn-sm" data-open-px="${esc(p.idKey)}" data-goto="soap">SOAP</button>
            <button type="button" class="btn btn-sm" data-open-px="${esc(p.idKey)}" data-goto="menu">Menú</button>
            <button type="button" class="btn btn-sm" data-open-px="${esc(p.idKey)}" data-goto="entreno">Entreno</button>
            <button type="button" class="btn btn-sm btn-danger" style="margin-left:auto" data-dir-del="${esc(p.idKey)}" aria-label="Eliminar ${esc(p.id.nombre || 'expediente')}">×</button>
          </div>
        </div>`;
    }).join('');
  }

  // Agenda
  const agFecha = document.getElementById('ag-fecha');
  if (!agFecha.value) agFecha.value = todayISO();

  const list = [...(appState.appointments || [])].sort((a, b) => `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
  const abody = document.getElementById('agenda-body');
  if (!list.length) {
    abody.innerHTML = `<tr><td colspan="5" class="cell-pad" style="text-align:center;color:var(--muted)">Sin citas agendadas.</td></tr>`;
  } else {
    abody.innerHTML = list.map((a) => {
      const matchedPx = appState.patients.find((p) =>
        (a.patientId && p.idKey === a.patientId) ||
        (p.id && p.id.nombre && foldAccents(p.id.nombre) === foldAccents(a.patientName))
      );
      const phone = matchedPx ? String(matchedPx.id.telefono || '').replace(/[^\d]/g, '') : '';
      const msg = encodeURIComponent(`Hola ${a.patientName}! Te recuerdo tu cita de nutrición (${a.tipo}) el ${a.fecha} a las ${a.hora}. ${prof.consultorio || ''}`);
      const statusCls = a.estado === 'Confirmada' ? 'badge-ok' : (a.estado === 'Cancelada' ? 'badge-high' : 'badge-warn');
      const pxCellHtml = matchedPx
        ? `<button type="button" class="px-suggest-link" data-open-px="${esc(matchedPx.idKey)}" data-goto="hcn" title="Abrir expediente de ${esc(a.patientName)}">${esc(a.patientName)}</button>`
        : esc(a.patientName);
      return `
        <tr>
          <td class="cell-pad tabular">${esc(a.fecha)} · <strong>${esc(a.hora || '—')}</strong></td>
          <td class="cell-pad">${pxCellHtml}</td>
          <td class="cell-pad">${esc(a.tipo)}</td>
          <td class="cell-pad"><button type="button" class="badge ${statusCls}" style="border:none;cursor:pointer" data-ag-toggle="${esc(a.id)}">${esc(a.estado)}</button></td>
          <td class="center cell-pad" style="white-space:nowrap">
            <a href="https://wa.me/${phone}?text=${msg}" target="_blank" rel="noopener" class="btn btn-sm btn-soft">WA</a>
            <button type="button" class="btn btn-sm btn-danger" data-ag-del="${esc(a.id)}">×</button>
          </td>
        </tr>`;
    }).join('');
  }
}

/* ── TAB 2: EXPEDIENTE STATIC & CHARTS ── */
function renderHistoryTableAndCharts(px, c) {
  const metric = document.getElementById('evo-metric-select').value || 'peso';
  const colorMap = { peso: '#9D79FF', pctGrasa: '#FFC047', cintura: '#61DF84', mlg: '#F356DA' };
  const unitMap = { peso: ' kg', pctGrasa: '%', cintura: ' cm', mlg: ' kg' };

  document.getElementById('somato-svg-wrap').innerHTML = renderSomatocartaSvg(c.somato);
  document.getElementById('somato-label').textContent = c.somato.label || 'Sin medidas';
  document.getElementById('somato-scores').innerHTML = `
    <div class="somato-score-box"><strong>${c.somato.endoReady ? c.somato.endo.toFixed(1) : '—'}</strong><span>Endomorfia</span></div>
    <div class="somato-score-box"><strong>${c.somato.mesoReady ? c.somato.meso.toFixed(1) : '—'}</strong><span>Mesomorfia</span></div>
    <div class="somato-score-box"><strong>${c.somato.ectoReady ? c.somato.ecto.toFixed(1) : '—'}</strong><span>Ectomorfia</span></div>`;
  const sHelp = document.getElementById('somato-help');
  if (sHelp) {
    sHelp.innerHTML = `<strong>¿Qué es este triángulo?</strong> Es la <strong>Somatocarta Heath-Carter</strong> (ISAK / NutriMind) que ubica el cuerpo entre grasa relativa (<em>Endomorfia</em>), músculo-esquelético (<em>Mesomorfia</em>) y delgadez/linealidad (<em>Ectomorfia</em>).` +
      (c.somato.ready
        ? ` Biotipo actual: <strong>${esc(c.somato.label)}</strong>.`
        : (c.somato.missing && c.somato.missing.length ? ` <br><strong>Falta para graficar el punto:</strong> ${esc(c.somato.missing.join(', '))}.` : ''));
  }

  document.getElementById('evo-svg-wrap').innerHTML = renderEvolutionChartSvg(px.history, metric, unitMap[metric], colorMap[metric]);

  const sorted = [...(px.history || [])].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const deltaBar = document.getElementById('evo-delta-bar');
  if (sorted.length >= 2) {
    const first = sorted[0], last = sorted[sorted.length - 1];
    const mkDelta = (lbl, k, u, goodDown = true) => {
      const a = parseNum(first[k]), b = parseNum(last[k]);
      if (!a || !b) return '';
      const d = b - a;
      const cls = Math.abs(d) < 0.05 ? 'badge-neutral' : ((goodDown ? d < 0 : d > 0) ? 'badge-ok' : 'badge-warn');
      return `<span class="badge ${cls}">${lbl}: ${d > 0 ? '+' : ''}${d.toFixed(1)}${u}</span>`;
    };
    deltaBar.innerHTML = [mkDelta('Peso', 'peso', ' kg', true), mkDelta('% Grasa', 'pctGrasa', '%', true), mkDelta('Cintura', 'cintura', ' cm', true), mkDelta('MLG', 'mlg', ' kg', false)].filter(Boolean).join('');
  } else {
    deltaBar.innerHTML = `<span style="color:var(--muted)">Guarda mediciones por fecha para comparar avances.</span>`;
  }

  const hBody = document.getElementById('history-body');
  if (!sorted.length) {
    hBody.innerHTML = `<tr><td colspan="8" class="cell-pad" style="text-align:center;color:var(--muted)">Aún no hay mediciones guardadas en el historial.</td></tr>`;
  } else {
    hBody.innerHTML = sorted.map((h) => {
      const origIdx = px.history.indexOf(h);
      return `<tr>
        <td class="cell-pad tabular">${esc(h.fecha)}</td>
        <td class="cell-fx num">${h.peso ? fmt(parseNum(h.peso), 1) + ' kg' : '—'}</td>
        <td class="cell-fx num">${h.pctGrasa ? fmt(parseNum(h.pctGrasa), 1) + '%' : '—'}</td>
        <td class="cell-fx num">${h.mlg ? fmt(parseNum(h.mlg), 1) + ' kg' : '—'}</td>
        <td class="cell-fx num">${h.cintura ? fmt(parseNum(h.cintura), 1) + ' cm' : '—'}</td>
        <td class="cell-fx num">${h.imc ? fmt(parseNum(h.imc), 1) : '—'}</td>
        <td><input class="cell-input" type="text" data-hist-note="${origIdx}" value="${esc(h.nota || '')}" placeholder="Nota de control" /></td>
        <td class="center"><button type="button" class="btn btn-sm btn-danger" data-hist-del="${origIdx}">×</button></td>
      </tr>`;
    }).join('');
  }
}

/* ── TAB 4: MENÚ, RECETARIO, PLANTILLAS, SUPLEMENTOS ── */
function renderDietTemplates() {
  const all = [...DIET_TEMPLATES, ...(appState.customDietTemplates || [])];
  const tiles = ['tile-mint', 'tile-amber', 'tile-coral', 'tile-sky', 'tile-lavender', 'tile-olive'];
  document.getElementById('diet-tpl-grid').innerHTML = all.map((t, i) => `
    <div class="tpl-card">
      <div class="doc-card-head">
        <span class="doc-icon-tile ${tiles[i % tiles.length]}" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 15l2 2 4-4"/></svg>
        </span>
        <span class="badge badge-neutral tabular">${t.metaKcal ? fmtInt(t.metaKcal) + ' kcal' : 'Plan'}</span>
      </div>
      <strong>${esc(t.nombre)}</strong>
      <span>${esc(t.descripcion || `${t.metaKcal} kcal · ${t.pctHC}/${t.pctL}/${t.pctP}`)}</span>
      <div style="display:flex;gap:6px;margin-top:auto;padding-top:4px">
        <button type="button" class="btn btn-sm btn-soft" data-apply-diet-tpl="${esc(t.id)}">Aplicar</button>
        ${t.custom ? `<button type="button" class="btn btn-sm btn-danger" style="margin-left:auto" data-del-diet-tpl="${esc(t.id)}">×</button>` : ''}
      </div>
    </div>`).join('');
}

function renderRecipes() {
  const q = (document.getElementById('rec-search').value || '').trim().toLowerCase();
  const cat = document.getElementById('rec-cat').value;
  const all = [...(appState.customRecipes || []).map((r) => ({ ...r, custom: true })), ...RECIPE_CATALOG];
  const filtered = all.filter((r) => {
    if (cat && r.categoria !== cat) return false;
    if (!q) return true;
    return `${r.nombre} ${r.ingredientes} ${r.equivalentesTexto || ''}`.toLowerCase().includes(q);
  }).slice(0, 18);

  const grid = document.getElementById('recipes-grid');
  if (!filtered.length) {
    grid.innerHTML = `<p style="color:var(--muted);margin:0">No se encontraron recetas.</p>`;
    return;
  }
  const catTile = (c) => ({ Desayuno: 'tile-amber', Colación: 'tile-mint', Comida: 'tile-coral', Cena: 'tile-lavender' }[c] || 'tile-olive');
  grid.innerHTML = filtered.map((r) => `
    <div class="recipe-card">
      <div class="doc-card-head">
        <span class="doc-icon-tile ${catTile(r.categoria)}" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 3a7 7 0 0 0-7 7c0 3 2 5 4 6v3h6v-3c2-1 4-3 4-6a7 7 0 0 0-7-7Z"/></svg>
        </span>
        <span class="badge badge-neutral">${esc(r.categoria)}</span>
      </div>
      <div class="recipe-name">${esc(r.nombre)}</div>
      <div class="recipe-macros">${r.kcal ? r.kcal + ' kcal' : 'Personal'}${r.p ? ` · ${r.p}P / ${r.l}L / ${r.hc}HC` : ''}</div>
      <div class="recipe-desc">${esc(r.ingredientes)}</div>
      <div style="display:flex;gap:6px;margin-top:auto;padding-top:4px">
        <button type="button" class="btn btn-sm btn-soft" data-insert-rec="${esc(r.id)}">+ Insertar en menú</button>
        ${r.custom ? `<button type="button" class="btn btn-sm btn-danger" style="margin-left:auto" data-del-rec="${esc(r.id)}">×</button>` : ''}
      </div>
    </div>`).join('');
}

function renderSupplements(px) {
  const sel = document.getElementById('sup-catalog-pick');
  if (!sel.options.length) {
    sel.innerHTML = SUPPLEMENT_CATALOG.map((s, i) => `<option value="${i}">${esc(s.nombre)} — ${esc(s.dosis)}</option>`).join('');
  }
  const body = document.getElementById('sup-body');
  const list = px.supplements || [];
  if (!list.length) {
    body.innerHTML = `<tr><td colspan="5" class="cell-pad" style="text-align:center;color:var(--muted)">Sin suplementos prescritos. Elige uno del catálogo arriba.</td></tr>`;
    return;
  }
  body.innerHTML = list.map((s, i) => `
    <tr>
      <td><input class="cell-input" type="text" data-sup-f="nombre" data-sup-i="${i}" value="${esc(s.nombre)}" /></td>
      <td><input class="cell-input" type="text" data-sup-f="dosis" data-sup-i="${i}" value="${esc(s.dosis)}" /></td>
      <td><input class="cell-input" type="text" data-sup-f="horario" data-sup-i="${i}" value="${esc(s.horario)}" /></td>
      <td><input class="cell-input" type="text" data-sup-f="indicacion" data-sup-i="${i}" value="${esc(s.indicacion)}" /></td>
      <td class="center"><button type="button" class="btn btn-sm btn-danger" data-sup-del="${i}">×</button></td>
    </tr>`).join('');
}

/* ── TAB 5: ENTRENO ── */
function renderWorkoutTemplates() {
  const all = [...WORKOUT_TEMPLATES, ...(appState.customWorkoutTemplates || [])];
  const tiles = ['tile-sky', 'tile-mint', 'tile-lavender', 'tile-coral', 'tile-amber'];
  document.getElementById('workout-tpl-grid').innerHTML = all.map((t, i) => `
    <div class="tpl-card">
      <div class="doc-card-head">
        <span class="doc-icon-tile ${tiles[i % tiles.length]}" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="m6.5 6.5 11 11"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/></svg>
        </span>
        <span class="badge badge-neutral">${(t.sesiones || []).length}d</span>
      </div>
      <strong>${esc(t.nombre)}</strong>
      <span>${esc(t.descripcion || `${(t.sesiones || []).length} sesiones · ${t.nivel || ''}`)}</span>
      <div style="display:flex;gap:6px;margin-top:auto;padding-top:4px">
        <button type="button" class="btn btn-sm btn-soft" data-apply-wk-tpl="${esc(t.id)}">Aplicar</button>
        ${t.custom ? `<button type="button" class="btn btn-sm btn-danger" style="margin-left:auto" data-del-wk-tpl="${esc(t.id)}">×</button>` : ''}
      </div>
    </div>`).join('');
}

function renderWorkoutSessions(px, c) {
  const dl = document.getElementById('exercise-catalog-list');
  if (!dl.children.length) {
    dl.innerHTML = EXERCISE_CATALOG.map((e) => `<option value="${esc(e.nombre)}">${esc(e.grupo)} · ${esc(e.equipo)}</option>`).join('');
  }
  const wM = c.workoutMetrics;
  document.getElementById('workout-kpi-bar').innerHTML = `
    <span class="kpi-pill">Sesiones <strong>${wM.count}/sem</strong></span>
    <span class="kpi-pill">Volumen <strong>${wM.minWeek} min</strong></span>
    <span class="kpi-pill">Gasto <strong>~${fmtInt(wM.kcalWeek)} kcal/sem</strong> (${fmtInt(wM.kcalDayAvg)}/día)</span>`;

  const wrap = document.getElementById('sessions-container');
  const sesiones = (px.workout && px.workout.sesiones) || [];
  renderWorkoutStepper(px);
  if (!sesiones.length) {
    wrap.innerHTML = `<div class="app-card"><div class="card-body" style="text-align:center;color:var(--muted)">Aún no hay sesiones de ejercicio. Elige una plantilla arriba o pulsa “+ Agregar día de entreno”.</div></div>`;
    return;
  }

  wrap.innerHTML = sesiones.map((ses, sIdx) => {
    const mInfo = wM.detalle[sIdx] || { met: ses.metVal || 5, dur: ses.duracionMin || 45, kcal: 0 };
    const metOpts = MET_ACTIVITIES.map((m) => `<option value="${m.key}"${m.key === ses.metKey ? ' selected' : ''}>${esc(m.label)} (${m.met} MET)</option>`).join('');
    const exRows = (ses.ejercicios || []).map((ex, eIdx) => `
      <tr>
        <td style="min-width:190px"><input class="cell-input" type="text" list="exercise-catalog-list" data-ex-s="${sIdx}" data-ex-e="${eIdx}" data-ex-f="nombre" value="${esc(ex.nombre)}" placeholder="Ejercicio" /></td>
        <td style="width:88px"><input class="cell-input" type="text" data-ex-s="${sIdx}" data-ex-e="${eIdx}" data-ex-f="grupo" value="${esc(ex.grupo)}" /></td>
        <td style="width:62px"><input class="cell-input num" style="text-align:center" type="text" data-ex-s="${sIdx}" data-ex-e="${eIdx}" data-ex-f="series" value="${esc(ex.series)}" /></td>
        <td style="width:80px"><input class="cell-input num" style="text-align:center" type="text" data-ex-s="${sIdx}" data-ex-e="${eIdx}" data-ex-f="reps" value="${esc(ex.reps)}" /></td>
        <td style="width:86px"><input class="cell-input" type="text" data-ex-s="${sIdx}" data-ex-e="${eIdx}" data-ex-f="carga" value="${esc(ex.carga)}" placeholder="RIR/kg" /></td>
        <td style="width:70px"><input class="cell-input" type="text" data-ex-s="${sIdx}" data-ex-e="${eIdx}" data-ex-f="descanso" value="${esc(ex.descanso)}" /></td>
        <td style="min-width:130px"><input class="cell-input" type="text" data-ex-s="${sIdx}" data-ex-e="${eIdx}" data-ex-f="notas" value="${esc(ex.notas)}" placeholder="Técnica…" /></td>
        <td class="cell-pad" style="white-space:nowrap">
          <button type="button" class="btn btn-sm" data-ex-swap="${sIdx}:${eIdx}" title="Intercambiar ejercicio equivalente">⇄</button>
          <a href="${esc(ex.videoUrl || ytSearchUrl(ex.nombre))}" target="_blank" rel="noopener" class="video-link" title="Ver técnica en YouTube">▶ Video</a>
          <button type="button" class="btn btn-sm btn-danger" data-ex-del="${sIdx}:${eIdx}" aria-label="Quitar">×</button>
        </td>
      </tr>`).join('');

    const sesTheme = sIdx % 2 === 0 ? 'theme-teal' : 'theme-olive';
    return `
      <div class="session-card ${sesTheme}">
        <div class="session-header">
          <input class="session-day-input" type="text" data-ses-f="dia" data-ses-i="${sIdx}" value="${esc(ses.dia)}" placeholder="Lunes" aria-label="Día" />
          <input class="session-name-input" type="text" data-ses-f="nombre" data-ses-i="${sIdx}" value="${esc(ses.nombre)}" placeholder="Nombre de la sesión" aria-label="Nombre de sesión" />
          <span class="badge badge-ok" id="ses-kcal-${sIdx}">~${fmtInt(mInfo.kcal)} kcal</span>
          <button type="button" class="btn btn-sm btn-danger" data-ses-del="${sIdx}">Eliminar día</button>
        </div>
        <div class="toolbar-strip">
          <div class="toolbar-field"><label>Actividad (METs):</label><select class="tb-select" data-ses-met="${sIdx}">${metOpts}</select></div>
          <div class="toolbar-field"><label>Minutos:</label><input class="tb-input short" type="text" inputmode="decimal" data-ses-f="duracionMin" data-ses-i="${sIdx}" value="${esc(ses.duracionMin)}" /></div>
          <div class="toolbar-field"><label>Lugar:</label><input class="tb-input" style="width:110px" type="text" data-ses-f="lugar" data-ses-i="${sIdx}" value="${esc(ses.lugar)}" /></div>
          <button type="button" class="btn btn-sm btn-soft" data-ex-add="${sIdx}">+ Ejercicio</button>
        </div>
        <div class="sheet-scroll">
          <table class="grid-table freeze-first">
            <thead><tr><th>Ejercicio</th><th>Grupo</th><th class="center">Series</th><th class="center">Reps</th><th>Carga</th><th>Desc.</th><th>Notas</th><th>Acciones</th></tr></thead>
            <tbody>${exRows || `<tr><td colspan="8" class="cell-pad" style="color:var(--muted)">Sin ejercicios. Pulsa “+ Ejercicio”.</td></tr>`}</tbody>
          </table>
        </div>
        <div class="kv-grid">
          <div class="kv-cell span-2"><label class="kv-label">Calentamiento</label><input class="cell-input" type="text" data-ses-f="calentamiento" data-ses-i="${sIdx}" value="${esc(ses.calentamiento)}" /></div>
          <div class="kv-cell span-2"><label class="kv-label">Vuelta a la calma / enfriamiento</label><input class="cell-input" type="text" data-ses-f="enfriamiento" data-ses-i="${sIdx}" value="${esc(ses.enfriamiento)}" /></div>
        </div>
      </div>`;
  }).join('');
}

/* ── SHARED BUILDERS & COMPUTED SYNC ── */
function renderBioTable(px) {
  const body = document.getElementById('bio-body');
  if (!px.bio || !px.bio.length) {
    body.innerHTML = `<tr><td colspan="5" class="cell-pad" style="text-align:center;color:var(--muted)">Sin paraclínicos.</td></tr>`;
    return;
  }
  body.innerHTML = px.bio.map((b, i) => `
    <tr>
      <td><input class="cell-input" type="text" data-bio-f="nombre" data-bio-i="${i}" value="${esc(b.nombre)}" /></td>
      <td><input class="cell-input num" type="text" data-bio-f="valor" data-bio-i="${i}" value="${esc(b.valor)}" /></td>
      <td><input class="cell-input" type="text" data-bio-f="ref" data-bio-i="${i}" value="${esc(b.ref)}" /></td>
      <td><input class="cell-input" type="text" data-bio-f="interp" data-bio-i="${i}" value="${esc(b.interp)}" /></td>
      <td class="center"><button type="button" class="btn btn-sm btn-danger" data-bio-del="${i}">×</button></td>
    </tr>`).join('');
}

function renderR24SmaeGrid(px) {
  const onlyUsed = document.getElementById('toggle-r24-only-used').checked;
  const rows = SMAE_GROUPS.filter((g) => !onlyUsed || (px.r24.smae[g.id] && (parseNum(px.r24.smae[g.id].eq) > 0 || px.r24.smae[g.id].notas)));
  const tbody = document.getElementById('r24-smae-body');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="cell-pad" style="text-align:center;color:var(--muted)">Sin equivalentes. Desmarca el filtro o suma un alimento.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((g) => {
    const entry = px.r24.smae[g.id] || { eq: 0, notas: '' };
    const eq = parseNum(entry.eq);
    return `<tr>
      <td>${esc(g.name)}<div style="font-size:10.5px;font-weight:400;color:var(--muted)">${g.kcal} kcal · ${g.p}P ${g.l}L ${g.hc}HC</div></td>
      <td><input class="cell-input" type="text" data-r24-nota="${g.id}" value="${esc(entry.notas || '')}" /></td>
      <td><input class="cell-input num" type="text" inputmode="decimal" data-r24-eq="${g.id}" value="${eq ? eq : ''}" placeholder="0" /></td>
      <td class="cell-fx num" data-r24-out="${g.id}-kcal">${fmt(eq * g.kcal, 1)}</td>
      <td class="cell-fx num" data-r24-out="${g.id}-p">${fmt(eq * g.p, 1)}</td>
      <td class="cell-fx num" data-r24-out="${g.id}-l">${fmt(eq * g.l, 1)}</td>
      <td class="cell-fx num" data-r24-out="${g.id}-hc">${fmt(eq * g.hc, 1)}</td>
    </tr>`;
  }).join('');
}

function renderDistSmaeGrid(px) {
  const onlyUsed = document.getElementById('toggle-dist-only-used').checked;
  const rows = SMAE_GROUPS.filter((g) => !onlyUsed || ((px.req.distSmae && px.req.distSmae[g.id]) || []).some((v) => parseNum(v) > 0));
  const tbody = document.getElementById('dist-smae-body');
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="11" class="cell-pad" style="text-align:center;color:var(--muted)">Sin equivalentes. Usa “Auto-cuadrar equivalentes SMAE” o desmarca el filtro.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows.map((g) => {
    const arr = (px.req.distSmae && px.req.distSmae[g.id]) || [0, 0, 0, 0, 0];
    return `<tr>
      <td>${esc(g.name)}</td>
      <td class="cell-fx num" data-dist-out="${g.id}-eq">0</td>
      ${[0, 1, 2, 3, 4].map((i) => `<td><input class="cell-input num" type="text" inputmode="decimal" data-dist-g="${g.id}" data-dist-t="${i}" value="${parseNum(arr[i]) ? parseNum(arr[i]) : ''}" placeholder="0" /></td>`).join('')}
      <td class="cell-fx num" data-dist-out="${g.id}-kcal">0</td>
      <td class="cell-fx num" data-dist-out="${g.id}-p">0.0</td>
      <td class="cell-fx num" data-dist-out="${g.id}-l">0.0</td>
      <td class="cell-fx num" data-dist-out="${g.id}-hc">0.0</td>
    </tr>`;
  }).join('');
}

function renderPesList(px) {
  const container = document.getElementById('pes-container');
  if (!px.pes || !px.pes.length) {
    container.innerHTML = `<p style="color:var(--muted);margin:0">Sin diagnósticos PES.</p>`;
    return;
  }
  container.innerHTML = px.pes.map((item, i) => `
    <div class="pes-item">
      <div class="pes-item-head">
        <strong style="font-size:13px">PES ${i + 1}</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <select class="tb-select" data-pes-preset="${i}"><option value="">Elegir problema NCPT…</option>${NCPT_PRESETS.map((np) => `<option value="${esc(np)}">${esc(np)}</option>`).join('')}</select>
          <button type="button" class="btn btn-sm btn-danger" data-pes-del="${i}">Quitar</button>
        </div>
      </div>
      <div class="pes-fields-grid">
        <div class="kv-cell"><label class="kv-label">P — Problema</label><textarea class="modern-textarea" style="min-height:66px" data-pes-f="p" data-pes-i="${i}">${esc(item.p)}</textarea></div>
        <div class="kv-cell"><label class="kv-label">E — Etiología</label><textarea class="modern-textarea" style="min-height:66px" data-pes-f="e" data-pes-i="${i}">${esc(item.e)}</textarea></div>
        <div class="kv-cell"><label class="kv-label">S — Signos / Síntomas</label><textarea class="modern-textarea" style="min-height:66px" data-pes-f="s" data-pes-i="${i}">${esc(item.s)}</textarea></div>
      </div>
      <div class="pes-preview" id="pes-preview-${i}"><strong>Enunciado:</strong> ${esc((item.p || item.e || item.s) ? `${item.p || '[P]'} relacionado con ${item.e || '[E]'}, evidenciado por ${item.s || '[S]'}.` : 'Completa P, E y S.')}</div>
    </div>`).join('');
}

function renderRecsTable(px) {
  const body = document.getElementById('recs-body');
  const recs = px.plan.recomendaciones || [];
  body.innerHTML = recs.length ? recs.map((r, i) => `
    <tr>
      <td class="cell-fx center">${i + 1}</td>
      <td><input class="cell-input" type="text" data-rec-f="titulo" data-rec-i="${i}" value="${esc(r.titulo)}" /></td>
      <td><textarea class="cell-textarea" style="min-height:40px" data-rec-f="texto" data-rec-i="${i}">${esc(r.texto)}</textarea></td>
      <td class="center"><button type="button" class="btn btn-sm btn-danger" data-rec-del="${i}">×</button></td>
    </tr>`).join('') : `<tr><td colspan="4" class="cell-pad" style="text-align:center;color:var(--muted)">Sin recomendaciones.</td></tr>`;
}

function renderDayTabs() {
  let html = `<button type="button" class="day-btn" data-day-tab="all" aria-pressed="${activeMenuDay === 'all'}">7 días</button>`;
  DAY_LABELS.forEach((d, i) => { html += `<button type="button" class="day-btn" data-day-tab="${i}" aria-pressed="${activeMenuDay === i}">D${i + 1} ${d.slice(0, 3)}</button>`; });
  document.getElementById('day-tabs').innerHTML = html;
}

function renderMenuDays(px) {
  const c = computeAll(px);
  const indices = activeMenuDay === 'all' ? [0, 1, 2, 3, 4, 5, 6] : [Number(activeMenuDay)];
  document.getElementById('menu-days-container').innerHTML = indices.map((dIdx) => {
    const day = (px.plan.dias && px.plan.dias[dIdx]) || { dia: DAY_LABELS[dIdx], titulo: '', comidas: [] };
    const cards = MEAL_NAMES.map((mName, mIdx) => {
      const tInfo = c.tiempos[mIdx];
      const kDist = c.mealKcal[mIdx] || 0;
      const cell = (day.comidas && day.comidas[mIdx]) || { platillo: '', preparacion: '' };
      if (!(tInfo.pct > 0 || kDist > 0 || (cell.platillo && cell.platillo.trim()))) return '';
      return `
        <div class="menu-meal-card">
          <div class="menu-meal-head">
            <div class="meal-log-title">
              <span class="meal-icon-tile ${mealTileClass(mIdx)}" aria-hidden="true">
                <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
              </span>
              <span>${esc(mName)}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              ${tInfo.hora ? `<span class="badge badge-neutral">${esc(tInfo.hora)}</span>` : ''}
              ${kDist > 0 ? `<span class="badge badge-ok">${fmt(kDist, 0)} kcal</span>` : ''}
            </div>
          </div>
          <div class="menu-meal-fields">
            <div class="kv-cell"><label class="kv-label">Platillo e ingredientes</label><textarea class="modern-textarea" style="min-height:66px" data-menu-d="${dIdx}" data-menu-m="${mIdx}" data-menu-f="platillo">${esc(cell.platillo)}</textarea></div>
            <div class="kv-cell"><label class="kv-label">Preparación</label><textarea class="modern-textarea" style="min-height:66px" data-menu-d="${dIdx}" data-menu-m="${mIdx}" data-menu-f="preparacion">${esc(cell.preparacion)}</textarea></div>
          </div>
        </div>`;
    }).join('');
    return `<div class="menu-day-box">
      <div class="menu-day-bar"><strong>Día ${dIdx + 1} · ${esc(day.dia || DAY_LABELS[dIdx])}</strong><input type="text" data-menu-title="${dIdx}" value="${esc(day.titulo)}" placeholder="Temática del día" /></div>
      <div class="menu-meal-list">${cards || `<p style="color:var(--muted);margin:4px">Sin tiempos activos.</p>`}</div>
    </div>`;
  }).join('');
}

function renderDietaHabitualList(px) {
  if (!Array.isArray(px.dietaHabitual) || !px.dietaHabitual.length) {
    px.dietaHabitual = MEAL_NAMES.map((n) => ({ nombre: n, hora: '', texto: '' }));
  }
  const total = px.dietaHabitual.length;
  document.getElementById('dieta-habitual-body').innerHTML = px.dietaHabitual.map((r, i) => {
    const n = (r && r.nombre !== undefined) ? r.nombre : (MEAL_NAMES[i] || `Comida ${i + 1}`);
    const lbl = n || `Comida ${i + 1}`;
    return `<div class="meal-log-card">
      <div class="meal-log-meta">
        <div class="meal-log-head-row">
          <span class="meal-icon-tile ${mealTileClass(i)}" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          </span>
          <input class="meal-name-input" type="text" list="meal-name-presets" data-dh-nombre="${i}" value="${esc(n)}" placeholder="Comida ${i + 1}" aria-label="Nombre de comida habitual ${i + 1}" />
          <button type="button" class="meal-del-btn" data-dh-del="${i}" title="${total > 1 ? 'Quitar comida' : 'Limpiar comida'}" aria-label="${total > 1 ? 'Quitar ' + esc(lbl) : 'Limpiar ' + esc(lbl)}">×</button>
        </div>
        <input class="modern-input" style="min-height:36px;padding:6px 10px" type="text" data-dh-hora="${i}" value="${esc((r && r.hora) || '')}" placeholder="Horario (ej. 08:30)" aria-label="Hora de ${esc(lbl)}" />
      </div>
      <textarea class="modern-textarea" style="min-height:62px" data-dh-texto="${i}" placeholder="Alimentos habituales en ${esc(lbl.toLowerCase())}…">${esc((r && r.texto) || '')}</textarea>
    </div>`;
  }).join('');
}

function syncR24MealSelect(px) {
  const sel = document.getElementById('add-tiempo');
  if (!sel) return;
  const prev = sel.value;
  const meals = (px && px.r24 && Array.isArray(px.r24.comidas) && px.r24.comidas.length)
    ? px.r24.comidas
    : MEAL_NAMES.map((n) => ({ nombre: n }));
  sel.innerHTML = meals.map((m, i) => {
    const lbl = (m && m.nombre && m.nombre.trim()) || `Comida ${i + 1}`;
    return `<option value="${i}">${esc(lbl)}</option>`;
  }).join('');
  if (prev !== '' && Number(prev) >= 0 && Number(prev) < meals.length) {
    sel.value = prev;
  }
}

function renderR24MealsList(px) {
  if (!px.r24 || typeof px.r24 !== 'object') px.r24 = { comidas: [], smae: {}, diagnostico: '' };
  if (!Array.isArray(px.r24.comidas) || !px.r24.comidas.length) {
    px.r24.comidas = MEAL_NAMES.map((n) => ({ nombre: n, hora: '', texto: '' }));
  }
  const total = px.r24.comidas.length;
  document.getElementById('r24-qual-body').innerHTML = px.r24.comidas.map((r, i) => {
    const n = (r && r.nombre !== undefined) ? r.nombre : (MEAL_NAMES[i] || `Comida ${i + 1}`);
    const lbl = n || `Comida ${i + 1}`;
    return `<div class="meal-log-card">
      <div class="meal-log-meta">
        <div class="meal-log-head-row">
          <span class="meal-icon-tile ${mealTileClass(i)}" aria-hidden="true">
            <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
          </span>
          <input class="meal-name-input" type="text" list="meal-name-presets" data-r24q-nombre="${i}" value="${esc(n)}" placeholder="Comida ${i + 1}" aria-label="Nombre de comida R24 ${i + 1}" />
          <button type="button" class="meal-del-btn" data-r24q-del="${i}" title="${total > 1 ? 'Quitar comida' : 'Limpiar comida'}" aria-label="${total > 1 ? 'Quitar ' + esc(lbl) : 'Limpiar ' + esc(lbl)}">×</button>
        </div>
        <input class="modern-input" style="min-height:36px;padding:6px 10px" type="text" data-r24q-hora="${i}" value="${esc((r && r.hora) || '')}" placeholder="Horario" aria-label="Hora R24 de ${esc(lbl)}" />
      </div>
      <textarea class="modern-textarea" style="min-height:62px" data-r24q-texto="${i}" placeholder="Alimentos y porciones consumidas en ${esc(lbl.toLowerCase())}…">${esc((r && r.texto) || '')}</textarea>
    </div>`;
  }).join('');
  syncR24MealSelect(px);
}

function renderStaticBuilders(px) {
  document.getElementById('clinical-signs-body').innerHTML = CLINICAL_REGIONS.map((r) => {
    const checked = (px.signos && px.signos[r.key]) || [];
    const chips = r.signs.map((s) => `<label class="sign-chip"><input type="checkbox" data-sign-region="${r.key}" data-sign-label="${esc(s)}" ${checked.includes(s) ? 'checked' : ''} /><span>${esc(s)}</span></label>`).join('');
    return `<div class="region-card">
      <div class="region-card-head">${esc(r.label)}</div>
      <div class="signs-wrap">${chips}</div>
      <input class="modern-input" style="min-height:36px;padding:7px 10px" type="text" data-sign-note="${r.key}" value="${esc((px.signosNotas && px.signosNotas[r.key]) || '')}" placeholder="Notas de ${esc(r.label.toLowerCase())}…" />
    </div>`;
  }).join('');

  renderBioTable(px);

  const mealPresetsDl = document.getElementById('meal-name-presets');
  if (mealPresetsDl && !mealPresetsDl.children.length && typeof MEAL_NAME_PRESETS !== 'undefined') {
    mealPresetsDl.innerHTML = MEAL_NAME_PRESETS.map((m) => `<option value="${esc(m)}"></option>`).join('');
  }

  renderDietaHabitualList(px);

  document.getElementById('frecuencia-body').innerHTML = FREQ_GROUPS.map((g, i) => {
    const r = (px.frecuencia && px.frecuencia[i]) || { grupo: g, tipo: '', dias: '' };
    return `<tr><td class="cell-lbl">${esc(r.grupo || g)}</td><td><input class="cell-input" type="text" data-freq-tipo="${i}" value="${esc(r.tipo)}" /></td><td><input class="cell-input num" type="text" inputmode="decimal" data-freq-dias="${i}" value="${esc(r.dias)}" /></td></tr>`;
  }).join('');

  renderR24MealsList(px);

  const grpSel = document.getElementById('add-grupo');
  if (!grpSel.options.length) grpSel.innerHTML = SMAE_GROUPS.map((g) => `<option value="${g.id}">${esc(g.name)} (${g.kcal} kcal)</option>`).join('');
  const dl = document.getElementById('smae-food-list');
  if (!dl.children.length) dl.innerHTML = QUICK_FOODS.map((f) => `<option value="${esc(f.label)}"></option>`).join('');

  renderDietTemplates();
  renderRecipes();
  renderSupplements(px);
  renderPesList(px);
  renderRecsTable(px);
  renderDayTabs();
  renderMenuDays(px);
  renderWorkoutTemplates();
}

function updateComputedOutputs(px) {
  const c = computeAll(px);

  document.getElementById('hcn-subtitle').textContent = `${px.id.folio || 'Sin folio'} · ${px.id.fecha || todayISO()}`;
  document.getElementById('hcn-quick-summary').innerHTML = `<span class="kpi-pill">IMC <strong>${c.imc ? fmt(c.imc, 1) : '—'}</strong></span><span class="kpi-pill">ICC <strong>${c.icc ? fmt(c.icc, 2) : '—'}</strong></span><span class="kpi-pill">GET <strong>${c.vetPrescrito ? fmtInt(c.vetPrescrito) + ' kcal' : '—'}</strong></span>`;
  document.getElementById('r24-header-kpi').innerHTML = `<span class="kpi-pill">R24 <strong>${fmtInt(c.r24KcalSmae)} kcal</strong></span><span class="kpi-pill">Meta <strong>${c.vetPrescrito ? fmtInt(c.vetPrescrito) + ' kcal' : '—'}</strong></span>`;

  renderOnyxProfileAndOverview(px, c);

  // ABCD gathered-data summary strip in SOAP tab
  const soapAbcd = document.getElementById('soap-abcd-summary');
  if (soapAbcd) {
    const aParts = [];
    if (c.peso) aParts.push(`${fmt(c.peso, 1)} kg`);
    if (c.imc) aParts.push(`IMC ${fmt(c.imc, 1)} (${c.imcCat})`);
    if (c.fatPct > 0) aParts.push(`${fmt(c.fatPct, 1)}% grasa`);
    const bioFilled = (px.bio || []).filter((b) => b && b.valor && String(b.valor).trim());
    const bTxt = bioFilled.length
      ? bioFilled.slice(0, 3).map((b) => `${b.nombre}: ${b.valor}`).join(' · ') + (bioFilled.length > 3 ? ` (+${bioFilled.length - 3})` : '')
      : 'Sin laboratorios';
    const sigCount = CLINICAL_REGIONS.reduce((acc, r) => acc + (((px.signos && px.signos[r.key]) || []).length), 0);
    const vitTxt = [px.vitales && px.vitales.ta && `T/A ${px.vitales.ta}`, px.vitales && px.vitales.fc && `FC ${px.vitales.fc}`].filter(Boolean).join(' · ');
    const cTxt = [sigCount ? `${sigCount} signo(s) clínico(s)` : 'Sin signos positivos', vitTxt].filter(Boolean).join(' · ');
    const dhCount = (px.dietaHabitual || []).filter((m) => m && m.texto && m.texto.trim()).length;
    const dhTotal = (px.dietaHabitual || []).length;
    const r24Count = (px.r24 && px.r24.comidas || []).filter((m) => m && m.texto && m.texto.trim()).length;
    const dTxt = `Hab: ${dhCount}/${dhTotal} comidas · R24: ${c.r24KcalSmae > 0 ? fmtInt(c.r24KcalSmae) + ' kcal' : (r24Count + ' comidas')}`;
    soapAbcd.innerHTML = `
      <div class="summary-tile"><span>A · Antropometría</span><strong>${esc(aParts.join(' · ') || 'Pendiente de captura')}</strong></div>
      <div class="summary-tile"><span>B · Bioquímicos</span><strong>${esc(bTxt)}</strong></div>
      <div class="summary-tile"><span>C · Clínicos y vitales</span><strong>${esc(cTxt)}</strong></div>
      <div class="summary-tile"><span>D · Dieta habitual y R24</span><strong>${esc(dTxt)}</strong></div>`;
  }

  // Sync sidebar quick facts
  const sideBody = document.getElementById('side-fact-body');
  if (sideBody) {
    const parts = [];
    if (c.imc) parts.push(`IMC ${fmt(c.imc, 1)}`);
    if (c.fatPct > 0) parts.push(`${fmt(c.fatPct, 1)}% grasa`);
    sideBody.textContent = parts.length ? parts.join(' · ') : 'Capturar medidas';
  }
  const sideKcal = document.getElementById('side-fact-kcal');
  if (sideKcal) sideKcal.textContent = c.vetPrescrito ? `${fmtInt(c.vetPrescrito)} kcal/día` : 'Calcular GET';
  const sideGoal = document.getElementById('side-fact-goal');
  if (sideGoal) sideGoal.textContent = (px.id && px.id.objetivoTag) || 'General';
  const folio = document.getElementById('sidebar-folio');
  if (folio) folio.textContent = (px.id && px.id.folio && px.id.folio.trim()) || 'HCN';

  // Sync interactive ISAK body map pins & mini stats
  document.querySelectorAll('[data-body-pin]').forEach((pin) => {
    const key = pin.dataset.bodyPin;
    pin.classList.toggle('is-filled', parseNum(px.antro && px.antro[key]) > 0);
  });
  const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setTxt('bmap-peso', c.peso > 0 ? `${fmt(c.peso, 1)} kg` : '—');
  setTxt('bmap-imc', c.imc > 0 ? fmt(c.imc, 1) : '—');
  setTxt('bmap-fat', c.fatPct > 0 ? `${fmt(c.fatPct, 1)}%` : '—');
  setTxt('bmap-mlg', c.masaLibreGrasa > 0 ? `${fmt(c.masaLibreGrasa, 1)} kg` : '—');

  document.getElementById('row-grasa-manual').style.display = px.antro.formulaGrasa === 'manual' ? '' : 'none';
  const isSuma = (px.req.metodo || 'suma') === 'suma';
  document.getElementById('wrap-af-pct').style.display = isSuma ? '' : 'none';
  document.getElementById('wrap-fa').style.display = isSuma ? 'none' : '';
  document.getElementById('wrap-fe').style.display = isSuma ? 'none' : '';

  document.getElementById('fx-imc').innerHTML = c.imc ? `<strong>${fmt(c.imc, 1)}</strong> <span class="badge ${c.imc >= 18.5 && c.imc < 25 ? 'badge-ok' : (c.imc < 30 ? 'badge-warn' : 'badge-high')}">${esc(c.imcCat)}</span>` : '—';
  document.getElementById('fx-pct-ph').innerHTML = c.pctPesoHab ? `<strong>${fmt(c.pctPesoHab, 1)}%</strong>` : '—';
  document.getElementById('fx-pi-pa').innerHTML = c.pesoIdeal ? `Ideal <strong>${fmt(c.pesoIdeal, 1)} kg</strong> · Ajust. ${fmt(c.pesoAjustado, 1)} kg` : '—';
  document.getElementById('fx-icc').innerHTML = c.icc ? `<strong>${fmt(c.icc, 2)}</strong> · ${esc(c.iccCat)}` : '—';
  document.getElementById('fx-ice').innerHTML = c.ice ? `<strong>${fmt(c.ice, 2)}</strong> · ${esc(c.iceCat)}` : '—';
  document.getElementById('fx-complexion').innerHTML = c.rComp ? `<strong>${fmt(c.rComp, 2)}</strong> (${esc(c.compCat)})` : '—';
  document.getElementById('fx-sum-pliegues').innerHTML = c.foldsCount > 0 ? `${c.sum2 > 0 ? `Σ2 ${fmt(c.sum2, 1)} · ` : ''}Σ4C ${fmt(c.sum4Clin, 1)} · Σ4F ${fmt(c.sum4Faulk, 1)} · Σ6 ${fmt(c.sum6, 1)} · Σ8 ${fmt(c.sum8, 1)} mm` : '—';
  if (c.fatPct > 0) {
    const dcTxt = c.fatDc > 0 ? ` · Dc ${c.fatDc.toFixed(4)}` : '';
    const mName = c.fatMethodUsed ? `<div style="font-size:11.5px;color:var(--ink-secondary);margin-top:3px">${esc(c.fatMethodUsed)}${dcTxt}</div>` : '';
    const noteBadge = c.fatNote ? `<div class="fat-note-badge">${esc(c.fatNote)}</div>` : '';
    const massTxt = c.peso > 0 ? ` <span style="font-size:12px;color:var(--ink-secondary)">· MG ${fmt(c.masaGrasa, 1)} kg · MLG ${fmt(c.masaLibreGrasa, 1)} kg</span>` : '';
    document.getElementById('fx-composicion').innerHTML = `<strong>${fmt(c.fatPct, 1)}%</strong>${massTxt}${mName}${noteBadge}`;
  } else {
    document.getElementById('fx-composicion').innerHTML = '<span style="color:var(--ink-secondary);font-size:12.5px">Captura al menos 2 pliegues (ej. PCT + PCSE)</span>';
  }
  const cmpEl = document.getElementById('fx-fat-compare');
  if (cmpEl) {
    cmpEl.innerHTML = (c.fatCompare && c.fatCompare.length)
      ? `<div class="fat-compare-wrap">${c.fatCompare.map((m) => `<button type="button" class="fat-cmp-chip ${m.key === c.fatMethodKey ? 'active' : ''}" data-pick-fat="${esc(m.key)}">${esc(m.shortLabel)}: <strong>${fmt(m.pct, 1)}%</strong></button>`).join('')}</div>`
      : '<span style="color:var(--muted);font-size:11.5px">Comparativa automática al capturar ≥ 2 pliegues</span>';
  }

  // Charts
  renderHistoryTableAndCharts(px, c);

  // R24 outputs
  for (const r of c.r24Rows) {
    const kEl = document.querySelector(`[data-r24-out="${r.g.id}-kcal"]`); if (kEl) kEl.textContent = fmt(r.kcal, 1);
    const pEl = document.querySelector(`[data-r24-out="${r.g.id}-p"]`); if (pEl) pEl.textContent = fmt(r.p, 1);
    const lEl = document.querySelector(`[data-r24-out="${r.g.id}-l"]`); if (lEl) lEl.textContent = fmt(r.l, 1);
    const hEl = document.querySelector(`[data-r24-out="${r.g.id}-hc"]`); if (hEl) hEl.textContent = fmt(r.hc, 1);
  }
  document.getElementById('r24-smae-foot').innerHTML = `<tr class="row-total"><td>Total actual</td><td>${fmtInt(c.r24KcalSmae)} kcal (SMAE)</td><td class="num">${fmtEq(c.r24Eq)}</td><td class="num">${fmt(c.r24KcalSmae, 1)}</td><td class="num">${fmt(c.r24P, 1)}</td><td class="num">${fmt(c.r24L, 1)}</td><td class="num">${fmt(c.r24HC, 1)}</td></tr>`;

  const adeqK = c.vetPrescrito > 0 ? (c.r24KcalSmae / c.vetPrescrito) * 100 : 0;
  const pctAct = (kc) => c.r24Kcal449 > 0 ? (kc / c.r24Kcal449) * 100 : 0;
  const gKg = (g) => c.peso > 0 ? fmt(g / c.peso, 2) : '—';
  document.getElementById('r24-summary-body').innerHTML = `
    <tr><td class="cell-lbl">Hidratos de carbono</td><td class="cell-fx num">${fmt(c.r24HC, 1)} g</td><td class="cell-fx num">${gKg(c.r24HC)}</td><td class="cell-fx num">${fmt(c.r24KcalHC, 1)}</td><td class="cell-fx num">${fmt(pctAct(c.r24KcalHC), 1)}%</td><td class="cell-fx num"><span class="badge ${adeqClass(c.metaHC ? (c.r24HC / c.metaHC) * 100 : 0)}">${c.metaHC ? fmt((c.r24HC / c.metaHC) * 100, 1) + '%' : '—'}</span></td></tr>
    <tr><td class="cell-lbl">Lípidos</td><td class="cell-fx num">${fmt(c.r24L, 1)} g</td><td class="cell-fx num">${gKg(c.r24L)}</td><td class="cell-fx num">${fmt(c.r24KcalL, 1)}</td><td class="cell-fx num">${fmt(pctAct(c.r24KcalL), 1)}%</td><td class="cell-fx num"><span class="badge ${adeqClass(c.metaL ? (c.r24L / c.metaL) * 100 : 0)}">${c.metaL ? fmt((c.r24L / c.metaL) * 100, 1) + '%' : '—'}</span></td></tr>
    <tr><td class="cell-lbl">Proteínas</td><td class="cell-fx num">${fmt(c.r24P, 1)} g</td><td class="cell-fx num">${gKg(c.r24P)}</td><td class="cell-fx num">${fmt(c.r24KcalP, 1)}</td><td class="cell-fx num">${fmt(pctAct(c.r24KcalP), 1)}%</td><td class="cell-fx num"><span class="badge ${adeqClass(c.metaP ? (c.r24P / c.metaP) * 100 : 0)}">${c.metaP ? fmt((c.r24P / c.metaP) * 100, 1) + '%' : '—'}</span></td></tr>
    <tr class="row-total"><td>Total R24</td><td class="num">${fmt(c.r24HC + c.r24L + c.r24P, 1)} g</td><td class="num">—</td><td class="num">${fmt(c.r24Kcal449, 1)}</td><td class="num">${c.r24Kcal449 ? '100%' : '—'}</td><td class="num"><span class="badge ${adeqClass(adeqK)}">${c.vetPrescrito ? fmt(adeqK, 1) + '%' : '—'}</span></td></tr>`;

  // Energy Table
  const entRow = c.sumarEntreno ? `<tr><td class="cell-lbl">Rutina (METs prom./día)</td><td class="cell-pad">${c.workoutMetrics.count} sesiones · ~${fmtInt(c.workoutMetrics.kcalWeek)} kcal/sem ÷ 7</td><td class="cell-fx num">+${fmt(c.entrenoKcalAdd, 1)} kcal</td></tr>` : '';
  const ajRow = c.ajusteKcal !== 0 ? `<tr><td class="cell-lbl">Ajuste calórico</td><td class="cell-pad">${c.ajusteKcal > 0 ? 'Superávit' : 'Déficit'}</td><td class="cell-fx num">${c.ajusteKcal > 0 ? '+' : ''}${fmt(c.ajusteKcal, 1)} kcal</td></tr>` : '';
  document.getElementById('energy-table-body').innerHTML = `
    <tr><td class="cell-lbl">GEB — ${esc(c.activeEq.label)}<div style="font-size:11px;font-weight:400;color:var(--muted)">${esc(c.wTag)} (${fmt(c.wCalc, 1)} kg)</div></td><td class="cell-pad tabular">${esc(c.activeEq.expr)}</td><td class="cell-fx num"><strong>${c.activeEq.geb ? fmt(c.activeEq.geb, 1) + ' kcal' : '—'}</strong></td></tr>
    <tr><td class="cell-lbl">ETA</td><td class="cell-pad">${fmt(c.etaPct, 0)}%</td><td class="cell-fx num">${c.activeEq.geb ? fmt(c.etaKcal, 1) + ' kcal' : '—'}</td></tr>
    <tr><td class="cell-lbl">${isSuma ? 'Actividad física (AF)' : 'FA × FE'}</td><td class="cell-pad">${isSuma ? fmt(c.afPct, 0) + '% del GEB' : `FA ${c.fa} × FE ${c.fe}`}</td><td class="cell-fx num">${c.activeEq.geb ? fmt(c.afKcal, 1) + ' kcal' : '—'}</td></tr>
    ${entRow}${ajRow}
    <tr class="row-total"><td>GET / Meta VET</td><td class="tabular">Calculado: ${c.getCalc ? fmt(c.getCalc, 1) + ' kcal' : '—'}</td><td class="num">${c.vetPrescrito ? fmtInt(c.vetPrescrito) + ' kcal/día' : '—'}</td></tr>`;

  document.getElementById('energy-compare-strip').innerHTML = Object.entries(c.eqMap).map(([k, it]) => `<button type="button" class="formula-chip ${k === c.activeEqKey ? 'active' : ''}" data-pick-eq="${k}">${esc(it.label.split(' (')[0])}: <strong>${it.geb ? fmtInt(it.geb) : '—'}</strong></button>`).join('');

  // Dietosintético
  const dBody = document.getElementById('dietosintetico-body');
  if (!dBody.children.length) {
    dBody.innerHTML = `
      <tr><td class="cell-lbl">Hidratos de carbono</td><td><input data-bind="req.pctHC" class="cell-input num" type="text" inputmode="decimal" /></td><td class="cell-fx num" id="ds-hc-kcal">—</td><td class="cell-fx num" id="ds-hc-g">—</td><td class="cell-fx num" id="ds-hc-gkg">—</td></tr>
      <tr><td class="cell-lbl">Lípidos</td><td><input data-bind="req.pctL" class="cell-input num" type="text" inputmode="decimal" /></td><td class="cell-fx num" id="ds-l-kcal">—</td><td class="cell-fx num" id="ds-l-g">—</td><td class="cell-fx num" id="ds-l-gkg">—</td></tr>
      <tr><td class="cell-lbl">Proteínas</td><td><input data-bind="req.pctP" class="cell-input num" type="text" inputmode="decimal" /></td><td class="cell-fx num" id="ds-p-kcal">—</td><td class="cell-fx num" id="ds-p-g">—</td><td class="cell-fx num" id="ds-p-gkg">—</td></tr>
      <tr class="row-total"><td>Total</td><td class="num" id="ds-sum-pct">100%</td><td class="num" id="ds-sum-kcal">—</td><td class="num" id="ds-sum-g">—</td><td class="num">—</td></tr>`;
    syncBoundInputs(px);
  }
  document.getElementById('ds-hc-kcal').textContent = `${fmt(c.metaKcalHC, 1)} kcal`;
  document.getElementById('ds-hc-g').textContent = `${fmt(c.metaHC, 1)} g`;
  document.getElementById('ds-hc-gkg').textContent = gKg(c.metaHC);
  document.getElementById('ds-l-kcal').textContent = `${fmt(c.metaKcalL, 1)} kcal`;
  document.getElementById('ds-l-g').textContent = `${fmt(c.metaL, 1)} g`;
  document.getElementById('ds-l-gkg').textContent = gKg(c.metaL);
  document.getElementById('ds-p-kcal').textContent = `${fmt(c.metaKcalP, 1)} kcal`;
  document.getElementById('ds-p-g').textContent = `${fmt(c.metaP, 1)} g`;
  document.getElementById('ds-p-gkg').textContent = gKg(c.metaP);
  document.getElementById('ds-sum-pct').innerHTML = `<span class="badge ${Math.abs(c.pctSum - 100) < 0.05 ? 'badge-ok' : 'badge-high'}">${fmt(c.pctSum, 0)}%</span>`;
  document.getElementById('ds-sum-kcal').textContent = `${fmt(c.vetPrescrito, 1)} kcal`;
  document.getElementById('ds-sum-g').textContent = `${fmt(c.metaHC + c.metaL + c.metaP, 1)} g`;

  // Tiempos
  const tBody = document.getElementById('tiempos-body');
  if (!tBody.children.length) {
    tBody.innerHTML = MEAL_NAMES.map((n, i) => `<tr><td>${esc(n)}</td><td><input class="cell-input" type="text" data-t-hora="${i}" /></td><td><input class="cell-input num" type="text" inputmode="decimal" data-t-pct="${i}" /></td><td class="cell-fx num" id="t-kcal-${i}">—</td><td class="cell-fx num" id="t-hc-${i}">—</td><td class="cell-fx num" id="t-p-${i}">—</td><td class="cell-fx num" id="t-l-${i}">—</td></tr>`).join('');
  }
  let tPctSum = 0;
  c.tiempos.forEach((t, i) => {
    tPctSum += t.pct;
    const hEl = document.querySelector(`[data-t-hora="${i}"]`); if (hEl && document.activeElement !== hEl) hEl.value = t.hora;
    const pEl = document.querySelector(`[data-t-pct="${i}"]`); if (pEl && document.activeElement !== pEl) pEl.value = t.pct;
    document.getElementById(`t-kcal-${i}`).textContent = t.pct > 0 ? fmt(t.kcal, 1) : '—';
    document.getElementById(`t-hc-${i}`).textContent = t.pct > 0 ? `${fmt(t.hc, 1)} g` : '—';
    document.getElementById(`t-p-${i}`).textContent = t.pct > 0 ? `${fmt(t.p, 1)} g` : '—';
    document.getElementById(`t-l-${i}`).textContent = t.pct > 0 ? `${fmt(t.l, 1)} g` : '—';
  });
  document.getElementById('tiempos-foot').innerHTML = `<tr class="row-total"><td>Total</td><td>—</td><td class="num"><span class="badge ${Math.abs(tPctSum - 100) < 0.05 ? 'badge-ok' : 'badge-high'}">${fmt(tPctSum, 0)}%</span></td><td class="num">${fmtInt(c.vetPrescrito)}</td><td class="num">${fmt(c.metaHC, 1)}</td><td class="num">${fmt(c.metaP, 1)}</td><td class="num">${fmt(c.metaL, 1)}</td></tr>`;

  // Distribución SMAE
  for (const r of c.distRows) {
    const eqEl = document.querySelector(`[data-dist-out="${r.g.id}-eq"]`); if (eqEl) eqEl.textContent = fmtEq(r.sumEq);
    const kEl = document.querySelector(`[data-dist-out="${r.g.id}-kcal"]`); if (kEl) kEl.textContent = fmtInt(r.kcal);
    const pEl = document.querySelector(`[data-dist-out="${r.g.id}-p"]`); if (pEl) pEl.textContent = fmt(r.p, 1);
    const lEl = document.querySelector(`[data-dist-out="${r.g.id}-l"]`); if (lEl) lEl.textContent = fmt(r.l, 1);
    const hEl = document.querySelector(`[data-dist-out="${r.g.id}-hc"]`); if (hEl) hEl.textContent = fmt(r.hc, 1);
  }
  const dAK = c.vetPrescrito ? (c.distTotalKcal / c.vetPrescrito) * 100 : 0;
  const dAP = c.metaP ? (c.distTotalP / c.metaP) * 100 : 0;
  const dAL = c.metaL ? (c.distTotalL / c.metaL) * 100 : 0;
  const dAH = c.metaHC ? (c.distTotalHC / c.metaHC) * 100 : 0;
  const mCells = [0, 1, 2, 3, 4].map((i) => `<td class="num">${c.mealKcal[i] > 0 ? `${fmt(c.mealKcal[i], 1)}<div style="font-size:10px;font-weight:400;color:var(--muted)">${fmt(c.distTotalKcal ? (c.mealKcal[i] / c.distTotalKcal) * 100 : 0, 1)}%</div>` : '—'}</td>`).join('');
  document.getElementById('dist-smae-foot').innerHTML = `
    <tr class="row-total"><td>Energía / total</td><td class="num">${fmtEq(c.distTotalEq)}</td>${mCells}<td class="num">${fmtInt(c.distTotalKcal)}</td><td class="num">${fmt(c.distTotalP, 1)}</td><td class="num">${fmt(c.distTotalL, 1)}</td><td class="num">${fmt(c.distTotalHC, 1)}</td></tr>
    <tr class="row-sub"><td colspan="7">% Adecuación vs meta (95–105% óptimo)</td><td class="num ${adeqTdClass(dAK, true)}">${c.vetPrescrito ? fmt(dAK, 1) + '%' : '—'}</td><td class="num ${adeqTdClass(dAP, true)}">${c.metaP ? fmt(dAP, 1) + '%' : '—'}</td><td class="num ${adeqTdClass(dAL, true)}">${c.metaL ? fmt(dAL, 1) + '%' : '—'}</td><td class="num ${adeqTdClass(dAH, true)}">${c.metaHC ? fmt(dAH, 1) + '%' : '—'}</td></tr>`;

  // Ficha del Plan
  document.getElementById('pf-nombre').textContent = px.id.nombre || '—';
  document.getElementById('pf-edad-sexo').textContent = `${px.id.edad ? px.id.edad + ' años' : '—'} | ${px.id.sexo === 'M' ? 'Masculino' : 'Femenino'}`;
  document.getElementById('pf-peso-talla').textContent = `${c.peso ? fmt(c.peso, 1) + ' kg' : '—'} / ${c.tallaCm ? fmt(c.tallaCm, 1) + ' cm' : '—'}`;
  document.getElementById('pf-indices').textContent = `IMC ${c.imc ? fmt(c.imc, 1) : '—'} · ICC ${c.icc ? fmt(c.icc, 2) : '—'}`;
  document.getElementById('pf-pliegues').textContent = `PCT ${c.pct || '—'} · PCSE ${c.pcse || '—'} mm`;
  document.getElementById('pf-af').textContent = px.ant.actividadFisica || '—';
  document.getElementById('pf-folio-fecha').textContent = `${px.id.folio || '—'} · ${px.id.fecha || '—'}`;
  document.getElementById('pf-energia').textContent = c.vetPrescrito ? `${fmtInt(c.vetPrescrito)} kcal/día` : '—';
  const actT = c.tiempos.filter((t) => t.pct > 0);
  document.getElementById('pf-tiempos').textContent = actT.length ? `${actT.length} tiempos: ${actT.map((t) => t.nombre).join(', ')}` : '—';
  document.getElementById('pf-macros').textContent = c.vetPrescrito ? `${fmt(c.pctHC, 0)}% HC (${fmt(c.metaHC, 1)}g) · ${fmt(c.pctL, 0)}% L (${fmt(c.metaL, 1)}g) · ${fmt(c.pctP, 0)}% P (${fmt(c.metaP, 1)}g)` : '—';

  // Live session kcal badges in Entreno
  c.workoutMetrics.detalle.forEach((d, idx) => {
    const el = document.getElementById(`ses-kcal-${idx}`);
    if (el) el.textContent = `~${fmtInt(d.kcal)} kcal`;
  });
  document.getElementById('workout-kpi-bar').innerHTML = `
    <span class="kpi-pill">Sesiones <strong>${c.workoutMetrics.count}/sem</strong></span>
    <span class="kpi-pill">Volumen <strong>${c.workoutMetrics.minWeek} min</strong></span>
    <span class="kpi-pill">Gasto <strong>~${fmtInt(c.workoutMetrics.kcalWeek)} kcal/sem</strong> (${fmtInt(c.workoutMetrics.kcalDayAvg)}/día)</span>`;
}

function renderEverything() {
  const px = currentPx();
  updatePatientPill();
  updateStorageNote();
  renderHome();
  renderStaticBuilders(px);
  syncBoundInputs(px);
  renderR24SmaeGrid(px);
  renderDistSmaeGrid(px);
  document.getElementById('dietosintetico-body').innerHTML = '';
  document.getElementById('tiempos-body').innerHTML = '';
  const c = computeAll(px);
  renderWorkoutSessions(px, c);
  updateComputedOutputs(px);
  applySheetVisibility(false);
}

function applySheetVisibility(animate = true) {
  ['inicio', 'hcn', 'soap', 'r24', 'menu', 'entreno'].forEach((s) => {
    const el = document.getElementById(`sheet-${s}`);
    if (!el) return;
    const show = s === activeSheet;
    el.classList.toggle('hidden-sheet', !show);
    if (show && animate) { el.classList.remove('panel-animate'); void el.offsetWidth; el.classList.add('panel-animate'); }
  });
  document.querySelectorAll('.nav-item').forEach((tab) => {
    tab.setAttribute('aria-selected', String(tab.dataset.sheet === activeSheet));
  });
  if (activeSheet === 'inicio') renderHome();
}

/* ── Dialogs & CRUD ── */
function renderPxDirectory(filter = '') {
  const q = filter.trim().toLowerCase();
  const list = appState.patients.filter((p) => !q || `${p.id.nombre} ${p.id.folio} ${p.ant.dxMedico}`.toLowerCase().includes(q));
  document.getElementById('px-directory-list').innerHTML = list.length ? list.map((p) => {
    const act = p.idKey === appState.activeId;
    return `<div class="px-card ${act ? 'is-active' : ''}" style="margin-bottom:8px">
      <div class="px-card-top">
        <div><div class="px-card-name">${esc(p.id.nombre || 'Paciente sin nombre')}</div><div class="px-card-meta">${esc(p.id.folio || 'Sin folio')} · ${p.id.edad ? p.id.edad + 'a' : '—'} · ${esc(p.id.fecha || '')}</div></div>
        ${act ? '<span class="badge badge-ok">Activo</span>' : ''}
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn btn-sm btn-accent" data-dir-open="${esc(p.idKey)}">Abrir</button>
        <button type="button" class="btn btn-sm" data-dir-dup="${esc(p.idKey)}">Duplicar</button>
        <button type="button" class="btn btn-sm btn-danger" data-dir-del="${esc(p.idKey)}">Borrar</button>
      </div>
    </div>`;
  }).join('') : `<p style="color:var(--muted);text-align:center">Sin resultados.</p>`;
}

function addNewPatient() {
  const p = createBlankPatient();
  appState.patients.unshift(p);
  appState.activeId = p.idKey;
  activeSheet = 'hcn';
  persistNow();
  const dlg = document.getElementById('px-dialog'); if (dlg.open) dlg.close();
  runTransition(() => { renderEverything(); window.scrollTo({ top: 0, behavior: 'instant' }); });
  setTimeout(() => document.getElementById('id-nombre').focus(), 250);
  showToast('Nuevo expediente creado');
}

function duplicatePatient(idKey) {
  const src = appState.patients.find((p) => p.idKey === idKey) || currentPx();
  const copy = normalizePatient(JSON.parse(JSON.stringify(src)));
  copy.idKey = uid('px');
  copy.id.fecha = todayISO();
  copy.id.nombre = `${src.id.nombre || 'Paciente'} (Subsecuente)`;
  appState.patients.unshift(copy);
  appState.activeId = copy.idKey;
  persistNow(); renderEverything();
  renderPxDirectory(document.getElementById('px-search').value);
  showToast('Expediente duplicado');
}

function deletePatient(idKey) {
  const target = appState.patients.find((p) => p.idKey === idKey);
  if (!target || !confirm(`¿Eliminar "${target.id.nombre || 'este expediente'}"?`)) return;
  appState.patients = appState.patients.filter((p) => p.idKey !== idKey);
  if (!appState.patients.length) appState.patients.push(createBlankPatient());
  if (appState.activeId === idKey) appState.activeId = appState.patients[0].idKey;
  persistNow(); renderEverything();
  renderPxDirectory(document.getElementById('px-search').value);
  showToast('Expediente eliminado');
}

function openExportDialog(mode) {
  if (mode) exportMode = mode;
  document.querySelectorAll('[data-exp-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.expMode === exportMode)));
  document.getElementById('btn-do-share-docx').style.display = canShareFiles() ? '' : 'none';
  const inIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
  document.getElementById('iframe-download-tip').style.display = inIframe ? 'block' : 'none';
  document.getElementById('export-dialog').showModal();
}


/* ── Asistente NutriIA UI Controller ── */
let aiBooted = false;

function formatAiText(raw) {
  return esc(String(raw || ''))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/_(.+?)_/g, '<em>$1</em>');
}

function navigateToSheet(sheet, secSelector) {
  const aiDlg = document.getElementById('ai-dialog');
  if (aiDlg && aiDlg.open) aiDlg.close();
  activeSheet = sheet || 'inicio';
  runTransition(() => {
    applySheetVisibility(true);
    if (secSelector) {
      setTimeout(() => {
        const target = document.querySelector(secSelector);
        if (target) {
          if (target.tagName === 'DETAILS') target.open = true;
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 90);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  });
}

function renderAiWorkflowStrip() {
  const wrap = document.getElementById('ai-workflow-strip');
  if (!wrap || typeof getNutriIaWorkflowStatus !== 'function') return;
  const px = currentPx();
  const c = computeAll(px);
  const steps = getNutriIaWorkflowStatus(px, c);
  wrap.innerHTML = steps.map((st) =>
    `<button type="button" class="ai-step-pill ${st.ok ? 'done' : ''}" data-ai-goto="${esc(st.goto)}" data-ai-sec="${esc(st.sec || '')}">${st.ok ? '✓' : '○'} ${esc(st.label)}</button>`
  ).join('');
}

function updateAiModeBadge() {
  const badge = document.getElementById('ai-mode-badge');
  const sub = document.getElementById('ai-mode-sub');
  const online = typeof hasNutriIaGeminiKey === 'function' && hasNutriIaGeminiKey();
  if (badge) {
    badge.textContent = online ? '✦ Gemini activo' : 'Modo local';
    badge.classList.toggle('online', online);
  }
  if (sub) {
    sub.textContent = online
      ? 'Chat conectado a Gemini (datos anonimizados) + acciones rápidas locales'
      : 'Copiloto local de consulta, pliegues, SMAE e interfaz';
  }
}

function appendAiMessage(role, text, buttons = [], sourceLabel = '') {
  const box = document.getElementById('ai-messages');
  if (!box) return null;
  const div = document.createElement('div');
  div.className = `ai-msg ${role}`;
  let html = formatAiText(text);
  if (sourceLabel) {
    html += `<span class="ai-msg-source">${esc(sourceLabel)}</span>`;
  }
  if (role.startsWith('bot') && Array.isArray(buttons) && buttons.length) {
    html += `<div class="ai-msg-actions">${buttons.map((b) => {
      if (b.goto) return `<button type="button" class="btn btn-sm btn-soft" data-ai-goto="${esc(b.goto)}" data-ai-sec="${esc(b.sec || '')}">${esc(b.label)}</button>`;
      if (b.action) return `<button type="button" class="btn btn-sm btn-accent" data-ai-action="${esc(b.action)}">${esc(b.label)}</button>`;
      return '';
    }).join('')}</div>`;
  }
  div.innerHTML = html;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}

function openAiDialog() {
  const dlg = document.getElementById('ai-dialog');
  if (!dlg) return;
  renderAiWorkflowStrip();
  updateAiModeBadge();
  const keyInput = document.getElementById('ai-gemini-key');
  if (keyInput) {
    try { keyInput.value = getNutriIaGeminiKey(); } catch {}
  }
  if (!aiBooted) {
    aiBooted = true;
    const px = currentPx();
    const online = typeof hasNutriIaGeminiKey === 'function' && hasNutriIaGeminiKey();
    appendAiMessage(
      'bot',
      online
        ? `¡Qué onda, bro! Soy **NutriIA** con **Gemini activo**.\nEstoy viendo a **${(px && px.id && px.id.nombre) || 'tu paciente'}** (envío solo datos anonimizados). Pregúntame lo que necesites o dicta datos directo:\n_"peso 80, talla 175, edad 24, hombre, pct 15, pcse 18"_`
        : `¡Qué onda, bro! Soy **NutriIA**, tu copiloto clínico.\nEstoy viendo a **${(px && px.id && px.id.nombre) || 'tu paciente'}**. Puedes usar los botones rápidos de arriba o escribirme/dictarme datos directo:\n_"peso 80, talla 175, edad 24, hombre, pct 15, pcse 18"_`,
      [{ label: 'Revisar expediente', action: 'audit' }, { label: '¿Qué es Somatocarta?', action: 'explain_somato' }]
    );
  }
  if (!dlg.open) dlg.showModal();
}

function applyAiResult(res) {
  if (!res) return;
  if (res.updated) {
    if (res.renderFull) renderEverything();
    else updateComputedOutputs(currentPx());
    persistNow();
    renderAiWorkflowStrip();
  }
  const src = res.source === 'gemini' ? `✦ Gemini · ${res.model || 'flash'}` : '';
  appendAiMessage('bot', res.text, res.buttons || [], src);
}

/* ── Event Binding ── */
function bindEvents() {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushOnExit(); });
  window.addEventListener('pagehide', flushOnExit);
  window.addEventListener('beforeunload', flushOnExit);

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferredInstallPrompt = e;
    document.getElementById('btn-install-app').style.display = '';
  });
  document.getElementById('btn-install-app').addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice.catch(() => {});
    deferredInstallPrompt = null;
    document.getElementById('btn-install-app').style.display = 'none';
  });

  document.querySelectorAll('.nav-item').forEach((tab) => {
    tab.addEventListener('click', () => {
      if (tab.dataset.sheet === activeSheet) return;
      activeSheet = tab.dataset.sheet;
      runTransition(() => { applySheetVisibility(true); window.scrollTo({ top: 0, behavior: 'instant' }); });
    });
  });

  // Brand home buttons (sidebar + mobile topbar)
  const brandBtn = document.getElementById('btn-brand-home');
  if (brandBtn) brandBtn.addEventListener('click', () => navigateToSheet('inicio'));
  document.querySelectorAll('[data-brand-home]').forEach((b) => {
    b.addEventListener('click', () => navigateToSheet('inicio'));
  });

  // Sidebar quick-jump facts
  document.querySelectorAll('.side-fact[data-side-goto]').forEach((btn) => {
    btn.addEventListener('click', () => navigateToSheet(btn.dataset.sideGoto, btn.dataset.sideSec || ''));
  });

  // Desktop global quick search
  const topSearch = document.getElementById('topbar-px-search');
  if (topSearch) {
    const syncTopSearch = () => {
      const val = topSearch.value || '';
      const hs = document.getElementById('home-px-search');
      if (hs) hs.value = val;
      if (activeSheet !== 'inicio' && val.trim().length > 0) {
        activeSheet = 'inicio';
        applySheetVisibility(true);
      } else {
        renderHome();
      }
    };
    topSearch.addEventListener('input', syncTopSearch);
    topSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        e.preventDefault();
        syncTopSearch();
      }
    });
  }

  // Interactive ISAK Body Map hotspot pins
  const focusPinTarget = (pin) => {
    const bindKey = pin && pin.dataset.focusBind;
    if (!bindKey) return;
    const inp = document.querySelector(`[data-bind="${bindKey}"]`);
    if (!inp) return;
    const det = inp.closest('details');
    if (det) det.open = true;
    inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => { inp.focus(); if (typeof inp.select === 'function') inp.select(); }, 180);
  };
  document.querySelectorAll('[data-focus-bind]').forEach((pin) => {
    pin.addEventListener('click', () => focusPinTarget(pin));
    pin.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        focusPinTarget(pin);
      }
    });
  });

  // AI Assistant dialog & Gemini key controls (bound once)
  const aiDlg = document.getElementById('ai-dialog');
  const openAi1 = document.getElementById('btn-open-ai');
  const openAi2 = document.getElementById('btn-fab-ai');
  if (openAi1) openAi1.addEventListener('click', openAiDialog);
  if (openAi2) openAi2.addEventListener('click', openAiDialog);
  const closeAi = document.getElementById('btn-close-ai-dialog');
  if (closeAi && aiDlg) closeAi.addEventListener('click', () => aiDlg.close());
  if (aiDlg) {
    aiDlg.addEventListener('click', (e) => {
      if (e.target === aiDlg) { aiDlg.close(); return; }
      const g = e.target.closest('[data-ai-goto]');
      if (g) { navigateToSheet(g.dataset.aiGoto, g.dataset.aiSec || ''); return; }
      const act = e.target.closest('[data-ai-action]');
      if (act) {
        const key = act.dataset.aiAction;
        if (key === 'open_export') { aiDlg.close(); openExportDialog(); return; }
        const res = executeNutriIaQuickAction(key, currentPx(), appState);
        applyAiResult(res);
      }
    });
  }
  const aiForm = document.getElementById('ai-form');
  if (aiForm) {
    aiForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('ai-input');
      const txt = inp ? inp.value.trim() : '';
      if (!txt) return;
      inp.value = '';
      appendAiMessage('user', txt);
      const usingGemini = typeof hasNutriIaGeminiKey === 'function' && hasNutriIaGeminiKey();
      const thinkingEl = usingGemini ? appendAiMessage('bot thinking', 'Pensando con Gemini…') : null;
      try {
        const res = await handleNutriIaChat(txt, currentPx(), appState);
        if (thinkingEl && thinkingEl.parentNode) thinkingEl.remove();
        applyAiResult(res);
      } catch (err) {
        if (thinkingEl && thinkingEl.parentNode) thinkingEl.remove();
        appendAiMessage('bot', `**Error inesperado:** ${err && err.message ? err.message : String(err)}`);
      }
    });
  }
  const setKeyStatus = (msg, kind = '') => {
    const st = document.getElementById('ai-key-status');
    if (!st) return;
    st.textContent = msg || '';
    st.className = `ai-key-status${kind ? ' ' + kind : ''}`;
  };
  const runKeyTest = async (rawKey) => {
    if (typeof testNutriIaGeminiKey !== 'function') return;
    setKeyStatus('Probando conexión con Gemini…');
    const res = await testNutriIaGeminiKey(rawKey);
    if (res.ok) {
      setKeyStatus(`✓ ${res.message}`, 'ok');
      showToast(res.message);
    } else {
      setKeyStatus(String(res.error || 'Error de conexión').replace(/\n_Detalle:_\s*/g, ' — '), 'err');
      showToast('Gemini no respondió: revisa tu API Key');
    }
    updateAiModeBadge();
  };
  const saveKeyBtn = document.getElementById('ai-save-key');
  if (saveKeyBtn) {
    saveKeyBtn.addEventListener('click', async () => {
      const k = (document.getElementById('ai-gemini-key').value || '').trim();
      try { if (k) localStorage.setItem(NUTRIIA_KEY_STORAGE, k); else localStorage.removeItem(NUTRIIA_KEY_STORAGE); } catch {}
      updateAiModeBadge();
      if (k) {
        showToast('API Key guardada · probando…');
        await runKeyTest(k);
      } else {
        setKeyStatus('Sin API Key — usando copiloto local.');
        showToast('API Key eliminada');
      }
    });
  }
  const testKeyBtn = document.getElementById('ai-test-key');
  if (testKeyBtn) {
    testKeyBtn.addEventListener('click', async () => {
      const k = (document.getElementById('ai-gemini-key').value || '').trim();
      if (k) {
        try { localStorage.setItem(NUTRIIA_KEY_STORAGE, k); } catch {}
      }
      await runKeyTest(k);
    });
  }
  const clearKeyBtn = document.getElementById('ai-clear-key');
  if (clearKeyBtn) {
    clearKeyBtn.addEventListener('click', () => {
      const el = document.getElementById('ai-gemini-key'); if (el) el.value = '';
      try { localStorage.removeItem(NUTRIIA_KEY_STORAGE); } catch {}
      updateAiModeBadge();
      setKeyStatus('Sin API Key — usando copiloto local.');
      showToast('Modo local offline activo');
    });
  }

  // Patients modal (sidebar + mobile topbar triggers)
  const pxDlg = document.getElementById('px-dialog');
  const openPatientsModal = () => {
    updateStorageNote(); document.getElementById('px-search').value = ''; renderPxDirectory(''); pxDlg.showModal();
  };
  document.getElementById('btn-open-patients').addEventListener('click', openPatientsModal);
  const mobPxBtn = document.getElementById('btn-open-patients-mobile');
  if (mobPxBtn) mobPxBtn.addEventListener('click', openPatientsModal);
  document.getElementById('btn-close-px-dialog').addEventListener('click', () => pxDlg.close());
  pxDlg.addEventListener('click', (e) => { if (e.target === pxDlg) pxDlg.close(); });
  document.getElementById('px-search').addEventListener('input', (e) => renderPxDirectory(e.target.value));
  document.getElementById('btn-new-px').addEventListener('click', addNewPatient);
  document.getElementById('btn-home-new').addEventListener('click', addNewPatient);
  document.getElementById('btn-dialog-new').addEventListener('click', addNewPatient);

  document.getElementById('px-directory-list').addEventListener('click', (e) => {
    const o = e.target.closest('[data-dir-open]');
    if (o) { appState.activeId = o.dataset.dirOpen; persistNow(); pxDlg.close(); runTransition(() => renderEverything()); return; }
    const d = e.target.closest('[data-dir-dup]'); if (d) { duplicatePatient(d.dataset.dirDup); return; }
    const del = e.target.closest('[data-dir-del]'); if (del) deletePatient(del.dataset.dirDel);
  });

  document.getElementById('btn-backup-share').addEventListener('click', async () => {
    const fname = `respaldo_nutriia_${todayISO()}.json`;
    const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
    if (canShareFiles()) {
      try { await navigator.share({ files: [new File([blob], fname, { type: 'application/json' })], title: 'Respaldo NutriIA' }); showToast('Respaldo compartido'); return; }
      catch (err) { if (err && err.name === 'AbortError') return; }
    }
    triggerDownloadBlob(blob, fname); showToast('Respaldo JSON descargado');
  });

  document.getElementById('import-json-input').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const incoming = Array.isArray(data.patients) ? data.patients : (data.id ? [data] : []);
        if (!incoming.length) throw new Error('vacío');
        incoming.forEach((raw) => {
          const p = normalizePatient(raw);
          if (appState.patients.some((x) => x.idKey === p.idKey)) p.idKey = uid('px');
          appState.patients.unshift(p);
        });
        appState.activeId = appState.patients[0].idKey;
        persistNow(); renderEverything(); renderPxDirectory(''); showToast(`Importados ${incoming.length} expediente(s)`);
      } catch { alert('Archivo JSON inválido.'); }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('btn-restore-demo').addEventListener('click', () => {
    const seed = createDemoPatient(); seed.idKey = uid('px');
    appState.patients.unshift(seed); appState.activeId = seed.idKey;
    persistNow(); renderEverything(); renderPxDirectory(''); showToast('Ejemplo agregado');
  });

  // Export modal
  const expDlg = document.getElementById('export-dialog');
  document.getElementById('btn-open-export').addEventListener('click', () => openExportDialog());
  document.getElementById('btn-close-export-dialog').addEventListener('click', () => expDlg.close());
  expDlg.addEventListener('click', (e) => { if (e.target === expDlg) expDlg.close(); });
  document.querySelectorAll('[data-open-export-mode]').forEach((b) => b.addEventListener('click', () => openExportDialog(b.dataset.openExportMode)));
  document.querySelectorAll('[data-exp-mode]').forEach((b) => b.addEventListener('click', () => {
    exportMode = b.dataset.expMode;
    document.querySelectorAll('[data-exp-mode]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.expMode === exportMode)));
  }));

  document.getElementById('btn-do-docx').addEventListener('click', () => {
    const px = currentPx();
    const blob = buildDocxBlob(px, exportMode, appState.profile);
    const fname = buildDocxFilename(px, exportMode);
    triggerDownloadBlob(blob, fname);
    const inIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
    if (inIframe) { document.getElementById('iframe-download-tip').style.display = 'block'; showToast('Abre el enlace en tu navegador para descargar'); }
    else showToast(`Descargado ${fname}`);
  });

  document.getElementById('btn-do-share-docx').addEventListener('click', async () => {
    const px = currentPx();
    const blob = buildDocxBlob(px, exportMode, appState.profile);
    const fname = buildDocxFilename(px, exportMode);
    try {
      await navigator.share({ files: [new File([blob], fname, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })], title: fname });
      showToast('Archivo compartido');
    } catch (err) { if (err && err.name !== 'AbortError') showToast('Usa Descargar o Copiar'); }
  });

  document.getElementById('btn-do-whatsapp').addEventListener('click', () => {
    const px = currentPx();
    const text = buildWhatsAppSummary(px, appState.profile);
    const phone = (px.id.telefono || '').replace(/[^\d]/g, '');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => {});
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    showToast('Abriendo WhatsApp con resumen');
  });

  document.getElementById('btn-do-copy-rich').addEventListener('click', async () => {
    const html = buildRichHtml(currentPx(), exportMode, appState.profile);
    const tmp = document.createElement('div'); tmp.innerHTML = html;
    const plain = tmp.innerText || tmp.textContent || '';
    try {
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]);
      } else await navigator.clipboard.writeText(plain);
      showToast('Copiado con tablas · listo para Word');
    } catch { showToast('No se pudo copiar en este entorno'); }
  });

  document.getElementById('btn-do-print').addEventListener('click', () => {
    expDlg.close();
    document.getElementById('print-view').innerHTML = buildRichHtml(currentPx(), exportMode, appState.profile);
    setTimeout(() => window.print(), 120);
  });

  document.getElementById('btn-dup-current').addEventListener('click', () => { expDlg.close(); duplicatePatient(appState.activeId); });
  document.getElementById('btn-del-current').addEventListener('click', () => { expDlg.close(); deletePatient(appState.activeId); });

  // Home filters
  document.getElementById('home-px-search').addEventListener('input', renderHome);
  document.getElementById('home-px-filter').addEventListener('change', renderHome);
  document.getElementById('evo-metric-select').addEventListener('change', () => updateComputedOutputs(currentPx()));
  document.getElementById('rec-search').addEventListener('input', renderRecipes);
  document.getElementById('rec-cat').addEventListener('change', renderRecipes);

  // Agenda patient autocomplete & form
  let agSuggestItems = [];
  let agHighlightIdx = -1;
  let selectedAgendaPxId = '';
  const agPxInput = document.getElementById('ag-px');
  const agSuggestBox = document.getElementById('ag-px-suggest');

  const closeAgendaSuggest = () => {
    agHighlightIdx = -1;
    if (agSuggestBox) agSuggestBox.hidden = true;
    if (agPxInput) {
      agPxInput.setAttribute('aria-expanded', 'false');
      agPxInput.removeAttribute('aria-activedescendant');
    }
  };

  const renderAgendaSuggest = () => {
    if (!agPxInput || !agSuggestBox) return;
    const rawQ = agPxInput.value || '';
    agSuggestItems = getAgendaPatientSuggestions(rawQ, appState.patients, appState.appointments);
    if (!agSuggestItems.length) {
      closeAgendaSuggest();
      return;
    }
    if (agHighlightIdx >= agSuggestItems.length) agHighlightIdx = agSuggestItems.length - 1;
    agSuggestBox.innerHTML = agSuggestItems.map((it, idx) => {
      const optId = `ag-px-opt-${idx}`;
      const isHi = idx === agHighlightIdx;
      const tileCls = goalTileClass(it.objetivo);
      const subParts = [it.folio, it.edad ? `${it.edad} años` : '', it.objetivo].filter(Boolean);
      return `<div role="option" id="${optId}" aria-selected="${isHi}" class="px-suggest-item ${isHi ? 'is-highlighted' : ''}" data-ag-pick="${idx}">
        <span class="px-suggest-avatar ${tileCls}" aria-hidden="true">${esc(patientInitials(it.nombre))}</span>
        <span class="px-suggest-main">
          <span class="px-suggest-name">${highlightMatchHtml(it.nombre, rawQ)}</span>
          <span class="px-suggest-sub">${esc(subParts.join(' · ') || 'Paciente guardado')}</span>
        </span>
      </div>`;
    }).join('');
    agSuggestBox.hidden = false;
    agPxInput.setAttribute('aria-expanded', 'true');
    if (agHighlightIdx >= 0) agPxInput.setAttribute('aria-activedescendant', `ag-px-opt-${agHighlightIdx}`);
    else agPxInput.removeAttribute('aria-activedescendant');
  };

  const pickAgendaSuggestion = (idx) => {
    const item = agSuggestItems[idx];
    if (!item || !agPxInput) return;
    agPxInput.value = item.nombre;
    selectedAgendaPxId = item.idKey || '';
    closeAgendaSuggest();
    agPxInput.focus();
  };

  if (agPxInput && agSuggestBox) {
    agPxInput.addEventListener('focus', () => {
      agHighlightIdx = -1;
      renderAgendaSuggest();
    });
    agPxInput.addEventListener('input', () => {
      selectedAgendaPxId = '';
      agHighlightIdx = -1;
      renderAgendaSuggest();
    });
    agPxInput.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'ArrowDown') {
        if (agSuggestBox.hidden) renderAgendaSuggest();
        if (agSuggestItems.length) {
          e.preventDefault();
          agHighlightIdx = (agHighlightIdx + 1) % agSuggestItems.length;
          renderAgendaSuggest();
        }
      } else if (e.key === 'ArrowUp') {
        if (agSuggestBox.hidden) renderAgendaSuggest();
        if (agSuggestItems.length) {
          e.preventDefault();
          agHighlightIdx = agHighlightIdx <= 0 ? agSuggestItems.length - 1 : agHighlightIdx - 1;
          renderAgendaSuggest();
        }
      } else if (e.key === 'Enter' && !agSuggestBox.hidden && agHighlightIdx >= 0) {
        e.preventDefault();
        pickAgendaSuggestion(agHighlightIdx);
      } else if (e.key === 'Escape' && !agSuggestBox.hidden) {
        e.preventDefault();
        closeAgendaSuggest();
      }
    });
    agPxInput.addEventListener('blur', () => {
      setTimeout(closeAgendaSuggest, 150);
    });
    agSuggestBox.addEventListener('mousedown', (e) => {
      if (e.target.closest('[data-ag-pick]')) e.preventDefault();
    });
    agSuggestBox.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-ag-pick]');
      if (opt) pickAgendaSuggestion(Number(opt.dataset.agPick));
    });
  }

  document.getElementById('agenda-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('ag-px').value.trim();
    const fecha = document.getElementById('ag-fecha').value || todayISO();
    const hora = document.getElementById('ag-hora').value || '10:00';
    const tipo = document.getElementById('ag-tipo').value;
    if (!name) return;
    const matchedPx = appState.patients.find((p) =>
      (selectedAgendaPxId && p.idKey === selectedAgendaPxId && foldAccents(p.id.nombre) === foldAccents(name)) ||
      (p.id && p.id.nombre && foldAccents(p.id.nombre) === foldAccents(name))
    );
    appState.appointments.push({
      id: uid('cita'),
      patientId: matchedPx ? matchedPx.idKey : '',
      patientName: matchedPx ? matchedPx.id.nombre.trim() : name,
      fecha,
      hora,
      tipo,
      estado: 'Pendiente',
      notas: '',
    });
    selectedAgendaPxId = '';
    document.getElementById('ag-px').value = '';
    closeAgendaSuggest();
    persistNow(); renderHome(); showToast('Cita agendada');
  });

  // Custom recipe form
  document.getElementById('custom-recipe-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const nombre = document.getElementById('cr-nom').value.trim();
    const categoria = document.getElementById('cr-cat').value;
    const kcal = parseNum(document.getElementById('cr-kcal').value);
    const ingredientes = document.getElementById('cr-ing').value.trim();
    if (!nombre || !ingredientes) return;
    appState.customRecipes.unshift({ id: uid('crec'), nombre, categoria, kcal, p: 0, l: 0, hc: 0, ingredientes, preparacion: 'Preparación personalizada.' });
    e.target.reset(); persistNow(); renderRecipes(); showToast('Receta guardada en Mis recetas');
  });

  // Quick food adder
  document.getElementById('add-alimento').addEventListener('change', (e) => {
    const val = e.target.value.trim().toLowerCase();
    const match = QUICK_FOODS.find((f) => f.label.toLowerCase() === val) || QUICK_FOODS.find((f) => val.length >= 4 && f.label.toLowerCase().includes(val));
    if (match) { document.getElementById('add-grupo').value = match.group; document.getElementById('add-eq').value = String(match.eq); }
  });
  document.getElementById('r24-adder-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const px = currentPx();
    if (!Array.isArray(px.r24.comidas) || !px.r24.comidas.length) {
      px.r24.comidas = MEAL_NAMES.map((n) => ({ nombre: n, hora: '', texto: '' }));
    }
    const rawIdx = Number(document.getElementById('add-tiempo').value);
    const tIdx = px.r24.comidas[rawIdx] ? rawIdx : 0;
    const alimento = document.getElementById('add-alimento').value.trim();
    const gid = document.getElementById('add-grupo').value;
    const eq = parseNum(document.getElementById('add-eq').value);
    if (!alimento || eq <= 0) return;
    const curTxt = (px.r24.comidas[tIdx].texto || '').trim();
    px.r24.comidas[tIdx].texto = curTxt ? `${curTxt}, ${eq !== 1 ? eq + ' eq ' : ''}${alimento}` : `${eq !== 1 ? eq + ' eq ' : ''}${alimento}`;
    if (!px.r24.smae[gid]) px.r24.smae[gid] = { eq: 0, notas: '' };
    px.r24.smae[gid].eq = Number((parseNum(px.r24.smae[gid].eq) + eq).toFixed(2));
    px.r24.smae[gid].notas = px.r24.smae[gid].notas ? `${px.r24.smae[gid].notas}, ${alimento}` : alimento;
    document.getElementById('add-alimento').value = ''; document.getElementById('add-eq').value = '1';
    renderR24MealsList(px);
    document.getElementById('add-tiempo').value = String(tIdx);
    renderR24SmaeGrid(px); updateComputedOutputs(px); scheduleSave();
    showToast(`+${eq} eq en ${SMAE_GROUPS.find((g) => g.id === gid).name}`);
  });

  // Delegated workspace input
  const ws = document.getElementById('workspace');
  ws.addEventListener('input', (e) => {
    const t = e.target; const px = currentPx();
    if (t.dataset.prof) { appState.profile[t.dataset.prof] = t.value; document.getElementById('home-title').textContent = appState.profile.consultorio || 'NutriIA'; scheduleSave(); return; }
    if (t.dataset.bind) { setPath(px, t.dataset.bind, t.value); if (t.dataset.bind === 'id.nombre' || t.dataset.bind === 'id.edad' || t.dataset.bind === 'id.objetivoTag') updatePatientPill(); }
    else if (t.dataset.signNote) px.signosNotas[t.dataset.signNote] = t.value;
    else if (t.dataset.bioF !== undefined) px.bio[Number(t.dataset.bioI)][t.dataset.bioF] = t.value;
    else if (t.dataset.histNote !== undefined) px.history[Number(t.dataset.histNote)].nota = t.value;
    else if (t.dataset.dhNombre !== undefined) px.dietaHabitual[Number(t.dataset.dhNombre)].nombre = t.value;
    else if (t.dataset.dhHora !== undefined) px.dietaHabitual[Number(t.dataset.dhHora)].hora = t.value;
    else if (t.dataset.dhTexto !== undefined) px.dietaHabitual[Number(t.dataset.dhTexto)].texto = t.value;
    else if (t.dataset.freqTipo !== undefined) px.frecuencia[Number(t.dataset.freqTipo)].tipo = t.value;
    else if (t.dataset.freqDias !== undefined) px.frecuencia[Number(t.dataset.freqDias)].dias = t.value;
    else if (t.dataset.r24qNombre !== undefined) { px.r24.comidas[Number(t.dataset.r24qNombre)].nombre = t.value; syncR24MealSelect(px); }
    else if (t.dataset.r24qHora !== undefined) px.r24.comidas[Number(t.dataset.r24qHora)].hora = t.value;
    else if (t.dataset.r24qTexto !== undefined) px.r24.comidas[Number(t.dataset.r24qTexto)].texto = t.value;
    else if (t.dataset.r24Eq) { if (!px.r24.smae[t.dataset.r24Eq]) px.r24.smae[t.dataset.r24Eq] = { eq: 0, notas: '' }; px.r24.smae[t.dataset.r24Eq].eq = parseNum(t.value); }
    else if (t.dataset.r24Nota) { if (!px.r24.smae[t.dataset.r24Nota]) px.r24.smae[t.dataset.r24Nota] = { eq: 0, notas: '' }; px.r24.smae[t.dataset.r24Nota].notas = t.value; }
    else if (t.dataset.tHora !== undefined) px.req.tiempos[Number(t.dataset.tHora)].hora = t.value;
    else if (t.dataset.tPct !== undefined) px.req.tiempos[Number(t.dataset.tPct)].pct = parseNum(t.value);
    else if (t.dataset.distG) { if (!px.req.distSmae[t.dataset.distG]) px.req.distSmae[t.dataset.distG] = [0, 0, 0, 0, 0]; px.req.distSmae[t.dataset.distG][Number(t.dataset.distT)] = parseNum(t.value); }
    else if (t.dataset.supF !== undefined) px.supplements[Number(t.dataset.supI)][t.dataset.supF] = t.value;
    else if (t.dataset.pesF !== undefined) {
      const i = Number(t.dataset.pesI); px.pes[i][t.dataset.pesF] = t.value; const x = px.pes[i];
      const prev = document.getElementById(`pes-preview-${i}`);
      if (prev) prev.innerHTML = `<strong>Enunciado:</strong> ${esc((x.p || x.e || x.s) ? `${x.p || '[P]'} relacionado con ${x.e || '[E]'}, evidenciado por ${x.s || '[S]'}.` : 'Completa P, E y S.')}`;
    } else if (t.dataset.recF !== undefined) px.plan.recomendaciones[Number(t.dataset.recI)][t.dataset.recF] = t.value;
    else if (t.dataset.menuTitle !== undefined) px.plan.dias[Number(t.dataset.menuTitle)].titulo = t.value;
    else if (t.dataset.menuD !== undefined) px.plan.dias[Number(t.dataset.menuD)].comidas[Number(t.dataset.menuM)][t.dataset.menuF] = t.value;
    else if (t.dataset.sesF !== undefined) {
      const s = px.workout.sesiones[Number(t.dataset.sesI)];
      s[t.dataset.sesF] = t.dataset.sesF === 'duracionMin' ? parseNum(t.value) : t.value;
    } else if (t.dataset.exF !== undefined) {
      const ex = px.workout.sesiones[Number(t.dataset.exS)].ejercicios[Number(t.dataset.exE)];
      ex[t.dataset.exF] = t.value;
      if (t.dataset.exF === 'nombre') {
        const hit = EXERCISE_CATALOG.find((x) => x.nombre.toLowerCase() === t.value.trim().toLowerCase());
        if (hit) { ex.grupo = hit.grupo; ex.patron = hit.patron; ex.videoUrl = ytSearchUrl(hit.nombre); }
        else ex.videoUrl = ytSearchUrl(t.value);
      }
    } else return;
    if (t.dataset.exF !== undefined || t.dataset.sesF !== undefined) renderWorkoutStepper(px);
    updateComputedOutputs(px);
    scheduleSave();
  });

  ws.addEventListener('change', (e) => {
    const t = e.target; const px = currentPx();
    if (t.dataset.signRegion) {
      const arr = px.signos[t.dataset.signRegion] || (px.signos[t.dataset.signRegion] = []);
      const idx = arr.indexOf(t.dataset.signLabel);
      if (t.checked && idx === -1) arr.push(t.dataset.signLabel);
      if (!t.checked && idx !== -1) arr.splice(idx, 1);
      updateComputedOutputs(px);
      scheduleSave(); return;
    }
    if (t.id === 'chk-sumar-entreno') { px.req.sumarEntreno = t.checked; updateComputedOutputs(px); scheduleSave(); return; }
    if (t.id === 'chk-incluir-intercambios') { px.plan.incluirIntercambios = t.checked; scheduleSave(); return; }
    if (t.dataset.bind) { setPath(px, t.dataset.bind, t.value); updateComputedOutputs(px); scheduleSave(); return; }
    if (t.dataset.pesPreset !== undefined && t.value) { px.pes[Number(t.dataset.pesPreset)].p = t.value; renderPesList(px); scheduleSave(); return; }
    if (t.dataset.sesMet !== undefined) {
      const ses = px.workout.sesiones[Number(t.dataset.sesMet)];
      const act = MET_ACTIVITIES.find((m) => m.key === t.value);
      if (act) { ses.metKey = act.key; ses.metVal = act.met; updateComputedOutputs(px); scheduleSave(); }
      return;
    }
    if (t.id === 'toggle-r24-only-used') { renderR24SmaeGrid(px); updateComputedOutputs(px); return; }
    if (t.id === 'toggle-dist-only-used') { renderDistSmaeGrid(px); updateComputedOutputs(px); }
  });

  ws.addEventListener('click', (e) => {
    const px = currentPx();
    const gotoSheetBtn = e.target.closest('[data-goto-sheet]');
    if (gotoSheetBtn) {
      navigateToSheet(gotoSheetBtn.dataset.gotoSheet, gotoSheetBtn.dataset.gotoSec || '');
      return;
    }
    const openPx = e.target.closest('[data-open-px]');
    if (openPx) {
      appState.activeId = openPx.dataset.openPx;
      activeSheet = openPx.dataset.goto || 'hcn';
      persistNow();
      runTransition(() => { renderEverything(); window.scrollTo({ top: 0, behavior: 'instant' }); });
      return;
    }
    const delPx = e.target.closest('[data-dir-del]');
    if (delPx) { deletePatient(delPx.dataset.dirDel); return; }
    if (e.target.closest('[data-empty-new-px]')) { addNewPatient(); return; }
    const stepSes = e.target.closest('[data-wk-step-ses]');
    if (stepSes) { activeWorkoutSessionIdx = Number(stepSes.dataset.wkStepSes); activeWorkoutExIdx = 0; renderWorkoutStepper(px); return; }
    const stepMove = e.target.closest('[data-wk-step-move]');
    if (stepMove) {
      const sesiones = (px.workout && px.workout.sesiones) || [];
      const ses = sesiones[activeWorkoutSessionIdx];
      const total = ses ? (ses.ejercicios || []).length : 0;
      const dir = Number(stepMove.dataset.wkStepMove);
      if (dir > 0 && activeWorkoutExIdx >= total - 1) {
        activeWorkoutSessionIdx = (activeWorkoutSessionIdx + 1) % Math.max(1, sesiones.length);
        activeWorkoutExIdx = 0;
        showToast('¡Día completado! Siguiente sesión');
      } else {
        activeWorkoutExIdx = Math.max(0, activeWorkoutExIdx + dir);
      }
      renderWorkoutStepper(px);
      return;
    }
    const agTog = e.target.closest('[data-ag-toggle]');
    if (agTog) {
      const a = appState.appointments.find((x) => x.id === agTog.dataset.agToggle);
      if (a) { a.estado = a.estado === 'Pendiente' ? 'Confirmada' : (a.estado === 'Confirmada' ? 'Completada' : 'Pendiente'); persistNow(); renderHome(); }
      return;
    }
    const agDel = e.target.closest('[data-ag-del]');
    if (agDel) { appState.appointments = appState.appointments.filter((x) => x.id !== agDel.dataset.agDel); persistNow(); renderHome(); return; }

    // Dynamic meals in Dieta habitual
    if (e.target.closest('#btn-add-dh-meal, #btn-add-dh-meal-bottom')) {
      if (!Array.isArray(px.dietaHabitual)) px.dietaHabitual = [];
      const suggested = nextSuggestedMealName(px.dietaHabitual);
      px.dietaHabitual.push({ nombre: suggested, hora: '', texto: '' });
      px.dieteticos.numComidas = String(px.dietaHabitual.length);
      syncBoundInputs(px);
      renderDietaHabitualList(px);
      updateComputedOutputs(px);
      scheduleSave();
      const newIdx = px.dietaHabitual.length - 1;
      const inp = document.querySelector(`[data-dh-nombre="${newIdx}"]`);
      if (inp) { inp.focus(); if (typeof inp.select === 'function') inp.select(); }
      showToast(`+ ${suggested} agregada a dieta habitual`);
      return;
    }
    const dhDel = e.target.closest('[data-dh-del]');
    if (dhDel) {
      const idx = Number(dhDel.dataset.dhDel);
      if (px.dietaHabitual.length > 1) {
        px.dietaHabitual.splice(idx, 1);
        px.dieteticos.numComidas = String(px.dietaHabitual.length);
        syncBoundInputs(px);
        showToast('Comida eliminada de dieta habitual');
      } else {
        px.dietaHabitual[0] = { nombre: 'Desayuno', hora: '', texto: '' };
        showToast('Comida limpiada');
      }
      renderDietaHabitualList(px);
      updateComputedOutputs(px);
      scheduleSave();
      return;
    }

    // Dynamic meals in R24
    if (e.target.closest('#btn-add-r24-meal, #btn-add-r24-meal-bottom')) {
      if (!Array.isArray(px.r24.comidas)) px.r24.comidas = [];
      const suggested = nextSuggestedMealName(px.r24.comidas);
      px.r24.comidas.push({ nombre: suggested, hora: '', texto: '' });
      renderR24MealsList(px);
      const newIdx = px.r24.comidas.length - 1;
      const sel = document.getElementById('add-tiempo');
      if (sel) sel.value = String(newIdx);
      updateComputedOutputs(px);
      scheduleSave();
      const inp = document.querySelector(`[data-r24q-nombre="${newIdx}"]`);
      if (inp) { inp.focus(); if (typeof inp.select === 'function') inp.select(); }
      showToast(`+ ${suggested} agregada al R24`);
      return;
    }
    const r24qDel = e.target.closest('[data-r24q-del]');
    if (r24qDel) {
      const idx = Number(r24qDel.dataset.r24qDel);
      if (px.r24.comidas.length > 1) {
        px.r24.comidas.splice(idx, 1);
        showToast('Comida eliminada del R24');
      } else {
        px.r24.comidas[0] = { nombre: 'Desayuno', hora: '', texto: '' };
        showToast('Comida limpiada');
      }
      renderR24MealsList(px);
      updateComputedOutputs(px);
      scheduleSave();
      return;
    }

    if (e.target.closest('#btn-gen-antro-interp')) {
      px.antro.interpretacion = draftAntroInterp(px);
      syncBoundInputs(px);
      updateComputedOutputs(px);
      scheduleSave();
      showToast('Interpretación integral generada');
      return;
    }

    if (e.target.closest('#btn-add-bio')) { px.bio.push({ nombre: '', valor: '', ref: '', interp: '' }); renderBioTable(px); updateComputedOutputs(px); scheduleSave(); return; }
    const bioDel = e.target.closest('[data-bio-del]'); if (bioDel) { px.bio.splice(Number(bioDel.dataset.bioDel), 1); renderBioTable(px); updateComputedOutputs(px); scheduleSave(); return; }

    if (e.target.closest('#btn-save-snapshot')) {
      const c = computeAll(px);
      if (!c.peso) { showToast('Primero ingresa el peso actual'); return; }
      const snap = { fecha: todayISO(), peso: c.peso, pctGrasa: c.fatPct ? Number(c.fatPct.toFixed(1)) : 0, mlg: c.masaLibreGrasa ? Number(c.masaLibreGrasa.toFixed(1)) : 0, cintura: c.cintura || 0, imc: c.imc ? Number(c.imc.toFixed(1)) : 0, sumPliegues: c.sum8 || 0, nota: 'Control' };
      const existing = px.history.findIndex((h) => h.fecha === snap.fecha);
      if (existing >= 0) px.history[existing] = snap; else px.history.push(snap);
      updateComputedOutputs(px); persistNow(); showToast('Medición guardada en evolución'); return;
    }
    const histDel = e.target.closest('[data-hist-del]'); if (histDel) { px.history.splice(Number(histDel.dataset.histDel), 1); updateComputedOutputs(px); scheduleSave(); return; }

    const pickFat = e.target.closest('[data-pick-fat]');
    if (pickFat) {
      px.antro.formulaGrasa = pickFat.dataset.pickFat;
      const sel = document.querySelector('[data-bind="antro.formulaGrasa"]');
      if (sel) sel.value = px.antro.formulaGrasa;
      updateComputedOutputs(px); scheduleSave(); showToast(`Fórmula: ${pickFat.textContent.split(':')[0].trim()}`); return;
    }
    const pickEq = e.target.closest('[data-pick-eq]'); if (pickEq) { px.req.ecuacion = pickEq.dataset.pickEq; document.getElementById('req-ecuacion').value = px.req.ecuacion; updateComputedOutputs(px); scheduleSave(); return; }
    const mPreset = e.target.closest('[data-macro-preset]'); if (mPreset) { const [hc, l, p] = mPreset.dataset.macroPreset.split(',').map(Number); px.req.pctHC = hc; px.req.pctL = l; px.req.pctP = p; syncBoundInputs(px); updateComputedOutputs(px); scheduleSave(); return; }
    if (e.target.closest('#btn-round-get')) { const c = computeAll(px); if (c.getCalc > 0) { px.req.metaKcal = Math.round(c.getCalc / 50) * 50; syncBoundInputs(px); updateComputedOutputs(px); scheduleSave(); showToast(`Meta: ${fmtInt(px.req.metaKcal)} kcal`); } return; }
    if (e.target.closest('#btn-auto-smae')) { autoDistributeSmae(px); document.getElementById('toggle-dist-only-used').checked = true; renderDistSmaeGrid(px); updateComputedOutputs(px); scheduleSave(); showToast('Equivalentes SMAE auto-cuadrados'); return; }
    if (e.target.closest('#btn-gen-r24-dx')) { px.r24.diagnostico = draftR24Dx(px); syncBoundInputs(px); scheduleSave(); showToast('Diagnóstico R24 generado'); return; }
    if (e.target.closest('#btn-gen-req-just')) { px.req.justificacion = draftReqJust(px); syncBoundInputs(px); scheduleSave(); showToast('Justificación generada'); return; }
    if (e.target.closest('#btn-gen-macro-just')) { px.req.justMacros = draftMacroJust(px); syncBoundInputs(px); scheduleSave(); showToast('Justificación generada'); return; }

    // Diet templates & recipes
    const appDT = e.target.closest('[data-apply-diet-tpl]');
    if (appDT) {
      const tpl = [...DIET_TEMPLATES, ...(appState.customDietTemplates || [])].find((t) => t.id === appDT.dataset.applyDietTpl);
      if (!tpl) return;
      px.req.metaKcal = tpl.metaKcal; px.req.pctHC = tpl.pctHC; px.req.pctL = tpl.pctL; px.req.pctP = tpl.pctP;
      if (tpl.tiempos) px.req.tiempos = JSON.parse(JSON.stringify(tpl.tiempos));
      if (tpl.custom && tpl.dias) px.plan.dias = JSON.parse(JSON.stringify(tpl.dias));
      else if (tpl.recIdx) {
        px.plan.dias.forEach((d, dIdx) => {
          d.titulo = d.titulo || tpl.nombre;
          tpl.recIdx.forEach((rIdx, mIdx) => {
            if (rIdx === null) { d.comidas[mIdx] = { platillo: '', preparacion: '' }; return; }
            const rec = RECIPE_CATALOG[(rIdx + dIdx) % RECIPE_CATALOG.length];
            if (rec) d.comidas[mIdx] = { platillo: `${rec.nombre}: ${rec.ingredientes}`, preparacion: rec.preparacion };
          });
        });
      }
      autoDistributeSmae(px);
      renderEverything(); persistNow(); showToast(`Plantilla “${tpl.nombre}” aplicada`); return;
    }
    const delDT = e.target.closest('[data-del-diet-tpl]'); if (delDT) { appState.customDietTemplates = appState.customDietTemplates.filter((t) => t.id !== delDT.dataset.delDietTpl); persistNow(); renderDietTemplates(); return; }
    if (e.target.closest('#btn-save-diet-tpl')) {
      const nombre = prompt('Nombre de tu plantilla de menú:', `Mi plantilla ${fmtInt(computeAll(px).vetPrescrito)} kcal`);
      if (!nombre) return;
      const c = computeAll(px);
      appState.customDietTemplates.unshift({ id: uid('dtpl'), custom: true, nombre, descripcion: `${fmtInt(c.vetPrescrito)} kcal · ${px.req.pctHC}/${px.req.pctL}/${px.req.pctP}`, metaKcal: c.vetPrescrito, pctHC: px.req.pctHC, pctL: px.req.pctL, pctP: px.req.pctP, tiempos: JSON.parse(JSON.stringify(px.req.tiempos)), dias: JSON.parse(JSON.stringify(px.plan.dias)) });
      persistNow(); renderDietTemplates(); showToast('Plantilla guardada'); return;
    }
    const insRec = e.target.closest('[data-insert-rec]');
    if (insRec) {
      const rec = [...(appState.customRecipes || []), ...RECIPE_CATALOG].find((r) => r.id === insRec.dataset.insertRec);
      if (!rec) return;
      const d = Number(document.getElementById('rec-target-day').value);
      const m = Number(document.getElementById('rec-target-meal').value);
      px.plan.dias[d].comidas[m] = { platillo: `${rec.nombre}: ${rec.ingredientes}`, preparacion: rec.preparacion || '' };
      renderMenuDays(px); scheduleSave(); showToast(`Insertada en ${DAY_LABELS[d]} (${MEAL_NAMES[m]})`); return;
    }
    const delRec = e.target.closest('[data-del-rec]'); if (delRec) { appState.customRecipes = appState.customRecipes.filter((r) => r.id !== delRec.dataset.delRec); persistNow(); renderRecipes(); return; }

    // Supplements
    if (e.target.closest('#btn-add-sup-from-cat')) {
      const s = SUPPLEMENT_CATALOG[Number(document.getElementById('sup-catalog-pick').value)];
      if (s) { px.supplements.push({ ...s }); renderSupplements(px); scheduleSave(); showToast(`${s.nombre} agregado`); }
      return;
    }
    if (e.target.closest('#btn-add-sup-blank')) { px.supplements.push({ nombre: '', dosis: '', horario: '', indicacion: '' }); renderSupplements(px); scheduleSave(); return; }
    const supDel = e.target.closest('[data-sup-del]'); if (supDel) { px.supplements.splice(Number(supDel.dataset.supDel), 1); renderSupplements(px); scheduleSave(); return; }

    // Recommendations & Day tabs
    if (e.target.closest('#btn-add-rec')) { px.plan.recomendaciones.push({ titulo: '', texto: '' }); renderRecsTable(px); scheduleSave(); return; }
    const recDel = e.target.closest('[data-rec-del]'); if (recDel) { px.plan.recomendaciones.splice(Number(recDel.dataset.recDel), 1); renderRecsTable(px); scheduleSave(); return; }
    const dayTab = e.target.closest('[data-day-tab]'); if (dayTab) { activeMenuDay = dayTab.dataset.dayTab === 'all' ? 'all' : Number(dayTab.dataset.dayTab); renderDayTabs(); renderMenuDays(px); return; }

    // Workout actions
    const appWT = e.target.closest('[data-apply-wk-tpl]');
    if (appWT) {
      const tpl = [...WORKOUT_TEMPLATES, ...(appState.customWorkoutTemplates || [])].find((t) => t.id === appWT.dataset.applyWkTpl);
      if (!tpl) return;
      px.workout.objetivo = tpl.nombre;
      px.workout.nivel = tpl.nivel || px.workout.nivel;
      px.workout.pasosMeta = tpl.pasosMeta || px.workout.pasosMeta;
      px.workout.sesiones = JSON.parse(JSON.stringify(tpl.sesiones)).map((s) => ({ ...s, id: uid('ses') }));
      syncBoundInputs(px); renderWorkoutSessions(px, computeAll(px)); updateComputedOutputs(px); persistNow(); showToast(`Rutina “${tpl.nombre}” aplicada`); return;
    }
    const delWT = e.target.closest('[data-del-wk-tpl]'); if (delWT) { appState.customWorkoutTemplates = appState.customWorkoutTemplates.filter((t) => t.id !== delWT.dataset.delWkTpl); persistNow(); renderWorkoutTemplates(); return; }
    if (e.target.closest('#btn-save-workout-tpl')) {
      const nombre = prompt('Nombre de tu plantilla de rutina:', `Mi rutina (${px.workout.sesiones.length} días)`);
      if (!nombre) return;
      appState.customWorkoutTemplates.unshift({ id: uid('wtpl'), custom: true, nombre, nivel: px.workout.nivel, pasosMeta: px.workout.pasosMeta, descripcion: `${px.workout.sesiones.length} sesiones guardadas`, sesiones: JSON.parse(JSON.stringify(px.workout.sesiones)) });
      persistNow(); renderWorkoutTemplates(); showToast('Rutina guardada en plantillas'); return;
    }
    if (e.target.closest('#btn-add-session')) {
      px.workout.sesiones.push({ id: uid('ses'), dia: `Día ${px.workout.sesiones.length + 1}`, nombre: 'Nueva sesión', lugar: 'Gimnasio', metKey: 'pesas_mod', metVal: 5.0, duracionMin: 45, calentamiento: '5 min movilidad articular', enfriamiento: '5 min estiramientos', ejercicios: [mkEx('ex_1')] });
      renderWorkoutSessions(px, computeAll(px)); updateComputedOutputs(px); scheduleSave(); return;
    }
    const sesDel = e.target.closest('[data-ses-del]'); if (sesDel) { px.workout.sesiones.splice(Number(sesDel.dataset.sesDel), 1); renderWorkoutSessions(px, computeAll(px)); updateComputedOutputs(px); scheduleSave(); return; }
    const exAdd = e.target.closest('[data-ex-add]'); if (exAdd) { px.workout.sesiones[Number(exAdd.dataset.exAdd)].ejercicios.push(mkEx('ex_1', { nombre: '', grupo: '', notas: '' })); renderWorkoutSessions(px, computeAll(px)); scheduleSave(); return; }
    const exDel = e.target.closest('[data-ex-del]'); if (exDel) { const [s, i] = exDel.dataset.exDel.split(':').map(Number); px.workout.sesiones[s].ejercicios.splice(i, 1); renderWorkoutSessions(px, computeAll(px)); scheduleSave(); return; }
    const exSwap = e.target.closest('[data-ex-swap]');
    if (exSwap) {
      const [s, i] = exSwap.dataset.exSwap.split(':').map(Number);
      const ex = px.workout.sesiones[s].ejercicios[i];
      const pool = EXERCISE_CATALOG.filter((x) => x.patron === ex.patron || (!ex.patron && x.grupo === ex.grupo));
      const candidates = pool.length > 1 ? pool : EXERCISE_CATALOG.filter((x) => x.grupo === ex.grupo);
      if (candidates.length > 1) {
        const curIdx = candidates.findIndex((x) => x.nombre === ex.nombre);
        const next = candidates[(curIdx + 1) % candidates.length];
        ex.nombre = next.nombre; ex.grupo = next.grupo; ex.patron = next.patron; ex.notas = next.notaDef; ex.videoUrl = ytSearchUrl(next.nombre);
        renderWorkoutSessions(px, computeAll(px)); scheduleSave(); showToast(`Cambiado a ${next.nombre}`);
      } else showToast('Sin equivalentes para este patrón');
      return;
    }

    // PES & SOAP
    if (e.target.closest('#btn-add-pes')) { px.pes.push({ p: '', e: '', s: '' }); renderPesList(px); scheduleSave(); return; }
    const pesDel = e.target.closest('[data-pes-del]'); if (pesDel) { px.pes.splice(Number(pesDel.dataset.pesDel), 1); renderPesList(px); scheduleSave(); return; }
    if (e.target.closest('#btn-suggest-pes')) { px.pes = suggestPes(px); renderPesList(px); scheduleSave(); showToast('PES sugeridos'); return; }
    if (e.target.closest('#btn-gen-soap')) { px.soap = draftSoap(px); syncBoundInputs(px); scheduleSave(); showToast('Nota SOAP redactada'); return; }
    if (e.target.closest('#btn-copy-soap')) {
      const txt = `NOTA NUTRICIA — ${px.id.nombre || 'Paciente'}\n\nS:\n${px.soap.s || ''}\n\nO:\n${px.soap.o || ''}\n\nA:\n${px.soap.a || ''}\n\nP:\n${px.soap.p || ''}`;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => showToast('SOAP copiado')).catch(() => {});
    }
  });

  window.addEventListener('beforeprint', () => {
    const pv = document.getElementById('print-view');
    if (!pv.innerHTML.trim()) pv.innerHTML = buildRichHtml(currentPx(), 'integral', appState.profile);
  });
}

/* ── Boot & SW ── */
bindEvents();
bootPersistence();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
