const Joi = require("joi");

const voicemailSchema = Joi.object({
  PhoneTo: Joi.string().required(),
  PhoneFrom: Joi.string().required(),
  SendMissedCall: Joi.boolean().optional(),
  MissedCallFrom: Joi.string().optional(),

  VMAccessPhone: Joi.string().required(),
  VMAudio: Joi.string().uri().required(),

  Provider: Joi.string().required(),
  Carrier: Joi.string().optional(),

  DropId: Joi.string().required(),
  CampaignId: Joi.number().optional(),
  CustomerId: Joi.number().optional(),
  EnvironmentId: Joi.number().optional(),

  RecordCall: Joi.boolean().optional(),
  SourceType: Joi.string().optional()
});

module.exports = (req, res, next) => {
  const { error } = voicemailSchema.validate(req.body, {
    abortEarly: false,
  });

  if (error) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: error.details.map((d) => d.message),
    });
  }

  next();
};
