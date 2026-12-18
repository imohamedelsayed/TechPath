const jwt = require('jsonwebtoken');
const request = require('supertest');
const { createApp } = require('../../../app');

describe('track API', () => {
  const secret = 'test-secret-for-route-authorization';
  const prisma = {
    track: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), delete: jest.fn() },
    resource: { findMany: jest.fn() },
  };
  beforeEach(() => { jest.clearAllMocks(); process.env.JWT_SECRET = secret; });
  it('returns the public track catalog', async () => {
    prisma.track.findMany.mockResolvedValue([{ id: 'frontend', slug: 'frontend', title: 'Frontend' }]);
    const response = await request(createApp({ prisma })).get('/api/v1/tracks').expect(200);
    expect(response.body.tracks[0].slug).toBe('frontend');
  });
  it('protects catalog writes and requires administrator authorization', async () => {
    await request(createApp({ prisma })).post('/api/v1/tracks').send({}).expect(401);
    const learnerToken = jwt.sign({ sub: 'learner', role: 'LEARNER' }, secret);
    await request(createApp({ prisma })).post('/api/v1/tracks').set('Authorization', `Bearer ${learnerToken}`).send({}).expect(403);
    expect(prisma.track.create).not.toHaveBeenCalled();
  });
  it('requires administrator role for includeInactive=true and DELETE /tracks/:id', async () => {
    await request(createApp({ prisma })).get('/api/v1/tracks?includeInactive=true').expect(401);
    const learnerToken = jwt.sign({ sub: 'learner', role: 'LEARNER' }, secret);
    await request(createApp({ prisma })).get('/api/v1/tracks?includeInactive=true').set('Authorization', `Bearer ${learnerToken}`).expect(403);
    const adminToken = jwt.sign({ sub: 'admin-1', role: 'ADMIN' }, secret);
    prisma.track.findMany.mockResolvedValue([]);
    await request(createApp({ prisma })).get('/api/v1/tracks?includeInactive=true').set('Authorization', `Bearer ${adminToken}`).expect(200);
    expect(prisma.track.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.not.objectContaining({ active: true }),
    }));
    prisma.track.findUnique.mockResolvedValue({ id: 'track-1' });
    prisma.track.delete.mockResolvedValue({ id: 'track-1' });
    await request(createApp({ prisma })).delete('/api/v1/tracks/track-1').set('Authorization', `Bearer ${adminToken}`).expect(204);
    expect(prisma.track.delete).toHaveBeenCalledWith({ where: { id: 'track-1' } });
  });
});
