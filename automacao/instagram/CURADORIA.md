# Curadoria diária do Instagram (@empresarial.direito)

Instruções para as tarefas agendadas do Claude que montam e revisam a fila: 3 posts de notícia por dia útil e o resumo da semana no sábado.
A publicação em si é feita pelo GitHub Actions (`.github/workflows/instagram.yml`): ~8h, ~12h30 e ~18h30 de segunda a sexta; ~9h30 no sábado. O disparo real é às 7h53, 12h23, 18h23 e 9h23 (sábado), e pode atrasar alguns minutos.

## Regra

- **Segunda a sexta:** 3 posts por dia, com notícias já publicadas no site (`src/noticias/*.md` do branch `main`).
- **Sábado:** um só post, o **resumo da semana** (ver a seção própria abaixo). **Domingo não tem post.** Total: 16 posts por semana (decisões do Patrick, 05/12/2026).
- Curadoria mais rigorosa que a do site: só entra o que for de fato relevante e capaz de gerar engajamento.

## Janela de tempo (decidida pelo Patrick em 05/12/2026)

- **Horário 1 (~8h):** notícia de **ontem** (campo `data` do dia anterior). É o "o que você precisa saber hoje", com o fato já assentado.
- **Horários 2 (~12h30) e 3 (~18h30):** notícia de **ontem ou de hoje**. Na montagem da manhã (6h41) entram notícias de ontem; nas revisões (11h33 e 17h33) o post pode ser trocado por uma notícia **do próprio dia** que seja claramente mais forte.
- **Idade máxima:** 2 dias. Exceções: na segunda-feira vale notícia de sexta, sábado ou domingo (o horário 1 de segunda pega a mais forte do fim de semana ou de sexta); caso ainda em andamento (julgamento que continua, negociação em curso) pode ter mais de 2 dias se houver fato novo.

## Revisões do dia (11h33 e 17h33)

- A revisão das 11h33 só mexe no horário 2; a das 17h33, só no horário 3.
- Prazo: conte a partir do disparo real (12h23 e 18h23). Se faltarem menos de 30 minutos, não mexa. Uma troca completa (leitura, notícia nova no site com conferência, build, fila e prancha de fotos) leva uns 40 minutos.
- Só troque se o post ainda estiver com `"status": "pendente"`. Se estiver `gerado`, `publicado` ou `erro`, não mexa.
- Só troque se houver notícia **do próprio dia** claramente mais forte que a prevista (mais critérios cumpridos, maior alcance, fato que todo mundo vai comentar). Na dúvida, mantenha o post previsto: trocar é exceção.
- **Post previsto com fonte fraca:** se a notícia prevista estiver fora da "Regra de fonte" (link de agregador ou site regional, sem confirmação em fonte confiável), ela não cumpre os critérios, e qualquer notícia do próprio dia que passe neles é mais forte. Troque.
- Mantenha o perfil do horário (ver "Ordem do dia"): no horário 2, efeito prático; no horário 3, debate, de preferência com a legenda B.
- O post novo passa pela "Conferência dos posts" antes do push; se não passar ou não terminar a tempo, fica o post previsto.
- A notícia nova precisa estar no site. Se ainda não estiver, publique-a primeiro conforme "Notícia nova no site" (com a conferência independente) e só depois use no post. Se ela não passar na conferência, não troque.
- Respeite as mesmas regras de critérios, equilíbrio de temas, manchete, legenda e fotos. Ao trocar, acrescente `"revisado_em": "AAAA-MM-DD HH:mm"` e `"substituiu": "<arquivo da notícia anterior>"` no post, e mantenha `"status": "pendente"`.

## Critérios (a notícia precisa cumprir pelo menos dois)

1. Efeito prático para empresário, sócio, credor ou advogado (muda o que alguém faz amanhã).
2. Nome conhecido: empresa, marca, tribunal superior ou autoridade que o público reconhece.
3. Número forte: valor bilionário, prazo, alíquota, percentual.
4. Novidade ou virada: primeira decisão, mudança de entendimento, tema repetitivo afetado, prazo que vence.
5. Tensão ou debate: tema dividido, disputa entre partes conhecidas, algo que gera comentário.

**Fora:** andamento processual sem efeito (vista, adiamento), salvo se o valor ou o tema forem muito grandes; notícia técnica demais para quem não é da área; duas do mesmo tema no mesmo dia; notícia fora da janela de tempo acima; notícia que já foi ao Instagram (confira as filas anteriores em `fila/`); notícia do site fora da "Regra de fonte" abaixo (confira o campo `link` de cada candidata, inclusive das que já estão no site).

Se a janela não tiver 3 notícias nesse nível, busque uma notícia forte do dia anterior em fonte confiável, publique-a primeiro no site conforme "Notícia nova no site" e use-a no post. Se ainda assim não houver 3 boas, grave só as que houver: qualidade acima de volume.

## Fontes (regras do Patrick, 09/12/2026)

**Fontes confiáveis** (as mesmas da tarefa de notícias do site): Valor Econômico e Pipeline, JOTA, Migalhas, ConJur, notícias do STJ, STF, TST, TJSP, CARF, CVM, CADE, Banco Central, ANPD e INPI, Agência Senado e Agência Câmara, Planalto, Brazil Journal, NeoFeed, InfoMoney, Exame, Forbes Brasil, Bloomberg Línea, CNN Brasil, Times Brasil, Money Times, InvestNews, AgFeed, Estadão, Folha, O Globo, Agência Brasil, Reuters.

**Regra de fonte:** o link da notícia (e o "Fonte:" da legenda) deve ser a fonte primária (tribunal, órgão, Congresso, comunicado ou fato relevante da própria empresa) ou um veículo da lista acima. Agregadores, republicadores e sites regionais (por exemplo Atlas Público, Sitecontabil, WSCOM, SpaceMoney, Gazeta Mercantil, Diário do Grande ABC, A Crítica de Campo Grande) não entram quando o mesmo fato estiver numa fonte melhor. Se o fato só aparecer numa fonte fraca, a notícia só vale se outra fonte confiável, lida na mesma execução, confirmar o fato principal; caso contrário, fica fora. Ex.: em 09/12/2026, a decisão do STF sobre a Rio+ Saneamento só aparecia no Atlas Público (o DJe do STF não abre daqui), e o post das 18h30 foi trocado.

## Notícia nova no site (montagem ou revisão)

Quando uma tarefa do Instagram precisar incluir notícia em `src/noticias/`, valem as mesmas regras da tarefa de notícias do site (Patrick, 09/12/2026):

- Mesmo formato dos outros arquivos (titulo, data, tema, veiculo, link, imagem e credito_imagem vazios, resumo), com o tema da lista de 17 temas abaixo.
- Título e resumo com palavras próprias. Cada frase sustentada pela matéria do link, sem interpretação, lição, recomendação ou previsão que a fonte não faça; atribua cada declaração a quem de fato a fez e não exagere o estágio do fato.
- **Conferência independente (obrigatória):** antes do commit, um verificador que não viu a redação (Agent tool, subagent_type "general-purpose") busca e lê a matéria e confere link, data, hora, nomes, números e resultado, respondendo OK, CORRIGIR ou RETIRAR. Aplique as correções; se vier RETIRAR, ou se o fato principal não puder ser confirmado, a notícia não entra e não vai ao post.
- `npm ci` e `npm run build` sem erro; commit só com esse arquivo no `main` ("Notícias: inclusão para o Instagram de DD/MM/AAAA" + linhas de atribuição) e push.

## Conferência dos posts (obrigatória, Patrick, 09/12/2026)

Nenhum post vai para a fila sem passar por um verificador independente, como as notícias do site. Vale para a montagem (6h41), para as revisões (11h33 e 17h33) e para o resumo de sábado (7h41).

- **Quando:** depois de escrever o texto e antes do push da fila (na montagem, antes do primeiro push, que dispara as pranchas de fotos).
- **Como:** Agent tool, subagent_type "general-purpose", que não viu a redação. Passe só, para cada post: o caminho da notícia no site (`src/noticias/...`), o título e o veículo dela, a manchete (sem as tags) e a legenda; no resumo, a manchete e o resumo de cada item e a legenda. Instruções ao verificador: buscar cada matéria com WebSearch (título e veículo) e lê-la pelo link que aparecer nos resultados (Valor, Pipeline, STF e TST não abrem: conferir em outra fonte confiável dos resultados); conferir cada fato, nome, número, valor, data, órgão e resultado da manchete e da legenda; apontar estágio exagerado (pedido ≠ decisão, voto ≠ tese fixada), declaração atribuída a quem não a fez, relação de causa que a fonte não faz, frase sem base na matéria e, no "Na prática:", lição, recomendação ou previsão; conferir se o "Fonte:" é o veículo da notícia; responder por post OK, CORRIGIR (com o texto corrigido) ou RETIRAR, sem editar nada. Se não conseguir confirmar o fato principal em nenhuma fonte, RETIRAR.
- **Depois:** aplique as correções. Post marcado RETIRAR sai: na montagem, troque por outra candidata que passe nos critérios e confira de novo, se houver tempo; senão, grave a fila com menos posts. No resumo, troque o item ou use menos itens (mínimo 3). Na revisão, mantenha o post previsto.
- **Prazo:** montagem, fila conferida e gravada até 7h25 (as fotos precisam estar escolhidas antes das 7h53); resumo, até 8h40; revisão, até 30 minutos antes do disparo (12h23 e 18h23). Post cuja conferência não terminar a tempo não entra; na revisão, fica o previsto.
- **Aviso ao Patrick:** diga, em uma linha, quantos posts a conferência corrigiu ou retirou.

## Leitura das matérias (regra de 08/12/2026)

Antes de escrever um post (ou um item do resumo de sábado), leia a matéria original. Nas execuções agendadas, a leitura (WebFetch) só é liberada para endereços que apareceram num resultado de busca: o link copiado do arquivo da notícia em `src/noticias/` pede uma aprovação que ninguém está lá para dar, e a leitura falha.

1. Para cada notícia, faça primeiro uma WebSearch ("standard") com o título e o veículo (se ajudar, com allowed_domains no domínio do veículo).
2. Leia a matéria pelo link como ele aparecer nos resultados da busca.
3. Valor Econômico, Pipeline, STF (portal, notícias e DJe) e TST não abrem daqui: para esses, leia a mesma notícia em outra fonte confiável dos resultados.
4. Se ela não aparecer na busca ou não abrir, confira os fatos em outra fonte confiável dos resultados e diga ao Patrick, na mensagem final, quais notícias não foram lidas na fonte original. Na montagem, se nenhuma fonte abrir, escreva o post só com o que está no arquivo do site, sem acrescentar números, nomes ou detalhes. Nas revisões do dia, se não der para conferir a notícia nova, não troque o post.

## Equilíbrio de temas

Confira as filas dos últimos 7 dias (15 posts de notícia, mais o resumo de sábado) antes de escolher:

- **No mesmo dia:** três temas diferentes.
- **Pilares da casa:** Propriedade intelectual, Recuperação judicial e falência e Societário devem aparecer pelo menos 2 vezes cada em 7 dias. Se um pilar estiver abaixo disso, dê preferência a ele entre as candidatas que passam nos critérios, sem nunca rebaixar o critério para encaixar um tema.
- **Teto:** nenhum tema mais de 6 vezes em 7 dias. Mundo corporativo no máximo 1 por dia.
- **Tribunais** (o Patrick gosta deste tema): use quando a notícia gira em torno da decisão ou da pauta de um tribunal específico ("STJ vai decidir…", "STF pacifica entendimento sobre…"). Quando o tribunal é só o cenário e o foco é o assunto (uma marca, um plano de recuperação, um tributo), use o tema do assunto. Notícias processuais que não giram em torno de um tribunal específico vão para "Processo".
- **Variedade de áreas:** além dos pilares, procure trazer ao longo da semana as áreas correlatas (Concorrência, Bancário e crédito, Tecnologia e dados, Compliance, Regulatório, Agronegócio, Startups), sem forçar notícia fraca.
- **Variar o horário:** evite o mesmo tema no mesmo horário em dias seguidos.

## Ordem do dia

Horário 1 (~8h): a mais forte de ontem. Horário 2 (~12h30): a de maior efeito prático. Horário 3 (~18h30): a de mais debate (de preferência com a legenda B).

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
  - **Verbos neutros** (Patrick, 11/12/2026): para aumento ou queda de valores, custas, tributos, prazos e números, use verbos neutros como "aumenta", "eleva", "reduz" ou "corta", e não verbos que reforcem a intensidade, como "multiplica", "dispara", "explode" ou "despenca". Ex.: "OAB vai ao STF contra lei que aumenta custas na Justiça Federal e no STJ" (e não "multiplica").
- **tema:** o mesmo tema da notícia no site, um destes 17: Societário; Recuperação judicial e falência; Propriedade intelectual; Tributário; Contratos e arbitragem; Mercado de capitais; Concorrência; Bancário e crédito; Tecnologia e dados; Startups e investimentos; Trabalhista; Compliance e anticorrupção; Regulatório; Agronegócio; Processo; Tribunais; Mundo corporativo.
- **fotos:** 2 ou 3 buscas **em inglês** para o Pixabay, da mais específica para a mais genérica, ligadas ao assunto concreto (setor, objeto, cenário). Sem clichê repetido (martelo de juiz todo dia). Depois, escolha a foto pela prancha de candidatas (ver "Curadoria das fotos") e grave em `foto_fixa`. Sem `foto_fixa`, a automação usa a primeira candidata automática, como reserva.
- **permitir_pessoas** (opcional, `true`): só se a foto precisar de pessoas e a notícia não for negativa.
- **estilo** e **legenda:** escolha, caso a caso, um dos dois modelos aprovados pelo Patrick (05/12/2026) e escreva com palavras próprias, sem copiar trechos da matéria. A legenda termina sempre com "Fonte: <veículo>." (o veículo da notícia original).
  - **A · Direto ao ponto** (notícias de efeito prático, decisões, números): 1ª linha = gancho (a pergunta ou o fato da manchete); depois 2 frases sobre o que aconteceu; depois um parágrafo começando com "Na prática:" dizendo o que muda e para quem; por fim "Fonte: <veículo>."
  - **Regra do "Na prática:"** (Patrick, 09/12/2026): só consequências concretas que a própria matéria aponta ou que decorrem diretamente do fato, como prazo, quem é afetado, o que passa a valer, o que fica suspenso, o próximo passo e quem decide. Não escreva lição, recomendação, previsão ou leitura própria que a fonte não faça: nada de "o caso mostra…", "o caso reforça…", "as empresas devem…", "ficam mais expostos…". Se a matéria não trouxer uma consequência concreta, use o modelo B ou feche o "Na prática:" com o próximo passo do caso.
  - **Exatidão em toda a legenda:** cada frase precisa estar sustentada pela matéria lida; não exagere o estágio do fato (pedido não é decisão, voto do relator não é tese fixada, pedido de registro não é oferta lançada), atribua cada declaração a quem de fato a fez e não crie relação de causa entre fatos que a fonte não liga.
  - **B · Conversa** (temas que dividem opiniões, bom para o horário das 18h30): 1ª linha = pergunta curta e direta; depois 2 frases sobre o que aconteceu; depois uma pergunta ao público convidando a comentar (ex.: "E você, …? Conta aqui nos comentários."); por fim "Fonte: <veículo>."
  - Exemplo A: "Os 40 salários-mínimos protegidos da penhora valem também para empresas?\n\nA Corte Especial do STJ vai decidir se a proteção do art. 833, X, do CPC alcança pessoas jurídicas (Tema 1.484). Enquanto isso, ficam suspensos os recursos sobre o assunto.\n\nNa prática: até o julgamento do mérito, ficam suspensos os processos sobre o tema que já tenham recurso especial ou agravo, além dos que tramitam no STJ.\n\nFonte: Migalhas."
  - Exemplo B: "Empresa também tem dinheiro impenhorável?\n\nO STJ vai responder. A Corte Especial afetou o Tema 1.484 para definir se o limite de 40 salários-mínimos do art. 833, X, do CPC protege pessoas jurídicas, e os recursos sobre o tema ficam parados até lá.\n\nE você, acha que a proteção deveria valer para empresas? Conta aqui nos comentários.\n\nFonte: Migalhas."
  - **Não escreva** o link do site, o crédito da foto nem as hashtags dentro de "legenda": a automação acrescenta, nesta ordem, "🔗 Leia mais no site da Empresarial Direito: link na bio." e as hashtags. A legenda não leva crédito da foto.
- **hashtags:** 3 a 5, sem o "#", em minúsculas e sem acentos, ligadas ao tema (sempre incluir "direitoempresarial").
- **status:** sempre `"pendente"` ao criar. A automação muda para `gerado`, `publicado` ou `erro`.

## Curadoria das fotos (padrão de qualidade pedido pelo Patrick, 05/12/2026)

A foto não é escolhida às cegas. O fluxo é:

1. Você grava a fila com 2 ou 3 buscas por post em `fotos` (em inglês, da mais específica para a mais genérica).
2. O push da fila dispara o GitHub Actions "Instagram - fotos candidatas", que em 2 a 4 minutos grava no branch `instagram`, para cada post sem foto escolhida, `candidatos/AAAA-MM-DD-N.jpg` (prancha com até 9 capas prontas, numeradas, já com a manchete e o véu) e `candidatos/AAAA-MM-DD-N.json` (dados de cada opção). As candidatas já vêm filtradas: fotografia real, alta resolução, seleção dos editores do Pixabay primeiro, sem pessoas, sem ilustração/IA/brinquedos, sem fotos já usadas.
3. Baixe a prancha (git pull do branch `instagram`, ou https://raw.githubusercontent.com/EMPRESARIAL-2026/empresarialdireito-site/instagram/candidatos/AAAA-MM-DD-N.jpg) e **olhe a imagem** (ferramenta Read). Escolha a melhor e grave no post `"foto_fixa"` com `id`, `autor`, `pagina`, `url` e `busca` copiados da candidata escolhida no JSON. Faça commit e push da fila.
4. Se nenhuma servir, troque as buscas em `fotos` e faça push de novo: uma nova prancha é gerada. No máximo duas rodadas; se ainda assim nada servir, escolha a menos ruim e avise o Patrick.

**Padrão da casa — a foto escolhida precisa:**

- ser fotografia profissional, nítida, bem iluminada e bem composta;
- ter ligação concreta com o assunto (o setor, o objeto, o lugar), e não só com "Direito" em geral;
- ser sóbria e elegante: arquitetura, objetos, cenários de negócio, paisagens do setor, detalhes;
- funcionar com a capa: a metade de cima é a que aparece, então o ponto de interesse deve estar no alto ou no centro; evite fotos chapadas, sem contraste ou quase vazias;
- conversar com a paleta azul-marinho (tons frios, neutros ou terrosos funcionam melhor que cores berrantes).

**Lugar certo (pedido do Patrick, 05/12/2026):** a foto não pode mostrar um lugar identificável diferente do lugar da notícia. Notícia sobre STJ, STF, TJSP, CARF, CVM, B3, Congresso, Receita ou outra instituição brasileira não leva foto de tribunal, palácio, parlamento ou bolsa de outro país (ex.: Palácio da Justiça de Bruxelas, tribunal alemão, Partenon), porque o leitor entende que é a instituição da notícia. Nesses casos:

1. primeiro tente a própria instituição ou cidade, com buscas como "brasilia supreme court", "supremo tribunal federal", "brasilia congress", "esplanada dos ministerios", "sao paulo stock exchange", "avenida paulista" — e confira nas tags e na página da foto que é mesmo o lugar certo;
2. se não houver foto boa do lugar certo, use imagem **não identificável**: detalhes de arquitetura sem marco reconhecível, colunas em close, documentos, livros, objetos ou cenários genéricos do assunto.

Teste de 05/12/2026: o Pixabay praticamente não tem fotos do STJ nem do STF. As buscas por Brasília trazem outros prédios identificáveis (Itamaraty, Estádio Mané Garrincha, Ponte JK, UnB), que confundiriam o leitor. Por isso, para tribunais brasileiros, vá direto às imagens não identificáveis (livros de Direito, documentos, detalhes de madeira de tribunal, colunas em close). Foto do Congresso Nacional existe e serve, mas só para notícia do Congresso.

**Foto pelo aspecto concreto da notícia (orientação do Patrick, 05/12/2026):** quando o lugar não rende foto boa, ilustre outro elemento concreto da notícia: o objeto (dinheiro, conta bancária, cofre, contrato, produto, fábrica, lavoura, navio), o valor em jogo, o setor da empresa. Ex.: na notícia do STJ sobre os 40 salários-mínimos impenhoráveis, notas de real (o dinheiro protegido) funcionam melhor que qualquer prédio. Gosto do Patrick (05/12/2026, na prancha de notas de real ele escolheu o detalhe em close de uma nota de 100, em tons de azul, e não as notas espalhadas): prefira o **detalhe discreto e com textura**, em close, com cores que conversem com o azul-marinho, ao retrato literal e óbvio do assunto (pilha de dinheiro, notas espalhadas). Elegância vale mais que obviedade. **Mas o objeto tem de ser reconhecível na capa, no tamanho do feed** (lição de 08/12/2026: um close extremo da casca de uma baguete, sob o véu, virou só textura marrom, e o Patrick não entendeu o que era). Antes de escolher, olhe a capa pequena na prancha e pergunte: dá para dizer o que é em um segundo? **Recuse também foto de catálogo ou de estúdio**: objetos enfileirados ou soltos sobre um fundo liso, de qualquer cor (lição de 14/12/2026: ampulhetas de vitrine sobre fundo liso viraram, sob o véu, objetos flutuando num azul chapado, e o Patrick achou o fundo muito ruim). A foto precisa de ambiente real, com profundidade: mesa, prateleira, parede, luz natural, fundo desfocado. Fundo escuro com um único objeto bem iluminado pode funcionar; vários objetos soltos em fundo liso, não. A automação só consegue descartar sozinha as de fundo branco puro; as de fundo colorido você tem de recusar olhando a prancha. Se não der, escolha um close menos fechado em que a forma do objeto apareça (ali, o pão inteiro sobre a mesa). Monte as 2 ou 3 buscas misturando ângulos (o objeto, o setor, um detalhe), porque a prancha divide as 9 vagas entre elas.

Sempre leia as tags de cada candidata no .json (elas aparecem também embaixo de cada capa na prancha): nome de cidade, país ou monumento estrangeiro nas tags é sinal de lugar identificável. Notícia sobre empresa estrangeira ou fato no exterior pode, claro, usar foto do lugar certo daquele país.

**Recuse sempre:** pessoas (rostos, mãos em destaque, crianças), bonecos e figuras engraçadas, montagens, ilustrações e imagens de IA, texto legível em outra língua ou logotipos e marcas, clichês repetidos (martelo de juiz, balança, aperto de mãos), fotos que sugiram ligação com a empresa ou pessoa da notícia, imagens negativas ou sensacionalistas (algemas, polícia) em notícia sobre empresa real, e fotos parecidas com as dos últimos 7 dias.

## Resumo da semana (sábado, ~9h30)

Aprovado pelo Patrick em 05/12/2026. Carrossel de 7 telas no modelo `resumo.html`: capa com foto ("Notícias que marcaram a semana", subtítulo "A seleção da Empresarial Direito", período embaixo), uma tela por notícia (número grande em limão, sempre do mesmo tamanho e na mesma altura, no alto; tema, manchete e resumo de 1 a 2 frases apoiados embaixo; fonte na altura do logo; ao fundo, bem discreta e escurecida, a foto do post original da notícia no Instagram) e a chamada final "Todo sábado · O resumo da semana na @empresarial.direito", com "Detalhes de cada notícia" e a caixa do site, sobre a foto da capa bem discreta.

- **Quando:** a tarefa de sábado (7h41) monta a fila `fila/AAAA-MM-DD.json` do próprio sábado com **um** post, `"slot": 1`, `"tipo": "resumo"`. O GitHub publica às 9h23.
- **Quais notícias:** as **5** mais importantes publicadas no site de segunda a sexta da semana (podem já ter ido ao Instagram; o resumo é justamente a retomada do que marcou). Use os mesmos critérios da curadoria diária, com peso maior para "efeito prático" e "novidade ou virada". Temas variados: no máximo 2 do mesmo tema, e pelo menos um pilar da casa (Propriedade intelectual, Recuperação judicial e falência ou Societário) se houver notícia boa. Ordem: da mais importante para a menos importante.
- **Foto de cada tela:** em cada item, grave `"foto_id"` com o ID do Pixabay da foto usada no post original da notícia (campo `foto.id` do post publicado, na fila do dia em que ela saiu). Dê preferência às notícias que foram ao Instagram durante a semana. Se uma notícia escolhida não foi ao Instagram, a tela dela sai sem foto, só com o fundo azul.
- **Não diga "as mais lidas"**: o site ainda não mede visitas. O subtítulo é "A seleção da Empresarial Direito" (fixo no modelo).
- **Textos:** confira cada fato na notícia do site e, se preciso, na fonte original. Manchetes, resumos e legenda passam pela "Conferência dos posts" antes do push, e valem as regras de exatidão (estágio do fato, atribuição, sem interpretação que a fonte não faça) e a "Regra de fonte". Manchete reescrita para o Instagram, até ~14 palavras, um termo-chave em `<em>`. Resumo com 1 ou 2 frases curtas (até ~180 caracteres) dizendo o que importa. Se o texto não couber, a automação recusa a arte e avisa qual notícia encurtar.
- **Foto da capa:** mesmo fluxo da prancha de candidatas. Buscas que remetam a notícia, imprensa ou semana de trabalho (ex.: "newspaper", "newspapers stack", "folders archive", "fountain pen", "law books"), variando a cada semana e nunca repetindo foto já usada. Prefira jornais e papéis em close, com textura, sem manchete ou nome de jornal legível.
- **Legenda:** 1ª linha "Resumo da semana: as notícias que marcaram o Direito Empresarial de DD/MM a DD/MM."; depois uma linha por notícia, numerada ("1. …"), com a manchete em texto simples; depois "Qual delas mais impacta o seu trabalho? Conta aqui nos comentários."; por fim "Fontes: <veículos, separados por vírgula>." A automação acrescenta o link na bio e as hashtags (3 a 5, sempre com "direitoempresarial" e "resumodasemana").

```json
{
  "data": "2026-12-12",
  "criado_em": "2026-12-12 07:45",
  "posts": [
    {
      "slot": 1,
      "tipo": "resumo",
      "periodo": "07/12 a 11/12",
      "itens": [
        { "noticia": "src/noticias/2026-12-08-....md", "tema": "Tribunais",
          "manchete": "STJ vai decidir se os 40 salários-mínimos impenhoráveis valem para <em>empresas</em>",
          "resumo": "Recursos sobre o tema ficam suspensos até o julgamento. Interessa a credores e a empresas.",
          "fonte": "Migalhas", "foto_id": 4781577 }
      ],
      "fotos": ["newspapers stack", "folders archive"],
      "legenda": "Resumo da semana: ...\n\n1. ...\n\nQual delas mais impacta o seu trabalho? Conta aqui nos comentários.\n\nFontes: Migalhas, ConJur.",
      "hashtags": ["direitoempresarial", "resumodasemana"],
      "status": "pendente"
    }
  ]
}
```

## Regras das artes (já embutidas no modelo)

1080×1350, margem de segurança de 112 px, Hanken Grotesk (800/700/600), logo oficial, sem fotos dos veículos de origem e sem imagens geradas por IA.
