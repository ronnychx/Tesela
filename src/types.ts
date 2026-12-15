import { ColorKey } from './theme';

export type Frequency = { kind: 'daily' } | { kind: 'weekly'; times: number } | { kind: 'days'; days: number[] }; // days: 0 = lunes … 6 = domingo

export type Member = { name: string; marks: string[] }; // otros miembros (ejemplo, sin servidor)

export type Habit = {
  id: string;
  name: string;
  color: ColorKey;
  freq: Frequency;
  unit?: string; // dato opcional: km, páginas, kg…
  shared?: { members: Member[]; since: string };
  createdAt: string;
  archived?: boolean;
  metaId?: string; // meta hacia la que va (una sola). Su color es un tono del de la meta
  remind?: string; // hora del recordatorio (hh:mm), solo los días que toca y si no está hecho
  ancla?: string; // «Después de…»: el momento del día al que va pegado (sin hora): «cenar», «el café»
  minimo?: string; // «En un día malo, aunque sea…»: la versión mínima, que cuenta igual («2 páginas»)
};

// Meta: algo que quieres conseguir. Sin números: se cierra una vez (conseguida o dejada).
export type Meta = {
  id: string;
  name: string;
  why?: string; // «¿para qué?», opcional
  date?: string; // fecha opcional (AAAA-MM-DD)
  color: ColorKey; // color base; sus hábitos llevan tonos de él
  createdAt: string;
  closed?: { date: string; how: 'done' | 'left'; habits?: string[] }; // habits: los que iban hacia ella al cerrarla
  askedOn?: string; // último día en que se preguntó «¿la conseguiste?» al llegar la fecha
  ojos?: { uno?: string; dos?: string }; // daruma: día en que se pintó cada ojo (uno al empezar, dos al conseguirla)
  carta?: Carta; // carta a tu yo del futuro: se abre el día que la consigues
};
export type Carta = { texto: string; at: string; leida?: string; respuesta?: string };

// value/unit: el dato del día (unit solo si el hábito no tiene unidad propia: sale de «¿Qué hiciste?»)
export type Mark = { habitId: string; date: string; value?: number; unit?: string; note?: string; at?: string; min?: boolean }; // at: momento en que se marcó (ISO), solo si se marcó el mismo día. min: hecho en su versión mínima (cuenta igual)

export type Goal = {
  id: string;
  name: string;
  color: ColorKey;
  period: 'week' | 'month' | 'deadline';
  target?: number; // meta numérica (3 libros, 20 km)
  unit?: string;
  deadline?: string; // para objetivos con fecha límite
  createdAt: string;
  archived?: boolean;
};

export type GoalEntry = { id?: string; goalId: string; date: string; amount: number };

export type Priority = { date: string; text: string; done: boolean };

export type Settings = {
  weekStart: 'lun' | 'dom';
  reduceMotion: boolean;
  avisos?: boolean; // avisos de recap listo y de fechas de metas (por defecto, sí)
  recapHidden?: string[]; // hábitos y objetivos que no salen en el recap ni en la imagen para stories
};

export type State = {
  v: 1;
  name: string;
  habits: Habit[];
  marks: Mark[];
  metas: Meta[];
  goals: Goal[]; // objetivos antiguos: se convierten en metas al cargar
  entries: GoalEntry[];
  priorities: Priority[];
  demo: boolean;
  settings: Settings;
  onboarded: boolean;
  focus?: string; // qué persigue (bienvenida)
  obstacle?: string; // su mayor obstáculo (bienvenida)
  unmarked?: Record<string, string>; // «hábito|fecha» → cuándo se desmarcó (para que una marca quitada no vuelva al sincronizar)
  deleted?: string[]; // ids de hábitos y objetivos borrados (para que no reaparezcan al sincronizar)
  seenVersion?: string; // última versión cuyas novedades ha visto
  avatar?: string; // foto de perfil (imagen pequeña en data URL)
  betaPending?: boolean; // tiene pendiente ver el aviso de «esto es una beta» (solo usuarios nuevos)
  gender?: 'm' | 'f' | 'n'; // para el saludo: «Bienvenido», «Bienvenida» u «Hola de nuevo»
  onboardedAt?: string; // día en que terminó la bienvenida (AAAA-MM-DD)
  installedAt?: string; // día en que se abrió por primera vez como app instalada (en cualquier dispositivo)
  hitos?: Record<string, number>; // último hito del contador ya celebrado, por hábito
  palabras?: Record<string, Palabra>; // «Tu palabra del año» (kakizome), por año: «2027» → palabra y su trazo
  firstWeekSeen?: boolean; // ya vio (o cerró) la tarjeta de su primera semana
  installNudge?: { closed: number; at?: string }; // veces que cerró el aviso de instalar, y cuándo
};

// Kakizome: la primera escritura del año. Una palabra y un trazo de pincel que la sella.
// trazo: puntos x,y seguidos (0–1000) dentro de la caja de la palabra, en el orden en que se dibujaron
export type Palabra = { w: string; at: string; trazo?: number[] };
