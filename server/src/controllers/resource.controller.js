import { AppError } from '../utils/appError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { PROVIDERS, Resource, STATUSES } from '../models/resource.model.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePositiveInt = (value, field, fallback, max, errors) => {
  if (value === undefined) return fallback;
  const parsed = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    errors.push({ field, message: `${field} must be a positive integer` });
    return fallback;
  }
  return Math.min(parsed, max);
};

const SORT_FIELDS = ['name', 'monthlyCost', 'createdAt', 'provider'];

export const listResources = asyncHandler(async (req, res) => {
  const { search, provider, status } = req.query;
  const errors = [];
  const page = parsePositiveInt(req.query.page, 'page', 1, 100000, errors);
  const limit = parsePositiveInt(req.query.limit, 'limit', 10, 100, errors);

  for (const [field, value, allowed] of [
    ['provider', provider, PROVIDERS],
    ['status', status, STATUSES],
  ]) {
    if (value === undefined || (typeof value === 'string' && !value.trim())) continue;
    if (typeof value !== 'string' || !allowed.includes(value.trim())) {
      errors.push({ field, message: `${field} must be one of: ${allowed.join(', ')}` });
    }
  }
  if (errors.length) throw new AppError(400, 'Invalid query parameters', errors);

  const filter = {};
  if (typeof search === 'string' && search.trim()) {
    const pattern = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: pattern }, { service: pattern }, { region: pattern }];
  }
  if (typeof provider === 'string' && provider.trim()) filter.provider = provider.trim();
  if (typeof status === 'string' && status.trim()) filter.status = status.trim();

  const rawSort = typeof req.query.sort === 'string' ? req.query.sort : '-createdAt';
  const descending = rawSort.startsWith('-');
  const sortField = descending ? rawSort.slice(1) : rawSort;
  const sort = { [SORT_FIELDS.includes(sortField) ? sortField : 'createdAt']: descending ? -1 : 1 };

  const [data, total] = await Promise.all([
    Resource.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Resource.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data,
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const getResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) throw new AppError(404, 'Resource not found');
  res.json({ success: true, data: resource });
});

export const createResource = asyncHandler(async (req, res) => {
  const resource = await Resource.create(req.body);
  res.status(201).json({ success: true, data: resource });
});

export const updateResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(req.params.id, req.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!resource) throw new AppError(404, 'Resource not found');
  res.json({ success: true, data: resource });
});

export const deleteResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndDelete(req.params.id);
  if (!resource) throw new AppError(404, 'Resource not found');
  res.json({ success: true, data: resource });
});

export const getSummary = asyncHandler(async (_req, res) => {
  const [totals] = await Resource.aggregate([
    {
      $group: {
        _id: null,
        totalMonthlyCost: { $sum: '$monthlyCost' },
        resourceCount: { $sum: 1 },
        activeCount: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        idleCost: { $sum: { $cond: [{ $eq: ['$status', 'idle'] }, '$monthlyCost', 0] } },
      },
    },
  ]);

  const byProvider = await Resource.aggregate([
    {
      $group: {
        _id: '$provider',
        count: { $sum: 1 },
        cost: { $sum: '$monthlyCost' },
      },
    },
    { $sort: { cost: -1 } },
    { $project: { _id: 0, provider: '$_id', count: 1, cost: 1 } },
  ]);

  res.json({
    success: true,
    data: {
      totalMonthlyCost: totals?.totalMonthlyCost ?? 0,
      resourceCount: totals?.resourceCount ?? 0,
      activeCount: totals?.activeCount ?? 0,
      idleCost: totals?.idleCost ?? 0,
      byProvider,
    },
  });
});
