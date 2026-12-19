// Publicação automática das notícias da Empresarial Direito no Instagram.
//
// Uso (normalmente pelo GitHub Actions, ver .github/workflows/instagram.yml):
//   node publicar.mjs publicar <slot>      publica o post do horário <slot> (1, 2 ou 3) da fila de hoje
//                                          (no sábado, o horário 1 é o resumo da semana)
//   node publicar.mjs previa [AAAA-MM-DD]  gera as artes da fila do dia, sem publicar
//   node publicar.mjs testar               confere token, conta, Pixabay e monta um carrossel sem publicar
//
// Variáveis de ambiente: IG_ACCESS_TOKEN, PIXABAY_API_KEY, IG_USER_ID (opcional),
// DADOS_DIR (checkout do branch "instagram"), SAIDA_DIR (artes geradas), GITHUB_REPOSITORY.

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const DADOS = path.resolve(process.env.DADOS_DIR || path.join(AQUI, '../../../ig-dados'));
const SAIDA = path.resolve(process.env.SAIDA_DIR || path.join(AQUI, 'saida'));
const REPO = process.env.GITHUB_REPOSITORY || 'EMPRESARIAL-2026/empresarialdireito-site';
const GRAPH = 'https://graph.facebook.com/v25.0';
const TOKEN = process.env.IG_ACCESS_TOKEN || '';
const PIXABAY = process.env.PIXABAY_API_KEY || '';

// Termos que indicam pessoas na foto: evitamos (licença proíbe retratar pessoas de forma negativa,
// e a foto não pode sugerir que alguém real está ligado à notícia).
const PESSOAS = ['person', 'people', 'man', 'men', 'woman', 'women', 'girl', 'boy', 'child', 'children', 'kid',
  'face', 'portrait', 'businessman', 'businesswoman', 'model', 'smile', 'crowd', 'lady', 'guy', 'baby', 'selfie', 'human',
  'female', 'male', 'businesspeople', 'teamwork', 'kids', 'student', 'students', 'worker', 'workers',
  'artist', 'performer', 'alive', 'tourist', 'tourists', 'pedestrian', 'pedestrians'];

// ---------- utilidades ----------
const log = (...a) => console.log('[instagram]', ...a);
const hojeSP = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const agoraSP = () => new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 16);
const lerJSON = (f, padrao) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : padrao);
const gravarJSON = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n'); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (cmd) => execSync(`git ${cmd}`, { cwd: DADOS, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();

// A manchete só aceita <em> (destaque em limão) e <br>; todo o resto é escapado.
function mancheteSegura(txt) {
  const esc = String(txt).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return esc.replace(/&lt;(\/?)em&gt;/g, '<$1em>').replace(/&lt;br\s*\/?&gt;/g, '<br>');
}

async function graph(metodo, caminho, params = {}) {
  const url = new URL(GRAPH + caminho);
  const corpo = new URLSearchParams({ ...params, access_token: TOKEN });
  let resp;
  if (metodo === 'GET' || metodo === 'DELETE') { url.search = corpo.toString(); resp = await fetch(url, { method: metodo }); }
  else resp = await fetch(url, { method: 'POST', body: corpo });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok || json.error) {
    const e = json.error || {};
    const erro = new Error(`Meta ${metodo} ${caminho}: ${e.message || resp.status} (code ${e.code ?? '-'}, subcode ${e.error_subcode ?? '-'})`);
    Object.assign(erro, { code: e.code, subcode: e.error_subcode, transitorio: e.is_transient === true, http: resp.status });
    throw erro;
  }
  return json;
}

// Erros passageiros (lição de 16/12/2026): tenta de novo, com espera crescente, em vez de desistir na primeira falha.
const statusPassageiro = (s) => s === 429 || s >= 500;
async function fetchComRetentativa(url, opcoes = {}, rotulo = 'Requisição', tentativas = 6) {
  let espera = 5000;
  for (let i = 1; ; i++) {
    let r;
    try { r = await fetch(url, opcoes); }
    catch (e) {
      if (i >= tentativas) throw e;
      log(`${rotulo}: ${e.message}; nova tentativa em ${espera / 1000}s (${i}/${tentativas}).`);
      await esperar(espera); espera = Math.min(espera * 2, 60000);
      continue;
    }
    if (!statusPassageiro(r.status) || i >= tentativas) return r;
    const ra = Number(r.headers.get('retry-after'));
    const t = Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 90000) : espera;
    log(`${rotulo}: HTTP ${r.status}; nova tentativa em ${Math.round(t / 1000)}s (${i}/${tentativas}).`);
    await r.body?.cancel().catch(() => {});
    await esperar(t); espera = Math.min(espera * 2, 60000);
  }
}

// ---------- conta do Instagram ----------
async function idDaConta() {
  if (process.env.IG_USER_ID) return process.env.IG_USER_ID;
  const tentativas = [];
  // 1) O token pode representar a própria conta do Instagram.
  try {
    const me = await graph('GET', '/me', { fields: 'id,username' });
    if (me.username) return me.id;
    tentativas.push(`/me → ${JSON.stringify(me)}`);
  } catch (e) { tentativas.push(e.message); }
  // 2) Contas do Instagram atribuídas ao usuário do sistema.
  for (const borda of ['/me/instagram_accounts', '/me/assigned_instagram_accounts']) {
    try {
      const r = await graph('GET', borda, { fields: 'id,username' });
      if (r.data?.length) return r.data[0].id;
      tentativas.push(`${borda} → vazio`);
    } catch (e) { tentativas.push(e.message); }
  }
  // 3) Página do Facebook ligada (caso exista).
  try {
    const r = await graph('GET', '/me/accounts', { fields: 'name,instagram_business_account' });
    const pag = (r.data || []).find((p) => p.instagram_business_account);
    if (pag) return pag.instagram_business_account.id;
    tentativas.push('/me/accounts → sem instagram_business_account');
  } catch (e) { tentativas.push(e.message); }
  throw new Error('Não consegui descobrir o ID da conta do Instagram. Tentativas:\n  ' + tentativas.join('\n  ') +
    '\nDefina a variável IG_USER_ID no repositório (Settings → Secrets and variables → Actions → Variables).');
}

// ---------- foto (Pixabay) ----------
// Termos que indicam ilustração, render ou imagem de IA: o padrão da casa é fotografia real.
const NAO_FOTO = ['illustration', 'render', '3d', 'ai', 'generated', 'artificial intelligence', 'digital art', 'vector', 'cartoon', 'clipart', 'drawing', 'painting', 'mockup', 'text', 'logo', 'icon',
  'figure', 'figurine', 'toy', 'toys', 'funny', 'humor', 'cute', 'frog',
  // objeto recortado em fundo branco (foto de catálogo): sob o véu vira fundo azul chapado com objetos soltos (14/12/2026)
  'isolated', 'white background', 'cutout', 'cut out', 'transparent', 'png', 'studio shot'];

function tagsDe(h) {
  const brutas = h.tags.toLowerCase().split(/,\s*/);
  return { frases: brutas, palavras: brutas.flatMap((t) => t.split(' ')) };
}

async function pixabay(params) {
  const url = new URL('https://pixabay.com/api/');
  url.search = new URLSearchParams({ key: PIXABAY, image_type: 'photo', safesearch: 'true', lang: 'en', ...params }).toString();
  const r = await fetchComRetentativa(url, {}, 'Pixabay (busca)');
  if (!r.ok) { log(`Pixabay ${JSON.stringify(params)}: HTTP ${r.status}`); return []; }
  return (await r.json()).hits || [];
}

// Busca fotos candidatas com padrão de qualidade: fotografia real, alta resolução, sem pessoas, sem ilustração/IA,
// não usada antes. Primeiro a seleção dos editores do Pixabay, depois as mais populares.
async function buscarCandidatas(buscas, usadas, permitirPessoas, maximo = 9) {
  if (!PIXABAY) { log('PIXABAY_API_KEY ausente.'); return []; }
  const vistas = new Set(usadas);
  const lista = [];
  // Divide as vagas entre as buscas, para a prancha ter variedade (e não 9 fotos da primeira busca).
  const porBusca = Math.max(1, Math.ceil(maximo / Math.max(1, (buscas || []).length)));
  for (const q of buscas || []) {
    let daBusca = 0;
    for (const extra of [{ editors_choice: 'true' }, {}]) {
      if (daBusca >= porBusca) break;
      const hits = await pixabay({ q, per_page: '60', min_width: '1920', order: 'popular', ...extra });
      for (const h of hits) {
        if (vistas.has(h.id)) continue;
        vistas.add(h.id);
        const { frases, palavras } = tagsDe(h);
        // O Pixabay devolve resultados que batem com só uma das palavras (ex.: "court" → quadra de tênis).
        // Exige que todas as palavras relevantes da busca estejam nas tags.
        const texto = h.tags.toLowerCase();
        const termos = q.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
        if (!termos.every((t) => texto.includes(t.replace(/s$/, '')))) continue;
        if (!permitirPessoas && palavras.some((t) => PESSOAS.includes(t))) continue;
        if (frases.some((t) => NAO_FOTO.includes(t)) || palavras.some((t) => ['illustration', 'render', 'cartoon', 'vector', 'isolated', 'cutout'].includes(t))) continue;
        if (h.imageWidth < 1920 || h.imageHeight < 1080) continue;
        // PNG no Pixabay é objeto recortado com fundo transparente: no post vira objetos soltos num azul chapado (14/12/2026).
        if (/\.png(\?|$)/i.test(h.largeImageURL || '')) continue;
        lista.push({ id: h.id, autor: h.user, pagina: h.pageURL, url: h.largeImageURL, previa: h.webformatURL,
          busca: q, tags: h.tags, curtidas: h.likes, downloads: h.downloads, largura: h.imageWidth, altura: h.imageHeight,
          escolha_editores: !!extra.editors_choice });
        daBusca++;
        if (lista.length >= maximo) return lista;
        if (daBusca >= porBusca) break;
      }
    }
  }
  return lista;
}

// Sem foto escolhida pela curadoria: usa a melhor candidata automática (reserva).
async function escolherFoto(buscas, usadas, permitirPessoas) {
  const [boa] = await buscarCandidatas(buscas, usadas, permitirPessoas, 1);
  if (boa) log(`Foto automática (reserva): Pixabay ${boa.id} (${boa.autor}) para "${boa.busca}"`);
  return boa || null;
}

// O endereço de download do Pixabay expira; se falhar, pede um novo pelo ID da foto.
async function fotoPorId(id) {
  const [h] = await pixabay({ id: String(id) });
  return h ? { id: h.id, autor: h.user, pagina: h.pageURL, url: h.largeImageURL } : null;
}

async function baixar(url, destino) {
  const r = await fetchComRetentativa(url, {}, 'Download da foto');
  if (!r.ok) throw new Error(`Download da foto falhou: HTTP ${r.status}`);
  fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
}

// ---------- artes ----------
// Monta o post na página do navegador e devolve o número de telas. Dois modelos:
//  - notícia do dia (modelo.html): capa com foto + chamada;
//  - resumo da semana, aos sábados (resumo.html, post.tipo = "resumo"): capa com foto + uma tela por notícia + chamada.
async function montarNaPagina(pagina, post, fotoArq, fotosItens = []) {
  fs.copyFileSync(path.resolve(AQUI, '../../src/assets/img/logo-white.png'), path.join(AQUI, 'logo-white.png'));
  if (post.tipo === 'resumo') {
    const itens = post.itens || [];
    if (itens.length < 3 || itens.length > 7) throw new Error(`O resumo precisa ter de 3 a 7 notícias (tem ${itens.length}).`);
    await pagina.goto('file://' + path.join(AQUI, 'resumo.html'));
    const telas = await pagina.evaluate((d) => window.montarResumo(d), {
      foto: fotoArq, periodo: post.periodo || '',
      itens: itens.map((it, i) => ({ tema: it.tema, manchete: mancheteSegura(it.manchete), resumo: it.resumo, fonte: it.fonte, foto: fotosItens[i] || null })),
    });
    await pagina.evaluate(() => document.fonts.ready);
    const medidas = await pagina.evaluate(() => window.ajustarResumo());
    const fora = medidas.map((m, i) => (m.cabe ? null : i + 1)).filter(Boolean);
    if (fora.length) throw new Error(`Texto longo demais no resumo (notícia ${fora.join(', ')}): encurte a manchete ou o resumo.`);
    log(`Resumo: ${itens.length} notícias; manchetes em ${medidas.map((m) => m.manchete + 'px').join(', ')}.`);
    return telas;
  }
  await pagina.goto('file://' + path.join(AQUI, 'modelo.html'));
  await pagina.evaluate(() => document.fonts.ready);
  const medida = await pagina.evaluate((d) => window.montar(d), {
    manchete: mancheteSegura(post.manchete), tema: post.tema, foto: fotoArq,
  });
  // Trava de segurança: nunca publicar capa com o tema encostando no logo.
  if (!medida.tema.cabe) throw new Error(`O tema "${post.tema}" não cabe ao lado do logo na capa: revise o modelo.html.`);
  log(`Manchete em ${medida.tamanho}px (${medida.altura}px de altura); tema em ${medida.tema.tamanho}px, ${medida.tema.linhas} linha(s).`);
  return 2;
}

async function gerarArtes(post, foto, prefixo, pasta = SAIDA) {
  fs.mkdirSync(pasta, { recursive: true });
  let fotoLocal = null;
  if (foto) {
    fotoLocal = path.join(AQUI, 'foto-tmp.jpg');
    try { await baixar(foto.url, fotoLocal); }
    catch (e) {
      const nova = foto.id ? await fotoPorId(foto.id) : null;
      if (!nova) throw e;
      log(`Endereço da foto ${foto.id} expirou; usando um novo.`);
      await baixar(nova.url, fotoLocal);
    }
  }
  // Resumo da semana: cada tela de notícia leva, bem discreta ao fundo, a foto do post original dela no Instagram
  // (campo foto_id do item). O endereço do Pixabay expira, então pedimos um novo pelo ID.
  const fotosItens = [];
  if (post.tipo === 'resumo') {
    for (const [i, it] of (post.itens || []).entries()) {
      if (!it.foto_id) { fotosItens.push(null); continue; }
      try {
        const f = await fotoPorId(it.foto_id);
        if (!f) throw new Error('não encontrada');
        const nome = `foto-item-${i + 1}.jpg`;
        await baixar(f.url, path.join(AQUI, nome));
        fotosItens.push(nome);
      } catch (e) { log(`Foto ${it.foto_id} da notícia ${i + 1}: ${e.message}; a tela sai sem foto.`); fotosItens.push(null); }
    }
  }
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
    const telas = await montarNaPagina(pagina, post, fotoLocal ? 'foto-tmp.jpg' : null, fotosItens);
    await pagina.waitForTimeout(300);
    const arquivos = [];
    for (let i = 1; i <= telas; i++) {
      const arq = path.join(pasta, `${prefixo}-${i}.jpg`);
      await pagina.locator(`#s${i}`).screenshot({ path: arq, type: 'jpeg', quality: 92 });
      arquivos.push(arq);
    }
    return arquivos;
  } finally {
    await navegador.close();
    if (fotoLocal) fs.rmSync(fotoLocal, { force: true });
    for (const f of fotosItens) if (f) fs.rmSync(path.join(AQUI, f), { force: true });
  }
}

// ---------- curadoria de fotos ----------
// Para cada post pendente sem foto escolhida, busca até 9 fotos candidatas, monta a capa com cada uma e grava
// uma prancha numerada (candidatos/AAAA-MM-DD-N.jpg) e a lista (candidatos/AAAA-MM-DD-N.json) no branch instagram.
// A curadoria do Claude olha a prancha e grava a escolhida em "foto_fixa" na fila.
// Fração da borda da foto (no corte 4:5 do post) que é branco ou cinza-claro chapado.
// Foto de catálogo, com o objeto recortado em fundo branco, fica ruim sob o véu azul (lição de 14/12/2026).
async function fundoChapado(pagina, arquivo) {
  const src = 'data:image/jpeg;base64,' + fs.readFileSync(arquivo).toString('base64');
  return pagina.evaluate(async (s) => {
    const img = new Image(); img.src = s; await img.decode();
    const W = 60, H = 75, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const r = Math.max(W / img.width, H / img.height), w = img.width * r, h = img.height * r;
    x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    const d = x.getImageData(0, 0, W, H).data;
    let borda = 0, claro = 0;
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) {
      if (i > 5 && i < W - 6 && y > 6 && y < H - 7) continue;
      const k = (y * W + i) * 4; borda++;
      const mx = Math.max(d[k], d[k + 1], d[k + 2]), mn = Math.min(d[k], d[k + 1], d[k + 2]);
      if (mn > 232 && mx - mn < 18) claro++;
    }
    return claro / borda;
  }, src);
}

async function candidatos() {
  const hoje = hojeSP();
  const pastaFila = path.join(DADOS, 'fila');
  const pastaCand = path.join(DADOS, 'candidatos');
  fs.mkdirSync(pastaCand, { recursive: true });
  const usadas = lerJSON(path.join(DADOS, 'fotos-usadas.json'), []);
  const arquivos = fs.existsSync(pastaFila) ? fs.readdirSync(pastaFila).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(0, 10) >= hoje) : [];
  let gerou = 0;
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  try {
    for (const arq of arquivos) {
      const data = arq.slice(0, 10);
      const fila = lerJSON(path.join(pastaFila, arq), { posts: [] });
      for (const post of fila.posts) {
        if (post.status && post.status !== 'pendente') continue;
        if (post.foto_fixa) continue;
        const base = path.join(pastaCand, `${data}-${post.slot}`);
        const assinatura = JSON.stringify([post.fotos || [], post.manchete, post.tema, post.itens || null, post.periodo || null]);
        const anterior = lerJSON(base + '.json', null);
        if (anterior && anterior.assinatura === assinatura) continue;
        // Busca algumas a mais, porque as de fundo branco chapado são descartadas depois de baixadas.
        const lista = await buscarCandidatas(post.fotos, usadas, post.permitir_pessoas === true, 13);
        log(`${data} horário ${post.slot}: ${lista.length} candidatas.`);
        const capas = [];
        for (const c of lista) {
          if (capas.length >= 9) break;
          const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1350 } });
          try {
            const tmp = path.join(AQUI, 'foto-tmp.jpg');
            await baixar(c.url, tmp);
            const branco = await fundoChapado(pagina, tmp);
            if (branco > 0.4) { log(`Candidata ${c.id} descartada: fundo branco chapado (${Math.round(branco * 100)}% da borda).`); continue; }
            await montarNaPagina(pagina, post, 'foto-tmp.jpg');
            await pagina.waitForTimeout(250);
            const n = capas.length + 1;
            const capa = path.join(SAIDA, `cand-${data}-${post.slot}-${n}.jpg`);
            fs.mkdirSync(SAIDA, { recursive: true });
            await pagina.locator('#s1').screenshot({ path: capa, type: 'jpeg', quality: 80 });
            capas.push({ n, capa, c });
          } catch (e) { log(`Candidata ${c.id} ignorada: ${e.message}`); }
          finally { await pagina.close(); }
        }
        // Prancha 3 x 3 com o número de cada opção.
        const celulas = capas.map(({ n, capa, c }) => `<figure><img src="file://${capa}"><figcaption><b>${n}</b> · ${c.id}${c.escolha_editores ? ' · ★' : ''}<br><small>${c.tags.split(',').slice(0, 4).join(',')}</small></figcaption></figure>`).join('');
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff;font:22px sans-serif}
          .g{display:grid;grid-template-columns:repeat(3,432px);gap:24px;padding:24px}figure{margin:0}img{width:432px;height:540px;display:block}
          figcaption{padding:8px 2px;color:#001250;line-height:1.25}b{font-size:30px}small{font-size:18px;color:#555}</style></head><body><div class="g">${celulas}</div></body></html>`;
        fs.mkdirSync(SAIDA, { recursive: true });
        const htmlPrancha = path.join(SAIDA, `prancha-${data}-${post.slot}.html`);
        fs.writeFileSync(htmlPrancha, html);
        const prancha = await navegador.newPage({ viewport: { width: 1392, height: 600 } });
        await prancha.goto('file://' + htmlPrancha, { waitUntil: 'load' });
        await prancha.screenshot({ path: base + '.jpg', type: 'jpeg', quality: 82, fullPage: true });
        await prancha.close();
        gravarJSON(base + '.json', { data, slot: post.slot, assinatura, buscas: post.fotos || [], gerado_em: agoraSP(),
          candidatas: capas.map(({ n, c }) => ({ n, ...c })) });
        gerou++;
      }
    }
  } finally {
    await navegador.close();
    fs.rmSync(path.join(AQUI, 'foto-tmp.jpg'), { force: true });
  }
  if (gerou) salvarNoBranch(`Instagram: fotos candidatas (${gerou} post${gerou > 1 ? 's' : ''})`);
  else log('Nenhum post precisando de fotos candidatas.');
}

// Toda legenda leva ao site pelo link da bio (o Instagram não deixa link clicável na legenda) e termina com as hashtags.
// Sem crédito da foto na legenda (decisão do Patrick, 05/12/2026; a licença do Pixabay não exige). O autor e o ID da foto
// continuam registrados na fila, caso seja preciso creditar depois.
const CHAMADA_SITE = '🔗 Leia mais no site da Empresarial Direito: link na bio.';
function legendaFinal(post, foto) { // eslint-disable-line no-unused-vars
  const partes = [post.legenda.trim(), CHAMADA_SITE];
  const tags = (post.hashtags || []).map((h) => '#' + String(h).replace(/^#/, '').trim()).filter((h) => h.length > 1);
  if (tags.length) partes.push(tags.join(' '));
  return partes.join('\n\n').slice(0, 2200);
}

// ---------- publicação ----------
async function urlPublica(arquivo) {
  // Sobe a arte para o branch "instagram" e usa o endereço fixo do commit (raw.githubusercontent serve image/jpeg).
  const rel = path.relative(DADOS, arquivo);
  const sha = git('rev-parse HEAD');
  const url = `https://raw.githubusercontent.com/${REPO}/${sha}/${rel.split(path.sep).join('/')}`;
  for (let i = 0; i < 10; i++) {
    const r = await fetch(url, { method: 'HEAD' });
    if (r.ok && (r.headers.get('content-type') || '').includes('image/jpeg')) return url;
    await esperar(3000);
  }
  throw new Error('A arte não ficou acessível em ' + url);
}

function salvarNoBranch(mensagem) {
  git('add -A');
  if (!git('status --porcelain')) return;
  git(`-c user.name="Empresarial Direito (automação)" -c user.email="empresarialdireitoblog@gmail.com" commit -q -m ${JSON.stringify(mensagem)}`);
  for (let i = 0; i < 3; i++) {
    try { git('push -q origin HEAD:instagram'); return; }
    catch { git('pull -q --rebase origin instagram'); }
  }
  throw new Error('Não consegui enviar o commit para o branch instagram.');
}

async function aguardarContainer(id) {
  for (let i = 0; i < 30; i++) {
    const r = await graph('GET', `/${id}`, { fields: 'status_code,status' });
    if (r.status_code === 'FINISHED') return;
    if (r.status_code === 'ERROR' || r.status_code === 'EXPIRED') throw new Error(`Contêiner ${id}: ${r.status_code} ${r.status || ''}`);
    await esperar(5000);
  }
  throw new Error(`Contêiner ${id} não ficou pronto a tempo.`);
}

async function montarCarrossel(igId, urls, legenda) {
  const filhos = [];
  for (const image_url of urls) {
    const r = await graph('POST', `/${igId}/media`, { image_url, is_carousel_item: 'true' });
    filhos.push(r.id);
  }
  for (const f of filhos) await aguardarContainer(f);
  const c = await graph('POST', `/${igId}/media`, { media_type: 'CAROUSEL', children: filhos.join(','), caption: legenda });
  await aguardarContainer(c.id);
  return c.id;
}

// Procura, entre os últimos posts da conta, o que tem esta legenda (para não publicar duas vezes).
async function acharPublicado(igId, legenda) {
  const r = await graph('GET', `/${igId}/media`, { fields: 'id,caption,permalink,timestamp', limit: '25' }).catch(() => ({ data: [] }));
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  const achado = (r.data || []).find((m) => norm(m.caption) === norm(legenda));
  return achado ? achado.id : null;
}

// Publica o contêiner. Em 16/12/2026 a Meta respondeu "Media ID is not available" (code 9007, subcode 2207027)
// com o contêiner já FINISHED: é falha passageira, e às vezes o post sai mesmo com o erro. Por isso, antes de cada
// nova tentativa, confere se o contêiner já foi publicado (status PUBLISHED) e, se foi, não publica de novo.
const TENTATIVAS_PUBLICACAO = 6;
function erroPassageiroMeta(e) {
  if (e.code === undefined) return true; // falha de rede: o pedido pode ter chegado ou não; a conferência abaixo decide
  return e.transitorio || [1, 2, 4, 9007, -1, -2].includes(e.code) || statusPassageiro(e.http || 0);
}
async function publicarContainer(igId, container, legenda) {
  await esperar(5000);
  for (let i = 1; ; i++) {
    try {
      return (await graph('POST', `/${igId}/media_publish`, { creation_id: container })).id;
    } catch (e) {
      if (i >= TENTATIVAS_PUBLICACAO || !erroPassageiroMeta(e)) throw e;
      const espera = Math.min(15000 * i, 60000);
      log(`${e.message}; conferindo e tentando de novo em ${espera / 1000}s (${i}/${TENTATIVAS_PUBLICACAO}).`);
      await esperar(espera);
      const st = await graph('GET', `/${container}`, { fields: 'status_code' }).catch(() => ({}));
      if (st.status_code === 'PUBLISHED') {
        log('A Meta acusou erro, mas o carrossel já foi publicado; não publico de novo.');
        return await acharPublicado(igId, legenda);
      }
      if (st.status_code === 'ERROR' || st.status_code === 'EXPIRED') throw new Error(`Contêiner ${container}: ${st.status_code} (depois de: ${e.message})`);
      const ja = await acharPublicado(igId, legenda);
      if (ja) { log('O post já aparece na conta; não publico de novo.'); return ja; }
    }
  }
}

async function publicar(slot) {
  const data = hojeSP();
  const arqFila = path.join(DADOS, 'fila', `${data}.json`);
  const fila = lerJSON(arqFila, null);
  if (!fila) { log(`Sem fila para ${data} (fila/${data}.json). Nada a publicar.`); return; }
  const post = fila.posts.find((p) => p.slot === slot);
  if (!post) { log(`A fila de ${data} não tem post no horário ${slot}.`); return; }
  if (post.status === 'publicado') { log(`Horário ${slot} já publicado: ${post.permalink}`); return; }

  const arqUsadas = path.join(DADOS, 'fotos-usadas.json');
  const usadas = lerJSON(arqUsadas, []);
  try {
    const igId = await idDaConta();
    // Trava contra post repetido (republicação de post que deu erro, execução repetida): se um post com a mesma
    // legenda já está entre os últimos da conta, só registra o link e não publica de novo (19/12/2026).
    const jaPublicado = await acharPublicado(igId, legendaFinal(post));
    if (jaPublicado) {
      const info = await graph('GET', `/${jaPublicado}`, { fields: 'permalink' }).catch(() => ({}));
      Object.assign(post, { status: 'publicado', media_id: jaPublicado, permalink: info.permalink || null, observacao: 'Já estava publicado; nada foi publicado de novo.', erro: undefined });
      log(`Este post já está na conta (${info.permalink || jaPublicado}); nada foi publicado de novo.`);
      return;
    }
    const foto = post.foto_fixa
      ? { ...post.foto_fixa }
      : await escolherFoto(post.fotos, usadas, post.permitir_pessoas === true);
    const prefixo = `${data}-${slot}`;
    const arquivos = await gerarArtes(post, foto, prefixo, path.join(DADOS, 'artes'));
    if (foto) { usadas.push(foto.id); gravarJSON(arqUsadas, usadas); }
    post.foto = foto ? { id: foto.id, autor: foto.autor, pagina: foto.pagina, busca: foto.busca } : null;
    post.status = 'gerado';
    gravarJSON(arqFila, fila);
    salvarNoBranch(`Instagram ${data} horário ${slot}: artes`);

    const urls = [];
    for (const a of arquivos) urls.push(await urlPublica(a));
    const legenda = legendaFinal(post, foto);
    const container = await montarCarrossel(igId, urls, legenda);
    const pubId = await publicarContainer(igId, container, legenda);
    const info = pubId ? await graph('GET', `/${pubId}`, { fields: 'permalink' }).catch(() => ({})) : {};
    Object.assign(post, { status: 'publicado', media_id: pubId || null, permalink: info.permalink || null, publicado_em: agoraSP(), erro: undefined, container_id: container });
    log(`Publicado: ${info.permalink || pubId || '(link não encontrado; conferir no perfil)'}`);
  } catch (e) {
    post.status = 'erro';
    post.erro = String(e.message).slice(0, 500);
    post.erro_em = agoraSP();
    throw e;
  } finally {
    gravarJSON(arqFila, fila);
    salvarNoBranch(`Instagram ${data} horário ${slot}: ${post.status}`);
  }
}

async function previa(data = hojeSP()) {
  const fila = lerJSON(path.join(DADOS, 'fila', `${data}.json`), null);
  if (!fila) throw new Error(`Sem fila para ${data}.`);
  const usadas = lerJSON(path.join(DADOS, 'fotos-usadas.json'), []);
  for (const post of fila.posts) {
    const foto = post.foto_fixa || await escolherFoto(post.fotos, usadas, post.permitir_pessoas === true);
    if (foto) usadas.push(foto.id);
    await gerarArtes(post, foto, `previa-${data}-${post.slot}`);
    fs.writeFileSync(path.join(SAIDA, `previa-${data}-${post.slot}-legenda.txt`), legendaFinal(post, foto));
  }
  log(`Prévia gerada em ${SAIDA}.`);
}

async function testar() {
  fs.mkdirSync(SAIDA, { recursive: true });
  log('1) Conta do Instagram');
  const igId = await idDaConta();
  const conta = await graph('GET', `/${igId}`, { fields: 'id,username,name,followers_count' });
  log(`   ${conta.username} (ID ${conta.id})`);
  const lim = await graph('GET', `/${igId}/content_publishing_limit`, { fields: 'config,quota_usage' }).catch((e) => ({ erro: e.message }));
  log('   Limite de publicação:', JSON.stringify(lim));
  log('2) Pixabay e arte de teste');
  const post = {
    manchete: 'Os 40 salários-mínimos protegidos da penhora valem para <em>empresas?</em><br>O STJ vai decidir',
    tema: 'Tribunais', fotos: ['courthouse columns', 'law books library'],
    legenda: 'Teste da automação (não publicado).\n\nFonte: Migalhas.', hashtags: ['direitoempresarial', 'stj'],
  };
  const foto = await escolherFoto(post.fotos, [], false);
  if (foto) { // guarda a foto original para estudos de layout
    fs.mkdirSync(path.join(DADOS, 'artes', 'teste'), { recursive: true });
    await baixar(foto.url, path.join(DADOS, 'artes', 'teste', `foto-pixabay-${foto.id}.jpg`));
  }
  const arquivos = await gerarArtes(post, foto, `teste-${Date.now()}`, path.join(DADOS, 'artes', 'teste'));
  for (const a of arquivos) fs.copyFileSync(a, path.join(SAIDA, path.basename(a)));
  log('   Artes:', arquivos.map((a) => path.basename(a)).join(', '));
  log('3) Contêiner de carrossel na Meta (sem publicar)');
  salvarNoBranch('Instagram: artes do teste da automação');
  const urls = [];
  for (const a of arquivos) urls.push(await urlPublica(a));
  const c = await montarCarrossel(igId, urls, legendaFinal(post, foto));
  log(`   Contêiner ${c} pronto (FINISHED). Nada foi publicado.`);
  log(`Tudo certo. Se quiser fixar o ID, crie a variável IG_USER_ID = ${igId}.`);
}

// Apaga o post já publicado do horário <slot> da fila de hoje e publica de novo, com a foto_fixa atual
// (usado quando a arte saiu ruim; pedido explícito do Patrick, 14/12/2026). Curtidas e comentários do post antigo se perdem.
async function refazer(slot) {
  const data = hojeSP();
  const arqFila = path.join(DADOS, 'fila', `${data}.json`);
  const fila = lerJSON(arqFila, null);
  const post = fila && fila.posts.find((p) => p.slot === slot);
  if (!post || !post.media_id) throw new Error(`Não há post publicado no horário ${slot} de ${data}.`);
  if (!post.foto_fixa) throw new Error('Grave a nova foto_fixa na fila antes de refazer.');
  log(`Apagando o post ${post.permalink} (media ${post.media_id})…`);
  await graph('DELETE', `/${post.media_id}`);
  post.refeito = [...(post.refeito || []), { media_id: post.media_id, permalink: post.permalink, foto: post.foto, apagado_em: agoraSP() }];
  delete post.media_id; delete post.permalink; delete post.publicado_em;
  post.status = 'pendente';
  gravarJSON(arqFila, fila);
  salvarNoBranch(`Instagram ${data} horário ${slot}: post antigo apagado`);
  await publicar(slot);
}

// ---------- entrada ----------
const [acao, arg] = process.argv.slice(2);
try {
  if (acao === 'publicar') await publicar(Number(arg));
  else if (acao === 'previa') await previa(arg || undefined);
  else if (acao === 'testar') await testar();
  else if (acao === 'candidatos') await candidatos();
  else if (acao === 'refazer') await refazer(Number(arg));
  else { console.error('Uso: node publicar.mjs publicar <1|2|3> | previa [data] | testar | candidatos'); process.exit(2); }
} catch (e) {
  console.error('[instagram] ERRO:', e.message);
  process.exit(1);
}
