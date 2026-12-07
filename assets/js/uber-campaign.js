// JeanCarloEM · MPL-2.0 · A chave permanece disponível para seleção manual.
for (const area of document.querySelectorAll('[data-uber-pix]')) {
  const key = area.querySelector('code');
  const button = area.querySelector('button');
  const feedback = area.querySelector('[role="status"]');
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(key.textContent.trim());
      feedback.textContent = 'Chave Pix copiada.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(key);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Chave selecionada. Use a opção Copiar do seu dispositivo.';
    }
  });
}
