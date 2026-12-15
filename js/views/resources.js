import { Content, youtubeId, youtubeThumb } from "../data.js?v=11";
import { esc, ui, openSheet } from "../ui.js?v=11";

let tab = "youtube";

export function renderResources(container) {
  const videos = Content.resources.filter((r) => r.kind === "youtube");
  const pods = Content.resources.filter((r) => r.kind === "podcast");

  const youtubeList = videos.length ? videos.map((v) => {
    const thumb = youtubeThumb(v.url);
    return `
      <button class="vid-card glass" data-vid="${esc(v.id)}">
        <div class="vid-thumb">
          ${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" />` : ""}
          <span class="vid-play">${ui("playCircle", { size: 54 })}</span>
        </div>
        <div class="vid-meta"><div class="vt">${esc(v.title)}</div>${v.subtitle ? `<div class="vs">${esc(v.subtitle)}</div>` : ""}</div>
      </button>`;
  }).join("") : emptyState("play", "Videos coming soon", "Curated NCE videos will appear here.");

  const podList = pods.length ? pods.map((p) => `
      <button class="pod-row glass" data-pod="${esc(p.id)}">
        <span class="pod-ic">${ui("mic", { size: 22 })}</span>
        <span style="min-width:0;flex:1"><span class="ltitle" style="display:block">${esc(p.title)}</span>${p.subtitle ? `<span class="sub">${esc(p.subtitle)}</span>` : ""}</span>
        ${ui("playCircle", { size: 30 })}
      </button>`).join("") : emptyState("mic", "Podcast coming soon", "The MyNCE podcast will appear here.");

  container.innerHTML = `
    <h1 class="title">Resources</h1>
    <p class="sub">Videos and podcasts for the NCE</p>
    <div class="seg">
      <button class="${tab === "youtube" ? "sel" : ""}" data-tab="youtube">YouTube</button>
      <button class="${tab === "podcasts" ? "sel" : ""}" data-tab="podcasts">Podcasts</button>
    </div>
    <div id="res-list">${tab === "youtube" ? youtubeList : podList}</div>
  `;

  container.querySelectorAll(".seg button").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; renderResources(container); }));
  container.querySelectorAll("[data-vid]").forEach((b) => b.addEventListener("click", () => openVideo(Content.resources.find((r) => r.id === b.dataset.vid))));
  container.querySelectorAll("[data-pod]").forEach((b) => b.addEventListener("click", () => openPodcast(Content.resources.find((r) => r.id === b.dataset.pod))));
}

function emptyState(icon, title, msg) {
  return `<div class="empty"><div class="ei">${ui(icon, { size: 40, color: "var(--text-3)" })}</div><div class="et">${esc(title)}</div><div>${esc(msg)}</div></div>`;
}

function openVideo(v) {
  if (!v) return;
  const id = youtubeId(v.url);
  const { el, close } = openSheet(`
    <div class="sheet-head">
      <span style="width:54px"></span>
      <span class="sheet-title">Video</span>
      <button class="pill" id="v-done">Done</button>
    </div>
    <div class="sheet-body" style="padding:0">
      <div style="aspect-ratio:16/9;background:#000">
        ${id ? `<iframe width="100%" height="100%" src="https://www.youtube.com/embed/${encodeURIComponent(id)}?playsinline=1&rel=0&modestbranding=1&autoplay=1" title="${esc(v.title)}" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen style="border:0;display:block"></iframe>` : `<div class="empty" style="color:#fff">Video unavailable</div>`}
      </div>
      <div style="padding:20px">
        <h2 style="font-size:20px;font-weight:800">${esc(v.title)}</h2>
        ${v.subtitle ? `<p class="sub">${esc(v.subtitle)}</p>` : ""}
      </div>
    </div>
  `);
  el.querySelector("#v-done").addEventListener("click", close);
}

function openPodcast(p) {
  if (!p) return;
  const { el, close } = openSheet(`
    <div class="sheet-head">
      <span style="width:54px"></span>
      <span class="sheet-title">Podcast</span>
      <button class="pill" id="p-done">Done</button>
    </div>
    <div class="sheet-body" style="text-align:center">
      <div style="width:180px;height:180px;border-radius:28px;margin:30px auto 20px;background:linear-gradient(135deg,#A36BF0,#C99EFF);display:flex;align-items:center;justify-content:center;box-shadow:0 18px 40px rgba(163,107,240,.4)">${ui("mic", { size: 54, color: "#fff" })}</div>
      <h2 style="font-size:20px;font-weight:800">${esc(p.title)}</h2>
      ${p.subtitle ? `<p class="sub">${esc(p.subtitle)}</p>` : ""}
      <audio controls autoplay style="width:100%;margin-top:24px" src="${esc(p.url)}"></audio>
    </div>
  `);
  el.querySelector("#p-done").addEventListener("click", () => { const a = el.querySelector("audio"); if (a) a.pause(); close(); });
}
