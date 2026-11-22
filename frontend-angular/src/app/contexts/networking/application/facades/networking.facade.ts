import { computed, inject, Injectable } from '@angular/core';
import { NETWORKING_REPOSITORY } from '../../networking.tokens';
import { NetworkingRepositoryPort } from '../../domain/ports/networking-repository.port';
import { NetworkingStore } from '../stores/networking.store';
import { toMatchVm, toProfileVm } from '../view-models/match.view-model';

@Injectable()
export class NetworkingFacade {
  private readonly store = inject(NetworkingStore);
  private readonly repository = inject(NETWORKING_REPOSITORY) as NetworkingRepositoryPort;

  readonly matches = computed(() => this.store.matches().map(toMatchVm));
  readonly profile = computed(() => toProfileVm(this.repository.profile()));
  readonly loading = this.store.loading.asReadonly();
  readonly error = this.store.error.asReadonly();
  readonly selected = computed(() => {
    const item = this.store.selected();
    return item ? toMatchVm(item) : null;
  });

  initialize(): void {
    this.store.loading.set(true);
    this.repository.matches().subscribe({
      next: (matches) => { this.store.matches.set(matches); this.store.loading.set(false); },
      error: () => { this.store.error.set('No fue posible cargar los matches reales.'); this.store.loading.set(false); },
    });
  }

  select(id: string): void {
    this.store.selected.set(this.store.matches().find((item) => item.id === id) ?? null);
  }

  close(): void { this.store.selected.set(null); }

  askAiPrompt(): string {
    const match = this.store.selected();
    if (!match) return '';
    return `¿Cómo puedo organizar una sesión de estudio con ${match.name} para ${match.courseName}?`;
  }
}
