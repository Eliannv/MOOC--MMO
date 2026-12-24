import '../ayudas/guardia-bd.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pixelesDeImagen } from '../../src/shared/archivos/fotos.js';

/** RIFF de 30 bytes con el fragmento indicado; `datos` se escribe desde el byte 20. */
function webp(formato: string, datos: number[]): Buffer {
  const b = Buffer.alloc(30);
  b.write('RIFF', 0, 'latin1');
  b.write('WEBP', 8, 'latin1');
  b.write(formato, 12, 'latin1');
  Buffer.from(datos).copy(b, 20);
  return b;
}

describe('pixelesDeImagen · ancho × alto declarados en la cabecera', () => {
  it('lee JPEG saltando los segmentos anteriores al SOF', () => {
    const app0 = [0xff, 0xe0, 0x00, 0x04, 0x00, 0x00];
    const sof2 = [0xff, 0xc2, 0x00, 0x11, 0x08, 0x02, 0x58, 0x03, 0x20]; // 600 de alto × 800 de ancho
    assert.equal(pixelesDeImagen(Buffer.from([0xff, 0xd8, ...app0, ...sof2]), 'jpg'), 480_000);
  });

  it('lee las tres variantes de WebP', () => {
    assert.equal(pixelesDeImagen(webp('VP8X', [0, 0, 0, 0, 0x1f, 0x03, 0, 0x57, 0x02, 0]), 'webp'), 480_000);
    assert.equal(pixelesDeImagen(webp('VP8 ', [0, 0, 0, 0x9d, 0x01, 0x2a, 0x20, 0x03, 0x58, 0x02]), 'webp'), 480_000);
    const lados = Buffer.alloc(4);
    lados.writeUInt32LE(799 | (599 << 14));
    assert.equal(pixelesDeImagen(webp('VP8L', [0x2f, ...lados]), 'webp'), 480_000);
  });

  it('devuelve null si la cabecera está truncada, no tiene SOF o el WebP es de otro subformato', () => {
    assert.equal(pixelesDeImagen(webp('ALPH', [0x2f, 0xff, 0xff, 0xff, 0xff]), 'webp'), null);
    assert.equal(pixelesDeImagen(Buffer.from([0x89, 0x50, 0x4e, 0x47]), 'png'), null);
    assert.equal(pixelesDeImagen(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0xff, 0xd9]), 'jpg'), null);
    assert.equal(pixelesDeImagen(Buffer.from('RIFF'), 'webp'), null);
  });
});
