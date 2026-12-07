// Extensão local Prettier: associação IAL de blocos raiz e aninhados.
// Demais categorias e integração do editor ainda não ativadas.

export function createPlugin(markdownPlugin: any, builders: any): any {
  const sourceMap = new WeakMap<object, string>();
  const baseParser = markdownPlugin.parsers.markdown;
  const basePrinter = markdownPlugin.printers.mdast;

  const parser = {
    ...baseParser,
    astFormat: 'mdast',
    async parse(text: string, options: any): Promise<any> {
      let ast = await baseParser.parse(text, options);
      const masked = maskLazyBlockIals(ast, text);
      if (masked.candidates.length) {
        ast = await baseParser.parse(masked.text, options);
        ast = restoreLazyIals(ast, text, masked.candidates);
      }
      sourceMap.set(ast, text);
      return ast;
    }
  };

  const preprocess = basePrinter.preprocess
    ? async function preprocess(ast: any, options: any): Promise<any> {
        const source = sourceMap.get(ast);
        if (!source) {
          return basePrinter.preprocess!(ast, options);
        }
        const pairs = collectBlockIals(ast, source);
        const processed = await basePrinter.preprocess!(ast, options);
        return wrapNestedBlockIals(wrapBlockIals(processed, pairs), source);
      }
    : async function preprocess(ast: any, options: any): Promise<any> {
        const source = sourceMap.get(ast);
        if (!source) {
          return ast;
        }
        const pairs = collectBlockIals(ast, source);
        return wrapNestedBlockIals(wrapBlockIals(ast, pairs), source);
      };

  const print = function print(path: any, options: any, print: any): any[] {
    const node = path.node;
    if (node.type === 'jcemIalBlock') {
      const childPrinted = path.call(print, 'children', 0);
      return [childPrinted, ...node.raw.split(/\r?\n/).flatMap((line: string) => [builders.hardline, line])];
    }
    return basePrinter.print(path, options, print);
  };

  const getVisitorKeys = function getVisitorKeys(node: any, ...args: any[]): string[] {
    if (node.type === 'jcemIalBlock') {
      return ['children'];
    }
    return basePrinter.getVisitorKeys(node, ...args);
  };

  return {
    parsers: {
      markdown: parser
    },
    printers: {
      mdast: {
        ...basePrinter,
        preprocess,
        print,
        getVisitorKeys
      }
    }
  };
}

export default createPlugin;

/** Associa IALs dentro de citações/listas sem modificar a AST original.
 * Usa os offsets do texto original; wrappers já associados não são reprocessados.
 */
function wrapNestedBlockIals(node: any, source: string): any {
  if (!Array.isArray(node?.children)) return node;
  const children = node.children.map((child: any) => wrapNestedBlockIals(child, source));
  const prepared = { ...node, children };
  return ['blockquote', 'listItem'].includes(node.type)
    ? wrapBlockIals(prepared, collectBlockIals(prepared, source))
    : prepared;
}

function wrapBlockIals(ast: any, pairs: Array<{ blockIndex: number; ialIndex: number; raw: string }>): any {
  if (pairs.length === 0) return ast;

  const ialIndexSetByBlock = new Map<number, Set<number>>();
  for (const pair of pairs) {
    let set = ialIndexSetByBlock.get(pair.blockIndex);
    if (!set) {
      set = new Set();
      ialIndexSetByBlock.set(pair.blockIndex, set);
    }
    set.add(pair.ialIndex);
  }

  const newChildren: any[] = [];
  for (let i = 0; i < ast.children.length; i++) {
    const child = ast.children[i];
    const blockIndex = i;
    const set = ialIndexSetByBlock.get(blockIndex);
    if (pairs.some(pair => pair.ialIndex === i)) {
      // omitir nós cujo índice esteja em ialIndex
      continue;
    }
    if (set) {
      // O wrapper ocupa a posição do bloco.
      const blockChild = child;
      const blockPairs = pairs.filter(p => p.blockIndex === blockIndex);
      const pair = blockPairs[blockPairs.length - 1];
      if (blockChild && pair) {
        newChildren.push({
          type: 'jcemIalBlock',
          children: [blockChild],
          raw: blockPairs.map(p => p.raw).join('\n'),
          position: {
            start: blockChild.position.start,
            end: ast.children[pair.ialIndex].position.end
          }
        });
      }
    } else {
      newChildren.push(child);
    }
  }

  return { ...ast, children: newChildren };
}

export function collectBlockIals(ast: any, source: string): Array<{ blockIndex: number; ialIndex: number; raw: string }> {
  const result: Array<{ blockIndex: number; ialIndex: number; raw: string }> = [];
  if (!ast || !['root', 'blockquote', 'listItem'].includes(ast.type) || !Array.isArray(ast.children)) return result;

  for (let i = 0; i < ast.children.length; i++) {
    const next = ast.children[i];
    if (!['table', 'heading', 'blockquote', 'list', 'code', 'thematicBreak'].includes(next?.type)) continue;

    let blockEnd = next.position?.end?.offset;
    if (!Number.isInteger(blockEnd) || blockEnd < 0 || blockEnd > source.length) continue;

    // Pular para o próximo nó após o bloco
    let paraIndex = i + 1;

    // Coletar todas as IALs consecutivas após o bloco
    while (paraIndex < ast.children.length) {
      const para = ast.children[paraIndex];
      if (para?.type !== 'paragraph') break;

      const ialStart = para.position?.start?.offset;
      const ialEnd = para.position?.end?.offset;
      if (!Number.isInteger(para.position?.start?.column) || !Number.isInteger(para.position.start.line)) break;

      if (!Number.isInteger(ialStart) || !Number.isInteger(ialEnd)) break;
      if (!(blockEnd <= ialStart && ialStart < ialEnd && ialEnd <= source.length)) break;

      const prefix = source.slice(source.lastIndexOf('\n', ialStart - 1) + 1, ialStart);
      if (para.position.start.column !== prefix.length + 1) break;
      if (ast.type === 'root' ? prefix !== '' : !/^[ \t>]*$/.test(prefix)) break;
      const gap = source.slice(blockEnd, ialStart);
      if (gap !== '\n' + prefix && gap !== '\r\n' + prefix) break;

      let raw = source.slice(ialStart, ialEnd);
      if (prefix) {
        if (raw.split(/\r?\n/).slice(1).some(line => !line.startsWith(prefix))) break;
        raw = raw.split('\n' + prefix).join('\n');
      }
      if (!raw.startsWith('{:') || !raw.endsWith('}')) break;
      if (raw.startsWith('{::')) break;

      // Validar que cada linha individual começa com {: e termina com }, sem ALD
      const lines = raw.split(/\r?\n/);
      let valid = true;
      for (const line of lines) {
        if (!line.startsWith('{:') || !line.endsWith('}') || line.startsWith('{::') || line.includes('\r')) {
          valid = false;
          break;
        }
        if (/^\{:\s*[\w-]+:/.test(line)) {
          valid = false;
          break;
        }
      }
      if (!valid) break;

      result.push({ blockIndex: i, ialIndex: paraIndex, raw });

      // Atualizar blockEnd para o final da IAL atual para verificar gap com o próximo
      blockEnd = ialEnd;
      paraIndex++;
    }
  }

  return result;
}

export function maskLazyBlockIals(ast: any, source: string): {
  text: string;
  candidates: Array<{ start: number; end: number; line: number; raw: string }>;
} {
  const candidates: Array<{ start: number; end: number; line: number; raw: string }> = [];
  if (ast?.type !== 'root' || !Array.isArray(ast.children)) return { text: source, candidates };
  const mask = new Array(source.length).fill(false);

  for (const child of ast.children || []) {
    if (child?.type !== 'blockquote' && child?.type !== 'list') continue;

    const blockStart = child.position?.start?.offset;
    const blockEnd = child.position?.end?.offset;
    if (!Number.isInteger(blockStart) || !Number.isInteger(blockEnd) || blockStart < 0 || blockStart >= blockEnd || blockEnd > source.length) continue;

    // Encontrar todos os nós descendentes de código/HTML/inlineCode
    const codeRanges: Array<{ start: number; end: number }> = [];
    function collectCode(node: any) {
      if (!node || !node.position) return;
      if (node.type === 'code' || node.type === 'inlineCode' || node.type === 'html') {
        codeRanges.push({
          start: node.position.start.offset,
          end: node.position.end.offset,
        });
      } else {
        for (const c of node.children || []) collectCode(c);
      }
    }
    collectCode(child);

    // Verificar cada linha do bloco
    let lineStart = blockStart;
    while (lineStart < blockEnd) {
      const lineEnd = source.indexOf('\n', lineStart);
      const lineEndReal = lineEnd === -1 ? source.length : lineEnd;
      const contentEnd = lineEndReal > lineStart && source[lineEndReal - 1] === '\r' ? lineEndReal - 1 : lineEndReal;
      const lineText = source.slice(lineStart, contentEnd);
      const lineNum = source.slice(0, lineStart).split('\n').length;

      // Ignorar linhas com prefixo '>' ou indentação (coluna 1 exigida)
      if (lineText.startsWith('>') || /^\s/.test(lineText)) {
        lineStart = lineEndReal + (lineEnd === -1 ? 0 : 1);
        continue;
      }

      // Verificar se é linha IAL: '{: ... }' (não ALD {:nome:...}, não {::...})
      const ialMatch = /^\{:(?!:)[^\r\n]*\}$/.exec(lineText.trimEnd());
      if (ialMatch && !/^\{:\s*[\w-]+:/.test(lineText)) {
        // Exigir linha anterior não vazia
        let prevLineStart = 0;
        if (lineStart > 0) {
          const prevNewline = source.lastIndexOf('\n', lineStart - 2);
          prevLineStart = prevNewline === -1 ? 0 : prevNewline + 1;
        }
        const prevLineText = source.slice(prevLineStart, lineStart);
        if (prevLineText.trim() !== '') {
          // Verificar se não está dentro de código/HTML/inlineCode
          const inCodeRange = codeRanges.some(
            (r) => lineStart >= r.start && lineStart + lineText.trimEnd().length <= r.end
          );
          if (!inCodeRange) {
            const start = lineStart;
            const raw = lineText.trimEnd(); // literal até '}'
            const end = start + raw.length;

            // Marcar intervalo para mascaramento
            for (let i = start; i < end; i++) mask[i] = true;

            candidates.push({ start, end, line: lineNum, raw });
          }
        }
      }

      lineStart = lineEndReal + (lineEnd === -1 ? 0 : 1);
    }
  }

  // Construir texto mascarado
  let text = '';
  let i = 0;
  while (i < source.length) {
    if (mask[i]) {
      const start = i;
      while (i < source.length && mask[i]) i++;
      const span = source.slice(start, i);
      text += '#' + ' '.repeat(span.length - 1);
    } else {
      text += source[i];
      i++;
    }
  }

  return { text, candidates };
}

function restoreLazyIals(
  ast: any,
  source: string,
  candidates: Array<{ start: number; end: number; line: number; raw: string }>
): any {
  if (!candidates || candidates.length === 0) {
    return ast;
  }

  const newChildren: any[] = [];
  const used = new Set<number>();

  for (const child of ast.children) {
    const candidateIndex = candidates.findIndex(
      (c) => child.type === 'heading' && c.start === child.position.start.offset && !used.has(c.start)
    );
    if (candidateIndex === -1) {
      newChildren.push(child);
      continue;
    }
    const candidate = candidates[candidateIndex];
    used.add(candidate.start);

    const position = {
      start: { line: candidate.line, column: 1, offset: candidate.start },
      end: { line: candidate.line, column: candidate.raw.length + 1, offset: candidate.end }
    };

    newChildren.push({
      type: 'paragraph',
      position,
      children: [{ type: 'text', value: candidate.raw, position }]
    });
  }

  if (used.size !== candidates.length) {
    throw new Error('IAL_BINDING_UNRESOLVED');
  }

  return { ...ast, children: newChildren };
}
