---
target: Mi QR fijo (/mi-qr)
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/claude/build/super-codi/app/mi-qr/page.tsx"
target_fingerprint: "sha256:5f1846f7aac79e51bcac4b4baeb9ec73ebe51b7e82fd184cdd7c9aa1f48085aa"
target_path: /home/claude/build/super-codi/app/mi-qr/page.tsx
timestamp: 2026-12-02T17-23-28Z
slug: app-mi-qr-page-tsx
---
Method: dual-agent (A: diseño y UX · B: detector y navegador)

## Design Health Score — /mi-qr (Mi QR fijo), 29/40, Bueno (antes 20/40)
| # | Heurística | Nota | Problema clave |
|---|---|---|---|
| 1 | Visibilidad del estado | 3 | El destello va de verde a casi el mismo verde: un 2º pago de igual monto no se nota pasado 1 s |
| 2 | Mundo real | 4 | "Cobrado hoy", "Monto libre", 12 h; "Folio"/"Concepto" suenan a oficina |
| 3 | Control y libertad | 3 | Borrar confirma con "No" por defecto; no se puede deshacer |
| 4 | Consistencia | 2 | Encabezado "SUPERCODI" vs letrero "EFDI"; naranja principal en Imprimir y en "No, conservar" |
| 5 | Prevención de errores | 3 | Letrero avisa "revisa el monto"; el texto de borrar no dice que el papel sigue cobrando |
| 6 | Reconocer vs recordar | 3 | El folio, que distingue pagos iguales, está oculto |
| 7 | Flexibilidad | 2 | Sonido apagado por defecto; sin vista de caja de pantalla completa |
| 8 | Minimalismo | 3 | Limpio arriba; botón de sonido de 56 px ocupa lugar privilegiado |
| 9 | Recuperación de errores | 3 | role=alert y aviso de sin conexión claros |
| 10 | Ayuda | 3 | Falta ayuda para imprimir (tamaño, dónde pegar) |

## Priority issues
- [P1] Dos pagos del mismo monto en el mismo minuto no se distinguen. Fix: numerar pagos del día ("Pago 3 de hoy", "#3"), hora con segundos, insignia "NUEVO" ~10 s. clarify + harden.
- [P1] Señal de llegada débil (destello de bajo contraste, sonido apagado, iPhone no vibra). Fix: destello de alto contraste ~3 s, banner "✓ Llegaron $75" hasta tocar, sonido pedido una vez al generar el QR. animate + bolder.
- [P1] Texto de borrar ambiguo con dinero: el papel sigue cobrando pero EFDI ya no lo mostrará. Fix: decirlo explícito y pedir quitar el papel. clarify.
- [P2] Recién generado, "Imprimir letrero" queda a y=1147 (pliegue 671). Fix: paso "1. Imprime tu letrero" arriba, botones apilados. layout.
- [P2] Letrero impreso en columna angosta con fondo crema (main max-w-md). Fix: en print, main sin max-width/fondo/sombra; título más grande. polish.

Detector: 0 problemas de contraste; 0 botones < 44 px; impresión = 1 hoja solo con el letrero. Quedan nested-cards (falso positivo: tarjetas dentro del contenedor de página) y cream-palette (fondo de marca deliberado).
