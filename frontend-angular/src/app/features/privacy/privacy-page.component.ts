import { Component, EventEmitter, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CLOCK } from '../../kernel/index';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-privacy-page',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="min-h-screen bg-[var(--utopik-onyx)] text-[var(--utopik-platinum)] selection:bg-[var(--accent-lime)] selection:text-[var(--utopik-onyx)] font-sans flex flex-col justify-between">

      <!-- Top Navbar Global -->
      <header class="sticky top-0 z-40 w-full px-4 sm:px-8 lg:px-12 h-14 sm:h-16 flex items-center justify-between gap-4 bg-[var(--utopik-onyx)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] select-none shrink-0">
        <button 
          (click)="goBack.emit()"
          class="inline-flex items-center gap-2 text-xs font-semibold text-[#c5c6cc] hover:text-[var(--utopik-platinum)] transition group uppercase tracking-wider bg-transparent border-none cursor-pointer"
        >
          <lucide-icon name="arrow-left" class="h-4 w-4 group-hover:-translate-x-1 transition-transform"></lucide-icon>
          <span>Volver al inicio</span>
        </button>

        <div class="flex items-center gap-2">
          <span class="h-1.5 w-1.5 circle bg-[var(--accent-lime)]"></span>
          <span class="text-xs font-semibold text-[#a6a7ad] uppercase tracking-wider">
            Seguridad & Privacidad
          </span>
        </div>
      </header>

      <!-- Contenido Principal Minimalista -->
      <main class="relative z-10 max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-12 flex-1 w-full space-y-10 text-left">
        
        <!-- Cabecera Editorial -->
        <div class="space-y-3">
          <div class="flex items-center gap-2 text-[var(--accent-lime)] text-xs font-bold uppercase tracking-wider">
            <lucide-icon name="shield-check" class="h-4 w-4"></lucide-icon>
            <span>Transparencia y Seguridad</span>
          </div>

          <h1 class="text-3xl sm:text-4xl lg:text-5xl font-black text-[var(--utopik-platinum)] tracking-tight uppercase leading-tight">
            Políticas de Privacidad & Seguridad
          </h1>

          <p class="text-sm sm:text-base text-[#a6a7ad] leading-relaxed max-w-2xl">
            Detalles técnicos sobre el tratamiento de credenciales, arquitectura Zero-Knowledge y el funcionamiento de la autenticación directa con los servidores de la UTP.
          </p>
        </div>

        <!-- Principio Fundamental -->
        <div class="p-5 sm:p-6 r-card bg-[var(--utopik-carbon-black)] space-y-2">
          <div class="flex items-center gap-2.5 text-[var(--utopik-platinum)] font-bold text-sm sm:text-base">
            <lucide-icon name="check" class="h-5 w-5 text-[var(--accent-lime)] shrink-0"></lucide-icon>
            <span>Garantía Fundamental: Cero Almacenamiento de Contraseñas</span>
          </div>
          <p class="text-xs sm:text-sm text-[#c5c6cc] leading-relaxed pl-7">
            Esta plataforma <strong>nunca almacena, registra ni persiste tu contraseña institucional</strong> en ninguna base de datos, archivo ni servidor intermedio. Tus credenciales viajan de forma cifrada mediante HTTPS/TLS 1.3 exclusivamente hacia el proveedor oficial de identidad de la universidad.
          </p>
        </div>

        <!-- Secciones Estructuradas -->
        <div class="space-y-8 divide-y divide-[var(--border-subtle)]">
          
          <!-- Sección 01 -->
          <section class="pt-8 first:pt-0 space-y-3">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold tabular-nums text-[var(--accent-lime)] tracking-wider">01</span>
              <h2 class="text-base sm:text-lg font-bold text-[var(--utopik-platinum)] tracking-tight">
                Mecanismo de Autenticación Oficial (UTP SSO)
              </h2>
            </div>
            
            <p class="text-xs sm:text-sm text-[#a6a7ad] leading-relaxed">
              El proceso de validación se realiza en tiempo real contra el servidor central de identidad Keycloak de la universidad (<code class="text-[var(--utopik-platinum)] bg-[var(--surface-card)] px-1.5 py-0.5 r-control-xs text-xs font-sans tabular-nums">sso.utp.edu.pe</code>).
            </p>

            <ul class="space-y-2 text-xs sm:text-sm text-[#c5c6cc] pl-4 list-disc list-outside marker:text-[var(--accent-lime)]">
              <li>
                <strong>Cifrado TLS 1.3:</strong> La transmisión de datos se realiza a través de un canal seguro HTTPS de extremo a extremo.
              </li>
              <li>
                <strong>Tokens JWT Efímeros:</strong> Tras una autenticación exitosa, la universidad emite un token de acceso temporal (Bearer JWT) con tiempo de vida limitado. La contraseña se descarta de la memoria de inmediato.
              </li>
            </ul>
          </section>

          <!-- Sección 02 -->
          <section class="pt-8 space-y-3">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold tabular-nums text-[var(--accent-lime)] tracking-wider">02</span>
              <h2 class="text-base sm:text-lg font-bold text-[var(--utopik-platinum)] tracking-tight">
                Datos Sincronizados y su Finalidad
              </h2>
            </div>

            <p class="text-xs sm:text-sm text-[#a6a7ad] leading-relaxed">
              Para estructurar tu horario, asignaturas y facilitarte el contacto con compañeros de tu misma carrera, se sincronizan exclusivamente los siguientes datos académicos públicos:
            </p>

            <ul class="space-y-2 text-xs sm:text-sm text-[#c5c6cc] pl-4 list-disc list-outside marker:text-[var(--accent-lime)]">
              <li><strong>Código de Alumno</strong> (ej. U12345678) y Nombre completo.</li>
              <li><strong>Correo Institucional</strong> asignado por la universidad.</li>
              <li><strong>Carrera y Campus</strong> asignado para contextualizar recursos y grupos.</li>
              <li><strong>Horarios y Docentes</strong> inscritos en el periodo académico vigente.</li>
            </ul>
          </section>

          <!-- Sección 03 -->
          <section class="pt-8 space-y-3">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold tabular-nums text-[var(--accent-lime)] tracking-wider">03</span>
              <h2 class="text-base sm:text-lg font-bold text-[var(--utopik-platinum)] tracking-tight">
                Cifrado Local y Purga de Sesión
              </h2>
            </div>

            <p class="text-xs sm:text-sm text-[#a6a7ad] leading-relaxed">
              La sesión en tu navegador se mantiene de forma local en <code class="text-[var(--utopik-platinum)] bg-[var(--surface-card)] px-1.5 py-0.5 r-control-xs text-xs font-sans tabular-nums">localStorage</code>. Al presionar <strong>&quot;Cerrar Sesión&quot;</strong>, todos los tokens de acceso y registros temporales son purgados de forma irreversible e inmediata de tu dispositivo.
            </p>
          </section>

          <!-- Sección 04 -->
          <section class="pt-8 space-y-3">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold tabular-nums text-[var(--accent-lime)] tracking-wider">04</span>
              <h2 class="text-base sm:text-lg font-bold text-[var(--utopik-platinum)] tracking-tight">
                Cuota Responsable del Copiloto Académico IA
              </h2>
            </div>

            <p class="text-xs sm:text-sm text-[#a6a7ad] leading-relaxed">
              Con el objetivo de garantizar la disponibilidad equitativa de los modelos de inteligencia artificial para toda la comunidad estudiantil, se asigna una cuota diaria de consultas por estudiante que se renueva automáticamente a las 00:00 horas.
            </p>
          </section>

          <!-- Sección 05 -->
          <section class="pt-8 space-y-3">
            <div class="flex items-center gap-3">
              <span class="text-xs font-bold tabular-nums text-[var(--accent-lime)] tracking-wider">05</span>
              <h2 class="text-base sm:text-lg font-bold text-[var(--utopik-platinum)] tracking-tight">
                Declaración de Independencia y Propiedad Intelectual
              </h2>
            </div>

            <p class="text-xs sm:text-sm text-[#a6a7ad] leading-relaxed">
              Esta plataforma es una herramienta tecnológica independiente desarrollada por y para estudiantes. No constituye un servicio oficial operado ni administrado directamente por la administración de la Universidad Tecnológica del Perú (UTP). Todos los nombres de marcas e instituciones pertenecen a sus respectivos titulares.
            </p>
          </section>

        </div>

        <!-- Botón de Retorno -->
        <div class="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            (click)="goBack.emit()"
            class="inline-flex items-center gap-2 px-6 py-3 r-button bg-[var(--accent-lime)] hover:bg-[var(--accent-lime-hover)] text-[var(--utopik-onyx)] font-bold text-xs uppercase tracking-wider transition active:scale-[0.98] shadow-none border-none cursor-pointer"
          >
            <span>Volver a la Plataforma</span>
            <lucide-icon name="arrow-right" class="h-4 w-4 text-[var(--utopik-onyx)]"></lucide-icon>
          </button>

          <span class="text-xs text-[#9a9ba3] tabular-nums">
            Última actualización: {{ year }}
          </span>
        </div>

      </main>

      <!-- Footer Global -->
      <footer class="relative z-10 w-full px-4 sm:px-8 lg:px-12 h-14 sm:h-16 flex items-center justify-between gap-3 text-xs text-[#9a9ba3] bg-[var(--utopik-onyx)] border-t border-[var(--border-subtle)] shrink-0">
        <div class="text-xs tabular-nums">
          © {{ year }} UTP.HORARIO / Políticas de Seguridad
        </div>
        <div class="text-xs font-medium uppercase tracking-wider text-[#9a9ba3]">
          HECHO PARA ESTUDIANTES
        </div>
      </footer>

    </div>
  `
})
export class PrivacyPageComponent {
  @Output() goBack = new EventEmitter<void>();

  /** Año real del reloj del kernel (sin fechas quemadas). */
  readonly year = inject(CLOCK).now().getFullYear();
}
