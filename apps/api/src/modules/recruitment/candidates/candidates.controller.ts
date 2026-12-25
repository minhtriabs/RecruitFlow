import type { Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import { getSession } from '../../auth/index.js';
import { getAccess } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import { AppError } from '../../../shared/errors.js';
import { readPage } from '../../../shared/http/paging.js';
import { getRequestId } from '../../../shared/http/request-context.js';
import { parseBody, parseId, parseQuery } from '../../../shared/http/validation.js';
import { MAX_FILE_BYTES } from './candidate-files.content.js';
import { createLocalFileStorage, type FileStorage } from './candidate-files.storage.js';
import { candidateVersionBody, createCandidateBody, fileLinkQuery, listCandidatesQuery, updateCandidateBody } from './candidates.schemas.js';
import {
  changeCandidateStatus, createCandidate, createDownloadLink, deleteFile, getCandidate, listCandidates, readFileContent,
  updateCandidate, uploadFile,
} from './candidates.service.js';
import type { Actor } from './candidates.types.js';

function actorOf(req: Request, res: Response): Actor {
  return {
    access: getAccess(res),
    userId: getSession(res).userId,
    meta: { requestId: getRequestId(res), ipAddress: req.ip, userAgent: req.get('user-agent') },
  };
}

/** The local driver of T6-5; one per router. */
export function storageOf({ config }: Dependencies): FileStorage {
  return createLocalFileStorage(config.fileStorageDir);
}

/** CD-01 `GET /o/candidates`. */
export function listCandidatesHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const query = parseQuery(req, listCandidatesQuery);
    const filter = { q: query.q, status: query.status ?? 'active', jobId: query.jobId, stageId: query.stageId };
    const page = await listCandidates(pool, getAccess(res), filter, readPage(query));
    res.json({ data: page.items, page: { nextCursor: page.nextCursor } });
  };
}

/** CD-02 `POST /o/candidates`. */
export function createCandidateHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const input = parseBody(req, createCandidateBody);
    res.status(201).json({ data: await createCandidate(pool, actorOf(req, res), input) });
  };
}

/** CD-03 `GET /o/candidates/{id}`. */
export function getCandidateHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    res.json({ data: await getCandidate(pool, getAccess(res), parseId(req)) });
  };
}

/** CD-04 `PATCH /o/candidates/{id}`. */
export function updateCandidateHandler({ pool }: Dependencies): RequestHandler {
  return async (req, res) => {
    const candidateId = parseId(req);
    const { version, ...input } = parseBody(req, updateCandidateBody);
    const changes = Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined));
    if (Object.keys(changes).length === 0) throw new AppError('VALIDATION_FAILED', { fields: { request: 'REQUIRED' } });
    res.json({ data: await updateCandidate(pool, actorOf(req, res), candidateId, version, changes) });
  };
}

/** CD-05 `POST /o/candidates/{id}/archive` and CD-06 `POST /o/candidates/{id}/restore`. */
export function changeCandidateStatusHandler({ pool }: Dependencies, target: 'archived' | 'active'): RequestHandler {
  return async (req, res) => {
    const candidateId = parseId(req);
    const { version } = parseBody(req, candidateVersionBody);
    res.json({ data: await changeCandidateStatus(pool, actorOf(req, res), candidateId, version, target) });
  };
}

const upload = multer({
  storage: multer.memoryStorage(),
  // One part named `file`, nothing else (T6-8). Browsers send UTF-8 file names without marking them.
  limits: { fileSize: MAX_FILE_BYTES, files: 1, fields: 0, parts: 1 },
  defParamCharset: 'utf8',
}).single('file');

/**
 * CF-01 body (T6-7, T6-8): only `multipart/form-data` is read. Errors of multer become the contract's answers:
 * above 10 MB → 413; a part that is not the single `file` → 422; a broken body → 400.
 */
export const readUploadedFile: RequestHandler = (req, res, next) => {
  if (!req.is('multipart/form-data')) {
    next(new AppError('MALFORMED_REQUEST', { message: 'Send the file as multipart/form-data in a part named "file".' }));
    return;
  }
  upload(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      next(error.code === 'LIMIT_FILE_SIZE'
        ? new AppError('PAYLOAD_TOO_LARGE', { message: 'A file may be at most 10 MB.' })
        : new AppError('VALIDATION_FAILED', { fields: { file: 'INVALID' } }));
      return;
    }
    if (error) {
      next(new AppError('MALFORMED_REQUEST', { cause: error }));
      return;
    }
    next();
  });
};

/** CF-01 `POST /o/candidates/{id}/files`. */
export function uploadFileHandler(dependencies: Dependencies, storage: FileStorage): RequestHandler {
  return async (req, res) => {
    const candidateId = parseId(req);
    if (!req.file) throw new AppError('VALIDATION_FAILED', { fields: { file: 'REQUIRED' } });
    const file = await uploadFile(dependencies.pool, storage, actorOf(req, res), candidateId, {
      originalName: req.file.originalname, bytes: req.file.buffer,
    });
    res.status(201).json({ data: file });
  };
}

/** CF-02 `GET /o/candidates/{id}/files/{fileId}/download`. */
export function downloadLinkHandler({ pool, config }: Dependencies): RequestHandler {
  return async (req, res) => {
    const candidateId = parseId(req);
    const fileId = parseId(req, 'fileId');
    res.json({ data: await createDownloadLink(pool, config.fileUrlSecret, actorOf(req, res), candidateId, fileId) });
  };
}

/** RFC 6266: an ASCII fallback name and the UTF-8 name. */
function contentDisposition(fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/** CF-04 `GET /o/candidates/{id}/files/{fileId}/content` (local driver, T6-6). */
export function fileContentHandler({ pool, config }: Dependencies, storage: FileStorage): RequestHandler {
  return async (req, res) => {
    const candidateId = parseId(req);
    const fileId = parseId(req, 'fileId');
    const query = fileLinkQuery.safeParse(req.query);
    if (!query.success) throw new AppError('NOT_FOUND');
    const file = await readFileContent(pool, storage, config.fileUrlSecret, getAccess(res), candidateId, fileId, query.data);
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': contentDisposition(file.fileName),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    });
    res.send(file.bytes);
  };
}

/** CF-03 `DELETE /o/candidates/{id}/files/{fileId}`. */
export function deleteFileHandler({ pool }: Dependencies, storage: FileStorage): RequestHandler {
  return async (req, res) => {
    const candidateId = parseId(req);
    const fileId = parseId(req, 'fileId');
    await deleteFile(pool, storage, actorOf(req, res), candidateId, fileId);
    res.status(204).end();
  };
}
