# Página de servicios de Luis Benavides

HTML, CSS y JavaScript sin dependencias. No hay que instalar ni compilar nada.

## Verla en Visual Studio Code

1. Descomprime el zip y abre la carpeta con **Archivo > Abrir carpeta**.
2. Instala la extensión **Live Server**.
3. Clic derecho en `index.html` > **Open with Live Server**.

## Publicarla gratis en GitHub Pages

1. En GitHub, con la cuenta `luistangarife`, crea un repositorio público llamado exactamente `luistangarife.github.io`. No marques "Add a README".
2. En la terminal de VS Code, dentro de esta carpeta:

```bash
git init -b main
git add .
git commit -m "Página de servicios"
git remote add origin https://github.com/luistangarife/luistangarife.github.io.git
git push -u origin main
```

3. En el repositorio: **Settings > Pages > Deploy from a branch > main / (root) > Save**.
4. En unos minutos queda en https://luistangarife.github.io/

El brochure sigue funcionando en https://luistangarife.github.io/brochure/

Para publicar un cambio: `git add . && git commit -m "Cambio" && git push`
(en PowerShell antiguo, ejecuta los tres comandos por separado).

## Qué editar

| Quiero cambiar | Archivo |
|---|---|
| Textos, servicios, preguntas | `index.html` |
| Colores | `styles.css`, bloque `:root`; los de la cordillera, en `NOCHE` y `ALBA` de `cordillera.js` |
| Número de WhatsApp | `WHATSAPP` en `script.js`, y busca `573213002421` en `index.html` |
| Lo que dice Cronom | `voz/frases.js` |
| Modo automático: tareas y duración | `TAREAS` y `SEGUNDOS` en `automatico.js` |
| Modo controlado: tareas y a qué responde Cronom | `PENDIENTES` y `entender` en `cronom.js` |
| Puntos sobre las capturas de CRONOM ONE | `PUNTOS` en `script.js` |
| Cifras de CRONOM ONE y su fecha | párrafo `dato` en `index.html`, y `PUNTOS` en `script.js` |
| Datos de las demos de servicios | `FACTURAS`, `SEDES` y `MODULOS` en `script.js` |

Las capturas "Panel general" e "Inspecciones" se cargan desde el repositorio `brochure`. Si lo borras, copia esas imágenes a `images/` y cambia su `data-img` en `index.html`.

## La voz de Cronom

Sin hacer nada más, Cronom habla con la voz en español que tenga el navegador de quien visita, así que suena distinto en cada equipo. Si no hay ninguna, solo muestra el texto.

Para que hable con tu voz de Piper, en el PC donde está Cronom:

```bash
python herramientas/grabar_voz.py "C:\ruta\a\la\carpeta\de\cronom"
```

Graba cada frase en `voz/` y la página empieza a usarlas. Con ffmpeg instalado quedan en mp3 y pesan mucho menos. Repítelo si cambias `voz/frases.js`.
