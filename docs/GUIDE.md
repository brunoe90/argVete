# Guía de Colveto — instalación, configuración y uso

Esta guía acompaña a una clínica veterinaria de principio a fin, sin necesidad de conocimientos técnicos. Calculá aproximadamente **una hora** para completar la instalación y la configuración, incluido el catálogo.

**Índice**

1. Elegir el tipo de instalación
2. Instalar Colveto
3. Primer inicio
4. Completar la configuración
5. Preparar el catálogo
6. Agregar al equipo
7. Importar los datos del software anterior
8. Utilizar Colveto en el día a día
9. [Servidor local y varias computadoras](#9-servidor-local-y-varias-computadoras)
10. Copias de seguridad, seguridad y actualizaciones
11. Problemas frecuentes

---

## 1. Elegir el tipo de instalación

| Tu clínica | Qué hay que hacer |
|---|---|
| **Un solo ordenador** | Instalar Colveto en ese ordenador. Eso es todo. |
| **Varios ordenadores** | Instalar Colveto en el ordenador **central** (el que permanece encendido durante el horario de atención). Los demás equipos se conectan a él: ver capítulo 9. |
| **Acceso desde cualquier lugar, reserva de citas las 24 horas** | Instalar Colveto en un servidor en línea (VPS): ver [INSTALL.md](INSTALL.md). Se recomienda encargar esta tarea a un profesional informático. |

En todos los casos, **los datos permanecen bajo tu control**: no se envía ninguna información a los autores de Colveto.

---

## 2. Instalar Colveto

1. Abrí la página **[github.com/Colveto/colveto/releases](https://github.com/brunoe90/argVete/releases/)**.
2. En la última versión, dentro de la sección *Assets*, descargá el archivo correspondiente a tu ordenador:

| Ordenador | Archivo |
|---|---|
| Windows | `Colveto-…-win-x64.exe` |
| Mac reciente (chip Apple M1, M2, M3…) | `Colveto-…-mac-arm64.dmg` |
| Mac antiguo (procesador Intel) | `Colveto-…-mac-x64.dmg` |

> **¿Qué Mac tengo?** Menú → *Acerca de este Mac*. «Chip Apple M…» = archivo `arm64`; «Procesador Intel» = archivo `x64`.

### Windows

Hacé doble clic en el archivo descargado. Si Windows muestra **«Windows protegió tu PC»**, hacé clic en **Más información** y después en **Ejecutar de todas formas**. Colveto se instalará y se abrirá; se creará un icono en el escritorio.

La primera vez, el **Firewall de Windows** puede solicitar autorización para Colveto: permití el acceso en las **redes privadas** (necesario si otros equipos se van a conectar).

### Mac

Abrí el archivo `.dmg` y arrastrá **Colveto** a la carpeta **Aplicaciones**.

En el primer inicio, macOS puede impedir que se abra la aplicación (porque no está firmada por Apple): andá a **Configuración del Sistema → Privacidad y seguridad** y hacé clic en **Abrir de todos modos**.

Este procedimiento solo debe realizarse una vez.

---

## 3. Primer inicio

### 3.1 Nueva clínica o equipo adicional

Colveto pregunta cómo se utilizará el ordenador:

- **Crear una clínica para usar Colveto por primera vez**. Elegí esta opción en la computadora principal si todavía no creaste la clínica.
- **Conectarse a una clínica que ya usa Colveto en otro equipo**. Seguí los pasos del [capítulo 9](#9-servidor-local-y-varias-computadoras).

### 3.2 La cuenta de administrador

Ingresá el nombre completo, un **nombre de usuario** (sin espacios, por ejemplo `mdupont`) y una **contraseña** de al menos 8 caracteres.

Esta cuenta tiene todos los permisos: guardá bien sus datos.

Después, leé las **condiciones de uso** que aparecen debajo del formulario y marcá la casilla para aceptarlas en nombre de la clínica: Colveto es gratuito y se proporciona sin garantía, y la clínica sigue siendo responsable de sus datos, sus copias de seguridad y sus obligaciones legales.

Las condiciones pueden consultarse en cualquier momento desde ⚙️ Configuración.

> En un servidor en línea también se solicita un **código de instalación**: aparece al finalizar la instalación del servidor. Impide que otra persona cree la cuenta de administrador en tu lugar.

### 3.3 La autenticación de dos factores (obligatoria para el administrador)

Protege los datos médicos incluso si alguien descubre la contraseña.

1. Instalá en tu teléfono una aplicación de autenticación: *Google Authenticator*, *Microsoft Authenticator* o *2FAS* (gratuitas).
2. Desde la aplicación, escaneá el **código QR** que muestra Colveto.
3. Ingresá el **código de 6 dígitos** que aparece en la aplicación.
4. Colveto mostrará unos **códigos de recuperación**: **anotalos en papel** y guardalos en un lugar seguro. Permiten iniciar sesión si perdés el teléfono (cada código puede utilizarse una sola vez).

A partir de entonces, en cada inicio de sesión, Colveto solicitará la contraseña **y** el código del teléfono.

### 3.4 Configuración rápida (4 pasos)

Podés omitir cualquiera de los pasos y modificar todo posteriormente desde **Configuración**.

1. **Clínica**: nombre (obligatorio), dirección, teléfono, correo electrónico, sitio web y número de IVA. Esta información aparece en las facturas, los correos electrónicos y la página de reserva de citas.
2. **Horarios**: horario de apertura, días de atención (en azul; hacé clic en un día para habilitarlo o deshabilitarlo) y **dirección pública** (dejala vacía si Colveto solo es accesible desde la clínica).
3. **Correos electrónicos**: servidor de envío de tu servicio de correo (ver 4.2). Utilizá el botón **Enviar un correo de prueba** para verificar la configuración.
4. **Facturación**: prefijo y próximo número de factura (continuá la numeración de tu software anterior), y dirección de correo de tu asesoría contable si debe recibir una copia de las facturas pagadas.

---

## 4. Completar la configuración

Menú **⚙️ Configuración**. No olvides hacer clic en **Guardar configuración** al final de la página.

### 4.1 Clínica

Nombre, número de empresa, dirección, IVA, teléfono, correo electrónico, sitio web y **firma de los correos electrónicos** (texto libre de varias líneas; por defecto: nombre, sitio web y teléfono).

**Logo en las facturas** (por el momento, solo en la versión de servidor): colocá tu logo (imagen PNG) con el nombre `logo-invoice.png` en la carpeta de Colveto del servidor (ver [INSTALL.md](INSTALL.md)).

### 4.2 Correos electrónicos

Son indispensables para los recordatorios, las confirmaciones de citas y el envío de facturas.

Tu proveedor de correo electrónico proporciona esta información (buscá «configuración SMTP» en su sitio web):

| Campo | Ejemplo |
|---|---|
| Servidor SMTP | `smtp.monfournisseur.lu` |
| Puerto / seguridad | 587 + STARTTLS, o 465 + SSL/TLS |
| Usuario / contraseña | Los de la cuenta de correo |
| Correo y nombre del remitente | `cabinet@moncabinet.lu`, «Clínica Los Tilos» |

> **Gmail**: creá una «contraseña de aplicación» (cuenta de Google → Seguridad) y utilizala en lugar de tu contraseña habitual.

Hacé clic en **📧 Enviar un correo de prueba**.

### 4.3 Recordatorios automáticos

Activá los recordatorios y elegí con cuánta anticipación se enviarán (24 h = el día anterior).

Las plantillas de correo electrónico (recordatorio de cita, recordatorio de vacunación, factura, informe, historial clínico, análisis) pueden modificarse. Si se dejan vacías, se utiliza una plantilla predeterminada.

Las palabras entre llaves, como `{{patientName}}`, se reemplazan automáticamente.

### 4.4 Horarios y tipos de citas

- **Horarios de la clínica**: intervalo horario que aparece en la agenda y duración de los intervalos (15, 20 o 30 minutos).
- **Tipos de citas**: para cada tipo (consulta, vacunación…), una **color**, una **duración** predeterminada, el **orden** de visualización y dos casillas:
  - **En línea**: se ofrece en la página de reserva de citas para los clientes.
  - **Derivados**: únicos motivos permitidos para un cliente derivado por otro veterinario.

### 4.5 Reservas en línea

- **Anticipación mínima** para reservar una cita en línea (1 hora por defecto; 24 horas = no se permiten citas para el mismo día).
- **Con varios veterinarios**, el cliente elige su veterinario o «Sin preferencia». En ese caso, solo ve los horarios en los que ese veterinario está disponible. Si selecciona «Sin preferencia», la cita se asigna al primer veterinario disponible. Con un solo veterinario, no cambia nada para el cliente.
- Para que la página de reservas sea accesible desde Internet y pueda incorporarse al sitio web de la clínica, entregá [TURNOS-EN-LINEA.md](TURNOS-EN-LINEA.md) a tu informático (entre 15 y 30 minutos de trabajo). En la aplicación de escritorio, hay que marcar **Activar acceso público** y después reiniciar Colveto.

### 4.6 Facturación y contabilidad

Prefijo y contador de facturas, **copia contable** de las facturas pagadas (correo electrónico de la asesoría contable) y cuentas Sage para la exportación contable.

### 4.7 Copias de seguridad — configurar desde el primer día

Ver capítulo 10.

### 4.8 VAMREG — antibióticos (solo Bélgica)

Para las clínicas belgas que disponen de un **depósito de medicamentos**: Colveto declara automáticamente en el registro VAMREG de la AFMPS los antibióticos recibidos (registro *IN*) y dispensados (registro *OUT*).

Fuera de Bélgica, dejá este módulo desactivado.

> **¿Qué especies?** VAMREG incluye a los **caballos** y los **peces de acuicultura** desde el 1 de julio de 2026, y a los perros, gatos y otros animales de compañía a partir del 1 de enero de 2029.
>
> Los bovinos, cerdos, aves de corral, terneros, conejos y pequeños rumiantes se declaran en **Sanitel-Med**, no en VAMREG: Colveto no los envía.

1. **Crear la clave API**: en el portal de la AFMPS (app.fagg-afmps.be → FAMHP Connect → pestaña *Claves API*), con la cuenta del depósito que tenga el rol de «declarante». Seguí la guía de la AFMPS «VAMREG — Creación de una clave API».
2. **Configuración → Configurar VAMREG** (o menú 🇧🇪 VAMREG una vez activado):
   - Marcá **Activar declaraciones VAMREG** y elegí el entorno **Producción — declaraciones oficiales**.
   - Pegá la **clave API** y hacé clic en **Probar**: debe aparecer el mensaje «Conexión a VAMREG (producción) correcta».
   - Indicá el **número de colegiado predeterminado** (por ejemplo, F2345) y el **tipo de proveedor habitual** (distribuidor belga, farmacia…).
   - **Especies**: para cada especie de Colveto, seleccioná la especie VAMREG correspondiente o «No declarar». Por defecto, solo se declara el caballo.
   - Hacé clic en **Guardar**.
3. **Medicamentos**: en la ficha de cada antibiótico, marcá **🇧🇪 Antibiótico que debe declararse a VAMREG** y buscá el producto en la lista oficial (por nombre o código CNK). El CNK y el **contenido de un envase** se completan automáticamente: verificá este último (por ejemplo, 100 para un frasco de 100 mL si la unidad base es el mL). Un producto comprado en el extranjero se registra como «Producto extranjero».
4. **Usuarios**: ingresá el **número de colegiado** de cada veterinario.

Después, todo funciona automáticamente:

- Con cada **recepción de lote**, se declara una entrada (elegí el tipo de proveedor en la ventana «Recibir un lote»; la cantidad recibida debe corresponder a un número entero de envases).
- Con cada **factura validada** correspondiente a una especie declarada, se registra una salida a nombre del veterinario que dispensó el producto.
- Una **factura anulada** o un **lote corregido** se elimina o modifica en VAMREG, siempre que el trimestre siga abierto.
- No se envía ninguna información correspondiente a fechas anteriores a la activación del módulo.

La página **🇧🇪 VAMREG** muestra cada declaración:

- ✅ Enviada.
- ⏳ Pendiente (VAMREG no está disponible; se vuelve a intentar cada 15 minutos).
- ❌ Requiere corrección (se indica el motivo: falta el CNK, falta el número de colegiado, cantidad no entera…).

Corregí la ficha correspondiente y después hacé clic en **Enviar ahora**.

Seguís siendo responsable de tus declaraciones: revisá esta página al menos una vez por trimestre.

Todavía no se admiten las **preparaciones magistrales** ni la indicación (opcional); declaralas directamente en vamreg.be.

---

## 5. Preparar el catálogo

### Servicios (menú 🩺 Servicios)

**+ Nuevo servicio**: nombre, precio **sin IVA**, tipo de IVA, código y cuenta contable (opcionales).

Son las prestaciones que aparecerán en las facturas.

### Medicamentos (menú 💊 Medicamentos)

1. **+ Nuevo medicamento**: nombre, unidad base (comprimido, mL, g…), IVA y **unidades de venta** (por ejemplo, «caja de 30 comprimidos», «comprimido individual»).
2. En cada entrega, **+ Lote** («Recibir un lote»): número de lote, fecha de vencimiento, cantidad, precio pagado y proveedor. El botón **Calcular precio de venta con margen objetivo** propone los precios de venta.
3. El stock se descuenta automáticamente con cada factura. Para registrar una rotura o realizar un inventario, hacé clic en la cantidad restante para corregirla (menú 📦 Stock).
4. **Bélgica**: marcá *Antibiótico que debe declararse a VAMREG* en los antibióticos (ver 4.8).

### Protocolos (menú 🧪 Protocolos)

Un protocolo es un conjunto de servicios y productos que se facturan juntos (por ejemplo, «Castración de gato» = servicio + anestesia + medicamentos).

**+ Nuevo protocolo**, después **+ Servicio** / **+ Producto**.

Consejo: desde una factura, la opción *Guardar como protocolo* permite crear uno con un solo clic.

### Plantillas de informes (menú 📋 Plantillas de informes)

Textos predefinidos para los informes médicos (examen, tratamiento).

**+ Nueva plantilla**, o **Duplicar** una plantilla existente.

---

## 6. Agregar al equipo

### Usuarios (menú 👤 Usuarios)

**+ Nuevo usuario**: nombre, nombre de usuario, contraseña (mínimo 8 caracteres) y **rol**:

| Rol | Puede… |
|---|---|
| **Administrador** | Hacer todo: configuración, usuarios, informes financieros, validación de facturas y exportación contable |
| **Veterinario** | Gestionar agenda, clientes, animales, historiales clínicos y facturas |
| **Asistente** | Gestionar agenda, clientes, animales, preparación de facturas y cobros |

Cada persona tiene **su propia cuenta**: no compartas las credenciales.

En Bélgica, si VAMREG está activado, indicá también el **número de colegiado** de los veterinarios.

Una cuenta puede desactivarse (por ejemplo, cuando un empleado deja la clínica) sin perder el historial.

**Varios veterinarios.**

La casilla **🩺 Veterinario que atiende consultas** asigna a la cuenta **su propia agenda**: puede seleccionarse para una cita, tanto en la clínica como en línea.

Esta casilla está marcada por defecto para los veterinarios y los administradores. Desmarcala para un administrador que no atienda consultas (gerente, personal administrativo).

Las cuentas que tienen agenda muestran la etiqueta **🩺 Agenda** en la lista.

### Seguridad (menú 🔒 Seguridad)

Cada usuario puede activar la autenticación de dos factores (recomendada para todos) y consultar el **registro de inicios de sesión**.

---

## 7. Importar los datos del software anterior

Para practicar primero, descargá el [CSV de prueba con 10 propietarios y 20 mascotas ficticias](../mocked/dummy_data.csv). Seguí los [pasos para probar la importación](../README.md#probá-colveto-con-datos-ficticios) y elegí **Verificar sin guardar** para revisar el resultado sin modificar la base de datos.

1. En el software anterior, **exportá los clientes y los animales** en formato **Excel** o **CSV** (o solicitá esta exportación al proveedor del software).
2. En Colveto: **Configuración → Importar datos → Abrir el asistente de importación**, y después cargá el archivo.
3. Verificá la **asociación de columnas** propuesta por Colveto («APELLIDO» → Apellido del cliente, «Especie» → Especie…) y corregila si es necesario. Las columnas que no se asocien se copiarán en las observaciones para no perder información.
4. Hacé clic en **Verificar**: todavía no se guarda nada. Leé el resumen y los puntos que requieren revisión.
5. Hacé clic en **Importar**.

¿Tenés dos archivos separados (clientes y animales)?

Importá **primero los clientes** (con su número de cliente) y **después los animales** (con ese mismo número).

¿Hubo un error en una importación?

La opción **Anular esta importación**, disponible en el historial, elimina todo lo que se creó durante esa importación.

Las facturas antiguas permanecen en el software anterior, que se conserva como archivo legal.

---

## 8. Utilizar Colveto en el día a día

### Panel de control

Muestra las próximas citas y la información esencial del día.

### Agenda (menú 📅 Agenda)

- **+ Cita**: cliente (o nuevo cliente), animal, tipo, hora de inicio y finalización, notas.
- **⏸ Bloquear**: reservar un intervalo horario (reunión, vacaciones, cirugía), opcionalmente recurrente.
- Vista **Día** o **Semana**, botón **Hoy**.
- Dentro de una cita: estado y **✉ Enviar recordatorio ahora**.
- Las citas reservadas en línea por los clientes aparecen directamente en la agenda.

**Con varios veterinarios** (al menos dos cuentas con la opción «Veterinario que atiende consultas», ver § 6):

- Aparece una fila **Agendas** en la parte superior: marcá los veterinarios que querés mostrar. Cada uno tiene su propio color y Colveto recuerda tu selección en ese equipo. Inicialmente, cada veterinario ve su propia agenda.
- Cada cita pertenece a **un veterinario** (campo obligatorio en la cita). Por defecto, se te asigna a vos si sos veterinario.
- Un bloqueo puede afectar a **toda la clínica** (cierre, formación conjunta) o a **un solo veterinario** (vacaciones, cirugía): los demás siguen disponibles para recibir reservas.
- Dos veterinarios pueden tener una cita a la misma hora: solo se ocupa la agenda del veterinario correspondiente.

### Clientes y animales (menús 👥 Propietarios y 🐾 Pacientes)

- **+ Nuevo propietario**, y después, dentro de su ficha, **+ Nuevo animal**.
- La ficha del animal reúne: datos de identificación (microchip, fecha de nacimiento, peso, alergias…), **historial clínico**, **análisis**, **📎 archivos adjuntos** (radiografías, fotografías, documentos) y **📅 recordatorios programados** (vacunas, controles).

### Consulta: el acto médico

En la ficha del animal: **+ Acto médico**.

Elegí, si lo necesitás, una **plantilla de informe**, completá el examen y el tratamiento, y guardá.

Después podés utilizar:

- **📄 Informe PDF**.
- **✉ Enviar al cliente** (en francés o inglés).
- **✉ Enviar historial por correo electrónico** para enviar el historial completo.

### Facturación (menú 🧾 Facturación)

1. **+ Nueva factura**: seleccioná el cliente y después agregá las líneas (servicios, medicamentos o un protocolo completo), con un posible descuento.
2. La factura comienza como un **borrador**. En el momento del pago, registrá el **método de pago** (efectivo, tarjeta, transferencia, Payconiq, cheque).
3. El **administrador valida** los borradores (marcando la casilla y después haciendo clic en **✓ Validar selección**). La validación asigna el número definitivo, sin saltos en la numeración, y envía la factura por correo electrónico al cliente si tiene una dirección registrada.
4. Una factura validada ya no puede modificarse: en caso de error, utilizá **Anular factura** y creá una nueva.
5. **🖨 Imprimir / PDF** para obtener una versión en papel.

### Presupuestos (menú 📝 Presupuestos)

Funcionan como las facturas, con los estados enviado, aceptado o rechazado.

**→ Convertir en factura** cuando el cliente acepta.

### Informes (menú 📈 Informes, administrador)

Resumen financiero, actividad, rendimiento por empleado, **caja** (arqueo de caja, ingresos y egresos), **gastos mensuales**, **márgenes por medicamento** y **trazabilidad de lotes** (en caso de retirada de un producto farmacéutico: qué animales recibieron ese lote).

### Veterinarios remitentes (menús 🩻 y 🔗)

- **Veterinarios remitentes**: directorio de colegas que derivan casos a tu clínica.
- **Casos derivados**: casos recibidos mediante el formulario de derivación. El colega recibe un enlace seguro para seguir la evolución del caso.

### Exportación contable (menú 📊 Exportar a Sage)

Elegí el período y exportá el FEC o el CSV para tu asesoría contable.

---

## 9. Servidor local y varias computadoras

Colveto inicia un servidor local al abrir la aplicación de escritorio. La computadora donde creaste la clínica guarda la base de datos. Podés tener varias sesiones abiertas a la vez. Por ejemplo, recepción puede agendar un turno mientras el veterinario registra una vacuna desde el consultorio.

### Obtener la dirección en la computadora principal

1. Conectá los equipos a la misma red privada por Wi-Fi o cable.
2. En la computadora principal, abrí **Configuración → Servidor (varios equipos)**. Buscá **Servidor activo en esta computadora**.
3. Presioná **Copiar dirección** junto a la conexión de la clínica. Si hay varias, elegí la red que comparten los equipos. En los ejemplos usamos `http://192.168.1.10:3737`. Reemplazá esa dirección por la que copiaste. En otra computadora, `localhost` apunta a esa misma computadora.
4. Dejá la computadora principal encendida, sin suspender y con Colveto abierto o minimizado. Así los demás equipos pueden conectarse y el servidor puede enviar los recordatorios programados.

### Conectarse desde cada equipo adicional

- **Desde el navegador**, pegá la dirección y agregá `/app/` al final. Por ejemplo, `http://192.168.1.10:3737/app/`. Podés guardar la página en favoritos y usarla sin instalar Colveto.
- **Al abrir la aplicación por primera vez**, elegí **Conectarse a una clínica que ya usa Colveto en otro equipo**. Pegá la dirección sin `/app/` y presioná **Conectar**.
- **Si ya configuraste la aplicación**, entrá en **Configuración → Servidor (varios equipos) → URL del servidor**. Pegá la dirección sin `/app/`, presioná **Guardar y volver a cargar** y confirmá la recarga. Cambiar de servidor no fusiona las bases de datos.

Cada persona debe iniciar sesión con su propia cuenta de la clínica principal. Para comprobar la conexión, verificá que aparezcan los mismos pacientes en ambos equipos.

### Si no se conecta

Desde el segundo equipo, probá la dirección copiada con `/api/ping` al final, por ejemplo `http://192.168.1.10:3737/api/ping`. Si aparece `"ok": true`, el servidor responde. Revisá la dirección ingresada y si corresponde agregar `/app/`.

Si no responde, comprobá que Colveto siga abierto, que la IP coincida con la de Configuración y que el firewall de la computadora principal permita Colveto en redes privadas. Si la IP cambia con frecuencia, podés reservarla en el router.

**Mantené el puerto 3737 dentro de la red privada.** Para que los clientes reserven turnos desde internet, consultá la [guía de turnos en línea](TURNOS-EN-LINEA.md).

---

## 10. Copias de seguridad, seguridad y actualizaciones

### Copias de seguridad: indispensables

En **Configuración → Copia de seguridad de la base de datos**:

1. **Agregá** un destino: memoria USB, disco externo, carpeta de red (NAS) o carpeta sincronizada (iCloud Drive, OneDrive).
2. Activá la **copia de seguridad automática diaria** y elegí la hora.
3. Hacé clic en **💾 Crear copia de seguridad ahora** para verificar que funcione.

Una copia de seguridad guardada en el mismo disco que Colveto no protege frente a una falla del ordenador: utilizá al menos un destino **externo**.

Las instrucciones para **restaurar** una copia de seguridad también están disponibles en esa sección.

### Recuperar todos tus datos

**Configuración → Exportar mis datos**: exportación completa (JSON), una tabla en CSV o **Clientes y animales (CSV)** en un único archivo.

### Actualizaciones

Colveto comprueba automáticamente si existe una nueva versión (al iniciarse y después cada 6 horas).

Cuando hay una actualización disponible, aparece una barra azul:

- **Windows**: la actualización se descarga automáticamente; hacé clic en **Reiniciar e instalar**.
- **Mac**: hacé clic en **Descargar la nueva versión** y después reemplazá la aplicación en la carpeta Aplicaciones.

Antes de cada instalación, se realiza automáticamente una copia de la base de datos.

Opciones disponibles en **Configuración → Actualizaciones**.

### Tus responsabilidades

Colveto se proporciona gratuitamente y **sin garantía**.

La clínica es la única responsable de sus datos (copias de seguridad, seguridad) y del cumplimiento de sus obligaciones legales (RGPD, facturación, registro de medicamentos).

Ver el README.

---

## 11. Problemas frecuentes

**«Windows protegió tu PC»** → *Más información* → *Ejecutar de todas formas*.

**Mac no permite abrir Colveto** → Configuración del Sistema → Privacidad y seguridad → *Abrir de todos modos*.

**Los correos electrónicos no se envían** → Configuración → Correos electrónicos: verificá el servidor, el puerto, la seguridad y la contraseña (Gmail: contraseña de aplicación), y después utilizá *Enviar un correo de prueba*.

**Un equipo no encuentra el ordenador central** → ¿Está encendido el ordenador central? ¿Cambió su dirección (ver Configuración → Servidor)? ¿El firewall permite el acceso a Colveto?

**Perdí mi teléfono (autenticación de dos factores)** → Iniciá sesión con uno de tus **códigos de recuperación** y después volvé a activar la autenticación de dos factores desde 🔒 Seguridad con el nuevo teléfono.

**Un empleado olvidó su contraseña** → Un administrador debe abrir 👤 Usuarios → *Editar* y asignarle una nueva contraseña.

**Un veterinario no aparece en la agenda ni en las reservas en línea** → 👤 Usuarios → *Editar*: marcá **🩺 Veterinario que atiende consultas** y verificá que la cuenta esté activa.

**Una factura validada contiene un error** → *Anular factura* y después crear una nueva (una factura validada no puede modificarse, ya que es una obligación contable).

**VAMREG: una declaración permanece con el estado «Requiere corrección»** → Abrí 🇧🇪 VAMREG, leé el motivo y corregí la ficha del medicamento (CNK, contenido de un envase), el número de colegiado del veterinario (👤 Usuarios) o la cantidad del lote. Después hacé clic en **Enviar ahora**.

**«Clave API rechazada»** → La clave expiró o pertenece al entorno de pruebas. Creá una nueva desde el portal de la AFMPS.

**¿Tenés otra pregunta?** Abrí una incidencia en [github.com/Colveto/colveto/issues](https://github.com/brunoe90/argVete/issues/), sin incluir nunca datos de clientes.
