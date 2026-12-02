"use client";

import { useSyncExternalStore } from "react";
import { buscarTurnoAbierto, useTurnosDeCaja } from "@/librerias/turnosDeCaja";

function sinSuscripcion() {
  return () => {};
}

function obtenerFecha(): string {
  const texto = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Bogota",
  }).format(new Date());
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function obtenerFechaDelServidor(): string | null {
  return null; // la fecha se muestra solo en el navegador
}

export function BarraSuperior() {
  const fecha = useSyncExternalStore<string | null>(
    sinSuscripcion,
    obtenerFecha,
    obtenerFechaDelServidor
  );
  const turnos = useTurnosDeCaja();
  const cajaAbierta = turnos !== null && buscarTurnoAbierto(turnos) !== undefined;

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-borde bg-superficie px-6 py-3">
      <p className="min-h-6 font-semibold">{fecha}</p>
      <span aria-hidden="true" className="h-5 w-px bg-borde" />

      {turnos === null ? (
        <span className="text-sm text-texto-suave">Verificando caja…</span>
      ) : (
        <span
          role="status"
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${
            cajaAbierta ? "bg-exito-suave text-exito" : "bg-peligro-suave text-peligro"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${cajaAbierta ? "bg-exito" : "bg-peligro"}`}
          />
          {cajaAbierta ? "Caja abierta" : "Caja cerrada"}
        </span>
      )}
    </header>
  );
}