import { Injectable, signal } from '@angular/core';
import { StudentProfileEntity } from '../../domain/entities/student-profile.entity';

/** Estado del perfil. Sin valores por defecto académicos. */
@Injectable()
export class ProfileStore {
  readonly profile = signal<StudentProfileEntity | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly sessionExpired = signal(false);
  readonly phone = signal('');
  readonly socialLink = signal('');
  readonly campusLocation = signal('');
  readonly bio = signal('');
  readonly phoneError = signal<string | null>(null);
  readonly socialError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly saveSuccess = signal(false);
  readonly uploadingAvatar = signal(false);
  readonly savingAvatarColor = signal(false);
  /** Color elegido localmente: se previsualiza al instante y sólo se persiste al confirmar. */
  readonly pendingAvatarColor = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly isMcpGuideOpen = signal(false);
}
