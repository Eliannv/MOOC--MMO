import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import type { BloqueLectura } from '../../../core/api/contrato';
import { Modal } from '../../../shared/ui/retroalimentacion/modal';

type BloqueImagen = Extract<BloqueLectura, { tipo: 'imagen' }>;

/** Tramo de un texto plano: un párrafo (una línea) o una lista simple (sus viñetas). */
export interface TramoTexto {
  lista: boolean;
  lineas: string[];
}

/** Cada línea es un párrafo; las consecutivas que empiezan por «- » o «• » forman una lista. */
export function tramosDeTexto(texto: string): TramoTexto[] {
  const tramos: TramoTexto[] = [];
  for (const linea of texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const vineta = /^[-•]\s+(.+)$/.exec(linea);
    const ultimo = tramos.at(-1);
    if (vineta && ultimo?.lista) ultimo.lineas.push(vineta[1]);
    else tramos.push({ lista: !!vineta, lineas: [vineta ? vineta[1] : linea] });
  }
  return tramos;
}

/**
 * Contenido de una lección LECTURA: bloques de texto, imagen con ampliación y destacados.
 * Todo se pinta con interpolación: el texto del docente nunca se interpreta como HTML.
 */
@Component({
  selector: 'app-visor-lectura',
  imports: [NgTemplateOutlet, LucideAngularModule, Modal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './visor-lectura.html',
  styleUrl: './visor-lectura.scss',
})
export class VisorLectura {
  readonly bloques = input.required<BloqueLectura[]>();
  readonly titulo = input('');

  protected readonly vista = computed(() =>
    this.bloques().map((bloque) => ({
      bloque,
      tramos: tramosDeTexto(bloque.tipo === 'imagen' ? (bloque.explicacion ?? '') : bloque.cuerpo),
    })),
  );
  protected readonly ampliada = signal<BloqueImagen | null>(null);
  protected readonly tamanoReal = signal(false);

  protected ampliar(imagen: BloqueImagen): void {
    this.tamanoReal.set(false);
    this.ampliada.set(imagen);
  }

  /** Si el visor ya está dentro de otra ventana (vista previa de la revisión), Escape solo cierra la imagen. */
  protected alEscape(evento: Event): void {
    evento.stopPropagation();
    this.ampliada.set(null);
  }
}
