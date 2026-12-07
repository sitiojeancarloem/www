// Regressão da extensão local IAL; requisito de preservação em RCF.md.
// Uso: node --experimental-strip-types scripts/test_prettier_kramdown_ial.ts <diretório-prettier>
// Dependência: Prettier instalado; somente leitura, sem rede ou alteração de configuração.
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createPlugin } from './prettier-kramdown-ial.ts';

const directory = process.argv[2];
if (!directory || process.argv.length !== 3) {
  throw new Error('Informe somente o diretório absoluto da instalação Prettier.');
}
assert(path.isAbsolute(directory), 'O diretório Prettier deve ser absoluto.');
const prettier = await import(pathToFileURL(path.join(directory, 'index.mjs')).href);
const markdown = await import(pathToFileURL(path.join(directory, 'plugins/markdown.mjs')).href);
const plugin = createPlugin(markdown, prettier.doc.builders);
const fixtures = [
  '# Título\n{: .classe}\n',
  '> # Título\n> {: .classe}\n',
  '- item\n\n  > # Título\n  > {: .classe}\n',
  '> - item\n>\n>   # Título\n>   {: .classe}\n',
  '> # Título\n> {: .um}\n> {: .dois}\n',
];
for (const input of fixtures) {
  const output = await prettier.format(input, { parser: 'markdown', plugins: [plugin] });
  assert.equal(output, input, 'O formatador separou ou alterou a associação IAL.');
  assert.equal(await prettier.format(output, { parser: 'markdown', plugins: [plugin] }), output);
  const crlf = await prettier.format(input.replaceAll('\n', '\r\n'), {
    parser: 'markdown', plugins: [plugin], endOfLine: 'lf',
  });
  assert.equal(crlf, input, 'A associação deve sobreviver à conversão CRLF → LF.');
}
// Os casos negativos devem conservar o comportamento do printer original.
for (const input of [
  '> # Título\n>\n> {: .separada}\n',
  '> # Título\n> {:nome: .definicao}\n',
  '> ```text\n> {: .literal}\n> ```\n',
  'Texto comum com `{: .inline}`.\n',
]) {
  const options = { parser: 'markdown' };
  assert.equal(
    await prettier.format(input, { ...options, plugins: [plugin] }),
    await prettier.format(input, options),
    'Uma IAL não elegível alterou o comportamento original.',
  );
}
console.log(`prettier-kramdown-ial: ${fixtures.length} positivos (LF/CRLF/idempotência), 4 negativos: OK`);
