# NutriIA — Suite Personal de Nutrición, Pliegues y Entrenamiento (PWA)

Tu propia alternativa gratuita y offline a **Avena.io** y **NutriMind**, hecha para abrir e instalar directo en tu teléfono (sin suscripciones, tus datos viven en tu dispositivo).

**App en vivo:** https://packobatemann.github.io/cuaderno-nutricion/

## Novedades v3 (`NutriIA`)
- **% de Grasa inteligente (2, 4 y 6 pliegues + Siri):** Slaughter 2 pliegues (*PCT + PCSE* / *PCT + Pantorrilla*), **2 pliegues + Siri** (*Sloan / Wilmore / Durnin 2p*), **Durnin & Womersley 4 pliegues + Siri** (acepta *Supraespinal* si falta *PCSI*), Petroski 4p + Siri, Faulkner 4p y Yuhasz 6p. Muestra comparativa en chips para alternar en 1 toque y nunca se queda en blanco si falta la edad (usa 25a con aviso claro).
- **Diseño cálido por colores + fondo de nutrición:** 6 temas naturales (salvia, terracota, miel, azul petróleo, oliva y ciruela) con bordes más nítidos e ilustraciones sutiles de nutrición en el fondo (aguacate, manzana, zanahoria, cítrico, trigo, cinta métrica y mancuerna).
- **Asistente `NutriIA` integrado:** Copiloto local 100% offline para revisar expedientes, capturar datos por dictado/texto libre, auto-armar dieta + equivalentes SMAE, sugerir rutina, redactar PES + SOAP, explicar la Somatocarta y navegar por la interfaz (con opción de conectar tu propia API Key de Gemini).

## Módulos incluidos (6 pestañas)
1. **Inicio:** Perfil de tu consultorio, estadísticas, tarjetas de pacientes con buscador/filtro por objetivo y **agenda de consultas** con recordatorio por WhatsApp.
2. **Expediente (HCN):** Ficha, antecedentes, signos clínicos, vitales, paraclínicos dinámicos, antropometría ISAK, **% de grasa comparativo (2/4/6 pliegues)**, **Somatocarta Heath-Carter con explicación y cálculo parcial**, **evolución**, hábitos y frecuencia semanal.
3. **Cálculo (R24 & SMAE):** Recordatorio 24 h, **17 grupos oficiales del SMAE**, resumen 4-4-9, ecuaciones GEB/GET (Mifflin-St Jeor, Valencia México, Harris-Benedict, OMS/FAO, Katch-McArdle) con opción de **sumar gasto METs**, dietosintético y botón **`Auto-cuadrar equivalentes SMAE`**.
4. **Menú:** Plantillas 7 días, **recetario interactivo** con 24+ recetas y *“Mis recetas”*, **protocolo de suplementación**, ficha, recomendaciones, guía de intercambios SMAE y menú Lunes–Domingo.
5. **Entreno:** Plantillas de rutina en 1 clic, cálculo automático de **kcal por sesión y semana (METs)**, meta de pasos (NEAT), biblioteca de **45+ ejercicios**, intercambio **`⇄`** y enlace de video de técnica.
6. **SOAP & PES:** Múltiples diagnósticos PES con sugerencia automática y nota `S · O · A · P` autogenerable.

## Exportación y guardado seguro
- **Guardado automático de doble capa:** `IndexedDB` + `localStorage` con volcado al salir o cerrar (`visibilitychange`, `pagehide`, `beforeunload`) y respaldo/importación `.json`.
- **Word (`.docx`) real (OpenXML):** 3 modos — *Plan Integral*, *Solo Dieta* y *HCN Completa*.
- **WhatsApp, Copiar con tablas e Imprimir / PDF.**

> El paciente precargado (`Elena Morales Vega`) es un caso ficticio educativo.
