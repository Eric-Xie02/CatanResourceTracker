// On-page panel showing the opponent's tracked resources.
// Rendered inside a shadow root so colonist.io's CSS can't affect it (and vice versa).

const RESOURCE_COLORS = {
  Lumber: "#2e7d32",
  Brick: "#c62828",
  Grain: "#f9a825",
  Wool: "#9ccc65",
  Ore: "#78909c",
};

let overlayRoot = null;

function createOverlay() {
  if (overlayRoot) return;

  const host = document.createElement("div");
  host.id = "catan-tracker-overlay";
  host.style.cssText =
    "position: fixed; top: 80px; right: 20px; z-index: 2147483647;";
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML = `
    <style>
      .panel {
        font: 13px/1.4 system-ui, sans-serif;
        color: #eee;
        background: rgba(20, 20, 28, 0.92);
        border: 1px solid #444;
        border-radius: 8px;
        min-width: 160px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
        user-select: none;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 6px 8px;
        cursor: move;
        border-bottom: 1px solid #444;
        font-weight: 600;
      }
      .toggle {
        background: none;
        border: none;
        color: #eee;
        cursor: pointer;
        font-size: 14px;
        padding: 0 4px;
      }
      .body { padding: 6px 8px; }
      .collapsed .body { display: none; }
      .row { display: flex; align-items: center; gap: 6px; }
      .swatch { width: 10px; height: 10px; border-radius: 2px; }
      .name { flex: 1; }
      .count { font-variant-numeric: tabular-nums; font-weight: 600; }
      .negative { color: #ff6b6b; }
      .status {
        margin-top: 4px;
        font-size: 11px;
        color: #aaa;
      }
      .total {
        margin-top: 4px;
        padding-top: 4px;
        border-top: 1px solid #444;
      }
    </style>
    <div class="panel">
      <div class="header">
        <span class="title">Opponent</span>
        <button class="toggle" title="Collapse">–</button>
      </div>
      <div class="body">
        ${Object.keys(RESOURCE_COLORS)
          .map(
            (res) => `
          <div class="row">
            <span class="swatch" style="background:${RESOURCE_COLORS[res]}"></span>
            <span class="name">${res}</span>
            <span class="count" data-res="${res}">0</span>
          </div>`,
          )
          .join("")}
        <div class="row total">
          <span class="name">Total</span>
          <span class="count" data-res="total">0</span>
        </div>
        <div class="status"></div>
      </div>
    </div>
  `;

  overlayRoot = shadow;

  const panel = shadow.querySelector(".panel");
  const toggle = shadow.querySelector(".toggle");
  toggle.addEventListener("click", () => {
    panel.classList.toggle("collapsed");
    toggle.textContent = panel.classList.contains("collapsed") ? "+" : "–";
  });

  makeDraggable(host, shadow.querySelector(".header"));
}

function makeDraggable(host, handle) {
  let offsetX = 0;
  let offsetY = 0;

  const onMove = (e) => {
    host.style.left = `${e.clientX - offsetX}px`;
    host.style.top = `${e.clientY - offsetY}px`;
  };

  const onUp = () => {
    document.removeEventListener("mousemove", onMove);
    document.removeEventListener("mouseup", onUp);
  };

  handle.addEventListener("mousedown", (e) => {
    if (e.target.closest(".toggle")) return;
    const rect = host.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
    // Switch from right-anchored to left-anchored once dragging starts
    host.style.right = "auto";
    host.style.left = `${rect.left}px`;
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    e.preventDefault();
  });
}

function setOverlayStatus(text) {
  if (!overlayRoot) createOverlay();
  overlayRoot.querySelector(".status").textContent = text;
}

function renderOverlay(name, resources) {
  if (!overlayRoot) createOverlay();

  if (name) overlayRoot.querySelector(".title").textContent = name;

  let total = 0;
  for (const [res, count] of Object.entries(resources)) {
    total += count;
    const el = overlayRoot.querySelector(`[data-res="${res}"]`);
    if (!el) continue;
    el.textContent = count;
    // A negative count means an event was missed or misparsed
    el.classList.toggle("negative", count < 0);
  }
  overlayRoot.querySelector('[data-res="total"]').textContent = total;
}
