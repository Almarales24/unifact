import { useMemo, useSyncExternalStore } from "react";
import { ajustarExistencias } from "@/librerias/catalogo";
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

// Marca la factura como anulada (no se borra) y, si se pide, devuelve las unidades al inventario.
export function anularFactura(
    numero: string,
    motivo: string,
    devolverAlInventario: boolean
): boolean {
    const facturas = convertir(leerTexto());
    const factura = facturas.find((item) => item.numero === numero);
    const motivoLimpio = motivo.trim();

    if (!factura || factura.anulacion || motivoLimpio.length < 5) return false;

    if (devolverAlInventario) {
        for (const { producto, cantidad } of factura.lineas) {
            const devuelto = ajustarExistencias(
                producto.codigoDeBarras,
                "entrada",
                cantidad,
                `Anulación de la factura ${numero}`
            );
            if (!devuelto) return false;
        }
    }

    const anulada: Factura = {
        ...factura,
        anulacion: {
            fechaIso: new Date().toISOString(),
            motivo: motivoLimpio,
            usuario: "Pendiente (se registra con el inicio de sesión real)",
            devolvioInventario: devolverAlInventario,
        },
    };

    return guardar(facturas.map((item) => (item.numero === numero ? anulada : item)));
}