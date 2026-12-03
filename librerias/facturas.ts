import { useMemo, useSyncExternalStore } from "react";
import { ajustarExistencias } from "@/librerias/catalogo";
import { hayTurnoAbierto, registrarReintegroEnTurno } from "@/librerias/turnosDeCaja";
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

// Dinero que el cliente pagó de verdad por la factura (el cambio ya está descontado del efectivo).
function montosPagados(factura: Factura) {
    const sumar = (medio: string) =>
        factura.pagos.filter((pago) => pago.medio === medio).reduce((suma, pago) => suma + pago.monto, 0);

    const efectivo = Math.max(0, sumar("efectivo") - factura.cambio);
    const tarjeta = sumar("tarjeta");
    const transferencia = sumar("transferencia");
    return { efectivo, tarjeta, transferencia, total: efectivo + tarjeta + transferencia };
}

export type ResultadoDeAnulacion =
    | { ok: true }
    | { ok: false; causa: "datos" | "sin-caja" | "error" };

// Marca la factura como anulada (no se borra), devuelve las unidades al inventario si se pide
// y descuenta de la caja abierta el dinero que se devuelve al cliente.
export function anularFactura(
    numero: string,
    motivo: string,
    devolverAlInventario: boolean
): ResultadoDeAnulacion {
    const facturas = convertir(leerTexto());
    const factura = facturas.find((item) => item.numero === numero);
    const motivoLimpio = motivo.trim();

    if (!factura || factura.anulacion || motivoLimpio.length < 5) {
        return { ok: false, causa: "datos" };
    }

    const montos = montosPagados(factura);
    if (montos.efectivo > 0 && !hayTurnoAbierto()) {
        return { ok: false, causa: "sin-caja" };
    }

    if (devolverAlInventario) {
        for (const { producto, cantidad } of factura.lineas) {
            const devuelto = ajustarExistencias(
                producto.codigoDeBarras,
                "entrada",
                cantidad,
                `Anulación de la factura ${numero}`
            );
            if (!devuelto) return { ok: false, causa: "error" };
        }
    }

    const fechaIso = new Date().toISOString();

    if (montos.total > 0) {
        registrarReintegroEnTurno({
            numeroDeFactura: numero,
            fechaIso,
            motivo: motivoLimpio,
            ...montos,
        });
    }

    const anulada: Factura = {
        ...factura,
        anulacion: {
            fechaIso,
            motivo: motivoLimpio,
            usuario: "Pendiente (se registra con el inicio de sesión real)",
            devolvioInventario: devolverAlInventario,
        },
    };

    return guardar(facturas.map((item) => (item.numero === numero ? anulada : item)))
        ? { ok: true }
        : { ok: false, causa: "error" };
}