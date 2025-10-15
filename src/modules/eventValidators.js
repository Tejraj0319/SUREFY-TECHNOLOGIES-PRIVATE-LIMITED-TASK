const { body, param } = require('express-validator');

const validationForEventSchema = [
  body('title').isString().notEmpty().withMessage('Title is required'),
  body('event_datetime').isISO8601().withMessage('event_datetime must be ISO 8601 datetime'),
  body('location').isString().notEmpty().withMessage('Location is required'),
  body('capacity').isInt({ min: 1, max: 1000 }).withMessage('Capacity must be integer 1..1000')
];

const idParam = [
  param('eventId').isUUID().withMessage('eventId must be a UUID')
];

module.exports = { validationForEventSchema, idParam };
