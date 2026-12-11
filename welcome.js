"use strict";

const get = (id) => document.getElementById(id);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const music = get("music");
const clink = get("clink");
const sound = get("sound");
const program = get("program");
let soundEnabled = false;

function renderSound() {
  sound.setAttribute("aria-pressed", String(soundEnabled));
  sound.setAttribute("aria-label", soundEnabled ? "Выключить звук" : "Включить звук");
  get("sound-label").textContent = soundEnabled ? "Звук включён" : "Звук выключен";
}

function playMusic() {
  soundEnabled = true;
  renderSound();
  music.play().catch(() => {
    if (music.paused) {
      soundEnabled = false;
      renderSound();
    }
  });
}

sound.addEventListener("click", () => {
  if (!soundEnabled) {
    playMusic();
    return;
  }
  soundEnabled = false;
  music.pause();
  clink.pause();
  renderSound();
});

function programStart() {
  program.hidden = false;
  sound.hidden = false;
  get("program-link").hidden = false;
  get("continue").hidden = false;
  get("start").hidden = true;
  initScrollEffects();
}

get("start").addEventListener("click", () => {
  playMusic();
  get("top").classList.add("started");
  programStart();
  get("continue").focus({preventScroll:true});
  fireworks(0.5, 0.63, 54);
  addFlash(0.14, 0.36);
  setTimeout(() => addFlash(0.87, 0.46), 460);
}, {once:true});

get("ticker-toggle").addEventListener("click", (event) => {
  const button = event.currentTarget;
  const paused = get("ticker-track").classList.toggle("paused");
  button.setAttribute("aria-pressed", String(paused));
  button.setAttribute("aria-label", paused ? "Запустить новостную строку" : "Остановить новостную строку");
  button.textContent = paused ? "▶" : "Ⅱ";
});

let toastTimer;
function toast() {
  const bar = get("bar");
  const toastLine = get("toast-line");
  clearTimeout(toastTimer);
  bar.classList.remove("clinking");
  toastLine.classList.remove("on");
  void bar.offsetWidth;
  bar.classList.add("clinking");
  if (soundEnabled) {
    clink.currentTime = 0;
    clink.play().catch(() => {});
  }
  toastTimer = setTimeout(() => {
    toastLine.textContent = "За дружбу, которая не боится расстояний!";
    toastLine.classList.add("on");
    burstAt(get("bar"), 56);
  }, motion.matches ? 0 : 360);
}
get("toast").addEventListener("click", toast);

get("award").addEventListener("click", (event) => {
  const medal = get("medal");
  medal.classList.remove("awarded");
  void medal.offsetWidth;
  medal.classList.add("awarded");
  get("award-status").textContent = "Полине Гульковой вручена золотая медаль почётного гостя Северодвинска.";
  burstAt(medal, 78);
  event.currentTarget.textContent = "Повторить вручение";
});

function celebrateFinale() {
  fireworks(.18,.58,40);
  fireworks(.82,.59,40);
  setTimeout(() => fireworks(.5,.32,37), 220);
}
get("again").addEventListener("click", celebrateFinale);

function countStats() {
  const values = [...get("stats").querySelectorAll(".count")];
  const start = performance.now();
  function draw(now) {
    const progress = Math.min(1, (now - start) / 870);
    const value = Math.round((1 - (1 - progress) ** 3) * 100) + "%";
    values.forEach((element) => { element.textContent = value; });
    if (progress < 1) requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

function initScrollEffects() {
  if (!("IntersectionObserver" in window) || motion.matches) return;
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("visible");
      reveal.unobserve(entry.target);
    }
  }, {threshold:.08});
  for (const item of program.querySelectorAll(".reveal")) {
    item.classList.add("reveal-ready");
    reveal.observe(item);
  }
  const once = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (entry.target.id === "stats") countStats();
      else celebrateFinale();
      once.unobserve(entry.target);
    }
  }, {threshold:.4});
  once.observe(get("stats"));
  once.observe(get("finale"));
}

const canvas = get("effects");
const ctx = canvas.getContext("2d");
const gold = ["#f1cb75","#f4e3a8","#cda04f","#f0b357","#ffe8b0","#bd8040","#e7c684"];
let pieces = [];
let flashes = [];
let frame = 0;
let width = 0;
let height = 0;
let previous = 0;

function prepareEffects() {
  if (frame) return;
  const density = Math.min(devicePixelRatio || 1, 1.75);
  width = document.documentElement.clientWidth;
  height = innerHeight;
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  ctx.setTransform(density, 0, 0, density, 0, 0);
  previous = 0;
  frame = requestAnimationFrame(drawEffects);
}

function fireworks(x, y, count) {
  if (!ctx || motion.matches) return;
  prepareEffects();
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.8 + Math.random() * 7.7;
    pieces.push({
      x: width * x, y: height * y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2,
      color: gold[i % gold.length], size: 2 + Math.random() * 4.7,
      rotation: Math.random() * Math.PI, spin: .2 * Math.random() - .1,
      age: 0, life: 45 + Math.random() * 68, ribbon: i % 3 !== 0
    });
  }
}

function addFlash(x, y) {
  if (!ctx || motion.matches) return;
  prepareEffects();
  flashes.push({x:width*x,y:height*y,age:0});
}

function burstAt(element, count) {
  const rect = element.getBoundingClientRect();
  const x = (rect.left + rect.width * .5) / innerWidth;
  const y = Math.max(.18, Math.min(.82, (rect.top + rect.height * .35) / innerHeight));
  fireworks(x, y, count);
}

function drawEffects(now) {
  const step = previous ? Math.min((now - previous) / 16.67, 2.4) : 1;
  previous = now;
  ctx.clearRect(0,0,width,height);
  for (const p of pieces) {
    p.age += step;
    p.x += p.vx * step;
    p.y += p.vy * step;
    p.vx *= .986 ** step;
    p.vy += (p.ribbon ? .12 : .067) * step;
    p.rotation += p.spin * step;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (p.life - p.age) / 22));
    ctx.fillStyle = p.color;
    ctx.translate(p.x,p.y);
    ctx.rotate(p.rotation);
    if (p.ribbon) {
      const flute = .23 + Math.abs(Math.cos(p.age/8));
      ctx.fillRect(-p.size*.5,-p.size*.32,p.size*1.9,p.size*flute);
    } else {
      ctx.fillRect(-p.size/2,-.55,p.size,1.1);
      ctx.fillRect(-.55,-p.size/2,1.1,p.size);
    }
    ctx.restore();
  }
  for (const f of flashes) {
    f.age += step;
    const size = Math.min(width * .32, 245);
    const light = ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,size);
    light.addColorStop(0,"#fff4cf");
    light.addColorStop(.14,"#fff1c78a");
    light.addColorStop(1,"#fff8e400");
    ctx.save();
    ctx.globalAlpha = Math.max(0,.72*(1 - f.age/20));
    ctx.fillStyle = light;
    ctx.fillRect(f.x-size,f.y-size,size*2,size*2);
    ctx.restore();
  }
  pieces = pieces.filter((p) => p.age < p.life);
  flashes = flashes.filter((f) => f.age < 20);
  if (pieces.length || flashes.length) frame = requestAnimationFrame(drawEffects);
  else {
    ctx.clearRect(0,0,width,height);
    frame = 0;
  }
}
