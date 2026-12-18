const express = require('express');
const partController = require('../controllers/part.controller');
const validate = require('../middlewares/validate.middleware');
const { searchPartsQuerySchema } = require('../validators/part.validator');

const router = express.Router();

router.get('/', validate({ query: searchPartsQuerySchema }), partController.searchParts);

module.exports = router;
