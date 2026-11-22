import { UTPEvent } from './utp-calendar.model';

export interface CourseSessionSchedule {
  dayNumber: number; // 1 = Lunes, 2 = Martes, ...
  dayName: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  modality: string;
  zoomLink?: string;
}

export interface ProcessedCourse {
  courseId: string;
  name: string;
  sectionCode: string;
  sectionId?: string;
  modalities: string[];
  zoomLink?: string;
  classLink?: string;
  syllabusUrl?: string;
  totalSessions: number;
  upcomingSessions: UTPEvent[];
  pastSessions: UTPEvent[];
  weeklySchedules: CourseSessionSchedule[];
}

export interface CourseEvaluation {
  id: string;
  courseName: string;
  sectionCode?: string;
  code: string;           // ej. APF1, PC1, EP, EC1, PROY, EF, ATI1
  fullName: string;       // ej. Avance de Proyecto Final 1
  week: number;
  weightPercent: number;  // ej. 20 (para 20%)
  modality: 'Grupal' | 'Individual';
  description: string;
  rules?: string[];       // ej. ["No aplica rezagado", "Nota mÃ­nima 12"]
}

export interface AcademicMilestone {
  title: string;
  type: 'evaluation' | 'exam' | 'closure' | 'project';
  weekNumber: number;
  description: string;
  isCurrentOrUpcoming: boolean;
  courseEvaluations?: CourseEvaluation[];
}

export interface AgentActivity {
  id: string;
  phase: 'start' | 'done' | 'error';
  tool: string;
  detail?: string;
  label: string;
  durationMs?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  suggestedActions?: string[];
  suggestions?: string[];
  action?: { type: string; payload: Record<string, unknown> };
  contextInfo?: {
    courseName?: string;
    weekNumber?: number;
    zoomLink?: string;
  };
  metadata?: Record<string, unknown>;
  activities?: AgentActivity[];
  currentActivity?: AgentActivity | null;
  isStreaming?: boolean;
}

export interface RubricLevel {
  name: string;         // ej. 'Sobresaliente', 'Notable', 'En proceso', 'Insuficiente'
  description: string;
  points: number;
}

export interface RubricCriterion {
  id: string;
  title: string;
  description: string;
  maxPoints: number;
  levels: RubricLevel[];
}

export interface AssignmentRubric {
  id: string;
  title: string;
  totalPoints: number;
  criteria: RubricCriterion[];
}

export interface CourseAssignment {
  id: string;
  courseId: string;
  courseName: string;
  sectionCode?: string;
  title: string;
  week: number;
  type: 'homework' | 'evaluation' | 'practice';
  dueDate?: string;
  isGraded: boolean;
  rubric?: AssignmentRubric;
  rubricAvailable?: boolean;
  status: 'pending' | 'submitted' | 'graded';
  submissionUrl?: string;
  contentId?: string;
  sectionId?: string;
  activityId?: string;
  instructionsHtml?: string;
  deliverablesHtml?: string;
  files?: Array<{ id?: string; name: string; url: string; size?: number }>;
  isGroup?: boolean;
  attempts?: number;
  availableFrom?: string;
  availableUntil?: string;
  homeworkStatus?: string;
  deliveredDate?: string;
  attemptNumber?: number;
  score?: number;
  activityType?: 'HOMEWORK' | 'FORUM' | string;
  classificationCategory?: string;
  evaluationSystem?: string | null;
  urgency?: string;
  daysRemaining?: number;
  courseCode?: string;
  syllabusCorrelation?: import('./task.model').SyllabusCorrelation;
}

export interface SyllabusWeekSyncContext {
  week: number;
  unitNumber: number;
  unitTitle: string;
  learningOutcome: string;
  sessionTopics: string[];
  activities: string[];
  officialEvaluation?: CourseEvaluation;
  formulaWeight?: number;
  rules?: string[];
  antiPlagiarismThreshold?: number;
}

export interface TaskWithSyllabusContext {
  task: CourseAssignment;
  syllabusContext: SyllabusWeekSyncContext;
}

