// ---- Enlarged images, with previous and next ----
const viewer = document.querySelector("#viewer");
const viewerImage = viewer.querySelector("img");
const viewerCaption = viewer.querySelector("p");
const zooms = [...document.querySelectorAll(".zoom")];
let current = null;

// Only step through images that are visible on the page now.
const visible = () => zooms.filter((button) => button.offsetParent !== null);

function show(button) {
  const image = button.querySelector("img");
  current = button;
  viewerImage.src = button.dataset.full;
  viewerImage.alt = image.alt;
  viewerCaption.textContent = button.dataset.caption;
}

function step(change) {
  const list = visible();
  show(list[(list.indexOf(current) + change + list.length) % list.length]);
}

zooms.forEach((button) => {
  button.setAttribute("aria-label", "Enlarge image: " + button.querySelector("img").alt);
  button.addEventListener("click", () => {
    show(button);
    viewer.showModal();
  });
});

viewer.addEventListener("click", (event) => {
  if (event.target === viewer || event.target.closest("[data-close]")) viewer.close();
  const go = event.target.closest("[data-go]");
  if (go) step(Number(go.dataset.go));
});

viewer.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") step(-1);
  if (event.key === "ArrowRight") step(1);
});

// ---- Buttons that switch the gallery filter or the results year ----
document.querySelectorAll(".tabs").forEach((group) => {
  group.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    group.querySelectorAll("button").forEach((other) => {
      other.setAttribute("aria-pressed", String(other === button));
    });

    if (button.dataset.filter) {
      document.querySelectorAll(".gallery .zoom").forEach((photo) => {
        photo.hidden = button.dataset.filter !== "all" && photo.dataset.group !== button.dataset.filter;
      });
    }

    if (button.dataset.panel) {
      document.querySelectorAll(".panel").forEach((panel) => {
        panel.hidden = panel.id !== button.dataset.panel;
      });
    }
  });
});
