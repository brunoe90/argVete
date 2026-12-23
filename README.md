# Colveto

**Software libre y gratuito para la gestión de clínicas veterinarias.**
Un software creado por un veterinario, para veterinarios.

Colveto se utiliza diariamente en una clínica veterinaria de Luxemburgo. Se distribuye bajo una licencia de software libre para que otras clínicas puedan utilizarlo, adaptarlo y mejorarlo.

## Funcionalidades

- **Agenda**: citas, tipos de consulta, horarios y bloqueos de disponibilidad; una agenda por veterinario.
- **Reserva de citas online** para los clientes, con recordatorios, confirmación, cancelación y reprogramación por correo electrónico.
- **Propietarios y pacientes**: fichas, historiales médicos, plantillas de informes, archivos adjuntos (radiografías, fotografías, documentos) y generación de documentos PDF.
- **Facturación**: presupuestos, facturas, IVA, métodos de pago, envío por correo electrónico y envío automático de una copia a su asesoría contable.
- **Medicamentos e inventario**: lotes, fechas de caducidad, dispensación de medicamentos y precios con margen de beneficio.
- **Protocolos** de atención veterinaria reutilizables.
- **Resultados de análisis de laboratorio** organizados en el historial médico del paciente.
- **Portal para veterinarios remitentes**: formulario de derivación y seguimiento seguro del historial médico.
- **Informes** y **exportación contable** (FEC, CSV, Sage).
- **Bélgica — VAMREG**: declaración automática de antibióticos ante la AFMPS (depósito veterinario).
- **Seguridad**: cuentas con permisos según el rol, autenticación de dos factores (obligatoria para el administrador) y registro de accesos.
- **Copias de seguridad automáticas** y **exportación completa de sus datos** (JSON / CSV), para evitar depender permanentemente del software.

## Instalación

La [guía de uso](docs/GUIDE.md) explica paso a paso cómo instalar, configurar y utilizar Colveto.

[Descargá la última versión de argVete para Windows](https://github.com/brunoe90/argVete/releases/latest).

Para instalar Colveto en un servidor o hacer una prueba local, consultá la [guía de instalación](docs/INSTALL.md).

La [guía de turnos en línea](docs/TURNOS-EN-LINEA.md) explica cómo habilitar las reservas desde el sitio web de la clínica.

## Usar Colveto en varias computadoras

Cuando abrís Colveto en la computadora principal, se inicia automáticamente un **servidor local**. Recepción y consultorio pueden trabajar al mismo tiempo con los mismos pacientes, turnos e historias clínicas. Dejá esa computadora encendida, con Colveto abierto o minimizado.

1. Conectá los equipos a la misma red privada por Wi-Fi o cable.
2. En la computadora principal, abrí **Configuración → Servidor (varios equipos)** y presioná **Copiar dirección** junto a la conexión que comparten.
3. En cada equipo adicional, elegí cómo conectarte y usá la dirección que copiaste en lugar de la del ejemplo.

| Acceso | Dirección de ejemplo | Qué hacer |
|---|---|---|
| Navegador | `http://192.168.1.10:3737/app/` | Agregá `/app/` al final y abrí la página. No hace falta instalar Colveto. |
| Aplicación | `http://192.168.1.10:3737` | Elegí **Conectarse a una clínica** y pegá la dirección sin `/app/`. |

Cada persona inicia sesión con su propia cuenta de la clínica. Si el equipo ya tiene Colveto configurado o no logra conectarse, consultá la [guía de conexión al servidor local](docs/GUIDE.md#9-servidor-local-y-varias-computadoras).

## Probá Colveto con datos ficticios

El archivo [mocked/dummy_data.csv](mocked/dummy_data.csv) incluye **10 propietarios y 20 mascotas**. Cada propietario tiene entre una y tres mascotas. Los correos son ficticios y no reciben mensajes.

1. Abrí el enlace al CSV y descargá el archivo desde GitHub con **Download raw file**.
2. En Colveto, entrá en **Configuración → Importar datos**, abrí el asistente y seleccioná el CSV.
3. Revisá las columnas y elegí **Verificar sin guardar**. En una base vacía deberían aparecer 10 clientes y 20 animales. Podés terminar la prueba acá sin guardar nada.
4. Para explorar las fichas, presioná **Importar** y confirmá. Usá una instalación de prueba para evitar mezclar los datos ficticios con los de la clínica.

Podés deshacer la carga desde **Importaciones anteriores**. Colveto conserva las fichas que ya usaste en turnos, facturas o historias clínicas.

## ⚠️ Información importante antes de utilizar Colveto

Colveto se proporciona **de forma gratuita, «tal cual», sin ningún tipo de garantía** (consulte la licencia).

Al utilizarlo, usted acepta que:

- **Es el único responsable de sus datos**: alojamiento, seguridad, actualizaciones y **copias de seguridad**. Compruebe periódicamente que puede restaurar correctamente sus copias de seguridad.
- **Es el único responsable de cumplir con la normativa aplicable**: RGPD (usted es el responsable del tratamiento de los datos de sus clientes), obligaciones de facturación e IVA, registro de medicamentos, recetas veterinarias y cualquier otra normativa vigente en su país.
- Los autores no podrán ser considerados responsables de ninguna pérdida de datos, error de facturación ni de cualquier otro daño.

## Cómo consultar a una IA sobre el uso de argVete

Si tenés dudas sobre cómo usar el programa, pasale a la IA que uses el [enlace a la documentación de argVete](https://github.com/brunoe90/argVete/tree/main/docs) y contale qué querés hacer.

Podés copiar este mensaje y cambiar la pregunta del ejemplo.

> Consultá la documentación de argVete en https://github.com/brunoe90/argVete/tree/main/docs
>
> ¿Cómo registro una vacuna y programo un recordatorio por correo para dentro de un año?
>
> Explicámelo paso a paso en castellano. Decime qué menú abrir, qué campos completar y cómo comprobar que quedó guardado. Si no podés acceder a la documentación o falta algún dato, avisame.

Si la IA no puede abrir el enlace, descargá la [guía de uso](docs/GUIDE.md) y adjuntala a la conversación. **Usá datos ficticios** y evitá compartir contraseñas, fichas clínicas o capturas con datos personales.

## Soporte

El soporte es **exclusivamente comunitario**, a través de los tickets (issues) del repositorio: preguntas, errores y sugerencias.

No existe un servicio de atención telefónica ni soporte por correo electrónico.

Antes de abrir un ticket, compruebe que no exista ya uno relacionado con el mismo problema y **nunca publique datos de sus clientes** (nombres, correos electrónicos o capturas de pantalla sin anonimizar).

**¿Ha detectado una vulnerabilidad de seguridad?**

Abra un ticket describiendo únicamente el problema de forma general (sin incluir instrucciones para explotarlo). Una persona encargada del mantenimiento del proyecto se pondrá en contacto con usted.

## Contribuir

Consultá [cómo contribuir](docs/CONTRIBUTING.md) y [cómo publicar una versión](docs/PUBLICAR-UNA-VERSION.md).

## Licencia

Colveto se distribuye bajo la licencia **GNU Affero General Public License, versión 3.0 o posterior** (AGPL-3.0-or-later).

Puede utilizarlo, modificarlo y redistribuirlo libremente.

Si ofrece una versión modificada de Colveto como servicio online, deberá publicar sus modificaciones bajo la misma licencia.
