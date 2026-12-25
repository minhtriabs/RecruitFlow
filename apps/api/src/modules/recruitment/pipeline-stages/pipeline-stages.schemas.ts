import { z } from 'zod';

const name = z.string().trim().min(1).max(100);

/** PL-02. */
export const createStageBody = z.object({ name });

/** PL-03. An empty change is refused by the controller (U-1). */
export const updateStageBody = z.object({ name: name.optional(), isActive: z.boolean().optional() });

/** PL-04: every middle stage, in the new order. */
export const reorderStagesBody = z.object({ stageIds: z.array(z.uuid()).min(1).max(20) });
