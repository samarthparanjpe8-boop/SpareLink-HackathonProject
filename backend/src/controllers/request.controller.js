const requestService = require('../services/request.service');
const { asyncHandler } = require('../utils/part2Helpers');

const createRequest = asyncHandler(async (req, res) => {
  const doc = await requestService.createRequest({
    user: req.user,
    factoryProfile: req.profile,
    payload: req.body,
  });
  res.status(201).json({ success: true, data: doc });
});

const getMyRequests = asyncHandler(async (req, res) => {
  const result = await requestService.listRequests({
    scopeField: 'factoryId',
    profileId: req.profile._id,
    query: req.query,
  });
  res.json({ success: true, pagination: result.pagination, data: result.items });
});

const getIncomingRequests = asyncHandler(async (req, res) => {
  const result = await requestService.listRequests({
    scopeField: 'supplierId',
    profileId: req.profile._id,
    query: req.query,
  });
  res.json({ success: true, pagination: result.pagination, data: result.items });
});

const getRequestById = asyncHandler(async (req, res) => {
  const doc = await requestService.getRequestById({
    requestId: req.params.id,
    role: req.user.role,
    profileId: req.profile?._id,
  });
  res.json({ success: true, data: doc });
});

const acceptRequest = asyncHandler(async (req, res) => {
  const result = await requestService.acceptRequest({
    requestId: req.params.id,
    user: req.user,
    supplierProfile: req.profile,
    payload: req.body,
  });
  res.json({
    success: true,
    message: 'Request accepted and confirmed procurement transaction recorded.',
    data: result,
  });
});

const rejectRequest = asyncHandler(async (req, res) => {
  const doc = await requestService.rejectRequest({
    requestId: req.params.id,
    user: req.user,
    supplierProfile: req.profile,
    rejectionReason: req.body.rejectionReason,
  });
  res.json({ success: true, data: doc });
});

const updateRequestStatus = asyncHandler(async (req, res) => {
  const doc = await requestService.updateRequestStatus({
    requestId: req.params.id,
    user: req.user,
    supplierProfile: req.profile,
    status: req.body.status,
    quotedPrice: req.body.quotedPrice,
    note: req.body.note,
  });
  res.json({ success: true, data: doc });
});

const cancelRequest = asyncHandler(async (req, res) => {
  const doc = await requestService.cancelRequest({
    requestId: req.params.id,
    user: req.user,
    factoryProfile: req.profile,
    note: req.body?.note,
  });
  res.json({ success: true, data: doc });
});

module.exports = {
  createRequest,
  getMyRequests,
  getIncomingRequests,
  getRequestById,
  acceptRequest,
  rejectRequest,
  updateRequestStatus,
  cancelRequest,
};
