import { Injectable, inject } from '@angular/core';
import { UiFeedbackService } from '../../core/services/ui-feedback.service';
import { UiFeedback } from '../ports/ui-feedback';

/** Adaptador hacia el servicio de toasts existente (contrato REST/UI intacto). */
@Injectable({ providedIn: 'root' })
export class AngularUiFeedback implements UiFeedback {
  private readonly service = inject(UiFeedbackService);

  info(message: string): void {
    this.service.info(message);
  }

  success(message: string): void {
    this.service.success(message);
  }

  warning(message: string): void {
    this.service.show(message, 'warning');
  }

  error(message: string): void {
    this.service.error(message);
  }
}
