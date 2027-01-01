document.documentElement.classList.add("js");
const $ = (selector, from = document) => from.querySelector(selector);
const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];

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
  const list = visible();
  viewerCaption.textContent = `${button.dataset.caption} (${list.indexOf(button) + 1} of ${list.length})`;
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

// Swipe left or right on a phone.
let swipeStart = null;
viewerImage.addEventListener("pointerdown", (event) => { swipeStart = event.isPrimary ? event.clientX : null; });
viewerImage.addEventListener("pointerup", (event) => {
  if (swipeStart === null || (window.visualViewport && visualViewport.scale > 1.05)) return;
  const moved = event.clientX - swipeStart;
  if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
  swipeStart = null;
});
viewerImage.draggable = false;

// ---- Menu on small screens ----
const links = $(".links");
const menu = document.createElement("button");
menu.className = "menu";
menu.type = "button";
menu.textContent = "Menu";
const setMenu = (open) => { links.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); };
setMenu(false);
links.before(menu);
menu.addEventListener("click", () => setMenu(!links.classList.contains("open")));
links.addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") setMenu(false); });

// ---- On project pages, a row of links to each section ----
const story = $(".story");
if (story) {
  const row = document.createElement("nav");
  row.className = "toc";
  row.setAttribute("aria-label", "On this page");
  const inner = document.createElement("div");
  inner.className = "wrap";
  $$("h2", story).forEach((heading, i) => {
    heading.parentElement.id ||= "section-" + (i + 1);
    const link = document.createElement("a");
    link.href = "#" + heading.parentElement.id;
    link.textContent = heading.textContent;
    inner.append(link);
  });
  row.append(inner);
  $(".case-head").after(row);
  document.documentElement.classList.add("has-toc");
}

// ---- Mark the section being read ----
const marked = $$(story ? ".toc a" : ".links a").map((link) => [link, document.getElementById(link.hash.slice(1))]).filter(([, target]) => target);
function mark() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let now = null;
  for (const [link, target] of marked) if (target.getBoundingClientRect().top < 180) now = link;
  if (atEnd && !story && marked.length) now = marked.at(-1)[0];
  for (const [link] of marked) {
    if (link === now && !link.hasAttribute("aria-current")) {
      link.setAttribute("aria-current", "true");
      if (story) link.parentElement.scrollTo({ left: link.offsetLeft - 80 });
    } else if (link !== now) link.removeAttribute("aria-current");
  }
}
let marking = false;
addEventListener("scroll", () => {
  if (!marking) { marking = true; requestAnimationFrame(() => { marking = false; mark(); }); }
}, { passive: true });
mark();

// ---- Buttons that switch the gallery filter or a panel ----
const press = (group, button) => $$("button", group).forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
const smoothly = (change) => {
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(change);
  else change();
};

$$(".tabs").forEach((group) => {
  group.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    press(group, button);

    if (button.dataset.filter) smoothly(() => {
      $$(".gallery .zoom").forEach((photo) => {
        photo.hidden = button.dataset.filter !== "all" && photo.dataset.group !== button.dataset.filter;
      });
    });

    if (button.dataset.panel) {
      $$(".panel", group.parentElement).forEach((panel) => { panel.hidden = panel.id !== button.dataset.panel; });
      $$("[data-part]").forEach((part) => part.classList.toggle("on", "part-" + part.dataset.part === button.dataset.panel));
    }
  });
});

// ---- Project filter, also used by the links beside each skill ----
const projectFilter = $("#project-filter");
if (projectFilter) {
  const cards = $$(".card");
  const has = (card, tag) => tag === "all" || card.dataset.tags.split(" ").includes(tag);
  projectFilter.hidden = false;
  $$("button", projectFilter).forEach((button) => {
    const count = document.createElement("small");
    count.textContent = cards.filter((card) => has(card, button.dataset.tag)).length;
    button.append(count);
  });
  $$("[data-tag]").forEach((control) => control.addEventListener("click", () => {
    const tag = control.dataset.tag;
    press(projectFilter, $(`[data-tag="${tag}"]`, projectFilter));
    const change = () => {
      cards.forEach((card) => { card.hidden = !has(card, tag); });
      $(".cards").classList.toggle("filtered", tag !== "all");
    };
    if (control.tagName === "A") change(); else smoothly(change);
  }));
}

// ---- Copy the email address ----
const mail = $('.contact-list a[href^="mailto:"]');
if (mail && navigator.clipboard) {
  const copy = document.createElement("button");
  copy.className = "copy";
  copy.type = "button";
  copy.textContent = "Copy";
  copy.setAttribute("aria-label", "Copy email address");
  copy.setAttribute("aria-live", "polite");
  copy.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(mail.textContent); copy.textContent = "Copied"; }
    catch { copy.textContent = "Not copied"; }
    setTimeout(() => { copy.textContent = "Copy"; }, 2000);
  });
  mail.after(copy);
}

// ---- Bridge drawing: choosing a part in the drawing presses its button ----
$$(".diagram [data-part]").forEach((part) => {
  const button = $(`[data-panel="part-${part.dataset.part}"]`);
  part.classList.toggle("on", button.getAttribute("aria-pressed") === "true");
  part.addEventListener("click", () => button.click());
});

// ---- Charts made from the numbers in a table ----
const number = (text) => parseFloat(text.replace("−", "-").replace(/,/g, ""));

$$('table[data-compare="columns"]').forEach((table) => {
  const heads = $$("thead th", table).slice(1).map((cell) => cell.textContent);
  const rows = $$("tbody tr", table).map((row) => ({ name: row.cells[0].textContent, best: row.classList.contains("best"), cells: [...row.cells].slice(1).map((cell) => cell.textContent) }));
  const tool = document.createElement("div");
  tool.className = "tool bars-tool";
  tool.innerHTML = '<p class="chart-title">Average across four sites</p><div class="tabs" role="group" aria-label="Choose a measure"></div><div class="bars"></div><p class="note"></p>';
  const help = ["Lower is better.", "Higher is better. Below zero, the model does worse than the average reading.", "Closer to 1 is better."];
  const draw = (k) => {
    const values = rows.map((row) => number(row.cells[k]));
    const low = Math.min(0, ...values), high = Math.max(0, ...values), span = high - low;
    $(".bars", tool).innerHTML = rows.map((row, i) => {
      const from = ((Math.min(0, values[i]) - low) / span) * 100, zero = (-low / span) * 100;
      return `<div class="bar${row.best ? " top-one" : ""}"><span>${row.name}</span><span class="track" style="--zero:${zero}%"><i class="${values[i] < 0 ? "minus" : ""}" style="--x:${from}%;--w:${(Math.abs(values[i]) / span) * 100}%"></i></span><span>${row.cells[k]}</span></div>`;
    }).join("");
    $(".note", tool).textContent = help[k];
  };
  heads.forEach((head, k) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = head;
    button.setAttribute("aria-pressed", String(k === 0));
    button.addEventListener("click", () => { press(button.parentElement, button); draw(k); });
    $(".tabs", tool).append(button);
  });
  draw(0);
  table.parentElement.before(tool);
});

$$("table[data-bars]").forEach((table) => {
  const cells = $$("tbody tr", table).map((row) => row.cells[Number(table.dataset.bars)]);
  const most = Math.max(...cells.map((cell) => number(cell.textContent)));
  cells.forEach((cell) => {
    const width = (number(cell.textContent) / most) * 8;
    cell.innerHTML = `<span class="cell"><i style="width:${width}rem"></i>${cell.textContent}</span>`;
  });
});

// ---- Green roofs: outflow and peak flow in each monsoon ----
const roofs = $("#roof-tool");
if (roofs) {
  // Each year: outflow bare and green (million litres), peak bare and green (m³/s), change in outflow, change in peak.
  const years = JSON.parse(roofs.dataset.years);
  const measures = [
    { title: "Water leaving through the drains each monsoon (million litres)", at: 1, change: 5, say: (bare, green) => `${bare.toFixed(1)} million litres with bare roofs, ${green.toFixed(1)} with green roofs`, top: 60 },
    { title: "Highest flow in the drains each monsoon (m³/s)", at: 3, change: 6, say: (bare, green) => `${bare.toFixed(2)} m³/s with bare roofs, ${green.toFixed(2)} with green roofs`, top: 0.95 },
  ];
  const chart = $(".year-chart", roofs);
  let measure = 0, year = 5;
  years.forEach((row, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.innerHTML = `<span class="pair"><i></i><i></i></span><b>${row[0]}</b><small></small>`;
    button.addEventListener("click", () => { year = i; draw(); });
    chart.append(button);
  });
  const draw = () => {
    const m = measures[measure];
    $(".chart-title", roofs).textContent = m.title;
    $$("button", chart).forEach((button, i) => {
      const row = years[i], pair = $(".pair", button);
      pair.style.setProperty("--m", (row[m.at] / m.top) * 100 + "%");
      pair.style.setProperty("--c", (row[m.at + 1] / m.top) * 100 + "%");
      $("small", button).textContent = row[m.change];
      button.setAttribute("aria-label", `${row[0]}: ${m.say(row[m.at], row[m.at + 1])}`);
      button.setAttribute("aria-pressed", String(i === year));
    });
    const row = years[year];
    $(".total", roofs).innerHTML = `<b>${row[m.change]} in ${row[0]}</b>${m.say(row[m.at], row[m.at + 1])}`;
  };
  $$("[data-measure]", roofs).forEach((button) => button.addEventListener("click", () => { measure = Number(button.dataset.measure); draw(); }));
  draw();
  roofs.hidden = false;
  $("#roof-figure").hidden = true;
}

// ---- Snowmelt: one day of melt in each elevation zone ----
const melt = $("#melt-tool");
if (melt) {
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const names = ["840–1,400", "1,400–2,100", "2,100–2,700", "2,700–3,300", "3,300–3,900", "3,900–4,500", "4,500–5,100", "5,100–5,700", "5,700–6,550"];
  const middle = [1120, 1750, 2400, 3000, 3600, 4200, 4800, 5400, 6125];
  const area = [192, 702, 831, 802, 649, 774, 793, 347, 18];
  // Average snow cover (%) in each zone, read from the nine-zone chart on this page.
  const snow = [
    [2, 13, 44, 71, 91, 98, 97, 94, 86], [1, 10, 39, 73, 94, 98, 97, 93, 87], [0, 2, 22, 68, 94, 97, 96, 95, 86],
    [0, 1, 5, 40, 89, 98, 98, 96, 89], [0, 0, 2, 14, 66, 95, 99, 98, 91], [0, 1, 2, 5, 30, 78, 97, 98, 91],
    [0, 2, 5, 9, 15, 45, 82, 97, 91], [0, 2, 7, 13, 18, 27, 65, 92, 89], [0, 1, 4, 7, 6, 11, 59, 93, 91],
    [0, 1, 3, 4, 9, 38, 79, 93, 91], [1, 2, 4, 15, 40, 68, 90, 97, 91], [7, 12, 22, 45, 70, 87, 94, 96, 90],
  ];
  const [temperature, month, factor] = $$("input", melt);
  const draw = () => {
    const t = Number(temperature.value), m = Number(month.value), a = Number(factor.value);
    const say = [`${t} °C`.replace("-", "−"), months[m], `${a} mm per °C per day`];
    $$("output", melt).forEach((output, i) => { output.textContent = say[i]; });
    // mm per day over km² becomes m³ per second when divided by 86.4.
    const flows = middle.map((height, z) => (a * Math.max(0, t - (0.6 * (height - 2000)) / 100) * (snow[m][z] / 100) * area[z]) / 86.4);
    const most = Math.max(300, ...flows);
    $(".zones", melt).innerHTML = flows.map((flow, z) => `<div class="bar"><span>${names[z]} m</span><span class="track"><i style="--w:${(flow / most) * 100}%"></i></span><span>${t - (0.6 * (middle[z] - 2000)) / 100 <= 0 ? "Frozen" : Math.round(flow)}</span></div>`).reverse().join("");
    const total = flows.reduce((sum, flow) => sum + flow, 0);
    $(".zones", melt).setAttribute("aria-label", "Melt in each elevation zone, in cubic metres per second");
    $(".total b", melt).textContent = `${Math.round(total).toLocaleString("en-IN")} m³/s`;
  };
  melt.addEventListener("input", draw);
  draw();
  melt.hidden = false;
}
