# Closet Naye

Aplicación web para armar outfits a partir de fotos de prendas, ver cómo quedarían y recibir recomendaciones.

Estado: base inicial. Por ahora solo muestra una portada; el acceso, Drive y los outfits están por construirse.

## Dónde vive cada cosa

| Parte | Servicio | Visibilidad |
| --- | --- | --- |
| Código y página | GitHub y GitHub Pages | Pública |
| Fotos de las prendas | Carpeta de Google Drive | Privada, compartida solo con quien use la app |
| Datos de prendas y outfits | Firestore (Firebase) | Privada, protegida por `firestore.rules` |
| Inicio de sesión | Firebase Authentication con Google | Solo entran las cuentas autorizadas |

Firebase se usa en su plan gratuito Spark, sin tarjeta. No se usa Cloud Storage de Firebase porque exige el plan Blaze; por eso las fotos se quedan en Drive.

## Reglas para no exponer nada personal

- No subir fotos, correos ni datos personales al repositorio.
- Los valores `VITE_*` quedan visibles en la página publicada. Solo deben ser identificadores públicos, nunca claves secretas.
- La carpeta de Drive no se comparte como "cualquiera con el enlace".

## Desarrollo

Requiere Node.js 22.

```sh
npm install
npm run dev
```

`npm run build` revisa los tipos y genera la página en `dist/`. Cada cambio en `main` se publica con `.github/workflows/deploy.yml`; antes hay que elegir "GitHub Actions" en Settings > Pages.

## Pendiente

- [ ] Crear el proyecto de Firebase y publicar `firestore.rules`
- [ ] Inicio de sesión con Google
- [ ] Leer las fotos desde la carpeta de Drive. Con la app de Google en modo de prueba, el permiso caduca cada 7 días y hay que volver a aceptarlo.
- [ ] Catálogo de prendas
- [ ] Armar outfits y ver cómo quedan
- [ ] Recomendaciones
