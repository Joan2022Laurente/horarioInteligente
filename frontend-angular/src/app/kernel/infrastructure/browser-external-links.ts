import { Injectable } from '@angular/core';
import { ExternalLinks } from '../ports/external-links';

@Injectable({ providedIn: 'root' })
export class BrowserExternalLinks implements ExternalLinks {
  openNewTab(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
