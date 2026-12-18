const path = require("node:path");

require("dotenv").config({ path: path.resolve(__dirname, ".env") });

module.exports = {
  schema: path.resolve(__dirname, "prisma/schema.prisma"),
  datasource: {
    url:
      process.env.DATABASE_URL ||
      "postgresql://postgres:postgres@127.0.0.1:5432/techpath_dev?schema=public",
  },
};
