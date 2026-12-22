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

**Para comenzar: GUIDE.md** — instrucciones paso a paso para instalar, configurar y utilizar Colveto, sin necesidad de conocimientos técnicos.

Descarga: **última versión** (Windows, Mac).

Consulte **INSTALL.md**: instalación en un servidor (VPS) con HTTPS automático, o prueba rápida en su computadora.

Para habilitar la reserva de citas online y vincularla con el sitio web de la clínica:

**[TURNOS-EN-LINEA.md](TURNOS-EN-LINEA.md)** (documento que debe facilitar a su técnico informático).

## ⚠️ Información importante antes de utilizar Colveto

Colveto se proporciona **de forma gratuita, «tal cual», sin ningún tipo de garantía** (consulte la licencia).

Al utilizarlo, usted acepta que:

- **Es el único responsable de sus datos**: alojamiento, seguridad, actualizaciones y **copias de seguridad**. Compruebe periódicamente que puede restaurar correctamente sus copias de seguridad.
- **Es el único responsable de cumplir con la normativa aplicable**: RGPD (usted es el responsable del tratamiento de los datos de sus clientes), obligaciones de facturación e IVA, registro de medicamentos, recetas veterinarias y cualquier otra normativa vigente en su país.
- Los autores no podrán ser considerados responsables de ninguna pérdida de datos, error de facturación ni de cualquier otro daño.

## Soporte

El soporte es **exclusivamente comunitario**, a través de los tickets (issues) del repositorio: preguntas, errores y sugerencias.

No existe un servicio de atención telefónica ni soporte por correo electrónico.

Antes de abrir un ticket, compruebe que no exista ya uno relacionado con el mismo problema y **nunca publique datos de sus clientes** (nombres, correos electrónicos o capturas de pantalla sin anonimizar).

**¿Ha detectado una vulnerabilidad de seguridad?**

Abra un ticket describiendo únicamente el problema de forma general (sin incluir instrucciones para explotarlo). Una persona encargada del mantenimiento del proyecto se pondrá en contacto con usted.

## Contribuir

Las contribuciones son bienvenidas. Consulte **CONTRIBUTING.md**.

## Licencia

Colveto se distribuye bajo la licencia **GNU Affero General Public License, versión 3.0 o posterior** (AGPL-3.0-or-later).

Puede utilizarlo, modificarlo y redistribuirlo libremente.

Si ofrece una versión modificada de Colveto como servicio online, deberá publicar sus modificaciones bajo la misma licencia.
