import { beforeEach, describe, expect, it, vi } from "vitest";
import { descontarExistencias } from "@/librerias/catalogo";
import { anularFactura, guardarFactura } from "@/librerias/facturas";
import { productosDePrueba } from "@/librerias/productosDePrueba";
import {
    abrirTurno,
    buscarTurnoAbierto,
    calcularEfectivoEsperado,
    cerrarTurno,
    registrarVentaEnTurno,
    totalesDelTurno,
} from "@/librerias/turnosDeCaja";
import type { TurnoDeCaja } from "@/tipos/turno";

const aguardiente = productosDePrueba[0];
let almacen: Map<string, string>;

beforeEach(() => {
    almacen = new Map();
    vi.stubGlobal("window", {
        localStorage: {
            getItem: (clave: string) => almacen.get(clave) ?? null,
            setItem: (clave: string, valor: string) => void almacen.set(clave, valor),
        },
        addEventListener: () => {},
        removeEventListener: () => {},
    });
});

const leer = (clave: string) => JSON.parse(almacen.get(clave) ?? "null");
const stockDelAguardiente = (): number =>
    leer("unifact.catalogo").productos.find((p: { codigoDeBarras: string }) => p.codigoDeBarras === "7701001").stockActual;
const turnos = (): TurnoDeCaja[] => leer("unifact.turnos-de-caja");
const facturas = () => leer("unifact.facturas");

function vender(
    numero: string,
    cantidad: number,
    pagos: { id: string; medio: "efectivo" | "tarjeta" | "transferencia"; monto: number }[],
    cambio: number,
    efectivoQueQuedo: number,
    tarjeta = 0
) {
    expect(descontarExistencias([{ codigoDeBarras: aguardiente.codigoDeBarras, cantidad }])).toBe(true);
    const total = aguardiente.precioDeVenta * cantidad;
    const fechaIso = new Date().toISOString();
    registrarVentaEnTurno({ numeroDeFactura: numero, fechaIso, total, efectivo: efectivoQueQuedo, tarjeta, transferencia: 0 });
    guardarFactura({
        numero,
        fechaIso,
        lineas: [{ producto: aguardiente, cantidad }],
        totales: { subtotal: total, iva: 0, impuestoAlConsumo: 0, total },
        pagos,
        cambio,
    });
}

describe("caja", () => {
    it("el efectivo esperado suma el monto inicial y las ventas en efectivo", () => {
        abrirTurno(50000);
        vender("T1", 2, [{ id: "1", medio: "efectivo", monto: 100000 }], 20000, 80000);
        expect(calcularEfectivoEsperado(turnos()[0])).toBe(130000);
    });

    it("no deja abrir dos turnos a la vez", () => {
        expect(abrirTurno(0)).toBe(true);
        expect(abrirTurno(0)).toBe(false);
    });

    it("funciona con turnos antiguos que no tienen reintegros", () => {
        const turno: TurnoDeCaja = {
            id: "x",
            aperturaIso: "",
            montoInicial: 0,
            ventas: [{ numeroDeFactura: "V", fechaIso: "", total: 10, efectivo: 10, tarjeta: 0, transferencia: 0 }],
        };
        expect(totalesDelTurno(turno).efectivo).toBe(10);
    });
});

describe("anularFactura", () => {
    it("devuelve las unidades y descuenta de la caja lo que se devolvió", () => {
        abrirTurno(50000);
        vender("T1", 2, [{ id: "1", medio: "efectivo", monto: 100000 }], 20000, 80000);
        expect(stockDelAguardiente()).toBe(22);

        expect(anularFactura("T1", "Error de digitación", true)).toEqual({ ok: true });

        expect(stockDelAguardiente()).toBe(24);
        expect(turnos()[0].reintegros?.[0].efectivo).toBe(80000);
        expect(calcularEfectivoEsperado(turnos()[0])).toBe(50000);
        expect(facturas()[0].anulacion.motivo).toBe("Error de digitación");
        expect(leer("unifact.catalogo").movimientos[0].motivo).toBe("Anulación de la factura T1");
    });

    it("rechaza motivos cortos, facturas que no existen y anular dos veces", () => {
        abrirTurno(0);
        vender("T1", 1, [{ id: "1", medio: "efectivo", monto: 40000 }], 0, 40000);

        expect(anularFactura("T1", "no", true)).toEqual({ ok: false, causa: "datos" });
        expect(anularFactura("NO-EXISTE", "Error de digitación", true)).toEqual({ ok: false, causa: "datos" });
        expect(anularFactura("T1", "Error de digitación", true)).toEqual({ ok: true });
        expect(anularFactura("T1", "Otra vez por error", true)).toEqual({ ok: false, causa: "datos" });
        expect(stockDelAguardiente()).toBe(24);
    });

    it("sin devolver al inventario el stock no cambia pero la caja sí", () => {
        abrirTurno(50000);
        vender("T1", 1, [{ id: "1", medio: "efectivo", monto: 40000 }], 0, 40000);
        expect(anularFactura("T1", "Producto en mal estado", false)).toEqual({ ok: true });
        expect(stockDelAguardiente()).toBe(23);
        expect(calcularEfectivoEsperado(turnos()[0])).toBe(50000);
    });

    it("una venta mixta se devuelve por cada medio y la caja cierra cuadrada", () => {
        abrirTurno(50000);
        vender("T1", 1, [{ id: "1", medio: "efectivo", monto: 10000 }, { id: "2", medio: "tarjeta", monto: 30000 }], 0, 10000, 30000);
        expect(anularFactura("T1", "Cliente se arrepintió", true)).toEqual({ ok: true });

        const totales = totalesDelTurno(turnos()[0]);
        expect(totales).toEqual({ efectivo: 0, tarjeta: 0, transferencia: 0, total: 0 });

        expect(cerrarTurno(50000)).toBe(true);
        expect(turnos()[0].cierre?.diferencia).toBe(0);
        expect(buscarTurnoAbierto(turnos())).toBeUndefined();
    });

    it("sin caja abierta bloquea las facturas pagadas en efectivo y no cambia nada", () => {
        abrirTurno(0);
        vender("T1", 1, [{ id: "1", medio: "efectivo", monto: 40000 }], 0, 40000);
        cerrarTurno(40000);

        expect(anularFactura("T1", "Error de digitación", true)).toEqual({ ok: false, causa: "sin-caja" });
        expect(stockDelAguardiente()).toBe(23);
        expect(facturas()[0].anulacion).toBeUndefined();
    });

    it("sin caja abierta permite anular lo pagado solo con tarjeta", () => {
        abrirTurno(0);
        vender("T1", 1, [{ id: "1", medio: "tarjeta", monto: 40000 }], 0, 0, 40000);
        cerrarTurno(0);

        expect(anularFactura("T1", "Cobro duplicado", true)).toEqual({ ok: true });
        expect(turnos()[0].reintegros).toBeUndefined();
    });
});
