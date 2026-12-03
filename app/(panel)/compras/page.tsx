"use client";

import { useState } from "react";
import { useCatalogo } from "@/librerias/catalogo";
import { registrarCompra, useCompras } from "@/librerias/compras";
import { formatearPesos } from "@/librerias/impuestos";
import {
  calcularUnidades,
  datosDeCompraVacios,
  validarCompra,
  type DatosDeCompra,
  type ErroresDeCompra,
} from "@/librerias/validacionesDeCompra";
import type { Presentacion } from "@/tipos/compra";

const claseDeCampo = "min-h-12 rounded-lg border border-texto-suave bg-superficie px-3";

const formatoDeFecha = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

function Campo({
  id,
  etiqueta,
  error,
  children,
}: {
  id: string;
  etiqueta: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-semibold">
        {etiqueta}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-peligro">
          {error}
        </p>
      )}
    </div>
  );
}

export default function PaginaCompras() {
  const catalogo = useCatalogo();
  const compras = useCompras();
  const [datos, setDatos] = useState<DatosDeCompra>(datosDeCompraVacios);
  const [errores, setErrores] = useState<ErroresDeCompra>({});
  const [errorGeneral, setErrorGeneral] = useState("");
  const [mensaje, setMensaje] = useState("");

  if (catalogo === null || compras === null) {
    return (
      <>
        <h1 className="text-3xl font-bold">Compras</h1>
        <p className="mt-4 text-texto-suave">Cargando…</p>
      </>
    );
  }

  const productos = catalogo.productos;
  const unidades = calcularUnidades(datos);
  const costoEscrito = /^\d+$/.test(datos.costoTotal.trim()) ? Number(datos.costoTotal.trim()) : null;

  function cambiar(campo: keyof DatosDeCompra, valor: string) {
    setDatos((actuales) => ({ ...actuales, [campo]: valor }));
    setErrores((actuales) => ({ ...actuales, [campo]: undefined }));
    setErrorGeneral("");
    setMensaje("");
  }

  function guardarCompra(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const resultado = validarCompra(datos, productos);

    if (!resultado.valido) {
      setErrores(resultado.errores);
      return;
    }

    const guardada = registrarCompra({
      ...resultado.compra,
      fechaIso: new Date().toISOString(),
      usuario: "Pendiente (se registra con el inicio de sesión real)",
    });

    if (!guardada) {
      setErrorGeneral("No se pudo guardar la compra. Intenta de nuevo.");
      return;
    }

    setMensaje(
      `Compra guardada: entraron ${resultado.compra.unidadesTotales} unidades de ${resultado.compra.nombre}.`
    );
    setDatos(datosDeCompraVacios);
    setErrores({});
    setErrorGeneral("");
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Compras</h1>

      {mensaje && (
        <p role="status" className="mt-3 rounded-lg bg-exito-suave p-3 text-exito">
          {mensaje}
        </p>
      )}

      <form
        onSubmit={guardarCompra}
        noValidate
        className="mt-4 rounded-xl border border-borde bg-superficie p-4"
      >
        <h2 className="text-xl font-bold">Registrar compra</h2>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Campo id="producto-de-compra" etiqueta="Producto" error={errores.codigoDeBarras}>
            <select
              id="producto-de-compra"
              value={datos.codigoDeBarras}
              onChange={(evento) => cambiar("codigoDeBarras", evento.target.value)}
              aria-invalid={Boolean(errores.codigoDeBarras)}
              aria-describedby={errores.codigoDeBarras ? "producto-de-compra-error" : undefined}
              className={claseDeCampo}
            >
              <option value="">Elige un producto</option>
              {productos.map((producto) => (
                <option key={producto.codigoDeBarras} value={producto.codigoDeBarras}>
                  {producto.nombre}
                </option>
              ))}
            </select>
          </Campo>

          <Campo id="proveedor-de-compra" etiqueta="Proveedor" error={errores.proveedor}>
            <input
              id="proveedor-de-compra"
              type="text"
              value={datos.proveedor}
              onChange={(evento) => cambiar("proveedor", evento.target.value)}
              aria-invalid={Boolean(errores.proveedor)}
              aria-describedby={errores.proveedor ? "proveedor-de-compra-error" : undefined}
              className={claseDeCampo}
            />
          </Campo>

          <Campo id="presentacion-de-compra" etiqueta="Llegó por">
            <select
              id="presentacion-de-compra"
              value={datos.presentacion}
              onChange={(evento) => cambiar("presentacion", evento.target.value as Presentacion)}
              className={claseDeCampo}
            >
              <option value="unidades">Unidades sueltas</option>
              <option value="cajas">Cajas</option>
            </select>
          </Campo>

          <Campo
            id="cantidad-de-compra"
            etiqueta={datos.presentacion === "cajas" ? "Cantidad de cajas" : "Cantidad de unidades"}
            error={errores.cantidad}
          >
            <input
              id="cantidad-de-compra"
              type="text"
              inputMode="numeric"
              value={datos.cantidad}
              onChange={(evento) => cambiar("cantidad", evento.target.value)}
              aria-invalid={Boolean(errores.cantidad)}
              aria-describedby={errores.cantidad ? "cantidad-de-compra-error" : undefined}
              className={claseDeCampo}
            />
          </Campo>

          {datos.presentacion === "cajas" && (
            <Campo
              id="unidades-por-caja"
              etiqueta="Unidades por caja"
              error={errores.unidadesPorCaja}
            >
              <input
                id="unidades-por-caja"
                type="text"
                inputMode="numeric"
                value={datos.unidadesPorCaja}
                onChange={(evento) => cambiar("unidadesPorCaja", evento.target.value)}
                aria-invalid={Boolean(errores.unidadesPorCaja)}
                aria-describedby={errores.unidadesPorCaja ? "unidades-por-caja-error" : undefined}
                className={claseDeCampo}
              />
            </Campo>
          )}

          <Campo id="costo-de-compra" etiqueta="Costo total de la compra (pesos)" error={errores.costoTotal}>
            <input
              id="costo-de-compra"
              type="text"
              inputMode="numeric"
              value={datos.costoTotal}
              onChange={(evento) => cambiar("costoTotal", evento.target.value)}
              aria-invalid={Boolean(errores.costoTotal)}
              aria-describedby={errores.costoTotal ? "costo-de-compra-error" : undefined}
              className={claseDeCampo}
            />
          </Campo>
        </div>

        {unidades !== null && (
          <p aria-live="polite" className="mt-3 rounded-lg bg-superficie-suave p-3">
            Entrarán <strong>{unidades}</strong> unidades al inventario.
            {costoEscrito !== null && costoEscrito > 0 && (
              <> Costo por unidad: <strong>{formatearPesos(Math.round(costoEscrito / unidades))}</strong>.</>
            )}
          </p>
        )}

        {errorGeneral && (
          <p role="alert" className="mt-3 text-sm text-peligro">
            {errorGeneral}
          </p>
        )}

        <button
          type="submit"
          className="mt-4 min-h-12 rounded-lg bg-primario px-6 font-semibold text-primario-texto"
        >
          Guardar compra
        </button>
      </form>

      <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
        <h2 className="text-xl font-bold">Últimas compras</h2>

        {compras.length === 0 ? (
          <p className="mt-2 text-texto-suave">Aún no hay compras registradas.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {compras.slice(0, 10).map((compra) => (
              <li
                key={`${compra.fechaIso}-${compra.codigoDeBarras}`}
                className="rounded-lg bg-superficie-suave p-3"
              >
                <p className="font-semibold">
                  {compra.nombre}: +{compra.unidadesTotales} unidades
                  {compra.presentacion === "cajas"
                    ? ` (${compra.cantidad} cajas de ${compra.unidadesPorCaja})`
                    : ""}
                </p>
                <p className="text-sm text-texto-suave">
                  {compra.proveedor} · {formatearPesos(compra.costoTotal)} ·{" "}
                  {formatoDeFecha.format(new Date(compra.fechaIso))}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}