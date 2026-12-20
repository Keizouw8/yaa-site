// Run setup once in a standalone Google Apps Script project.
const worker = 'WORKER_URL';
const folderId = 'DRIVE_FOLDER_ID';
const sheetId = 'SPREADSHEET_ID';

function setup() {
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'syncSubmissions')) {
    ScriptApp.newTrigger('syncSubmissions').timeBased().everyMinutes(5).create();
  }
  syncSubmissions();
}

function syncSubmissions() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;

  const token = PropertiesService.getScriptProperties().getProperty('SYNC_TOKEN');
  const headers = { Authorization: `Bearer ${token}` };
  function read(id) {
    const response = UrlFetchApp.fetch(`${worker}/${id}`, { headers, followRedirects: false });
    return JSON.parse(response.getContentText());
  }

  const sheet = SpreadsheetApp.openById(sheetId).getSheetByName('Submissions');
  const ids = new Set(sheet.getRange(1, 1, sheet.getLastRow()).getValues().flat().map(String));
  const missing = read('').filter(id => !ids.has(String(id)));
  if (!missing.length) return;

  const folder = DriveApp.getFolderById(folderId);
  const failed = [];
  for (const id of missing.slice(0, 30)) {
    try {
      const story = read(id);
      let file;
      if (story.b64) {
        const name = `${id} - ${story.file_name}`;
        // Reuse the file if a previous run stopped before writing the row.
        const files = folder.getFilesByName(name);
        file = files.hasNext() ? files.next() : folder.createFile(
          Utilities.newBlob(Utilities.base64Decode(story.b64.replace(/\s/g, '')), 'application/octet-stream', name)
            .setContentTypeFromExtension()
        );
      }

      // Rich text keeps form entries literal even if they start with "=".
      const cells = [String(id), story.title, file ? story.file_name : 'No attachment',
        story.author_info, story.email, story.blurb].map(value =>
          SpreadsheetApp.newRichTextValue().setText((value || '').slice(0, 50000)));
      if (file) cells[2].setLinkUrl(file.getUrl());
      const last = sheet.getLastRow();
      if (last === sheet.getMaxRows()) sheet.insertRowsAfter(last, 100);
      sheet.getRange(last + 1, 1, 1, cells.length)
        .setNumberFormat('@').setRichTextValues([cells.map(cell => cell.build())])
        .setWrap(true).setVerticalAlignment('middle');
    } catch {
      failed.push(id);
    }
  }
  SpreadsheetApp.flush();
  if (failed.length) throw new Error(`Could not sync submissions ${failed.join(', ')}`);
}
