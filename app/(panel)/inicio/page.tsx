"use client";

import { useCatalogo } from "@/librerias/catalogo";

export default function PaginaInicio() {
  const catalogo = useCatalogo();

  if (catalogo === null) {
    return (
      <>
        <h1 className="text-3xl font-bold">Inicio</h1>
        <p className="mt-4 text-texto-suave">Cargando…</p>
      </>
    );
  }

  const productos = catalogo.productos;
  const agotados = productos.filter((producto) => producto.stockActual <= 0);
  const bajoElMinimo = productos
    .filter((producto) => producto.stockActual <= producto.stockMinimo)
    .sort((a, b) => a.stockActual - b.stockActual);

  return (
    <>
      <h1 className="text-3xl font-bold">Inicio</h1>

      <dl className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-borde bg-superficie p-4">
          <dt className="text-sm text-texto-suave">Productos registrados</dt>
          <dd className="text-3xl font-bold">{productos.length}</dd>
        </div>
        <div className="rounded-xl border border-borde bg-superficie p-4">
          <dt className="text-sm text-texto-suave">Con stock bajo</dt>
          <dd className="text-3xl font-bold">{bajoElMinimo.length}</dd>
        </div>
        <div className="rounded-xl border border-borde bg-superficie p-4">
          <dt className="text-sm text-texto-suave">Agotados</dt>
          <dd className="text-3xl font-bold">{agotados.length}</dd>
        </div>
      </dl>

      <section
        aria-labelledby="titulo-alertas"
        className="mt-6 rounded-xl border border-borde bg-superficie p-4"
      >
        <h2 id="titulo-alertas" className="text-xl font-bold">
          Alertas de stock mínimo
        </h2>

        {bajoElMinimo.length === 0 ? (
          <p className="mt-2 rounded-lg bg-exito-suave p-3 text-exito">
            Todos los productos tienen existencias por encima del mínimo.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {bajoElMinimo.map((producto) => {
              const estaAgotado = producto.stockActual <= 0;
              return (
                <li
                  key={producto.codigoDeBarras}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-peligro-suave p-3"
                >
                  <span className="font-semibold">{producto.nombre}</span>
                  <span className="text-peligro">
                    {estaAgotado
                      ? "Agotado"
                      : `Quedan ${producto.stockActual} (mínimo ${producto.stockMinimo})`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}