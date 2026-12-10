import { FranjaPrueba } from "@/components/FranjaPrueba";

// Todas las pantallas de la app (Vendo y Compro). La página de
// presentación (/) usa su propio ancho; aquí la app va en columna de
// celular: en celular ocupa todo, en PC queda centrada como teléfono.
export default function LayoutApp({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-screen w-full max-w-md bg-fondo pb-28 shadow-xl">
      <FranjaPrueba />
      {children}
    </main>
  );
}
