/**
 * Puente entre Closet Naye y la carpeta privada de Drive.
 *
 * Se ejecuta con la cuenta dueña de la carpeta, por eso cada petición debe traer
 * el token de Firebase de una persona autorizada. Con ese token se lee config/drive
 * en Firestore: si las reglas lo permiten, la persona es miembro, y de ahí sale la
 * única carpeta que este script acepta leer. Solo tiene permiso de lectura.
 */
const CONFIG_URL =
  'https://firestore.googleapis.com/v1/projects/closet-naye/databases/(default)/documents/config/drive';

function doPost(e) {
  try {
    const peticion = JSON.parse(e.postData.contents);
    const carpetaId = carpetaDelMiembro_(peticion.token);
    if (peticion.accion === 'tienda') return responder_(tienda_(peticion.enlace));
    if (!carpetaId) throw fallo_('Falta elegir la carpeta de Drive en Perfil.');
    if (peticion.accion === 'listar') return responder_(listar_(carpetaId));
    if (peticion.accion === 'foto') return responder_(foto_(carpetaId, peticion.id));
    return responder_({ error: 'Acción desconocida.' });
  } catch (error) {
    console.error(error);
    return responder_({ error: error.publico ? error.message : 'Algo falló al buscar la foto. Inténtalo de nuevo.' });
  }
}

function responder_(datos) {
  return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON);
}

function fallo_(mensaje) {
  const error = new Error(mensaje);
  error.publico = true;
  return error;
}

/** Falla si la persona no es miembro. Devuelve '' si aún no hay carpeta elegida. */
function carpetaDelMiembro_(token) {
  if (typeof token !== 'string' || !token) throw fallo_('Vuelve a iniciar sesión.');
  const huella = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  const cache = CacheService.getScriptCache();
  const guardada = cache.get(huella);
  if (guardada) return JSON.parse(guardada);

  const respuesta = UrlFetchApp.fetch(CONFIG_URL, {
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: true,
  });
  const codigo = respuesta.getResponseCode();
  if (codigo !== 200) throw fallo_('Tu cuenta no tiene acceso a estas fotos.');
  const campos = JSON.parse(respuesta.getContentText()).fields || {};
  const carpetaId = (campos.carpetaId && campos.carpetaId.stringValue) || '';
  cache.put(huella, JSON.stringify(carpetaId), 60);
  return carpetaId;
}

function abrirCarpeta_(carpetaId) {
  try {
    return DriveApp.getFolderById(carpetaId);
  } catch (error) {
    throw fallo_('No encuentro esa carpeta en el Drive de la cuenta que instaló el script.');
  }
}

/** Fotos de la carpeta y de sus subcarpetas directas. */
function listar_(carpetaId) {
  const raiz = abrirCarpeta_(carpetaId);
  const fotos = [];
  agregarFotos_(raiz, '', fotos);
  const subcarpetas = raiz.getFolders();
  while (subcarpetas.hasNext()) {
    const sub = subcarpetas.next();
    agregarFotos_(sub, sub.getName(), fotos);
  }
  return { carpeta: raiz.getName(), fotos: fotos };
}

function agregarFotos_(carpeta, nombreCarpeta, fotos) {
  const archivos = carpeta.searchFiles("mimeType contains 'image/' and trashed = false");
  while (archivos.hasNext()) {
    const archivo = archivos.next();
    fotos.push({
      id: archivo.getId(),
      nombre: archivo.getName(),
      carpeta: nombreCarpeta,
      modificado: archivo.getLastUpdated().getTime(),
    });
  }
}

function foto_(carpetaId, id) {
  if (typeof id !== 'string' || !/^[\w-]{10,}$/.test(id)) throw fallo_('Foto no válida.');
  let archivo;
  try {
    archivo = DriveApp.getFileById(id);
  } catch (error) {
    throw fallo_('Esa foto ya no está en Drive.');
  }
  if (!estaEnCarpeta_(archivo, carpetaId)) throw fallo_('Esa foto no está en la carpeta del clóset.');

  const respuesta = UrlFetchApp.fetch('https://drive.google.com/thumbnail?sz=w900&id=' + id, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true,
  });
  let imagen = respuesta.getResponseCode() === 200 ? respuesta.getBlob() : null;
  if (!imagen || !/^image\//.test(imagen.getContentType())) imagen = archivo.getThumbnail();
  if (!imagen) throw fallo_('Drive todavía no tiene lista esa foto.');
  return { tipo: imagen.getContentType(), datos: Utilities.base64Encode(imagen.getBytes()) };
}

function estaEnCarpeta_(archivo, carpetaId) {
  const padres = archivo.getParents();
  while (padres.hasNext()) {
    const padre = padres.next();
    if (padre.getId() === carpetaId) return true;
    const abuelos = padre.getParents();
    while (abuelos.hasNext()) if (abuelos.next().getId() === carpetaId) return true;
  }
  return false;
}

/** Lee la foto y los datos que una tienda publica en la página de un producto. */
function tienda_(enlace) {
  const pagina = traer_(direccion_(enlace), 'Esa tienda no permite leer sus productos desde aquí. Guarda la foto y súbela.');
  const html = pagina.getContentText();
  const producto = productoDe_(html) || {};
  const foto = primera_(producto.image) || meta_(html, 'og:image:secure_url') || meta_(html, 'og:image');
  if (!foto) throw fallo_('No encontré la foto en ese enlace. Revisa que sea la página de una sola prenda.');
  const imagen = traer_(direccion_(foto.replace(/^\/\//, 'https://')), 'La tienda no dejó descargar la foto. Guárdala y súbela.').getBlob();
  if (!/^image\//.test(imagen.getContentType())) throw fallo_('La tienda no dejó descargar la foto. Guárdala y súbela.');
  if (imagen.getBytes().length > 8e6) throw fallo_('La foto de la tienda es demasiado grande.');
  return {
    nombre: texto_(producto.name || meta_(html, 'og:title'), 120),
    color: texto_(primera_(producto.color), 80),
    descripcion: texto_(producto.description || meta_(html, 'og:description'), 600),
    tipo: imagen.getContentType(),
    datos: Utilities.base64Encode(imagen.getBytes()),
  };
}

/** Solo páginas públicas con https y dominio con nombre. */
function direccion_(enlace) {
  const partes = typeof enlace === 'string' && enlace.length < 2000 && enlace.trim().match(/^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})(?:[/?#]\S*)?$/i);
  if (!partes) throw fallo_('Pega el enlace completo de la prenda, el que empieza con https://');
  return encodeURI(decodeSeguro_(enlace.trim()));
}

function decodeSeguro_(enlace) {
  try { return decodeURI(enlace); } catch (error) { return enlace; }
}

function traer_(url, mensaje) {
  let respuesta;
  try {
    respuesta = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  } catch (error) {
    throw fallo_(mensaje);
  }
  if (respuesta.getResponseCode() !== 200) throw fallo_(mensaje);
  return respuesta;
}

function productoDe_(html) {
  const bloques = html.match(/<script[^>]+application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) || [];
  for (const bloque of bloques) {
    try {
      const pendientes = [JSON.parse(bloque.replace(/^<script[^>]*>|<\/script>$/gi, ''))];
      while (pendientes.length) {
        const dato = pendientes.shift();
        if (Array.isArray(dato)) pendientes.push(...dato);
        else if (dato && typeof dato === 'object') {
          const tipo = [].concat(dato['@type'] || []);
          if (tipo.includes('Product')) return dato;
          if (tipo.includes('ProductGroup')) return Object.assign({}, primera_(dato.hasVariant), dato, { image: dato.image || (primera_(dato.hasVariant) || {}).image });
          if (dato['@graph']) pendientes.push(dato['@graph']);
        }
      }
    } catch (error) { /* Bloque mal escrito por la tienda: se prueba el siguiente. */ }
  }
  return null;
}

function primera_(valor) {
  const uno = Array.isArray(valor) ? valor[0] : valor;
  if (uno && typeof uno === 'object' && !uno['@type']) return uno.url || uno.contentUrl || '';
  if (uno && uno['@type'] === 'ImageObject') return uno.contentUrl || uno.url || '';
  return uno || '';
}

function meta_(html, propiedad) {
  for (const etiqueta of html.match(/<meta\b[^>]*>/gi) || []) {
    if (!new RegExp('(?:property|name)\\s*=\\s*["\']' + propiedad + '["\']', 'i').test(etiqueta)) continue;
    const contenido = etiqueta.match(/content\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (contenido) return texto_(contenido[1] || contenido[2], 2000);
  }
  return '';
}

function texto_(valor, largo) {
  const entidades = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
  return String(valor || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10)))
    .replace(/&(amp|quot|apos|lt|gt|nbsp);/g, (_, n) => entidades[n])
    .replace(/\s+/g, ' ').trim().slice(0, largo);
}
