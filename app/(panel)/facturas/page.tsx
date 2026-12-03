"use client";

import { useState } from "react";
import { FacturaImprimible } from "@/componentes/FacturaImprimible";
import { useFacturas } from "@/librerias/facturas";
import { formatearPesos } from "@/librerias/impuestos";
import { nombresDeMedios } from "@/tipos/pago";

const formatoDeFecha = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

export default function PaginaFacturas() {
  const facturas = useFacturas();
  const [busqueda, setBusqueda] = useState("");
  const [numeroSeleccionado, setNumeroSeleccionado] = useState<string | null>(null);

  if (facturas === null) {
    return (
      <>
        <h1 className="text-3xl font-bold">Facturas</h1>
        <p className="mt-4 text-texto-suave">Cargando…</p>
      </>
    );
  }

  const seleccionada = facturas.find((factura) => factura.numero === numeroSeleccionado);

  if (seleccionada) {
    return (
      <>
        <h1 className="text-3xl font-bold">Factura {seleccionada.numero}</h1>

        <div className="mt-4">
          <FacturaImprimible factura={seleccionada} />
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-12 rounded-lg bg-primario px-6 font-semibold text-primario-texto"
          >
            Reimprimir factura
          </button>
          <button
            type="button"
            onClick={() => setNumeroSeleccionado(null)}
            className="min-h-12 rounded-lg border border-borde bg-superficie px-6 font-semibold"
          >
            Volver al listado
          </button>
        </div>
      </>
    );
  }

  const textoBuscado = busqueda.trim().toLowerCase();
  const visibles = facturas.filter((factura) =>
    factura.numero.toLowerCase().includes(textoBuscado)
  );

  return (
    <>
      <h1 className="text-3xl font-bold">Facturas</h1>

      <div className="mt-4 flex flex-col gap-1">
        <label htmlFor="busqueda-de-facturas" className="font-semibold">
          Buscar por número de factura
        </label>
        <input
          id="busqueda-de-facturas"
          type="text"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
          className="min-h-12 rounded-lg border border-texto-suave bg-superficie px-3"
        />
      </div>

      <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
        <h2 className="text-xl font-bold">Facturas emitidas</h2>

        {facturas.length === 0 ? (
          <p className="mt-2 text-texto-suave">Aún no se ha emitido ninguna factura.</p>
        ) : visibles.length === 0 ? (
          <p className="mt-2 text-texto-suave">No se encontró ninguna factura con ese número.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-borde text-sm text-texto-suave">
                  <th scope="col" className="py-2 pr-3">Número</th>
                  <th scope="col" className="py-2 pr-3">Fecha</th>
                  <th scope="col" className="py-2 pr-3">Pago</th>
                  <th scope="col" className="py-2 pr-3 text-right">Total</th>
                  <th scope="col" className="py-2">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((factura) => {
                  const medios = [...new Set(factura.pagos.map((pago) => nombresDeMedios[pago.medio]))];
                  return (
                    <tr key={factura.numero} className="border-b border-borde">
                      <td className="py-2 pr-3 font-semibold">{factura.numero}</td>
                      <td className="py-2 pr-3">{formatoDeFecha.format(new Date(factura.fechaIso))}</td>
                      <td className="py-2 pr-3">{medios.join(", ")}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">
                        {formatearPesos(factura.totales.total)}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => setNumeroSeleccionado(factura.numero)}
                          aria-label={`Ver factura ${factura.numero}`}
                          className="min-h-12 rounded-lg border border-borde px-4 font-semibold"
                        >
                          Ver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}