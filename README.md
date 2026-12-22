# NutriStudio — Suite Personal de Nutrición y Entrenamiento (PWA)

Tu propia alternativa gratuita y offline a **Avena.io** y **NutriMind**, hecha para abrir e instalar directo en tu teléfono (sin suscripciones, tus datos viven en tu dispositivo).

**App en vivo:** https://packobatemann.github.io/cuaderno-nutricion/

## Módulos incluidos (6 pestañas)
1. **Inicio:** Perfil de tu consultorio (se estampa en tus `.docx` y WhatsApp), estadísticas rápidas, tarjetas de pacientes con buscador/filtro por objetivo y **agenda de consultas** con recordatorio por WhatsApp.
2. **Expediente (HCN):** Ficha de identificación, antecedentes, signos clínicos por región, vitales, paraclínicos dinámicos, antropometría ISAK con diámetros óseos, **Somatocarta Heath-Carter (SVG)**, **historial y gráfica de evolución**, hábitos, dieta habitual y frecuencia semanal.
3. **Cálculo (R24 & SMAE):** Recordatorio 24 h con buscador rápido, los **17 grupos oficiales del SMAE**, resumen 4-4-9 con adecuación, ecuaciones energéticas (Mifflin-St Jeor, Valencia México, Harris-Benedict, OMS/FAO, Katch-McArdle) con opción de **sumar el gasto de la rutina por METs**, dietosintético, tiempos de comida y botón **`Auto-cuadrar equivalentes SMAE`**.
4. **Menú:** Plantillas rápidas de 7 días (+ guardar las tuyas), **recetario interactivo** con 24+ recetas y *“Mis recetas”* (inserción en 1 toque al día/tiempo que elijas), **protocolo de suplementación**, ficha, recomendaciones, guía de intercambios SMAE y menú semanal Lunes–Domingo.
5. **Entreno:** Plantillas de rutina en 1 clic (*Full Body 3d*, *Torso/Pierna 4d*, *Push/Pull/Legs 5d*, *En Casa 4d*, *Cardio + Core 4d*), cálculo automático de **kcal por sesión y semana (METs)**, meta de pasos (NEAT), biblioteca de **45+ ejercicios**, botón **`⇄ Intercambiar ejercicio`** por patrón de movimiento y enlace directo de video de técnica.
6. **SOAP & PES:** Múltiples diagnósticos PES con sugerencia automática y nota `S · O · A · P` autogenerable (incluye dieta, rutina de ejercicio y suplementación).

## Exportación y guardado seguro
- **Guardado automático de doble capa:** `IndexedDB` + `localStorage`, con volcado inmediato al salir o cerrar la app (`visibilitychange`, `pagehide`, `beforeunload`) y respaldo/importación `.json`.
- **Word (`.docx`) real (OpenXML):** 3 modos — *Plan Integral (Dieta + Rutina + Suplementos + Intercambios)*, *Solo Dieta* y *HCN Completa*.
- **WhatsApp, Copiar con tablas e Imprimir / PDF.**

> El paciente precargado (`Elena Morales Vega`) es un caso ficticio educativo.
