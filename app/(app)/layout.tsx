import { FranjaPrueba } from "@/components/FranjaPrueba";
import { Revelacion, SCRIPT_REVELACION } from "@/components/Revelacion";

// Todas las pantallas de la app (Vendo y Compro). La página de
// presentación (/) usa su propio ancho; aquí la app va en columna de
// celular: en celular ocupa todo, en PC queda centrada como teléfono.
export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-screen w-full max-w-md bg-fondo pb-[calc(7rem+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] shadow-xl">
      {/* Revelación del logo: una vez por visita (ver components/Revelacion.tsx) */}
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_REVELACION }} />
      <Revelacion />
      <FranjaPrueba />
      {children}
    </main>
  );
}
