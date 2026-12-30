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
    const carpetaId = carpetaAutorizada_(peticion.token);
    if (peticion.accion === 'listar') return responder_(listar_(carpetaId));
    if (peticion.accion === 'foto') return responder_(foto_(carpetaId, peticion.id));
    return responder_({ error: 'Acción desconocida.' });
  } catch (error) {
    console.error(error);
    return responder_({ error: error.publico ? error.message : 'No se pudo leer Drive. Inténtalo de nuevo.' });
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

function carpetaAutorizada_(token) {
  if (typeof token !== 'string' || !token) throw fallo_('Vuelve a iniciar sesión.');
  const huella = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  const cache = CacheService.getScriptCache();
  const guardada = cache.get(huella);
  if (guardada) return guardada;

  const respuesta = UrlFetchApp.fetch(CONFIG_URL, {
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: true,
  });
  const codigo = respuesta.getResponseCode();
  if (codigo === 404) throw fallo_('Falta elegir la carpeta de Drive en Ajustes.');
  if (codigo !== 200) throw fallo_('Tu cuenta no tiene acceso a estas fotos.');
  const campos = JSON.parse(respuesta.getContentText()).fields || {};
  const carpetaId = campos.carpetaId && campos.carpetaId.stringValue;
  if (!carpetaId) throw fallo_('Falta elegir la carpeta de Drive en Ajustes.');
  cache.put(huella, carpetaId, 60);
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
