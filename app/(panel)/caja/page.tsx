"use client";

import { useState } from "react";
import { formatearPesos } from "@/librerias/impuestos";
import {
  abrirTurno,
  buscarTurnoAbierto,
  cerrarTurno,
  totalesDelTurno,
  useTurnosDeCaja,
} from "@/librerias/turnosDeCaja";
import type { TurnoDeCaja } from "@/tipos/turno";

function leerPesos(texto: string): number | null {
  const limpio = texto.trim();
  return /^\d+$/.test(limpio) ? Number(limpio) : null;
}

function formatearFecha(fechaIso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(new Date(fechaIso));
}

function describirDiferencia(diferencia: number): string {
  if (diferencia === 0) return "Coincide.";
  return diferencia > 0
    ? `Sobra ${formatearPesos(diferencia)}.`
    : `Falta ${formatearPesos(-diferencia)}.`;
}

function ResultadoDelCierre({ turno }: { turno: TurnoDeCaja }) {
  if (!turno.cierre) return null;
  const { diferencia, efectivoEsperado, efectivoContado, cierreIso } = turno.cierre;
  const totales = totalesDelTurno(turno);

  return (
    <section
      aria-label="Resultado del último cierre"
      className="mt-6 rounded-xl border border-borde bg-superficie p-4"
    >
      <h2 className="text-xl font-bold">Último cierre</h2>
      <p
        role="status"
        className={`mt-2 text-lg font-bold ${diferencia === 0 ? "text-exito" : "text-peligro"}`}
      >
        {diferencia === 0 ? "La caja cuadra." : describirDiferencia(diferencia)}
      </p>
      <dl className="mt-3 grid grid-cols-2 gap-1">
        <dt>Cerrada el</dt>
        <dd className="text-right">{formatearFecha(cierreIso)}</dd>
        <dt>Ventas del turno</dt>
        <dd className="text-right">{turno.ventas.length}</dd>
        <dt>Base inicial</dt>
        <dd className="text-right">{formatearPesos(turno.montoInicial)}</dd>
        <dt>Efectivo de ventas</dt>
        <dd className="text-right">{formatearPesos(totales.efectivo)}</dd>
        <dt>Tarjeta</dt>
        <dd className="text-right">{formatearPesos(totales.tarjeta)}</dd>
        <dt>Transferencia</dt>
        <dd className="text-right">{formatearPesos(totales.transferencia)}</dd>
        <dt>Efectivo esperado</dt>
        <dd className="text-right">{formatearPesos(efectivoEsperado)}</dd>
        <dt>Efectivo contado</dt>
        <dd className="text-right">{formatearPesos(efectivoContado)}</dd>
      </dl>
    </section>
  );
}

export default function PaginaCaja() {
  const turnos = useTurnosDeCaja();
  const [montoInicial, setMontoInicial] = useState("");
  const [efectivoContado, setEfectivoContado] = useState("");
  const [error, setError] = useState("");

  if (turnos === null) {
    return (
      <>
        <h1 className="text-3xl font-bold">Caja</h1>
        <p role="status" className="mt-2 text-texto-suave">
          Cargando el estado de la caja…
        </p>
      </>
    );
  }

  const turnoAbierto = buscarTurnoAbierto(turnos);
  const ultimoTurnoCerrado = [...turnos].reverse().find((turno) => turno.cierre);
  const efectivoQueDejoElAnterior = ultimoTurnoCerrado?.cierre?.efectivoContado;

  const baseEscrita = leerPesos(montoInicial);
  const diferenciaConElAnterior =
    efectivoQueDejoElAnterior !== undefined && baseEscrita !== null
      ? baseEscrita - efectivoQueDejoElAnterior
      : 0;

  function manejarApertura(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const valor = leerPesos(montoInicial);

    if (valor === null) {
      setError("Escribe la base inicial en pesos, solo números (puede ser 0).");
      return;
    }
    if (!abrirTurno(valor, efectivoQueDejoElAnterior)) {
      setError("No se pudo abrir la caja. Revisa que no haya otra abierta.");
      return;
    }
    setMontoInicial("");
    setError("");
  }

  function manejarCierre(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const valor = leerPesos(efectivoContado);

    if (valor === null) {
      setError("Escribe el efectivo contado en pesos, solo números (puede ser 0).");
      return;
    }
    if (!cerrarTurno(valor)) {
      setError("No se pudo cerrar la caja. Revisa que haya una caja abierta.");
      return;
    }
    setEfectivoContado("");
    setError("");
  }

  return (
    <>
      <h1 className="text-3xl font-bold">Caja</h1>

      {turnoAbierto ? (
        <>
          <section className="mt-4 rounded-xl border border-borde bg-superficie p-4">
            <h2 className="text-xl font-bold">Caja abierta</h2>
            <dl className="mt-3 grid grid-cols-2 gap-1">
              <dt>Abierta el</dt>
              <dd className="text-right">{formatearFecha(turnoAbierto.aperturaIso)}</dd>
              {turnoAbierto.efectivoDelTurnoAnterior !== undefined && (
                <>
                  <dt>Dejó el turno anterior</dt>
                  <dd className="text-right">
                    {formatearPesos(turnoAbierto.efectivoDelTurnoAnterior)}
                  </dd>
                </>
              )}
              <dt>Base inicial contada</dt>
              <dd className="text-right">{formatearPesos(turnoAbierto.montoInicial)}</dd>
              {turnoAbierto.efectivoDelTurnoAnterior !== undefined && (
                <>
                  <dt>Diferencia al recibir la caja</dt>
                  <dd className="text-right">
                    {describirDiferencia(
                      turnoAbierto.montoInicial - turnoAbierto.efectivoDelTurnoAnterior
                    )}
                  </dd>
                </>
              )}
              <dt>Ventas registradas</dt>
              <dd className="text-right">{turnoAbierto.ventas.length}</dd>
              <dt>Total vendido</dt>
              <dd className="text-right font-bold">
                {formatearPesos(totalesDelTurno(turnoAbierto).total)}
              </dd>
            </dl>
          </section>

          <form
            onSubmit={manejarCierre}
            noValidate
            className="mt-6 flex flex-col gap-3 rounded-xl border border-borde bg-superficie p-4"
          >
            <h2 className="text-xl font-bold">Cerrar caja</h2>
            <p className="text-texto-suave">
              Cuenta el efectivo que hay en la caja, incluida la base, y escríbelo aquí. El sistema
              te dirá si sobra o falta.
            </p>
            <label htmlFor="efectivo-contado" className="font-semibold">
              Efectivo contado
            </label>
            <input
              id="efectivo-contado"
              type="text"
              inputMode="numeric"
              value={efectivoContado}
              onChange={(evento) => {
                setEfectivoContado(evento.target.value);
                setError("");
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "error-de-caja" : undefined}
              className="min-h-12 rounded-lg border border-borde px-3"
            />
            {error && (
              <p id="error-de-caja" role="alert" className="text-sm text-peligro">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="min-h-12 rounded-lg bg-primario px-6 font-semibold text-primario-texto"
            >
              Cerrar caja
            </button>
          </form>
        </>
      ) : (
        <>
          <form
            onSubmit={manejarApertura}
            noValidate
            className="mt-4 flex flex-col gap-3 rounded-xl border border-borde bg-superficie p-4"
          >
            <h2 className="text-xl font-bold">Abrir caja</h2>
            <p className="text-texto-suave">No hay una caja abierta. Abre una para poder vender.</p>

            {efectivoQueDejoElAnterior !== undefined && (
              <div className="rounded-lg border border-borde bg-fondo p-3">
                <p>
                  El turno anterior dejó{" "}
                  <strong>{formatearPesos(efectivoQueDejoElAnterior)}</strong> en la caja.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMontoInicial(String(efectivoQueDejoElAnterior));
                    setError("");
                  }}
                  className="mt-2 min-h-12 rounded-lg border border-borde bg-superficie px-4 font-semibold"
                >
                  Usar ese valor como base
                </button>
              </div>
            )}

            <label htmlFor="base-inicial" className="font-semibold">
              Base inicial (cuenta el efectivo con el que empiezas el turno)
            </label>
            <input
              id="base-inicial"
              type="text"
              inputMode="numeric"
              value={montoInicial}
              onChange={(evento) => {
                setMontoInicial(evento.target.value);
                setError("");
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "error-de-caja" : undefined}
              className="min-h-12 rounded-lg border border-borde px-3"
            />
            {error && (
              <p id="error-de-caja" role="alert" className="text-sm text-peligro">
                {error}
              </p>
            )}
            {diferenciaConElAnterior !== 0 && (
              <p role="status" className="text-sm font-semibold text-peligro">
                Lo que escribiste difiere de lo que dejó el turno anterior:{" "}
                {describirDiferencia(diferenciaConElAnterior)} Esa diferencia queda registrada.
              </p>
            )}
            <button
              type="submit"
              className="min-h-12 rounded-lg bg-primario px-6 font-semibold text-primario-texto"
            >
              Abrir caja
            </button>
          </form>

          {ultimoTurnoCerrado && <ResultadoDelCierre turno={ultimoTurnoCerrado} />}
        </>
      )}
    </>
  );
}