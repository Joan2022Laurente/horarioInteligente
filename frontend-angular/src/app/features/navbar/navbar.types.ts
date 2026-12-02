/** Tipos y configuración centralizada de navegación (Desktop + Mobile Dock). */
export type NavigationTab =
  | 'today'
  | 'weekly'
  | 'courses'
  | 'networking'
  | 'marketplace'
  | 'profile';

export interface NavTabItem {
  readonly id: NavigationTab;
  readonly label: string;
  readonly mobileLabel: string;
  readonly icon: string;
  readonly dot?: boolean;
  readonly subtitle?: string;
}

/** Pestañas principales visibles en la barra superior de escritorio. */
export const DESKTOP_NAV_TABS: readonly NavTabItem[] = [
  { id: 'today', label: 'Hoy', mobileLabel: 'Hoy', icon: 'calendar-check', dot: true },
  { id: 'weekly', label: 'Horario', mobileLabel: 'Horario', icon: 'calendar' },
  { id: 'courses', label: 'Cursos', mobileLabel: 'Cursos', icon: 'book-open' },
  { id: 'networking', label: 'Study Match', mobileLabel: 'Match', icon: 'users' },
  { id: 'marketplace', label: 'Marketplace', mobileLabel: 'Tienda', icon: 'store' },
];

/** Destinos directos a la izquierda del disparador central de IA en móvil. */
export const MOBILE_DOCK_LEFT_TABS: readonly NavTabItem[] = [
  DESKTOP_NAV_TABS[0], // Hoy
  DESKTOP_NAV_TABS[1], // Horario
];

/** Destino directo a la derecha del disparador central de IA en móvil. */
export const MOBILE_DOCK_RIGHT_TAB: NavTabItem = DESKTOP_NAV_TABS[2]; // Cursos

/** Destinos agrupados en el sheet modular de Campus en móvil. */
export const MOBILE_CAMPUS_ITEMS: readonly NavTabItem[] = [
  {
    id: 'networking',
    label: 'Study Match',
    mobileLabel: 'Match',
    icon: 'users',
    subtitle: 'Conecta por cursos y ventanas libres en campus',
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    mobileLabel: 'Tienda',
    icon: 'store',
    subtitle: 'Productos, apuntes y tutorías entre estudiantes UTP',
  },
  {
    id: 'profile',
    label: 'Mi Perfil',
    mobileLabel: 'Perfil',
    icon: 'user',
    subtitle: 'Código institucional, ciclo y canales de contacto',
  },
];
