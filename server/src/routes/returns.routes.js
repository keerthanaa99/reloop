import { Router } from 'express';
import * as returnsController from '../controllers/returns.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  assessmentSchema,
  createReturnSchema,
  decisionSchema,
  listReturnsQuerySchema,
  returnIdParamSchema,
  transitionSchema,
  updateReturnSchema,
} from '../validators/returns.validator.js';

const router = Router();

router.use(requireAuth);

router.post(
  '/',
  validate({ body: createReturnSchema }),
  returnsController.createReturn
);

router.get(
  '/',
  validate({ query: listReturnsQuerySchema }),
  returnsController.listReturns
);

router.get(
  '/:id',
  validate({ params: returnIdParamSchema }),
  returnsController.getReturnById
);

router.patch(
  '/:id',
  validate({ params: returnIdParamSchema, body: updateReturnSchema }),
  returnsController.updateReturn
);

router.put(
  '/:id/assessment',
  validate({ params: returnIdParamSchema, body: assessmentSchema }),
  returnsController.assessReturn
);

router.post(
  '/:id/decision',
  validate({ params: returnIdParamSchema, body: decisionSchema }),
  returnsController.decideReturn
);

router.post(
  '/:id/transitions',
  validate({ params: returnIdParamSchema, body: transitionSchema }),
  returnsController.transitionReturn
);

export default router;
