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

export default function carregar() {
  const equipe = ler("equipe").sort((a, b) => (a.ordem || 99) - (b.ordem || 99)).map((p) => ({
    slug: p.slug, name: p.nome, assinatura: p.nome_assinatura || p.nome, initials: iniciais(p.nome),
    photo: p.foto || "", hasPhoto: !!p.foto, noPhoto: !p.foto,
    url: p.instagram || "", handle: handleDe(p.instagram), hasIg: !!handleDe(p.instagram),
    bio: p.minibio || "", hasBio: !!p.minibio,
  }));
  const pessoa = (slug) => equipe.find((p) => p.slug === slug);

  const cursos = ler("cursos").filter((c) => !c.oculto).sort((a, b) => (a.ordem || 99) - (b.ordem || 99)).map((c) => ({
    slug: c.slug, title: c.titulo, area: c.area, format: c.formato, when: c.quando, desc: c.descricao, img: c.imagem,
    link: c.link_inscricao || "",
  }));
  const areasCursos = [...new Set(cursos.map((c) => c.area))];

  const artigos = ler("artigos").filter((a) => !a.rascunho)
    .sort((a, b) => isoDe(b.data).localeCompare(isoDe(a.data)))
    .map((a) => {
      const p = pessoa(a.autor) || {};
      const imprensa = a.tipo === "Na imprensa";
      const ext = String(a.link_externo || "").trim();
      const palavras = String(a.corpo || "").split(/\s+/).filter(Boolean).length;
      const min = Math.max(1, Math.round(palavras / 210));
      const detalhe = imprensa ? a.veiculo : a.tema;
      const corpoHtml = ext ? "" : notasNoTexto(md.render(String(a.corpo || "")));
      return {
        slug: a.slug, title: a.titulo, summary: a.resumo || "", lede: a.linha_fina || "",
        kicker: [a.tipo || "Artigo", detalhe].filter(Boolean).join(" · "),
        tipoFiltro: imprensa ? "imprensa" : "artigo",
        iso: isoDe(a.data).slice(0, 10), dateLong: dataLonga(a.data), date: imprensa ? a.veiculo : dataLonga(a.data),
        author: p.assinatura || "Empresarial Direito", authorPhoto: p.photo || "/assets/img/logo-color.png", authorBio: p.bio || "",
        ext: !!ext, int: !ext, href: ext || `/artigos/${a.slug}.html`, source: a.veiculo || "",
        go: ext ? `Ler no ${a.veiculo || "site de origem"}` : "Ler o artigo",
        meta: imprensa ? `${a.veiculo} · ${min} min de leitura` : `${dataLonga(a.data)} · ${min} min de leitura`,
        notes: (a.notas || []).filter((n) => String(n || "").trim()).map(linkify),
        html: corpoHtml,
      };
    });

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

  // Treinamentos abertos: aparecem enquanto a data não passou (data de Brasília no momento da publicação do site).
  const hojeSP = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const treinamentos = ler("treinamentos").filter((t) => !t.rascunho && t.data)
    .map((t) => ({ ...t, iso: isoDe(t.data).slice(0, 10) }))
    .filter((t) => t.iso >= hojeSP)
    .sort((a, b) => a.iso.localeCompare(b.iso))
    .map((t) => {
      const [y, m, d] = t.iso.split("-").map(Number);
      const prof = (t.professores || []).map((s) => (pessoa(s) || {}).assinatura || (pessoa(s) || {}).name).filter(Boolean);
      return {
        slug: t.slug, title: t.titulo, tema: t.tema || "", desc: t.descricao || "",
        iso: t.iso, dia: String(d).padStart(2, "0"), mes: MESES[m - 1].slice(0, 3), dateLong: dataLonga(t.iso),
        semana: DIAS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()],
        hora: t.horario || "", cidade: t.cidade || "", local: t.local || "", formato: t.formato || "Presencial",
        valor: t.valor || "", profs: prof.join(", "), link: t.link_inscricao || "", convidados: !!t.convidados,
      };
    });

  return { equipe, cursos, areasCursos, artigos, artigosHome: artigos, artigosInternos: artigos.filter((a) => a.int), noticias, temasNoticias, treinamentos };
}
