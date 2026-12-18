const express = require('express');
const industryController = require('../controllers/industry.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { ROLES } = require('../constants/roles');
const { objectIdSchema } = require('../validators/shared');
const { z } = require('zod');

const router = express.Router();

router.get('/', industryController.listIndustries);
router.get('/stats', industryController.getIndustryStats);
router.get('/:id', industryController.getIndustryById);
router.get('/:id/categories', industryController.getIndustryCategories);

router.post(
  '/',
  protect,
  authorize(ROLES.ADMIN),
  validate({ body: industryController.createIndustrySchema }),
  industryController.createIndustry
);

router.put(
  '/:id',
  protect,
  authorize(ROLES.ADMIN),
  validate({
    params: z.object({ id: objectIdSchema }),
    body: industryController.updateIndustrySchema,
  }),
  industryController.updateIndustry
);

module.exports = router;
