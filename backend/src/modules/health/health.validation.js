const { z } = require("zod");

const healthProbeQuerySchema = z.object({}).passthrough();

module.exports = {
  healthProbeQuerySchema,
};
