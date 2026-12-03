import { describe, expect, it } from "vitest";
import { productosDePrueba } from "@/librerias/productosDePrueba";
import { calcularUnidades, datosDeCompraVacios, validarCompra } from "@/librerias/validacionesDeCompra";

const base = {
    ...datosDeCompraVacios,
    codigoDeBarras: "7701001",
    cantidad: "5",
    costoTotal: "150000",
    proveedor: "Distribuidora Sol",
};

describe("validarCompra", () => {
    it("marca los campos obligatorios", () => {
        const resultado = validarCompra(datosDeCompraVacios, productosDePrueba);
        expect(resultado.valido).toBe(false);
        if (!resultado.valido) {
            for (const campo of ["codigoDeBarras", "cantidad", "costoTotal", "proveedor"] as const) {
                expect(resultado.errores[campo]).toBeTruthy();
            }
        }
    });

    it("por unidades entra la misma cantidad", () => {
        const resultado = validarCompra(base, productosDePrueba);
        expect(resultado.valido).toBe(true);
        if (resultado.valido) expect(resultado.compra.unidadesTotales).toBe(5);
    });

    it("por cajas multiplica por las unidades de cada caja", () => {
        const resultado = validarCompra({ ...base, presentacion: "cajas", unidadesPorCaja: "12" }, productosDePrueba);
        expect(resultado.valido).toBe(true);
        if (resultado.valido) expect(resultado.compra.unidadesTotales).toBe(60);
        expect(calcularUnidades({ ...base, presentacion: "cajas", unidadesPorCaja: "6" })).toBe(30);
    });

    it("rechaza cantidades, cajas y datos inválidos", () => {
        expect(validarCompra({ ...base, presentacion: "cajas", unidadesPorCaja: "0" }, productosDePrueba).valido).toBe(false);
        expect(validarCompra({ ...base, cantidad: "0" }, productosDePrueba).valido).toBe(false);
        expect(validarCompra({ ...base, cantidad: "2.5" }, productosDePrueba).valido).toBe(false);
        expect(validarCompra({ ...base, codigoDeBarras: "999" }, productosDePrueba).valido).toBe(false);
        expect(validarCompra({ ...base, proveedor: " " }, productosDePrueba).valido).toBe(false);
        expect(calcularUnidades({ ...base, cantidad: "abc" })).toBeNull();
    });

    it("ignora las unidades por caja cuando llega por unidades", () => {
        expect(validarCompra({ ...base, unidadesPorCaja: "xx" }, productosDePrueba).valido).toBe(true);
    });
});