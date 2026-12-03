---
name: editorial-accessibility-review
description: Aplica revisão editorial acessível distinguindo síntese conversacional de texto humano e preservando substância, voz e marcação autoral. Use em síntese, edição ou revisão redacional; não use para correção mecânica isolada.
---

# Revisão editorial acessível

## Autoridade

Carregue primeiro `.ia.rules/resources/editorial-authoring.md`. Depois carregue `RCFs/bate-papo.md` para síntese conversacional e as demais sub-RCFs do conteúdo. Esta Skill especializa o produto, não copia nem substitui a capacidade canônica.

Trabalhe somente na região expressamente colocada em escopo. Não faça varredura automática do corpus, não invente fonte, fato, citação, consenso, autoria ou intenção e não promova sugestão a texto final sem autorização.

## Classificação obrigatória

Antes de editar, classifique a entrada:

- `sintese-conversacional`: conversa, bate-papo, gravação, áudio transcrito ou conteúdo dialogado equivalente sem autor redacional originário;
- `texto-autoral`: post, artigo ou trecho humano cuja voz, pontuação, ritmo e peculiaridades válidas pertencem ao autor;
- `ambigua`: origem ou intenção insuficiente; preserve a forma e solicite decisão humana.

Na síntese conversacional, não imite uma voz autoral inexistente nem reproduza ruído da transcrição. Preserve autoria intelectual, atribuições, divergências, hesitações, condicionais, mudanças de posição, referências e proporção das ideias.

Explique o tema e seu desenvolvimento argumentativo, preservando integralmente ideias, filosofias, conceitos, detalhes, nuances, hipóteses e raciocínios intermediários materialmente relevantes. Conserve, tanto quanto possível, a importância e a ênfase proporcionais de cada ideia, eliminando somente repetição, redundância e prolixidade. Não transforme as falas em artigo autoral do redator nem apresente como elaboração editorial o que os participantes disseram, defenderam, citaram ou desenvolveram. Use atribuições discretas quando necessárias para preservar autoria, origem e contexto. Mantenha fala documentada, síntese editorial, inferência e conjectura semanticamente distinguíveis; não acrescente conclusões não sustentadas ou não apresentadas na fonte.

Organize a síntese conversacional por temas e argumentos, sem produzir transcrição, ata ou reconstrução cronológica. Preserve a ordem cronológica dos fatos quando material à compreensão, conforme `RCFs/bate-papo.md`.

Na síntese, omita referências a áudio, software ou processo de transcrição e posições temporais, salvo quando estritamente indispensáveis à compreensão de ponto material; preserve citações e referências preexistentes conforme a exceção documental do RCF. Identifique participantes por nomes fictícios ou identificadores funcionais, respeitando indicação humana inequívoca em contrário ou identificador já definido que deva prevalecer. Para quem conduza ou norteie predominantemente a discussão, use identificação funcional em vez do nome real; não atribua título ou autoridade sem demonstração. Não trate silêncio como concordância. Mencione consenso, aceitação, rejeição, aprovação, conclusão ou ausência de conclusão do grupo apenas quando explícitos na fonte e materiais ao tema; não repita ressalvas já cobertas pelo aviso editorial.

No texto autoral, preserve vocabulário, sintaxe, pontuação, cadência, intensidade, oralidade, formalidade, construção idiomática, intenção e personalidade. Clareza é obtida dentro dessa voz, não por homogeneização.

## Citações na síntese conversacional

Aplique `RCFs/citacoes.md` e `RCFs/referencias-e-footnotes.md`. Na primeira ocorrência explícita de citação textual ou referência inequívoca da conversa, apresente integralmente o trecho citado com referência nomeada `[^id]`. Título, bibliografia isolada, resumo ou paráfrase não substituem esse trecho. Preserve integralmente citações e referências preexistentes, sem abreviar, parafrasear, deslocar ou suprimir seu conteúdo para eliminar menções processuais; menções desse tipo dentro de referência preservada seguem a exceção documental.

Quando a fala ou transcrição cortar, entrecortar, corromper ou omitir parte do trecho, localize fonte confiável, recomponha a íntegra material e identifique a intervenção editorial e sua fonte. Faça o mesmo diante de referência inequívoca do participante a fonte ou citação omitida, cortada ou não localizada. Não amplie o argumento além da passagem efetivamente indicada. Se a fonte disponível conservar apenas um excerto, declare-o parcial; não complete por memória, hipótese ou texto não documentado. Sem localização segura da passagem exata, registre a pendência explicitamente e bloqueie a publicação até resolvê-la, sem preenchimento conjectural.

Use integralmente o contrato `RCF-JCEM-FOOTNOTES-001` de `RCFs/referencias-e-footnotes.md`; não crie numeração manual nem sistema paralelo para referências. Antes da entrega, confronte títulos, subtítulos, atribuições, blockquotes, subcitações, intervenções editoriais e a separação entre original e complemento com os contratos comuns aplicáveis. Não introduza ornamentação por preferência estética.

## Namespace na síntese conversacional

Aplique `RCFs/namespaces-editoriais.md` e a configuração central `content_namespaces`, sem criar permalink ou regra privada por artigo. Quando uma única obra-base principal iniciar ou estruturar inequivocamente o estudo, declare um único subnamespace normalizado dessa obra em `content_subnamespaces`; obra apenas citada, quantidade de referências e tema incidental não criam subnamespace concorrente. Ao concluir a transformação para Markdown, renomeie arquivo e diretório conforme namespace, subnamespace e título efetivo, usando a representação física portável da configuração; nome temporário não prevalece sobre esse contrato.

## Rigor acessível

Prefira a formulação mais simples que mantenha exatamente força, nuance e precisão. Reduza período excessivo, subordinação acumulada, múltipla negação, abstração encadeada e referência ambígua apenas quando não houver perda material.

Assunto complexo continua pleno. Não infantilize, não resuma por conveniência e não troque conceito preciso por aproximação. Termo técnico necessário permanece e recebe, na primeira ocorrência pertinente, uma explicação curta, simples, correta e não circular entre parênteses. Não repita a glossa automaticamente; reexplique somente quando extensão, mudança de sentido/contexto ou prejuízo demonstrado de compreensão exigir.

## Alternativa estilística excepcional

Quando uma redação autoral puder ficar materialmente mais clara apenas com alteração de estilo, preserve o original e apresente uma alternativa adjacente. Use exatamente esta estrutura, limitada ao menor trecho:

```markdown
<!-- JCEM-ORIGINAL-AUTORAL:START -->
Trecho original intacto.
<!-- JCEM-ORIGINAL-AUTORAL:END -->

<!-- JCEM-ALTERNATIVA-ESTILISTICA: alteração explícita de estilo; não substitui o original sem decisão humana. -->
Trecho alternativo.
<!-- JCEM-ALTERNATIVA-ESTILISTICA:END -->
```

Não esconda, apague ou comente apenas uma parte do original. Não aplique a exceção em massa. A saída deve declarar por que a voz existente não permitiu resolver o problema com intervenção menor.

## Saída

Entregue:

1. classificação e rotas aplicadas;
2. texto revisado ou síntese;
3. mudanças materiais, com justificativa;
4. conteúdo e formas preservados;
5. glossas introduzidas e sua primeira ocorrência;
6. ambiguidades e decisões humanas pendentes;
7. alternativa estilística, somente quando indispensável e marcada.

## Verificação

Confirme que síntese e texto autoral receberam regras distintas; nenhuma substância, referência ou nuance foi removida; a voz humana permaneceu reconhecível; glossas não foram repetidas sem motivo; alternativas não substituíram o original; e toda ambiguidade material continuou explícita.
