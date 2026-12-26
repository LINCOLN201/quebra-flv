// Folha de papel com campos marcados (v33). Sem internet e sem IA: tudo roda no celular.
// 1) "Imprimir folha": PDF com os produtos mais lançados, 4 quadrados pretos nos cantos, uma fileira de
//    quadradinhos com o número da folha e duas caixas por produto (Avaria e Refeitório).
// 2) "Ler folha": acha os 4 cantos na foto, endireita, lê o número da folha, vê quais caixas têm escrita
//    e abre o teclado de cada uma com o recorte da letra em cima: a pessoa só digita o número que está vendo.
"use strict";
const KEY_FOLHAS = "quebra-flv-folhas-v1";
// medidas da folha em mm (A4 em pé)
const FL = {
  canto: 8, cantos: [[10, 10], [192, 10], [192, 279], [10, 279]], // canto de cima-esquerda de cada quadrado
  linhaY: 47, linhaH: 9.6, porPag: 23,
  cod: [13, 31], nome: [31, 119], emb: [119, 132], av: [133, 163], rf: [165, 195],
  idY: 281.5, idX: 50, idPasso: 4.6, idLado: 3.4,
  margemCaixa: 0.9 // a caixa desenhada fica dentro da linha, com este respiro
};
const GUARDA_INI = [1, 0, 1], GUARDA_FIM = [0, 1];
const bitsDe = (n, t) => Array.from({ length: t }, (_, i) => (n >> (t - 1 - i)) & 1);
function folhas() { try { return JSON.parse(localStorage.getItem(KEY_FOLHAS) || "{}") || {}; } catch (e) { return {}; } }
function salvarFolhas(f) {
  const ids = Object.keys(f).sort((a, b) => (f[b].em || "").localeCompare(f[a].em || ""));
  ids.slice(40).forEach(id => delete f[id]); // guarda as 40 últimas
  try { localStorage.setItem(KEY_FOLHAS, JSON.stringify(f)); } catch (e) {}
}
const centroCanto = i => [FL.cantos[i][0] + FL.canto / 2, FL.cantos[i][1] + FL.canto / 2];

// ---------- 1) imprimir ----------
function produtosDaFolha() {
  const vistos = new Set(), out = [];
  const add = p => { if (p && !vistos.has(p.k)) { vistos.add(p.k); out.push(p); } };
  PRODUTOS.filter(p => (freq[p.k] || 0) > 0).sort((a, b) => freq[b.k] - freq[a.k]).forEach(add);
  PRODUTOS.filter(p => p.k in qtd || p.k in qtdR).forEach(add);
  // na folha: por estrutura e nome, como a equipe está acostumada
  return out.slice(0, FL.porPag * 2).sort((a, b) => a.s - b.s || a.nome.localeCompare(b.nome, "pt-BR"));
}
function gerarFolha() {
  const prods = produtosDaFolha();
  if (!prods.length) return { erro: "A folha usa os produtos mais lançados deste celular. Lance alguns produtos primeiro." };
  const reg = folhas();
  let id; do { id = 1 + Math.floor(Math.random() * 65534); } while (reg[id]);
  const pags = []; for (let i = 0; i < prods.length; i += FL.porPag) pags.push(prods.slice(i, i + FL.porPag));
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  pags.forEach((lista, pg) => {
    if (pg) doc.addPage();
    doc.setFillColor(0); doc.setDrawColor(0); doc.setTextColor(0);
    FL.cantos.forEach(([x, y]) => doc.rect(x, y, FL.canto, FL.canto, "F"));
    doc.setFont("helvetica", "bold"); doc.setFontSize(12.5);
    doc.text("QUEBRA FLV · FOLHA PARA PREENCHER À CANETA", 105, 15.5, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
    doc.text(`Data: ____/____     Responsável: ______________________     Folha ${pg + 1} de ${pags.length}`, 105, 23, { align: "center" });
    doc.setFontSize(8);
    doc.text("Escreva só o número, grande e dentro da caixa (ex.: 2,5). Várias pesagens: escreva com + (ex.: 1,2+0,8).", 105, 29, { align: "center" });
    doc.text("Não escreva fora das caixas e não cubra os quadrados pretos. O celular lê esta folha pela foto.", 105, 33.2, { align: "center" });
    // cabeçalho da tabela
    const y0 = FL.linhaY - 7;
    doc.setFillColor(215); doc.rect(FL.cod[0], y0, FL.rf[1] - FL.cod[0], 7, "F"); doc.setFillColor(0);
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5);
    [["Código", FL.cod], ["Produto", FL.nome], ["Emb", FL.emb], ["AVARIA", FL.av], ["REFEITÓRIO", FL.rf]].forEach(([t, [a, b]]) => doc.text(t, (a + b) / 2, y0 + 4.7, { align: "center" }));
    lista.forEach((p, i) => {
      const y = FL.linhaY + i * FL.linhaH, m = FL.margemCaixa;
      doc.setDrawColor(190); doc.setLineWidth(0.2); doc.line(FL.cod[0], y + FL.linhaH, FL.rf[1], y + FL.linhaH);
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5);
      doc.text(p.cod, (FL.cod[0] + FL.cod[1]) / 2, y + FL.linhaH / 2 + 1.3, { align: "center" });
      let nome = p.nome; doc.setFontSize(8.5);
      while (doc.getTextWidth(nome) > FL.nome[1] - FL.nome[0] - 2 && nome.length > 4) nome = nome.slice(0, -1);
      doc.text(nome, FL.nome[0] + 1, y + FL.linhaH / 2 + 1.3);
      doc.text(p.emb.split(" ")[0], (FL.emb[0] + FL.emb[1]) / 2, y + FL.linhaH / 2 + 1.3, { align: "center" });
      doc.setDrawColor(0); doc.setLineWidth(0.35);
      [FL.av, FL.rf].forEach(([a, b]) => doc.rect(a + m, y + m, b - a - 2 * m, FL.linhaH - 2 * m));
    });
    // número da folha em quadradinhos (o celular lê): guarda + 16 bits da folha + 3 bits da página + guarda
    const bits = [...GUARDA_INI, ...bitsDe(id, 16), ...bitsDe(pg, 3), ...GUARDA_FIM];
    doc.setDrawColor(0); doc.setLineWidth(0.25);
    bits.forEach((b, i) => doc.rect(FL.idX + i * FL.idPasso, FL.idY, FL.idLado, FL.idLado, b ? "FD" : "S"));
    doc.setFontSize(6.5); doc.text(`folha ${id}-${pg + 1}`, FL.idX + bits.length * FL.idPasso + 2, FL.idY + 2.6);
  });
  reg[id] = { em: new Date().toISOString(), pags: pags.map(l => l.map(p => p.k)), lidas: {} };
  salvarFolhas(reg);
  return { doc, id, paginas: pags.length, n: prods.length };
}
async function imprimirFolha() {
  const r = gerarFolha();
  if (r.erro) { toast(r.erro); return; }
  const nome = `Folha Quebra FLV ${r.id}.pdf`, blob = r.doc.output("blob");
  try {
    const f = new File([blob], nome, { type: "application/pdf" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nome }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  baixarBlob(blob, nome);
  toast(`Folha com ${r.n} produtos (${r.paginas} ${r.paginas === 1 ? "página" : "páginas"})`);
}

// ---------- 2) ler a foto ----------
// homografia: 4 pontos da folha (mm) -> 4 pontos da foto (px)
function homografia(de, para) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = de[i], [x, y] = para[i];
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]); b.push(x);
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y]); b.push(y);
  }
  for (let c = 0; c < 8; c++) { // eliminação de Gauss
    let m = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
    [A[c], A[m]] = [A[m], A[c]]; [b[c], b[m]] = [b[m], b[c]];
    for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  const h = b.map((v, i) => v / A[i][i]);
  return (u, v) => { const w = h[6] * u + h[7] * v + 1; return [(h[0] * u + h[1] * v + h[2]) / w, (h[3] * u + h[4] * v + h[5]) / w]; };
}
function cinza(bmp, max) {
  const esc = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const W = Math.round(bmp.width * esc), H = Math.round(bmp.height * esc);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(bmp, 0, 0, W, H);
  const d = cx.getImageData(0, 0, W, H).data, g = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  return { g, W, H };
}
// quadrados pretos cheios: limiar pela média da vizinhança larga e regiões ligadas
function acharCantos({ g, W, H }) {
  const I = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let s = 0; for (let x = 0; x < W; x++) { s += g[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + s; } }
  const r = Math.max(8, Math.round(Math.max(W, H) / 10));
  const esc = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r), y0 = Math.max(0, y - r), y1 = Math.min(H, y + r);
    const m = (I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    esc[y * W + x] = g[y * W + x] < m * 0.6 ? 1 : 0;
  }
  const marca = new Int32Array(W * H), pilha = new Int32Array(W * H), cands = [];
  let rot = 0;
  for (let i = 0; i < W * H; i++) {
    if (!esc[i] || marca[i]) continue;
    rot++; let n = 0, topo = 0, sx = 0, sy = 0, xa = W, xb = 0, ya = H, yb = 0;
    pilha[topo++] = i; marca[i] = rot;
    while (topo) {
      const j = pilha[--topo], x = j % W, y = (j / W) | 0; n++; sx += x; sy += y;
      if (x < xa) xa = x; if (x > xb) xb = x; if (y < ya) ya = y; if (y > yb) yb = y;
      if (x > 0 && esc[j - 1] && !marca[j - 1]) { marca[j - 1] = rot; pilha[topo++] = j - 1; }
      if (x < W - 1 && esc[j + 1] && !marca[j + 1]) { marca[j + 1] = rot; pilha[topo++] = j + 1; }
      if (y > 0 && esc[j - W] && !marca[j - W]) { marca[j - W] = rot; pilha[topo++] = j - W; }
      if (y < H - 1 && esc[j + W] && !marca[j + W]) { marca[j + W] = rot; pilha[topo++] = j + W; }
    }
    const bw = xb - xa + 1, bh = yb - ya + 1, lado = Math.max(W, H);
    if (bw < lado * 0.012 || bh < lado * 0.012 || bw > lado * 0.15 || bh > lado * 0.15) continue;
    const asp = bw / bh; if (asp < 0.5 || asp > 2) continue;
    if (n / (bw * bh) < 0.6) continue; // cheio (com perspectiva o quadrado vira losango: ~0,5–1)
    cands.push({ x: sx / n, y: sy / n, n });
  }
  if (cands.length < 4) return null;
  cands.sort((a, b) => b.n - a.n);
  const top = cands.filter(c => c.n >= cands[0].n * 0.3).slice(0, 10);
  if (top.length < 4) return null;
  // os 4 que formam o maior quadrilátero
  let melhor = null, area = 0;
  const ordenar = q => { const cx = q.reduce((s, c) => s + c.x, 0) / 4, cy = q.reduce((s, c) => s + c.y, 0) / 4; return q.slice().sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)); };
  const areaQ = q => Math.abs(q.reduce((s, c, i) => { const d = q[(i + 1) % 4]; return s + c.x * d.y - d.x * c.y; }, 0)) / 2;
  for (let a = 0; a < top.length; a++) for (let b = a + 1; b < top.length; b++) for (let c = b + 1; c < top.length; c++) for (let d = c + 1; d < top.length; d++) {
    const q = ordenar([top[a], top[b], top[c], top[d]]), ar = areaQ(q);
    if (ar > area) { area = ar; melhor = q; }
  }
  return melhor; // em volta, no sentido do relógio na tela
}
function amostra({ g, W, H }, x, y) {
  const xi = Math.min(W - 2, Math.max(0, Math.floor(x))), yi = Math.min(H - 2, Math.max(0, Math.floor(y))), fx = x - xi, fy = y - yi, i = yi * W + xi;
  return g[i] * (1 - fx) * (1 - fy) + g[i + 1] * fx * (1 - fy) + g[i + W] * (1 - fx) * fy + g[i + W + 1] * fx * fy;
}
function mediaRet(img, map, x, y, w, h, passo) {
  let s = 0, n = 0;
  for (let v = y; v <= y + h; v += passo) for (let u = x; u <= x + w; u += passo) { const [px, py] = map(u, v); s += amostra(img, px, py); n++; }
  return s / n;
}
function lerId(img, map) {
  const n = GUARDA_INI.length + 16 + 3 + GUARDA_FIM.length, i0 = FL.idLado * 0.2, l = FL.idLado * 0.6;
  const m = Array.from({ length: n }, (_, i) => mediaRet(img, map, FL.idX + i * FL.idPasso + i0, FL.idY + i0, l, l, l / 4));
  const lo = Math.min(...m), hi = Math.max(...m); if (hi - lo < 40) return null;
  const bits = m.map(v => v < (lo + hi) / 2 ? 1 : 0);
  const ok = GUARDA_INI.every((b, i) => bits[i] === b) && GUARDA_FIM.every((b, i) => bits[n - GUARDA_FIM.length + i] === b);
  if (!ok) return null;
  const num = a => a.reduce((s, b) => s * 2 + b, 0);
  return { id: num(bits.slice(3, 19)), pg: num(bits.slice(19, 22)) };
}
// tem escrita na caixa? (fração de pontos bem mais escuros que o papel da própria caixa). Caixa vazia dá 0;
// um "1" fino e borrado dá ~0,006. Limite baixo de propósito: sujeira só mostra um recorte a mais ("Pular esta").
function tinta(img, map, a, b, y) {
  const m = FL.margemCaixa + 1.4, vals = [];
  for (let v = y + m; v <= y + FL.linhaH - m; v += 0.3) for (let u = a + m; u <= b - m; u += 0.3) { const [px, py] = map(u, v); vals.push(amostra(img, px, py)); }
  const ord = vals.slice().sort((p, q) => p - q), papel = ord[Math.floor(ord.length * 0.7)];
  const escuros = vals.filter(v => v < papel * 0.62).length;
  return escuros / vals.length;
}
function recorte(img, map, a, b, y) {
  const pxmm = 9, x0 = a - 1, x1 = b + 1, y0 = y - 0.5, y1 = y + FL.linhaH + 0.5;
  const w = Math.round((x1 - x0) * pxmm), h = Math.round((y1 - y0) * pxmm);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const cx = cv.getContext("2d"), d = cx.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [px, py] = map(x0 + i / pxmm, y0 + j / pxmm), v = amostra(img, px, py), k = (j * w + i) * 4;
    d.data[k] = d.data[k + 1] = d.data[k + 2] = v; d.data[k + 3] = 255;
  }
  cx.putImageData(d, 0, 0);
  return cv.toDataURL("image/jpeg", 0.85);
}
async function lerFolha(file) {
  const bmp = await createImageBitmap(file);
  const peq = cinza(bmp, 1400);
  const q = acharCantos(peq);
  if (!q) return { erro: "Não achei os 4 quadrados pretos dos cantos. Tire a foto de cima, com a folha inteira e sem sombra forte." };
  const destinos = FL.cantos.map((_, i) => centroCanto(i));
  let achado = null;
  for (let s = 0; s < 4 && !achado; s++) { // a foto pode estar girada: tenta as 4 posições
    const pts = [0, 1, 2, 3].map(i => [q[(i + s) % 4].x, q[(i + s) % 4].y]);
    const map = homografia(destinos, pts), id = lerId(peq, map);
    if (id) achado = { map, id, pts };
  }
  if (!achado) return { erro: "Achei os cantos, mas não consegui ler o número da folha (quadradinhos de baixo). Tire a foto de novo, mais reta." };
  const reg = folhas()[achado.id.id];
  if (!reg || !reg.pags[achado.id.pg]) return { erro: `Esta é a folha ${achado.id.id}-${achado.id.pg + 1}, impressa em outro celular. Leia no celular que imprimiu.` };
  // caixas com escrita (na foto pequena) e recortes nítidos (na foto maior)
  const grande = cinza(bmp, 2600), f = grande.W / peq.W;
  const mapG = (u, v) => { const [x, y] = achado.map(u, v); return [x * f, y * f]; };
  const itens = [];
  reg.pags[achado.id.pg].forEach((k, i) => {
    const y = FL.linhaY + i * FL.linhaH;
    [["av", FL.av], ["rf", FL.rf]].forEach(([tipo, [a, b]]) => {
      const t = tinta(peq, achado.map, a, b, y);
      if (t > 0.0025) itens.push({ k, tipo, tinta: t, img: recorte(grande, mapG, a, b, y) });
    });
  });
  return { id: achado.id.id, pg: achado.id.pg, paginas: reg.pags.length, itens, jaLida: reg.lidas[achado.id.pg] };
}

// ---------- 3) conferência: cada caixa escrita abre o teclado com o recorte ----------
let filaFolha = null; // { itens, i, lancados, id, pg }
function folhaAbrirItem() {
  const f = filaFolha, it = f.itens[f.i];
  abrirTeclado(it.k); buscaAoAbrir = false;
  tk.tipo = it.tipo; tk.base = (it.tipo === "rf" ? qtdR : qtd)[it.k] || ""; tk.exp = "";
  $("tkImg").src = it.img; $("tkFolha").hidden = false;
  $("tkFila").textContent = `Folha ${f.id}-${f.pg + 1} · ${f.i + 1} de ${f.itens.length}`;
  desenharTeclado();
}
function folhaSeguinte(lancou) {
  const f = filaFolha; if (!f) return false;
  if (lancou) f.lancados++;
  f.i++;
  if (f.i < f.itens.length) { folhaAbrirItem(); return true; }
  folhaFim(); return false;
}
function folhaFim(parou) {
  const f = filaFolha; if (!f) return;
  filaFolha = null; $("tkFolha").hidden = true; $("tkImg").removeAttribute("src");
  const reg = folhas(); if (reg[f.id]) { reg[f.id].lidas[f.pg] = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); salvarFolhas(reg); }
  const falta = f.itens.length - f.i;
  toast(parou && falta ? `Leitura parada: ${falta} ${falta === 1 ? "caixa ficou" : "caixas ficaram"} sem lançar` : `Folha lida: ${f.lancados} ${f.lancados === 1 ? "lançamento" : "lançamentos"}`);
  if (vista === "lancados") renderLanc(); else render();
}
async function folhaArquivos(files) {
  for (const file of files) {
    toast("Lendo a folha…");
    let r; try { r = await lerFolha(file); } catch (e) { r = { erro: "Não consegui abrir a foto." }; }
    if (r.erro) { alert(r.erro); continue; }
    if (r.jaLida && !confirm(`A folha ${r.id}-${r.pg + 1} já foi lida às ${r.jaLida}. Ler de novo soma tudo outra vez. Continuar?`)) continue;
    if (!r.itens.length) { alert(`Folha ${r.id}-${r.pg + 1}: nenhuma caixa com número. Se tem números escritos, tire a foto com mais luz.`); continue; }
    filaFolha = { itens: r.itens, i: 0, lancados: 0, id: r.id, pg: r.pg };
    folhaAbrirItem();
    await new Promise(ok => { const t = setInterval(() => { if (!filaFolha) { clearInterval(t); ok(); } }, 200); });
  }
}
$("imprimirFolha").addEventListener("click", imprimirFolha);
$("lerFolhaFoto").addEventListener("change", e => { const fs = [...e.target.files]; e.target.value = ""; if (fs.length) folhaArquivos(fs); });
$("tkPular").addEventListener("click", () => { desfazerTeclado(); fecharTeclado(); folhaSeguinte(false); }); // pular não lança nada
