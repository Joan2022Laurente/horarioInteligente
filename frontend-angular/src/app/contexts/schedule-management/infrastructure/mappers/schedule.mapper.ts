import { ClassSession, ScheduleInterval, UTPCurrentInterval } from '@domain/models/utp.model';

/** Traducción del ScheduleInterval del backend al intervalo del portal. */
export function intervalFromScheduleData(
  data: ScheduleInterval,
  week: number,
  totalWeeks: number,
  periodName: string,
  now: Date,
): UTPCurrentInterval {
  const dayOfWeek = now.getDay();
  const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(now);
  monday.setDate(now.getDate() + daysToMonday);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 7);

  return {
    period_name: periodName,
    week_number: week,
    total_weeks: totalWeeks,
    current_date: now.toISOString(),
    start_of_interval: monday.toISOString(),
    end_of_interval: sunday.toISOString(),
    start_of_period: data.startDate ? String(data.startDate) : now.toISOString(),
    end_of_period: data.endDate ? String(data.endDate) : now.toISOString(),
    events: (data.classes || []).map((c: ClassSession) => ({
      id: c.id,
      title: `${c.courseName.toUpperCase()}${c.section && c.section !== 'Sección Única' ? ' (' + c.section + ')' : ''} (Semana ${week}) - Sesión`,
      modality: c.modality ?? '',
      type: 'SESSION',
      startAt: typeof c.startAt === 'string' ? c.startAt : c.startAt ? String(c.startAt) : '',
      finishAt: typeof c.finishAt === 'string' ? c.finishAt : c.finishAt ? String(c.finishAt) : '',
      metadata: {
        courseId: c.courseCode,
        courseName: c.courseName,
        sectionCode: c.section,
        sectionId: c.sectionId || (c.classLink ? c.classLink.match(/\/section\/([a-f0-9\-]+)/i)?.[1] : undefined),
        classroom: c.classroom,
        building: c.building,
        floor: c.floor,
        environmentType: c.environmentType,
        teacher: c.teacher,
        zoomLink: c.zoomLink,
        classLink: c.classLink,
        syllabusUrl: c.syllabusUrl,
      },
    })),
  };
}
