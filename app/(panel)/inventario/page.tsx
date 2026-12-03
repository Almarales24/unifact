"use client";

import { useState } from "react";
import { ajustarExistencias, useCatalogo } from "@/librerias/catalogo";
import type { TipoDeAjuste } from "@/tipos/inventario";
import type { Producto } from "@/tipos/producto";

function estadoDe(producto: Producto): "agotado" | "bajo" | "normal" {
  if (producto.stockActual <= 0) return "agotado";
  if (producto.stockActual <= producto.stockMinimo) return "bajo";
  return "normal";
}

const textosDeEstado = { agotado: "Agotado", bajo: "Stock bajo", normal: "Normal" } as const;
const clasesDeEstado = {
  agotado: "bg-peligro-suave text-peligro",
  bajo: "bg-amarillo text-amarillo-texto",
  normal: "bg-exito-suave text-exito",
} as const;

const formatoDeFecha = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

export default function PaginaInventario() {
  const catalogo = useCatalogo();
  const [busqueda, setBusqueda] = useState("");
  const [codigoSeleccionado, setCodigoSeleccionado] = useState<string | null>(null);
  const [tipo, setTipo] = useState<TipoDeAjuste>("entrada");
  const [cantidad, setCantidad] = useState("");
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  if (catalogo === null) {
    return (
      <>
        <h1 className="text-3xl font-bold">Inventario</h1>
        <p className="mt-4 text-texto-suave">Cargando…</p>
      </>
    );
  }

  const textoBuscado = busqueda.trim().toLowerCase();
  const productosVisibles = catalogo.productos.filter(
    (producto) =>
      producto.nombre.toLowerCase().includes(textoBuscado) ||
      producto.codigoDeBarras.includes(textoBuscado)
  );
  const seleccionado = catalogo.productos.find(
    (producto) => producto.codigoDeBarras === codigoSeleccionado
  );

  function abrirAjuste(producto: Producto) {
    setCodigoSeleccionado(producto.codigoDeBarras);
    setTipo("entrada");
    setCantidad("");
    setMotivo("");
    setError("");
    setMensaje("");
  }

  function cerrarAjuste() {
    setCodigoSeleccionado(null);
    setError("");
  }

  function guardarAjuste(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (!seleccionado) return;

    const textoCantidad = cantidad.trim();
    if (!/^\d+$/.test(textoCantidad) || Number(textoCantidad) === 0) {
      setError("Escribe una cantidad entera mayor que cero.");
      return;
    }
    const unidades = Number(textoCantidad);

    if (motivo.trim().length < 3) {
      setError("Escribe el motivo del ajuste (mínimo 3 letras).");
      return;
    }
    if (tipo === "salida" && unidades > seleccionado.stockActual) {
      setError(`Solo hay ${seleccionado.stockActual} unidades. No puedes restar más.`);
      return;
    }

    if (!ajustarExistencias(seleccionado.codigoDeBarras, tipo, unidades, motivo)) {
      setError("No se pudo guardar el ajuste. Intenta de nuevo.");
      return;
    }

    setMensaje(`Ajuste guardado para ${seleccionado.nombre}.`);
    setCodigoSeleccionado(null);
    setError("");
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Inventario</h1>

      <div className="mt-4 flex flex-col gap-1">
        <label htmlFor="busqueda-inventario" className="font-semibold">
          Buscar por nombre o código
        </label>
        <input
          id="busqueda-inventario"
          type="text"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
          className="min-h-12 rounded-lg border border-texto-suave bg-superficie px-3"
        />
      </div>

      {mensaje && (
        <p role="status" className="mt-3 rounded-lg bg-exito-suave p-3 text-exito">
          {mensaje}
        </p>
      )}

      {seleccionado && (
        <form
          onSubmit={guardarAjuste}
          className="mt-4 rounded-xl border border-borde bg-superficie p-4"
        >
          <h2 className="text-xl font-bold">Ajustar existencias</h2>
          <p className="mt-1 text-texto-suave">
            {seleccionado.nombre}: hay {seleccionado.stockActual} unidades.
          </p>

          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="tipo-de-ajuste" className="font-semibold">
                Tipo de ajuste
              </label>
              <select
                id="tipo-de-ajuste"
                value={tipo}
                onChange={(evento) => setTipo(evento.target.value as TipoDeAjuste)}
                className="min-h-12 rounded-lg border border-texto-suave bg-superficie px-3"
              >
                <option value="entrada">Entrada (suma)</option>
                <option value="salida">Salida (resta: rotura, pérdida)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="cantidad-del-ajuste" className="font-semibold">
                Cantidad
              </label>
              <input
                id="cantidad-del-ajuste"
                type="text"
                inputMode="numeric"
                value={cantidad}
                onChange={(evento) => setCantidad(evento.target.value)}
                className="min-h-12 rounded-lg border border-texto-suave bg-superficie px-3"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="motivo-del-ajuste" className="font-semibold">
                Motivo
              </label>
              <input
                id="motivo-del-ajuste"
                type="text"
                value={motivo}
                onChange={(evento) => setMotivo(evento.target.value)}
                className="min-h-12 rounded-lg border border-texto-suave bg-superficie px-3"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-sm text-peligro">
              {error}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="submit"
              className="min-h-12 rounded-lg bg-primario px-6 font-semibold text-primario-texto"
            >
              Guardar ajuste
            </button>
            <button
              type="button"
              onClick={cerrarAjuste}
              className="min-h-12 rounded-lg border border-borde bg-superficie px-6 font-semibold"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
        <h2 className="text-xl font-bold">Existencias</h2>

        {productosVisibles.length === 0 ? (
          <p className="mt-2 text-texto-suave">No se encontraron productos.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-borde text-sm text-texto-suave">
                  <th scope="col" className="py-2 pr-3">Producto</th>
                  <th scope="col" className="py-2 pr-3">Categoría</th>
                  <th scope="col" className="py-2 pr-3 text-right">Existencias</th>
                  <th scope="col" className="py-2 pr-3 text-right">Mínimo</th>
                  <th scope="col" className="py-2 pr-3">Estado</th>
                  <th scope="col" className="py-2">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {productosVisibles.map((producto) => {
                  const estado = estadoDe(producto);
                  return (
                    <tr key={producto.codigoDeBarras} className="border-b border-borde">
                      <td className="py-2 pr-3">
                        <p className="font-semibold">{producto.nombre}</p>
                        <p className="text-sm text-texto-suave">{producto.codigoDeBarras}</p>
                      </td>
                      <td className="py-2 pr-3">{producto.categoria}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{producto.stockActual}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{producto.stockMinimo}</td>
                      <td className="py-2 pr-3">
                        <span
                          className={`rounded-full px-3 py-1 text-sm font-semibold ${clasesDeEstado[estado]}`}
                        >
                          {textosDeEstado[estado]}
                        </span>
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => abrirAjuste(producto)}
                          aria-label={`Ajustar existencias de ${producto.nombre}`}
                          className="min-h-12 rounded-lg border border-borde px-4 font-semibold"
                        >
                          Ajustar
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

      <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
        <h2 className="text-xl font-bold">Últimos ajustes</h2>

        {catalogo.movimientos.length === 0 ? (
          <p className="mt-2 text-texto-suave">Aún no hay ajustes registrados.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {catalogo.movimientos.slice(0, 10).map((movimiento) => (
              <li
                key={`${movimiento.fechaIso}-${movimiento.codigoDeBarras}`}
                className="rounded-lg bg-superficie-suave p-3"
              >
                <p className="font-semibold">
                  {movimiento.nombre}: {movimiento.tipo === "entrada" ? "+" : "−"}
                  {movimiento.cantidad} ({movimiento.existenciasAntes} → {movimiento.existenciasDespues})
                </p>
                <p className="text-sm text-texto-suave">
                  {movimiento.motivo} · {formatoDeFecha.format(new Date(movimiento.fechaIso))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
