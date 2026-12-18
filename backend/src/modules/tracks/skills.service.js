const { AppError } = require("../../shared/errors/AppError");

function createSkillsService({ prisma }) {
  async function addPrerequisite(skillId, prerequisiteId) {
    if (skillId === prerequisiteId) throw new AppError("A skill cannot require itself.", { statusCode: 400, code: "INVALID_PREREQUISITE" });
    if (prisma.skill?.findMany) {
      const found = await prisma.skill.findMany({ where: { id: { in: [skillId, prerequisiteId] } }, select: { id: true } });
      const ids = new Set(found.map((item) => item.id));
      if (!ids.has(skillId) || !ids.has(prerequisiteId)) throw new AppError("Skill not found.", { statusCode: 404, code: "SKILL_NOT_FOUND" });
    }
    const edges = await prisma.skillPrerequisite.findMany({ select: { skillId: true, prerequisiteId: true } });
    const graph = new Map();
    for (const edge of edges) graph.set(edge.skillId, [...(graph.get(edge.skillId) || []), edge.prerequisiteId]);
    const pending = [prerequisiteId]; const visited = new Set();
    while (pending.length) {
      const current = pending.pop();
      if (current === skillId) throw new AppError("This prerequisite would create a learning cycle.", { statusCode: 409, code: "PREREQUISITE_CYCLE" });
      if (visited.has(current)) continue;
      visited.add(current);
      pending.push(...(graph.get(current) || []));
    }
    return prisma.skillPrerequisite.upsert({ where: { skillId_prerequisiteId: { skillId, prerequisiteId } }, create: { skillId, prerequisiteId }, update: {} });
  }
  return { addPrerequisite };
}
module.exports = { createSkillsService };
