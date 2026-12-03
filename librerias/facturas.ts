import { useMemo, useSyncExternalStore } from "react";
import type { Factura } from "@/tipos/factura";

// Almacenamiento temporal en el navegador: se reemplaza por Supabase.
const CLAVE_DE_ALMACEN = "unifact.facturas";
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

function convertir(texto: string): Factura[] {
  try {
    const datos = JSON.parse(texto) as unknown;
    return Array.isArray(datos) ? (datos as Factura[]) : [];
  } catch {
    return [];
  }
}

function guardar(facturas: Factura[]): boolean {
  try {
    window.localStorage.setItem(CLAVE_DE_ALMACEN, JSON.stringify(facturas));
  } catch {
    return false;
  }
  oyentes.forEach((oyente) => oyente());
  return true;
}

// Devuelve las facturas de la más nueva a la más antigua.
export function useFacturas(): Factura[] | null {
  const texto = useSyncExternalStore<string | null>(suscribirse, leerTexto, leerTextoDelServidor);
  return useMemo(() => (texto === null ? null : convertir(texto)), [texto]);
}

export function guardarFactura(factura: Factura): boolean {
  return guardar([factura, ...convertir(leerTexto())]);
}