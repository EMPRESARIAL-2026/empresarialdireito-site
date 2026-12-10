# Inventário do acervo do Instagram (@empresarial.direito)

Branch só de dados. Cada push neste branch roda o workflow "Inventário do Instagram", que:

1. lista todos os posts da conta pela API da Meta (legenda, data, tipo, link, curtidas, comentários);
2. tenta buscar as métricas de cada post (alcance, salvamentos, compartilhamentos, interações);
3. baixa as telas de cada post em tamanho reduzido (para leitura do conteúdo);
4. grava tudo em `dados/` e `imagens/` neste mesmo branch.

Nada aqui publica no Instagram nem no site.
