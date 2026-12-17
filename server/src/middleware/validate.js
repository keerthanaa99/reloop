export function validate(schemas) {
  return (req, _res, next) => {
    const normalized =
      typeof schemas?.parse === 'function' ? { body: schemas } : schemas;

    req.validated = req.validated || {};

    if (normalized.params) {
      req.validated.params = normalized.params.parse(req.params);
    }
    if (normalized.query) {
      req.validated.query = normalized.query.parse(req.query);
    }
    if (normalized.body) {
      req.validated.body = normalized.body.parse(req.body ?? {});
    }

    next();
  };
}
