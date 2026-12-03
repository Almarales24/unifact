# UniFact

Aplicación web de facturación e inventario para licorerías pequeñas. Proyecto de Calidad del Software 2026.

Estado actual: **demostración del frontend con datos de prueba**. Todavía no hay base de datos ni inicio de sesión real: la información se guarda en el navegador de quien la prueba.

## Qué necesitas

- Node.js 20.9 o superior
- Git

## Cómo ejecutarla

```powershell
git clone https://github.com/Almarales24/unifact.git
cd unifact
npm install
npm run dev
```

Abre http://localhost:3000 en el navegador. Usa `localhost` y no la dirección IP del computador.

En la pantalla de inicio de sesión escribe cualquier correo con formato válido y cualquier contraseña. Es temporal: el inicio de sesión real llegará con el backend.

## Qué se puede probar

- **Caja:** abrir turno con monto inicial, cerrar con conteo de efectivo y ver la diferencia. El siguiente turno muestra lo que dejó el anterior.
- **Ventas:** buscar por código de barras o nombre, verificar mayoría de edad, pagar con efectivo, tarjeta o transferencia (también combinados), calcular el cambio e imprimir la factura. No deja vender sin caja abierta ni más unidades de las que hay.
- **Productos:** crear y editar productos con validaciones. Los cambios de precio quedan registrados.
- **Inventario:** ver existencias y estado (normal, stock bajo, agotado) y hacer ajustes con motivo.
- **Compras:** registrar entradas de mercancía por unidades o por cajas.
- **Facturas:** listado, búsqueda, reimpresión y anulación con motivo (solo el dueño). La anulación puede devolver las unidades al inventario y descuenta de la caja el dinero devuelto.
- **Clientes:** guardar clientes con autorización de tratamiento de datos (Ley 1581 de 2012) y facturar a su nombre.
- **Reportes:** ventas por período, consolidado de impuestos, ventas por medio de pago, productos más vendidos y descarga en CSV para Excel.
- **Inicio:** alertas de stock mínimo.

El IVA y el impuesto al consumo son opcionales: el vendedor fija el precio final y los porcentajes quedan en 0 si no aplican.

## Probar los roles

Los permisos por pantalla ya funcionan, pero el rol se elige a mano mientras no exista el inicio de sesión real. Abre `librerias/roles.ts` y cambia el valor de `rolTemporal` por `"dueno"`, `"cajero"`, `"bodega"` o `"contador"`. El menú y las pantallas permitidas cambian según el rol.

## Volver a los datos de prueba

Los datos viven en el navegador. Para borrarlos, abre la consola (F12, pestaña Consola), pega esto y recarga la página:

```js
["unifact.catalogo","unifact.turnos-de-caja","unifact.facturas","unifact.compras","unifact.clientes"].forEach((clave) => localStorage.removeItem(clave))
```

## Seguridad

- Revisión automática antes de cada commit: bloquea archivos sensibles (`.env`, llaves, copias de base de datos) y busca claves o contraseñas con gitleaks. Requiere tener gitleaks instalado (`winget install gitleaks.gitleaks`).
- `.gitignore` cubre archivos de entorno, llaves y exportaciones.
- Encabezados de seguridad HTTP configurados en `next.config.ts`.
- Cierre automático de sesión tras 15 minutos sin actividad.
- La rama `main` está protegida contra borrado y reescritura del historial.
- `npm audit --omit=dev` sin vulnerabilidades conocidas.

Importante: los permisos por rol de esta versión solo controlan lo que se muestra en pantalla. Cuando exista el backend, el servidor debe exigirlos de verdad.

## Pendiente

- Base de datos e inicio de sesión reales (backend).
- Usuarios creados por el dueño.
- Decisión final entre despliegue local o en la nube, y copias de seguridad.
- Descarga de reportes en Excel (.xlsx) y PDF.
- Envío de la factura por correo.
- Factura electrónica de la DIAN: esta versión emite un documento interno.

## Estructura

- `app/`: pantallas (inicio de sesión y panel con sus secciones)
- `componentes/`: piezas reutilizables (menú, barra superior, factura, panel de pagos)
- `librerias/`: lógica (impuestos, pagos, caja, catálogo, facturas, reportes, validaciones)
- `tipos/`: definiciones de datos
- `scripts/` y `.githooks/`: revisión de seguridad antes de cada commit