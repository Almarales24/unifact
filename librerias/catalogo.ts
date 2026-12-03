import { useMemo, useSyncExternalStore } from "react";
import { productosDePrueba } from "@/librerias/productosDePrueba";
import type { MovimientoDeInventario, TipoDeAjuste } from "@/tipos/inventario";
import type { CambioDePrecio, Producto } from "@/tipos/producto";

// Almacenamiento temporal en el navegador: se reemplaza por Supabase.
const CLAVE_DE_ALMACEN = "unifact.catalogo";
const USUARIO_PENDIENTE = "Pendiente (se registra con el inicio de sesión real)";
const oyentes = new Set<() => void>();

export type EstadoDelCatalogo = {
  productos: Producto[];
  cambiosDePrecio: CambioDePrecio[];
  movimientos: MovimientoDeInventario[];
};

const TEXTO_INICIAL = JSON.stringify({
  productos: productosDePrueba,
  cambiosDePrecio: [],
  movimientos: [],
} satisfies EstadoDelCatalogo);

function suscribirse(oyente: () => void) {
  oyentes.add(oyente);
  window.addEventListener("storage", oyente);
  return () => {
    oyentes.delete(oyente);
    window.removeEventListener("storage", oyente);
  };
}

function leerTexto(): string {
  try {
    return window.localStorage.getItem(CLAVE_DE_ALMACEN) ?? TEXTO_INICIAL;
  } catch {
    return TEXTO_INICIAL;
  }
}

function leerTextoDelServidor(): string | null {
  return null; // en el servidor aún no se conoce el catálogo
}

function convertir(texto: string): EstadoDelCatalogo {
  try {
    const datos = JSON.parse(texto) as Partial<EstadoDelCatalogo> | null;
    return {
      productos: Array.isArray(datos?.productos) ? datos.productos : [],
      cambiosDePrecio: Array.isArray(datos?.cambiosDePrecio) ? datos.cambiosDePrecio : [],
      movimientos: Array.isArray(datos?.movimientos) ? datos.movimientos : [],
    };
  } catch {
    return { productos: [], cambiosDePrecio: [], movimientos: [] };
  }
}

function guardar(estado: EstadoDelCatalogo): boolean {
  try {
    window.localStorage.setItem(CLAVE_DE_ALMACEN, JSON.stringify(estado));
  } catch {
    return false;
  }
  oyentes.forEach((oyente) => oyente());
  return true;
}

export function useCatalogo(): EstadoDelCatalogo | null {
  const texto = useSyncExternalStore<string | null>(
    suscribirse,
    leerTexto,
    leerTextoDelServidor
  );
  return useMemo(() => (texto === null ? null : convertir(texto)), [texto]);
}

// Crea el producto si no existe y lo actualiza si ya existe.
// Si cambia el precio de venta, deja el cambio registrado (RNF-03).
export function guardarProducto(producto: Producto): boolean {
  const estado = convertir(leerTexto());
  const anterior = estado.productos.find(
    (item) => item.codigoDeBarras === producto.codigoDeBarras
  );

  const productos = anterior
    ? estado.productos.map((item) =>
        item.codigoDeBarras === producto.codigoDeBarras ? producto : item
      )
    : [...estado.productos, producto];

  const cambiosDePrecio =
    anterior && anterior.precioDeVenta !== producto.precioDeVenta
      ? [
          {
            codigoDeBarras: producto.codigoDeBarras,
            nombre: producto.nombre,
            precioAnterior: anterior.precioDeVenta,
            precioNuevo: producto.precioDeVenta,
            fechaIso: new Date().toISOString(),
            usuario: USUARIO_PENDIENTE,
          },
          ...estado.cambiosDePrecio,
        ]
      : estado.cambiosDePrecio;

  return guardar({ ...estado, productos, cambiosDePrecio });
}

type SalidaDeProducto = { codigoDeBarras: string; cantidad: number };

// Descuenta las unidades vendidas. Si algún producto no tiene suficientes, no cambia nada.
export function descontarExistencias(salidas: SalidaDeProducto[]): boolean {
  const estado = convertir(leerTexto());

  for (const { codigoDeBarras, cantidad } of salidas) {
    const producto = estado.productos.find((item) => item.codigoDeBarras === codigoDeBarras);
    if (!producto || producto.stockActual < cantidad) return false;
  }

  const productos = estado.productos.map((producto) => {
    const salida = salidas.find((item) => item.codigoDeBarras === producto.codigoDeBarras);
    return salida ? { ...producto, stockActual: producto.stockActual - salida.cantidad } : producto;
  });

  return guardar({ ...estado, productos });
}

// Devuelve las unidades al inventario (si la venta no se pudo registrar).
export function reponerExistencias(salidas: SalidaDeProducto[]): boolean {
  const estado = convertir(leerTexto());

  const productos = estado.productos.map((producto) => {
    const salida = salidas.find((item) => item.codigoDeBarras === producto.codigoDeBarras);
    return salida ? { ...producto, stockActual: producto.stockActual + salida.cantidad } : producto;
  });

  return guardar({ ...estado, productos });
}

// Suma o resta existencias a mano y deja el movimiento registrado (RNF-03).
export function ajustarExistencias(
  codigoDeBarras: string,
  tipo: TipoDeAjuste,
  cantidad: number,
  motivo: string
): boolean {
  if (!Number.isInteger(cantidad) || cantidad <= 0) return false;

  const estado = convertir(leerTexto());
  const producto = estado.productos.find((item) => item.codigoDeBarras === codigoDeBarras);
  if (!producto) return false;

  const despues =
    tipo === "entrada" ? producto.stockActual + cantidad : producto.stockActual - cantidad;
  if (despues < 0) return false;

  const movimiento: MovimientoDeInventario = {
    codigoDeBarras,
    nombre: producto.nombre,
    tipo,
    cantidad,
    motivo: motivo.trim(),
    existenciasAntes: producto.stockActual,
    existenciasDespues: despues,
    fechaIso: new Date().toISOString(),
    usuario: USUARIO_PENDIENTE,
  };

  const productos = estado.productos.map((item) =>
    item.codigoDeBarras === codigoDeBarras ? { ...item, stockActual: despues } : item
  );

  return guardar({ ...estado, productos, movimientos: [movimiento, ...estado.movimientos] });
}