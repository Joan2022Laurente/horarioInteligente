import { Observable } from 'rxjs';
import { Syllabus } from '../entities/syllabus.entity';

export interface SyllabusReadResult {
  readonly syllabus: Syllabus | null;
  readonly source: 'LOCAL_CACHE' | 'NETWORK' | 'NONE';
  readonly syncing: boolean;
  readonly error: string | null;
}

/** Repositorio del catálogo. Sin fallbacks que inventen contenido. */
export interface SyllabusRepositoryPort {
  observeAll(): Observable<readonly Syllabus[]>;
  read(key: string, sectionId?: string, pdfUrl?: string): Observable<SyllabusReadResult>;
  refresh(key: string, sectionId?: string, pdfUrl?: string): Observable<SyllabusReadResult>;
}
