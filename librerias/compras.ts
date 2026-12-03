import { useMemo, useSyncExternalStore } from "react";
import { ajustarExistencias } from "@/librerias/catalogo";
import type { CompraRegistrada } from "@/tipos/compra";

// Almacenamiento temporal en el navegador: se reemplaza por Supabase.
const CLAVE_DE_ALMACEN = "unifact.compras";
const oyentes = new Set<() => void>();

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
    return window.localStorage.getItem(CLAVE_DE_ALMACEN) ?? "[]";
  } catch {
    return "[]";
  }
}

function leerTextoDelServidor(): string | null {
  return null;
}

function convertir(texto: string): CompraRegistrada[] {
  try {
    const datos = JSON.parse(texto) as unknown;
    return Array.isArray(datos) ? (datos as CompraRegistrada[]) : [];
  } catch {
    return [];
  }
}

function guardar(compras: CompraRegistrada[]): boolean {
  try {
    window.localStorage.setItem(CLAVE_DE_ALMACEN, JSON.stringify(compras));
  } catch {
    return false;
  }
  oyentes.forEach((oyente) => oyente());
  return true;
}

export function useCompras(): CompraRegistrada[] | null {
  const texto = useSyncExternalStore<string | null>(suscribirse, leerTexto, leerTextoDelServidor);
  return useMemo(() => (texto === null ? null : convertir(texto)), [texto]);
}

// Suma las unidades al inventario y guarda la compra en el historial.
export function registrarCompra(compra: CompraRegistrada): boolean {
  const entraron = ajustarExistencias(
    compra.codigoDeBarras,
    "entrada",
    compra.unidadesTotales,
    `Compra a ${compra.proveedor}`
  );
  if (!entraron) return false;

  return guardar([compra, ...convertir(leerTexto())]);
}