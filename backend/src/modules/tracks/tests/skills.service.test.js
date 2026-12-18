const { createSkillsService } = require('../skills.service');

describe('skill prerequisites', () => {
  it('rejects cycles and self prerequisites', async () => {
    const prisma = { skillPrerequisite: { findMany: jest.fn().mockResolvedValue([{ skillId: 'a', prerequisiteId: 'b' }]), upsert: jest.fn() } };
    const service = createSkillsService({ prisma });
    await expect(service.addPrerequisite('b', 'a')).rejects.toMatchObject({ code: 'PREREQUISITE_CYCLE' });
    await expect(service.addPrerequisite('a', 'a')).rejects.toMatchObject({ code: 'INVALID_PREREQUISITE' });
    expect(prisma.skillPrerequisite.upsert).not.toHaveBeenCalled();
  });
  it('persists a new acyclic prerequisite relation', async () => {
    const relation = { skillId: 'b', prerequisiteId: 'c' };
    const prisma = { skillPrerequisite: { findMany: jest.fn().mockResolvedValue([{ skillId: 'a', prerequisiteId: 'b' }]), upsert: jest.fn().mockResolvedValue(relation) } };
    expect(await createSkillsService({ prisma }).addPrerequisite('b', 'c')).toEqual(relation);
  });
});
