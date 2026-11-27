import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { getStickerById } from '@data/constants/stickers.config';

@Component({
  selector: 'app-markdown-renderer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="ai-markdown-content select-text" [innerHTML]="sanitizedHtml"></div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }

    .ai-markdown-content {
      font-size: 12.75px;
      line-height: 1.7;
      color: var(--chat-fg, var(--foreground));
      overflow-wrap: anywhere;
    }

    @media (min-width: 640px) {
      .ai-markdown-content {
        font-size: 13.25px;
      }
    }

    .ai-markdown-content p {
      margin: 0 0 8px;
    }

    .ai-markdown-content p:last-child {
      margin-bottom: 0;
    }

    .ai-markdown-content strong {
      color: var(--foreground);
      font-weight: 700;
    }

    .ai-markdown-content em {
      color: var(--chat-fg-soft);
      font-style: italic;
    }

    .ai-table-wrapper {
      width: 100%;
      overflow-x: auto;
      margin: 12px 0;
      border-radius: var(--r-panel);
      border: 1px solid var(--border-subtle);
      background: var(--surface-card);
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
      -webkit-overflow-scrolling: touch;
    }

    .ai-markdown-table {
      width: 100%;
      min-width: 480px;
      border-collapse: collapse;
      text-align: left;
      font-size: 12px;
      line-height: 1.5;
    }

    @media (min-width: 640px) {
      .ai-markdown-table {
        font-size: 12.5px;
      }
    }

    .ai-markdown-table thead tr {
      background: var(--surface-subtle);
      border-bottom: 1px solid var(--border-medium);
    }

    .ai-markdown-table th {
      padding: 10px 12px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--foreground);
      white-space: nowrap;
    }

    .ai-markdown-table tbody tr {
      border-bottom: 1px solid var(--border-subtle);
      transition: background-color 0.15s ease;
    }

    .ai-markdown-table tbody tr:last-child {
      border-bottom: none;
    }

    .ai-markdown-table tbody tr:hover {
      background: var(--surface-card-hover);
    }

    .ai-markdown-table td {
      padding: 9px 12px;
      color: var(--chat-fg, var(--foreground));
      vertical-align: top;
    }

    .ai-divider {
      border: 0;
      border-top: 1px solid var(--border-subtle);
      margin: 14px 0;
    }
  `]
})
export class MarkdownRendererComponent implements OnChanges {
  @Input() content = '';

  sanitizedHtml: SafeHtml = '';

  constructor(private sanitizer: DomSanitizer) { }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['content']) {
      this.renderMarkdown();
    }
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Valida el esquema de un enlace antes de inyectarlo en un atributo href.
   * Solo se permiten http:, https:, mailto: y rutas relativas que empiecen por # o /.
   * El texto de entrada ya vino escapado por escapeHtml().
   */
  private sanitizeLinkUrl(rawUrl: string): string | null {
    const url = rawUrl.trim();
    if (!url) return null;

    // Relativos permitidos (anclas y rutas absolutas del sitio, incluido //host)
    if (url.startsWith('#') || url.startsWith('/')) return url;

    const schemeMatch = url.match(/^([a-z][a-z0-9+.-]*):/i);
    if (!schemeMatch) return null;

    const scheme = schemeMatch[1].toLowerCase();
    return scheme === 'http' || scheme === 'https' || scheme === 'mailto' ? url : null;
  }

  private renderStickerCard(stickerId: string): string {
    const sticker = getStickerById(stickerId);
    if (!sticker) return '';
    return `
      <div class="my-2 inline-block animate-in zoom-in-95 duration-150 select-none">
        <img 
          src="${sticker.src}" 
          alt="sticker" 
          class="h-auto w-28 sm:w-36 max-w-[150px] rounded-[var(--r-card)] object-cover shadow-md transition-transform duration-200 hover:scale-105 block" 
          loading="lazy" 
        />
      </div>
    `;
  }

  private parseInline(text: string): string {
    // 1. Process stickers before HTML escaping
    const stickerRegex = /\[STICKER:([a-zA-Z0-9_-]+)\]/gi;
    let stickerPlaceholders: { placeholder: string; html: string }[] = [];
    let processed = text.replace(stickerRegex, (_, id) => {
      const card = this.renderStickerCard(id);
      if (card) {
        const ph = `__STICKER_PH_${stickerPlaceholders.length}__`;
        stickerPlaceholders.push({ placeholder: ph, html: card });
        return ph;
      }
      return `[STICKER:${id}]`;
    });

    let out = this.escapeHtml(processed);

    // Links [text](url) — se valida el esquema antes de inyectar el href
    out = out.replace(/\[(.*?)\]\((.*?)\)/g, (_match, label: string, rawUrl: string) => {
      const url = this.sanitizeLinkUrl(rawUrl);
      if (!url) {
        // Esquema no permitido: se conserva solo la etiqueta como texto plano (ya escapada)
        return label;
      }
      return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-[var(--accent-lime)] hover:text-[var(--accent-lime-hover)] underline underline-offset-2 decoration-1 font-semibold transition-colors">${label}</a>`;
    });

    // Bold **text** or __text__
    out = out.replace(/\*\*(.*?)\*\*/g, '<strong class="font-extrabold text-white">$1</strong>');
    out = out.replace(/__([^_]+)__/g, '<strong class="font-extrabold text-white">$1</strong>');

    // Inline code `code`
    out = out.replace(/`(.*?)`/g, '<code class="rounded-[var(--r-control-xs)] bg-white/10 px-1.5 py-0.5 font-mono text-[11.5px] text-[var(--accent-lime)] tracking-normal">$1</code>');

    // Italic *text* or _text_ (evita romper identificadores con guion bajo como OUT_OF_DATE)
    out = out.replace(/\*(.*?)\*/g, '<em class="italic text-neutral-300">$1</em>');
    out = out.replace(/(?<![A-Za-z0-9_])_([^_]+)_(?![A-Za-z0-9_])/g, '<em class="italic text-neutral-300">$1</em>');

    // Restore sticker placeholders
    for (const item of stickerPlaceholders) {
      out = out.replace(item.placeholder, item.html);
    }

    return out;
  }

  private isTableRow(line: string): boolean {
    return line.startsWith('|') && line.includes('|', 1);
  }

  private isTableSeparator(line: string): boolean {
    return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(line);
  }

  private splitTableCells(line: string): string[] {
    let normalized = line.trim();
    if (normalized.startsWith('|')) normalized = normalized.slice(1);
    if (normalized.endsWith('|')) normalized = normalized.slice(0, -1);
    return normalized.split('|').map(cell => cell.trim());
  }

  private renderMarkdownTable(tableLines: string[]): string {
    if (tableLines.length === 0) return '';
    const headerCells = this.splitTableCells(tableLines[0]);
    const hasSeparator = tableLines.length > 1 && this.isTableSeparator(tableLines[1]);
    const bodyStartIndex = hasSeparator ? 2 : 1;

    const thead = `
      <thead>
        <tr>
          ${headerCells.map(cell => `<th>${this.parseInline(cell)}</th>`).join('')}
        </tr>
      </thead>
    `;

    const bodyRows = tableLines.slice(bodyStartIndex)
      .filter(line => !this.isTableSeparator(line))
      .map(line => {
        const cells = this.splitTableCells(line);
        const normalizedCells = headerCells.map((_, idx) => cells[idx] ?? '');
        return `
          <tr>
            ${normalizedCells.map(cell => `<td>${this.parseInline(cell)}</td>`).join('')}
          </tr>
        `;
      })
      .join('');

    const tbody = bodyRows ? `<tbody>${bodyRows}</tbody>` : '';
    return `<div class="ai-table-wrapper"><table class="ai-markdown-table">${thead}${tbody}</table></div>`;
  }

  private renderMarkdown(): void {
    if (!this.content) {
      this.sanitizedHtml = '';
      return;
    }

    const lines = this.content.split('\n');
    const out: string[] = [];
    let inCodeBlock = false;
    let codeBlockContent: string[] = [];

    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      // Bloques de código ```
      if (trimmed.startsWith('```')) {
        if (inCodeBlock) {
          out.push(`
            <pre class="rounded-[var(--r-panel)] bg-[var(--surface-input)] p-3.5 my-2.5 font-mono text-[11.5px] leading-relaxed text-neutral-200 overflow-x-auto border border-[var(--border-subtle)]">
              <code>${this.escapeHtml(codeBlockContent.join('\n'))}</code>
            </pre>
          `);
          codeBlockContent = [];
          inCodeBlock = false;
        } else {
          inCodeBlock = true;
        }
        continue;
      }

      if (inCodeBlock) {
        codeBlockContent.push(rawLine);
        continue;
      }

      if (!trimmed) {
        out.push('<div class="h-2"></div>');
        continue;
      }

      // Separadores horizontales (---, ***, ___)
      if (/^([-*_])\1{2,}$/.test(trimmed)) {
        out.push('<hr class="ai-divider" />');
        continue;
      }

      // Encabezados
      if (trimmed.startsWith('##### ')) {
        out.push(`<h5 class="text-[10px] font-bold text-[var(--accent-lime)] uppercase tracking-[0.08em] mt-3 mb-1">${this.parseInline(trimmed.replace('##### ', ''))}</h5>`);
        continue;
      }
      if (trimmed.startsWith('#### ')) {
        out.push(`<h4 class="text-[11.5px] font-bold text-white mt-3 mb-1">${this.parseInline(trimmed.replace('#### ', ''))}</h4>`);
        continue;
      }
      if (trimmed.startsWith('### ')) {
        out.push(`<h3 class="text-[13px] font-bold text-white mt-3 mb-1.5 tracking-tight">${this.parseInline(trimmed.replace('### ', ''))}</h3>`);
        continue;
      }
      if (trimmed.startsWith('## ')) {
        out.push(`<h2 class="text-[14px] font-bold text-white mt-3.5 mb-1.5 tracking-tight">${this.parseInline(trimmed.replace('## ', ''))}</h2>`);
        continue;
      }
      if (trimmed.startsWith('# ')) {
        out.push(`<h1 class="text-[15px] font-bold text-white mt-3.5 mb-1.5 tracking-tight">${this.parseInline(trimmed.replace('# ', ''))}</h1>`);
        continue;
      }

      // Viñetas (- , * , • , +)
      if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ') || trimmed.startsWith('+ ')) {
        const bulletText = trimmed.substring(2);
        const isIndented = rawLine.startsWith('  ') || rawLine.startsWith('\t');
        const paddingClass = isIndented ? 'pl-6' : 'pl-1.5';
        out.push(`
          <div class="flex items-start gap-2.5 text-neutral-300 my-1 leading-relaxed ${paddingClass}">
            <span class="text-[var(--accent-lime)] font-bold mt-[3px] leading-none select-none shrink-0">•</span>
            <div class="flex-1 min-w-0">${this.parseInline(bulletText)}</div>
          </div>
        `);
        continue;
      }

      // Listas numeradas (1. 2. 3.)
      const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
      if (numMatch) {
        out.push(`
          <div class="flex items-start gap-2.5 text-neutral-300 my-1.5 leading-relaxed pl-1">
            <span class="font-mono font-bold text-neutral-500 shrink-0 text-[11px] mt-[2px] leading-none select-none">${numMatch[1]}.</span>
            <div class="flex-1 min-w-0">${this.parseInline(numMatch[2])}</div>
          </div>
        `);
        continue;
      }

      // Blockquotes (> cita)
      if (trimmed.startsWith('> ')) {
        out.push(`
          <blockquote class="pl-3 py-1.5 my-2 border-l-2 border-[var(--accent-lime)] bg-white/[0.03] rounded-r-[var(--r-control-md)] text-neutral-300 italic">
            ${this.parseInline(trimmed.replace('> ', ''))}
          </blockquote>
        `);
        continue;
      }

      // Tablas Markdown (| col | col |)
      if (this.isTableRow(trimmed)) {
        const tableLines: string[] = [trimmed];
        while (i + 1 < lines.length && this.isTableRow(lines[i + 1].trim())) {
          i++;
          tableLines.push(lines[i].trim());
        }
        out.push(this.renderMarkdownTable(tableLines));
        continue;
      }

      // Párrafo normal
      out.push(`<p class="my-1 leading-relaxed">${this.parseInline(trimmed)}</p>`);
    }

    if (inCodeBlock && codeBlockContent.length > 0) {
      out.push(`
        <pre class="rounded-[var(--r-panel)] bg-[var(--surface-input)] p-3.5 my-2.5 font-mono text-[11.5px] leading-relaxed text-neutral-200 overflow-x-auto border border-[var(--border-subtle)]">
          <code>${this.escapeHtml(codeBlockContent.join('\n'))}</code>
        </pre>
      `);
    }

    this.sanitizedHtml = this.sanitizer.bypassSecurityTrustHtml(out.join(''));
  }
}
