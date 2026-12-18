function validateRequest({ params, query, body } = {}) {
  return function validateMiddleware(req, _res, next) {
    try {
      const validated = {};

      if (params) {
        validated.params = params.parse(req.params);
      }
      if (query) {
        validated.query = query.parse(req.query);
      }
      if (body) {
        validated.body = body.parse(req.body);
      }

      req.validated = validated;
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = { validateRequest };
