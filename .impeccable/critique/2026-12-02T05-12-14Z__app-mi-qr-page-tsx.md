---
target: Mi QR fijo (/mi-qr)
total_score: 20
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:/home/claude/build/super-codi/app/mi-qr/page.tsx"
target_fingerprint: "sha256:9d11530abc4253fe654bbca09c6fe0413f9c376eb76a17d229bc4b4215a36528"
target_path: /home/claude/build/super-codi/app/mi-qr/page.tsx
timestamp: 2026-12-02T05-12-14Z
slug: app-mi-qr-page-tsx
---
Method: dual-agent (A: diseño y UX · B: detector y navegador)

## Design Health Score — /mi-qr (Mi QR fijo), 20/40, Aceptable
| # | Heurística | Nota | Problema clave |
|---|---|---|---|
| 1 | Visibilidad del estado | 2 | El pago nuevo aparece en silencio a ~1,400 px, fuera de vista; "En vivo" en texto chico |
| 2 | Mundo real | 3 | Buena metáfora de efectivo, pero muestra "Supabase", "Pey demo-…", "Transacción", "webhook" |
| 3 | Control y libertad | 1 | "Borrar mi QR" borra con un toque, sin confirmar ni deshacer |
| 4 | Consistencia | 2 | Marca "SUPERCODI" vs EFDI; botón de borrar pesa igual que "Ver mi negocio"; nav sin pestaña activa |
| 5 | Prevención de errores | 1 | Nada advierte que borrar inutiliza el QR impreso; el letrero no previene el error del cero |
| 6 | Reconocer vs recordar | 3 | Íconos con etiqueta |
| 7 | Flexibilidad | 2 | Sin "modo caja"; hay que hacer scroll para ver el último pago |
| 8 | Estética y minimalismo | 1 | 6 bloques de texto explicativo con QR; 10 controles visibles |
| 9 | Recuperación de errores | 2 | Errores genéricos; si se cae la red, pasa a local sin avisar |
| 10 | Ayuda | 3 | Mucha ayuda bien escrita, pero siempre abierta |

## Priority issues
- [P0] La confirmación de pago no se ve de un vistazo (último pago a ~1,400 px; sin sonido, vibración ni animación; sin aria-live). Fix: "modo caja" con último pago gigante arriba, señal de llegada, Wake Lock. layout + animate.
- [P1] Imprimir sin CSS de impresión: imprime toda la app, no un letrero. Fix: letrero imprimible para el cliente (QR grande, 3 pasos, "revisa el monto"). harden + typeset.
- [P1] "Borrar mi QR" destructivo, sin confirmación y al alcance del pulgar. Fix: mover a Opciones + confirmación con consecuencia. harden + distill.
- [P1] Contraste insuficiente para el sol: botón principal blanco/naranja 2.34:1; eyebrow 1.89:1; DEMO 2.59:1; Pagado 3.0:1; bordes 1.32:1. colorize + audit.
- [P2] Exceso de texto, simulador DEMO en el mejor lugar, CTA del estado vacío bajo la nav, jerga técnica. distill + clarify.

Detector (URL scan 360x740): /mi-qr 5→9→11 hallazgos según el estado; low-contrast real; cream-palette y nested-cards = falsos positivos/estilo. Sin @media print, sin aria-live, input del monto sin etiqueta, links de la nav de 37-40 px de ancho, falta favicon.
