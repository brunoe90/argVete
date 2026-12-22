argVete | Guía de vacunación, recordatorios y versión de Windows
===============================================================

Edición en castellano de Colveto 0.7.1. En Windows figura como Colveto ES.
Repositorio del proyecto: https://github.com/brunoe90/argVete
Proyecto original: https://github.com/Colveto/colveto

IMPORTANTE PARA EL USO DIARIO

En la instalación local de Windows, dejá Colveto ES abierto o minimizado
en la computadora que guarda los datos de la clínica. Si cerrás la última
ventana, apagás la PC o la suspendés, no se envían correos mientras tanto.
Para enviarlos también hacen falta internet y un servidor de correo configurado.

El aviso que ve el veterinario está en el Panel principal. El correo automático
va al propietario. No hay una notificación independiente de Windows para el
veterinario. Si solo querés consultar los pendientes, no necesitás configurar
el correo.

1. REGISTRAR UNA VACUNA Y PROGRAMAR EL PRÓXIMO AVISO
----------------------------------------------------

1) En Propietarios, verificá el correo de la persona que recibirá el aviso.
2) Entrá en Pacientes, abrí la ficha y elegí «+ Prestación médica».
3) Primero ingresá la fecha en que aplicaste la vacuna, incluso si fue otro día.
4) En Tipo, elegí «Vacunación». En Título, escribí el nombre de la vacuna.
   Podés anotar la dosis aplicada, el laboratorio y el lote en la descripción.
5) Verificá que esté marcada la opción «Programar un recordatorio automático
   para el propietario». Al elegir Vacunación se proponen 12 meses.
6) Revisá «Fecha del recordatorio». Para otro intervalo, elegí la fecha
   exacta en el calendario. Si modificás la fecha de aplicación después de
   elegir el tipo, revisá también la del aviso porque no se recalcula sola.
7) Escribí un título que el propietario entienda, por ejemplo «Luna — recordar
   próxima dosis de [nombre de la vacuna]». La plantilla predeterminada incluye
   el título y las notas del recordatorio en el correo. Evitá notas internas.
8) Presioná Guardar. En la ficha, buscá «Recordatorios programados» y verificá
   que el aviso esté Pendiente.

Ejemplo de fechas
  Aplicación registrada                15/04/2026
  Próxima dosis prevista a 12 meses    15/04/2027
  Aviso con 7 días de anticipación     08/04/2027

Si querés avisar una semana antes, seleccioná 08/04/2027 como fecha del
recordatorio y escribí 15/04/2027 en el mensaje como fecha de la próxima dosis.
El ajuste de horas de anticipación para los turnos no adelanta las vacunas.
Los 12 meses son una propuesta del sistema. Usá el intervalo que corresponda
al plan de vacunación del paciente.

Cada aviso es único. Al aplicar otra dosis, creá una nueva prestación y
programá el siguiente aviso. La edición de una prestación existente no ofrece
esta opción. Si la mascota ya recibió la dosis y quedó un aviso pendiente
para esa misma dosis, cancelalo en la ficha para evitar duplicados.

2. CONFIGURAR EL CORREO Y PROBARLO
----------------------------------

1) Abrí Configuración y buscá «Servidor SMTP (envío de correos)».
2) Completá servidor, puerto, conexión segura, usuario, contraseña y datos
   del remitente según tu proveedor. Usá una contraseña de aplicación si
   tu proveedor la requiere.
3) En «Dirección para test» ingresá un correo tuyo y presioná «Enviar un
   correo electrónico de prueba». Comprobá la bandeja de entrada y el spam.
4) Antes de activar los envíos, revisá si hay avisos vencidos de clientes
   reales. El interruptor habilita tanto turnos como seguimientos.
5) En «Configuración de los recordatorios», seleccioná Sí para activar los
   recordatorios automáticos. Revisá la plantilla de seguimiento y presioná
   «Guardar configuración». No hace falta una URL pública para enviar un
   recordatorio simple.

Para probar el circuito completo, usá datos ficticios en una base de prueba
y tu propia dirección como correo del propietario. Cargá una vacunación con
el aviso para hoy. Dejá la app abierta hasta el próximo control, volvé a
entrar en la ficha y comprobá el estado y la recepción del mensaje.

3. CONTROL DIARIO Y PROBLEMAS DE ENVÍO
--------------------------------------

Al abrir la clínica, iniciá Colveto ES y entrá al Panel principal. La lista
incluye los avisos pendientes vencidos y los de los próximos 30 días. Muestra
los primeros ocho por fecha y el total. Podés abrir la ficha desde el nombre
del paciente. Si no hay pendientes en ese período, la lista no aparece.

El primer control se ejecuta unos 10 segundos después de iniciar el servidor
y se repite cada 5 minutos. Si cerraste la app el viernes y un seguimiento
vencía el domingo, al abrirla el lunes intentará enviarlo si sigue pendiente,
los envíos están habilitados y el propietario tiene correo.

En Pacientes → ficha → Recordatorios programados:

  Pendiente   Aún no se envió. Revisá fecha, correo y configuración SMTP.
  Enviado     El servidor de correo aceptó el mensaje. No confirma su lectura
              ni que el paciente haya recibido la vacuna.
  Error       Pasá el cursor sobre Error para ver el motivo. Corregí el
              problema y contactá al propietario por separado. El sistema
              no reintenta automáticamente los avisos que fallaron.

Los avisos sin correo quedan pendientes. Los enviados o fallidos ya no
aparecen en la lista de pendientes del panel. Revisá la ficha si tenés dudas.

Fechas en Argentina: esta versión usa UTC para decidir cuándo comienza el día
de envío. Puede procesar el aviso desde las 21 h del día anterior en Argentina.
Algunas vistas también pueden mostrar un día menos. Verificá la fecha elegida
en el formulario antes de guardar. No hay una hora de envío configurable.

Si la clínica usa un servidor independiente que queda funcionando, ese servidor
procesa los avisos aunque se cierren los equipos cliente. En la instalación
local no hay un servicio de Windows ni ejecución en la bandeja del sistema.

4. INSTALAR O PROBAR EN WINDOWS
------------------------------

Para usar la aplicación ya compilada, no hace falta instalar Node.js.

  Instalador para Windows de 64 bits
  release\Colveto-ES-0.7.1-win-x64.exe

  Para probar sin instalar
  release\win-unpacked\Colveto ES.exe

El instalador se ejecuta con un clic para el usuario actual. La versión
descomprimida necesita toda la carpeta win-unpacked, incluido resources\app.asar.
No copies solo su .exe. Cerrá una versión antes de abrir la otra.

Ambas usan por defecto la misma base de datos de Colveto ES. Probar sin
instalar también puede modificar datos reales. La carpeta release contiene
el programa compilado. Los datos locales se guardan por separado.

  Carpeta de datos: %APPDATA%\Colveto ES
  Base de datos:    %APPDATA%\Colveto ES\vet-clinic.db

Para abrir la carpeta, presioná Windows + R, pegá la ruta y presioná Enter.
Antes de actualizar, hacé una copia de seguridad desde Configuración y
resguardá también los archivos adjuntos. No publiques datos de pacientes,
credenciales ni copias de seguridad en GitHub.

5. COMPARTIR UNA CLÍNICA ENTRE VARIAS COMPUTADORAS
-------------------------------------------------

En la computadora principal, abrí Colveto ES y usá la clínica que ya creaste.
El servidor se inicia automáticamente. En Configuración → Servidor (varios
equipos), copiá la dirección que se indica para los demás equipos de la clínica.
Usá la IP de la red local, no localhost. El puerto predeterminado es 3737.

En la segunda computadora, conectada a la misma red privada por cable o Wi-Fi,
elegí una opción. Reemplazá la IP de ejemplo por la que copiaste.

  Navegador: abrí http://192.168.1.10:3737/app/ y guardá la página en favoritos.
  No hace falta instalar Colveto en ese equipo.

  Aplicación: elegí «Conectarse a una clínica», ingresá http://192.168.1.10:3737
  sin /app/ y presioná Conectar. Si ya configuraste otra clínica en ese equipo,
  entrá en Configuración → Servidor (varios equipos) → URL del servidor,
  ingresá la dirección y elegí «Guardar y volver a cargar». Cambiar el servidor
  no fusiona las bases de datos. «Restablecer este PC» permite volver a la local.

Cada persona inicia sesión con su propia cuenta de la clínica principal.
Dejá la aplicación abierta o minimizada en la PC principal para que los demás
puedan conectarse y se procesen los recordatorios. Podés cerrar los clientes.

Si no conecta, abrí http://192.168.1.10:3737/api/ping desde el segundo equipo.
Si aparece "ok":true, el servidor responde. Si no, revisá la IP, que la PC
principal esté activa, que la red no aísle a los invitados y que el firewall
de la PC principal permita Colveto ES en redes privadas. Si la IP cambia,
podés reservarla para la PC principal en el router.

Usá esta conexión HTTP solo en una red privada de confianza. No publiques
el puerto 3737 en internet. Para acceder desde otra red, usá una VPN o una
instalación de servidor con HTTPS. La página pública de turnos es independiente.

6. GENERAR EL .EXE DESDE EL CÓDIGO FUENTE
------------------------------------------

Solo para quien prepara el instalador. Usá Windows x64, Git y Node.js 22
con npm, como en la compilación del proyecto. Abrí PowerShell en la carpeta
que contiene package.json.

Primera instalación o cuando cambien las dependencias:

    node -v
    npm.cmd ci

Cada vez que quieras generar una nueva compilación:

    npm.cmd run package:win

Este comando compila la interfaz y genera el instalador NSIS y win-unpacked
directamente en release\, sin publicar nada. Si la versión sigue siendo la
misma, se reutilizan los nombres de archivo. Cerrá la aplicación descomprimida
antes de compilar. Si Windows informa que app.asar está en uso, cerrá también
los editores que tengan abierto ese archivo y volvé a intentar.

Para probar desde el código sin generar el instalador:

    npm.cmd run dev

Para una prueba aislada, antes de ejecutar el comando anterior, podés definir
una carpeta de datos nueva en esa ventana de PowerShell:

    $env:COLVETO_DATA_DIR = Join-Path $env:TEMP ("argVete-prueba-" + [guid]::NewGuid())
    New-Item -ItemType Directory -Path $env:COLVETO_DATA_DIR
    npm.cmd run dev

Usá «Crear una clínica» en esa prueba. No la conectes al servidor de producción.
Cerrá esa ventana de PowerShell al terminar. La carpeta de prueba permanece
en el disco, pero la variable no se conserva en nuevas ventanas.

7. SUBIR EL CÓDIGO Y PUBLICAR UNA VERSIÓN EN GITHUB
---------------------------------------------------

En esta copia, origin apunta a brunoe90/argVete y upstream al Colveto original.
Revisá los archivos antes de subir cambios. Para subir solo esta guía:

    git status
    git add readme.txt
    git diff --cached --stat
    git commit -m "Documentar vacunación, recordatorios y compilación en Windows"
    git push origin main

release\, dist\ y node_modules\ se excluyen del código fuente. Un push a
main por sí solo no publica el instalador. Para distribuirlo elegí una vía:

  Manual. En GitHub → Releases, creá un borrador para el commit compilado.
  Adjuntá juntos el instalador .exe, su .exe.blockmap y latest.yml de la
  misma compilación. El usuario solo necesita descargar el instalador.

  Automática. Revisá y habilitá el flujo Installateurs en GitHub Actions.
  Antes de lanzar una nueva versión, actualizá la versión en package.json y
  package-lock.json, confirmá los cambios y subilos. Creá y subí una etiqueta
  v seguida de esa misma versión. Por ejemplo, solo para una versión 0.7.2:

    git tag v0.7.2
    git push origin v0.7.2

  El flujo prepara instaladores de Windows y macOS y crea un borrador.
  Revisá los archivos, los créditos y las notas antes de publicarlo.

El .blockmap permite descargas incrementales y latest.yml identifica la
versión y su integridad. En esta edición colveto.updateRepo está vacío, por
lo que publicar una release no activa las actualizaciones automáticas.

Licencia del proyecto: GNU AGPL-3.0 o posterior. Ver LICENSE.
