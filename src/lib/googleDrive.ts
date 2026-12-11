import type { MonthlyReturnData, SavedMRPair } from '../types/mr';
import { ensureDriveAccessToken } from './firebase';

const FOLDER_NAME = 'Lumetaro - MR forms';
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';

interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string;
  webContentLink?: string;
}

async function driveFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = await ensureDriveAccessToken();
  const headers = new Headers(options.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(url, { ...options, headers });
  if (!response.ok) {
    const errText = await response.text().catch(() => response.statusText);
    throw new Error(`Google Drive API error (${response.status}): ${errText}`);
  }
  return response;
}

export async function getOrCreateLumetaroFolder(): Promise<string> {
  const query = encodeURIComponent(
    `name = '${FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const res = await driveFetch(`${DRIVE_FILES_URL}?q=${query}&fields=files(id,name)&spaces=drive`);
  const data = (await res.json()) as { files?: DriveFileMeta[] };
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }

  const createRes = await driveFetch(DRIVE_FILES_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const created = (await createRes.json()) as DriveFileMeta;
  return created.id;
}

function sanitizeFileSegment(raw: string): string {
  return raw
    .trim()
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_');
}

/**
 * Generates default filename:
 * "Schoolname(shortened e.g. PUPS/PUMS)_MR_month_year_datelastmodified"
 */
export function buildDefaultMRBaseName(mrData: MonthlyReturnData): string {
  const prefix = mrData.podhu.schoolCategory === 'நடுநிலைப்பள்ளி' ? 'PUMS' : 'PUPS';
  const place = sanitizeFileSegment(mrData.podhu.schoolPlace || '');
  const shortSchool = place ? `${prefix}_${place}` : prefix;
  const month = sanitizeFileSegment(mrData.month || 'Month');
  const year = sanitizeFileSegment(mrData.year || String(new Date().getFullYear()));
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  return `${shortSchool}_MR_${month}_${year}_${dd}${mm}${yyyy}`;
}

function parseMRFilename(
  name: string
): { baseKey: string; month: string; year: string; kind: 'pdf' | 'json' } | null {
  if (/\.pdf$/i.test(name)) {
    const baseKey = name.replace(/\.pdf$/i, '');
    const legacy = /^MR_(.+)_(\d{4})$/i.exec(baseKey);
    const custom = /_MR_(.+?)_(\d{4})/i.exec(baseKey);
    return {
      baseKey,
      month: custom?.[1] || legacy?.[1] || baseKey,
      year: custom?.[2] || legacy?.[2] || '',
      kind: 'pdf',
    };
  }
  if (/_data\.json$/i.test(name)) {
    const baseKey = name.replace(/_data\.json$/i, '');
    const legacy = /^MR_(.+)_(\d{4})$/i.exec(baseKey);
    const custom = /_MR_(.+?)_(\d{4})/i.exec(baseKey);
    return {
      baseKey,
      month: custom?.[1] || legacy?.[1] || baseKey,
      year: custom?.[2] || legacy?.[2] || '',
      kind: 'json',
    };
  }
  return null;
}

export async function listSavedMRFiles(): Promise<SavedMRPair[]> {
  const folderId = await getOrCreateLumetaroFolder();
  const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const fields = encodeURIComponent('files(id,name,mimeType,modifiedTime,webContentLink)');
  const res = await driveFetch(
    `${DRIVE_FILES_URL}?q=${query}&fields=${fields}&orderBy=modifiedTime desc&pageSize=100`
  );
  const data = (await res.json()) as { files?: DriveFileMeta[] };
  const files = data.files || [];

  const grouped = new Map<string, SavedMRPair>();

  for (const file of files) {
    const parsed = parseMRFilename(file.name);
    if (!parsed) continue;
    const key = parsed.baseKey;
    const existing = grouped.get(key) || {
      key,
      displayName: parsed.baseKey,
      month: parsed.month,
      year: parsed.year,
      modifiedTime: file.modifiedTime,
    };

    if (new Date(file.modifiedTime) > new Date(existing.modifiedTime)) {
      existing.modifiedTime = file.modifiedTime;
    }

    if (parsed.kind === 'pdf') {
      existing.pdfFileId = file.id;
      existing.pdfFileName = file.name;
      existing.pdfWebContentLink = file.webContentLink;
    } else {
      existing.jsonFileId = file.id;
      existing.jsonFileName = file.name;
    }

    grouped.set(key, existing);
  }

  return Array.from(grouped.values()).sort(
    (a, b) => new Date(b.modifiedTime).getTime() - new Date(a.modifiedTime).getTime()
  );
}

async function findExistingFileInFolder(folderId: string, fileName: string): Promise<string | null> {
  const safeQueryName = fileName.replace(/'/g, "\\'");
  const query = encodeURIComponent(
    `name = '${safeQueryName}' and '${folderId}' in parents and trashed = false`
  );
  const res = await driveFetch(`${DRIVE_FILES_URL}?q=${query}&fields=files(id)`);
  const data = (await res.json()) as { files?: { id: string }[] };
  return data.files && data.files.length > 0 ? data.files[0].id : null;
}

/**
 * Ensures any collision in Google Drive creates a unique suffix (_1, _2, ...)
 * so previous files in "Lumetaro - MR forms" are never overwritten or lost.
 */
async function resolveUniqueBaseName(folderId: string, desiredBaseName: string): Promise<string> {
  const cleanBase = sanitizeFileSegment(desiredBaseName) || 'Lumetaro_MR';
  let candidate = cleanBase;
  let counter = 1;
  while (counter <= 50) {
    const [existingPdf, existingJson] = await Promise.all([
      findExistingFileInFolder(folderId, `${candidate}.pdf`),
      findExistingFileInFolder(folderId, `${candidate}_data.json`),
    ]);
    if (!existingPdf && !existingJson) {
      return candidate;
    }
    candidate = `${cleanBase}_${counter}`;
    counter += 1;
  }
  return `${cleanBase}_${Date.now()}`;
}

async function createOrPatchFile(
  folderId: string,
  fileName: string,
  mimeType: string,
  blob: Blob,
  existingId?: string
): Promise<{ id: string; webViewLink?: string }> {
  const metadata: Record<string, unknown> = {
    name: fileName,
    mimeType,
  };
  if (!existingId) {
    metadata.parents = [folderId];
  }

  const boundary = '-------lumetaro_multipart_boundary';
  const metaPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`;
  const closingPart = `\r\n--${boundary}--`;

  const body = new Blob([metaPart, blob, closingPart], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const url = existingId
    ? `${DRIVE_UPLOAD_URL}/${existingId}?uploadType=multipart&fields=id,webViewLink`
    : `${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id,webViewLink`;

  const res = await driveFetch(url, {
    method: existingId ? 'PATCH' : 'POST',
    body,
  });
  const result = (await res.json()) as { id: string; webViewLink?: string };
  return result;
}

/**
 * Saves BOTH .pdf and _data.json to Google Drive with collision-safe custom filename.
 * Never overwrites an existing file with the same name.
 */
export async function saveMRToDrive(
  pdfBlob: Blob,
  mrData: MonthlyReturnData,
  customBaseName?: string
): Promise<{
  pdfFileId: string;
  pdfWebViewLink: string;
  jsonFileId: string;
  pdfFileName: string;
  jsonFileName: string;
}> {
  const folderId = await getOrCreateLumetaroFolder();
  const desiredBase = customBaseName?.trim() || buildDefaultMRBaseName(mrData);
  const uniqueBase = await resolveUniqueBaseName(folderId, desiredBase);

  const pdfFileName = `${uniqueBase}.pdf`;
  const jsonFileName = `${uniqueBase}_data.json`;

  const pdfResult = await createOrPatchFile(folderId, pdfFileName, 'application/pdf', pdfBlob);
  const pdfFileId = pdfResult.id;
  const pdfWebViewLink =
    pdfResult.webViewLink || `https://drive.google.com/file/d/${pdfFileId}/view`;

  const dataToSave: MonthlyReturnData = {
    ...mrData,
    customFileName: uniqueBase,
    drivePdfFileId: pdfFileId,
    updatedAt: new Date().toISOString(),
  };

  const jsonBlob = new Blob([JSON.stringify(dataToSave, null, 2)], {
    type: 'application/json',
  });

  const jsonResult = await createOrPatchFile(
    folderId,
    jsonFileName,
    'application/json',
    jsonBlob
  );

  return {
    pdfFileId,
    pdfWebViewLink,
    jsonFileId: jsonResult.id,
    pdfFileName,
    jsonFileName,
  };
}

/**
 * Called when user clicks Print: saves/updates ONLY the editable JSON in Google Drive
 * (without saving a PDF) so next time's prefill/edit data is safely persisted.
 */
export async function saveMRJsonOnlyToDrive(
  mrData: MonthlyReturnData
): Promise<{ jsonFileId: string; jsonFileName: string }> {
  const folderId = await getOrCreateLumetaroFolder();
  const baseName = sanitizeFileSegment(
    mrData.customFileName || buildDefaultMRBaseName(mrData)
  );
  const jsonFileName = `${baseName}_data.json`;

  const targetId =
    mrData.driveJsonFileId || (await findExistingFileInFolder(folderId, jsonFileName)) || undefined;

  const dataToSave: MonthlyReturnData = {
    ...mrData,
    customFileName: baseName,
    updatedAt: new Date().toISOString(),
  };

  const jsonBlob = new Blob([JSON.stringify(dataToSave, null, 2)], {
    type: 'application/json',
  });

  const jsonResult = await createOrPatchFile(
    folderId,
    jsonFileName,
    'application/json',
    jsonBlob,
    targetId
  );

  return { jsonFileId: jsonResult.id, jsonFileName };
}

export async function fetchEditableMRFromDrive(fileId: string): Promise<MonthlyReturnData> {
  const res = await driveFetch(`${DRIVE_FILES_URL}/${fileId}?alt=media`);
  const data = (await res.json()) as MonthlyReturnData;
  return { ...data, driveJsonFileId: fileId };
}

export async function downloadDrivePdfBlob(fileId: string, fileName: string): Promise<void> {
  const res = await driveFetch(`${DRIVE_FILES_URL}/${fileId}?alt=media`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
