import { useMemo, useSyncExternalStore } from "react";
import type { ReintegroDelTurno, TurnoDeCaja, VentaDelTurno } from "@/tipos/turno";

// Almacenamiento temporal en el navegador: se reemplaza por Supabase.
const CLAVE_DE_ALMACEN = "unifact.turnos-de-caja";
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
    return null; // en el servidor aún no se conoce el estado de la caja
}

function convertir(texto: string): TurnoDeCaja[] {
    try {
        const datos: unknown = JSON.parse(texto);
        return Array.isArray(datos) ? (datos as TurnoDeCaja[]) : [];
    } catch {
        return [];
    }
}

function guardar(turnos: TurnoDeCaja[]): boolean {
    try {
        window.localStorage.setItem(CLAVE_DE_ALMACEN, JSON.stringify(turnos));
    } catch {
        return false;
    }
    oyentes.forEach((oyente) => oyente());
    return true;
}

export function useTurnosDeCaja(): TurnoDeCaja[] | null {
    const texto = useSyncExternalStore<string | null>(
        suscribirse,
        leerTexto,
        leerTextoDelServidor
    );
    return useMemo(() => (texto === null ? null : convertir(texto)), [texto]);
}

export function buscarTurnoAbierto(turnos: TurnoDeCaja[]): TurnoDeCaja | undefined {
    return turnos.find((turno) => !turno.cierre);
}

// Para usar fuera de los componentes (por ejemplo, al anular una factura).
export function hayTurnoAbierto(): boolean {
    return buscarTurnoAbierto(convertir(leerTexto())) !== undefined;
}

// Ventas menos los reintegros por facturas anuladas.
export function totalesDelTurno(turno: TurnoDeCaja) {
    const reintegros = turno.reintegros ?? [];
    const efectivo =
        turno.ventas.reduce((suma, venta) => suma + venta.efectivo, 0) -
        reintegros.reduce((suma, reintegro) => suma + reintegro.efectivo, 0);
    const tarjeta =
        turno.ventas.reduce((suma, venta) => suma + venta.tarjeta, 0) -
        reintegros.reduce((suma, reintegro) => suma + reintegro.tarjeta, 0);
    const transferencia =
        turno.ventas.reduce((suma, venta) => suma + venta.transferencia, 0) -
        reintegros.reduce((suma, reintegro) => suma + reintegro.transferencia, 0);
    return { efectivo, tarjeta, transferencia, total: efectivo + tarjeta + transferencia };
}

export function calcularEfectivoEsperado(turno: TurnoDeCaja): number {
    return turno.montoInicial + totalesDelTurno(turno).efectivo;
}

export function abrirTurno(montoInicial: number, efectivoDelTurnoAnterior?: number): boolean {
    const turnos = convertir(leerTexto());
    if (buscarTurnoAbierto(turnos)) return false;

    return guardar([
        ...turnos,
        {
            id: crypto.randomUUID(),
            aperturaIso: new Date().toISOString(),
            montoInicial,
            efectivoDelTurnoAnterior,
            ventas: [],
        },
    ]);
}

export function registrarVentaEnTurno(venta: VentaDelTurno): boolean {
    const turnos = convertir(leerTexto());
    const abierto = buscarTurnoAbierto(turnos);
    if (!abierto) return false;

    return guardar(
        turnos.map((turno) =>
            turno.id === abierto.id ? { ...turno, ventas: [...turno.ventas, venta] } : turno
        )
    );
}

// Anota en el turno abierto el dinero devuelto por una factura anulada.
export function registrarReintegroEnTurno(reintegro: ReintegroDelTurno): boolean {
    const turnos = convertir(leerTexto());
    const abierto = buscarTurnoAbierto(turnos);
    if (!abierto) return false;

    return guardar(
        turnos.map((turno) =>
            turno.id === abierto.id
                ? { ...turno, reintegros: [...(turno.reintegros ?? []), reintegro] }
                : turno
        )
    );
}

export function cerrarTurno(efectivoContado: number): boolean {
    const turnos = convertir(leerTexto());
    const abierto = buscarTurnoAbierto(turnos);
    if (!abierto) return false;

    const efectivoEsperado = calcularEfectivoEsperado(abierto);

    return guardar(
        turnos.map((turno) =>
            turno.id === abierto.id
                ? {
                      ...turno,
                      cierre: {
                          cierreIso: new Date().toISOString(),
                          efectivoEsperado,
                          efectivoContado,
                          diferencia: efectivoContado - efectivoEsperado,
                      },
                  }
                : turno
        )
    );
}