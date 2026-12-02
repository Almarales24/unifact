import type { Producto } from "@/tipos/producto";

export type DatosDelProducto = {
  codigoDeBarras: string;
  nombre: string;
  categoria: string;
  gradoAlcoholico: string;
  costo: string;
  precioDeVenta: string;
  porcentajeIva: string;
  porcentajeConsumo: string;
  stockInicial: string;
  stockMinimo: string;
};

export type ErroresDeProducto = Partial<Record<keyof DatosDelProducto, string>>;

export type ResultadoDeValidacion =
  | { valido: true; producto: Producto }
  | { valido: false; errores: ErroresDeProducto };

// Valores sugeridos: confirma los porcentajes de impuestos con un contador.
// Impuestos opcionales: el vendedor ya fija el precio final. Déjalos en 0 si no aplican.
export const datosVacios: DatosDelProducto = {
  codigoDeBarras: "",
  nombre: "",
  categoria: "",
  gradoAlcoholico: "",
  costo: "",
  precioDeVenta: "",
  porcentajeIva: "0",
  porcentajeConsumo: "0",
  stockInicial: "0",
  stockMinimo: "5",
};

export function datosDesdeProducto(producto: Producto): DatosDelProducto {
  return {
    codigoDeBarras: producto.codigoDeBarras,
    nombre: producto.nombre,
    categoria: producto.categoria,
    gradoAlcoholico: String(producto.gradoAlcoholico),
    costo: String(producto.costo),
    precioDeVenta: String(producto.precioDeVenta),
    porcentajeIva: String(producto.porcentajeIva),
    porcentajeConsumo: String(producto.porcentajeConsumo),
    stockInicial: "0",
    stockMinimo: String(producto.stockMinimo),
  };
}

function leerEntero(texto: string): number | null {
  const limpio = texto.trim();
  return /^\d+$/.test(limpio) ? Number(limpio) : null;
}

function leerDecimal(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(limpio) ? Number(limpio) : null;
}

export function validarProducto(
  datos: DatosDelProducto,
  productosExistentes: Producto[],
  productoEnEdicion?: Producto
): ResultadoDeValidacion {
  const errores: ErroresDeProducto = {};

  const codigo = datos.codigoDeBarras.trim();
  if (!productoEnEdicion) {
    if (!codigo) {
      errores.codigoDeBarras = "Escribe o escanea el código de barras.";
    } else if (!/^[A-Za-z0-9-]{3,20}$/.test(codigo)) {
      errores.codigoDeBarras = "Usa entre 3 y 20 letras, números o guiones, sin espacios.";
    } else if (productosExistentes.some((producto) => producto.codigoDeBarras === codigo)) {
      errores.codigoDeBarras = "Ya existe un producto con ese código.";
    }
  }

  const nombre = datos.nombre.trim();
  if (nombre.length < 3 || nombre.length > 80) {
    errores.nombre = "El nombre debe tener entre 3 y 80 caracteres.";
  }

  const categoria = datos.categoria.trim();
  if (!categoria) {
    errores.categoria = "Escribe la categoría (por ejemplo, Ron).";
  }

  const grado = leerDecimal(datos.gradoAlcoholico);
  if (grado === null || grado > 100) {
    errores.gradoAlcoholico = "Escribe el grado de alcohol entre 0 y 100 (por ejemplo, 29 o 4,5).";
  }

  const costo = leerEntero(datos.costo);
  if (costo === null) {
    errores.costo = "Escribe el costo en pesos, solo números.";
  }

  const precio = leerEntero(datos.precioDeVenta);
  if (precio === null || precio === 0) {
    errores.precioDeVenta = "Escribe el precio de venta en pesos, mayor que cero.";
  } else if (costo !== null && precio < costo) {
    errores.precioDeVenta = "El precio de venta no puede ser menor que el costo.";
  }

  const iva = leerDecimal(datos.porcentajeIva);
  if (iva === null || iva > 100) {
    errores.porcentajeIva = "Escribe un porcentaje de IVA entre 0 y 100.";
  }

  const consumo = leerDecimal(datos.porcentajeConsumo);
  if (consumo === null || consumo > 100) {
    errores.porcentajeConsumo = "Escribe un porcentaje de impuesto al consumo entre 0 y 100.";
  }

  const stockMinimo = leerEntero(datos.stockMinimo);
  if (stockMinimo === null) {
    errores.stockMinimo = "Escribe el stock mínimo (puede ser 0).";
  }

  const stockActual = productoEnEdicion ? productoEnEdicion.stockActual : leerEntero(datos.stockInicial);
  if (stockActual === null) {
    errores.stockInicial = "Escribe las existencias iniciales (puede ser 0).";
  }

  if (
    Object.keys(errores).length > 0 ||
    grado === null ||
    costo === null ||
    precio === null ||
    iva === null ||
    consumo === null ||
    stockMinimo === null ||
    stockActual === null
  ) {
    return { valido: false, errores };
  }

  return {
    valido: true,
    producto: {
      codigoDeBarras: productoEnEdicion ? productoEnEdicion.codigoDeBarras : codigo,
      nombre,
      categoria,
      gradoAlcoholico: grado,
      costo,
      precioDeVenta: precio,
      porcentajeIva: iva,
      porcentajeConsumo: consumo,
      stockActual,
      stockMinimo,
    },
  };
}