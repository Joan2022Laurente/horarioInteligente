import { Observable } from 'rxjs';
import { ProfileDraft, StudentProfileEntity } from '../entities/student-profile.entity';

/** Repositorio de perfil. Las mutaciones sólo se reflejan con confirmación del servidor. */
export interface ProfileRepositoryPort {
  read(): Observable<StudentProfileEntity | null>;
  update(draft: ProfileDraft): Observable<StudentProfileEntity | null>;
  uploadAvatar(file: File): Promise<string>;
  logout(): void;
}
