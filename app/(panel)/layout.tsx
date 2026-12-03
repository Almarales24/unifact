import Link from "next/link";
import { BarraSuperior } from "@/componentes/BarraSuperior";
import { MenuLateral } from "@/componentes/MenuLateral";
import { datosDelNegocio } from "@/librerias/datosDelNegocio";
import { nombresDeRoles, opcionesPorRol, rolTemporal } from "@/librerias/roles";
import ProtectorDeRuta from "@/componentes/ProtectorDeRuta";
import CierreAutomatico from "@/componentes/CierreAutomatico";

// Valor temporal: se reemplaza por el usuario real cuando se conecte el inicio de sesión.
const nombreDeUsuarioTemporal = "Usuario de prueba";

export default function DisposicionDelPanel({
  children,
}: {
  children: React.ReactNode;
}) {
  const opciones = opcionesPorRol[rolTemporal];
  const iniciales = nombreDeUsuarioTemporal
    .split(" ")
    .slice(0, 2)
    .map((palabra) => palabra[0])
    .join("");

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col border-b border-borde bg-superficie md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="border-b border-borde p-4">
          <p className="text-2xl font-bold text-primario">UniFact</p>
          <p className="mt-2 font-semibold">{datosDelNegocio.nombre}</p>
          <p className="font-mono text-xs text-texto-suave">NIT {datosDelNegocio.nit}</p>
          <p className="text-xs text-texto-suave">{datosDelNegocio.direccion}</p>
        </div>

        <div className="flex items-center gap-3 border-b border-borde p-4">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primario font-bold text-primario-texto"
          >
            {iniciales}
          </span>
          <div>
            <p className="font-semibold">{nombreDeUsuarioTemporal}</p>
            <p className="text-sm text-texto-suave">{nombresDeRoles[rolTemporal]}</p>
          </div>
        </div>

        <div className="flex-1 p-4">
          <MenuLateral opciones={opciones} />
        </div>

        <div className="p-4">
          <Link
            href="/iniciar-sesion"
            className="flex min-h-12 items-center justify-center rounded-lg border border-borde font-semibold text-primario hover:bg-superficie-suave"
          >
            Cerrar sesión
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
<BarraSuperior />
<CierreAutomatico />
  <main className="flex-1 p-6">
  <ProtectorDeRuta rol={rolTemporal}>{children}</ProtectorDeRuta>
  </main>
      </div>
    </div>
  );
}