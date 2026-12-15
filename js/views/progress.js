import { Progress } from "../progress.js?v=11";
import { DOMAIN_NAMES_ALPHA, domainFor, iconSvg } from "../domains.js?v=11";
import { esc, ringSvg } from "../ui.js?v=11";

export function renderProgress(container) {
  const p = Progress.data;
  const dailyScore = Progress.dailyScorePercent();
  const totalScore = Progress.totalScorePercent();

  const rings = `
    <div class="rings4">
      <div class="ring-cell">${ringSvg({ frac: dailyScore / 100, center: `${dailyScore}%`, label: "Daily Score" })}</div>
      <div class="ring-cell">${ringSvg({ frac: Math.min(1, p.dailyTotal / 10), center: `${p.dailyTotal}`, label: "Daily Qs" })}</div>
      <div class="ring-cell">${ringSvg({ frac: totalScore / 100, center: `${totalScore}%`, label: "Total Score" })}</div>
      <div class="ring-cell">${ringSvg({ frac: Math.min(1, p.totalAnswered / 50), center: `${p.totalAnswered}`, label: "Total" })}</div>
    </div>`;

  const rows = DOMAIN_NAMES_ALPHA.map((name) => {
    const d = domainFor(name);
    const s = Progress.domainStat(name);
    const pct = s.totalAnswered ? Math.round((s.correct / s.totalAnswered) * 100) : 0;
    return `
      <div class="dprow glass" style="box-shadow:0 8px 22px ${d.c1}14">
        <div class="top">
          <span class="dom-ic" style="width:34px;height:34px;background:${d.c1}22">${iconSvg(d.icon, { size: 18, color: d.c1 })}</span>
          <span class="name">${esc(d.short)}</span>
          <span class="mini">${ringSvg({ size: 48, stroke: 5, frac: pct / 100, color: d.c1, center: `<span style='font-size:12px;font-weight:700'>${pct}%</span>` })}</span>
        </div>
        <div class="meta">${s.correct} correct out of ${s.totalAnswered} answered</div>
        <div class="dpbar"><i style="width:${pct}%;background:${d.c1}"></i></div>
      </div>`;
  }).join("");

  container.innerHTML = `
    <h1 class="title">Progress</h1>
    ${rings}
    <div class="section-label">By domain</div>
    ${rows}
  `;
}
