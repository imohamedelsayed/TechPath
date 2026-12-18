const express = require('express');
const { z } = require('zod');
const { createAuth } = require('../../shared/middleware/auth');
const { AppError } = require('../../shared/errors/AppError');

const resourceType = z.enum(['BOOK', 'VIDEO', 'COURSE', 'DOCUMENTATION', 'INTERACTIVE', 'PRACTICE', 'PROJECT', 'ARTICLE', 'CERTIFICATION']);
const difficulty = z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
const pricing = z.enum(['FREE', 'FREEMIUM', 'PAID', 'UNKNOWN']);
const publicUrl = z.string().url().refine((value) => ['http:', 'https:'].includes(new URL(value).protocol), 'URL must use HTTP or HTTPS.');
const sortField = z.enum(['name', 'difficulty', 'type', 'provider', 'pricing']);
const sortOrder = z.enum(['asc', 'desc']);

function verifiedFilter() {
  return { verificationStatus: { in: ['VERIFIED_FREE', 'VERIFIED'] } };
}

function statusForPricing(value) {
  if (value === 'FREE') return 'VERIFIED_FREE';
  if (value === 'UNKNOWN') return 'UNVERIFIED';
  return 'VERIFIED';
}

function isPublishedStatus(status) {
  return status === 'VERIFIED_FREE' || status === 'VERIFIED';
}

function canonicalLanguage(value) {
  return String(value).trim().toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, prefix, letter) => `${prefix}${letter.toUpperCase()}`);
}

function languageFilterValues(language) {
  return [...new Set([language, canonicalLanguage(language)])];
}

const languageLabel = z.string().trim().min(2).max(40).transform(canonicalLanguage);
const languageList = z.array(languageLabel).max(10).transform((values) => [...new Set(values)]);

function resourceOrderBy(sort, order) {
  const orderBy = [{ [sort]: order }];
  if (sort !== 'name') orderBy.push({ name: 'asc' });
  orderBy.push({ id: 'asc' });
  return orderBy;
}

function createResourcesRouter({ prisma }) {
  const router = express.Router();
  const { authenticate, adminOnly } = createAuth({ prisma });

  async function validateLinks({ skillIds, familyIds }) {
    if (skillIds === undefined && familyIds === undefined) return;
    const [skills, families] = await Promise.all([
      skillIds?.length && prisma.skill?.findMany ? prisma.skill.findMany({ where: { id: { in: skillIds } }, select: { id: true } }) : null,
      familyIds?.length && prisma.trackFamily?.findMany ? prisma.trackFamily.findMany({ where: { id: { in: familyIds } }, select: { id: true } }) : null,
    ]);
    const existingSkillIds = new Set((skills || []).map((item) => item.id));
    const existingFamilyIds = new Set((families || []).map((item) => item.id));
    const missingSkillIds = skills ? (skillIds || []).filter((id) => !existingSkillIds.has(id)) : [];
    const missingFamilyIds = families ? (familyIds || []).filter((id) => !existingFamilyIds.has(id)) : [];
    if (missingSkillIds.length || missingFamilyIds.length) {
      throw new AppError('One or more linked skills or learning areas do not exist.', {
        statusCode: 400,
        code: 'INVALID_RESOURCE_LINKS',
        details: { missingSkillIds, missingFamilyIds },
      });
    }
  }

  function requireAdminForScope(req, res, next) {
    const wantsAll = req.query?.includeUnverified === 'true' || Boolean(req.query?.verificationStatus);
    if (!wantsAll) return next();
    return authenticate(req, res, (authError) => {
      if (authError) return next(authError);
      return adminOnly(req, res, next);
    });
  }

  router.get('/', requireAdminForScope, async (req, res, next) => {
    try {
      const filters = z.object({
        q: z.string().trim().max(100).optional(),
        type: resourceType.optional(),
        difficulty: difficulty.optional(),
        language: z.string().trim().max(40).optional(),
        pricing: pricing.optional(),
        provider: z.string().trim().max(80).optional(),
        family: z.string().trim().max(80).optional(),
        track: z.string().trim().max(80).optional(),
        includeUnverified: z.enum(['true', 'false']).optional(),
        verificationStatus: z.enum(['UNVERIFIED', 'VERIFIED_FREE', 'VERIFIED', 'REVOKED']).optional(),
        sort: sortField.default('name'),
        order: sortOrder.default('asc'),
        page: z.coerce.number().int().min(1).default(1),
        pageSize: z.coerce.number().int().min(1).max(50).default(12),
      }).parse(req.query);
      const familySlug = filters.family || filters.track;
      const statusFilter = filters.verificationStatus
        ? { verificationStatus: filters.verificationStatus }
        : filters.includeUnverified === 'true'
          ? {}
          : verifiedFilter();
      const where = {
        ...statusFilter,
        ...(filters.type ? { type: filters.type } : {}),
        ...(filters.difficulty ? { difficulty: filters.difficulty } : {}),
        ...(filters.pricing ? { pricing: filters.pricing } : {}),
        ...(filters.provider ? { provider: { contains: filters.provider, mode: 'insensitive' } } : {}),
        ...(familySlug ? { families: { some: { family: { slug: familySlug } } } } : {}),
        AND: [
          ...(filters.language ? [{
            OR: [
              { language: { equals: filters.language, mode: 'insensitive' } },
              ...languageFilterValues(filters.language).map((value) => ({ languages: { has: value } })),
            ],
          }] : []),
          ...(filters.q ? [{
            OR: [
              { name: { contains: filters.q, mode: 'insensitive' } },
              { description: { contains: filters.q, mode: 'insensitive' } },
              { provider: { contains: filters.q, mode: 'insensitive' } },
              { resourceSkills: { some: { skill: { name: { contains: filters.q, mode: 'insensitive' } } } } },
            ],
          }] : []),
        ],
      };
      const [total, resources] = await Promise.all([
        prisma.resource.count({ where }),
        prisma.resource.findMany({
          where,
          include: {
            resourceSkills: { include: { skill: true } },
            families: { include: { family: { select: { id: true, slug: true, title: true } } } },
          },
          orderBy: resourceOrderBy(filters.sort, filters.order),
          skip: (filters.page - 1) * filters.pageSize,
          take: filters.pageSize,
        }),
      ]);
      res.json({
        resources,
        pagination: {
          page: filters.page,
          pageSize: filters.pageSize,
          total,
          pages: Math.ceil(total / filters.pageSize),
          sort: filters.sort,
          order: filters.order,
        },
      });
    } catch (error) { next(error); }
  });

  router.post('/', authenticate, adminOnly, async (req, res, next) => {
    try {
      const input = z.object({
        name: z.string().trim().min(2).max(160),
        description: z.string().trim().min(10).max(1000),
        url: publicUrl,
        verificationEvidenceUrl: publicUrl,
        type: resourceType,
        difficulty,
        language: languageLabel.default('English'),
        languages: languageList.default([]),
        provider: z.string().trim().max(100).default(''),
        author: z.string().trim().max(160).nullable().optional(),
        estimatedMinutes: z.number().int().min(1).max(100000).nullable().optional(),
        pricing: pricing.default('FREE'),
        skillIds: z.array(z.string().min(1)).min(1).max(30),
        familyIds: z.array(z.string().min(1)).max(30).default([]),
      }).parse(req.body);
      const { skillIds, familyIds, ...resourceData } = input;
      const uniqueSkillIds = [...new Set(skillIds)];
      const uniqueFamilyIds = [...new Set(familyIds)];
      await validateLinks({ skillIds: uniqueSkillIds, familyIds: uniqueFamilyIds });
      const resource = await prisma.resource.create({
        data: {
          ...resourceData,
          verificationStatus: statusForPricing(input.pricing),
          verifiedAt: new Date(),
          lastReviewedAt: new Date(),
          resourceSkills: { create: uniqueSkillIds.map((skillId) => ({ skillId })) },
          families: { create: uniqueFamilyIds.map((familyId) => ({ familyId })) },
        },
        include: { resourceSkills: true, families: { include: { family: true } } },
      });
      res.status(201).json({ resource });
    } catch (error) { next(error); }
  });

  router.patch('/:id', authenticate, adminOnly, async (req, res, next) => {
    try {
      const body = z.object({
        name: z.string().trim().min(2).max(160).optional(),
        description: z.string().trim().min(10).max(1000).optional(),
        url: publicUrl.optional(),
        verificationEvidenceUrl: publicUrl.nullable().optional(),
        type: resourceType.optional(),
        difficulty: difficulty.optional(),
        language: languageLabel.optional(),
        languages: languageList.optional(),
        provider: z.string().trim().max(100).optional(),
        author: z.string().trim().max(160).nullable().optional(),
        estimatedMinutes: z.number().int().min(1).max(100000).nullable().optional(),
        familyIds: z.array(z.string().min(1)).max(30).optional(),
        skillIds: z.array(z.string().min(1)).min(1).max(30).optional(),
        verificationStatus: z.enum(['VERIFIED_FREE', 'VERIFIED', 'UNVERIFIED', 'REVOKED']).optional(),
        pricing: pricing.optional(),
      }).refine((value) => Object.keys(value).length > 0, 'Provide at least one field to update.').parse(req.body);
      const existing = await prisma.resource.findUnique({
        where: { id: req.params.id },
        select: { verificationEvidenceUrl: true, verificationStatus: true, pricing: true },
      });
      if (!existing) throw new AppError('Resource not found.', { statusCode: 404, code: 'RESOURCE_NOT_FOUND' });

      const { skillIds, familyIds, pricing: nextPricing, verificationStatus: requestedStatus, ...resourceData } = body;
      const resultingPricing = nextPricing ?? existing.pricing;
      if (isPublishedStatus(requestedStatus) && requestedStatus !== statusForPricing(resultingPricing)) {
        throw new AppError('Published verification status must match the pricing classification.', { statusCode: 400, code: 'RESOURCE_STATUS_MISMATCH' });
      }
      const effectiveStatus = requestedStatus ?? (nextPricing !== undefined ? statusForPricing(nextPricing) : existing.verificationStatus);
      const evidenceUrl = body.verificationEvidenceUrl === undefined ? existing.verificationEvidenceUrl : body.verificationEvidenceUrl;
      if (isPublishedStatus(effectiveStatus) && !evidenceUrl) {
        throw new AppError('A public pricing or access evidence URL is required before publishing.', { statusCode: 400, code: 'RESOURCE_EVIDENCE_REQUIRED' });
      }

      const uniqueSkillIds = skillIds === undefined ? undefined : [...new Set(skillIds)];
      const uniqueFamilyIds = familyIds === undefined ? undefined : [...new Set(familyIds)];
      await validateLinks({ skillIds: uniqueSkillIds, familyIds: uniqueFamilyIds });

      const nextStatus = requestedStatus ?? (nextPricing !== undefined ? statusForPricing(nextPricing) : undefined);
      const resource = await prisma.resource.update({
        where: { id: req.params.id },
        data: {
          ...resourceData,
          ...(nextPricing !== undefined ? { pricing: nextPricing } : {}),
          ...(nextStatus !== undefined ? { verificationStatus: nextStatus } : {}),
          ...(isPublishedStatus(nextStatus) ? { verifiedAt: new Date(), lastReviewedAt: new Date() } : {}),
          ...(uniqueFamilyIds !== undefined ? { families: { deleteMany: {}, create: uniqueFamilyIds.map((familyId) => ({ familyId })) } } : {}),
          ...(uniqueSkillIds !== undefined ? { resourceSkills: { deleteMany: {}, create: uniqueSkillIds.map((skillId) => ({ skillId })) } } : {}),
        },
        include: { resourceSkills: true, families: { include: { family: true } } },
      });
      res.json({ resource });
    } catch (error) { next(error); }
  });

  router.delete('/:id', authenticate, adminOnly, async (req, res, next) => {
    try {
      const existing = await prisma.resource.findUnique({ where: { id: req.params.id }, select: { id: true } });
      if (!existing) throw new AppError('Resource not found.', { statusCode: 404, code: 'RESOURCE_NOT_FOUND' });
      await prisma.resource.delete({ where: { id: req.params.id } });
      res.status(204).end();
    } catch (error) { next(error); }
  });
  return router;
}

module.exports = { createResourcesRouter };
