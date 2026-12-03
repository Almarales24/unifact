import { useMemo, useSyncExternalStore } from "react";
import type { Cliente } from "@/tipos/cliente";

// Almacenamiento temporal en el navegador: se reemplaza por Supabase.
const CLAVE_DE_ALMACEN = "unifact.clientes";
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

function convertir(texto: string): Cliente[] {
    try {
        const datos = JSON.parse(texto) as unknown;
        return Array.isArray(datos) ? (datos as Cliente[]) : [];
    } catch {
        return [];
    }
}

function guardar(clientes: Cliente[]): boolean {
    try {
        window.localStorage.setItem(CLAVE_DE_ALMACEN, JSON.stringify(clientes));
    } catch {
        return false;
    }
    oyentes.forEach((oyente) => oyente());
    return true;
}

export function useClientes(): Cliente[] | null {
    const texto = useSyncExternalStore<string | null>(suscribirse, leerTexto, leerTextoDelServidor);
    return useMemo(() => (texto === null ? null : convertir(texto)), [texto]);
}

export function agregarCliente(cliente: Cliente): boolean {
    return guardar([...convertir(leerTexto()), cliente]);
}

export function quitarClientePorId(id: string): boolean {
    return guardar(convertir(leerTexto()).filter((cliente) => cliente.id !== id));
}