# Continuação direta e integração Git — 2026-12-07

Fonte: mensagem humana neste chat, repositório `D:\trampo\jeancarloem.com.blog`.

> Continue sem utilizar o localworker. Garanta árvore git limpa, commits e push.

Autorizada execução direta, commits e push; nenhuma nova delegação local. Escopo imediato: incorporar evidência já revisada de FT-117, revisar/preservar alterações herdadas, validar a correção pendente do formatador e integrar Git. Não representa aceite humano fictício das FTs nem resolução da ocupação parcial 50%/60%, condição comercial ou revisão jurídica.

Base: HEAD `0bf9bb57fe`, oito commits à frente de `origin/dev`; dez arquivos-fonte modificados, uma imagem de evidência não rastreada e saída gerada `_site`. Índice de recusas ausente: acervo vazio. A governança instalada evoluiu para v0.1.15-rc2 desde o diagnóstico anterior; a validação atual deve distinguir essa base do gate antigo.

Preservação: manter fontes e registros herdados em commits próprios; antes de restaurar/retirar saídas de `_site`, guardar cópia verificável no cache local ignorado. Não versionar build como fonte, não executar `reset --hard` ou limpeza global. Push normal de `dev`, sem força, após conferência do remoto e validações. Demais pendências permanecem no estado canônico.

## Verificações e integração

- `npm run check`: aprovado integralmente. A primeira execução passou TypeScript e parou ao iniciar Ruby com Windows `0xC0000022`; a execução autorizada fora do sandbox passou. Logs em `.ia.rules/cache/continuacao-direta-20261207/check*.log`.
- `npm run build:prod -- --destination .ia.rules/cache/continuacao-direta-20261207/site --strict_front_matter`: aprovado, sem substituir `_site`.
- Formatador: teste real com Prettier 3.7.4 instalado, cinco casos positivos em LF/CRLF e idempotência, quatro negativos. A versão anterior falhou por inserir linha vazia entre título e IAL dentro de citação; versão corrigida passou. A primeira tentativa do controle histórico não iniciou por formato de módulo; repetida como `.mts`, comprovou a falha esperada. Fixtures versionadas em `scripts/test_prettier_kramdown_ial.ts`.
- Rastreabilidade: duas entradas herdadas aditivas, sentenças preservadas e commits/artefatos causais conferidos; commit `67a7012f0c`. Não comprova implementação das pendências materiais restantes.
- Históricos herdados: adições preservadas, sem retirar linhas anteriores; commit `694184ab59`. Correção do formatador: `e4ee4e9ff4`. A referência visual recebida foi preservada, sem alteração.
- `_site`: 59 arquivos rastreados restaurados e 81 cópias geradas não rastreadas retiradas após backup e comparação SHA-256. Quatro arquivos tinham aliases hardlink somente dentro desta raiz; a desvinculação precedeu a restauração para preservar os aliases. Manifestos, originais e cópias finais em `.ia.rules/cache/continuacao-direta-20261207/`; cache continua ignorado.
- `agent:rcf`: payload `RCF_DEGRADED`, com 588 entradas e 529 linhas materiais, embora envelope registre saída 0. Não aprovado; ver `../contexts/FT-117/gate-rcf-U13.md`. FTs dependentes não recebem conclusão fictícia.
- Novo carregador de governança: `--load` falhou por atribuição ausente no descritor 3. Diagnóstico confirmou que depende do anfitrião; nenhum descritor/hook foi fabricado ou instalado. A especialização permanece suspensa; execução direta segue a autorização humana e as normas comuns.

Remoto `origin/dev` obtido por fetch, ancestral de HEAD, sem divergência no momento da conferência. O fechamento Git exige staging vazio, árvore limpa, push normal e igualdade entre HEAD e o hash remoto; não equivale a deploy ou aceite humano das FTs. Uber permanece em elaboração com composição, segundo material, geometria, ocupação 50%/60% e revisão jurídica pendentes.
