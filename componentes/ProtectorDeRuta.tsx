"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { puedeEntrar, type Rol } from "@/librerias/roles";

export default function ProtectorDeRuta({
  rol,
  children,
}: {
  rol: Rol;
  children: ReactNode;
}) {
  const ruta = usePathname() ?? "";

  if (!puedeEntrar(rol, ruta)) {
    return (
      <div
        role="alert"
        className="mx-auto max-w-md rounded-xl border border-borde bg-superficie p-6 text-center"
      >
        <h1 className="text-xl font-bold text-texto">Acceso no permitido</h1>
        <p className="mt-2 text-texto-suave">Tu rol no tiene permiso para ver esta pantalla.</p>
        <Link
          href="/inicio"
          className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-primario px-4 font-semibold text-primario-texto"
        >
          Volver al inicio
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}