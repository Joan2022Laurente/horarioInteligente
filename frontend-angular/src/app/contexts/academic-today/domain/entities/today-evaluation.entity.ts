/** Evaluación oficial leída del catálogo de sílabos del estudiante. */
export interface TodayEvaluation {
  readonly id: string;
  readonly code: string;
  readonly fullName: string;
  readonly week: number;
  readonly weightPercent: number;
  readonly courseName: string;
  readonly sectionCode: string;
  readonly description: string;
  readonly topics: string;
}
