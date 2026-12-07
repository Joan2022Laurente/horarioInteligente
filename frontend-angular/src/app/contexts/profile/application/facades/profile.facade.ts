import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { PROFILE_REPOSITORY } from '../../profile.tokens';
import { ProfileRepositoryPort } from '../../domain/ports/profile-repository.port';
import { CampusLocation, PhoneNumber, SocialLink } from '../../domain/value-objects/profile-value-objects';
import { ProfileStore } from '../stores/profile.store';

/** Única API de la vista Perfil. */
@Injectable()
export class ProfileFacade {
  private readonly store = inject(ProfileStore);
  private readonly repository = inject(PROFILE_REPOSITORY) as ProfileRepositoryPort;
  private successTimer: ReturnType<typeof setTimeout> | null = null;

  readonly profile = this.store.profile.asReadonly();
  readonly loading = this.store.loading.asReadonly();
  readonly loadError = this.store.loadError.asReadonly();
  readonly sessionExpired = this.store.sessionExpired.asReadonly();
  readonly phone = this.store.phone.asReadonly();
  readonly socialLink = this.store.socialLink.asReadonly();
  readonly campusLocation = this.store.campusLocation.asReadonly();
  readonly bio = this.store.bio.asReadonly();
  readonly phoneError = this.store.phoneError.asReadonly();
  readonly socialError = this.store.socialError.asReadonly();
  readonly saving = this.store.saving.asReadonly();
  readonly saveSuccess = this.store.saveSuccess.asReadonly();
  readonly uploadingAvatar = this.store.uploadingAvatar.asReadonly();
  readonly savingAvatarColor = this.store.savingAvatarColor.asReadonly();
  readonly pendingAvatarColor = this.store.pendingAvatarColor.asReadonly();
  readonly effectiveAvatarColor = computed(
    () => this.store.pendingAvatarColor() ?? this.store.profile()?.avatarColor ?? 'cream',
  );
  readonly avatarColorDirty = computed(() => {
    const saved = this.store.profile()?.avatarColor ?? 'cream';
    return (this.store.pendingAvatarColor() ?? saved) !== saved;
  });
  readonly error = this.store.error.asReadonly();
  readonly isMcpGuideOpen = this.store.isMcpGuideOpen.asReadonly();

  initialize(): void {
    this.store.loading.set(true);
    this.store.loadError.set(null);
    this.store.sessionExpired.set(false);
    this.repository.read().subscribe({
      next: (profile) => {
        this.store.loading.set(false);
        if (!profile) {
          this.store.loadError.set('No se encontró información del estudiante en el servidor.');
          return;
        }
        this.store.profile.set(profile);
        this.store.pendingAvatarColor.set(profile.avatarColor ?? 'cream');
        this.store.phone.set(profile.phone ?? '');
        this.store.socialLink.set(profile.socialLink ?? '');
        this.store.campusLocation.set(profile.campusLocation ?? '');
        this.store.bio.set(profile.bio ?? '');
      },
      error: (err: unknown) => {
        this.store.loading.set(false);
        const status = err instanceof HttpErrorResponse ? err.status : 0;
        if (status === 401 || status === 403) {
          this.store.sessionExpired.set(true);
          this.store.loadError.set('Tu sesión institucional expiró o no pudo validarse. Inicia sesión nuevamente para ver y editar tu perfil.');
          return;
        }
        this.store.loadError.set('No fue posible conectar con el servidor para cargar tu perfil.');
      },
    });
  }

  setPhone(value: string): void {
    this.store.phone.set(value);
    this.store.saveSuccess.set(false);
    const result = PhoneNumber.tryCreate(value);
    this.store.phoneError.set(result.ok ? null : 'Ingresa un número de 9 dígitos que comience con 9 (Perú).');
  }

  setSocialLink(value: string): void {
    this.store.socialLink.set(value);
    this.store.saveSuccess.set(false);
    const result = SocialLink.tryCreate(value);
    this.store.socialError.set(result.ok ? null : 'Pega un enlace completo que empiece con http:// o https://');
  }

  setCampusLocation(value: string): void {
    this.store.campusLocation.set(value);
    this.store.saveSuccess.set(false);
  }

  setBio(value: string): void {
    this.store.bio.set(value);
    this.store.saveSuccess.set(false);
  }

  save(): void {
    const phone = PhoneNumber.tryCreate(this.store.phone());
    const social = SocialLink.tryCreate(this.store.socialLink());
    const campus = CampusLocation.tryCreate(this.store.campusLocation());
    if (!phone.ok || !social.ok || !campus.ok) {
      this.store.error.set('Revisa los campos marcados antes de guardar.');
      return;
    }
    this.store.saving.set(true);
    this.store.error.set(null);
    this.store.saveSuccess.set(false);
    this.repository.update({
      phone: phone.value?.digits ?? null,
      socialLink: social.value?.value ?? null,
      campusLocation: campus.value?.value ?? null,
      bio: this.store.bio().trim(),
    }).subscribe({
      next: (saved) => {
        this.store.saving.set(false);
        if (saved) {
          this.store.profile.set(saved);
          this.store.saveSuccess.set(true);
          if (this.successTimer) clearTimeout(this.successTimer);
          this.successTimer = setTimeout(() => this.store.saveSuccess.set(false), 3500);
        } else {
          this.store.error.set('El servidor no confirmó los cambios.');
        }
      },
      error: (err: unknown) => {
        this.store.saving.set(false);
        const status = err instanceof HttpErrorResponse ? err.status : 0;
        if (status === 401 || status === 403) {
          this.store.error.set('Tu sesión expiró. Vuelve a iniciar sesión para guardar los cambios.');
          return;
        }
        this.store.error.set(err instanceof Error ? err.message : 'No fue posible guardar el perfil.');
      },
    });
  }

  async uploadAvatar(file: File): Promise<void> {
    this.store.uploadingAvatar.set(true);
    this.store.error.set(null);
    try {
      const url = await this.repository.uploadAvatar(file);
      const current = this.store.profile();
      if (current) this.store.profile.set({ ...current, avatarUrl: url });
    } catch (err: unknown) {
      this.store.error.set(err instanceof Error ? err.message : 'No fue posible actualizar la foto de perfil.');
    } finally {
      this.store.uploadingAvatar.set(false);
    }
  }

  /** Sólo actualiza la vista previa local; no toca el backend. */
  selectAvatarColor(colorId: string): void {
    if (!this.store.profile()) return;
    this.store.error.set(null);
    this.store.pendingAvatarColor.set(colorId);
  }

  /** Persiste el color pendiente únicamente cuando el servidor confirma la entidad guardada. */
  confirmAvatarColor(): void {
    const current = this.store.profile();
    const colorId = this.store.pendingAvatarColor();
    if (!current || !colorId || this.store.savingAvatarColor()) return;
    if (colorId === (current.avatarColor ?? 'cream')) return;

    this.store.savingAvatarColor.set(true);
    this.store.error.set(null);
    this.repository.update({ avatarColor: colorId }).subscribe({
      next: (saved) => {
        this.store.savingAvatarColor.set(false);
        if (!saved) {
          this.store.error.set('El servidor no confirmó el color de avatar.');
          return;
        }
        this.store.profile.set(saved);
        this.store.pendingAvatarColor.set(saved.avatarColor ?? 'cream');
      },
      error: (err: unknown) => {
        this.store.savingAvatarColor.set(false);
        const status = err instanceof HttpErrorResponse ? err.status : 0;
        if (status === 401 || status === 403) {
          this.store.error.set('Tu sesión expiró. Vuelve a iniciar sesión para guardar el color del avatar.');
          return;
        }
        this.store.error.set(err instanceof Error ? err.message : 'No fue posible actualizar el color del avatar.');
      },
    });
  }

  /** Descarta la vista previa y restaura el color persistido, sin llamar al backend. */
  cancelAvatarColor(): void {
    if (this.store.savingAvatarColor()) return;
    this.store.pendingAvatarColor.set(this.store.profile()?.avatarColor ?? 'cream');
    this.store.error.set(null);
  }

  logout(): void {
    this.repository.logout();
    this.store.profile.set(null);
  }

  openMcpGuide(): void { this.store.isMcpGuideOpen.set(true); }
  closeMcpGuide(): void { this.store.isMcpGuideOpen.set(false); }
}
