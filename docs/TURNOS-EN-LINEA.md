# Turnos en línea | Guía para el personal técnico de la clínica

Colveto incluye una página para reservar turnos, enlaces por correo para confirmar, cancelar o reprogramar una reserva y un portal para veterinarios derivantes. Esta guía explica cómo habilitar el acceso desde internet y vincular la página de reservas con el sitio web de la clínica. Tiempo estimado de configuración: entre 15 y 30 minutos.

## Qué servicio publicar

Si la clínica usa una computadora central en su red local, los puertos cumplen funciones distintas.

| Puerto | Contenido | Acceso |
| --- | --- | --- |
| **3737** | Aplicación del personal y datos de la clínica | Solo para la red interna. **Nunca publiques este puerto directamente en internet.** |
| **3738** | Reserva de turnos, derivaciones, seguimiento y enlaces de los correos | Servicio público para conectar al túnel o al proxy inverso |

En el puerto 3738, la aplicación del personal (`/app/`), la API que requiere autenticación y la creación de cuentas devuelven **404**. Esas funciones internas no están disponibles en este puerto, aunque se cuente con usuario y contraseña.

> **Disponibilidad.** Si usás una computadora central, la página de turnos funciona mientras el equipo esté encendido, conectado a internet y con Colveto o su servidor en ejecución. Para recibir reservas las 24 horas, considerá un servidor virtual privado (VPS). Consultá [INSTALL.md](INSTALL.md).

> **Si ya usás un VPS.** Si instalaste Colveto con `deploy.sh`, la página de reservas ya está disponible en `https://<dominio>/`. Pasá al paso 3. La configuración del VPS puede servir también la aplicación del personal. La prueba de bloqueo de `/app/` del paso 5 corresponde al servicio público separado del puerto 3738.

## 1. Activar el acceso público en la computadora central

**Con la aplicación de escritorio**, entrá en **Configuración → Reserva de turnos online**, marcá **Activar la reserva pública de turnos por internet**, guardá los cambios y reiniciá Colveto.

**Con el servidor independiente**, iniciá el servidor con la variable `PUBLIC_PORT`. Reemplazá la ruta de ejemplo por la carpeta de datos de la clínica.

```bash
PUBLIC_PORT=3738 DATA_DIR="/ruta/a/los/datos" node server-standalone.js
```

De forma predeterminada, el puerto 3738 solo acepta conexiones desde el propio equipo (`127.0.0.1`). Esto sirve para instalar el túnel de la opción A en la computadora central.

Si usás la opción B con un proxy inverso en otro equipo, agregá `PUBLIC_HOST=0.0.0.0` al iniciar el servidor y configurá el firewall para que solo ese proxy pueda acceder al puerto 3738.

## 2. Publicar el servicio del puerto 3738

### Opción A. Túnel de Cloudflare (recomendada)

El túnel permite usar HTTPS sin abrir puertos en el router. Para esta configuración, Cloudflare debe gestionar el DNS del dominio de la clínica. Podés usar el plan gratuito.

1. En el [panel de Cloudflare](https://dash.cloudflare.com), abrí **Zero Trust → Networks → Tunnels → Create a tunnel**. Elegí **Cloudflared** y asignale el nombre `colveto`.
2. Instalá `cloudflared` en la computadora central siguiendo las instrucciones del panel. En Windows, ejecutá `winget install --id Cloudflare.cloudflared` y después el comando `cloudflared service install <token>` que te muestra Cloudflare. El servicio se iniciará con Windows.
3. En **Public Hostname**, configurá los siguientes campos con el dominio de la clínica.

   | Campo | Ejemplo |
   | --- | --- |
   | Subdomain | `turnos` |
   | Domain | `miclinica.com.ar` |
   | Service | `HTTP` |
   | URL | `localhost:3738` |

**Nunca uses `localhost:3737` como destino del túnel.**

### Opción B. Proxy inverso existente

Si la clínica ya tiene un proxy inverso en un NAS, servidor o firewall, configurá el subdominio con HTTPS y dirigí las solicitudes a `http://<IP-de-la-computadora-central>:3738`. Asegurate de reenviar el encabezado `X-Forwarded-For`.

Ejemplo de configuración con Caddy:

```caddyfile
turnos.miclinica.com.ar {
    reverse_proxy 192.168.1.10:3738
}
```

## 3. Configurar Colveto

Iniciá sesión con una cuenta de administrador y abrí **Configuración**.

- En **Dirección pública del servidor para confirmar y cancelar turnos**, ingresá la URL pública, por ejemplo `https://turnos.miclinica.com.ar`. Colveto la usa para generar los enlaces de los correos.
- En **Clínica → Sitio web**, ingresá la dirección del sitio de la clínica. El enlace «Volver al sitio» de la página de reservas llevará a esa dirección.
- En **Reserva de turnos online**, elegí los motivos de consulta disponibles y la anticipación mínima para reservar.
- En **Servidor SMTP**, configurá el envío de correos para que los clientes reciban las confirmaciones.

Guardá la configuración.

## 4. Agregar un botón al sitio web de la clínica

Incluí un enlace en el menú o en la página de inicio. Reemplazá la dirección de ejemplo por la URL pública de la clínica.

```html
<a href="https://turnos.miclinica.com.ar/"
   style="display:inline-block;padding:12px 22px;border-radius:8px;
          background:#2563eb;color:#fff;font-weight:600;text-decoration:none">
  Reservar turno online
</a>
```

Si usás WordPress, Wix, Squarespace u otro editor de sitios, agregá un botón que apunte a `https://turnos.miclinica.com.ar/`.

## 5. Verificar el funcionamiento

Desde un celular, desconectá el Wi-Fi de la clínica y usá datos móviles (4G o 5G). Hacé la prueba con el dominio real de la clínica.

- [ ] Al abrir `https://turnos.miclinica.com.ar/` aparece la página de reservas con el nombre de la clínica.
- [ ] Si publicaste el servicio del puerto 3738, `https://turnos.miclinica.com.ar/app/` devuelve **404 — No encontrado**.
- [ ] Al reservar un turno de prueba, el turno aparece en la agenda de Colveto.
- [ ] Llega el correo de confirmación y funcionan los enlaces para confirmar y cancelar el turno.

Al terminar, eliminá el turno de prueba.
