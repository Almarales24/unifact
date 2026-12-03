import { describe, expect, it } from "vitest";
import { calcularTotales } from "@/librerias/impuestos";
import type { Producto } from "@/tipos/producto";

function producto(precioDeVenta: number, porcentajeIva: number, porcentajeConsumo: number): Producto {
    return {
        codigoDeBarras: "1",
        nombre: "Producto de prueba",
        categoria: "Prueba",
        gradoAlcoholico: 10,
        costo: 1,
        precioDeVenta,
        porcentajeIva,
        porcentajeConsumo,
        stockActual: 10,
        stockMinimo: 1,
    };
}

describe("calcularTotales", () => {
    it("sin impuestos el total es el subtotal", () => {
        const totales = calcularTotales([{ producto: producto(40000, 0, 0), cantidad: 2 }]);
        expect(totales).toEqual({ subtotal: 80000, iva: 0, impuestoAlConsumo: 0, total: 80000 });
    });

    it("suma IVA e impuesto al consumo sobre el precio base", () => {
        const totales = calcularTotales([{ producto: producto(65000, 19, 10), cantidad: 1 }]);
        expect(totales.iva).toBe(12350);
        expect(totales.impuestoAlConsumo).toBe(6500);
        expect(totales.total).toBe(83850);
    });

    it("redondea cada línea a pesos enteros", () => {
        const totales = calcularTotales([{ producto: producto(3001, 19, 0), cantidad: 1 }]);
        expect(totales.iva).toBe(570); // 570,19
        expect(Number.isInteger(totales.total)).toBe(true);
    });

    it("una venta vacía da cero", () => {
        expect(calcularTotales([]).total).toBe(0);
    });
});