"use client";

import { useState } from "react";
import { FacturaImprimible } from "@/componentes/FacturaImprimible";
import { anularFactura, useFacturas } from "@/librerias/facturas";
import { formatearPesos } from "@/librerias/impuestos";
import { rolTemporal, type Rol } from "@/librerias/roles";
import { nombresDeMedios } from "@/tipos/pago";

const formatoDeFecha = new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Bogota",
});

export default function PaginaFacturas() {
    const facturas = useFacturas();
    const [busqueda, setBusqueda] = useState("");
    const [numeroSeleccionado, setNumeroSeleccionado] = useState<string | null>(null);
    const [anulando, setAnulando] = useState(false);
    const [motivo, setMotivo] = useState("");
    const [devolverInventario, setDevolverInventario] = useState(true);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    if (facturas === null) {
        return (
            <>
                <h1 className="text-3xl font-bold">Facturas</h1>
                <p className="mt-4 text-texto-suave">Cargando…</p>
            </>
        );
    }

    // Solo el dueño puede anular (real: lo exigirá el servidor).
    const puedeAnular = (rolTemporal as Rol) === "dueno";
    const seleccionada = facturas.find((factura) => factura.numero === numeroSeleccionado);

    function abrirFactura(numero: string) {
        setNumeroSeleccionado(numero);
        setAnulando(false);
        setMotivo("");
        setDevolverInventario(true);
        setError("");
        setMensaje("");
    }

    function confirmarAnulacion(evento: React.FormEvent<HTMLFormElement>) {
        evento.preventDefault();
        if (!seleccionada) return;

        if (motivo.trim().length < 5) {
            setError("Escribe el motivo de la anulación (mínimo 5 letras).");
            return;
        }

const resultado = anularFactura(seleccionada.numero, motivo, devolverInventario);
        if (!resultado.ok) {
setError(
                resultado.causa === "sin-caja"
                    ? "Abre la caja antes de anular: esta factura se pagó en efectivo y hay que descontarlo de la caja."
                    : "No se pudo anular la factura. Intenta de nuevo."
            );
            return;
        }

        setMensaje(`La factura ${seleccionada.numero} quedó anulada.`);
        setAnulando(false);
        setError("");
    }

    if (seleccionada) {
        return (
            <>
                <h1 className="text-3xl font-bold">Factura {seleccionada.numero}</h1>

                {mensaje && (
                    <p role="status" className="mt-3 rounded-lg bg-exito-suave p-3 text-exito">
                        {mensaje}
                    </p>
                )}

                <div className="mt-4">
                    <FacturaImprimible factura={seleccionada} />
                </div>

                {anulando && (
                    <form
                        onSubmit={confirmarAnulacion}
                        noValidate
                        className="mx-auto mt-4 max-w-sm rounded-xl border border-peligro bg-superficie p-4"
                    >
                        <h2 className="text-xl font-bold">Anular factura</h2>
                        <p className="mt-1 text-sm text-texto-suave">
                            La factura no se borra: queda marcada como anulada con su motivo.
                        </p>

                        <div className="mt-3 flex flex-col gap-1">
                            <label htmlFor="motivo-de-anulacion" className="font-semibold">
                                Motivo de la anulación
                            </label>
                            <input
                                id="motivo-de-anulacion"
                                type="text"
                                value={motivo}
                                onChange={(evento) => {
                                    setMotivo(evento.target.value);
                                    setError("");
                                }}
                                aria-invalid={Boolean(error)}
                                aria-describedby={error ? "error-de-anulacion" : undefined}
                                className="min-h-12 rounded-lg border border-texto-suave bg-superficie px-3"
                            />
                            {error && (
                                <p id="error-de-anulacion" role="alert" className="text-sm text-peligro">
                                    {error}
                                </p>
                            )}
                        </div>

                        <label className="mt-3 flex min-h-12 items-center gap-3 font-semibold">
                            <input
                                type="checkbox"
                                checked={devolverInventario}
                                onChange={(evento) => setDevolverInventario(evento.target.checked)}
                                className="h-6 w-6"
                            />
                            Devolver las unidades al inventario
                        </label>

                        <div className="mt-4 flex flex-wrap gap-3">
                            <button
                                type="submit"
                                className="min-h-12 rounded-lg bg-peligro px-6 font-semibold text-primario-texto"
                            >
                                Confirmar anulación
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setAnulando(false);
                                    setError("");
                                }}
                                className="min-h-12 rounded-lg border border-borde bg-superficie px-6 font-semibold"
                            >
                                Cancelar
                            </button>
                        </div>
                    </form>
                )}

                <div className="mt-4 flex flex-wrap justify-center gap-3">
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="min-h-12 rounded-lg bg-primario px-6 font-semibold text-primario-texto"
                    >
                        Reimprimir factura
                    </button>
                    {puedeAnular && !seleccionada.anulacion && !anulando && (
                        <button
                            type="button"
                            onClick={() => {
                                setAnulando(true);
                                setMensaje("");
                            }}
                            className="min-h-12 rounded-lg border border-peligro bg-superficie px-6 font-semibold text-peligro"
                        >
                            Anular factura
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => setNumeroSeleccionado(null)}
                        className="min-h-12 rounded-lg border border-borde bg-superficie px-6 font-semibold"
                    >
                        Volver al listado
                    </button>
                </div>
            </>
        );
    }

    const textoBuscado = busqueda.trim().toLowerCase();
    const visibles = facturas.filter((factura) =>
        factura.numero.toLowerCase().includes(textoBuscado)
    );

    return (
        <>
            <h1 className="text-3xl font-bold">Facturas</h1>

            <div className="mt-4 flex flex-col gap-1">
                <label htmlFor="busqueda-de-facturas" className="font-semibold">
                    Buscar por número de factura
                </label>
                <input
                    id="busqueda-de-facturas"
                    type="text"
                    value={busqueda}
                    onChange={(evento) => setBusqueda(evento.target.value)}
                    className="min-h-12 rounded-lg border border-texto-suave bg-superficie px-3"
                />
            </div>

            <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
                <h2 className="text-xl font-bold">Facturas emitidas</h2>

                {facturas.length === 0 ? (
                    <p className="mt-2 text-texto-suave">Aún no se ha emitido ninguna factura.</p>
                ) : visibles.length === 0 ? (
                    <p className="mt-2 text-texto-suave">
                        No se encontró ninguna factura con ese número.
                    </p>
                ) : (
                    <div className="mt-2 overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-borde text-sm text-texto-suave">
                                    <th scope="col" className="py-2 pr-3">Número</th>
                                    <th scope="col" className="py-2 pr-3">Fecha</th>
                                    <th scope="col" className="py-2 pr-3">Pago</th>
                                    <th scope="col" className="py-2 pr-3">Estado</th>
                                    <th scope="col" className="py-2 pr-3 text-right">Total</th>
                                    <th scope="col" className="py-2">
                                        <span className="sr-only">Acciones</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibles.map((factura) => {
                                    const medios = [
                                        ...new Set(factura.pagos.map((pago) => nombresDeMedios[pago.medio])),
                                    ];
                                    return (
                                        <tr key={factura.numero} className="border-b border-borde">
                                            <td className="py-2 pr-3 font-semibold">{factura.numero}</td>
                                            <td className="py-2 pr-3">
                                                {formatoDeFecha.format(new Date(factura.fechaIso))}
                                            </td>
                                            <td className="py-2 pr-3">{medios.join(", ")}</td>
                                            <td className="py-2 pr-3">
                                                {factura.anulacion ? (
                                                    <span className="rounded-full bg-peligro-suave px-3 py-1 text-sm font-semibold text-peligro">
                                                        Anulada
                                                    </span>
                                                ) : (
                                                    <span className="rounded-full bg-exito-suave px-3 py-1 text-sm font-semibold text-exito">
                                                        Válida
                                                    </span>
                                                )}
                                            </td>
                                            <td
                                                className={`py-2 pr-3 text-right tabular-nums ${
                                                    factura.anulacion ? "line-through text-texto-suave" : ""
                                                }`}
                                            >
                                                {formatearPesos(factura.totales.total)}
                                            </td>
                                            <td className="py-2 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => abrirFactura(factura.numero)}
                                                    aria-label={`Ver factura ${factura.numero}`}
                                                    className="min-h-12 rounded-lg border border-borde px-4 font-semibold"
                                                >
                                                    Ver
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </>
    );
}