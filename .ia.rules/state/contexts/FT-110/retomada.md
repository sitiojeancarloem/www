# Retomada da FT-110

Estado em andamento. Implementação e validação locais concluídas. Integração ao ramo padrão e execução do workflow remoto permanecem pendentes.

O CLI scripts/donations-assets-maintenance-cli.cjs valida o catálogo canônico, tenta primary e jsdelivr de forma finita, inspeciona bytes e manifesto e publica localmente sob lock. Bytes idênticos preservam o arquivo. O workflow .github/workflows/donations-assets.yml tem contents read, execução mensal no dia1 às06h17UTC e manual no ramo padrão, com recibos em artefatos por14dias.

A proposta de contents write e push automático foi recusada pela revisão automática por exigir autorização específica. A pergunta ao usuário permanece pendente. A incorporação remota do workflow ainda precisa ocorrer antes da disponibilidade do agendamento.

Evidências locais
- Jobs 49b1838e-1c99-4143-88de-4bb4f9b7cd13 e predecessores comprovaram catálogo de8assets com processos filhos reais offline, fallback, falha isolada e preservação.
- Job 223283ec-463e-4e70-bb7a-85855429ef5d comprovou check:documentation, check e build:prod em tmp/ft110-u17a-site.
- Job 5258309c-0f59-4500-a7be-0a699e4fd02f corrigiu preservação de cabeçalhos por build:ts e conferiu cinco derivados integrais.
- Commits de referência 732839382b (CLI), 7833316bb6 (workflow), ac4512c674 (documentação), 0dafca5e02 (build).
- Recibos e avaliações Q8S registrados pelos respectivos jobs. Metadados de build em .ia.rules/cache/FT-110/.
- Junções físicas não exercitadas em exFAT. Os probes de rename/lock não comprovam durabilidade diante de queda de energia ou concorrente que ignore lock.

Próximos passos
- Revisar e versionar somente o delta de estado desta unidade, preservando o baseline herdado.
- Manter pendências remotas explícitas e aproveitar os resultados locais antes de qualquer novo gate.
- Planejar a menor parcela independente da integração FT-111 usando as evidências das FTs108–110.
