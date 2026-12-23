export default function (cfg) {
  cfg.ignores.add("src/admin/**");
  cfg.ignores.add("src/equipe/**");
  cfg.ignores.add("src/cursos/**");
  cfg.ignores.add("src/volumes/**");
  cfg.ignores.add("src/artigos/**");
  cfg.ignores.add("src/noticias/**");
  cfg.ignores.add("src/treinamentos/**");
  cfg.ignores.add("src/jurisprudencia/**");
  ["src/assets", "src/admin", "src/og-image.jpg", "src/_redirects", "src/robots.txt", "src/favicon.ico", "src/favicon.svg", "src/favicon-32.png", "src/apple-touch-icon.png"].forEach((p) => cfg.addPassthroughCopy(p));
  cfg.addWatchTarget("src/equipe/"); cfg.addWatchTarget("src/cursos/"); cfg.addWatchTarget("src/volumes/"); cfg.addWatchTarget("src/artigos/"); cfg.addWatchTarget("src/noticias/"); cfg.addWatchTarget("src/treinamentos/");
  cfg.addFilter("json", (v) => JSON.stringify(v));
  // Hífen entre letras sem quebra de linha (ex.: "salários-mínimos").
  cfg.addFilter("hifen", (v) => String(v || "").replace(/(\p{L})-(\p{L})/gu, "$1\u2011$2"));
  // Evita palavra sozinha na última linha: as 3 últimas palavras ficam sempre juntas.
  cfg.addFilter("semViuva", (v, n = 3) => {
    // hífen entre letras não quebra a linha (ex.: "boa-fé")
    const w = String(v || "").trim().replace(/(\p{L})-(\p{L})/gu, "$1\u2011$2").split(/\s+/);
    if (w.length <= n) return w.join(" ");
    return w.slice(0, -n).join(" ") + " " + w.slice(-n).join("\u00a0");
  });
  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "html"],
    htmlTemplateEngine: false,
  };
}
