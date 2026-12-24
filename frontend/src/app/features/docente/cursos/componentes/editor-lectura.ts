import {
  ChangeDetectionStrategy, Component, ElementRef, Injector, OnInit, afterNextRender, computed, inject, input, output, signal,
} from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import type { BloqueLectura, CursoDetalle, DatosLeccion, LeccionPrivada } from '../../../../core/cursos/gestion-cursos.model';
import { Peticion } from '../../../../core/estado/peticion';
import { mensajeDeError } from '../../../../core/http/error-api';
import { InfoAyuda } from '../../../../shared/ui/retroalimentacion/info-ayuda';
import { VisorLectura } from '../../../contenido/componentes/visor-lectura';
import { DocenteCursosApi } from '../cursos.api';

export const MAX_BLOQUES = 30;
const MAX_IMAGEN_BYTES = 2 * 1024 * 1024;
const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'];

type TipoBloque = BloqueLectura['tipo'];

/** Los campos de los tres tipos, siempre como texto; al guardar solo salen los del tipo del bloque. */
const VACIO = { titulo: '', cuerpo: '', estilo: 'neutro', url: '', alt: '', pie: '', explicacion: '' };
type Campos = typeof VACIO;
type BloqueEditable = Campos & { clave: number; tipo: TipoBloque };

function aBloque(b: BloqueEditable): BloqueLectura {
  const opcional = (texto: string) => texto.trim() || undefined;
  switch (b.tipo) {
    case 'texto':
      return { tipo: 'texto', titulo: opcional(b.titulo), cuerpo: b.cuerpo.trim() };
    case 'imagen':
      return { tipo: 'imagen', url: b.url.trim(), alt: b.alt.trim(), pie: opcional(b.pie), explicacion: opcional(b.explicacion) };
    case 'destacado':
      return {
        tipo: 'destacado', estilo: b.estilo === 'practica' ? 'practica' : 'neutro', titulo: opcional(b.titulo), cuerpo: b.cuerpo.trim(),
      };
  }
}

/** Bloques de una lección LECTURA: hasta 30 de texto, imagen o destacado, con vista previa antes de guardar. */
@Component({
  selector: 'app-editor-lectura',
  imports: [LucideAngularModule, InfoAyuda, VisorLectura],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './editor-lectura.html',
  styleUrl: './editor-lectura.scss',
})
export class EditorLectura implements OnInit {
  private readonly api = inject(DocenteCursosApi);
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  readonly leccion = input.required<LeccionPrivada>();
  readonly moduloId = input.required<number>();
  readonly editable = input(false);
  readonly bloqueado = input(false);
  /** Sin función de guardado (revisión del administrador) la lectura solo se consulta. */
  readonly guardarFn = input<(moduloId: number, id: number, datos: DatosLeccion) => Promise<CursoDetalle>>();

  readonly actualizado = output<CursoDetalle>();
  readonly ocupado = output<boolean>();
  readonly recargar = output<void>();
  /** `true` mientras hay cambios sin guardar en los bloques. */
  readonly pendiente = output<boolean>();

  protected readonly p = new Peticion();
  protected readonly maximo = MAX_BLOQUES;
  protected readonly nombres: Record<TipoBloque, string> = { texto: 'Texto', imagen: 'Imagen / Infografía', destacado: 'Destacado' };
  protected readonly tipos: readonly TipoBloque[] = ['texto', 'imagen', 'destacado'];
  protected readonly abierto = signal(false);
  protected readonly enPrevia = signal(false);
  /** Clave del bloque cuya imagen se está subiendo. */
  protected readonly subiendo = signal<number | null>(null);
  protected readonly bloques = signal<BloqueEditable[]>([]);
  /** Lo que se vería ahora mismo; los bloques aún sin imagen o sin texto no se dibujan. */
  protected readonly previa = computed(() =>
    this.bloques().map(aBloque).filter((b) => (b.tipo === 'imagen' ? b.url : b.cuerpo)),
  );
  private claves = 0;

  ngOnInit(): void {
    // Una lectura recién creada abre su editor para empezar a añadir bloques.
    if (this.editable() && !this.leccion().bloques?.length) this.abrir();
  }

  protected abrir(): void {
    this.p.limpiar();
    this.bloques.set((this.leccion().bloques ?? []).map((b) => ({ ...VACIO, ...b, clave: ++this.claves })));
    this.abierto.set(true);
  }

  protected cerrar(): void {
    this.abierto.set(false);
    this.enPrevia.set(false);
    this.bloques.set([]);
    this.p.campos.set({});
    this.p.error.set('');
    this.pendiente.emit(false);
  }

  protected agregar(tipo: TipoBloque): void {
    if (this.bloques().length >= MAX_BLOQUES) return;
    const clave = ++this.claves;
    this.enPrevia.set(false);
    this.modificar((lista) => [...lista, { ...VACIO, tipo, clave }]);
    this.enfocar(`#${this.idBloque(clave)} .control`);
  }

  protected quitar(indice: number): void {
    this.p.campos.set({});
    this.modificar((lista) => lista.filter((_, i) => i !== indice));
  }

  protected mover(indice: number, paso: -1 | 1, boton: HTMLElement): void {
    const destino = indice + paso;
    if (destino < 0 || destino >= this.bloques().length) return;
    this.p.campos.set({});
    this.modificar((lista) => {
      const copia = [...lista];
      [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
      return copia;
    });
    // Al recolocar el bloque el navegador puede soltar el foco: se devuelve para seguir moviéndolo con el teclado.
    afterNextRender(() => boton.focus(), { injector: this.injector });
  }

  protected editar(clave: number, campo: keyof Campos, evento: Event): void {
    this.escribir(clave, { [campo]: (evento.target as HTMLInputElement).value });
  }

  protected async subir(clave: number, evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo || this.subiendo() !== null) return;
    if (!TIPOS_IMAGEN.includes(archivo.type)) return this.errorImagen(clave, `«${archivo.name}» no es JPG, PNG ni WebP.`);
    if (archivo.size > MAX_IMAGEN_BYTES) return this.errorImagen(clave, `«${archivo.name}» supera el máximo de 2 MB.`);
    this.errorImagen(clave, '');
    this.subiendo.set(clave);
    try {
      this.escribir(clave, { url: await this.api.subirImagenLectura(archivo) });
    } catch (error) {
      this.errorImagen(clave, mensajeDeError(error, 'Subir la imagen'));
    } finally {
      this.subiendo.set(null);
    }
  }

  protected error(indice: number, campo: keyof Campos): string {
    return this.p.campos()[`bloques.${indice}.${campo}`] ?? '';
  }

  protected idBloque(clave: number): string {
    return `lectura-${this.leccion().id}-bloque-${clave}`;
  }

  protected async guardar(): Promise<void> {
    const guardarFn = this.guardarFn();
    if (!guardarFn || !this.editable() || this.bloqueado() || this.p.ocupada() || this.subiendo() !== null) return;
    const errores = this.validar();
    this.p.campos.set(errores);
    if (Object.keys(errores).length > 0) {
      this.p.error.set('Completa los bloques marcados antes de guardar.');
      this.enPrevia.set(false);
      this.enfocar('[aria-invalid="true"]');
      return;
    }

    const { id, titulo, orden } = this.leccion();
    const bloques = this.bloques().map(aBloque);
    this.ocupado.emit(true);
    await this.p.ejecutar(
      () => guardarFn(this.moduloId(), id, { titulo, orden, tipo: 'LECTURA', bloques }),
      (curso) => {
        this.cerrar();
        this.actualizado.emit(curso);
      },
      'Lectura guardada.',
    );
    // Un rechazo del servidor señala el bloque: se vuelve a los campos para que el error se vea.
    if (this.p.error()) this.enPrevia.set(false);
    this.ocupado.emit(false);
  }

  /** Solo lo imprescindible; el formato (enlaces, HTML) lo decide el servidor y vuelve junto a cada campo. */
  private validar(): Record<string, string> {
    const errores: Record<string, string> = {};
    this.bloques().forEach((b, i) => {
      if (b.tipo === 'imagen') {
        if (!b.url.trim()) errores[`bloques.${i}.url`] = 'Sube una imagen o pega su enlace.';
        if (!b.alt.trim()) errores[`bloques.${i}.alt`] = 'Describe la imagen para quien no puede verla.';
      } else if (!b.cuerpo.trim()) {
        errores[`bloques.${i}.cuerpo`] = 'Escribe el texto del bloque.';
      }
    });
    return errores;
  }

  private escribir(clave: number, cambios: Partial<Campos>): void {
    this.modificar((lista) => lista.map((b) => (b.clave === clave ? { ...b, ...cambios } : b)));
  }

  private modificar(cambio: (lista: BloqueEditable[]) => BloqueEditable[]): void {
    this.bloques.update(cambio);
    this.pendiente.emit(true);
  }

  private errorImagen(clave: number, mensaje: string): void {
    const indice = this.bloques().findIndex((b) => b.clave === clave);
    this.p.campos.update((campos) => ({ ...campos, [`bloques.${indice}.url`]: mensaje }));
  }

  private enfocar(selector: string): void {
    afterNextRender(() => this.raiz.nativeElement.querySelector<HTMLElement>(selector)?.focus(), { injector: this.injector });
  }
}
