const { z } = require('zod');
const Industry = require('../models/Industry');
const classificationService = require('../services/classification.service');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

const createIndustrySchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug must contain lowercase letters, numbers, and hyphens only'),
  description: z.string().trim().min(5).max(1000),
  icon: z.string().trim().min(1).max(60),
  subcategories: z.array(z.string().trim().min(1)).optional().default([]),
  relevantMachinery: z.array(z.string().trim().min(1)).optional().default([]),
  componentCategories: z.array(z.string().trim().min(1)).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

const updateIndustrySchema = createIndustrySchema.partial();

const listIndustries = asyncHandler(async (req, res) => {
  const industries = await classificationService.listIndustries({
    search: req.query.search,
  });

  res.status(200).json({
    success: true,
    data: industries,
  });
});

const getIndustryStats = asyncHandler(async (_req, res) => {
  const stats = await classificationService.getPlatformStats();
  res.status(200).json({
    success: true,
    data: stats,
  });
});

const getIndustryById = asyncHandler(async (req, res) => {
  const industry = await classificationService.getIndustryById(req.params.id);
  res.status(200).json({
    success: true,
    data: industry,
  });
});

const getIndustryCategories = asyncHandler(async (req, res) => {
  const categories = await classificationService.getIndustryCategories(req.params.id);
  res.status(200).json({
    success: true,
    data: categories,
  });
});

const createIndustry = asyncHandler(async (req, res) => {
  const industry = await Industry.create(req.body);
  res.status(201).json({
    success: true,
    data: industry,
  });
});

const updateIndustry = asyncHandler(async (req, res) => {
  const industry = await Industry.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!industry) {
    throw new AppError('Industry not found', 404, 'INDUSTRY_NOT_FOUND');
  }

  res.status(200).json({
    success: true,
    data: industry,
  });
});

module.exports = {
  createIndustrySchema,
  updateIndustrySchema,
  listIndustries,
  getIndustryStats,
  getIndustryById,
  getIndustryCategories,
  createIndustry,
  updateIndustry,
};
