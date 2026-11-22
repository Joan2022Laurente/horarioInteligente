import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Dumb: formulario de acceso. No conoce servicios ni códigos de ejemplo. */
@Component({
  selector: 'app-identity-login-form',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (errorMessage()) {
      <div class="r-card bg-rose-500/10 border border-rose-500/20 p-3 flex items-start gap-2.5 text-xs text-rose-300">
        <lucide-icon name="alert-circle" class="h-4 w-4 shrink-0 mt-0.5 text-rose-400"></lucide-icon>
        <span>{{ errorMessage() }}</span>
      </div>
    }
    <form (submit)="submit.emit($event)" class="space-y-3.5 sm:space-y-4 text-left">
      <div>
        <label class="block text-xs font-semibold text-neutral-300 mb-1.5">Código de Alumno</label>
        <div class="relative">
          <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
            <lucide-icon name="user" class="h-4 w-4"></lucide-icon>
          </div>
          <input type="text" [value]="username()" (input)="usernameChange.emit(usernameRef.value)" #usernameRef
                 name="username" placeholder="Código institucional" [disabled]="isLoading()" required
                 class="w-full r-control-lg bg-black/40 border border-white/10 pl-10 pr-4 py-2.5 sm:py-3 text-xs text-white placeholder-neutral-500 focus:border-[var(--accent-lime)] focus:outline-none transition" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-semibold text-neutral-300 mb-1.5">Contraseña Institucional</label>
        <div class="relative">
          <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
            <lucide-icon name="lock" class="h-4 w-4"></lucide-icon>
          </div>
          <input type="password" [value]="password()" (input)="passwordChange.emit(passwordRef.value)" #passwordRef
                 name="password" placeholder="Contraseña de UTP Class" [disabled]="isLoading()" required
                 class="w-full r-control-lg bg-black/40 border border-white/10 pl-10 pr-4 py-2.5 sm:py-3 text-xs text-white placeholder-neutral-500 focus:border-[var(--accent-lime)] focus:outline-none transition" />
        </div>
      </div>
      <button type="submit" [disabled]="isLoading()"
              class="w-full flex items-center justify-center gap-2 r-control-lg bg-[var(--accent-lime)] hover:bg-[#a8e63b] py-3 sm:py-3.5 text-xs font-bold text-[#0a0a0c] shadow-sm transition active:scale-[0.98] disabled:opacity-50 cursor-pointer uppercase tracking-wider border-none">
        @if (isLoading()) {
          <span class="h-4 w-4 border-2 border-[#0a0a0c] border-t-transparent circle animate-spin"></span>
          <span>Validando con UTP...</span>
        } @else {
          <span>Ingresar</span><lucide-icon name="arrow-right" class="h-4 w-4 text-[#0a0a0c] stroke-[2.5]"></lucide-icon>
        }
      </button>
    </form>
    <div class="pt-1.5 text-center text-neutral-400 space-y-1 select-none">
      <p class="text-[10px] leading-normal max-w-xs mx-auto">Validación oficial en tiempo real. Tu contraseña no se almacena en ninguna base de datos.</p>
      <button type="button" (click)="openPrivacy.emit()"
              class="inline-flex items-center gap-1 text-[10px] text-[var(--accent-lime)] hover:underline font-medium cursor-pointer bg-transparent border-none">
        <span>Conoce nuestras Políticas de Privacidad y Seguridad</span>
        <lucide-icon name="arrow-right" class="h-2.5 w-2.5"></lucide-icon>
      </button>
    </div>
  `,
})
export class LoginFormComponent {
  readonly username = input('');
  readonly password = input('');
  readonly isLoading = input(false);
  readonly errorMessage = input<string | null>(null);

  readonly usernameChange = output<string>();
  readonly passwordChange = output<string>();
  readonly submit = output<Event>();
  readonly openPrivacy = output<void>();
}
