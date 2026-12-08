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

function parseMRFilename(name: string): { month: string; year: string; kind: 'pdf' | 'json' } | null {
  const pdfMatch = /^MR_(.+)_(\d{4})\.pdf$/i.exec(name);
  if (pdfMatch) {
    return { month: pdfMatch[1], year: pdfMatch[2], kind: 'pdf' };
  }
  const jsonMatch = /^MR_(.+)_(\d{4})_data\.json$/i.exec(name);
  if (jsonMatch) {
    return { month: jsonMatch[1], year: jsonMatch[2], kind: 'json' };
  }
  return null;
}

export async function listSavedMRFiles(): Promise<SavedMRPair[]> {
  const folderId = await getOrCreateLumetaroFolder();
  const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const fields = encodeURIComponent(
    'files(id,name,mimeType,modifiedTime,webContentLink)'
  );
  const res = await driveFetch(
    `${DRIVE_FILES_URL}?q=${query}&fields=${fields}&orderBy=modifiedTime desc&pageSize=100`
  );
  const data = (await res.json()) as { files?: DriveFileMeta[] };
  const files = data.files || [];

  const grouped = new Map<string, SavedMRPair>();

  for (const file of files) {
    const parsed = parseMRFilename(file.name);
    if (!parsed) continue;
    const key = `${parsed.month}_${parsed.year}`;
    const existing = grouped.get(key) || {
      key,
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
  const query = encodeURIComponent(
    `name = '${fileName}' and '${folderId}' in parents and trashed = false`
  );
  const res = await driveFetch(`${DRIVE_FILES_URL}?q=${query}&fields=files(id)`);
  const data = (await res.json()) as { files?: { id: string }[] };
  return data.files && data.files.length > 0 ? data.files[0].id : null;
}

async function uploadOrUpdateFile(
  folderId: string,
  fileName: string,
  mimeType: string,
  blob: Blob,
  existingId?: string
): Promise<string> {
  const targetId = existingId || (await findExistingFileInFolder(folderId, fileName));

  const metadata: Record<string, unknown> = {
    name: fileName,
    mimeType,
  };
  if (!targetId) {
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

  const url = targetId
    ? `${DRIVE_UPLOAD_URL}/${targetId}?uploadType=multipart&fields=id`
    : `${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=id`;

  const res = await driveFetch(url, {
    method: targetId ? 'PATCH' : 'POST',
    body,
  });
  const result = (await res.json()) as { id: string };
  return result.id;
}

export async function saveMRToDrive(
  pdfBlob: Blob,
  mrData: MonthlyReturnData
): Promise<{ pdfFileId: string; jsonFileId: string; pdfFileName: string; jsonFileName: string }> {
  const folderId = await getOrCreateLumetaroFolder();
  const safeMonth = mrData.month.replace(/\s+/g, '_');
  const pdfFileName = `MR_${safeMonth}_${mrData.year}.pdf`;
  const jsonFileName = `MR_${safeMonth}_${mrData.year}_data.json`;

  const pdfFileId = await uploadOrUpdateFile(
    folderId,
    pdfFileName,
    'application/pdf',
    pdfBlob,
    mrData.drivePdfFileId
  );

  const dataToSave: MonthlyReturnData = {
    ...mrData,
    drivePdfFileId: pdfFileId,
    updatedAt: new Date().toISOString(),
  };

  const jsonBlob = new Blob([JSON.stringify(dataToSave, null, 2)], {
    type: 'application/json',
  });

  const jsonFileId = await uploadOrUpdateFile(
    folderId,
    jsonFileName,
    'application/json',
    jsonBlob,
    mrData.driveJsonFileId
  );

  return { pdfFileId, jsonFileId, pdfFileName, jsonFileName };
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
