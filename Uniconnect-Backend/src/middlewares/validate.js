import Joi from "joi";

/**
 * @param {object} [parts]
 * @param {Joi.ObjectSchema} [parts.body]
 * @param {Joi.ObjectSchema} [parts.params]
 * @param {Joi.ObjectSchema} [parts.query]
 */
export function validate(parts = {}) {
  return (req, _res, next) => {
    try {
      if (parts.body) {
        const { error, value } = parts.body.validate(req.body, { abortEarly: false, stripUnknown: true });
        if (error) {
          return next(error);
        }
        req.body = value;
      }
      if (parts.params) {
        const { error, value } = parts.params.validate(req.params, { abortEarly: false, stripUnknown: true });
        if (error) {
          return next(error);
        }
        req.params = value;
      }
      if (parts.query) {
        const { error, value } = parts.query.validate(req.query, { abortEarly: false, stripUnknown: true });
        if (error) {
          return next(error);
        }
        req.query = value;
      }
      next();
    } catch (e) {
      next(e);
    }
  };
}

export { Joi };
