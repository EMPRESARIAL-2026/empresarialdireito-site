# Site da Empresarial Direito · empresarialdireito.com.br

Site estático gerado com [Eleventy](https://www.11ty.dev/) e publicado pelo Netlify a cada alteração neste repositório.
Notícias, artigos, cursos e professores são editados pela área **https://empresarialdireito.com.br/admin** (Sveltia CMS).

## Onde fica cada coisa

| Pasta / arquivo | O que é |
|---|---|
| `src/noticias/*.md` | Uma notícia por arquivo. Alimenta a página Notícias, a faixa "Últimas notícias" (3 mais recentes) e os cards da home (4 mais recentes). |
| `src/artigos/*.md` | Um artigo por arquivo. Com "Link externo", o card leva ao site de origem; sem ele, o artigo ganha página própria em `/artigos/<arquivo>.html`. |
| `src/cursos/*.md` | Um curso por arquivo (home e página Cursos). Com "Link de inscrição", o botão vira "Inscreva-se" e some o selo "Em breve". |
| `src/equipe/*.md` | Um professor por arquivo (home, página Quem ensina e autoria dos artigos). |
| `src/_lib/conteudo.js` | Lê os arquivos acima e monta os dados das páginas. |
| `src/*.njk` | Modelos das páginas (home, cursos, professores, conteúdos, notícias, artigo, contato, avisos, privacidade). |
| `src/assets/img/` | Imagens do site (logo, fotos, slides). |
| `src/assets/noticias/` | Imagem padrão de cada tema de notícia (usada quando a matéria não tem imagem). |
| `src/assets/uploads/` | Imagens enviadas pelo /admin. |
| `src/_redirects` | Redirecionamentos do Netlify (ex.: /area-do-aluno → Hotmart Club). |
| `src/admin/` | Área de publicação. O formulário é definido em `config.yml`. |

## Notícias

- Tema (lista ampliada em 05/12/2026): Societário, Recuperação judicial e falência, Propriedade intelectual, Tributário, Contratos e arbitragem, Mercado de capitais, Concorrência, Bancário e crédito, Tecnologia e dados, Startups e investimentos, Trabalhista, Compliance e anticorrupção, Regulatório, Agronegócio, Processo e execução, Tribunais ou Mundo corporativo. "Tribunais" é para notícia centrada na decisão ou na pauta de um tribunal específico ("STJ vai decidir…", "STF pacifica…"); "Mundo corporativo" é a reserva para grandes negócios e crises de empresas que não caibam nos outros.
- Resumo sempre com palavras próprias, com o link e o nome do veículo.
- Imagem: endereço da imagem de compartilhamento da matéria; em branco (ou se o veículo bloquear), entra a imagem padrão do tema.
- As notícias são incluídas automaticamente três vezes por dia por tarefas agendadas do Claude; também podem ser incluídas, corrigidas ou apagadas pelo /admin.

## Artigos

- Chamada de nota no texto: `((1))`, `((2))`… O texto da nota vai no campo **Notas**, na mesma ordem.
- Tempo de leitura calculado automaticamente.

## Ficam no código

Textos fixos das páginas (Sobre, Nosso método, Treinamentos, Contato, Política de privacidade), slides da home, formulários, assistente e cabeçalho.

## Instagram (@empresarial.direito)

- Todo dia, uma tarefa agendada do Claude escolhe 3 notícias dos dias anteriores e grava a fila em `fila/AAAA-MM-DD.json` no branch **instagram** (regras em `automacao/instagram/CURADORIA.md`).
- O GitHub Actions (`.github/workflows/instagram.yml`) publica um carrossel às ~8h, ~12h30 e ~18h30: busca a foto no Pixabay, gera as artes (`automacao/instagram/modelo.html`) e publica pela API da Meta.
- Segredos do repositório: `IG_ACCESS_TOKEN` (app "Empresarial Direito Posts", portfólio "Empresarial Direito Insta") e `PIXABAY_API_KEY`.
- Para testar sem publicar ou ver a prévia do dia: aba **Actions → Instagram → Run workflow**.
- O branch `instagram` guarda fila, artes e histórico e não é publicado pela Netlify.

## Rodar no computador (opcional)

```
npm install
npm run dev
```
