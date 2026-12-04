<!-- AI-PROCESSED -->
# RCF-JCEM-OPERACAO-IA-001

Status: vigente; projeção operacional materializada na FT-033.

Escopo: modus operandi da IA específico deste produto, roteamento local e relação entre o RCF detalhado e o adaptador operacional `agents.local.md`.

## Autoridade e arquitetura

- `AGENTS.md` e a raiz canônica `.ia.rules/` governam o processamento. `RCF.md` e suas sub-RCFs governam produto, requisito, arquitetura e negócio. Esta sub-RCF especializa somente a operação necessária para aplicar corretamente esses contratos no JeanCarloEM Blog.
- O `agents.local.md` canônico DEVE residir na raiz do repositório e funcionar como adaptador local compacto. Ele NÃO PODE substituir, reinterpretar ou copiar extensamente este RCF, as sub-RCFs ou a Norma. [PENDENTE-CODIGO]
- A árvore predecessora `.agents/` NÃO PODE ser lida, atualizada nem usada como autoridade pela projeção nova. Sua existência histórica não autoriza reintrodução, sincronização bidirecional ou fallback. [PENDENTE-CODIGO]
- O adaptador local DEVE conter somente precedência, contexto estável do produto, gatilhos e links para as rotas autoritativas. Regra detalhada permanece em sua sub-RCF; resumo que possa divergir é proibido. [PENDENTE-CODIGO]
- Subarquivo operacional novo somente PODE existir quando medição comparativa demonstrar redução recorrente de contexto sem perda semântica. A modularização já existente em `RCFs/` DEVE ser reutilizada antes de criar outra fragmentação. [PENDENTE-CODIGO]

## Roteamento especializado

| Gatilho material | Rotas mínimas obrigatórias, após `AGENTS.md`, índice e papéis aplicáveis |
|---|---|
| alteração editorial comum | recurso canônico `.ia.rules/resources/editorial-authoring.md`, Skill local `.ia.rules/local/skills/editorial-accessibility-review/SKILL.md`, capacidade `WEB-EDITORIAL`, `RCFs/revisao-editorial-reverencial.md` quando houver revisão autoral/pré-publicação e demais sub-RCFs diretamente afetadas |
| síntese de conversa, bate-papo, gravação ou áudio transcrito, inclusive `bate-papo:` | recurso canônico `.ia.rules/resources/editorial-authoring.md`, `RCFs/bate-papo.md`, `RCFs/namespaces-editoriais.md` e publicação quando aplicável |
| citação, nota ou bibliografia | `RCFs/citacoes.md`, `RCFs/referencias-e-footnotes.md` e leitura acessível quando houver projeção falada |
| TTS, leitor de tela, idioma, pronúncia, tabela, imagem ou gráfico acessível | recurso canônico `.ia.rules/resources/spoken-normalization.md`, `RCFs/leitura-acessivel-e-tts.md` e contratos semânticos de origem citados por ela |
| PageSpeed, nova dependência ou asset client-side | `RCFs/desempenho-e-dependencias.md` e `RCFs/carregamento-progressivo.md` |
| geração ou adaptação de COVER, OG ou thumbnail | `RCFs/carregamento-progressivo.md` e Skill local `.ia.rules/local/skills/cover-image-prompt/SKILL.md` |
| 404, masthead, rodapé, navegação ou componente comum | `RCFs/componentes-compartilhados.md` |
| impressão ou PDF | `RCFs/impressao-ieee.md` e a sub-RCF semântica do conteúdo afetado |
| build, GitHub Pages ou publicação | `RCFs/publicacao.md` e o cenário operacional correspondente em `.ia.rules/` |
| revisão automatizada de artigo, pacote de revisão ou proposta portável | `RCFs/revisao-automatizada-por-ia.md`, recurso `editorial-authoring` e sub-RCFs disparadas pelos arquivos selecionados |
| busca, localização ou confirmação de fonte de Ellen G. White | `RCFs/verificacao-fontes-egw.md` e Skill local `.ia.rules/local/skills/egw-source-verification/SKILL.md` |
| falha contornável durante operação material | `RCFs/resiliencia-operacional.md`, além da rota original da operação |
| `/doe`, meio de doação, QR ou retorno de agradecimento | `RCFs/doacoes.md`, `RCFs/desempenho-e-dependencias.md`, `RCFs/carregamento-progressivo.md` e publicação quando aplicável |

Rotas são cumulativas quando uma tarefa cruza domínios; o adaptador NÃO PODE escolher apenas uma rota e omitir dependência material. [PENDENTE-CODIGO]

Os recursos canônicos `editorial-authoring` e `spoken-normalization` DEVEM governar, respectivamente, transformação autoral e preparação semântico-fonética antes de qualquer especialização local; o repositório NÃO PODE copiar, renomear, substituir ou congelar essas capacidades em norma paralela. [PENDENTE-CODIGO]

RCF, plugin, include, TypeScript e teste deste produto PODEM especializar apenas a materialização Web editorial, o HTML acessível, os modos de leitura, a integração com o sintetizador do navegador e os datasets/gráficos locais que não pertençam à Norma Operacional. [PENDENTE-CODIGO]

## Método por classe de trabalho

- Antes de editar, a IA DEVE inventariar fonte, configuração, implementação, testes, artefato renderizado e estado publicado pertinentes. Ausência aparente de capacidade NÃO autoriza mecanismo paralelo. [PENDENTE-CODIGO]
- Equalização de TO-DO DEVE preservar o item perene literal e desmarcado, criar FTs distintas para norma e implementação e concluir todas as normatizações antes do gate humano de código. [PENDENTE-CODIGO]
- Criação ou edição editorial DEVE preservar voz, texto, marcações autorais e referências; transformação semântica ou falada é camada adicional e rastreável, nunca reescrita invisível do original. [PENDENTE-CODIGO]
- Síntese de bate-papo DEVE distinguir fala, síntese e inferência, preservar nuances, divergências, identificadores de referência e disclaimers cumulativos. [PENDENTE-CODIGO]
- Edição de conteúdo humano e síntese conversacional são categorias distintas. A primeira preserva voz, pontuação e peculiaridades válidas; a segunda não imita estilo inexistente, mas preserva integralmente autoria intelectual e conteúdo documentado. Ambas aplicam o rigor acessível canônico sem infantilização nem redução de substância.
- Uma alternativa estilística para trecho autoral é exceção pontual: o original permanece comentado e inequivocamente identificado, a alternativa fica em região adjacente igualmente identificada e a saída declara que houve alteração de estilo. Substituição invisível, aplicação em massa ou promoção automática da alternativa são proibidas. [PENDENTE-CODIGO]
- Otimização DEVE avaliar continuamente o contrato PageSpeed por layout e amostras representativas, sem usar uma publicação isolada para degradar conteúdo editorial. [PENDENTE-CODIGO]
- Alteração visível DEVE validar o artefato renderizado nos estados aplicáveis. Alteração publicada só conclui quando o commit-fonte, o artefato servido e a evidência pública convergirem. [PENDENTE-CODIGO]
- Gate executado parcialmente, bloqueado ou externo inconclusivo DEVE permanecer declarado separadamente; resultado focado aprovado não equivale a aprovação global. [PENDENTE-CODIGO]

## Projeção e validação

- A FT-033 DEVE criar o adaptador a partir desta RCF somente após autorização expressa, comparar cobertura cláusula a cláusula e provar que cada gatilho alcança a rota correta. [PENDENTE-CODIGO]
- A primeira projeção NÃO DEVE criar subarquivo local: a tabela de roteamento acima e as sub-RCFs já modularizadas são suficientes até evidência contrária mensurável. [PENDENTE-CODIGO]
- Validação DEVE rejeitar regra de produto exclusiva no adaptador, cópia extensa, link inexistente, rota que omita contrato aplicável, referência à árvore predecessora como fallback e qualquer diferença de modalidade RFC 2119. [PENDENTE-CODIGO]
- Mudança posterior em uma rota DEVE atualizar esta RCF antes da projeção local e invalidar a aferição de cobertura anterior. [PENDENTE-CODIGO]
