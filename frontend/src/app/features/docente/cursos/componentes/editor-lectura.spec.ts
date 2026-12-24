import { TestBed } from '@angular/core/testing';
import { LUCIDE_ICONS, LucideIconProvider } from 'lucide-angular';
import { describe, expect, it, vi } from 'vitest';
import type { BloqueLectura, LeccionPrivada } from '../../../../core/cursos/gestion-cursos.model';
import { ICONOS } from '../../../../shared/ui/marca/iconos';
import { DocenteCursosApi } from '../cursos.api';
import { EditorLectura } from './editor-lectura';

const URL_SUBIDA = '/api/fotos/00000000-0000-4000-8000-000000000000.png';
const leccion = (bloques: BloqueLectura[]): LeccionPrivada => ({
  id: 7, titulo: 'Rutas de apoyo', orden: 2, tipo: 'LECTURA', archivo: null, youtubeVideoId: null, preguntas: 0, recursos: [], bloques,
});
const TEXTO: BloqueLectura = { tipo: 'texto', titulo: 'Uno', cuerpo: 'Primero' };
const NOTA: BloqueLectura = { tipo: 'destacado', estilo: 'practica', cuerpo: 'Segundo' };

function crear(bloques: BloqueLectura[], editable = true) {
  const guardar = vi.fn().mockResolvedValue({ id: 1 });
  const subirImagenLectura = vi.fn().mockResolvedValue(URL_SUBIDA);
  TestBed.configureTestingModule({
    providers: [
      { provide: DocenteCursosApi, useValue: { subirImagenLectura } },
      { provide: LUCIDE_ICONS, multi: true, useValue: new LucideIconProvider(ICONOS) },
    ],
  });
  const f = TestBed.createComponent(EditorLectura);
  f.componentRef.setInput('leccion', leccion(bloques));
  f.componentRef.setInput('moduloId', 3);
  f.componentRef.setInput('editable', editable);
  f.componentRef.setInput('guardarFn', guardar);
  const pendiente = vi.fn();
  f.componentInstance.pendiente.subscribe(pendiente);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const asentar = async () => {
    await f.whenStable();
    f.detectChanges();
  };
  const pulsar = async (texto: string) => {
    const boton = [...el.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent)?.includes(texto));
    if (!boton) throw new Error(`No existe el botón ${texto}`);
    boton.click();
    await asentar();
  };
  const escribir = async (etiqueta: string, valor: string) => {
    const campo = [...el.querySelectorAll('label')].find((l) => l.textContent?.includes(etiqueta))!
      .querySelector<HTMLInputElement>('.control')!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
    await asentar();
  };
  const elegirArchivo = async (archivo: File) => {
    const entrada = el.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(entrada, 'files', { configurable: true, value: [archivo] });
    entrada.dispatchEvent(new Event('change', { bubbles: true }));
    await asentar();
  };
  return { f, el, guardar, subirImagenLectura, pendiente, pulsar, escribir, elegirArchivo };
}

describe('editor de lecturas del docente', () => {
  it('una lectura nueva se abre sola, valida lo obligatorio y guarda los bloques con el título y el orden de la lección', async () => {
    const { f, el, guardar, pulsar, escribir, pendiente } = crear([]);
    const actualizado = vi.fn();
    f.componentInstance.actualizado.subscribe(actualizado);
    await pulsar('+ Texto');
    await pulsar('+ Destacado');
    await pulsar('Guardar lectura');
    expect(guardar).not.toHaveBeenCalled();
    expect(el.querySelectorAll('.error-campo').length).toBe(2);

    const cuerpos = el.querySelectorAll('textarea');
    ['  Hola\n- a ', 'Ojo'].forEach((valor, i) => {
      cuerpos[i].value = valor;
      cuerpos[i].dispatchEvent(new Event('input', { bubbles: true }));
    });
    await escribir('Estilo', 'practica');
    await pulsar('Guardar lectura');
    expect(guardar).toHaveBeenCalledWith(3, 7, {
      titulo: 'Rutas de apoyo', orden: 2, tipo: 'LECTURA',
      bloques: [{ tipo: 'texto', cuerpo: 'Hola\n- a' }, { tipo: 'destacado', estilo: 'practica', cuerpo: 'Ojo' }],
    });
    expect(actualizado).toHaveBeenCalledWith({ id: 1 });
    expect(pendiente.mock.calls.at(-1)).toEqual([false]);
  });

  it('reordena, elimina y cancela sin guardar', async () => {
    const { el, guardar, pulsar, pendiente } = crear([TEXTO, NOTA]);
    expect(el.querySelector('form')).toBeNull();
    await pulsar('Editar contenido');
    const leyendas = () => [...el.querySelectorAll('.pieza > legend')].map((l) => l.textContent);
    await pulsar('Subir el bloque 1');
    expect(leyendas()).toEqual(['1. Texto', '2. Destacado']);
    expect(pendiente).not.toHaveBeenCalled();
    await pulsar('Bajar el bloque 1');
    expect(leyendas()).toEqual(['1. Destacado', '2. Texto']);
    expect(pendiente).toHaveBeenLastCalledWith(true);
    await pulsar('Eliminar el bloque 1');
    expect(leyendas()).toEqual(['1. Texto']);
    await pulsar('Cancelar');
    expect(el.querySelector('form')).toBeNull();
    expect(guardar).not.toHaveBeenCalled();
  });

  it('sube la imagen, muestra su miniatura y exige el texto alternativo', async () => {
    const { el, guardar, subirImagenLectura, pulsar, escribir, elegirArchivo } = crear([]);
    await pulsar('+ Imagen');
    await elegirArchivo(new File(['x'], 'mapa.png', { type: 'image/png' }));
    expect(subirImagenLectura).toHaveBeenCalledTimes(1);
    expect(el.querySelector('.miniatura')?.getAttribute('src')).toBe(URL_SUBIDA);
    await pulsar('Guardar lectura');
    expect(guardar).not.toHaveBeenCalled();
    await escribir('Texto alternativo', 'Mapa de rutas');
    await pulsar('Guardar lectura');
    expect(guardar.mock.calls[0][2].bloques).toEqual([{ tipo: 'imagen', url: URL_SUBIDA, alt: 'Mapa de rutas' }]);
  });

  it('rechaza archivos que no son imagen o superan 2 MB sin llamar al servidor', async () => {
    const { el, subirImagenLectura, pulsar, elegirArchivo } = crear([]);
    await pulsar('+ Imagen');
    await elegirArchivo(new File(['x'], 'nota.svg', { type: 'image/svg+xml' }));
    expect(el.textContent).toContain('no es JPG, PNG ni WebP');
    await elegirArchivo(new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'grande.png', { type: 'image/png' }));
    expect(el.textContent).toContain('supera el máximo de 2 MB');
    expect(subirImagenLectura).not.toHaveBeenCalled();
  });

  it('la vista previa refleja lo escrito antes de guardar y volver conserva los cambios', async () => {
    const { el, pulsar, escribir } = crear([TEXTO]);
    await pulsar('Editar contenido');
    await escribir('Título', 'Título nuevo');
    await pulsar('Vista previa');
    expect(el.querySelector('app-visor-lectura h3')?.textContent).toBe('Título nuevo');
    await pulsar('Vista previa');
    expect(el.querySelector<HTMLInputElement>('.pieza input')?.value).toBe('Título nuevo');
  });

  it('no deja pasar de 30 bloques', async () => {
    const { el, pulsar } = crear(Array.from({ length: 30 }, () => TEXTO));
    await pulsar('Editar contenido');
    const boton = [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('+ Texto'))!;
    expect(boton.disabled).toBe(true);
  });

  it('en solo lectura muestra la lectura, sin controles de edición', () => {
    const { el } = crear([TEXTO], false);
    expect(el.querySelector('app-visor-lectura')?.textContent).toContain('Primero');
    expect(el.querySelector('form, button')).toBeNull();
  });
});
