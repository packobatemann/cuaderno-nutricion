# Cuaderno Clínico Nutricional (PWA)

Aplicación móvil instalable para estudiantes y profesionales de nutrición. Combina Historia Clínica Nutricional (estilo Word) con hoja de cálculo dietética en tiempo real (estilo Excel + SMAE).

**Abrir en tu teléfono:** https://packobatemann.github.io/cuaderno-nutricion/

## Qué incluye
- **Instalable como app (PWA):** En Android (Chrome → *Instalar aplicación*) o iPhone (Safari → *Compartir → Agregar a pantalla de inicio*). Funciona incluso sin internet.
- **Guardado automático de doble capa:** Cada cambio se guarda en `localStorage` y en `IndexedDB`, con volcado inmediato al salir o cerrar la pestaña (`visibilitychange`, `pagehide`, `beforeunload`).
- **Múltiples pacientes:** Expedientes ilimitados guardados en tu dispositivo, buscador, duplicado para consultas subsecuentes y respaldo/importación en `.json`.
- **Historia Clínica completa:** Ficha de identificación, antecedentes, signos clínicos por región, vitales, bioquímicos dinámicos, antropometría (IMC, peso ideal/ajustado, ICC, ICE, complexión, sumatorias de pliegues y % de grasa con Durnin & Womersley, Faulkner o Yuhasz), hábitos, dieta habitual y frecuencia semanal.
- **R24 y SMAE en vivo:** 17 grupos oficiales del SMAE, buscador rápido de alimentos, resumen 4-4-9 con adecuación, ecuaciones energéticas (Mifflin-St Jeor, Valencia México, Harris-Benedict, OMS/FAO, Katch-McArdle), cuadro dietosintético, tiempos de comida y matriz de equivalentes por tiempo.
- **PES, SOAP y Plan de 7 días:** Diagnósticos PES múltiples, redacción automática de nota SOAP, ficha del paciente y menú semanal Lunes–Domingo.
- **Exportación real a Word (`.docx`):** Genera archivos `.docx` OpenXML nativos (Expediente Completo o Solo Plan del Paciente), con soporte para compartir directo por WhatsApp/Archivos/Word (`navigator.share`), copiar tablas con formato e imprimir/guardar PDF.

> Los datos de pacientes se almacenan únicamente de forma local en tu dispositivo. El expediente precargado (`Elena Morales Vega`) es un caso ficticio de ejemplo.
