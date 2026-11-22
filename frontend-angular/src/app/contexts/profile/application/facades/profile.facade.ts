import { inject, Injectable } from '@angular/core';
import { PROFILE_REPOSITORY } from '../../profile.tokens';
import { ProfileRepositoryPort } from '../../domain/ports/profile-repository.port';
import { CampusLocation, PhoneNumber, SocialLink } from '../../domain/value-objects/profile-value-objects';
import { ProfileStore } from '../stores/profile.store';

/** Única API de la vista Perfil. */
@Injectable()
export class ProfileFacade {
  private readonly store = inject(ProfileStore);
  private readonly repository = inject(PROFILE_REPOSITORY) as ProfileRepositoryPort;

  readonly profile = this.store.profile.asReadonly();
  readonly phone = this.store.phone.asReadonly();
  readonly socialLink = this.store.socialLink.asReadonly();
  readonly campusLocation = this.store.campusLocation.asReadonly();
  readonly bio = this.store.bio.asReadonly();
  readonly phoneError = this.store.phoneError.asReadonly();
  readonly socialError = this.store.socialError.asReadonly();
  readonly saving = this.store.saving.asReadonly();
  readonly uploadingAvatar = this.store.uploadingAvatar.asReadonly();
  readonly error = this.store.error.asReadonly();
  readonly isMcpGuideOpen = this.store.isMcpGuideOpen.asReadonly();

  initialize(): void {
    this.repository.read().subscribe((profile) => {
      if (!profile) return;
      this.store.profile.set(profile);
      this.store.phone.set(profile.phone ?? '');
      this.store.socialLink.set(profile.socialLink ?? '');
      this.store.campusLocation.set(profile.campusLocation ?? '');
      this.store.bio.set(profile.bio ?? '');
    });
  }

  setPhone(value: string): void {
    this.store.phone.set(value);
    const result = PhoneNumber.tryCreate(value);
    this.store.phoneError.set(result.ok ? null : 'Ingresa un número de 9 dígitos que comience con 9 (Perú).');
  }

  setSocialLink(value: string): void {
    this.store.socialLink.set(value);
    const result = SocialLink.tryCreate(value);
    this.store.socialError.set(result.ok ? null : 'Pega un enlace completo que empiece con http:// o https://');
  }

  setCampusLocation(value: string): void { this.store.campusLocation.set(value); }
  setBio(value: string): void { this.store.bio.set(value); }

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
    this.repository.update({
      phone: phone.value?.digits ?? null,
      socialLink: social.value?.value ?? null,
      campusLocation: campus.value?.value ?? null,
      bio: this.store.bio(),
    }).subscribe({
      next: (saved) => {
        this.store.saving.set(false);
        if (saved) this.store.profile.set(saved);
        else this.store.error.set('El servidor no confirmó los cambios.');
      },
      error: (error: unknown) => {
        this.store.saving.set(false);
        this.store.error.set(error instanceof Error ? error.message : 'No fue posible guardar el perfil.');
      },
    });
  }

  async uploadAvatar(file: File): Promise<void> {
    this.store.uploadingAvatar.set(true);
    try {
      const url = await this.repository.uploadAvatar(file);
      const current = this.store.profile();
      if (current) this.store.profile.set({ ...current, avatarUrl: url });
    } catch {
      this.store.error.set('No fue posible actualizar la foto de perfil.');
    } finally {
      this.store.uploadingAvatar.set(false);
    }
  }

  logout(): void {
    this.repository.logout();
    this.store.profile.set(null);
  }

  openMcpGuide(): void { this.store.isMcpGuideOpen.set(true); }
  closeMcpGuide(): void { this.store.isMcpGuideOpen.set(false); }
}
