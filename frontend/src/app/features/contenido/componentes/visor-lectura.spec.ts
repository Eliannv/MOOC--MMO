import { TestBed } from '@angular/core/testing';
import { LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';
import { describe, expect, it, vi } from 'vitest';
import type { BloqueLectura } from '../../../core/api/contrato';
import { ICONOS } from '../../../shared/ui/marca/iconos';
import { VisorLectura, tramosDeTexto } from './visor-lectura';

function crear(bloques: BloqueLectura[]) {
  TestBed.configureTestingModule({
    providers: [{ provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider(ICONOS) }],
  });
  const f = TestBed.createComponent(VisorLectura);
  f.componentRef.setInput('bloques', bloques);
  f.componentRef.setInput('titulo', 'Derechos');
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement };
}

const IMAGEN: BloqueLectura = {
  tipo: 'imagen', url: '/img/mapa.png', alt: 'Mapa conceptual', pie: 'Figura 1', explicacion: 'Se lee de arriba abajo.',
};

describe('visor de lecturas', () => {
  it('separa párrafos y viñetas del texto plano', () => {
    expect(tramosDeTexto('Uno\r\n\n- a\n• b\nDos\n-sin espacio')).toEqual([
      { lista: false, lineas: ['Uno'] },
      { lista: true, lineas: ['a', 'b'] },
      { lista: false, lineas: ['Dos'] },
      { lista: false, lineas: ['-sin espacio'] },
    ]);
    expect(tramosDeTexto('  \n ')).toEqual([]);
  });

  it('pinta los tres tipos de bloque en su orden', () => {
    const { el } = crear([
      { tipo: 'texto', titulo: 'Qué es', cuerpo: 'Un párrafo\n- Una viñeta' },
      IMAGEN,
      { tipo: 'destacado', estilo: 'neutro', cuerpo: 'Recuerda' },
      { tipo: 'destacado', estilo: 'practica', titulo: 'Caso', cuerpo: 'Analiza' },
    ]);
    const bloques = [...el.querySelector('.lectura')!.children];
    expect(bloques.map((b) => b.className)).toEqual(['texto', 'texto', 'destacado', 'destacado practica']);
    expect(bloques[0].querySelector('h3')?.textContent).toBe('Qué es');
    expect(bloques[0].querySelector('li')?.textContent).toBe('Una viñeta');
    const img = bloques[1].querySelector('img')!;
    expect([img.getAttribute('src'), img.alt, img.getAttribute('loading')]).toEqual(['/img/mapa.png', 'Mapa conceptual', 'lazy']);
    expect(bloques[1].querySelector('figcaption')?.textContent).toBe('Figura 1');
    expect(bloques[1].querySelector('p')?.textContent).toBe('Se lee de arriba abajo.');
  });

  it('muestra las etiquetas HTML como texto y nunca las interpreta', () => {
    const { el } = crear([{ tipo: 'texto', titulo: '<b>x</b>', cuerpo: '<img src=x onerror=alert(1)>' }]);
    expect(el.querySelector('img, b')).toBeNull();
    expect(el.textContent).toContain('<img src=x onerror=alert(1)>');
  });

  it('amplía la imagen y Escape la cierra sin cerrar la ventana que la contiene', () => {
    const { f, el } = crear([IMAGEN]);
    el.querySelector<HTMLButtonElement>('.ampliar')!.click();
    f.detectChanges();
    const modal = el.querySelector('app-modal')!;
    expect(modal.querySelector('h2')?.textContent).toBe('Figura 1');
    expect(modal.querySelector('img')?.alt).toBe('Mapa conceptual');

    const mayor = [...modal.querySelectorAll('button')].find((b) => b.textContent?.includes('mayor tamaño'))!;
    mayor.click();
    f.detectChanges();
    expect(mayor.textContent).toContain('Ajustar a la pantalla');
    expect(modal.querySelector('.lienzo.real')).not.toBeNull();

    const fuera = vi.fn();
    document.addEventListener('keydown', fuera);
    mayor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.removeEventListener('keydown', fuera);
    expect(fuera).not.toHaveBeenCalled();
    expect((f.componentInstance as unknown as { ampliada(): unknown }).ampliada()).toBeNull();
  });

  it('sin bloques muestra un estado vacío', () => {
    expect(crear([]).el.querySelector('.vacia')?.textContent).toContain('todavía no tiene contenido');
  });
});
