// Fotos do Pixabay para os posts repaginados do acervo. Só lê o Pixabay; não publica nada.
// Lê acervo/pedido.json:
//   {"slug": "marcas-conceito", "buscas": ["wax seal", ...]}  → prancha de candidatas em acervo/candidatos/<slug>.jpg (+ .json)
//   {"slug": "marcas-conceito", "baixar": [123, 456]}          → fotos grandes em acervo/fotos/<id>.jpg
// Mesmos filtros da curadoria das notícias: fotografia real, mínimo 1920 px, sem pessoas, sem ilustração/IA.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const KEY = process.env.PIXABAY_API_KEY;
if (!KEY) throw new Error('PIXABAY_API_KEY ausente');
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname));
const pedido = JSON.parse(fs.readFileSync(path.join(RAIZ, 'pedido.json'), 'utf8'));

const PESSOAS = ['person', 'people', 'man', 'men', 'woman', 'women', 'girl', 'boy', 'child', 'children', 'kid',
  'face', 'portrait', 'businessman', 'businesswoman', 'model', 'smile', 'crowd', 'lady', 'guy', 'baby', 'selfie', 'human',
  'female', 'male', 'businesspeople', 'teamwork', 'kids', 'student', 'students', 'worker', 'workers',
  'artist', 'performer', 'alive', 'tourist', 'tourists', 'pedestrian', 'pedestrians', 'hand', 'hands'];
const NAO_FOTO = ['illustration', 'render', '3d', 'ai', 'generated', 'artificial intelligence', 'digital art', 'vector', 'cartoon', 'clipart', 'drawing', 'painting', 'mockup', 'text', 'logo', 'icon',
  'figure', 'figurine', 'toy', 'toys', 'funny', 'humor', 'cute', 'frog'];

async function pixabay(params) {
  const url = new URL('https://pixabay.com/api/');
  url.search = new URLSearchParams({ key: KEY, image_type: 'photo', safesearch: 'true', lang: 'en', ...params }).toString();
  const r = await fetch(url);
  if (!r.ok) { console.log(`Pixabay ${JSON.stringify(params)}: HTTP ${r.status}`); return []; }
  return (await r.json()).hits || [];
}

async function baixar(url, destino) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Download falhou: HTTP ${r.status}`);
  fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
}

if (pedido.buscas) {
  const maximo = pedido.maximo || 12;
  const porBusca = Math.ceil(maximo / pedido.buscas.length);
  const vistas = new Set();
  const lista = [];
  for (const q of pedido.buscas) {
    let n = 0;
    for (const extra of [{ editors_choice: 'true' }, {}]) {
      if (n >= porBusca) break;
      for (const h of await pixabay({ q, per_page: '80', min_width: '1920', order: 'popular', ...extra })) {
        if (vistas.has(h.id)) continue;
        vistas.add(h.id);
        const texto = h.tags.toLowerCase();
        const frases = texto.split(/,\s*/);
        const palavras = frases.flatMap((t) => t.split(' '));
        const termos = q.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
        if (!termos.every((t) => texto.includes(t.replace(/s$/, '')))) continue;
        if (palavras.some((t) => PESSOAS.includes(t))) continue;
        if (frases.some((t) => NAO_FOTO.includes(t)) || palavras.some((t) => ['illustration', 'render', 'cartoon', 'vector'].includes(t))) continue;
        if (h.imageWidth < 1920 || h.imageHeight < 1080) continue;
        lista.push({ n: lista.length + 1, id: h.id, autor: h.user, pagina: h.pageURL, previa: h.webformatURL, busca: q, tags: h.tags,
          largura: h.imageWidth, altura: h.imageHeight, escolha_editores: !!extra.editors_choice });
        if (++n >= porBusca || lista.length >= maximo) break;
      }
      if (lista.length >= maximo) break;
    }
  }
  const dir = path.join(RAIZ, 'candidatos', pedido.slug);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const args = [];
  for (const c of lista) {
    const f = path.join(dir, String(c.n).padStart(2, '0') + '.jpg');
    await baixar(c.previa, f);
    args.push('-label', `${c.n} · ${c.busca}`, f);
    delete c.previa;
  }
  fs.writeFileSync(path.join(RAIZ, 'candidatos', pedido.slug + '.json'), JSON.stringify(lista, null, 2));
  if (lista.length) execFileSync('montage', [...args, '-tile', '4x', '-geometry', '420x300+6+6', '-pointsize', '20', path.join(RAIZ, 'candidatos', pedido.slug + '.jpg')]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`${lista.length} candidatas para ${pedido.slug}.`);
}

if (pedido.baixar) {
  const dir = path.join(RAIZ, 'fotos');
  fs.mkdirSync(dir, { recursive: true });
  for (const id of pedido.baixar) {
    const [h] = await pixabay({ id: String(id) });
    if (!h) { console.log(`Foto ${id} não encontrada.`); continue; }
    await baixar(h.largeImageURL, path.join(dir, `${id}.jpg`));
    fs.writeFileSync(path.join(dir, `${id}.json`), JSON.stringify({ id: h.id, autor: h.user, pagina: h.pageURL, tags: h.tags }, null, 2));
    console.log(`Foto ${id} baixada (${h.user}).`);
  }
}
