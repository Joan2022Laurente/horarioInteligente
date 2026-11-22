import { Injectable } from '@angular/core';
import { getCachedSyllabus } from '@data/syllabus/client-storage';
import { SyllabusFacts } from '../../domain/entities/class-detail.entity';
import { SyllabusFactsReader } from '../../domain/ports/syllabus-facts-reader.port';

@Injectable()
export class CachedSyllabusFactsReader implements SyllabusFactsReader {
  read(courseName: string, week: number): SyllabusFacts {
    const syllabus = getCachedSyllabus(courseName);
    const session = syllabus?.weeklySchedule?.find((entry) => entry.week === week);
    const evaluation = syllabus?.evaluations?.find((entry) => entry.week === week);
    return {
      topic: session?.topic || (session?.topics?.length ? session.topics.join(', ') : null),
      evaluation: evaluation
        ? { type: evaluation.type, description: evaluation.description || '', weightPercent: evaluation.weightPercent }
        : null,
    };
  }
}
