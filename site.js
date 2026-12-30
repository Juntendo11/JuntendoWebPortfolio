const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

// Collapse navigation after following an anchor or moving away from the menu.
const menu = $(".menu");
const nav = $("#nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  menu.querySelector("use").setAttribute("href", open ? "#close" : "#menu");
}
menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target) && nav.classList.contains("open")) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener("focusin", event => {
  if (!event.target.closest(".bar") && nav.classList.contains("open")) setMenu(false);
});
matchMedia("(max-width:850px)").addEventListener("change", () => setMenu(false));
const sectionLinks = $$("#nav a");
const sections = sectionLinks.map(link => $(link.hash));
function updateNav() {
  const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  let index = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= window.innerHeight * .36) index = i;
  });
  if (atEnd) {
    // Short sections may share the same final scroll position.
    const requested = sections.findIndex(section => "#" + section.id === location.hash);
    const aligned = sections[requested]?.getBoundingClientRect().top >= $(".header").offsetHeight - 2;
    index = aligned ? requested : sections.length - 1;
  }
  sectionLinks.forEach((link, i) => {
    if (index === i) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll", updateNav, {passive:true});
window.addEventListener("resize", updateNav);
window.addEventListener("hashchange", updateNav);
updateNav();

const assembly = $(".assembly");
assembly.addEventListener("click", () => {
  const assembled = $(".viewer").classList.toggle("assembled");
  assembly.querySelector("span").textContent = assembled ? "Explode" : "Assemble";
  assembly.querySelector("use").setAttribute("href", assembled ? "#layers" : "#cube");
  $(".model").setAttribute("aria-label", assembled ? "Assembled 3B VR headset" : "Exploded view of the 3B VR headset with electronics and optics");
});

// Project navigation stays within the gallery or internship list that was opened.
function makeCard(item, list, eager = false) {
  const button = document.createElement("button");
  button.dataset.project = item.id;
  button.setAttribute("aria-haspopup", "dialog");
  button.className = item.organization ? "internship" : "card";
  const cover = `
    <span class="cover">
      <img src="assets/${item.image}" alt="" loading="${eager ? "eager" : "lazy"}">
      ${item.video ? `<span class="time"><svg aria-hidden="true"><use href="#play"/></svg>${item.duration}</span>` : ""}
    </span>`;
  const arrow = '<svg class="open-icon" aria-hidden="true"><use href="#external"/></svg>';
  button.innerHTML = item.organization ? `
    ${cover}
    <span class="placement"><span class="mono">${item.role}</span><strong>${item.organization}${arrow}</strong></span>
    <span class="outcome">${item.summary}</span>` : `
    ${cover}
    <span class="card-name">${item.title}${arrow}</span>
    <span class="card-desc">${item.field}</span>`;
  button.addEventListener("click", () => openDetail(item, list));
  return button;
}

function renderGallery(name, list) {
  const grid = $("#" + name + "-grid");
  const cards = list.map(item => makeCard(item, list));
  grid.replaceChildren(...cards);
  const extra = cards.slice(3);
  if (!extra.length) return;
  const toggle = document.createElement("button");
  toggle.className = "secondary";
  toggle.setAttribute("aria-controls", grid.id);
  toggle.innerHTML = '<span></span><svg aria-hidden="true"><use href="#plus"/></svg>';
  grid.before(toggle);
  function expand(open) {
    extra.forEach(card => card.hidden = !open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector("span").textContent = open ? "Show fewer" : "View all " + cards.length;
  }
  expand(false);
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "false";
    expand(open);
    updateNav();
  });
}

const dialog = $("#detail");
const media = $("#media");
const next = $("#next");
const source = $("#source");
const mediaToggle = $("#media-toggle");
let current;
let sequence;

function swapMedia(video) {
  media.querySelector("video")?.pause();
  const element = document.createElement(video ? "video" : "img");
  if (video) {
    element.controls = true;
    element.playsInline = true;
    element.src = "assets/video/" + current.video + ".mp4";
    element.setAttribute("aria-label", current.title + " video");
  } else {
    element.src = "assets/" + current.image;
    element.alt = current.alt;
  }
  media.replaceChildren(element);
  mediaToggle.textContent = video ? "View image" : "Play demo";
  if (video) element.play().catch(() => { /* Native controls remain available. */ });
}

function openDetail(item, list) {
  current = item;
  sequence = list;
  $("#detail-title").textContent = item.title;
  $("#detail-label").textContent = item.field;
  $("#description").textContent = item.text;
  source.hidden = !item.repo;
  if (item.repo) source.href = "https://github.com/Juntendo11/" + item.repo;
  next.hidden = list.length < 2;
  next.querySelector("span").textContent = item.organization ? "Next internship" : "Next project";
  mediaToggle.hidden = !item.video || !item.image || item.image.startsWith("posters/");
  if (!dialog.open) dialog.showModal();
  swapMedia(Boolean(item.video));
  dialog.scrollTop = 0;
}

mediaToggle.addEventListener("click", () => swapMedia(!media.querySelector("video")));
next.addEventListener("click", () => {
  openDetail(sequence[(sequence.indexOf(current) + 1) % sequence.length], sequence);
});
$("#showreel").addEventListener("click", () => {
  openDetail({
    title: "Juichi Nishimura · Showreel",
    field: "Selected work / 00:24", video: "showreel",
    text: "A quick look inside the 3B headset, followed by gesture recognition, hand tracking, VR simulations, mixed reality, and the Tesla coil."
  }, []);
});
dialog.querySelector(".close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  media.querySelector("video")?.pause();
  media.replaceChildren();
});

for (const [name,list] of Object.entries(galleries)) renderGallery(name,list);
$("#internships").replaceChildren(...internships.map(item => makeCard(item, internships, true)));
updateNav();
