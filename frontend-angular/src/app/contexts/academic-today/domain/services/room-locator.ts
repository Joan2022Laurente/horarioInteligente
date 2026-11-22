/** Resolución de aula. Reglas de negocio extraídas de classroom-helper. */
export interface ClassroomLocation {
  readonly campus: string;
  readonly pabellon: string;
  readonly piso: number | string;
  readonly aula: string;
  readonly tipo: string;
  readonly docente: string;
}

interface EventLocationInput {
  readonly title: string;
  readonly modality: string;
  readonly metadata?: {
    readonly classroom?: string;
    readonly building?: string;
    readonly floor?: string;
    readonly environmentType?: string;
    readonly teacher?: string;
    readonly sectionId?: string;
    readonly sectionCode?: string;
  };
}

export function resolveClassroom(event: EventLocationInput, studentCampus?: string): ClassroomLocation {
  const metadata = event.metadata;
  if (metadata?.classroom && metadata.classroom.trim() !== '') {
    const rawFloor = metadata.floor || '';
    const numericFloor = parseInt(rawFloor.replace(/\D/g, ''), 10);
    const floor = !isNaN(numericFloor) && numericFloor > 0 ? numericFloor : rawFloor;
    const aula = metadata.classroom.startsWith('Aula') ? metadata.classroom : `Aula ${metadata.classroom}`;
    return {
      campus: studentCampus || metadata.building || '',
      pabellon: metadata.building || studentCampus || '',
      piso: floor,
      aula,
      tipo: metadata.environmentType || (event.modality === 'P' ? 'AULA TEÓRICA' : 'AULA VIRTUAL'),
      docente: metadata.teacher || '',
    };
  }

  const cleanTitle = (event.title || '')
    .replace(/\(\d+\)/g, '')
    .replace(/-\s*Semana\s*\d+/gi, '')
    .trim();
  return resolveClassroomByName(cleanTitle, metadata?.sectionId || metadata?.sectionCode, studentCampus);
}

function resolveClassroomByName(courseName: string, sectionCode?: string, studentCampus?: string): ClassroomLocation {
  const upper = (courseName || '').toUpperCase();
  const isLab = ['WEB', 'CLOUD', 'PROGRAMACI', 'SISTEMAS', 'LAB'].some((token) => upper.includes(token));
  return {
    campus: studentCampus || '',
    pabellon: studentCampus ? `Pabellón (${studentCampus})` : '',
    piso: '',
    aula: isLab ? 'Laboratorio' : 'Aula',
    tipo: isLab ? 'LABORATORIO DE CÓMPUTO - PC' : 'AULA TEÓRICA',
    docente: '',
  };
}
