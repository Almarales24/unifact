"use client";

import { useState } from "react";
import { useFacturas } from "@/librerias/facturas";
import { formatearPesos } from "@/librerias/impuestos";
import {
    crearCsv,
    filtrarPorPeriodo,
    resumirVentas,
    type Periodo,
} from "@/librerias/reportes";
import { rolTemporal, type Rol } from "@/librerias/roles";
import { nombresDeMedios, type MedioDePago } from "@/tipos/pago";

const nombresDePeriodos: Record<Periodo, string> = {
    hoy: "Hoy",
    ultimos7: "Últimos 7 días",
    mes: "Este mes",
    todo: "Todo el historial",
};

function Tarjeta({ titulo, valor }: { titulo: string; valor: string }) {
    return (
        <div className="rounded-xl border border-borde bg-superficie p-4">
            <dt className="text-sm text-texto-suave">{titulo}</dt>
            <dd className="text-2xl font-bold tabular-nums">{valor}</dd>
        </div>
    );
}

export default function PaginaReportes() {
    const facturas = useFacturas();
    const [periodo, setPeriodo] = useState<Periodo>("hoy");

    if (facturas === null) {
        return (
            <>
                <h1 className="text-3xl font-bold">Reportes</h1>
                <p className="mt-4 text-texto-suave">Cargando…</p>
            </>
        );
    }

    // Solo el dueño ve la ganancia (real: lo exigirá el servidor).
    const puedeVerGanancia = (rolTemporal as Rol) === "dueno";

    const delPeriodo = filtrarPorPeriodo(facturas, periodo);
    const resumen = resumirVentas(delPeriodo);

    function descargarCsv() {
        const contenido = `\uFEFF${crearCsv(delPeriodo)}`;
        const archivo = new Blob([contenido], { type: "text/csv;charset=utf-8" });
        const direccion = URL.createObjectURL(archivo);
        const enlace = document.createElement("a");
        enlace.href = direccion;
        enlace.download = `ventas-${periodo}.csv`;
        enlace.click();
        URL.revokeObjectURL(direccion);
    }

    return (
        <>
            <h1 className="text-3xl font-bold">Reportes</h1>

            <div className="mt-4 flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1">
                    <label htmlFor="periodo-del-reporte" className="font-semibold">
                        Período
                    </label>
                    <select
                        id="periodo-del-reporte"
                        value={periodo}
                        onChange={(evento) => setPeriodo(evento.target.value as Periodo)}
                        className="min-h-12 rounded-lg border border-texto-suave bg-superficie px-3"
                    >
                        {(Object.keys(nombresDePeriodos) as Periodo[]).map((clave) => (
                            <option key={clave} value={clave}>
                                {nombresDePeriodos[clave]}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    type="button"
                    onClick={descargarCsv}
                    disabled={delPeriodo.length === 0}
                    className="min-h-12 rounded-lg bg-primario px-6 font-semibold text-primario-texto disabled:opacity-50"
                >
                    Descargar para Excel (CSV)
                </button>
            </div>

            {resumen.cantidadDeFacturas === 0 && resumen.cantidadDeAnuladas === 0 ? (
                <p className="mt-6 rounded-xl border border-borde bg-superficie p-4 text-texto-suave">
                    No hay ventas en este período.
                </p>
            ) : (
                <>
                    <dl className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <Tarjeta titulo="Ventas" valor={formatearPesos(resumen.total)} />
                        <Tarjeta titulo="Facturas emitidas" valor={String(resumen.cantidadDeFacturas)} />
                        <Tarjeta titulo="Venta promedio" valor={formatearPesos(resumen.ticketPromedio)} />
                        <Tarjeta titulo="Facturas anuladas" valor={String(resumen.cantidadDeAnuladas)} />
                        {puedeVerGanancia && (
                            <Tarjeta titulo="Ganancia estimada" valor={formatearPesos(resumen.ganancia)} />
                        )}
                    </dl>

                    <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
                        <h2 className="text-xl font-bold">Consolidado de impuestos</h2>
                        <dl className="mt-2 grid grid-cols-2 gap-1">
                            <dt>Subtotal</dt>
                            <dd className="text-right tabular-nums">{formatearPesos(resumen.subtotal)}</dd>
                            <dt>IVA</dt>
                            <dd className="text-right tabular-nums">{formatearPesos(resumen.iva)}</dd>
                            <dt>Impuesto al consumo</dt>
                            <dd className="text-right tabular-nums">
                                {formatearPesos(resumen.impuestoAlConsumo)}
                            </dd>
                            <dt className="font-bold">Total</dt>
                            <dd className="text-right font-bold tabular-nums">
                                {formatearPesos(resumen.total)}
                            </dd>
                        </dl>
                        <p className="mt-2 text-sm text-texto-suave">
                            No incluye las facturas anuladas.
                        </p>
                    </section>

                    <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
                        <h2 className="text-xl font-bold">Ventas por medio de pago</h2>
                        <dl className="mt-2 grid grid-cols-2 gap-1">
                            {(Object.keys(resumen.porMedio) as MedioDePago[]).map((medio) => (
                                <div key={medio} className="contents">
                                    <dt>{nombresDeMedios[medio]}</dt>
                                    <dd className="text-right tabular-nums">
                                        {formatearPesos(resumen.porMedio[medio])}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                        <p className="mt-2 text-sm text-texto-suave">
                            El efectivo ya tiene descontado el cambio devuelto.
                        </p>
                    </section>

                    <section className="mt-6 rounded-xl border border-borde bg-superficie p-4">
                        <h2 className="text-xl font-bold">Productos más vendidos</h2>
                        {resumen.masVendidos.length === 0 ? (
                            <p className="mt-2 text-texto-suave">Sin ventas válidas en este período.</p>
                        ) : (
                            <ol className="mt-2 flex flex-col gap-2">
                                {resumen.masVendidos.map((producto) => (
                                    <li
                                        key={producto.nombre}
                                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-superficie-suave p-3"
                                    >
                                        <span className="font-semibold">{producto.nombre}</span>
                                        <span className="tabular-nums">
                                            {producto.unidades} unidades · {formatearPesos(producto.total)}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                </>
            )}
        </>
    );
}