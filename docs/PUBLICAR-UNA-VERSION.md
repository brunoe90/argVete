# Cómo publicar una nueva versión de Colveto ES

GitHub puede generar los instaladores de Windows y macOS con el flujo [Installateurs](../.github/workflows/installateurs.yml) de la pestaña **Actions**. No necesitás tener una computadora con cada sistema operativo.

## Configuración inicial

Las nuevas compilaciones consultan los releases de `brunoe90/argVete` según la configuración de [package.json](../package.json). Las versiones 0.7.1 y 0.7.2 se publicaron con la búsqueda desactivada y necesitan una primera actualización manual desde [Releases](https://github.com/brunoe90/argVete/releases/latest).

```json
{
  "colveto": {
    "updateRepo": "brunoe90/argVete"
  }
}
```

Este fragmento muestra solo la sección que tenés que modificar. Si dejás el valor vacío o usás el ejemplo original `VOTRE-COMPTE/colveto`, la búsqueda de actualizaciones queda desactivada.

Las instalaciones que tengan las actualizaciones habilitadas consultan la última versión publicada en **Releases** al iniciarse y luego cada seis horas. En Windows, la aplicación descarga la actualización y ofrece la opción «Reiniciar e instalar». En macOS, muestra un enlace de descarga.

## Pasos para cada versión

1. **Actualizá el número de versión.** Por ejemplo, para pasar de `0.7.1` a `0.7.2`, cambiá el campo `version` de `package.json` y actualizá también `package-lock.json`. Guardá los cambios en un commit y subilo al repositorio. La aplicación solo ofrece versiones posteriores a la instalada.
2. **Creá y subí la etiqueta.** Usá la letra `v` seguida del mismo número de versión. Ejecutá estos comandos desde el commit que querés publicar.

   ```bash
   git tag v0.7.2
   git push origin v0.7.2
   ```

3. **Revisá la compilación en Actions.** El proceso tarda unos 15 minutos. GitHub genera tres instaladores, uno para Windows y dos para Mac (Apple Silicon e Intel). Después crea un **borrador de la publicación** con el archivo `.exe`, su `.blockmap`, `latest.yml` y los dos archivos `.dmg`. Conservá los nombres de los archivos.
4. **Publicá la versión.** En **Releases**, abrí el borrador, resumí las novedades para las clínicas en unas pocas líneas y seleccioná **Publish release**.

Las clínicas con las actualizaciones habilitadas recibirán el aviso en las horas siguientes. Antes de instalar una actualización desde la aplicación, Colveto guarda una copia de la base de datos en la subcarpeta `sauvegardes-avant-mise-a-jour/` de su carpeta de datos. Conserva las cinco copias más recientes.

## Generar los instaladores localmente sin GitHub

- **Windows.** Con Node.js instalado, hacé doble clic en [scripts\build-windows.bat](../scripts/build-windows.bat). También podés ejecutar `npm.cmd run package:win` desde la raíz del proyecto si ya instalaste las dependencias.
- **Mac.** Desde una carpeta que no esté sincronizada con iCloud, ejecutá [scripts/build-mac.sh](../scripts/build-mac.sh).

## Si una versión presenta problemas

Publicá cuanto antes una versión corregida con un número superior, por ejemplo `0.7.3`. Si las clínicas ya descargaron la versión anterior, conservá esa publicación y distribuí la corrección como una nueva versión.
