// Lê os arquivos editados pelo /admin (equipe, cursos, artigos, notícias) e monta os dados usados nas páginas.
import fs from "node:fs";
import matter from "gray-matter";
import markdownIt from "markdown-it";

const md = markdownIt({ html: true, linkify: true, typographer: false });
md.linkify.set({ fuzzyLink: false, fuzzyEmail: false });
const linkOpen = md.renderer.rules.link_open || ((t, i, o, e, self) => self.renderToken(t, i, o));
md.renderer.rules.link_open = (t, i, o, e, self) => {
  const href = t[i].attrGet("href") || "";
  if (/^https?:\/\//.test(href) && !href.includes("empresarialdireito.com.br")) { t[i].attrSet("target", "_blank"); t[i].attrSet("rel", "noopener"); }
  return linkOpen(t, i, o, e, self);
};

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const isoDe = (v) => {
  if (v instanceof Date) return v.toISOString().slice(0, 16).replace("T", " ");
  return String(v || "").trim();
};
export const dataLonga = (v) => {
  const m = isoDe(v).match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${+m[3]} de ${MESES[+m[2] - 1]} de ${m[1]}` : "";
};
export const dataCurta = (v) => {
  const m = isoDe(v).match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
};

function ler(pasta) {
  const dir = `src/${pasta}`;
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => {
    const { data, content } = matter(fs.readFileSync(`${dir}/${f}`, "utf8"));
    return { slug: f.replace(/\.md$/, ""), ...data, corpo: content };
  });
}

const handleDe = (url) => {
  const m = String(url || "").match(/instagram\.com\/([^/?#]+)/);
  return m ? "@" + m[1] : "";
};
const iniciais = (n) => String(n).split(/\s+/).filter(Boolean).map((p) => p[0]).filter((c, i, a) => i === 0 || i === a.length - 1).join("").toUpperCase();

// chamadas de nota no texto: ((1)), ((2))…
const notasNoTexto = (html) => html.replace(/\(\((\d+)\)\)/g, (_, n) =>
  `<sup class="fn"><a id="ref-${n}" href="#nota-${n}" aria-label="Nota ${n}">${n}</a></sup>`);
const linkify = (t) => md.renderInline(String(t || ""));

// Tipos de conteúdo e o valor usado no filtro e no endereço (conteudos.html#artigos).
const TIPOS = { "Artigo": "artigos", "Na imprensa": "artigos", "Comentário": "artigos", "Opinião": "opiniao" };

// Temas fixos de Conteúdos (filtro por tema). A ordem é a dos botões.
export const TEMAS = ["Societário", "Contratos e arbitragem", "Propriedade intelectual", "Recuperação judicial e falência", "Tributário", "Startups e investimentos", "Trabalhista", "Processo", "Gestão jurídica"];
const slugTema = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
// Temas escolhidos na lista + o "Novo tema" digitado à mão no /admin (separe vários com ponto e vírgula).
const capitaliza = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const listaTemas = (x) => {
  const base = Array.isArray(x.temas) ? x.temas : x.tema ? [x.tema] : [];
  const novos = String(x.tema_novo || "").split(/[;\n]/);
  const vistos = new Set();
  return [...base, ...novos].map((t) => capitaliza(String(t || "").trim().replace(/\s+/g, " "))).filter((t) => {
    const k = slugTema(t);
    if (!t || vistos.has(k)) return false;
    vistos.add(k); return true;
  });
};
// "Tributário e societário"; com três ou mais, vírgulas.
const textoTemas = (l) => {
  if (!l.length) return "";
  const r = l.map((t, i) => (i ? t.charAt(0).toLowerCase() + t.slice(1) : t));
  if (r.length === 2 && !r[0].includes(" e ") && !r[1].includes(" e ")) return `${r[0]} e ${r[1]}`;
  return r.join(", ");
};

export default function carregar() {
  const equipe = ler("equipe").sort((a, b) => (a.ordem || 99) - (b.ordem || 99)).map((p) => ({
    slug: p.slug, name: p.nome, assinatura: p.nome_assinatura || p.nome, initials: iniciais(p.nome),
    photo: p.foto || "", hasPhoto: !!p.foto, noPhoto: !p.foto,
    // Foto redonda pequena (assinatura dos textos): recorte quadrado no rosto, se existir avatar-<nome>.jpg.
    avatar: (() => { const a = String(p.foto || "").replace(/equipe-([^/]+)$/, "avatar-$1"); return a && a !== p.foto && fs.existsSync("src" + a) ? a : (p.foto || ""); })(),
    url: p.instagram || "", handle: handleDe(p.instagram), hasIg: !!handleDe(p.instagram),
    bio: p.minibio || "", hasBio: !!p.minibio,
  }));
  const pessoa = (slug) => equipe.find((p) => p.slug === slug);

  const cursos = ler("cursos").filter((c) => !c.oculto).sort((a, b) => (a.ordem || 99) - (b.ordem || 99)).map((c) => ({
    slug: c.slug, title: c.titulo, area: c.area, format: c.formato, when: c.quando, desc: c.descricao, img: c.imagem,
    link: c.link_inscricao || "",
  }));
  const areasCursos = [...new Set(cursos.map((c) => c.area))];

  // Vitrine da coleção Lei Seca Esquematizada (página Materiais). Preço e link de compra ficam no /admin.
  const volumes = ler("volumes").filter((v) => !v.oculto).sort((a, b) => (a.ordem || 99) - (b.ordem || 99)).map((v) => ({
    slug: v.slug, title: v.titulo, num: v.volume || 0, sub: v.subtitulo || "", desc: v.descricao || "",
    pages: v.paginas || "", exams: String(v.provas || "").trim(), cover: v.capa || "", mock: (() => { const m = v.colecao ? "/assets/img/materiais/livros/colecao.webp" : String(v.capa || "").replace("/capas/", "/livros/"); return m && fs.existsSync("src" + m) ? m : ""; })(), price: String(v.preco || "").trim(), link: String(v.link_compra || "").trim(), colecao: !!v.colecao,
  }));

  const artigos = ler("artigos").filter((a) => !a.rascunho)
    .sort((a, b) => isoDe(b.data).localeCompare(isoDe(a.data)))
    .map((a) => {
      const p = pessoa(a.autor) || {};
      const imprensa = a.tipo === "Na imprensa";
      const tipo = TIPOS[a.tipo] ? a.tipo : "Artigo";
      const ext = String(a.link_externo || "").trim();
      const palavras = String(a.corpo || "").split(/\s+/).filter(Boolean).length;
      const min = Math.max(1, Math.round(palavras / 210));
      const temas = listaTemas(a);
      const detalhe = [textoTemas(temas), !ext && a.veiculo ? a.veiculo : ""].filter(Boolean).join(" · ");
      const corpoHtml = ext ? "" : notasNoTexto(md.render(String(a.corpo || "")));
      return {
        slug: a.slug, title: a.titulo, summary: a.resumo || "", lede: a.linha_fina || "",
        kicker: [tipo, detalhe].filter(Boolean).join(" · "),
        tipoFiltro: TIPOS[tipo], temas, temasSlug: temas.map(slugTema).join(" "),
        iso: isoDe(a.data).slice(0, 10), dateLong: dataLonga(a.data), date: imprensa ? a.veiculo : dataLonga(a.data),
        author: p.assinatura || "Empresarial Direito", authorPhoto: p.avatar || "/assets/img/logo-color.png", authorBio: p.bio || "",
        ext: !!ext, int: !ext, href: ext || `/artigos/${a.slug}.html`, source: a.veiculo || "",
        go: ext ? `Ler no ${a.veiculo || "site de origem"}` : tipo === "Artigo" ? "Ler o artigo" : "Ler o texto",
        meta: imprensa ? `${a.veiculo} · ${min} min de leitura` : `${dataLonga(a.data)} · ${min} min de leitura`,
        notes: (a.notas || []).filter((n) => String(n || "").trim()).map(linkify),
        html: corpoHtml,
      };
    });

  // Jurisprudência comentada: ficha do julgado + comentário (sempre de alguém da equipe).
  const TRIB = { STF: "STF", STJ: "STJ", TST: "TST", TJSP: "TJSP", TRF3: "TRF3", TRT2: "TRT-2", TRT15: "TRT-15" };
  const jurisprudencia = ler("jurisprudencia").filter((j) => !j.rascunho)
    .sort((a, b) => isoDe(b.data).localeCompare(isoDe(a.data)))
    .map((j) => {
      const p = pessoa(j.autor || "flavio-juanes") || {};
      const tribunal = j.tribunal === "Outro" ? (j.tribunal_outro || "Outro tribunal") : (TRIB[j.tribunal] || j.tribunal || "");
      const palavras = String(j.corpo || "").split(/\s+/).filter(Boolean).length;
      const temas = listaTemas(j);
      return {
        juris: true, slug: j.slug, title: j.titulo, summary: j.resumo || "", lede: "",
        kicker: ["Jurisprudência comentada", tribunal].filter(Boolean).join(" · "),
        tipoFiltro: "jurisprudencia", temas, temasSlug: temas.map(slugTema).join(" "),
        iso: isoDe(j.data).slice(0, 10), dateLong: dataLonga(j.data), date: dataLonga(j.data),
        author: p.assinatura || "Empresarial Direito", authorPhoto: p.avatar || "/assets/img/logo-color.png", authorBio: p.bio || "",
        ext: false, int: true, href: `/jurisprudencia/${j.slug}.html`, source: "",
        go: "Ler o comentário",
        meta: `${dataLonga(j.data)} · ${Math.max(1, Math.round(palavras / 210))} min de leitura`,
        tribunal, orgao: j.orgao || "", processo: j.processo || "", relator: j.relator || "",
        julgamento: j.data_julgamento ? dataLonga(j.data_julgamento) : "", tema: textoTemas(temas),
        ementa: String(j.ementa || "").trim(), link: j.link_inteiro_teor || "",
        html: md.render(String(j.corpo || "")),
      };
    });
  const conteudos = [...artigos, ...jurisprudencia].sort((a, b) => b.iso.localeCompare(a.iso));
  // Temas usados em pelo menos um conteúdo, na ordem da lista fixa (os fora da lista vão para o fim).
  const usados = new Set(conteudos.flatMap((c) => c.temas));
  // Opções do campo "Temas" no /admin: lista fixa + todo tema já usado (rascunhos inclusive).
  const usadosTodos = new Set([...ler("artigos"), ...ler("jurisprudencia")].flatMap(listaTemas));
  const temasAdmin = [...TEMAS, ...[...usadosTodos].filter((t) => !TEMAS.some((f) => slugTema(f) === slugTema(t))).sort((a, b) => a.localeCompare(b, "pt"))];
  const temasConteudos = [...TEMAS.filter((t) => usados.has(t)), ...[...usados].filter((t) => !TEMAS.includes(t)).sort()]
    .map((t) => ({ nome: t, slug: slugTema(t) }));

  const temaSlug = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const noticias = ler("noticias").filter((n) => !n.rascunho)
    .sort((a, b) => isoDe(b.data).localeCompare(isoDe(a.data)))
    .map((n) => ({
      slug: n.slug, title: n.titulo, summary: n.resumo || "", tema: n.tema || "Mundo corporativo", temaSlug: temaSlug(n.tema || "Mundo corporativo"),
      padrao: `/assets/noticias/tema-${temaSlug(n.tema || "Mundo corporativo")}.jpg`,
      source: n.veiculo || "", link: n.link || "", img: n.imagem || "", credito: n.credito_imagem || n.veiculo || "",
      iso: isoDe(n.data), dateShort: dataCurta(n.data), dateLong: dataLonga(n.data),
      hora: (isoDe(n.data).match(/\d{2}:\d{2}/) || [""])[0],
    }));
  const temasNoticias = [...new Set(noticias.map((n) => n.tema))];
  const temasNoticiasLista = temasNoticias.map((t) => ({ nome: t, slug: temaSlug(t) }));

  // "Carregar mais" das notícias: lotes de 30 em JSON, um conjunto para todas e um para cada tema
  // (noticias/dados/<chave>-<n>.json), para o filtro valer para o arquivo inteiro.
  const POR_LOTE = 30;
  const semViuva = (v, k = 3) => { const w = String(v || "").trim().replace(/(\p{L})-(\p{L})/gu, "$1\u2011$2").split(/\s+/); return w.length <= k ? w.join(" ") : w.slice(0, -k).join(" ") + " " + w.slice(-k).join("\u00a0"); };
  const itemLote = (n) => ({ t: semViuva(n.title), s: semViuva(n.summary), tema: n.tema, temaSlug: n.temaSlug, fonte: n.source, link: n.link, iso: n.iso, dia: n.dateShort, hora: n.hora });
  const noticiasLotes = [];
  const fatiar = (chave, lista) => { const total = Math.max(1, Math.ceil(lista.length / POR_LOTE)); for (let i = 0; i < total; i++) noticiasLotes.push({ chave, n: i + 1, mais: i + 1 < total, total: lista.length, itens: lista.slice(i * POR_LOTE, (i + 1) * POR_LOTE).map(itemLote) }); };
  fatiar("todas", noticias);
  temasNoticiasLista.forEach((t) => fatiar(t.slug, noticias.filter((n) => n.temaSlug === t.slug)));

  // Treinamentos abertos: ficam em "Próximos" enquanto a data não passou; depois, vão para "Já realizados" (data de Brasília no momento da publicação do site).
  const hojeSP = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const DIAS = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
  const treinoCard = (t) => {
      const [y, m, d] = t.iso.split("-").map(Number);
      const prof = (t.professores || []).map((s) => (pessoa(s) || {}).assinatura || (pessoa(s) || {}).name).filter(Boolean);
      return {
        slug: t.slug, title: t.titulo, tema: t.tema || "", desc: t.descricao || "",
        iso: t.iso, dia: String(d).padStart(2, "0"), mes: MESES[m - 1].slice(0, 3), dateLong: dataLonga(t.iso),
        semana: DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()],
        hora: t.horario || "", cidade: t.cidade || "", local: t.local || "", formato: t.formato || "Presencial",
        valor: t.valor || "", profs: prof.join(", "), link: t.link_inscricao || "", esgotado: !!t.esgotado,
      };
    };
  const todosTreinos = ler("treinamentos").filter((t) => !t.rascunho && t.data)
    .map((t) => ({ ...t, iso: isoDe(t.data).slice(0, 10) }));
  // próximos: da data mais perto para a mais longe; realizados: do mais recente para o mais antigo
  const treinamentos = todosTreinos.filter((t) => t.iso >= hojeSP).sort((a, b) => a.iso.localeCompare(b.iso)).map(treinoCard);
  const treinamentosRealizados = todosTreinos.filter((t) => t.iso < hojeSP).sort((a, b) => b.iso.localeCompare(a.iso)).map(treinoCard);

  return { equipe, cursos, areasCursos, artigos: conteudos, artigosHome: conteudos, artigosInternos: artigos.filter((a) => a.int), jurisprudencia, temasConteudos, temasAdmin, noticias, temasNoticias, temasNoticiasLista, noticiasLotes, treinamentos, treinamentosRealizados, volumes };
}
