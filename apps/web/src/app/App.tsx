export function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-amber-50 px-6 py-16 text-stone-900">
      <section className="w-full max-w-2xl rounded-3xl border border-amber-200 bg-white p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-800">
          Bem-vindo à
        </p>
        <h1 className="mt-3 text-5xl font-bold tracking-tight">PaDiaria</h1>
        <p className="mt-6 text-lg leading-relaxed text-stone-600">
          Estamos a preparar um espaço para personalizar os seus bolos e
          acompanhar as suas encomendas.
        </p>
        <p className="mt-8 inline-block rounded-full bg-amber-100 px-4 py-2 text-sm font-medium text-amber-900">
          Em desenvolvimento
        </p>
      </section>
    </main>
  );
}
