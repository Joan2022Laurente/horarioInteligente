/**
 * Estilos encapsulados de la vista Hoy. Se consumen desde cada componente
 * presentacional; todas las superficies usan variables globales de :root.
 */
export const TODAY_STYLES = `
  .tn { font-feature-settings: 'tnum'; font-variant-numeric: tabular-nums; }
  svg.i, lucide-icon.i { width: 15px; height: 15px; stroke-width: 1.75; flex: none; display: inline-flex; align-items: center; justify-content: center; }
  .today-layout { width: 100%; display: flex; flex-direction: column; gap: 24px; padding-bottom: 60px; }
  @media(min-width: 1024px) {
    .today-layout { display: grid; grid-template-columns: 390px 1fr; gap: 36px; align-items: start; padding-bottom: 24px; }
    .today-sidebar { position: sticky; top: 24px; display: flex; flex-direction: column; gap: 16px; }
    .today-content { min-width: 0; }
  }
  @media(min-width: 1280px) {
    .today-layout { grid-template-columns: 430px 1fr; gap: 44px; }
  }
  .head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 18px; padding-top: 4px; }
  .date { font-size: 12.5px; color: var(--text-muted); font-weight: 500; letter-spacing: 0.02em; margin-bottom: 8px; }
  h1 { font-size: 38px; line-height: 1.05; font-weight: 800; letter-spacing: -0.04em; color: var(--foreground); }
  .clock { display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 600; color: var(--text-muted); padding: 7px 14px; border: 1px solid var(--border-subtle); border-radius: var(--r-pill); background: var(--surface-card); }
  .dot { width: 8px; height: 8px; border-radius: 9999px; background: var(--text-muted); flex: none; }
  .dot.live { background: var(--accent-lime); animation: dotPulse 1.8s ease-out infinite; }
  @keyframes dotPulse { 0% { box-shadow: 0 0 0 0 rgba(187, 244, 81, 0.4); } 100% { box-shadow: 0 0 0 7px rgba(187, 244, 81, 0); } }
  .hero { background: var(--surface-card); border: 1px solid var(--border-subtle); border-radius: var(--r-card); padding: 24px; box-shadow: none; }
  .hero.live { border-color: rgba(187, 244, 81, 0.35); }
  .hero-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 16px; }
  .status { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: var(--foreground); }
  .hero.next .status { color: var(--accent-orange); }
  .hero h2 { font-size: 22px; line-height: 1.18; font-weight: 800; letter-spacing: -0.03em; color: var(--foreground); margin-bottom: 6px; }
  .code { font-size: 11.5px; color: var(--text-muted); font-weight: 600; letter-spacing: 0.04em; display: block; margin-bottom: 4px; }
  .times { display: flex; justify-content: space-between; font-size: 13px; font-weight: 600; margin: 20px 0 8px; color: var(--foreground); }
  .bar { height: 4px; border-radius: var(--r-pill); background: var(--surface-subtle); overflow: hidden; }
  .bar > i { display: block; height: 100%; background: var(--accent-lime); border-radius: inherit; transition: width 400ms ease-out; }
  .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 18px; padding-top: 16px; border-top: 1px solid var(--border-subtle); }
  .cell { background: transparent; border: none; border-radius: 0; padding: 0; min-height: auto; }
  .cell small { display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px; }
  .cell b { font-size: 13px; font-weight: 600; display: block; color: var(--foreground); line-height: 1.35; }
  .na { color: var(--text-muted) !important; font-weight: 400 !important; font-style: normal; }
  .free { display: flex; gap: 16px; align-items: center; }
  .free svg { width: 56px; height: 56px; flex: none; stroke: var(--border-medium); fill: none; }
  .free h2 { font-size: 18px; margin-bottom: 4px; }
  .free p { font-size: 13px; color: var(--text-muted); line-height: 1.5; }
  .badge { display: inline-flex; align-items: center; height: 24px; padding: 0 10px; border-radius: var(--r-badge); font-size: 11px; font-weight: 600; border: none; white-space: nowrap; }
  .b-presencial { background: var(--badge-solid-presencial-bg); color: var(--badge-solid-presencial-text); }
  .b-zoom { background: var(--badge-solid-zoom-bg); color: var(--badge-solid-zoom-text); }
  .b-virtual { background: var(--badge-solid-virtual-bg); color: var(--badge-solid-virtual-text); }
  .b-evento { background: var(--badge-purple-bg); color: var(--badge-purple-text); }
  .b-evaluacion { background: var(--badge-orange-bg); color: var(--badge-orange-text); }
  .b-reforzamiento { background: var(--badge-cyan-bg); color: var(--badge-cyan-text); }
  .async-banner { background: var(--surface-card); border: 1px solid var(--border-subtle); border-radius: var(--r-panel); padding: 16px 18px; margin-bottom: 18px; }
  .async-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
  .async-legend { font-size: 12px; color: var(--text-muted); line-height: 1.4; margin: 0 0 10px; }
  .async-list { display: grid; gap: 8px; list-style: none; padding: 0; margin: 0; }
  .async-item { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: var(--surface-subtle); border: none; border-radius: var(--r-control-md); transition: background 150ms ease-out; }
  .async-item:hover { background: var(--surface-card-hover); }
  .chip { display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border-radius: var(--r-badge); font-size: 11px; font-weight: 600; background: var(--surface-subtle); color: var(--text-muted); border: none; transition: all 150ms ease-out; }
  .chip:hover { color: var(--foreground); background: var(--surface-card-hover); }
  .chip.on { color: var(--accent-lime); background: rgba(187, 244, 81, 0.12); }
  .chip.nx { color: var(--accent-orange); background: rgba(238, 150, 75, 0.14); }
  .seg { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); background: var(--surface-card); border: 1px solid var(--border-subtle); border-radius: var(--r-pill); padding: 4px; margin-bottom: 20px; }
  .seg .thumb { position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc((100% - 8px) / 3); background: var(--surface-subtle); border: 1px solid var(--border-medium); border-radius: var(--r-pill); transition: transform 220ms cubic-bezier(0.23, 1, 0.32, 1); }
  .seg button { position: relative; z-index: 1; height: 38px; padding: 0 12px; display: flex; align-items: center; justify-content: center; border: 0; background: none; cursor: pointer; color: var(--text-muted); transition: color 150ms ease-out; }
  .seg button .tab-inner { display: inline-flex; align-items: baseline; gap: 6px; font-size: 13px; font-weight: 600; line-height: 1; color: inherit; }
  .seg button .tn { font-size: 12.5px; font-weight: 700; line-height: 1; color: inherit; }
  .seg button[aria-selected="true"] { color: var(--foreground); }
  .panels { overflow: hidden; }
  .tl { list-style: none; padding: 0; margin: 0; position: relative; }
  .tl li { display: grid; grid-template-columns: 58px 1fr; gap: 14px; position: relative; padding-bottom: 14px; }
  .tl .t { font-size: 13px; font-weight: 600; line-height: 1.3; padding-top: 16px; color: var(--foreground); }
  .tl .t span { display: block; color: var(--text-muted); font-weight: 400; font-size: 12px; }
  .card { background: var(--surface-card); border: 1px solid var(--border-subtle); border-radius: var(--r-panel); padding: 18px; transition: background 150ms ease-out, border-color 150ms ease-out; }
  .card:hover { background: var(--surface-card-hover); border-color: var(--border-medium); }
  li.done .card { opacity: 0.55; }
  li.live .card { border-color: rgba(187, 244, 81, 0.4); background: var(--surface-card-hover); }
  .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .card h3 { font-size: 15.5px; font-weight: 700; line-height: 1.3; margin: 6px 0 10px; color: var(--foreground); letter-spacing: -0.02em; }
  .facts { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 12px; color: var(--text-muted); align-items: center; }
  .facts span { display: inline-flex; align-items: center; gap: 5px; min-height: 20px; }
  .sec { font-size: 12px; font-weight: 600; color: var(--text-muted); margin: 4px 0 10px; }
  .list { display: grid; gap: 10px; list-style: none; padding: 0; margin: 0; }
  .task-grid { display: grid; grid-template-columns: 1fr; gap: 12px; list-style: none; padding: 0; margin: 0; }
  @media(min-width: 1100px) { .task-grid { grid-template-columns: repeat(2, 1fr); } }
  .urg-badge { display: inline-flex; align-items: center; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: var(--r-badge); border: none; }
  .urg-badge.hoy { background: rgba(238, 150, 75, 0.16); color: var(--accent-orange); }
  .urg-badge.man { background: rgba(187, 244, 81, 0.16); color: var(--accent-lime); }
  .urg-badge.sem { background: var(--surface-subtle); color: var(--text-muted); }
  .urg-badge.none { display: none; }
  .w { font-size: 18px; font-weight: 700; color: var(--accent-lime); letter-spacing: -0.02em; }
  .topics { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border-subtle); font-size: 12.5px; color: var(--text-muted); line-height: 1.5; }
  .sk { background: linear-gradient(90deg, var(--surface-card) 0%, var(--surface-subtle) 50%, var(--surface-card) 100%); background-size: 200% 100%; animation: skeletonShimmer 1.4s linear infinite; border-radius: var(--r-panel); }
  @keyframes skeletonShimmer { to { background-position: -200% 0; } }
`;
