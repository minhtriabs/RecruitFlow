import { Router } from 'express';
import { requirePermission } from '../../organizations/index.js';
import type { Dependencies } from '../../../shared/dependencies.js';
import {
  changeCandidateStatusHandler, createCandidateHandler, deleteFileHandler, downloadLinkHandler, fileContentHandler,
  getCandidateHandler, listCandidatesHandler, readUploadedFile, storageOf, updateCandidateHandler, uploadFileHandler,
} from './candidates.controller.js';

/**
 * Mounted at /api/v1/orgs/:orgSlug/candidates (zone C3). Endpoints: CD-01 to CD-06, CF-01 to CF-04 (task T6).
 * CF-01 reads multipart itself, after the permission check, so a caller without permission never uploads (T6-8).
 */
export function createCandidatesRouter(dependencies: Dependencies): Router {
  const router = Router({ mergeParams: true });
  const storage = storageOf(dependencies);
  router.get('/', requirePermission('candidate.view'), listCandidatesHandler(dependencies));
  router.post('/', requirePermission('candidate.create'), createCandidateHandler(dependencies));
  router.get('/:id', requirePermission('candidate.view'), getCandidateHandler(dependencies));
  router.patch('/:id', requirePermission('candidate.update'), updateCandidateHandler(dependencies));
  router.post('/:id/archive', requirePermission('candidate.archive'), changeCandidateStatusHandler(dependencies, 'archived'));
  router.post('/:id/restore', requirePermission('candidate.archive'), changeCandidateStatusHandler(dependencies, 'active'));
  router.post('/:id/files', requirePermission('candidate.update'), readUploadedFile, uploadFileHandler(dependencies, storage));
  router.get('/:id/files/:fileId/download', requirePermission('candidate.view'), downloadLinkHandler(dependencies));
  router.get('/:id/files/:fileId/content', requirePermission('candidate.view'), fileContentHandler(dependencies, storage));
  router.delete('/:id/files/:fileId', requirePermission('candidate.update'), deleteFileHandler(dependencies, storage));
  return router;
}
