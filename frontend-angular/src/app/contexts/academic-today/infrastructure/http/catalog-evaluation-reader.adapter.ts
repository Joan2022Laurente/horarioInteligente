import { Injectable } from '@angular/core';
import { getDynamicStudentEvaluations } from '@data/schedule-parser';
import { getCachedSyllabus } from '@data/syllabus/client-storage';
import { getSyllabusWeekContext } from '@data/syllabus-engine';
import { EvaluationReaderPort } from '../../domain/ports/evaluation-reader.port';
import { TodayEvaluation } from '../../domain/entities/today-evaluation.entity';
import { toTodayEvaluation } from '../mappers/today.mapper';

/** Adaptador de evaluaciones: lee el catálogo de sílabos con aislamiento por alumno. */
@Injectable()
export class CatalogEvaluationReader implements EvaluationReaderPort {
  read(enrolledKeys: ReadonlySet<string>, week: number): readonly TodayEvaluation[] {
    return getDynamicStudentEvaluations(new Set(enrolledKeys))
      .map((evaluation) => toTodayEvaluation(evaluation, this.topicsFor(evaluation.courseName, week)))
      .sort((a, b) => a.week - b.week);
  }

  private topicsFor(courseName: string, week: number): string {
    const syllabus = getCachedSyllabus(courseName);
    const session = syllabus?.weeklySchedule?.find((entry) => entry.week === week);
    if (session) {
      if (session.topic) return session.topic;
      if (session.topics && session.topics.length > 0) return session.topics.join(', ');
    }
    const context = getSyllabusWeekContext(courseName, week);
    return context.sessionTopics.length > 0 ? context.sessionTopics.join(', ') : '';
  }
}
