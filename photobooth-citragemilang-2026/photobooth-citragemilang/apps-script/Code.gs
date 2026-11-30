/**
 * Penerima gambar Virtual Photobooth Citra Gemilang 2026
 * -------------------------------------------------------
 * Skrip ini menerima gambar JPEG dari photobooth dan menyimpannya
 * ke dalam folder Google Drive anda.
 *
 * TETAPAN: tukar FOLDER_ID di bawah kepada ID folder Drive anda.
 * ID folder ialah bahagian selepas  /folders/  dalam pautan folder.
 * Contoh pautan:  https://drive.google.com/drive/folders/1AbCdEfGhIjK
 *                                     ID folder ialah ->  1AbCdEfGhIjK
 *
 * Deploy -> New deployment -> Web app
 *   Execute as: Me
 *   Who has access: Anyone
 */
const FOLDER_ID = 'TAMPAL_ID_FOLDER_DI_SINI';

const MAX_BYTES = 15 * 1024 * 1024;              // had saiz 15 MB setiap gambar
const NAME_RULE = /^[A-Za-z0-9_\-]{1,120}\.jpg$/;  // nama fail yang dibenarkan

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return reply_(false, 'Tiada data');
    const body = JSON.parse(e.postData.contents);

    if (body.mimeType !== 'image/jpeg') return reply_(false, 'Hanya fail JPEG diterima');
    const name = String(body.name || '');
    if (!NAME_RULE.test(name)) return reply_(false, 'Nama fail tidak sah');

    const bytes = Utilities.base64Decode(String(body.data || ''));
    if (bytes.length < 1000 || bytes.length > MAX_BYTES) return reply_(false, 'Saiz fail tidak sah');
    // Semak tanda permulaan fail JPEG (FF D8 FF)
    if ((bytes[0] & 0xFF) !== 0xFF || (bytes[1] & 0xFF) !== 0xD8 || (bytes[2] & 0xFF) !== 0xFF) {
      return reply_(false, 'Fail bukan JPEG');
    }

    const folder = DriveApp.getFolderById(FOLDER_ID);
    // Jika nama sama sudah ada (gambar yang sama dihantar semula), jangan simpan dua kali
    if (folder.getFilesByName(name).hasNext()) return reply_(true, 'Sudah ada');

    folder.createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
    return reply_(true, 'Disimpan');
  } catch (err) {
    return reply_(false, 'Ralat: ' + err);
  }
}

// Buka pautan /exec dalam pelayar untuk semak skrip berfungsi
function doGet() {
  return reply_(true, 'Penerima photobooth aktif');
}

function reply_(ok, message) {
  return ContentService
    .createTextOutput(JSON.stringify(ok ? { ok: true, message: message } : { ok: false, error: message }))
    .setMimeType(ContentService.MimeType.JSON);
}
