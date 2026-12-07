// JeanCarloEM · MPL-2.0 · QR Pix comercial gerado no build do Jekyll.
import { readFileSync } from 'node:fs';
import qrcode from '../assets/jcem/lib/qrcode-generator/2.0.4/qrcode.mjs';

/** Codifica um campo BR Code com tamanho em bytes. */
function field(id, value) {
  const size = Buffer.byteLength(value);
  if (!size || size > 99) throw new Error('Tamanho de campo Pix inválido: ' + id);
  return id + String(size).padStart(2, '0') + value;
}

/** CRC-16/CCITT-FALSE, incluindo o identificador e o tamanho do próprio CRC. */
function crc16(text) {
  let crc = 0xffff;
  for (const byte of Buffer.from(text)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = ((crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff);
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

const { key, name, city } = JSON.parse(readFileSync(0, 'utf8'));
if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(key) ||
    !/^[A-Za-z0-9 ]{1,25}$/.test(name) || !/^[A-Za-z0-9 ]{1,15}$/.test(city)) {
  throw new Error('Configuração comercial Pix inválida');
}
const account = field('00', 'br.gov.bcb.pix') + field('01', key);
const body = field('00', '01') + field('26', account) + field('52', '0000') +
  field('53', '986') + field('58', 'BR') + field('59', name) + field('60', city) +
  field('62', field('05', '***')) + '6304';
const qr = qrcode(0, 'M');
qr.addData(body + crc16(body), 'Byte');
qr.make();
process.stdout.write(qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true }));
