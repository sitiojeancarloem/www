# FT-117 — gate RCF: diagnóstico U13

Estado: impedimento registrado; candidato a lacuna oficial, sem aprovação global ou exceção local.

- Fonte: jobs 08945ab7, 0ec9652e, 0eb44e0e e 505ed4f0; artefatos em .ia.rules/cache/FT-117/trace-U12A/ e rcf-update-check-U13A/B/.
- Rastreabilidade: zero cláusulas sem mapa; 88 pendências materiais, incluindo 26 novas, preservadas no commit 4f33e414d0bc1cc7ff2e4ea087910a308315e9dd. Registro formal não comprova implementação.
- Gate instalado: agent:rcf devolve RCF_DEGRADED quando faltam os títulos ## 13. e ## 20.; RCF.md é um índice modular. Saída 0 não aprova o requisito semântico.
- Consulta oficial executada: upstream jcempro/agents.md, release v0.1.14-rc5, plano informa somente update: package.json. O runtime da release sai com código 2, propagado como erro 1 pelo bootstrap. A captura direta preservou o plano descartado por repo-tools.
- HEAD, staging, diff e arquivos críticos permaneceram idênticos nas consultas. Git terminal: dev alinhada a origin/dev, com alterações herdadas preservadas.
- Convergência não aplicada: worktree possui alterações herdadas; atualizador aplica, commita e publica. Não sobrescrever nem incluir trabalho alheio. Sem convergência segura, não declarar a lacuna integralmente comprovada.
- Impacto: aceite global e conclusão normativa dependentes do gate permanecem bloqueados; transposição literal parcial sem vigência é independente e pode prosseguir. FTs 118–120 seguem sem autorização de código.
- Retomada: reconciliar a atualização oficial com preservação do estado, confirmar contrato do gate e obter solução oficial aderente. Não inventar títulos, modificar núcleo gerenciado, neutralizar gate ou enviar issue sem autorização.

## Revalidação na continuação direta — 2026-12-07

Base atualizada `0bf9bb57fe`, posterior ao diagnóstico U13: `agent:rcf` novamente emitiu payload `RCF_DEGRADED` para o índice modular (4.681 bytes), com rastreabilidade de 588 entradas e 529 linhas materiais. O envelope registra saída 0, mas o requisito semântico continua não aprovado. O retorno do processo orquestrador não foi confirmado; não confundir seu envelope com encerramento observado. Nenhum título artificial ou alteração no núcleo foi aplicado. `npm run check` e build produtivo isolado passaram independentemente; não substituem este gate. O estado Git do diagnóstico anterior é histórico; a continuação atual preserva alterações e realiza commits/push autorizados, conforme registro `../../requests/continuacao-direta-2026-12-07.md`.
