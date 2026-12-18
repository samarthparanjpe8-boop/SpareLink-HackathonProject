const partService = require('../services/part.service');
const searchService = require('../services/search.service');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

const createPart = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Supplier profile not found', 404, 'PROFILE_NOT_FOUND');
  }

  const part = await partService.createPart(req.profile._id, req.body, req.files);
  res.status(201).json({
    success: true,
    data: part,
  });
});

const listParts = asyncHandler(async (req, res) => {
  const result = await partService.listParts(req.query);
  res.status(200).json({
    success: true,
    pagination: result.pagination,
    facets: result.facets,
    data: result.data,
  });
});

const getPartById = asyncHandler(async (req, res) => {
  const part = await partService.getPartById(req.params.id);
  res.status(200).json({
    success: true,
    data: part,
  });
});

const updatePart = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Supplier profile not found', 404, 'PROFILE_NOT_FOUND');
  }

  const part = await partService.updatePart(req.params.id, req.profile._id, req.body, req.files);
  res.status(200).json({
    success: true,
    data: part,
  });
});

const deletePart = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Supplier profile not found', 404, 'PROFILE_NOT_FOUND');
  }

  const result = await partService.deletePart(req.params.id, req.profile._id);
  res.status(200).json({
    success: true,
    message: result.message,
    data: result,
  });
});

const updatePartStock = asyncHandler(async (req, res) => {
  if (!req.profile) {
    throw new AppError('Supplier profile not found', 404, 'PROFILE_NOT_FOUND');
  }

  const part = await partService.updatePartStock(req.params.id, req.profile._id, req.body);
  res.status(200).json({
    success: true,
    data: part,
  });
});

const searchParts = asyncHandler(async (req, res) => {
  const result = await searchService.searchParts(req.query);
  res.status(200).json({
    success: true,
    pagination: result.pagination,
    facets: result.facets,
    data: result.data,
  });
});

module.exports = {
  createPart,
  listParts,
  getPartById,
  updatePart,
  deletePart,
  updatePartStock,
  searchParts,
};
