const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../../../app');

describe('resource API', () => {
  const secret = 'resource-route-test-secret';
  const resource = { id: 'resource-1', name: 'Free guide', description: 'A useful free guide.', url: 'https://example.com/guide', verificationEvidenceUrl: 'https://example.com/free', type: 'DOCUMENTATION', difficulty: 'BEGINNER', language: 'English' };
  const prisma = { resource: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), delete: jest.fn(), count: jest.fn() } };
  beforeEach(() => { jest.clearAllMocks(); prisma.resource.count.mockResolvedValue(1); process.env.JWT_SECRET = secret; });

  it('returns the public resource response envelope', async () => {
    prisma.resource.findMany.mockResolvedValue([resource]);
    const response = await request(createApp({ prisma })).get('/api/v1/resources').expect(200);
    expect(response.body.resources).toEqual([resource]);
    expect(response.body.pagination).toMatchObject({ page: 1, pageSize: 12, total: 1, pages: 1 });
  });

  it('combines resource filters with AND and applies the requested page', async () => {
    prisma.resource.count.mockResolvedValue(30);
    prisma.resource.findMany.mockResolvedValue([]);
    await request(createApp({ prisma })).get('/api/v1/resources?q=python&language=Arabic&type=COURSE&pricing=FREE&family=data-science&page=2&pageSize=10').expect(200);
    expect(prisma.resource.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        pricing: 'FREE',
        type: 'COURSE',
        families: { some: { family: { slug: 'data-science' } } },
        AND: expect.arrayContaining([
          { OR: [{ language: { equals: 'Arabic', mode: 'insensitive' } }, { languages: { has: 'Arabic' } }] },
          { OR: expect.arrayContaining([{ name: { contains: 'python', mode: 'insensitive' } }]) },
        ]),
      }),
      skip: 10,
      take: 10,
    }));
  });

  it('sorts and paginates on the server with stable tie-breakers', async () => {
    prisma.resource.count.mockResolvedValue(30);
    prisma.resource.findMany.mockResolvedValue([]);
    const response = await request(createApp({ prisma })).get('/api/v1/resources?sort=difficulty&order=desc&page=2&pageSize=10').expect(200);
    expect(prisma.resource.findMany).toHaveBeenCalledWith(expect.objectContaining({
      orderBy: [{ difficulty: 'desc' }, { name: 'asc' }, { id: 'asc' }],
      skip: 10,
      take: 10,
    }));
    expect(response.body.pagination).toEqual({ page: 2, pageSize: 10, total: 30, pages: 3, sort: 'difficulty', order: 'desc' });
  });

  it('rejects unknown sort fields instead of silently ignoring them', async () => {
    const response = await request(createApp({ prisma })).get('/api/v1/resources?sort=rating').expect(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(prisma.resource.findMany).not.toHaveBeenCalled();
  });

  it('matches primary and secondary language labels case-insensitively', async () => {
    prisma.resource.count.mockResolvedValue(2);
    prisma.resource.findMany.mockResolvedValue([]);
    await request(createApp({ prisma })).get('/api/v1/resources?language=arabic').expect(200);
    expect(prisma.resource.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        AND: expect.arrayContaining([
          { OR: [{ language: { equals: 'arabic', mode: 'insensitive' } }, { languages: { has: 'arabic' } }, { languages: { has: 'Arabic' } }] },
        ]),
      }),
    }));
  });

  it('allows an administrator to edit resource details and skill links', async () => {
    prisma.resource.findUnique.mockResolvedValue({ verificationEvidenceUrl: resource.verificationEvidenceUrl });
    prisma.resource.update.mockResolvedValue({ ...resource, name: 'Edited guide', resourceSkills: [{ skillId: 'skill-1' }] });
    const token = jwt.sign({ sub: 'admin-1', role: 'ADMIN' }, secret);
    const response = await request(createApp({ prisma })).patch('/api/v1/resources/resource-1')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Edited guide', skillIds: ['skill-1'] })
      .expect(200);
    expect(response.body.resource.name).toBe('Edited guide');
    expect(prisma.resource.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'resource-1' },
      data: expect.objectContaining({ name: 'Edited guide', resourceSkills: { deleteMany: {}, create: [{ skillId: 'skill-1' }] } }),
    }));
  });

  it('keeps verification status aligned when pricing changes', async () => {
    prisma.resource.findUnique.mockResolvedValue({ verificationEvidenceUrl: resource.verificationEvidenceUrl });
    prisma.resource.update.mockResolvedValue({ ...resource, pricing: 'FREEMIUM', verificationStatus: 'VERIFIED' });
    const token = jwt.sign({ sub: 'admin-1', role: 'ADMIN' }, secret);
    await request(createApp({ prisma })).patch('/api/v1/resources/resource-1')
      .set('Authorization', `Bearer ${token}`)
      .send({ pricing: 'FREEMIUM' })
      .expect(200);
    expect(prisma.resource.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ pricing: 'FREEMIUM', verificationStatus: 'VERIFIED' }),
    }));
  });

  it('does not publish a resource with unknown pricing', async () => {
    prisma.resource.findUnique.mockResolvedValue({ verificationEvidenceUrl: resource.verificationEvidenceUrl });
    prisma.resource.update.mockResolvedValue({ ...resource, pricing: 'UNKNOWN', verificationStatus: 'UNVERIFIED' });
    const token = jwt.sign({ sub: 'admin-1', role: 'ADMIN' }, secret);
    await request(createApp({ prisma })).patch('/api/v1/resources/resource-1')
      .set('Authorization', `Bearer ${token}`)
      .send({ pricing: 'UNKNOWN' })
      .expect(200);
    expect(prisma.resource.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ pricing: 'UNKNOWN', verificationStatus: 'UNVERIFIED' }),
    }));
  });

  it('does not allow an ordinary user to edit a resource', async () => {
    const token = jwt.sign({ sub: 'learner-1', role: 'LEARNER' }, secret);
    await request(createApp({ prisma })).patch('/api/v1/resources/resource-1')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Edited guide' })
      .expect(403);
    expect(prisma.resource.update).not.toHaveBeenCalled();
  });

  it('requires administrator role for includeUnverified=true and DELETE /resources/:id', async () => {
    await request(createApp({ prisma })).get('/api/v1/resources?includeUnverified=true').expect(401);
    const learnerToken = jwt.sign({ sub: 'learner-1', role: 'LEARNER' }, secret);
    await request(createApp({ prisma })).delete('/api/v1/resources/resource-1').set('Authorization', `Bearer ${learnerToken}`).expect(403);
    const adminToken = jwt.sign({ sub: 'admin-1', role: 'ADMIN' }, secret);
    prisma.resource.findMany.mockResolvedValue([]);
    await request(createApp({ prisma })).get('/api/v1/resources?includeUnverified=true').set('Authorization', `Bearer ${adminToken}`).expect(200);
    prisma.resource.findUnique.mockResolvedValue({ id: 'resource-1' });
    prisma.resource.delete.mockResolvedValue({ id: 'resource-1' });
    await request(createApp({ prisma })).delete('/api/v1/resources/resource-1').set('Authorization', `Bearer ${adminToken}`).expect(204);
    expect(prisma.resource.delete).toHaveBeenCalledWith({ where: { id: 'resource-1' } });
  });
});
