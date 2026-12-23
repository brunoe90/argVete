# Contribuir a Colveto

¡Gracias por su interés! Colveto es mantenido de forma voluntaria, durante el tiempo libre de un
veterinario: las respuestas pueden tardar.

## Informar de un error o proponer una idea

Abra un ticket (issue) indicando:

- qué estaba haciendo, qué ocurrió y qué esperaba que ocurriera;
- la versión de Colveto y el tipo de instalación (VPS, computadora);
- los posibles mensajes de error (`journalctl -u vet-clinic -n 50`).

**Nunca publique datos reales** (nombres de clientes, correos electrónicos, historiales médicos).

## Proponer una modificación del código

1. Primero, abra un ticket para discutirlo, especialmente si se trata de un cambio importante.
2. Cree una rama a partir de `main`, con cambios específicos.
3. Verifique que la aplicación se inicie y que la función modificada funcione
   (consulte la prueba local en [INSTALL.md](INSTALL.md)).
4. Abra una solicitud de fusión (pull request) que explique el motivo del cambio.

## Organización del código

```
src/ Interfaz (React), servida por el servidor en /app
server-deploy/ Servidor (Node.js, Express, SQLite) — es el que se instala
  server.js Rutas de la API
  database.js Esquema y acceso a la base de datos SQLite
  public/ Páginas públicas: solicitud de citas, derivaciones, seguimiento de pacientes derivados
electron/ Aplicación de escritorio (con menos mantenimiento que el servidor)
```

Los textos de la interfaz están en francés.

Al contribuir, acepta que su contribución sea publicada bajo la licencia del
proyecto (AGPL-3.0-or-later).
