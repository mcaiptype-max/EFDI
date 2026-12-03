---
target: Mi QR fijo (/mi-qr)
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 4
target_identity: "file:/home/claude/build/super-codi/app/mi-qr/page.tsx"
target_fingerprint: "sha256:624f18451272cd1180d461450fcd99b1ca277af235ee905c5bb1656186c3d634"
target_path: /home/claude/build/super-codi/app/mi-qr/page.tsx
timestamp: 2026-12-02T18-33-17Z
slug: app-mi-qr-page-tsx
---
Method: tres evaluaciones independientes — impeccable critique A (diseño) + design:design-critique, impeccable critique B (detector y navegador), design:accessibility-review (WCAG 2.1 AA con axe-core)

## Design Health Score — /mi-qr (Mi QR fijo), 27/40, Bueno (20 → 29 → 27; evaluador distinto y más estricto)
| # | Heurística | Nota | Problema clave |
|---|---|---|---|
| 1 | Visibilidad del estado | 3 | "Cobrado hoy" queda cortado por la barra inferior; lista bajo el pliegue |
| 2 | Mundo real | 3 | "Folio …0003" no aparece en el banco del cliente |
| 3 | Control y libertad | 3 | "Cerrar" de la franja lejos del pulgar (toda la franja sí se toca) |
| 4 | Consistencia | 2 | "QR fijo" vs "QR con monto fijo"; Inicio dice "Generar mi QR fijo" aunque ya exista; la sección del QR cambia de lugar |
| 5 | Prevención de errores | 3 | Nada ayuda con el error del cero salvo verlo grande |
| 6 | Reconocer vs recordar | 3 | Tarjeta y franja sin segundos; solo la lista los trae |
| 7 | Flexibilidad | 2 | Sin corte del día ni compartir total; simulador a 3 pantallas |
| 8 | Minimalismo | 2 | Encabezado de 162 px en modo caja; botón de sonido en espacio prime |
| 9 | Recuperación de errores | 3 | Buenos avisos de sin conexión y sonido bloqueado |
| 10 | Ayuda | 3 | Ayudas plegables bien puestas |

## Priority issues
- [P0] Lector de pantalla: un 2.º pago del mismo monto en el mismo minuto NO se anuncia (texto idéntico) y si llegan 2 pagos en una consulta solo se anuncia 1 (WCAG 4.1.3). Fix: anunciar todos, con número de pago y segundos, vaciando la región antes. harden.
- [P1] Modo caja no cabe: "Cobrado hoy" cortado por la barra (y 586-682 vs 671). Fix: encabezado compacto ~56 px, sonido como interruptor pequeño. distill/layout.
- [P1] Nombres y estado: "fijo" con dos significados; Inicio siempre dice "Generar"; voz de comprador en Inicio. clarify.
- [P1] Foco de teclado: al abrir Borrar o cerrar la franja el foco se pierde; Escape no cierra; barra fija tapa el foco (WCAG 2.4.3/2.4.7). harden.
- [P1] Reflow y contraste: a 320 px / texto 200 % el monto y la hora se salen; texto white/85 4.09:1 durante el destello; borde del campo DEMO 1.52:1 (WCAG 1.4.10/1.4.4/1.4.3/1.4.11). harden + colorize.
- [P2] La sección del QR salta de lugar con el primer pago; falta "Paso 2"; franja a 16 px del borde (space-y-4). layout + polish.

Detector: 9 avisos de estilo (etiqueta "EFDI" sobre el título ×3, tarjetas anidadas, fondo crema) + contraste solo durante el destello. axe-core: 0 violaciones en reposo; 1 (contraste del destello). Impresión: 1 hoja carta completa en blanco. 0 botones < 44 px.
