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
      "legenda": "Texto da legenda…",
      "status": "pendente"
    }
  ]
}
```

- **manchete:** reescrita para o Instagram, não é o título do site. Até ~14 palavras, frase de jornal (fato concreto + consequência). Um termo-chave entre `<em>…</em>` (sai em verde-limão). Só `<em>` e `<br>` são aceitos.
- **tema:** um dos temas do site (Societário, Recuperação judicial, Propriedade intelectual, Tributário, Contratos, Mercado de capitais, Mundo corporativo, Tribunais).
- **fotos:** 2 ou 3 buscas **em inglês** para o Pixabay, da mais específica para a mais genérica, ligadas ao assunto concreto (setor, objeto, cenário). Sem clichê repetido (martelo de juiz todo dia). A automação descarta fotos com pessoas e fotos já usadas.
- **permitir_pessoas** (opcional, `true`): só se a foto precisar de pessoas e a notícia não for negativa.
- **legenda:** gancho na primeira linha; 2 ou 3 frases com palavras próprias sobre o que aconteceu e o que muda na prática; "Fonte: <veículo>."; "Leia mais em empresarialdireito.com.br"; 3 a 5 hashtags. Sem copiar trechos da matéria. O crédito da foto é acrescentado pela automação.
- **status:** sempre `"pendente"` ao criar. A automação muda para `gerado`, `publicado` ou `erro`.

## Regras das artes (já embutidas no modelo)

1080×1350, margem de segurança de 112 px, Hanken Grotesk (800/700/600), logo oficial, sem fotos dos veículos de origem e sem imagens geradas por IA.
