/** Rúbrica oficial del contexto. Sin criterios inventados: si no viene, es null. */
export interface TodayRubricLevel {
  readonly name: string;
  readonly description: string;
  readonly points: number;
}

export interface TodayRubricCriterion {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly maxPoints: number;
  readonly levels: readonly TodayRubricLevel[];
}

export interface TodayRubric {
  readonly id: string;
  readonly title: string;
  readonly totalPoints: number;
  readonly criteria: readonly TodayRubricCriterion[];
}

export interface TodayTask {
  readonly id: string;
  readonly title: string;
  readonly courseName: string;
  readonly week: number;
  readonly activityType: 'HOMEWORK' | 'FORUM' | string;
  readonly isGraded: boolean;
  readonly evaluationSystem: string | null;
  readonly status: 'pending' | 'submitted' | 'graded';
  readonly delivered: boolean;
  readonly dueDate: string | null;
  readonly urgency: string | undefined;
  readonly daysRemaining: number | undefined;
  readonly instructionsHtml: string | null;
  readonly rubric: TodayRubric | null;
  readonly unitTitle: string;
  readonly sessionTopics: readonly string[];
  readonly officialEvaluationCode: string | null;
  readonly formulaWeight: number | undefined;
}
