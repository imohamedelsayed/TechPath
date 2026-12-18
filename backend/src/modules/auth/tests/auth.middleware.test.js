const jwt = require('jsonwebtoken');
const { createAuth } = require('../../../shared/middleware/auth');

describe('authentication middleware', () => {
  const secret = 'auth-middleware-test-secret-0123456789';
  beforeEach(() => {
    process.env.JWT_SECRET = secret;
  });

  function run(middleware, req) {
    return new Promise((resolve) => {
      middleware(req, {}, (error) => resolve(error));
    });
  }

  it('uses the current database role instead of a stale ADMIN role claim', async () => {
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ id: 'user-1', role: 'LEARNER', name: 'Learner', email: 'learner@example.test' }),
      },
    };
    const { authenticate, adminOnly } = createAuth({ prisma });
    const token = jwt.sign({ sub: 'user-1', role: 'ADMIN' }, secret);
    const req = { get: () => `Bearer ${token}` };

    const error = await run(authenticate, req);
    expect(error).toBeUndefined();
    expect(req.user).toMatchObject({ sub: 'user-1', role: 'LEARNER' });

    const forbidden = await run(adminOnly, req);
    expect(forbidden.statusCode).toBe(403);
    expect(forbidden.code).toBe('FORBIDDEN');
  });

  it('rejects tokens for accounts that no longer exist', async () => {
    const prisma = { user: { findUnique: jest.fn().mockResolvedValue(null) } };
    const { authenticate } = createAuth({ prisma });
    const token = jwt.sign({ sub: 'deleted-user', role: 'ADMIN' }, secret);
    const error = await run(authenticate, { get: () => `Bearer ${token}` });
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('UNAUTHORIZED');
  });
});
