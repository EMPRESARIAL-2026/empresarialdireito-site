export default function (cfg) {
  cfg.ignores.add("src/admin/**");
  cfg.ignores.add("src/equipe/**");
  cfg.ignores.add("src/cursos/**");
  cfg.ignores.add("src/artigos/**");
  cfg.ignores.add("src/noticias/**");
  cfg.ignores.add("src/treinamentos/**");
  ["src/assets", "src/admin", "src/og-image.jpg", "src/_redirects", "src/robots.txt", "src/favicon.ico", "src/favicon.svg", "src/favicon-32.png", "src/apple-touch-icon.png"].forEach((p) => cfg.addPassthroughCopy(p));
  cfg.addWatchTarget("src/equipe/"); cfg.addWatchTarget("src/cursos/"); cfg.addWatchTarget("src/artigos/"); cfg.addWatchTarget("src/noticias/"); cfg.addWatchTarget("src/treinamentos/");
  cfg.addFilter("json", (v) => JSON.stringify(v));
  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "html"],
    htmlTemplateEngine: false,
  };
}
