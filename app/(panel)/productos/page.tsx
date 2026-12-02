"use client";

import { useState } from "react";
import { guardarProducto, useCatalogo } from "@/librerias/catalogo";
import { formatearPesos } from "@/librerias/impuestos";
import {
  datosDesdeProducto,
  datosVacios,
  validarProducto,
  type DatosDelProducto,
  type ErroresDeProducto,
} from "@/librerias/validacionesDeProducto";
import type { Producto } from "@/tipos/producto";

type PropiedadesDeCampo = {
  nombre: keyof DatosDelProducto;
  etiqueta: string;
  valor: string;
  error?: string;
  alCambiar: (nombre: keyof DatosDelProducto, valor: string) => void;
  numerico?: boolean;
  deshabilitado?: boolean;
  lista?: string;
};

function Campo({
  nombre,
  etiqueta,
  valor,
  error,
  alCambiar,
  numerico,
  deshabilitado,
  lista,
}: PropiedadesDeCampo) {
  const idDelCampo = `producto-${nombre}`;
  const idDelError = `error-${idDelCampo}`;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={idDelCampo} className="font-semibold">
        {etiqueta}
      </label>
      <input
        id={idDelCampo}
        type="text"
        inputMode={numerico ? "decimal" : undefined}
        list={lista}
        autoComplete="off"
        disabled={deshabilitado}
        value={valor}
        onChange={(evento) => alCambiar(nombre, evento.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? idDelError : undefined}
        className="min-h-12 rounded-lg border border-borde px-3 disabled:bg-fondo disabled:text-texto-suave"
      />
      {error && (
        <p id={idDelError} role="alert" className="text-sm text-peligro">
          {error}
        </p>
      )}
    </div>
  );
}

function formatearFecha(fechaIso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(new Date(fechaIso));
}

export default function PaginaProductos() {
  const catalogo = useCatalogo();
  const [datos, setDatos] = useState<DatosDelProducto>(datosVacios);
  const [errores, setErrores] = useState<ErroresDeProducto>({});
  const [productoEnEdicion, setProductoEnEdicion] = useState<Producto | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [errorAlGuardar, setErrorAlGuardar] = useState("");
  const [busqueda, setBusqueda] = useState("");

  if (catalogo === null) {
    return (
      <>
        <h1 className="text-3xl font-bold">Productos</h1>
        <p role="status" className="mt-2 text-texto-suave">
          Cargando los productos…
        </p>
      </>
    );
  }

  const { productos, cambiosDePrecio } = catalogo;
  const categorias = [...new Set(productos.map((producto) => producto.categoria))];

  const textoBuscado = busqueda.trim().toLowerCase();
  const productosVisibles = textoBuscado
    ? productos.filter(
        (producto) =>
          producto.nombre.toLowerCase().includes(textoBuscado) ||
          producto.categoria.toLowerCase().includes(textoBuscado) ||
          producto.codigoDeBarras.toLowerCase().includes(textoBuscado)
      )
    : productos;

  function cambiarCampo(nombre: keyof DatosDelProducto, valor: string) {
    setDatos((actuales) => ({ ...actuales, [nombre]: valor }));
    setErrores((actuales) => ({ ...actuales, [nombre]: undefined }));
    setMensaje("");
    setErrorAlGuardar("");
  }

  function reiniciarFormulario() {
    setDatos(datosVacios);
    setErrores({});
    setProductoEnEdicion(null);
  }

  function empezarEdicion(producto: Producto) {
    setProductoEnEdicion(producto);
    setDatos(datosDesdeProducto(producto));
    setErrores({});
    setMensaje("");
    setErrorAlGuardar("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function manejarEnvio(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setMensaje("");
    setErrorAlGuardar("");

    const resultado = validarProducto(datos, productos, productoEnEdicion ?? undefined);
    if (!resultado.valido) {
      setErrores(resultado.errores);
      return;
    }

    if (!guardarProducto(resultado.producto)) {
      setErrorAlGuardar("No se pudo guardar el producto. Revisa que el navegador permita guardar datos.");
      return;
    }

    setMensaje(
      productoEnEdicion
        ? `Cambios guardados en ${resultado.producto.nombre}.`
        : `Producto ${resultado.producto.nombre} creado.`
    );
    reiniciarFormulario();
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Productos</h1>
      <p className="mt-1 text-texto-suave">Crea y edita los productos y sus precios.</p>

      <form
        onSubmit={manejarEnvio}
        noValidate
        className="mt-4 flex flex-col gap-4 rounded-xl border border-borde bg-superficie p-4"
      >
        <h2 className="text-xl font-bold">
          {productoEnEdicion ? `Editar: ${productoEnEdicion.nombre}` : "Nuevo producto"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            nombre="codigoDeBarras"
            etiqueta="Código de barras"
            valor={datos.codigoDeBarras}
            error={errores.codigoDeBarras}
            alCambiar={cambiarCampo}
            deshabilitado={productoEnEdicion !== null}
          />
          <Campo
            nombre="nombre"
            etiqueta="Nombre"
            valor={datos.nombre}
            error={errores.nombre}
            alCambiar={cambiarCampo}
          />
          <Campo
            nombre="categoria"
            etiqueta="Categoría"
            valor={datos.categoria}
            error={errores.categoria}
            alCambiar={cambiarCampo}
            lista="categorias-existentes"
          />
          <Campo
            nombre="gradoAlcoholico"
            etiqueta="Grado de alcohol (%)"
            valor={datos.gradoAlcoholico}
            error={errores.gradoAlcoholico}
            alCambiar={cambiarCampo}
            numerico
          />
          <Campo
            nombre="costo"
            etiqueta="Costo (pesos)"
            valor={datos.costo}
            error={errores.costo}
            alCambiar={cambiarCampo}
            numerico
          />
          <Campo
            nombre="precioDeVenta"
            etiqueta="Precio de venta, antes de impuestos (pesos)"
            valor={datos.precioDeVenta}
            error={errores.precioDeVenta}
            alCambiar={cambiarCampo}
            numerico
          />
          <Campo
            nombre="porcentajeIva"
            etiqueta="IVA (%) - opcional"
            valor={datos.porcentajeIva}
            error={errores.porcentajeIva}
            alCambiar={cambiarCampo}
            numerico
          />
          <Campo
            nombre="porcentajeConsumo"
            etiqueta="Impuesto al consumo (%) - opcional"
            valor={datos.porcentajeConsumo}
            error={errores.porcentajeConsumo}
            alCambiar={cambiarCampo}
            numerico
          />
          <Campo
            nombre="stockMinimo"
            etiqueta="Stock mínimo (unidades)"
            valor={datos.stockMinimo}
            error={errores.stockMinimo}
            alCambiar={cambiarCampo}
            numerico
          />
          {!productoEnEdicion && (
            <Campo
              nombre="stockInicial"
              etiqueta="Existencias iniciales (unidades)"
              valor={datos.stockInicial}
              error={errores.stockInicial}
              alCambiar={cambiarCampo}
              numerico
            />
          )}
        </div>

        <datalist id="categorias-existentes">
          {categorias.map((categoria) => (
            <option key={categoria} value={categoria} />
          ))}
        </datalist>

        <p className="text-sm text-texto-suave">
          Los porcentajes de IVA y de impuesto al consumo vienen con valores de prueba: confírmalos con
          un contador.
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="min-h-12 rounded-lg bg-primario px-6 font-semibold text-primario-texto"
          >
            {productoEnEdicion ? "Guardar cambios" : "Crear producto"}
          </button>
          {productoEnEdicion && (
            <button
              type="button"
              onClick={reiniciarFormulario}
              className="min-h-12 rounded-lg border border-borde px-6 font-semibold"
            >
              Cancelar
            </button>
          )}
        </div>

        {errorAlGuardar && (
          <p role="alert" className="font-semibold text-peligro">
            {errorAlGuardar}
          </p>
        )}
        {mensaje && (
          <p role="status" className="font-semibold text-exito">
            {mensaje}
          </p>
        )}
      </form>

      <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
        <h2 className="text-xl font-bold">Productos registrados</h2>

        <div className="mt-3 flex flex-col gap-1">
          <label htmlFor="buscar-producto" className="font-semibold">
            Buscar por nombre, categoría o código
          </label>
          <input
            id="buscar-producto"
            type="text"
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            className="min-h-12 rounded-lg border border-borde px-3"
          />
        </div>

        {productosVisibles.length === 0 ? (
          <p className="mt-3 text-texto-suave">
            {productos.length === 0
              ? "Aún no hay productos registrados."
              : "Ningún producto coincide con la búsqueda."}
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[56rem] border-collapse text-left">
              <caption className="sr-only">Lista de productos con precios e impuestos</caption>
              <thead>
                <tr className="border-b border-borde text-sm text-texto-suave">
                  <th scope="col" className="py-2 pr-3">Código</th>
                  <th scope="col" className="py-2 pr-3">Nombre</th>
                  <th scope="col" className="py-2 pr-3">Categoría</th>
                  <th scope="col" className="py-2 pr-3 text-right">Alcohol</th>
                  <th scope="col" className="py-2 pr-3 text-right">Costo</th>
                  <th scope="col" className="py-2 pr-3 text-right">Precio</th>
                  <th scope="col" className="py-2 pr-3 text-right">IVA / Consumo</th>
                  <th scope="col" className="py-2 pr-3 text-right">Existencias</th>
                  <th scope="col" className="py-2">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {productosVisibles.map((producto) => (
                  <tr key={producto.codigoDeBarras} className="border-b border-borde">
                    <td className="py-2 pr-3 font-mono text-sm">{producto.codigoDeBarras}</td>
                    <td className="py-2 pr-3 font-semibold">{producto.nombre}</td>
                    <td className="py-2 pr-3">{producto.categoria}</td>
                    <td className="py-2 pr-3 text-right">{producto.gradoAlcoholico} %</td>
                    <td className="py-2 pr-3 text-right">{formatearPesos(producto.costo)}</td>
                    <td className="py-2 pr-3 text-right">{formatearPesos(producto.precioDeVenta)}</td>
                    <td className="py-2 pr-3 text-right">
                      {producto.porcentajeIva} % / {producto.porcentajeConsumo} %
                    </td>
                    <td className="py-2 pr-3 text-right">{producto.stockActual}</td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => empezarEdicion(producto)}
                        aria-label={`Editar ${producto.nombre}`}
                        className="min-h-12 rounded-lg border border-borde px-4"
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
        <h2 className="text-xl font-bold">Últimos cambios de precio</h2>
        {cambiosDePrecio.length === 0 ? (
          <p className="mt-2 text-texto-suave">Aún no se ha cambiado ningún precio.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {cambiosDePrecio.slice(0, 5).map((cambio) => (
              <li key={`${cambio.codigoDeBarras}-${cambio.fechaIso}`} className="border-b border-borde pb-2">
                <p className="font-semibold">{cambio.nombre}</p>
                <p className="text-sm text-texto-suave">
                  {formatearPesos(cambio.precioAnterior)} a {formatearPesos(cambio.precioNuevo)} ·{" "}
                  {formatearFecha(cambio.fechaIso)} · {cambio.usuario}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}