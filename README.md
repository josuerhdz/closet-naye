# Closet Naye

Aplicación web para armar outfits a partir de fotos de prendas, ver cómo quedarían y recibir recomendaciones.

Para ver el diseño sin cuenta ni datos reales, abre la página con `?ejemplo`.

## Dónde vive cada cosa

| Parte | Servicio | Visibilidad |
| --- | --- | --- |
| Código y página | GitHub y GitHub Pages | Pública |
| Fotos de las prendas | Carpeta de Google Drive; las agregadas desde la app, reducidas, en Firestore | Privada; las de Drive se piden a través de Apps Script |
| Prendas, outfits, calendario y medidas | Firestore (Firebase) | Privada, protegida por `firestore.rules` |
| Inicio de sesión | Firebase Authentication con Google | Solo entran las cuentas autorizadas |

Firebase se usa en su plan gratuito Spark, sin tarjeta. No se usa Cloud Storage de Firebase porque exige el plan Blaze; por eso las fotos se quedan en Drive.

## Reglas para no exponer nada personal

- No subir fotos, correos, medidas ni otros datos personales al repositorio.
- Los valores `VITE_*` quedan visibles en la página publicada. Solo deben ser identificadores públicos, nunca claves secretas.
- La carpeta de Drive no se comparte como "cualquiera con el enlace".

## Dar acceso a una persona

1. La persona entra una vez a la página con su cuenta de Google.
2. En Firebase, abre Authentication > Usuarios y copia su UID.
3. En Firestore > Datos, crea en la colección `miembros` un documento cuyo ID sea ese UID. Con el campo `rol: "admin"` también podrá cambiar los ajustes de Drive.

Si cambias `firestore.rules`, publícalas también desde Firestore > Reglas: no se publican solas.

## Conectar Drive

`apps-script/` contiene el puente que lee la carpeta. Corre con la cuenta dueña de las fotos, con permiso de solo lectura, y antes de responder comprueba en Firestore que quien pide sea miembro.

1. En [script.google.com](https://script.google.com), crea un proyecto y copia `Codigo.gs` y `appsscript.json`.
2. Implementa como aplicación web: ejecutar como tú, acceso para cualquier persona.
3. En la app, abre Ajustes y pega el enlace de la carpeta y el de la aplicación web.

Si cambias `Codigo.gs`, actualiza la implementación existente para conservar el mismo enlace.

## Agregar prendas desde una tienda

La acción `tienda` de `Codigo.gs` abre el enlace y lee la foto y el nombre que la tienda publica (`schema.org/Product` u Open Graph). Varias tiendas responden "acceso denegado" a este tipo de lectura; no se intenta evadir ese bloqueo, y en ese caso se sube una foto.

## Cómo se elige un outfit

`src/recomendar.ts` combina las prendas limpias y suma puntos por ocasión, clima, colores, estampados, corte, talla, favoritas y tiempo sin usarse. Las medidas del perfil solo desempatan y se pueden desactivar. Los usos salen del calendario, al marcar "Me lo puse". El clima viene de [Open-Meteo](https://open-meteo.com/) y es opcional.

## Chat

En **Chat**, Naye escribe su plan ("cena el viernes, sin tacones") y recibe outfits de su propio clóset. Si no sabe qué ponerse, el chat le pregunta su plan, su ánimo y qué se le antoja, y usa el ánimo para elegir. `src/conversacion.ts` entiende el mensaje con reglas, sin inteligencia artificial ni servicios externos, y `src/chat.ts` prepara la respuesta. La conversación no se guarda; solo el outfit elegido, en el calendario.

## Probador

"Ver en mí" pone la ropa de un outfit sobre una foto de Naye con [FASHN VTON 1.5](https://github.com/fashn-AI/fashn-vton-1.5), en su demostración pública de Hugging Face. Su foto vive en Firestore y solo se envía cuando ella acepta y pulsa el botón. Es gratis con límite diario, tarda cerca de medio minuto por prenda y no incluye abrigos, zapatos ni accesorios. Una parte del modelo tiene licencia solo para investigación o evaluación, así que es una prueba.

## Desarrollo

Requiere Node.js 22.

```sh
npm install
npm run dev
```

`npm run build` revisa los tipos y genera la página en `dist/`. Cada cambio en `main` se publica con `.github/workflows/deploy.yml`; antes hay que elegir "GitHub Actions" en Settings > Pages.

## Pendiente

- [ ] Instalar el Apps Script y conectar la carpeta real
- [ ] Quitar el fondo de las fotos para que los outfits se vean mejor
