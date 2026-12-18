const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createAuthService } = require('../auth.service');

describe('auth service', () => {
  const secret = 'test-secret-with-sufficient-length';
  const prisma = { user: { findUnique: jest.fn(), create: jest.fn() } };
  beforeEach(() => jest.clearAllMocks());
  it('stores a bcrypt hash and returns a signed token on registration', async () => {
    let createdData;
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }) => { createdData = data; return { id: 'u1', name: data.name, email: data.email, role: 'LEARNER', passwordHash: data.passwordHash }; });
    const result = await createAuthService({ prisma, secret }).register({ name: 'Learner', email: 'learner@example.com', password: 'a-long-safe-password' });
    expect(result.user.passwordHash).toBeUndefined();
    expect(await bcrypt.compare('a-long-safe-password', createdData.passwordHash)).toBe(true);
    expect(jwt.verify(result.token, secret).sub).toBe('u1');
  });
  it('rejects duplicate registrations and incorrect credentials', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', passwordHash: await bcrypt.hash('a-long-safe-password', 4) });
    await expect(createAuthService({ prisma, secret }).register({ name: 'Learner', email: 'learner@example.com', password: 'a-long-safe-password' })).rejects.toMatchObject({ statusCode: 409 });
    await expect(createAuthService({ prisma, secret }).login({ email: 'learner@example.com', password: 'wrong-password' })).rejects.toMatchObject({ statusCode: 401 });
  });
});
