import { describe, expect, it } from "vitest";
import { productosDePrueba } from "@/librerias/productosDePrueba";
import { crearCsv, fechaEnBogota, fechaInicial, filtrarPorPeriodo, resumirVentas } from "@/librerias/reportes";
import type { Factura } from "@/tipos/factura";

const [aguardiente, ron] = productosDePrueba;

function factura(
    numero: string,
    fechaIso: string,
    lineas: Factura["lineas"],
    pagos: Factura["pagos"],
    cambio = 0
): Factura {
    const subtotal = lineas.reduce((suma, linea) => suma + linea.producto.precioDeVenta * linea.cantidad, 0);
    return { numero, fechaIso, lineas, totales: { subtotal, iva: 0, impuestoAlConsumo: 0, total: subtotal }, pagos, cambio };
}

// 2026-12-02 22:00 en Bogotá es 2026-12-03 03:00 UTC: en Bogotá todavía es 2 de diciembre.
const ahora = new Date("2026-12-03T03:00:00Z");

const f1 = factura("A1", "2026-12-02T15:00:00Z", [{ producto: aguardiente, cantidad: 2 }], [{ id: "1", medio: "efectivo", monto: 100000 }], 20000);
const f2 = factura("A2", "2026-12-01T15:00:00Z", [{ producto: ron, cantidad: 1 }, { producto: aguardiente, cantidad: 1 }], [{ id: "2", medio: "tarjeta", monto: 105000 }]);
const f3: Factura = {
    ...factura("A3", "2026-12-02T16:00:00Z", [{ producto: ron, cantidad: 3 }], [{ id: "3", medio: "transferencia", monto: 195000 }]),
    anulacion: { fechaIso: "x", motivo: "m", usuario: "u", devolvioInventario: true },
};
const f4 = factura("A4", "2026-10-01T15:00:00Z", [{ producto: ron, cantidad: 1 }], [{ id: "4", medio: "efectivo", monto: 65000 }]);
const todas = [f1, f2, f3, f4];

describe("períodos", () => {
    it("usa la fecha de Bogotá y no la de UTC", () => {
        expect(fechaEnBogota("2026-12-03T03:00:00Z")).toBe("2026-12-02");
    });

    it("calcula el primer día de cada período", () => {
        expect(fechaInicial("hoy", ahora)).toBe("2026-12-02");
        expect(fechaInicial("mes", ahora)).toBe("2026-12-01");
        expect(fechaInicial("ultimos7", ahora)).toBe("2026-11-26");
        expect(fechaInicial("todo", ahora)).toBeNull();
    });

    it("filtra las facturas por período", () => {
        expect(filtrarPorPeriodo(todas, "hoy", ahora).map((f) => f.numero)).toEqual(["A1", "A3"]);
        expect(filtrarPorPeriodo(todas, "mes", ahora).map((f) => f.numero)).toEqual(["A1", "A2", "A3"]);
        expect(filtrarPorPeriodo(todas, "todo", ahora)).toHaveLength(4);
    });
});

describe("resumirVentas", () => {
    const resumen = resumirVentas(filtrarPorPeriodo(todas, "mes", ahora));

    it("no suma las facturas anuladas, solo las cuenta", () => {
        expect(resumen.cantidadDeFacturas).toBe(2);
        expect(resumen.cantidadDeAnuladas).toBe(1);
        expect(resumen.total).toBe(185000);
        expect(resumen.ticketPromedio).toBe(92500);
    });

    it("descuenta el cambio del efectivo", () => {
        expect(resumen.porMedio.efectivo).toBe(80000);
        expect(resumen.porMedio.tarjeta).toBe(105000);
        expect(resumen.porMedio.transferencia).toBe(0);
    });

    it("calcula la ganancia y los más vendidos", () => {
        expect(resumen.ganancia).toBe((40000 - 32000) * 3 + (65000 - 52000));
        expect(resumen.masVendidos[0]).toEqual({ nombre: aguardiente.nombre, unidades: 3, total: 120000 });
    });

    it("sin facturas todo es cero", () => {
        const vacio = resumirVentas([]);
        expect(vacio.total).toBe(0);
        expect(vacio.ticketPromedio).toBe(0);
    });
});

describe("crearCsv", () => {
    it("trae encabezado y una fila por factura", () => {
        const lineas = crearCsv(todas).split("\r\n");
        expect(lineas).toHaveLength(5);
        expect(lineas[0]).toBe("Número;Fecha;Estado;Subtotal;IVA;Impuesto al consumo;Total;Medios de pago");
        expect(lineas[1]).toBe("A1;2026-12-02;Válida;80000;0;0;80000;Efectivo");
        expect(lineas[3]).toContain(";Anulada;");
    });

    it("evita que Excel ejecute un texto como fórmula", () => {
        const fila = crearCsv([{ ...f1, numero: "=CMD()" }]).split("\r\n")[1];
        expect(fila.startsWith("'=CMD()")).toBe(true);
    });
});
