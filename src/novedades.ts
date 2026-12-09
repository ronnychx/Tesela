// Historial de versiones que se enseña en la app (Ajustes → Novedades).
// Al publicar una versión: sube VERSION en web.ts y añade su entrada arriba del todo.
export const NOVEDADES: { v: string; fecha: string; items: string[] }[] = [
  {
    v: 'beta 0.4',
    fecha: '9 dic 2026',
    items: [
      'La prioridad del día ahora es dorada: al tocarla se abre en grande para escribirla, y completarla tiene celebración.',
      'Puedes editar tus hábitos y objetivos desde su detalle.',
      'Foto de perfil: toca tu inicial en Perfil.',
      'Si aún no tienes nada creado, Hoy te recibe con un «¿Empezamos?».',
      'Se ve bien en móviles pequeños, tablets y ordenador, con barra lateral en pantallas grandes.',
      '«Comparte tu progreso» para sacar la imagen de tu recap.',
    ],
  },
  {
    v: 'beta 0.3',
    fecha: '9 dic 2026',
    items: [
      'Cuenta con código por email, sin contraseñas. Tus datos se guardan en la nube y se sincronizan entre tus dispositivos.',
      'Si ya usabas Tesela, al entrar se suben tus hábitos y marcas. No se pierde nada.',
      'Aviso cuando hay una versión nueva, con un botón para actualizar.',
      'Este apartado de novedades.',
    ],
  },
  {
    v: 'beta 0.2',
    fecha: '9 dic 2026',
    items: [
      'Pantalla de arranque con el logo y bienvenida de cinco pasos.',
      'Ajustes: nombre, inicio de semana, reducir animaciones y copias de seguridad.',
      'Animaciones en pantallas, hojas, marcas y barras.',
      'Instalable en el móvil y abre sin conexión.',
    ],
  },
  {
    v: 'beta 0.1',
    fecha: '9 dic 2026',
    items: ['Primera versión: Hoy, prioridad del día, hábitos, objetivos y recaps para stories.'],
  },
];
