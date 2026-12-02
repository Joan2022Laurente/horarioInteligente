/**
 * Estilos encapsulados de la vista Hoy (Pro Dark Studio · UTOPIK).
 * Todas las superficies y radios heredan los tokens globales de :root.
 */
export const TODAY_STYLES = `
  .tn { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-feature-settings: 'tnum'; font-variant-numeric: tabular-nums; }
  svg.i, lucide-icon.i { width: 15px; height: 15px; stroke-width: 1.75; flex: none; display: inline-flex; align-items: center; justify-content: center; }
  .today-layout { width: 100%; display: flex; flex-direction: column; gap: 24px; padding-bottom: 60px; }
  @media(min-width: 1024px) {
    .today-layout { display: grid; grid-template-columns: 380px 1fr; gap: 32px; align-items: start; padding-bottom: 24px; }
    .today-sidebar { position: sticky; top: 80px; display: flex; flex-direction: column; gap: 16px; }
    .today-content { min-width: 0; }
  }
  @media(min-width: 1280px) {
    .today-layout { grid-template-columns: 420px 1fr; gap: 36px; }
  }
  .head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 16px; padding-top: 2px; }
  .date { font-size: 12px; color: var(--text-muted); font-weight: 500; letter-spacing: 0.01em; margin-bottom: 6px; }
  h1 { font-size: 36px; line-height: 1.04; font-weight: 800; letter-spacing: -0.04em; color: var(--utopik-platinum); }
  .clock { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: var(--utopik-platinum); padding: 6px 12px; border: 1px solid var(--border-subtle); border-radius: var(--r-button); background: var(--surface-card); }
  .dot { width: 7px; height: 7px; border-radius: var(--r-circle); background: var(--text-muted); flex: none; }
  .dot.live { background: var(--accent-lime); animation: dotPulse 1.8s ease-in-out infinite; }
  @keyframes dotPulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.85); } }
  .hero { background: var(--surface-card); border: 1px solid var(--border-subtle); border-radius: var(--r-card); padding: 20px; box-shadow: none; }
  .hero.live { background: var(--utopik-carbon-black); border-color: rgba(187, 244, 81, 0.35); }
  .hero-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 14px; padding-bottom: 12px; border-bottom: 1px solid var(--border-subtle); }
  .status { display: inline-flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 700; color: var(--utopik-platinum); }
  .hero.next .status { color: var(--utopik-sandy-brown); }
  .hero h2 { font-size: 20px; line-height: 1.2; font-weight: 800; letter-spacing: -0.03em; color: var(--utopik-platinum); margin-bottom: 4px; }
  .code { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 11px; color: var(--text-muted); font-weight: 600; letter-spacing: 0.03em; display: block; margin-bottom: 4px; }
  .times { display: flex; justify-content: space-between; font-size: 12.5px; font-weight: 600; margin: 18px 0 7px; color: var(--utopik-platinum); }
  .bar { height: 4px; border-radius: var(--r-control-xs); background: var(--surface-subtle); overflow: hidden; }
  .bar > i { display: block; height: 100%; background: var(--accent-lime); border-radius: inherit; transition: width 400ms ease-out; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border-subtle); }
  .cell { background: transparent; border: none; border-radius: 0; padding: 0; min-height: auto; }
  .cell small { display: flex; align-items: center; gap: 5px; font-size: 10.5px; color: var(--text-muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
  .cell b { font-size: 12.5px; font-weight: 600; display: block; color: var(--utopik-platinum); line-height: 1.35; }
  .na { color: var(--text-muted) !important; font-weight: 400 !important; font-style: normal; }
  .free { display: flex; gap: 14px; align-items: center; }
  .free svg { width: 48px; height: 48px; flex: none; stroke: var(--border-medium); fill: none; }
  .free h2 { font-size: 17px; margin-bottom: 4px; }
  .free p { font-size: 12.5px; color: var(--text-muted); line-height: 1.5; }
  .badge { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: var(--r-badge); font-size: 10.5px; font-weight: 700; border: 1px solid transparent; white-space: nowrap; }
  .b-presencial { background: var(--badge-solid-presencial-bg); border-color: var(--badge-solid-presencial-border); color: var(--badge-solid-presencial-text); }
  .b-zoom { background: var(--badge-solid-zoom-bg); border-color: var(--badge-solid-zoom-border); color: var(--utopik-sandy-brown); }
  .b-virtual { background: var(--badge-solid-virtual-bg); border-color: var(--badge-solid-virtual-border); color: var(--badge-solid-virtual-text); }
  .b-evento { background: var(--badge-purple-bg); color: var(--badge-purple-text); }
  .b-evaluacion { background: rgba(238, 150, 75, 0.14); color: var(--utopik-sandy-brown); }
  .b-reforzamiento { background: var(--badge-cyan-bg); color: var(--badge-cyan-text); }
  .async-banner { background: var(--surface-card); border: 1px solid var(--border-subtle); border-radius: var(--r-card); padding: 14px 16px; margin-bottom: 16px; }
  .async-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
  .async-legend { font-size: 12px; color: var(--text-muted); line-height: 1.4; margin: 0 0 10px; }
  .async-list { display: grid; gap: 6px; list-style: none; padding: 0; margin: 0; }
  .async-item { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; background: var(--surface-input); border: 1px solid var(--border-subtle); border-radius: var(--r-panel); transition: background 150ms ease-out, border-color 150ms ease-out; }
  .async-item:hover { background: var(--surface-card-hover); border-color: var(--border-medium); }
  .chip { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: var(--r-badge); font-size: 11px; font-weight: 600; background: var(--surface-subtle); color: var(--text-muted); border: 1px solid var(--border-subtle); transition: all 150ms ease-out; }
  .chip:hover { color: var(--utopik-platinum); background: var(--surface-card-hover); border-color: var(--border-medium); }
  .chip.on { color: var(--accent-lime); background: rgba(187, 244, 81, 0.10); border-color: rgba(187, 244, 81, 0.25); }
  .chip.nx { color: var(--utopik-sandy-brown); background: rgba(238, 150, 75, 0.12); border-color: rgba(238, 150, 75, 0.28); }
  .seg { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); background: var(--surface-card); border: 1px solid var(--border-subtle); border-radius: var(--r-panel); padding: 3px; margin-bottom: 18px; }
  .seg .thumb { position: absolute; top: 3px; bottom: 3px; left: 3px; width: calc((100% - 6px) / 3); background: var(--utopik-platinum); border: none; border-radius: var(--r-control-sm); transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1); }
  .seg button { position: relative; z-index: 1; height: 34px; padding: 0 10px; display: flex; align-items: center; justify-content: center; border: 0; background: none; cursor: pointer; color: var(--text-muted); transition: color 150ms ease-out; }
  .seg button .tab-inner { display: inline-flex; align-items: baseline; gap: 6px; font-size: 12.5px; font-weight: 600; line-height: 1; color: inherit; }
  .seg button .tn { font-size: 11.5px; font-weight: 700; line-height: 1; color: inherit; opacity: 0.78; }
  .seg button[aria-selected="true"] { color: var(--utopik-onyx); }
  .seg button[aria-selected="true"] .tab-inner { font-weight: 700; }
  .panels { overflow: hidden; }
  .tl { list-style: none; padding: 0; margin: 0; position: relative; }
  .tl li { display: grid; grid-template-columns: 56px 1fr; gap: 12px; position: relative; padding-bottom: 12px; }
  .tl .t { font-size: 12.5px; font-weight: 700; line-height: 1.3; padding-top: 14px; color: var(--utopik-platinum); }
  .tl .t span { display: block; color: var(--text-muted); font-weight: 500; font-size: 11.5px; }
  .card { background: var(--surface-card); border: 1px solid var(--border-subtle); border-radius: var(--r-card); padding: 16px; transition: background 150ms ease-out, border-color 150ms ease-out; }
  .card:hover { background: var(--surface-card-hover); border-color: var(--border-medium); }
  li.done .card { opacity: 0.55; }
  li.live .card { border-color: rgba(187, 244, 81, 0.38); background: var(--utopik-carbon-black); }
  .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .card h3 { font-size: 15px; font-weight: 700; line-height: 1.3; margin: 6px 0 10px; color: var(--utopik-platinum); letter-spacing: -0.02em; }
  .facts { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12px; color: var(--text-muted); align-items: center; }
  .facts span { display: inline-flex; align-items: center; gap: 5px; min-height: 20px; }
  .sec { font-size: 11.5px; font-weight: 600; color: var(--text-muted); margin: 2px 0 12px; }
  .list { display: grid; gap: 10px; list-style: none; padding: 0; margin: 0; }
  .task-grid { display: grid; grid-template-columns: 1fr; gap: 12px; list-style: none; padding: 0; margin: 0; }
  @media(min-width: 1100px) { .task-grid { grid-template-columns: repeat(2, 1fr); } }
  .urg-badge { display: inline-flex; align-items: center; font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: var(--r-badge); border: 1px solid transparent; }
  .urg-badge.hoy { background: rgba(238, 150, 75, 0.14); border-color: rgba(238, 150, 75, 0.28); color: var(--utopik-sandy-brown); }
  .urg-badge.man { background: rgba(187, 244, 81, 0.12); border-color: rgba(187, 244, 81, 0.25); color: var(--accent-lime); }
  .urg-badge.sem { background: var(--surface-subtle); border-color: var(--border-subtle); color: var(--text-muted); }
  .urg-badge.none { display: none; }
  .w { font-size: 17px; font-weight: 700; color: var(--accent-lime); letter-spacing: -0.02em; }
  .topics { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border-subtle); font-size: 12px; color: var(--text-muted); line-height: 1.5; }
  .sk { background: linear-gradient(90deg, var(--surface-card) 0%, var(--surface-subtle) 50%, var(--surface-card) 100%); background-size: 200% 100%; animation: skeletonShimmer 1.4s linear infinite; border-radius: var(--r-card); }
  @keyframes skeletonShimmer { to { background-position: -200% 0; } }
`;
