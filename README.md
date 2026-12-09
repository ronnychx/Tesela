# Tesela

App de hábitos y objetivos: marcas tus hábitos cada día, fijas una prioridad y a final de mes recibes tu recap.

Beta 0.2 · web app instalable (PWA) hecha con Expo. Los datos se guardan en el propio dispositivo.

- `npm ci` y `npm run build` generan la web en `dist/`.
- Vercel publica automáticamente cada cambio en `main` (configuración en `vercel.json`).
- `src/`: pantallas, datos (`store.tsx`), animaciones (`motion.tsx`) y utilidades de la web instalable (`web.ts`).
