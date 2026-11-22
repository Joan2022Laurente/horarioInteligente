/** Periodo vigente real. Ausencia explícita si el horario no lo certifica. */
export interface PeriodReaderPort {
  periodName(): string | null;
  week(): number | null;
  totalWeeks(): number | null;
}
