# Curadoria diária do Instagram (@empresarial.direito)

Instruções para a tarefa agendada do Claude que monta, todo dia, a fila de 3 posts.
A publicação em si é feita pelo GitHub Actions (`.github/workflows/instagram.yml`) às ~8h, ~12h30 e ~18h30.

## Regra

- 3 posts por dia, sempre com notícias **de dias anteriores** já publicadas no site (`src/noticias/*.md` do branch `main`, campo `data` anterior a hoje).
- Curadoria mais rigorosa que a do site: só entra o que for de fato relevante e capaz de gerar engajamento.

## Critérios (a notícia precisa cumprir pelo menos dois)

1. Efeito prático para empresário, sócio, credor ou advogado (muda o que alguém faz amanhã).
2. Nome conhecido: empresa, marca, tribunal superior ou autoridade que o público reconhece.
3. Número forte: valor bilionário, prazo, alíquota, percentual.
4. Novidade ou virada: primeira decisão, mudança de entendimento, tema repetitivo afetado, prazo que vence.
5. Tensão ou debate: tema dividido, disputa entre partes conhecidas, algo que gera comentário.

**Fora:** andamento processual sem efeito (vista, adiamento), salvo se o valor ou o tema forem muito grandes; notícia técnica demais para quem não é da área; duas do mesmo tema no mesmo dia; notícia com mais de 3 dias; notícia que já foi ao Instagram (confira as filas anteriores em `fila/`).

Se os dias anteriores não tiverem 3 notícias nesse nível, busque uma notícia forte do dia anterior em fonte confiável, publique-a primeiro no site (mesmo formato de `src/noticias/`, commit no `main`) e use-a no post.

## Equilíbrio de temas

Confira as filas dos últimos 7 dias (21 posts) antes de escolher:

- **No mesmo dia:** três temas diferentes.
- **Pilares da casa:** Propriedade intelectual, Recuperação judicial e Societário devem aparecer pelo menos 2 vezes cada em 7 dias. Se um pilar estiver abaixo disso, dê preferência a ele entre as candidatas que passam nos critérios, sem nunca rebaixar o critério para encaixar um tema.
- **Teto:** nenhum tema mais de 6 vezes em 7 dias. Mundo corporativo no máximo 1 por dia.
- **Tribunais** é tema de passagem: quando a decisão for claramente de um assunto (marca, recuperação, tributo, sociedade), use o tema do assunto, não "Tribunais".
- **Variar o horário:** evite o mesmo tema no mesmo horário em dias seguidos.

## Ordem do dia

Horário 1 (~8h): a mais forte. Horário 2 (~12h30): a de maior efeito prático. Horário 3 (~18h30): a de mais debate.

## Formato da fila

Arquivo `fila/AAAA-MM-DD.json` (data de hoje, horário de Brasília) no branch `instagram`:

```json
{
  "data": "2026-12-06",
  "criado_em": "2026-12-06 06:45",
  "posts": [
    {
      "slot": 1,
      "noticia": "src/noticias/2026-12-04-stf-suspende-julgamento-exclusao-refis-parcelas.md",
      "manchete": "STF trava de novo julgamento de <em>R$ 80 bilhões</em> sobre o Refis",
      "tema": "Tributário",
      "fotos": ["tax documents calculator", "government building columns"],
      "estilo": "A",
      "legenda": "Texto da legenda, terminando em Fonte: <veículo>.",
      "hashtags": ["direitoempresarial", "stf", "refis"],
      "status": "pendente"
    }
  ]
}
```

- **manchete:** reescrita para o Instagram, não é o título do site. Até ~14 palavras, frase de jornal (fato concreto + consequência). Um termo-chave entre `<em>…</em>` (sai em verde-limão). Só `<em>` e `<br>` são aceitos.
- **tema:** um dos temas do site (Societário, Recuperação judicial, Propriedade intelectual, Tributário, Contratos, Mercado de capitais, Mundo corporativo, Tribunais).
- **fotos:** 2 ou 3 buscas **em inglês** para o Pixabay, da mais específica para a mais genérica, ligadas ao assunto concreto (setor, objeto, cenário). Sem clichê repetido (martelo de juiz todo dia). A automação descarta fotos com pessoas e fotos já usadas.
- **permitir_pessoas** (opcional, `true`): só se a foto precisar de pessoas e a notícia não for negativa.
- **estilo** e **legenda:** escolha, caso a caso, um dos dois modelos aprovados pelo Patrick (05/12/2026) e escreva com palavras próprias, sem copiar trechos da matéria. A legenda termina sempre com "Fonte: <veículo>." (o veículo da notícia original).
  - **A · Direto ao ponto** (notícias de efeito prático, decisões, números): 1ª linha = gancho (a pergunta ou o fato da manchete); depois 2 frases sobre o que aconteceu; depois um parágrafo começando com "Na prática:" dizendo o que muda e para quem; por fim "Fonte: <veículo>."
  - **B · Conversa** (temas que dividem opiniões, bom para o horário das 18h30): 1ª linha = pergunta curta e direta; depois 2 frases sobre o que aconteceu; depois uma pergunta ao público convidando a comentar (ex.: "E você, …? Conta aqui nos comentários."); por fim "Fonte: <veículo>."
  - Exemplo A: "Os 40 salários-mínimos protegidos da penhora valem também para empresas?\n\nA Corte Especial do STJ vai decidir se a proteção do art. 833, X, do CPC alcança pessoas jurídicas (Tema 1.484). Enquanto isso, ficam suspensos os recursos sobre o assunto.\n\nNa prática: a decisão afeta credores e empresas que discutem a penhora de capital de giro.\n\nFonte: Migalhas."
  - Exemplo B: "Empresa também tem dinheiro impenhorável?\n\nO STJ vai responder. A Corte Especial afetou o Tema 1.484 para definir se o limite de 40 salários-mínimos do art. 833, X, do CPC protege pessoas jurídicas, e os recursos sobre o tema ficam parados até lá.\n\nE você, acha que a proteção deveria valer para empresas? Conta aqui nos comentários.\n\nFonte: Migalhas."
  - **Não escreva** o link do site, o crédito da foto nem as hashtags dentro de "legenda": a automação acrescenta, nesta ordem, "Leia mais no site da Empresarial Direito: link na bio.", "Foto: <autor> / Pixabay" e as hashtags.
- **hashtags:** 3 a 5, sem o "#", em minúsculas e sem acentos, ligadas ao tema (sempre incluir "direitoempresarial").
- **status:** sempre `"pendente"` ao criar. A automação muda para `gerado`, `publicado` ou `erro`.

## Regras das artes (já embutidas no modelo)

1080×1350, margem de segurança de 112 px, Hanken Grotesk (800/700/600), logo oficial, sem fotos dos veículos de origem e sem imagens geradas por IA.
