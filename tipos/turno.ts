export type VentaDelTurno = {
  numeroDeFactura: string;
  fechaIso: string;
  total: number;
  efectivo: number; // efectivo que quedó en la caja (recibido menos cambio)
  tarjeta: number;
  transferencia: number;
};

export type CierreDeCaja = {
  cierreIso: string;
  efectivoEsperado: number;
  efectivoContado: number;
  diferencia: number; // positivo sobra, negativo falta
};

export type TurnoDeCaja = {
  id: string;
  aperturaIso: string;
  montoInicial: number;
  efectivoDelTurnoAnterior?: number; // lo que dejó el turno anterior al cerrar
  ventas: VentaDelTurno[];
  cierre?: CierreDeCaja;
};

