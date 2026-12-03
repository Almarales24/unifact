import type { CompraRegistrada, Presentacion } from "@/tipos/compra";
import type { Producto } from "@/tipos/producto";

export type DatosDeCompra = {
  codigoDeBarras: string;
  presentacion: Presentacion;
  cantidad: string;
  unidadesPorCaja: string;
  costoTotal: string;
  proveedor: string;
};

export type ErroresDeCompra = Partial<Record<keyof DatosDeCompra, string>>;

export type DatosValidosDeCompra = Omit<CompraRegistrada, "fechaIso" | "usuario">;

export type ResultadoDeCompra =
  | { valido: true; compra: DatosValidosDeCompra }
  | { valido: false; errores: ErroresDeCompra };

export const datosDeCompraVacios: DatosDeCompra = {
  codigoDeBarras: "",
  presentacion: "unidades",
  cantidad: "",
  unidadesPorCaja: "12",
  costoTotal: "",
  proveedor: "",
};

function leerEntero(texto: string): number | null {
  const limpio = texto.trim();
  return /^\d{1,9}$/.test(limpio) ? Number(limpio) : null;
}

// Unidades que entrarán al inventario (para mostrarlas antes de guardar).
export function calcularUnidades(datos: DatosDeCompra): number | null {
  const cantidad = leerEntero(datos.cantidad);
  if (cantidad === null || cantidad === 0) return null;
  if (datos.presentacion === "unidades") return cantidad;
  const porCaja = leerEntero(datos.unidadesPorCaja);
  if (porCaja === null || porCaja === 0) return null;
  return cantidad * porCaja;
}

export function validarCompra(datos: DatosDeCompra, productos: Producto[]): ResultadoDeCompra {
  const errores: ErroresDeCompra = {};

  const producto = productos.find((item) => item.codigoDeBarras === datos.codigoDeBarras);
  if (!producto) errores.codigoDeBarras = "Elige el producto que compraste.";

  const cantidad = leerEntero(datos.cantidad);
  if (cantidad === null || cantidad === 0) {
    errores.cantidad = "Escribe una cantidad entera mayor que cero.";
  }

  let unidadesPorCaja = 1;
  if (datos.presentacion === "cajas") {
    const porCaja = leerEntero(datos.unidadesPorCaja);
    if (porCaja === null || porCaja === 0 || porCaja > 1000) {
      errores.unidadesPorCaja = "Escribe cuántas unidades trae cada caja (entre 1 y 1000).";
    } else {
      unidadesPorCaja = porCaja;
    }
  }

  const costoTotal = leerEntero(datos.costoTotal);
  if (costoTotal === null || costoTotal === 0) {
    errores.costoTotal = "Escribe el costo total de la compra en pesos, solo números.";
  }

  const proveedor = datos.proveedor.trim();
  if (proveedor.length < 2 || proveedor.length > 60) {
    errores.proveedor = "Escribe el nombre del proveedor (entre 2 y 60 letras).";
  }

  if (!producto || cantidad === null || costoTotal === null || Object.keys(errores).length > 0) {
    return { valido: false, errores };
  }

  return {
    valido: true,
    compra: {
      codigoDeBarras: producto.codigoDeBarras,
      nombre: producto.nombre,
      proveedor,
      presentacion: datos.presentacion,
      cantidad,
      unidadesPorCaja,
      unidadesTotales: cantidad * unidadesPorCaja,
      costoTotal,
    },
  };
}