/* KronoKaos: cenas 2, 3, 5, 6, 7 e 8. Cada função liga uma cena e devolve a sua limpeza. */
window.CENAS = (() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NOITE = "#07050d", OURO = "#ffb849", RAD = Math.PI / 180, DENTRO = .5357;      // raio interior do anel / raio da imagem
const prende = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), fase = (t, a, b) => prende((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const suave = k => k * k * (3 - 2 * k), entra = k => k * k * k, sai = k => 1 - (1 - k) ** 3;
const nn = n => String(n).padStart(2, "0");
const sorte = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// cenas em canvas que a página, parada no topo, desenha uma vez às escondidas para a placa gráfica preparar os efeitos (ver aquece() em site.js)
const quentes = [], descarga = async c => { (await createImageBitmap(c, 0, 0, 8, 8)).close(); };
const imagem = async url => { const r = await fetch(url); if (!r.ok) throw Error(url); return createImageBitmap(await r.blob()); };

/* ---------- cena 2: a palavra é aberta por um paquímetro que mede o ecrã de quem a lê ---------- */
function medida(alto) {
  const cena = $("#medida"), credo = $(".credo", cena), peca = $(".peca", cena), span = $(".mede span", cena), cota = $(".cota", cena), mira = $(".mira", cena), regua = $(".regua", cena);
  const texto = credo.textContent; let L = 0;
  credo.innerHTML = texto.split(" ").map(p => `<span>${p}</span>`).join(" ");
  mira.innerHTML = Array.from({ length: 60 }, (_, i) => `<path d="M0 ${i % 5 ? -190 : -178}V-198" transform="rotate(${i * 6})"/>`).join("") + '<path d="M-60 0H-12M12 0H60M0 -60V-12M0 12V60"/>';
  const mede = () => {
    L = alto ? innerHeight * .74 : document.documentElement.clientWidth - 2 * parseFloat(getComputedStyle(cena).paddingLeft);
    peca.style.width = L + "px"; span.style.fontSize = "100px";
    span.style.fontSize = 100 * L / span.offsetWidth + "px";
  };
  mede();
  gsap.set($$("span", credo), { opacity: .09 });
  const palavras = gsap.to($$("span", credo), { opacity: 1, stagger: .5, duration: 1, ease: "none", scrollTrigger: { trigger: credo, start: "top 78%", end: "center 42%", scrub: .4 } });
  const o = { k: 0 }, meia = $$(".maxila", cena);
  const pinta = () => {
    const k = Math.max(.012, o.k), d = L / 2 * k;
    span.style.transform = `scaleX(${k})`; regua.style.clipPath = `inset(0 ${(1 - k) * 50}%)`;
    meia[0].style.transform = `translateX(${-d}px)`; meia[1].style.transform = `translateX(${d}px)`;
    cota.textContent = Math.round(L * o.k) + " px";
  };
  const abre = gsap.timeline({ scrollTrigger: { trigger: ".paquimetro", start: "top 62%", end: "center 50%", scrub: .5, onRefresh: () => { mede(); pinta(); } }, onUpdate: pinta })
    .to(o, { k: 1, duration: 1, ease: "power2.inOut" });
  const roda = gsap.fromTo(mira, { rotation: -40 }, { rotation: 50, ease: "none", scrollTrigger: { trigger: ".paquimetro", start: "top bottom", end: "bottom top", scrub: .6 } });
  const barra = ScrollTrigger.create({ trigger: cena, start: "top top", end: "bottom 80px", onToggle: s => $(".barra").classList.toggle("noite", s.isActive) });
  document.fonts.ready.then(() => { mede(); pinta(); });
  return () => { barra.kill(); $(".barra").classList.remove("noite"); [palavras, abre, roda].forEach(a => a.scrollTrigger && a.scrollTrigger.kill()); credo.textContent = texto; [span, regua, peca, ...meia].forEach(e => e.removeAttribute("style")); cota.textContent = ""; };
}

/* ---------- cena 3: o anel abre como uma íris e atravessa-se para dentro de cada mapa ---------- */
function capitulos(alto) {
  const cena = $("#capitulos"), palco = $(".palco", cena), tela = $(".lente", cena), g = tela.getContext("2d");
  const arts = $$(".capitulo", cena), textos = arts.map(a => [$(".lugar", a), $(".chefe", a)]);
  const N = alto ? 9 : 18, FL = alto ? [720, 1280] : [1280, 720], nome = (k, i) => `img/mapas/${alto ? "a" : "m"}${k}_${nn(i)}.webp`;
  const PO = ["#ffd9a0", "#8ff5ee", "#ff6f73"], VEU = ["28,12,4", "10,6,26", "3,7,16"], LAMINAS = 9;
  const filme = [[], [], []], pedidos = [0, 0, 0]; let aro = null, W = 0, H = 0, dpr = 1, vivo = true, pedido = false;
  const r = sorte(9), graos = Array.from({ length: alto ? 16 : 34 }, () => [r() * 6.283, .12 + r() * .9, r(), .6 + r() * 1.6]);
  const mede = () => { W = palco.clientWidth; H = palco.clientHeight; dpr = Math.min(devicePixelRatio || 1, alto ? 2 : 1.5); tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); };

  // primeiro os quadros espaçados, depois os do meio; só o capítulo atual e os vizinhos ficam descodificados
  async function carrega(k) {
    if (k < 0 || k > 2 || pedidos[k]) return; const vez = pedidos[k] = Date.now() + k;
    const fila = [...Array(N).keys()].sort((a, b) => (a % 4 ? 1 : 0) - (b % 4 ? 1 : 0) || a - b);
    const op = async () => { while (fila.length && vivo && pedidos[k] === vez) { const i = fila.shift(); try { const b = await imagem(nome(k, i)); if (pedidos[k] === vez && vivo) { filme[k][i] = b; pede(); } else b.close(); } catch { /* fica o quadro vizinho */ } } };
    await Promise.all([op(), op(), op(), op()]);
  }
  let centro = -1;
  function foca(k) {
    if (k === centro) return; centro = k;
    [0, 1, 2].forEach(i => { if (Math.abs(i - k) > 1 && pedidos[i]) { pedidos[i] = 0; filme[i].forEach(b => b && b.close()); filme[i] = []; } });
    carrega(k).then(() => carrega(k + 1)).then(() => carrega(k - 1));
  }
  const quadro = (k, i) => { for (let d = 0; d < N; d++) { const a = filme[k][i - d] || filme[k][i + d]; if (a) return a; } return null; };

  function mapa(k, v, foco) {
    const bruto = v * (N - 1), f = mix(bruto, Math.round(bruto), pousa.k), i = Math.min(N - 2, Math.floor(f)), q = f - i, z = alto ? .075 : .04, e = Math.max(W / FL[0], H / FL[1]) * (1 + .2 * foco), fx = mix(.5, alto ? .56 : .575, foco);
    const poe = (im, s, a) => { if (!im) return; const w = FL[0] * e * s, h = FL[1] * e * s, x = prende(W / 2 - w * fx, W - w, 0), y = (H - h) * .46; g.globalAlpha = a; g.drawImage(im, x, y, w, h); };
    poe(quadro(k, i), 1 + z * q, 1); const troca = suave(fase(q, .36, .64)); if (troca > 0) poe(quadro(k, i + 1), Math.max(1, 1 + z * (q - .5)), troca); g.globalAlpha = 1;
    // poeira, esporos e faúlhas: abrem a partir do ponto de fuga
    g.strokeStyle = PO[k]; g.lineCap = "round";
    for (const [a, d, p, l] of graos) {
      const u = (p + v * 1.7) % 1, dist = d * u * u * Math.max(W, H) * .8, x = W * .5 + Math.cos(a) * dist, y = H * .42 + Math.sin(a) * dist * .7, c = 2 + 26 * u * u;
      g.globalAlpha = .5 * Math.sin(Math.PI * u); g.lineWidth = l * (1 + u); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * c, y + Math.sin(a) * c * .7); g.stroke();
    }
    g.globalAlpha = 1;
  }
  // polígono das lâminas: gira enquanto abre, como a íris de uma objetiva
  function boca(x, y, ap, gira) { for (let i = 0; i <= LAMINAS; i++) { const a = gira + i / LAMINAS * 6.2832, R = ap / Math.cos(Math.PI / LAMINAS); i ? g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R) : g.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } }
  function iris(x, y, R, ab, cor) {
    if (ab >= 1) return; const ap = R * ab, gira = ab * 1.5;
    g.save(); g.beginPath(); g.arc(x, y, R, 0, 6.2832); g.clip();
    g.fillStyle = "#0d0a12"; g.beginPath(); g.rect(x - R, y - R, 2 * R, 2 * R); if (ap > .5) boca(x, y, ap, gira); g.fill("evenodd");
    const V = ap / Math.cos(Math.PI / LAMINAS), lado = Math.sqrt(Math.max(0, R * R - ap * ap));
    for (let i = 0; i < LAMINAS; i++) {
      const a = gira + (i + .5) / LAMINAS * 6.2832, nx = Math.cos(a), ny = Math.sin(a), tx = -ny, ty = nx, meio = V * Math.sin(Math.PI / LAMINAS);
      const x0 = x + nx * ap - tx * meio, y0 = y + ny * ap - ty * meio, x1 = x + nx * ap + tx * lado, y1 = y + ny * ap + ty * lado;
      const l = g.createLinearGradient(x0, y0, x0 + nx * R * .5, y0 + ny * R * .5); l.addColorStop(0, "rgba(94,70,58,.55)"); l.addColorStop(.35, "rgba(40,30,38,.25)"); l.addColorStop(1, "transparent");
      g.fillStyle = l; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1 + nx * R, y1 + ny * R); g.lineTo(x0 + nx * R, y0 + ny * R); g.fill();
      g.strokeStyle = cor; g.globalAlpha = .5 * Math.min(1, ab * 5 + .12); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.globalAlpha = 1;
    }
    g.restore();
  }

  const st = { t: 0 }, pousa = { k: 0 };
  const assenta = gsap.delayedCall(.14, () => gsap.to(pousa, { k: 1, duration: .3, ease: "power1.out", overwrite: true, onUpdate: pede })).pause();
  const mexeu = () => { if (pousa.k > 0) gsap.to(pousa, { k: 0, duration: .18, overwrite: true }); assenta.restart(true); };
  function desenha() {
    pedido = false; if (!vivo) return;
    const t = Math.min(2.9999, st.t), k = Math.floor(t), u = t - k, x = W / 2, y = H * (alto ? .42 : .5), D0 = alto ? W * 1.02 : H * .88, R0 = D0 / 2 * DENTRO, Rx = Math.hypot(W, H) * .56, cor = getComputedStyle(arts[k]).getPropertyValue("--cor");
    foca(k);
    let R = R0, ab = 1, anel = 1;
    if (u < .34) { ab = suave(fase(u, k ? .02 : .05, .19)); R = mix(R0, Rx * 1.5, entra(fase(u, .15, .34))); }
    else if (k < 2) { R = mix(Rx * 1.5, R0, sai(fase(u, .85, .95))); ab = 1 - suave(fase(u, .91, 1)); }
    else { R = Rx; ab = 1 - suave(fase(u, .87, .975)); anel = 0; }                                      // AXIOMA: a íris fecha sem o anel, que volta já no palco dos heróis
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = NOITE; g.fillRect(0, 0, W, H);
    const cx = x, cy = y, foco = suave(fase(u, .82, .95));
    if (ab > .002) {
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 6.2832); g.clip();
      if (ab < 1) { g.beginPath(); boca(cx, cy, R * ab, ab * 1.5); g.clip(); }
      mapa(k, fase(u, .03, .88), foco); g.restore();
    }
    const tx = suave(fase(u, .32, .4)) * (1 - suave(fase(u, .82, .88))), tb = suave(fase(u, .56, .64)) * (1 - suave(fase(u, .82, .88)));
    if (tx > 0) {                                                                                       // véu só por baixo do texto
      const l = alto ? g.createLinearGradient(0, H, 0, H * .42) : g.createLinearGradient(0, 0, W * (k === 2 ? .64 : .56), 0);
      l.addColorStop(0, `rgba(${VEU[k]},.93)`); l.addColorStop(.5, `rgba(${VEU[k]},.72)`); l.addColorStop(1, `rgba(${VEU[k]},0)`);
      g.globalAlpha = tx; g.fillStyle = l; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    }
    iris(cx, cy, R, ab, cor);
    if (k === 2 && u > .93) { g.globalAlpha = fase(u, .93, .985); g.fillStyle = NOITE; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (anel && aro && R < Rx * 1.35) { const d = R * 2 / DENTRO; g.save(); g.translate(cx, cy); g.rotate((t * 70 + 120) * RAD); g.drawImage(aro, -d / 2, -d / 2, d, d); g.restore(); }
    textos.forEach(([a, b], i) => { const on = i === k; a.style.opacity = on ? tx : 0; b.style.opacity = on ? tb : 0; a.style.visibility = b.style.visibility = on && tx > .01 ? "visible" : "hidden"; if (on) { a.style.transform = `translateX(${(1 - tx) * -40}px)`; b.style.transform = `translateX(${(1 - tb) * -40}px)`; } });
  }
  function pede() { if (!pedido) { pedido = true; requestAnimationFrame(desenha); } }
  let ligado = false;
  const quente = async im => { if (ligado || !vivo) return; aro = im; filme[0] = Array(N).fill(im); centro = 0; for (const t of [.06, .16, .7, .93]) { st.t = t; desenha(); await descarga(tela); } if (!ligado) aro = null; filme[0] = filme[0].map(b => b === im ? null : b); centro = -1; st.t = anda.progress() * 3; if (ligado) pede(); };
  quentes.push(quente);
  const liga = () => { if (!ligado) { ligado = true; imagem("img/anel/anel_00.webp").then(b => { aro = b; pede(); }, () => {}); } pede(); };
  const anda = gsap.to(st, { t: 3, ease: "none", onUpdate: () => { if (ligado) { mexeu(); pede(); } }, scrollTrigger: { trigger: cena, start: "top top", end: "bottom bottom", scrub: .7, onRefresh: () => { mede(); ligado && pede(); } } });
  const pre = ScrollTrigger.create({ trigger: cena, start: () => "top " + innerHeight * 2.2, end: "bottom top", onEnter: liga, onEnterBack: liga });
  mede();
  return () => { vivo = false; quentes.splice(quentes.indexOf(quente), 1); assenta.kill(); pre.kill(); anda.scrollTrigger.kill(); filme.flat().forEach(b => b && b.close && b.close()); aro && aro.close(); textos.flat().forEach(e => e.removeAttribute("style")); };
}

/* ---------- cena 5: a página reage ao caminho; ficar humano desliga tudo ---------- */
function caminhos(alto) {
  const cena = $("#caminhos"), tela = $(".reage", cena), g = tela.getContext("2d"), most = $(".mostrador", cena), onda = $("#onda feDisplacementMap"), radios = $$("input", cena);
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, modo = "", t0 = 0, dentro = false, ramos = [], mexe = null;
  const mede = () => {
    W = cena.clientWidth; H = cena.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.5); tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
    const c = cena.getBoundingClientRect(), a = $(".aro", most).getBoundingClientRect(); cx = a.left - c.left + a.width / 2; cy = a.top - c.top + a.height / 2;
    if (modo) comeca(modo, true);
  };
  function comeca(m, ja) {
    modo = m; t0 = performance.now() - (ja ? 6000 : 0); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); cena.dataset.modo = m;
    if (m === "bio") ramos = semeia();
    mexe && mexe.kill(); mexe = null; const v = { s: 0 }, aplica = () => onda.setAttribute("scale", v.s.toFixed(1));
    if (m === "psi") mexe = gsap.timeline({ onUpdate: aplica }).to(v, { s: 90, duration: .28, ease: "power2.out" }).to(v, { s: alto ? 8 : 12, duration: 1.3, ease: "elastic.out(1,.45)" }); else aplica();
  }

  // Cibernético: uma grelha que se propaga a partir do anel, com sinais a correr nas linhas
  const r1 = sorte(4), sinais = Array.from({ length: alto ? 12 : 30 }, () => ({ h: r1() < .5, l: Math.floor(r1() * 40) - 20, v: (.12 + r1() * .3) * (r1() < .5 ? -1 : 1), f: r1() }));
  function ciber(s) {
    const e = alto ? 40 : 58, R = sai(fase(s, 0, 1.2)) * Math.max(W, H), x0 = Math.max(0, cx - R), x1 = Math.min(W, cx + R), y0 = Math.max(0, cy - R), y1 = Math.min(H, cy + R);
    g.clearRect(0, 0, W, H); g.lineWidth = 1; g.strokeStyle = "#59ccff"; g.globalAlpha = .2; g.beginPath();
    for (let x = cx % e; x < W; x += e) if (Math.abs(x - cx) < R) { g.moveTo(x, y0); g.lineTo(x, y1); }
    for (let y = cy % e; y < H; y += e) if (Math.abs(y - cy) < R) { g.moveTo(x0, y); g.lineTo(x1, y); }
    g.stroke();
    if (R < Math.max(W, H)) { g.globalAlpha = .9 * (1 - fase(s, .5, 1.2)); g.lineWidth = 2.5; g.strokeRect(cx - R, cy - R, 2 * R, 2 * R); }
    g.fillStyle = "#59ccff"; const passo = Math.floor(s * 2.4);
    for (let i = 0; i < 26; i++) { const h = Math.sin(i * 91.7 + passo * 13.3) * 43758.5, a = h - Math.floor(h), k = Math.floor(a * 40) - 20, l = Math.floor(a * 1600 % 24) - 12, x = cx + k * e, y = cy + l * e; if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) < R) { g.globalAlpha = .05 + .13 * a; g.fillRect(x, y, e, e); } }
    g.globalAlpha = .95 * fase(s, .8, 1.4); g.fillStyle = "#d6f3ff";
    for (const p of sinais) { const u = ((p.f + s * p.v) % 1 + 1) % 1, c = p.v > 0 ? -1 : 1; if (p.h) { const x = u * W, y = cy + Math.round(p.l * .6) * e; g.fillRect(x, y - 1.5, 26 * c, 3); } else { const y = u * H, x = cx + p.l * e; g.fillRect(x - 1.5, y, 3, 26 * c); } }
    g.globalAlpha = 1;
  }

  // Biológico: raízes que crescem das margens para o anel
  function semeia() {
    const c = cena.getBoundingClientRect(), zonas = $$("h2,.resposta,.opcoes span", cena).map(e => { const b = e.getBoundingClientRect(); return [b.left - c.left - 26, b.top - c.top - 20, b.right - c.left + 26, b.bottom - c.top + 20]; });
    const tapa = (x, y) => zonas.some(z => x > z[0] && x < z[2] && y > z[1] && y < z[3]);
    const r = sorte(21), l = [], cresce = (x, y, a, n, w, t, prof) => {
      const p = [[x, y]], v = (r() - .5) * .16; l.push({ p, w, t, feito: 0, prof });
      for (let i = 0; i < n; i++) {
        const alvo = Math.atan2(cy - y, cx - x); a += v * .5 + (r() - .5) * .34 + Math.sin(alvo - a) * .05; x += Math.cos(a) * 15; y += Math.sin(a) * 15;
        if (tapa(x, y)) { x -= Math.cos(a) * 15; y -= Math.sin(a) * 15; a += (v < 0 ? -1 : 1) * 1.1; x += Math.cos(a) * 15; y += Math.sin(a) * 15; if (tapa(x, y)) break; }
        p.push([x, y]);
        if (prof < 2 && i > 3 && r() < (prof ? .1 : .19)) cresce(x, y, a + (r() < .5 ? -1 : 1) * (.5 + r() * .7), Math.floor(n * (.25 + r() * .4)), w * (1 - i / n) * .7 + .6, t + i * .032, prof + 1);
      }
    }, n = alto ? 13 : 30, comp = alto ? 15 : 27;
    for (let i = 0; i < n; i++) { const q = i / n * 2 * (W + H) + r() * 40, [x, y, a] = q < W ? [q, -6, 1.57] : q < W + H ? [W + 6, q - W, 3.14] : q < 2 * W + H ? [q - W - H, H + 6, -1.57] : [-6, q - 2 * W - H, 0]; cresce(x, y, a + (r() - .5) * .8, Math.floor(comp * (.55 + r() * .6)), 6 + r() * 9, r() * .5, 0); }
    return l;
  }
  function bio(s) {
    let falta = false; g.lineCap = "round";
    for (const b of ramos) {
      const n = b.p.length - 1; if (n < 1) continue; const ate = Math.min(n, Math.floor((s - b.t) / .032)); if (ate < n) falta = true;
      for (; b.feito < ate; b.feito++) {
        const i = b.feito, k = i / n, [x, y] = b.p[i], [u, v] = b.p[i + 1], [m, o] = b.p[Math.max(0, i - 1)], w = Math.max(.8, b.w * (1 - k * .88));
        g.strokeStyle = "#14260c"; g.lineWidth = w + 3; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke();
        g.strokeStyle = `hsl(${mix(112, 90, k)} ${mix(34, 62, k)}% ${mix(17, 46, k)}%)`; g.lineWidth = w; g.beginPath(); g.moveTo(m, o); g.lineTo(x, y); g.lineTo(u, v); g.stroke();
        if (i === n - 1) { const R = 3 + b.w * .55, l = g.createRadialGradient(u, v, 0, u, v, R * 3.4); l.addColorStop(0, "#f1ffd2"); l.addColorStop(.22, "#a5f76c"); l.addColorStop(.3, "rgba(165,247,108,.3)"); l.addColorStop(1, "transparent"); g.fillStyle = l; g.beginPath(); g.arc(u, v, R * 3.4, 0, 7); g.fill(); }
      }
    }
    return falta;
  }

  // Psíquico: o espaço dobra-se à volta do anel
  function psi(s) {
    const n = alto ? 26 : 40, e = H / n, k = sai(fase(s, 0, 1.4)), S = Math.min(W, H) * (alto ? .5 : .42); g.clearRect(0, 0, W, H); g.strokeStyle = "#de9aff"; g.lineWidth = 1.5;
    for (let i = 0; i <= n; i++) {
      const y = i * e; g.globalAlpha = k * (.16 + .5 * Math.exp(-(((y - cy) / S) ** 2))); g.beginPath();
      for (let x = 0; x <= W + 20; x += 20) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) + 1, f = k * S * .46 * Math.exp(-((d / S) ** 2) * 1.1) * (1 + .2 * Math.sin(d / 46 - s * 1.7)); g.lineTo(x + dx / d * f, y + dy / d * f + 5 * k * Math.sin(x / 130 + s * .8 + i * .5)); }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  const bate = () => {
    if (!dentro || !modo || modo === "humano") return; const s = (performance.now() - t0) / 1000;
    if (modo === "ciber") ciber(s); else if (modo === "psi") psi(s); else if (ramos.length && !bio(s)) ramos = [];
  };
  const muda = e => comeca(e.target.value, false);
  radios.forEach(r => r.addEventListener("change", muda));
  const olho = new IntersectionObserver(l => { dentro = l[0].isIntersecting; }, { rootMargin: "80px" }); olho.observe(cena);
  const medidor = new ResizeObserver(mede); medidor.observe(cena);
  const chega = gsap.fromTo(most, { "--gira": "-110deg" }, { "--gira": "0deg", ease: "none", scrollTrigger: { trigger: cena, start: "top bottom", end: "top top", scrub: .7 } });
  gsap.ticker.add(bate); const ja = radios.find(r => r.checked); if (ja) requestAnimationFrame(() => comeca(ja.value, true));
  return () => { gsap.ticker.remove(bate); olho.disconnect(); medidor.disconnect(); chega.scrollTrigger.kill(); mexe && mexe.kill(); radios.forEach(r => r.removeEventListener("change", muda)); onda.setAttribute("scale", 0); g.clearRect(0, 0, tela.width, tela.height); };
}

/* ---------- cena 6: a horda fecha o cerco; o Meio-Dia abre-o ---------- */
function horda(alto) {
  const cena = $("#horda"), palco = $(".palco", cena), tela = $(".cerco", cena), g = tela.getContext("2d"), num = $("#n-inimigos"), conta = $(".conta", cena), tiro = $(".tiro", cena);
  const F = 1662, SEN = .682, COS = .7314, DIST = 31, CEL = 160, VISTA = 3;                              // a câmara do jogo: 43 graus, a 31 m
  const NUM = 224, r = sorte(317), OURO_ANG = 2.39996;
  const gente = Array.from({ length: NUM }, (_, i) => {
    const fim = Math.sqrt(8.4 + i * .82) + (r() - .5) * .35, a = i * OURO_ANG + (r() - .5) * .2, q = r();
    return { a, fim, v: 15 + r() * 17 + i * .03, torce: (r() - .5) * .9, tipo: q < .66 ? 0 : q < .9 ? 1 : 2, f: r(), x: 0, z: 0, d: 0 };
  });
  let W = 0, H = 0, dpr = 1, chao, figs, heroi, aro, rubro, vivo = true, pedido = false, ligado = false, mostrado = "";
  const mede = () => { W = palco.clientWidth; H = palco.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.5); tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr); };
  function liga() {
    if (ligado) return pede(); ligado = true;
    const poe = (u, f) => imagem(u).then(b => { f(b); pede(); }, () => {});
    poe("img/horda/chao.webp", b => chao = b); poe("img/horda/inimigos.webp", b => figs = b); poe("img/horda/heroi.webp", b => heroi = b);
    poe("img/anel/anel_10.webp", b => { aro = b; rubro = document.createElement("canvas"); rubro.width = b.width; rubro.height = b.height; const c = rubro.getContext("2d"); c.drawImage(b, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = .62; c.fillStyle = "#ff2434"; c.fillRect(0, 0, b.width, b.height); });
  }
  const st = { t: 0 };
  function desenha() {
    pedido = false; if (!vivo || !W) return;
    const t = st.t, luz = suave(fase(t, 0, .1)), perto = fase(t, .05, .69), aperto = suave(fase(t, .1, .62)), limite = fase(t, .64, .72), corre = fase(t, .745, .79), abre = entra(fase(t, .79, .9));
    const cobre = Math.max(W / 1920, H / 1080), e = cobre * mix(alto ? 1.45 : 1.4, alto ? 1.12 : 1.03, suave(fase(t, 0, .6))), cx = W / 2, cy = H * (alto ? .46 : .5);
    const P = (x, z) => { const d = DIST - COS * z; return [cx + F * x / d * e, cy + F * SEN * z / d * e, F / d * e]; };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = NOITE; g.fillRect(0, 0, W, H);
    if (abre < 1) {
      if (chao) { const w = 1920 * e, h = 1080 * e; g.drawImage(chao, cx - w / 2, cy - h / 2, w, h); }
      // noite que abre com a luz do anel e volta a fechar, vermelha, com o cerco
      const v = g.createRadialGradient(cx, cy, H * .08, cx, cy, Math.hypot(W, H) * mix(.36, .62, luz * (1 - aperto * .5)));
      v.addColorStop(0, `rgba(12,6,10,${mix(.72, .12, luz)})`); v.addColorStop(1, `rgba(${Math.round(8 + 26 * aperto)},4,11,${mix(1, .8, luz)})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
      // luz e anel no chão
      const D = 8.3 * F / DIST * e, R = D * .8; g.save(); g.translate(cx, cy); g.scale(1, SEN); g.globalCompositeOperation = "lighter";
      const l = g.createRadialGradient(0, 0, 0, 0, 0, R), c = aperto > .4 ? "255,40,50" : "255,176,74"; l.addColorStop(0, `rgba(${c},${.34 + .4 * limite})`); l.addColorStop(.62, `rgba(${c},${.2 + .22 * limite})`); l.addColorStop(1, `rgba(${c},0)`);
      g.globalAlpha = Math.max(.25, Math.abs(aperto - .4) / .6 + .3 * limite); g.fillStyle = l; g.fillRect(-R, -R, 2 * R, 2 * R); g.restore();
      if (aro) { g.globalAlpha = mix(.55, 1, luz); g.drawImage(aro, cx - D / 2, cy - D / 2, D, D); if (aperto > 0 && rubro) { g.globalAlpha = aperto; g.drawImage(rubro, cx - D / 2, cy - D / 2, D, D); } g.globalAlpha = 1; }

      let vistos = 0;
      for (const p of gente) { p.d = p.fim + p.v * (1 - perto); const a = p.a + p.torce * (1 - perto); p.x = Math.cos(a) * p.d; p.z = Math.sin(a) * p.d; p.ang = a + Math.PI; const [sx, sy] = P(p.x, p.z); p.sx = sx; p.sy = sy; if (p.d < 17.5) vistos++; }
      const ordem = [...gente, { heroi: 1, z: 0, x: 0 }].sort((a, b) => a.z - b.z), faixa = corre * 30 * e, bocaY = cy - 1.05 * F / DIST * e;
      g.fillStyle = "#000"; g.globalAlpha = .34; for (const p of ordem) { const [sx, sy, m] = P(p.x, p.z); if (p.z > 24 || sx < -60 || sx > W + 60) continue; g.beginPath(); g.ellipse(sx + m * .22, sy + m * .02, m * (p.tipo === 2 ? .62 : .42), m * .2, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
      for (const p of ordem) {
        const [sx, sy, m] = P(p.x, p.z), lado = VISTA * m, y = sy - .629 * m - lado / 2;
        if (p.z > 24 || sx < -lado || sx > W + lado || y > H || sy < -lado) continue;
        if (p.heroi) { if (heroi) g.drawImage(heroi, corre > 0 ? 320 : 0, 0, 320, 320, sx - lado / 2, y, lado, lado); continue; }
        if (corre > 0 && sx > cx && Math.abs(sy - .8 * m - bocaY) < faixa + m * .7) {                     // apanhado pelo tiro: vira faúlha
          g.globalAlpha = 1 - fase(t, .765, .82); g.strokeStyle = "#ffd98f"; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 4; i++) { const yy = sy - m * (.3 + i * .35), dx = m * (.4 + corre * (1.2 + (p.f * (i + 3)) % 1)); g.moveTo(sx + dx, yy); g.lineTo(sx + dx + m * .8, yy + (p.f - .5) * 8); } g.stroke(); g.globalAlpha = 1; continue;
        }
        if (!figs) continue;
        const lin = ((Math.round(p.ang / (Math.PI / 4)) % 8) + 8) % 8, col = Math.floor((p.d * .55 + p.f) * 6) % 6;
        g.drawImage(figs, (p.tipo * 6 + col) * CEL, lin * CEL, CEL, CEL, sx - lado / 2, y, lado, lado);
      }
      if (limite > 0) { const s = g.createRadialGradient(cx, cy, H * .22, cx, cy, Math.hypot(W, H) * .56); s.addColorStop(0, "transparent"); s.addColorStop(1, `rgba(74,0,10,${.72 * limite * (1 - corre)})`); g.fillStyle = s; g.fillRect(0, 0, W, H); }

      if (corre > 0) {                                                                                  // Meio-Dia
        const x0 = cx + 1.05 * F / DIST * e, x1 = mix(x0, W + 200, sai(corre)), meia = mix(4, 30 * e, corre) + abre * H * 1.15, inicio = mix(x0, -40, fase(t, .775, .8));
        g.save(); g.globalCompositeOperation = "lighter";
        const b = g.createLinearGradient(0, bocaY - meia * 3, 0, bocaY + meia * 3); b.addColorStop(0, "rgba(255,150,40,0)"); b.addColorStop(.5, "rgba(255,176,70,.85)"); b.addColorStop(1, "rgba(255,150,40,0)");
        g.fillStyle = b; g.fillRect(inicio, bocaY - meia * 3, x1 - inicio, meia * 6);
        g.fillStyle = "rgba(255,190,96,.5)"; g.fillRect(0, bocaY - 1.5, W, 3); g.restore();              // o clarão risca o ecrã todo
        const n = g.createLinearGradient(0, bocaY - meia, 0, bocaY + meia); n.addColorStop(0, "rgba(255,184,73,0)"); n.addColorStop(.16, OURO); n.addColorStop(.5, "#fffbe9"); n.addColorStop(.84, OURO); n.addColorStop(1, "rgba(255,184,73,0)");
        g.fillStyle = n; g.beginPath(); g.roundRect(inicio, bocaY - meia, x1 - inicio, meia * 2, Math.min(meia, 60)); g.fill();
        const f = g.createRadialGradient(x0, bocaY, 0, x0, bocaY, 150 * e); f.addColorStop(0, "#fff"); f.addColorStop(.3, "rgba(255,226,150,.9)"); f.addColorStop(1, "rgba(255,180,70,0)"); g.globalAlpha = 1 - fase(t, .785, .82); g.fillStyle = f; g.fillRect(x0 - 150 * e, bocaY - 150 * e, 300 * e, 300 * e); g.globalAlpha = 1;
      }
      const s = vistos >= 200 ? "+200" : String(vistos); if (s !== mostrado) num.textContent = mostrado = s;
    }
    const dia = fase(t, .84, .92); if (dia > 0) { g.globalAlpha = dia; g.fillStyle = OURO; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    conta.style.opacity = fase(t, .08, .16) * (1 - fase(t, .745, .77)); conta.style.setProperty("--perigo-k", aperto);
    const m = suave(fase(t, .9, .96)); tiro.style.opacity = m; tiro.style.visibility = m > .01 ? "visible" : "hidden";
  }
  function pede() { if (!pedido) { pedido = true; requestAnimationFrame(desenha); } }
  const anda = gsap.to(st, { t: 1, ease: "none", onUpdate: () => ligado && pede(), scrollTrigger: { trigger: cena, start: "top top", end: "bottom bottom", scrub: .6, onRefresh: () => { mede(); ligado && pede(); } } });
  const pre = ScrollTrigger.create({ trigger: cena, start: () => "top " + innerHeight * 1.9, end: "bottom top", onEnter: liga, onEnterBack: liga });
  const quente = async im => { if (ligado || !vivo) return; chao = figs = heroi = aro = rubro = im; for (const t of [.3, .7, .775, .86, .95]) { st.t = t; desenha(); await descarga(tela); } const tira = b => b === im ? null : b; chao = tira(chao); figs = tira(figs); heroi = tira(heroi); aro = tira(aro); rubro = tira(rubro); st.t = anda.progress(); desenha(); };
  quentes.push(quente);
  mede();
  return () => { vivo = false; quentes.splice(quentes.indexOf(quente), 1); pre.kill(); anda.scrollTrigger.kill(); [chao, figs, heroi, aro].forEach(b => b && b.close && b.close()); num.textContent = "+200"; [conta, tiro].forEach(e => e.removeAttribute("style")); };
}

/* ---------- cena 7: um anel divide-se em quatro que ficam ligados ---------- */
function equipa(alto) {
  const cena = $("#coop"), elos = $$(".elo", cena), itens = $$(".corrente li", cena), barra = $(".barra");
  const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, scrollTrigger: { trigger: ".corrente", start: "top 88%", end: alto ? "center 45%" : "top 24%", scrub: .7, invalidateOnRefresh: true } });
  elos.forEach((e, i) => {
    if (i) tl.from(e, alto ? { y: () => itens[0].offsetTop - itens[i].offsetTop, duration: 1 } : { x: () => itens[0].offsetLeft - itens[i].offsetLeft, duration: 1 }, 0).from($$(".aro", e), { rotation: -70 * i, duration: 1 }, 0);
    tl.from($$("h3,p", itens[i]), { opacity: 0, duration: .3 }, .3 + i * .2);
  });
  const dia = ScrollTrigger.create({ trigger: cena, start: "top 40px", end: () => "bottom " + (innerHeight * .13 + 60), onToggle: s => barra.classList.toggle("dia", s.isActive) });
  // a luz do disparo continua: a barra escurece logo que o ouro enche o ecrã
  const antes = ScrollTrigger.create({ trigger: "#horda", start: () => "top top-=" + ($("#horda").offsetHeight - innerHeight) * .88, end: "bottom top", onToggle: s => barra.classList.toggle("dia", s.isActive || dia.isActive) });
  return () => { tl.scrollTrigger.kill(); dia.kill(); antes.kill(); barra.classList.remove("dia"); };
}

/* ---------- cena 8: são outra vez 03h17 e o anel assenta à volta do botão ---------- */
function chegada(alto) {
  const c = $(".chegada"), t = { trigger: "#descarregar", start: "top 90%", endTrigger: c, end: "center 79%", scrub: .8, invalidateOnRefresh: true };
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: t })
    .fromTo(".chegada .aro,.chegada .breu", { scale: alto ? 2.4 : 2.3 }, { scale: 1, duration: 1, ease: "power2.out" }, 0).fromTo(".chegada .aro", { rotation: -200 }, { rotation: 0, duration: 1, ease: "power1.out" }, 0)
    .fromTo(".chegada .coroa", { opacity: 0, scale: .7 }, { opacity: 1, scale: 1, duration: .35, ease: "power2.out" }, .62)
    .fromTo(".chegada .dentro", { opacity: 0, scale: .86 }, { opacity: 1, scale: 1, duration: .3, ease: "power2.out" }, .55);
  const roda = gsap.fromTo(".chegada .coroa.b", { rotation: 90 }, { rotation: 150, ease: "none", scrollTrigger: { trigger: c, start: "top bottom", end: "bottom top", scrub: 1 } });
  const util = ScrollTrigger.create({ trigger: ".pratico", start: "top 70px", end: "max", onToggle: s => $(".barra").classList.toggle("solida", s.isActive) });
  return () => { tl.scrollTrigger.kill(); roda.scrollTrigger.kill(); util.kill(); $(".barra").classList.remove("solida"); };
}
return { medida, capitulos, caminhos, horda, equipa, chegada, quentes };
})();
