import { describe, expect, it } from "vitest";
import { productosDePrueba } from "@/librerias/productosDePrueba";
import { datosDesdeProducto, datosVacios, validarProducto } from "@/librerias/validacionesDeProducto";

const buenos = {
    ...datosVacios,
    codigoDeBarras: "7709999",
    nombre: "Vodka 750 ml",
    categoria: "Vodka",
    gradoAlcoholico: "37,5",
    costo: "30000",
    precioDeVenta: "45000",
};

describe("validarProducto", () => {
    it("los impuestos vienen en 0 y son opcionales", () => {
        expect(datosVacios.porcentajeIva).toBe("0");
        expect(datosVacios.porcentajeConsumo).toBe("0");
    });

    it("el formulario vacío marca los campos obligatorios", () => {
        const resultado = validarProducto(datosVacios, productosDePrueba);
        expect(resultado.valido).toBe(false);
        if (!resultado.valido) {
            for (const campo of ["codigoDeBarras", "nombre", "categoria", "gradoAlcoholico", "costo", "precioDeVenta"] as const) {
                expect(resultado.errores[campo]).toBeTruthy();
            }
            expect(resultado.errores.porcentajeIva).toBeUndefined();
        }
    });

    it("acepta un producto nuevo con el grado escrito con coma", () => {
        const resultado = validarProducto(buenos, productosDePrueba);
        expect(resultado.valido).toBe(true);
        if (resultado.valido) {
            expect(resultado.producto.gradoAlcoholico).toBe(37.5);
            expect(resultado.producto.stockActual).toBe(0);
        }
    });

    it("rechaza un código repetido", () => {
        const resultado = validarProducto({ ...buenos, codigoDeBarras: "7701001" }, productosDePrueba);
        expect(resultado.valido).toBe(false);
        if (!resultado.valido) expect(resultado.errores.codigoDeBarras).toMatch(/Ya existe/);
    });

    it("rechaza un precio menor que el costo", () => {
        const resultado = validarProducto({ ...buenos, precioDeVenta: "20000" }, productosDePrueba);
        expect(resultado.valido).toBe(false);
        if (!resultado.valido) expect(resultado.errores.precioDeVenta).toMatch(/menor que el costo/);
    });

    it("rechaza grado fuera de rango, decimales en pesos y texto en el costo", () => {
        expect(validarProducto({ ...buenos, gradoAlcoholico: "101" }, productosDePrueba).valido).toBe(false);
        expect(validarProducto({ ...buenos, costo: "30.5" }, productosDePrueba).valido).toBe(false);
        expect(validarProducto({ ...buenos, costo: "abc" }, productosDePrueba).valido).toBe(false);
    });

    it("al editar conserva las existencias y no exige el código", () => {
        const original = productosDePrueba[0];
        const resultado = validarProducto(
            { ...datosDesdeProducto(original), precioDeVenta: "42000", stockInicial: "999" },
            productosDePrueba,
            original
        );
        expect(resultado.valido).toBe(true);
        if (resultado.valido) {
            expect(resultado.producto.stockActual).toBe(original.stockActual);
            expect(resultado.producto.precioDeVenta).toBe(42000);
        }
    });
});