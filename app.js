// Draws the page from movies.json, which the app writes.

const SERVICE_COLORS = {
  "Netflix": "#a82318", "Prime Video": "#1f5c74", "Disney+": "#2f3f7a", "Hulu": "#1c6b46", "HBO Max": "#5b3a7d",
  "Apple TV+": "#3b3b3d", "Peacock": "#7a5200", "Paramount+": "#1f4fa0", "Hallmark+": "#7b2c5e", "Tubi": "#6a2ba0",
};
const TREE = "M12 3 16.5 9H14L18.5 15H13V20H11V15H5.5L10 9H7.5Z";
const STAR = "M10 1.2 12.7 6.9 19 7.7 14.4 12 15.6 18.2 10 15.2 4.4 18.2 5.6 12 1 7.7 7.3 6.9Z";
const HALF_STAR = "M10 1.2V15.2L4.4 18.2 5.6 12 1 7.7 7.3 6.9Z";

const $ = (id) => document.getElementById(id);

// Everything in the file is added as text, never as HTML, so a review can't change the page.
function make(tag, attributes = {}, ...children) {
  const isDrawing = ["svg", "path", "rect", "circle", "text", "g"].includes(tag);
  const node = isDrawing ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children.filter((child) => child != null));
  return node;
}

// Dates are plain days, "2026-12-24", so they read the same in every time zone.
function day(text) {
  const [year, month, date] = text.split("-").map(Number);
  return new Date(year, month - 1, date);
}
const longDate = (text) => day(text).toLocaleDateString("en-US", { dateStyle: "long" });

function poster(movie) {
  const isKnown = typeof movie.poster === "string" && /^(posters\/[\w-]+\.(jpg|webp|png)|https:\/\/image\.tmdb\.org\/)/.test(movie.poster);
  const blank = () => make("svg", { class: "poster blank", viewBox: "5.5 3 13 17", "aria-hidden": "true" }, make("path", { d: TREE }));
  if (!isKnown) return blank();
  const image = make("img", { class: "poster", src: movie.poster, alt: "", loading: "lazy", width: 200, height: 300 });
  image.addEventListener("error", () => image.replaceWith(blank()));
  return image;
}

function stars(rating) {
  const drawing = make("svg", { class: "stars", viewBox: "0 0 108 20", role: "img", "aria-label": `${rating} of 5 stars` });
  for (let i = 0; i < 5; i++) {
    const transform = `translate(${i * 22} 0)`;
    drawing.append(make("path", { d: STAR, transform, fill: rating >= i + 1 ? "var(--berry)" : "var(--empty-star)" }));
    if (rating === i + 0.5) drawing.append(make("path", { d: HALF_STAR, transform, fill: "var(--berry)" }));
  }
  return drawing;
}

// The app sends both in its own words, so new ones need no change here.
const verdict = (movie) => movie.verdict ? make("p", { class: "verdict" }, movie.verdict) : null;
// The invisible space lets "Heartfelt/Inspirational" wrap after the slash on a narrow poster.
const categories = (movie) => movie.categories?.length ? make("p", { class: "categories" }, movie.categories.join(", ").replaceAll("/", "/\u200b")) : null;

function stamp(service) {
  const width = 54, height = 63.7, across = 7, down = 9;
  const drawing = make("svg", { class: "stamp", viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": `Watched on ${service}` },
    make("rect", { width, height, fill: SERVICE_COLORS[service] ?? "#4b6a59" }));
  const punch = (cx, cy) => drawing.append(make("circle", { cx, cy, r: 2.43, fill: "var(--paper)" }));
  for (let i = 0; i <= across; i++) { punch(width * i / across, 0); punch(width * i / across, height); }
  for (let i = 1; i < down; i++) { punch(0, height * i / down); punch(width, height * i / down); }

  const lines = service.replace(" ", "\n").split("\n");
  const size = Math.min(11.9, 44 / (0.58 * Math.max(...lines.map((line) => line.length))));
  const top = lines.length > 1 ? 7 : 12;
  drawing.append(make("path", { d: TREE, fill: "#fff", transform: `translate(16.2 ${top}) scale(1.66 1.27) translate(-5.5 -3)` }));
  lines.forEach((line, i) => drawing.append(make("text", {
    x: width / 2, y: top + 33 + i * 11, "text-anchor": "middle", fill: "#fff", "font-size": size, "font-weight": 700,
  }, line)));
  return drawing;
}

function postmark(date) {
  const when = day(date), ring = { cx: 31, cy: 31, fill: "none", stroke: "var(--pine)" };
  const line = (text, y, size) => make("text", { x: 31, y, "text-anchor": "middle", fill: "var(--pine)", "font-size": size, "font-weight": 700 }, text);
  return make("svg", { class: "postmark", viewBox: "0 0 62 62", role: "img", "aria-label": `Watched ${longDate(date)}` },
    make("circle", { ...ring, r: 28.2, "stroke-width": 1.9 }), make("circle", { ...ring, r: 23.9, "stroke-width": 1 }),
    line(when.toLocaleDateString("en-US", { month: "short" }).toUpperCase(), 22, 11.5),
    line(String(when.getDate()), 38, 18.6), line(String(when.getFullYear()), 48, 10.5));
}

function review(text) {
  const words = make("p", { class: "review short" }, text);
  const more = make("button", { class: "more", type: "button", "aria-expanded": "false", hidden: "" }, "Read more");
  more.addEventListener("click", () => {
    const isShort = words.classList.toggle("short");
    more.textContent = isShort ? "Read more" : "Show less";
    more.setAttribute("aria-expanded", String(!isShort));
  });
  // The button shows only when some of the review is hidden, which depends on the width.
  // Half a line of slack, because tall letters can poke out of the last line.
  const measure = () => {
    if (words.classList.contains("short")) more.hidden = words.scrollHeight <= words.clientHeight + 10;
  };
  new ResizeObserver(measure).observe(words);
  // The lettering arrives after the words, and may wrap them differently without changing the height.
  document.fonts.addEventListener("loadingdone", measure);
  return [words, more];
}

function card(movie) {
  const [last, ...earlier] = movie.watches;
  const facts = [movie.year, movie.minutes && `${movie.minutes} min`].filter(Boolean).join(", ");
  return make("article", { class: "card" },
    make("div", { class: "side" }, poster(movie), postmark(last.date)),
    make("div", { class: "words" },
      last.service ? stamp(last.service) : null,
      make("h3", {}, movie.title),
      facts ? make("p", { class: "facts" }, facts) : null,
      movie.rating != null ? stars(movie.rating) : null,
      verdict(movie), categories(movie),
      ...(movie.review ? review(movie.review) : []),
      earlier.length ? make("p", { class: "again" }, `Also watched ${earlier.map((watch) => longDate(watch.date)).join("; ")}`) : null));
}

const byTitle = (a, b) => sortable(a.title).localeCompare(sortable(b.title));
const sortable = (title) => title.replace(/^(the|a|an) /i, "");
const byDate = (a, b) => b.watches[0].date.localeCompare(a.watches[0].date) || byTitle(a, b);
const ORDERS = { date: byDate, title: byTitle, rating: (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byDate(a, b) };

function say(message) {
  $("note").textContent = message;
  $("note").hidden = false;
}

async function start() {
  // "?sample" shows made-up movies while working on the page. That file is never published.
  const file = new URLSearchParams(location.search).has("sample") ? "sample.json" : "movies.json";
  const response = await fetch(file, { cache: "no-cache" });
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  const { movies } = await response.json();
  for (const movie of movies) movie.watches = [...(movie.watches ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  const watched = movies.filter((movie) => movie.watches.length);
  const waiting = movies.filter((movie) => !movie.watches.length).sort(byTitle);
  if (!movies.length) return say("No movies yet. Check back soon!");

  const draw = (order) => $("watched").replaceChildren(...[...watched].sort(ORDERS[order]).map(card));
  draw("date");
  $("count").textContent = watched.length === 1 ? "1 movie watched" : `${watched.length} movies watched`;
  $("controls").hidden = watched.length < 2;
  $("controls").addEventListener("change", (event) => draw(event.target.value));
  $("to-watch").replaceChildren(...waiting.map((movie) => make("li", {}, poster(movie), movie.title, verdict(movie), categories(movie))));
  $("next").hidden = !waiting.length;
}

start().catch((error) => {
  console.error(error);
  say("The movies didn't load. Try again in a minute.");
});
