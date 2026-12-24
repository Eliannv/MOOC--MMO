import { HttpErrorResponse } from '@angular/common/http';
import { importProvidersFrom } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { ICONOS } from '../../../../shared/ui/marca/iconos';
import { CatalogoApi } from '../../catalogo.api';
import { AprendizajeApi } from '../../../aprendizaje/aprendizaje.api';
import { AuthService } from '../../../../core/auth/auth.service';
import { ResenasApi } from '../../resenas.api';
import { DetalleCurso } from './detalle-curso';

describe('Detalle público', () => {
  it('muestra curso no disponible ante 404 sin recurrir a datos demo', async () => {
    const api = { detalle: vi.fn().mockRejectedValue(new HttpErrorResponse({ status: 404 })) };
    TestBed.configureTestingModule({
      imports: [DetalleCurso],
      providers: [
        provideRouter([]),
        importProvidersFrom(LucideAngularModule.pick(ICONOS)),
        { provide: CatalogoApi, useValue: api },
        { provide: AprendizajeApi, useValue: { detalle: vi.fn() } },
        { provide: AuthService, useValue: { autenticado: () => false, tieneRol: () => false } },
      ],
    });
    const fixture = TestBed.createComponent(DetalleCurso);
    fixture.componentRef.setInput('id', '42');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cargando curso');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(api.detalle).toHaveBeenCalledWith('42');
    expect(fixture.nativeElement.textContent).toContain('Curso no disponible');
    expect(fixture.nativeElement.textContent).not.toContain('Introducción a Python');
  });

  async function ficha(extra: Record<string, unknown>) {
    const curso = {
      id: 42, titulo: 'Rutas de apoyo', subtitulo: '', descripcion: '', docente: 'Rosa Vera', docenteBio: null, nivel: 'PRINCIPIANTE', portadaUrl: null,
      categoria: { id: 1, nombre: 'Derechos', icono: 'users' }, calificacion: { promedio: null, total: 0 }, minutos: 0, modulos: 1, lecciones: 2,
      instructor: { nombre: 'Rosa Vera', especialidad: 'Derechos', fotoUrl: null, biografia: null, estudiantes: 0, cursosPublicados: 1, calificacion: { promedio: null, total: 0 } },
      objetivos: [], requisitos: [], enfoques: [], publicoObjetivo: null, duracionEstimadaMin: null, programa: null,
      temario: [{ id: 1, orden: 1, titulo: 'M', lecciones: [
        { id: 1, orden: 1, titulo: 'A', tipo: 'LECTURA', minutos: 0 }, { id: 2, orden: 2, titulo: 'B', tipo: 'LECTURA', minutos: 0 },
      ] }],
      ...extra,
    };
    TestBed.configureTestingModule({
      imports: [DetalleCurso],
      providers: [
        provideRouter([]),
        importProvidersFrom(LucideAngularModule.pick(ICONOS)),
        { provide: CatalogoApi, useValue: { detalle: vi.fn().mockResolvedValue(curso) } },
        { provide: AprendizajeApi, useValue: { detalle: vi.fn() } },
        { provide: ResenasApi, useValue: { listar: () => new Promise(() => undefined) } },
        { provide: AuthService, useValue: { autenticado: () => false, tieneRol: () => false } },
      ],
    });
    const fixture = TestBed.createComponent(DetalleCurso);
    fixture.componentRef.setInput('id', '42');
    fixture.detectChanges();
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('cuenta las lecturas y no muestra metadatos vacíos', async () => {
    const el = await ficha({});
    expect(el.querySelector('.lateral .incluye')?.textContent).toContain('2 lecturas visuales');
    expect(el.querySelector('.temario-resumen')?.textContent).toContain('2 lecturas');
    expect(el.querySelector('.enfoque')).toBeNull();
    expect(el.textContent).not.toContain('Duración estimada');
  });

  it('muestra enfoques, público, programa y duración estimada cuando existen', async () => {
    const el = await ficha({ enfoques: ['Derechos', 'Género'], publicoObjetivo: 'Emprendedoras', programa: 'Casa de Acogida Teresita', duracionEstimadaMin: 90 });
    expect([...el.querySelectorAll('.enfoque .chip')].map((c) => c.textContent)).toEqual(['Derechos', 'Género']);
    expect(el.querySelector('.enfoque dl')?.textContent).toContain('Emprendedoras');
    expect(el.querySelector('.enfoque dl')?.textContent).toContain('Casa de Acogida Teresita');
    expect(el.querySelector('.lateral .incluye')?.textContent).toContain('Duración estimada: 1 h 30 min');
    expect(el.querySelector('.meta')?.textContent).toContain('1 h 30 min');
  });
});
