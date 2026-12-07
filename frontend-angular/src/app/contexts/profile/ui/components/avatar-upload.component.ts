import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { DefaultAvatarComponent } from '../../../../core/components/default-avatar.component';
import { PROFILE_STYLES } from '../profile.styles';

/** Dumb: selecciona el archivo; la validación vive en el dominio/infraestructura. */
@Component({
  selector: 'app-profile-avatar-upload',
  standalone: true,
  imports: [LucideAngularModule, DefaultAvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    PROFILE_STYLES,
    `:host { display: inline-block; width: auto; flex: none; }`,
  ],
  template: `
    <div class="relative h-20 w-20 sm:h-24 sm:w-24 flex-none">
      <div class="profile-avatar h-20 w-20 sm:h-24 sm:w-24 text-2xl sm:text-3xl font-bold select-none">
        @if (avatarUrl()) {
          <img [src]="avatarUrl()!" alt="Avatar del estudiante" class="w-full h-full object-cover transition-opacity duration-200" />
        } @else {
          <app-default-avatar [name]="fullName() || initials()" [color]="avatarColor()" />
        }
      </div>
      <button type="button" (click)="input.click()" [disabled]="uploading()" aria-label="Cambiar foto de perfil"
              class="avatar-btn" [class.opacity-50]="uploading()">
        @if (uploading()) {
          <lucide-icon name="loader-circle" class="h-4 w-4 animate-spin text-[var(--accent-lime)]"></lucide-icon>
        } @else {
          <lucide-icon name="camera" class="h-4 w-4 text-[var(--foreground)]"></lucide-icon>
        }
      </button>
      <input #input type="file" accept="image/*" class="hidden" (change)="onFile($event)" />
    </div>
  `,
})
export class AvatarUploadComponent {
  readonly avatarUrl = input<string | null>(null);
  readonly avatarColor = input<string | null>(null);
  readonly fullName = input('');
  readonly initials = input('UTP');
  readonly uploading = input(false);
  readonly fileSelected = output<File>();

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.fileSelected.emit(file);
  }
}
