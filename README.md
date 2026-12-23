# Presentaciones Interactivas (con Control Remoto QR)

Portal de presentaciones web estilo **Beamer (USM)** con revelación **paso a paso al hacer clic**, fórmulas matemáticas en **LaTeX (KaTeX)**, gráficos interactivos y **control remoto desde el teléfono mediante código QR** (WebRTC / PeerJS, 100% estático en **GitHub Pages**).

## Sitio en vivo (GitHub Pages)
* **Menú principal:** https://larp-vibe-coding.github.io/presentacions/
* **Control remoto directo (código manual):** https://larp-vibe-coding.github.io/presentacions/shared/remote.html
* **#1 · MAT00225 — Clases 1, 2 y 3:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-1-2/
* **#2 · MAT00225 — Clases 4, 5 y 6:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-4-5-6/
* **#3 · MAT00225 — Clases 7, 8 y 9:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-7-8-9/
* **#4 · MAT00225 — Clases 10 y 11:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-10-11/
* **#5 · MAT00225 — Clases 13, 14 y 15:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-13-14-15/
* **#6 · MAT00225 — Clases 17 y 18:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-17-18/
* **#7 · MAT00225 — Clases 19, 20 y 21:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-19-20-21/
* **#8 · MAT00225 — Clases 22, 23 y 24:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-22-23-24/
* **#9 · MAT00225 — Clases 25 y 27:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-25-27/
* **#10 · MAT00225 — Clases 28, 29 y 30:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-28-29-30/
* **#11 · MAT00225 — Clases 31, 32 y 33:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-31-32-33/
* **#12 · MAT00225 — Clases 34, 35 y 36:** https://larp-vibe-coding.github.io/presentacions/mat00225-clases-34-35-36/

---

## Estructura del repositorio

```text
.
├── index.html                  # Menú principal con todas las presentaciones
├── shared/
│   ├── styles.css              # Tema visual Beamer reutilizable (16:9 escalable)
│   ├── app.js                  # Motor de diapositivas, pasos por clic y host QR/PeerJS
│   └── remote.html             # Control remoto móvil universal
├── mat00225-clases-1-2/
│   ├── index.html              # #1 — Resumen Clases 1, 2 y 3 (14 diapositivas)
│   └── diagrams.js             # Gráficos 3D/2D en Canvas (paraboloide y curvas de nivel)
├── mat00225-clases-4-5-6/
│   ├── index.html              # #2 — Resumen Clases 4, 5 y 6 (12 diapositivas)
│   └── diagrams.js             # Superficies 3D interactivas (continuidad y derivada direccional)
├── mat00225-clases-7-8-9/
│   ├── index.html              # #3 — Resumen Clases 7, 8 y 9 (8 diapositivas)
│   └── diagrams.js             # Plano tangente, error de aproximación 3D y círculo unitario interactivo
├── mat00225-clases-10-11/
│   ├── index.html              # #4 — Resumen Clases 10 y 11 (8 diapositivas)
│   └── diagrams.js             # Gradiente interactivo, esfera implícita 3D y diagramas de árbol en vivo
├── mat00225-clases-13-14-15/
│   ├── index.html              # #5 — Resumen Clases 13, 14 y 15 (8 diapositivas)
│   └── diagrams.js             # Planos tangentes, clasificador Hessiano 3D y Lagrange interactivo
├── mat00225-clases-17-18/
│   ├── index.html              # #6 — Resumen Clases 17 y 18 (6 diapositivas, omite Precertamen 16)
│   └── diagrams.js             # Sumas de Riemann 3D y rebanadas de Fubini interactivas
├── mat00225-clases-19-20-21/
│   ├── index.html              # #7 — Resumen Clases 19, 20 y 21 (7 diapositivas)
│   └── diagrams.js             # Comparador Tipo I/II y deformación Jacobiana 2D interactiva
├── mat00225-clases-22-23-24/
│   ├── index.html              # #8 — Resumen Clases 22, 23 y 24 (7 diapositivas)
│   └── diagrams.js             # Geometría polar dA = r dr dθ, caja 3D y cilíndricas interactivas
├── mat00225-clases-25-27/
│   ├── index.html              # #9 — Resumen Clases 25 y 27 (7 diapositivas, omite Precertamen 26)
│   └── diagrams.js             # Cono esférico 3D interactivo y hélice 3D con velocidad tangente
├── mat00225-clases-28-29-30/
│   ├── index.html              # #10 — Resumen Clases 28, 29 y 30 (7 diapositivas)
│   └── diagrams.js             # Galería de campos vectoriales 2D y trabajo interactivo F·r'(t)
├── mat00225-clases-31-32-33/
│   ├── index.html              # #11 — Resumen Clases 31, 32 y 33 (7 diapositivas)
│   └── diagrams.js             # Independencia de caminos en vivo y subdivisión de Green interactiva
├── mat00225-clases-34-35-36/
│   ├── index.html              # #12 — Resumen Clases 34, 35 y 36 (8 diapositivas, omite Precertamen 37)
│   └── diagrams.js             # Orientación normal 3D en superficie y comparador Stokes/Divergencia
└── .nojekyll                   # Sirve archivos estáticos directos en GitHub Pages
```

Para agregar futuras presentaciones basta con crear una carpeta nueva (ej. `mat00225-clases-3-4/index.html`) que importe `../shared/styles.css` y `../shared/app.js`, añadir su tarjeta en `index.html` y hacer `git push`.

---

## Cómo presentar usando tu teléfono

1. Abre la presentación en tu **laptop** y presiona **`F`** para pantalla completa.
2. Presiona **`R`** (o haz clic en **Teléfono (QR)** abajo a la izquierda).
3. **Escanea el código QR** con la cámara de tu teléfono.
4. Desde el celular podrás avanzar animaciones clic a clic, ver tus notas, controlar el cronómetro, usar el puntero láser virtual y mover gráficos interactivos en vivo.

### Atajos de teclado en la laptop
| Tecla | Acción |
| --- | --- |
| `Clic` / `→` / `Espacio` | Siguiente animación o diapositiva |
| `←` / `Backspace` | Retroceder animación o diapositiva |
| `R` | Mostrar/ocultar código QR del control remoto |
| `F` | Pantalla completa |
| `O` | Vista general (y enlace para volver al menú) |
| `B` | Pantalla negra (pausa) |
