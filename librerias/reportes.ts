import type { Factura } from "@/tipos/factura";
import { nombresDeMedios, type MedioDePago } from "@/tipos/pago";

export type Periodo = "hoy" | "ultimos7" | "mes" | "todo";

const formateadorDeFecha = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

// Devuelve la fecha en Bogotá con formato AAAA-MM-DD.
export function fechaEnBogota(fechaIso: string): string {
    return formateadorDeFecha.format(new Date(fechaIso));
}

// Primera fecha (AAAA-MM-DD) que entra en el período, o null si es "todo".
export function fechaInicial(periodo: Periodo, ahora: Date = new Date()): string | null {
    if (periodo === "todo") return null;

    const hoy = fechaEnBogota(ahora.toISOString());
    if (periodo === "hoy") return hoy;
    if (periodo === "mes") return `${hoy.slice(0, 8)}01`;

    const [anio, mes, dia] = hoy.split("-").map(Number);
    return new Date(Date.UTC(anio, mes - 1, dia - 6)).toISOString().slice(0, 10);
}

export function filtrarPorPeriodo(
    facturas: Factura[],
    periodo: Periodo,
    ahora: Date = new Date()
): Factura[] {
    const inicio = fechaInicial(periodo, ahora);
    if (inicio === null) return facturas;
    return facturas.filter((factura) => fechaEnBogota(factura.fechaIso) >= inicio);
}

export type ProductoMasVendido = { nombre: string; unidades: number; total: number };

export type ResumenDeVentas = {
    cantidadDeFacturas: number;
    cantidadDeAnuladas: number;
    subtotal: number;
    iva: number;
    impuestoAlConsumo: number;
    total: number;
    ticketPromedio: number;
    ganancia: number;
    porMedio: Record<MedioDePago, number>;
    masVendidos: ProductoMasVendido[];
};

// Las facturas anuladas no suman: solo se cuentan aparte.
export function resumirVentas(facturas: Factura[]): ResumenDeVentas {
    const validas = facturas.filter((factura) => !factura.anulacion);

    const porMedio = Object.fromEntries(
        Object.keys(nombresDeMedios).map((medio) => [medio, 0])
    ) as Record<MedioDePago, number>;
    const productos = new Map<string, ProductoMasVendido>();

    let subtotal = 0;
    let iva = 0;
    let impuestoAlConsumo = 0;
    let total = 0;
    let ganancia = 0;

    for (const factura of validas) {
        subtotal += factura.totales.subtotal;
        iva += factura.totales.iva;
        impuestoAlConsumo += factura.totales.impuestoAlConsumo;
        total += factura.totales.total;

        for (const pago of factura.pagos) porMedio[pago.medio] += pago.monto;
        porMedio.efectivo -= factura.cambio;

        for (const { producto, cantidad } of factura.lineas) {
            ganancia += (producto.precioDeVenta - producto.costo) * cantidad;

            const actual = productos.get(producto.codigoDeBarras) ?? {
                nombre: producto.nombre,
                unidades: 0,
                total: 0,
            };
            actual.unidades += cantidad;
            actual.total += producto.precioDeVenta * cantidad;
            productos.set(producto.codigoDeBarras, actual);
        }
    }

    return {
        cantidadDeFacturas: validas.length,
        cantidadDeAnuladas: facturas.length - validas.length,
        subtotal,
        iva,
        impuestoAlConsumo,
        total,
        ticketPromedio: validas.length > 0 ? Math.round(total / validas.length) : 0,
        ganancia,
        porMedio,
        masVendidos: [...productos.values()].sort((a, b) => b.unidades - a.unidades).slice(0, 5),
    };
}

// Evita que Excel interprete un texto como fórmula y protege los separadores.
function celda(valor: string | number): string {
    if (typeof valor === "number") return String(valor);
    const texto = /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
    return /[;"\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function crearCsv(facturas: Factura[]): string {
    const filas: (string | number)[][] = [
        ["Número", "Fecha", "Estado", "Subtotal", "IVA", "Impuesto al consumo", "Total", "Medios de pago"],
    ];

    for (const factura of facturas) {
        const medios = [...new Set(factura.pagos.map((pago) => nombresDeMedios[pago.medio]))];
        filas.push([
            factura.numero,
            fechaEnBogota(factura.fechaIso),
            factura.anulacion ? "Anulada" : "Válida",
            factura.totales.subtotal,
            factura.totales.iva,
            factura.totales.impuestoAlConsumo,
            factura.totales.total,
            medios.join(" + "),
        ]);
    }

    return filas.map((fila) => fila.map(celda).join(";")).join("\r\n");
}