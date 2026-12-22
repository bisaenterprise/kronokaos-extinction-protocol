/* KronoKaos: o relógio é o scroll. Depende só de GSAP + ScrollTrigger (guardados em js/). */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement;

/* ---------- versão, copiar, ampliar: funciona sempre ---------- */
$$("[data-zip]").forEach(a => a.href = JOGO.zip);
$$("[data-versao]").forEach(e => e.textContent = JOGO.versao);
$$("[data-tamanho]").forEach(e => e.textContent = JOGO.tamanho);
$("[data-sha]").textContent = JOGO.sha256;
$("#copy").onclick = async e => {
  try { await navigator.clipboard.writeText(JOGO.sha256); e.target.textContent = "Copiado"; }
  catch { e.target.textContent = "Seleciona e copia"; }
};
const zoom = $("#zoom");
$$(".captura button").forEach(b => b.onclick = () => { const i = $("img", b), z = $("img", zoom); z.src = i.src; z.alt = i.alt; zoom.showModal(); });
zoom.onclick = () => zoom.close();
$$(".heroi").forEach(h => h.style.setProperty("--cor", h.dataset.cor));

if (!window.gsap || !window.ScrollTrigger || !window.CENAS) { raiz.classList.remove("cine"); return; }
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const mm = gsap.matchMedia();
mm.add({
  cine: "(prefers-reduced-motion: no-preference)",
  alto: "(max-width:760px),(max-aspect-ratio:4/5)"
}, ctx => {
  const { cine, alto } = ctx.conditions;
  raiz.classList.toggle("cine", !!cine);
  if (!cine) return;
  const fim = [relogio(), eclipse(alto), CENAS.medida(alto), CENAS.capitulos(alto), herois(alto), CENAS.caminhos(alto), CENAS.horda(alto), CENAS.equipa(alto), CENAS.chegada(alto)];
  return () => { fim.forEach(f => f && f()); };
});

/* ---------- o relógio: 03h17 no início, 03h17 no fim ---------- */
function relogio() {
  const hora = $("#hora"), ph = $("#p-hora"), pm = $("#p-min"), INI = 3 * 60 + 17, t = { m: 0 };
  let antes = "";
  const pinta = () => {
    const m = INI + t.m;
    ph.setAttribute("transform", `rotate(${(m / 2) % 360})`);
    pm.setAttribute("transform", `rotate(${(m * 6) % 360})`);
    const i = Math.round(m), s = `${String(Math.floor(i / 60) % 24).padStart(2, "0")}h${String(i % 60).padStart(2, "0")}`;
    if (s !== antes) hora.textContent = antes = s;
  };
  const andar = gsap.to(t, { m: 1440, ease: "none", onUpdate: pinta, scrollTrigger: { start: 0, endTrigger: ".chegada", end: "center 79%", scrub: .6 } });
  // À chegada, os ponteiros correm até à hora das sirenes.
  if (scrollY < 40) gsap.from([ph, pm], { attr: { transform: "rotate(0)" }, duration: 1.5, ease: "power3.out", onComplete: pinta });
  return () => { andar.scrollTrigger && andar.scrollTrigger.kill(); hora.textContent = "03h17"; };
}

/* ---------- cena 1: a câmara sobe entre os heróis e o O tapa a luz ---------- */
function eclipse(alto) {
  const cena = $("#eclipse"), palco = $(".palco", cena), mundo = $(".mundo", cena), logo = $(".logo", cena), aber = $(".abertura", cena);
  const anel = $("#anel"), W = () => palco.clientWidth, H = () => palco.clientHeight;
  // posição de repouso do anel no palco; offset* ignora as transformações em curso
  const base = () => {
    const s = getComputedStyle(aber).translate.split(" "), ty = s[1] ? (s[1].includes("%") ? parseFloat(s[1]) / 100 * aber.offsetHeight : parseFloat(s[1])) : 0;
    return { x: aber.offsetLeft + logo.offsetLeft + logo.offsetWidth * .5028, y: aber.offsetTop + ty + logo.offsetTop + logo.offsetHeight * .4297, d: logo.offsetWidth * .2307 };
  };
  const ESC_G = alto ? 1.5 : 1.75, ALVO_Y = .42;
  const cabeca = () => ({ x: mundo.offsetLeft + mundo.offsetWidth * (.499 + ESC_G * (.4892 - .499)), y: mundo.offsetTop + mundo.offsetHeight * (.2 + ESC_G * (.105 - .2)) });
  const diam = () => alto ? W() * .98 : H() * .74;             // imagem inteira do anel durante o eclipse
  const cobre = () => Math.hypot(W(), H()) * 1.12 / (base().d * .5357);
  const greyBase = alto ? { xPercent: 9, yPercent: 3 } : { xPercent: 0, yPercent: 0 };
  gsap.set(".c-grey,.c-olhos,.c-sol", greyBase);

  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: cena, start: "top top", end: "bottom bottom", scrub: .8, invalidateOnRefresh: true } });
  const cam = (s, v, ate = .58) => tl.to(s, { ...v, duration: ate - .03, ease: "power1.inOut" }, .03);
  cam(".c-ceu", { scale: 1.13, yPercent: 1.5 });
  cam(".c-vila", { scale: 1.24, yPercent: 3 });
  cam(".c-grey,.c-olhos,.c-sol", { scale: ESC_G, x: () => W() / 2 - cabeca().x - greyBase.xPercent / 100 * mundo.offsetWidth, y: () => H() * ALVO_Y - cabeca().y - greyBase.yPercent / 100 * mundo.offsetHeight });
  cam(".c-viloes", { scale: 1.62, yPercent: 26, xPercent: 6 });
  cam(".nevoa", { opacity: 1 }, .4);                       // o pó que a câmara levanta
  cam(".c-heroinas", { scale: 2.05, yPercent: 58, xPercent: 5 }, .56);
  cam(".c-frente", { scale: 2.9, yPercent: 88, xPercent: 6 }, .50);

  // texto e botões saem cedo; a barra mantém a descarga à mão
  tl.to(".entrada,.desce", { autoAlpha: 0, y: -24, duration: .09 }, .03)
    .to(".sombra", { opacity: 0, duration: .2 }, .06)
  // o O destranca-se como um cofre...
    .to(anel, { rotation: 30, scale: 1.14, duration: .1, ease: "back.inOut(2)", force3D: false }, .04)
    .to(".kron", { x: -46, duration: .1, ease: "power2.out" }, .08)
    .to(".kaos", { x: 46, duration: .1, ease: "power2.out" }, .08)
    .to(".letras", { scale: .74, yPercent: -8, transformOrigin: "50% 45%", duration: .24, ease: "power1.in" }, .15)
    .to(".letras", { autoAlpha: 0, duration: .14 }, .22)
  // ...sobe e cresce até tapar a luz por trás do Grey
    .to(anel, { x: () => W() / 2 - base().x, duration: .36, ease: "power1.inOut" }, .15)
    .to(anel, { y: () => H() * ALVO_Y - base().y, duration: .36, ease: "power2.inOut" }, .15)
    .to(anel, { scale: () => diam() / base().d, rotation: 90, duration: .38, ease: "power2.inOut", force3D: false }, .15)
    .to(".c-sol i", { opacity: 1, scale: 1.25, duration: .32, ease: "power2.in" }, .14)
    .to(".anel .negro", { opacity: 1, duration: .1 }, .4)
    .to(".escuro", { opacity: .95, duration: .13, ease: "power2.in" }, .46)
    .to(".clarao", { opacity: 1, duration: .035, ease: "power2.in" }, .5)
    .to(".clarao", { opacity: 0, duration: .07, ease: "power2.out" }, .54)
    .to(".ponteiros", { opacity: 0, duration: .07 }, .35)
    .fromTo(".coroa", { opacity: 0, scale: .82 }, { opacity: 1, scale: 1, duration: .1, ease: "power2.out" }, .5)
    .to(".coroa.a", { rotation: 24, duration: .42 }, .5)
    .to(".coroa.b", { rotation: 146, duration: .42 }, .5)
  // pausa na totalidade: só a coroa e os olhos. Depois, o disco engole tudo.
    .to(".coroa", { opacity: 0, duration: .1 }, .8)
    .to(".c-olhos img", { opacity: 0, duration: .07 }, .82)
    .to(anel, { scale: cobre, rotation: 120, duration: .24, ease: "power3.in", force3D: false }, .74)
    .to({}, { duration: .02 }, .98);

  // ligeira paralaxe com o rato, só com ponteiro fino
  const solta = [];
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) {
    const camadas = [[".c-ceu img", 4], [".c-vila img", 8], [".c-grey img", 11], [".c-viloes img", 13], [".c-heroinas img", 20], [".c-frente img", 32]]
      .map(([s, k]) => [gsap.quickTo(s, "x", { duration: .9, ease: "power2.out" }), gsap.quickTo(s, "y", { duration: .9, ease: "power2.out" }), k]);
    const olhos = [gsap.quickTo(".c-olhos img", "x", { duration: .9, ease: "power2.out" }), gsap.quickTo(".c-olhos img", "y", { duration: .9, ease: "power2.out" }), 11];
    const mexe = e => { const x = .5 - e.clientX / innerWidth, y = .5 - e.clientY / innerHeight; [...camadas, olhos].forEach(([a, b, k]) => { a(x * k); b(y * k * .5); }); };
    palco.addEventListener("pointermove", mexe);
    solta.push(() => palco.removeEventListener("pointermove", mexe));
  }

  // poeira suspensa: abre-se a partir do ponto de fuga quando a câmara avança
  const tela = $(".po", cena), g = tela.getContext("2d"), N = alto ? 22 : 54;
  const graos = Array.from({ length: N }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 1.6 - .5, z: Math.random(), f: Math.random() * 6.3 }));
  const mede = () => { tela.width = W(); tela.height = H(); };
  const paira = t => {
    if (!tl.scrollTrigger.isActive && scrollY > H()) return;
    const p = Math.min(1, tl.progress() / .56), w = tela.width, h = tela.height;
    g.clearRect(0, 0, w, h);
    if (p >= 1) return;
    g.fillStyle = "#ffc67a";
    for (const d of graos) {
      const e = 1 + p * p * (1 + d.z * 5), x = w * (.5 + (d.x * .62 + Math.sin(t * .11 + d.f) * .02) * e), y = h * (.2 + (d.y + Math.cos(t * .09 + d.f * 2) * .02) * e);
      if (x < 0 || x > w || y < 0 || y > h) continue;
      g.globalAlpha = (.18 + .4 * d.z) * (1 - p) * (.7 + .3 * Math.sin(t * .7 + d.f * 3));
      g.beginPath(); g.arc(x, y, (.7 + d.z * 1.7) * Math.min(3, e), 0, 7); g.fill();
    }
  };
  mede(); addEventListener("resize", mede); gsap.ticker.add(paira);
  return () => { gsap.ticker.remove(paira); removeEventListener("resize", mede); solta.forEach(f => f()); };
}

/* ---------- cena 4: o anel deita-se, vira pedestal e troca o herói ao subir ---------- */
function herois(alto) {
  const cena = $("#herois"), palco = $(".palco", cena), tela = $(".roda", cena), g = tela.getContext("2d");
  const arts = $$(".heroi", cena), nomes = arts.map(a => $(".nome", a)), fichas = arts.map(a => $(".ficha", a)), cores = arts.map(a => a.dataset.cor);
  const titulo = $(".titulo-herois", cena), halo = $(".halo", cena), elenco = $(".elenco", cena);
  const Q = 36, QA = 20, TILT = 88, RAD = Math.PI / 180, INTRO = 1.3, SEG = 1.18, TOTAL = INTRO + SEG * arts.length - .1;
  const NOITE = "#07050d", clamp = gsap.utils.clamp(0, 1), passo = alto ? 2 : 1;
  const fase = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
  const inOut = gsap.parseEase("power2.inOut"), entra = gsap.parseEase("power2.in"), cai = gsap.parseEase("bounce.out"), sai = gsap.parseEase("power3.out");

  /* ----- imagens: ficheiros guardados comprimidos; só o herói atual e os vizinhos ficam descodificados ----- */
  const blobs = new Map(), mapas = new Map();
  let vivo = true, pedido = false, centro = -1;
  const abre = async url => {
    if (!blobs.has(url)) blobs.set(url, fetch(url).then(r => { if (!r.ok) throw Error(url); return r.blob(); }));
    return createImageBitmap(await blobs.get(url));
  };
  const nn = n => String(n).padStart(2, "0");
  const ordem = [0, 18, 34, 2, 32, 4, 9, 27, 6, 30]; for (let i = 0; i < Q; i++) if (!ordem.includes(i)) ordem.push(i);
  async function carrega(k) {
    if (k < 0 || k >= arts.length || mapas.has(k)) return;
    const m = new Array(Q).fill(null); mapas.set(k, m);
    const fila = ordem.filter(i => i % passo === 0), id = arts[k].dataset.id;
    const operario = async () => {
      while (fila.length && vivo && mapas.get(k) === m) {
        const i = fila.shift();
        try { const b = await abre(`img/herois/${id}_${nn(i)}.webp`); if (mapas.get(k) === m) { m[i] = b; pede(); } else b.close(); } catch { /* fica o quadro vizinho */ }
      }
    };
    await Promise.all([operario(), operario(), operario(), operario()]);
  }
  const aros = new Array(QA).fill(null);
  let comecou = false;
  function comeca() {
    if (comecou) return; comecou = true;
    for (let i = 0; i < QA; i++) abre(`img/anel/anel_${nn(i)}.webp`).then(b => { aros[i] = b; pede(); }, () => {});
    foca(0);
  }
  function foca(k) {
    if (!comecou || k === centro) return; centro = k;
    for (const [i, m] of mapas) if (Math.abs(i - k) > 1) { m.forEach(b => b && b.close()); mapas.delete(i); }
    carrega(k).then(() => carrega(k + 1)).then(() => carrega(k - 1));
  }
  const quadro = (k, i) => {
    const m = mapas.get(k); if (!m) return null;
    for (let d = 0; d < Q / 2 + 1; d++) { const a = m[(i + d) % Q] || m[(i - d + Q) % Q]; if (a) return a; }
    return null;
  };

  /* ----- geometria: a mesma câmara do render em Godot (fov 16°, 9° de inclinação, 2,42 m de altura) ----- */
  let W = 0, H = 0, dpr = 1, M = {};
  function mede() {
    W = palco.clientWidth; H = palco.clientHeight; dpr = Math.min(devicePixelRatio || 1, alto ? 2 : 1.6);
    tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
    const hf = alto ? Math.min(H * .665, W * 1.5) : H * 1.02;
    M = { hf, s: hf / 2.42, cx: W / 2, chao: alto ? H * .694 : H * .895, meio: H * (alto ? .42 : .46) };
    M.ped = 2.24 * (alto ? .66 : .82) * M.s;               // diâmetro da imagem do anel deitado
    M.frente = alto ? W * .94 : H * .78;                   // e de frente
    M.cobre = Math.hypot(W, H) * 1.15 / .5357;
    // cada nome enche a largura, sem passar de um teto de altura nem descer até à lista de heróis
    const teto = alto ? H * .2 : Math.min(H * .62, (H * .505 - elenco.offsetHeight - 14) / .415);
    nomes.forEach(n => {
      const s = n.firstElementChild; s.style.setProperty("--corpo", "100px");
      s.style.setProperty("--corpo", Math.min(W * (alto ? .9 : .93) / s.offsetWidth * 100, teto) + "px");
    });
  }
  const yDe = h => M.chao - h * M.s * .9877;
  const tiltDe = h => 90 - Math.atan((2.347 - h) / 8.5) / RAD;

  function aro(x, y, d, tilt, parte) {
    let i = Math.min(QA - 1, Math.round(tilt / TILT * (QA - 1)));
    while (i > 0 && !aros[i]) i--;
    const im = aros[i]; if (!im) return;
    const r = Math.max(.35, Math.min(2.2, Math.cos(tilt * RAD) / Math.cos(i * TILT / (QA - 1) * RAD)));
    g.save();
    if (parte) { g.beginPath(); parte > 0 ? g.rect(0, y, W, H) : g.rect(0, 0, W, y); g.clip(); }
    g.drawImage(im, x - d / 2, y - d / 2 * r, d, d * r);
    g.restore();
  }
  function membrana(x, y, d, tilt, cor, a, cheia) {
    const rx = d / 2 * .5357, ry = Math.max(1, rx * Math.cos(tilt * RAD));
    g.save(); g.translate(x, y); g.scale(1, ry / rx);
    if (cheia) { g.fillStyle = NOITE; g.globalAlpha = cheia; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); }
    const l = g.createRadialGradient(0, 0, rx * .1, 0, 0, rx); l.addColorStop(0, cor + "22"); l.addColorStop(.75, cor + "55"); l.addColorStop(1, cor);
    g.globalAlpha = a; g.globalCompositeOperation = "lighter"; g.fillStyle = l; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill();
    g.restore();
  }
  function figura(k, i, de, ate) {
    const im = quadro(k, i); if (!im || ate <= de) return;
    const w = M.hf * 2 / 3, x = M.cx - w / 2, y = M.chao - M.hf * .9081;
    g.save(); g.beginPath(); g.rect(0, de, W, ate - de); g.clip(); g.drawImage(im, x, y, w, M.hf); g.restore();
  }

  /* ----- um instante da cena ----- */
  const st = { t: 0 };
  let ativo = -2;
  function desenha() {
    pedido = false;
    if (!vivo || !cena.classList.contains("viva")) return;
    const t = st.t; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    let h = 0, velho = -1, novo = 0, giro = 0, luz = 1, corte = -1;     // corte = altura (m) da troca

    if (t < INTRO) {
      const u = t / INTRO;
      const chega = sai(fase(u, 0, .34)), deita = inOut(fase(u, .5, .74));
      if (deita < 1) {                                      // o disco negro afasta-se, mostra-se de frente e tomba
        const tilt = deita * tiltDe(0), d = mix(mix(M.cobre, M.frente, chega), M.ped, deita), y = mix(M.meio, M.chao, deita);
        membrana(M.cx, y, d, tilt, cores[0], .10 + .5 * deita, 1);
        aro(M.cx, y, d, tilt, 0);
        const a = fase(u, .2, .32) * (1 - fase(u, .56, .68));
        titulo.style.opacity = a; titulo.style.transform = `translateY(${y - M.meio}px) perspective(900px) rotateX(${tilt * .9}deg) scale(${mix(1, .8, deita)})`;
        halo.style.opacity = deita * .5; mostra(-1); troca(-1, 0, H);
        return;
      }
      titulo.style.opacity = 0;
      const sobe = inOut(fase(u, .74, .92)), desce = cai(fase(u, .92, 1));
      h = 2.12 * (sobe - desce); corte = desce > 0 ? 9 : h; giro = -.02 * (1 - sobe); luz = .5 + .5 * sobe;
      novo = 0; velho = -1; mostra(sobe > .6 ? 0 : -1);
    } else {
      titulo.style.opacity = 0;
      const v = Math.min(arts.length - 1e-4, (t - INTRO) / SEG), k = Math.floor(v), u = v - k;
      giro = u - .62 * Math.sin(2 * Math.PI * u) / (2 * Math.PI);        // demora-se de frente, passa depressa de costas
      velho = novo = k;
      if (k < arts.length - 1 && u > .74) {
        const sobe = inOut(fase(u, .74, .91)), desce = cai(fase(u, .91, 1));
        h = 2.12 * (sobe - desce); corte = desce > 0 ? 9 : h; novo = k + 1;
        mostra(sobe > .5 ? novo : k);
      } else { corte = 9; mostra(k); }
      foca(sobeu(u) ? Math.min(arts.length - 1, k + 1) : k);
    }

    const y = yDe(h), tilt = tiltDe(h), i = ((Math.round(giro * Q) % Q) + Q) % Q;
    const yc = corte >= 9 ? -10 : y, cor = cores[novo], corA = velho >= 0 ? cores[velho] : cor, noAr = Math.min(1, h * 4);
    halo.style.opacity = luz;
    palco.style.setProperty("--cor", (corte >= 9 || h > 1.05) ? cor : corA);

    // luz do pedestal no chão e sombra de contacto
    membrana(M.cx, M.chao, M.ped * 1.02, tiltDe(0), corte >= 9 || h > .1 ? cor : corA, .34 + .3 * noAr, .9);
    g.save(); g.translate(M.cx, M.chao); g.scale(1, .26); g.globalAlpha = .62;
    const sm = g.createRadialGradient(0, 0, 0, 0, 0, M.s * .42); sm.addColorStop(0, "#000"); sm.addColorStop(1, "transparent");
    g.fillStyle = sm; g.beginPath(); g.arc(0, 0, M.s * .42, 0, 7); g.fill(); g.restore();

    aro(M.cx, y, M.ped, tilt, -1);
    if (velho >= 0 && velho !== novo && corte < 9) figura(velho, i, 0, y);
    figura(novo, i, Math.max(0, yc), H);
    if (noAr > 0) membrana(M.cx, y, M.ped, tilt, cor, corte >= 9 ? .3 * noAr : .95 * noAr, 0);
    aro(M.cx, y, M.ped, tilt, 1);
    troca(corte >= 9 ? -1 : velho, novo, yc);
  }
  const sobeu = u => u > .8;
  // o nome gigante também é cortado pela linha do anel: antigo por cima, novo por baixo
  function troca(velho, novo, y) {
    nomes.forEach((n, k) => {
      n.style.clipPath = k === novo ? `inset(${Math.max(0, y)}px 0 0 0)` : k === velho ? `inset(0 0 ${Math.max(0, H - y)}px 0)` : "inset(100% 0 0 0)";
    });
  }
  const botoes = [];
  function mostra(k) {
    if (k === ativo) return; ativo = k;
    fichas.forEach((f, i) => f.classList.toggle("ativa", i === k));
    botoes.forEach((b, i) => b.setAttribute("aria-current", i === k));
    elenco.classList.toggle("pronto", k >= 0);
  }
  function pede() { if (!pedido) { pedido = true; requestAnimationFrame(desenha); } }

  /* ----- escolher um herói é andar no tempo: setas, teclado, toque e nomes ----- */
  const anda = gsap.to(st, {
    t: TOTAL, ease: "none", onUpdate: pede,
    scrollTrigger: { trigger: cena, start: "top top", end: "bottom bottom", scrub: .7, onRefresh: () => { mede(); pede(); },
      onToggle: s => { if (s.isActive || s.progress === 1) vida(true); else vida(false); }, onUpdate: s => vida(s.progress > 0) }
  });
  function vida(on) { if (cena.classList.contains("viva") !== on) { cena.classList.toggle("viva", on); on && comeca(); pede(); } }
  const pre = ScrollTrigger.create({ trigger: cena, start: () => "top " + innerHeight * 1.7, once: true, onEnter: comeca });
  const alvo = k => { const s = anda.scrollTrigger, t = INTRO + SEG * (k + .03); return s.start + (s.end - s.start) * t / TOTAL; };
  let viagem;
  function ir(k) {
    k = Math.max(0, Math.min(arts.length - 1, k));
    const o = { y: scrollY }, fimY = alvo(k); viagem && viagem.kill();
    viagem = gsap.to(o, { y: fimY, duration: Math.min(1.9, 1.05 + Math.abs(k - ativo) * .16), ease: "power2.inOut", onUpdate: () => scrollTo(0, o.y) });
  }
  const larga = () => viagem && viagem.kill();
  const ul = $("ul", elenco); ul.textContent = "";
  arts.forEach((a, k) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.textContent = $(".nome", a).textContent.replace(/\s+/g, " ").trim(); b.setAttribute("aria-current", "false"); b.onclick = () => ir(k);
    li.append(b); ul.append(li); botoes.push(b);
  });
  $$(".seta", elenco).forEach(b => b.onclick = () => ir(ativo + +b.dataset.passo));
  const tecla = e => {
    if (!anda.scrollTrigger.isActive || ativo < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); ir(ativo + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); ir(ativo - 1); }
  };
  let toque = null;
  const poe = e => { toque = [e.touches[0].clientX, e.touches[0].clientY]; larga(); };
  const tira = e => {
    if (!toque || ativo < 0) return;
    const dx = e.changedTouches[0].clientX - toque[0], dy = e.changedTouches[0].clientY - toque[1]; toque = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) ir(ativo + (dx < 0 ? 1 : -1));
  };
  addEventListener("keydown", tecla); addEventListener("wheel", larga, { passive: true });
  tela.addEventListener("touchstart", poe, { passive: true }); tela.addEventListener("touchend", tira, { passive: true });

  mede(); document.fonts.ready.then(() => { if (vivo) { mede(); pede(); } });

  // A placa gráfica prepara cada efeito na primeira vez que o vê. Com a página ainda parada no topo,
  // mostram-se todos uma vez, quase invisíveis, para a primeira descida não soluçar.
  const quadroSeguinte = () => new Promise(ok => requestAnimationFrame(() => setTimeout(ok, 60)));
  async function aquece() {
    const parado = () => vivo && scrollY < 5 && !comecou, im = $("#anel .aro");
    if (!parado() || !im.complete) return;
    for (const e of $$("#eclipse .coroa.a, #eclipse .clarao, #eclipse .negro, #eclipse .escuro")) {
      const antes = e.style.opacity; e.style.opacity = .004; await quadroSeguinte(); e.style.opacity = antes;
      if (!parado()) return;
    }
    const falso = new Array(Q).fill(im); mapas.set(0, falso); mapas.set(1, falso); aros[0] = im;
    cena.classList.add("viva", "aquece");
    for (const t of [INTRO * .3, INTRO * .62, INTRO * .85, INTRO + SEG * .3, INTRO + SEG * .85]) {
      if (!parado()) break;
      st.t = t; desenha(); await quadroSeguinte();
    }
    if (mapas.get(0) === falso) mapas.delete(0); if (mapas.get(1) === falso) mapas.delete(1); if (aros[0] === im) aros[0] = null;
    cena.classList.remove("aquece");
    // quem começou a descer a meio não pode ficar com este palco à vista antes do tempo
    st.t = anda.progress() * TOTAL; desenha(); if (anda.scrollTrigger.progress === 0) cena.classList.remove("viva");
    for (const f of [...CENAS.quentes]) { if (!parado()) return; await quadroSeguinte(); await f(im); }
  }
  const quente = setTimeout(aquece, 1700);

  return () => {
    vivo = false; clearTimeout(quente); pre.kill(); larga();
    removeEventListener("keydown", tecla); removeEventListener("wheel", larga);
    tela.removeEventListener("touchstart", poe); tela.removeEventListener("touchend", tira);
    for (const m of mapas.values()) m.forEach(b => b && b.close()); aros.forEach(b => b && b.close());
    cena.classList.remove("viva"); nomes.forEach(n => n.removeAttribute("style")); titulo.removeAttribute("style");
  };
}
})();
