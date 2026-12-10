// Inventário do acervo do Instagram (@empresarial.direito). Só leitura: não publica nada.
// Variáveis: IG_ACCESS_TOKEN, IG_USER_ID (opcional), SAIDA (pasta de saída).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const GRAPH = 'https://graph.facebook.com/v25.0';
const TOKEN = process.env.IG_ACCESS_TOKEN;
const SAIDA = process.env.SAIDA || 'saida';
const IG_FIXO = process.env.IG_USER_ID || '17841434571266645';
if (!TOKEN) throw new Error('IG_ACCESS_TOKEN ausente');

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function graph(caminho, params = {}) {
  const url = caminho.startsWith('http') ? new URL(caminho) : new URL(GRAPH + caminho);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set('access_token', TOKEN);
  for (let t = 0; t < 3; t++) {
    const r = await fetch(url);
    const j = await r.json().catch(() => ({}));
    if (r.ok && !j.error) return j;
    const msg = j.error ? `${j.error.code}/${j.error.error_subcode || ''} ${j.error.message}` : `HTTP ${r.status}`;
    if (r.status >= 500 && t < 2) { await espera(2000 * (t + 1)); continue; }
    throw new Error(msg);
  }
}

const dadosDir = path.join(SAIDA, 'dados');
const imgDir = path.join(SAIDA, 'imagens');
fs.mkdirSync(dadosDir, { recursive: true });
fs.mkdirSync(imgDir, { recursive: true });

const conta = await graph(`/${IG_FIXO}`, { fields: 'id,username,name,followers_count,media_count,biography' });
console.log('Conta:', conta.username, '| seguidores:', conta.followers_count, '| posts:', conta.media_count);

// 1. Lista de posts
const campos = 'id,caption,media_type,media_product_type,timestamp,permalink,like_count,comments_count,media_url,thumbnail_url,children{id,media_type,media_url,thumbnail_url}';
let prox = `${GRAPH}/${IG_FIXO}/media`;
let params = { fields: campos, limit: '50' };
const posts = [];
while (prox) {
  const r = await graph(prox, params);
  posts.push(...(r.data || []));
  prox = r.paging?.next || null;
  params = {};
  console.log('Posts lidos:', posts.length);
}

// 2. Métricas (o que a API permitir)
const conjuntos = [
  ['reach', 'saved', 'shares', 'total_interactions', 'views'],
  ['reach', 'saved', 'shares', 'total_interactions'],
  ['reach', 'saved'],
];
let errosMetricas = 0;
for (const p of posts) {
  p.metricas = {};
  for (const m of conjuntos) {
    try {
      const r = await graph(`/${p.id}/insights`, { metric: m.join(',') });
      for (const d of r.data || []) p.metricas[d.name] = d.values?.[0]?.value ?? d.total_value?.value ?? null;
      delete p.erro_metricas;
      break;
    } catch (e) {
      p.erro_metricas = e.message;
    }
  }
  if (p.erro_metricas) errosMetricas++;
}
console.log('Posts sem métricas:', errosMetricas);

// 3. Telas reduzidas
let baixadas = 0, falhas = 0;
for (const p of posts) {
  const dia = (p.timestamp || '').slice(0, 10);
  const pasta = path.join(imgDir, `${dia}_${p.id}`);
  fs.mkdirSync(pasta, { recursive: true });
  const telas = p.children?.data?.length ? p.children.data : [p];
  p.telas = [];
  let n = 0;
  for (const t of telas) {
    n++;
    const src = t.media_type === 'VIDEO' ? t.thumbnail_url : t.media_url;
    if (!src) { p.telas.push(null); continue; }
    const nome = String(n).padStart(2, '0') + (t.media_type === 'VIDEO' ? '-video' : '') + '.jpg';
    const bruto = path.join(pasta, 'bruto');
    try {
      const r = await fetch(src);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      fs.writeFileSync(bruto, Buffer.from(await r.arrayBuffer()));
      execFileSync('convert', [bruto, '-resize', '720x720>', '-strip', '-quality', '72', path.join(pasta, nome)]);
      fs.rmSync(bruto);
      p.telas.push(nome);
      baixadas++;
    } catch (e) {
      falhas++;
      p.telas.push(null);
      if (fs.existsSync(bruto)) fs.rmSync(bruto);
    }
  }
  p.pasta_imagens = path.relative(SAIDA, pasta);
  delete p.media_url; delete p.thumbnail_url;
  if (p.children) for (const c of p.children.data) { delete c.media_url; delete c.thumbnail_url; }
}
console.log('Telas baixadas:', baixadas, '| falhas:', falhas);

fs.writeFileSync(path.join(dadosDir, 'conta.json'), JSON.stringify({ ...conta, gerado_em: new Date().toISOString() }, null, 2));
fs.writeFileSync(path.join(dadosDir, 'posts.json'), JSON.stringify(posts, null, 2));

const esc = (s) => '"' + String(s ?? '').replace(/"/g, '""') + '"';
const linhas = [['data', 'id', 'tipo', 'produto', 'telas', 'curtidas', 'comentarios', 'alcance', 'salvamentos', 'compartilhamentos', 'interacoes', 'visualizacoes', 'link', 'legenda'].join(',')];
for (const p of posts) {
  const m = p.metricas || {};
  linhas.push([p.timestamp, p.id, p.media_type, p.media_product_type, p.telas.length, p.like_count, p.comments_count, m.reach, m.saved, m.shares, m.total_interactions, m.views, p.permalink, (p.caption || '').replace(/\s+/g, ' ')].map(esc).join(','));
}
fs.writeFileSync(path.join(dadosDir, 'posts.csv'), linhas.join('\n'));
console.log('Pronto.');
