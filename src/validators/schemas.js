const Joi = require('joi');
const id = Joi.number().integer().positive().required();

module.exports = {
  idParams: Joi.object({ id }),
  excuseIdParams: Joi.object({ excuseId: id }),
  register: Joi.object({
    email: Joi.string().email().max(120).required(),
    password: Joi.string().min(6).max(100).required()
  }),
  excuseCreate: Joi.object({
    title: Joi.string().trim().min(3).max(100).required(),
    text: Joi.string().trim().min(5).max(2000).required(),
    categoryId: Joi.number().integer().positive().required(),
    isPublic: Joi.boolean().default(true)
  }),
  excuseUpdate: Joi.object({
    title: Joi.string().trim().min(3).max(100),
    text: Joi.string().trim().min(5).max(2000),
    categoryId: Joi.number().integer().positive(),
    isPublic: Joi.boolean()
  }).min(1),
  category: Joi.object({
    name: Joi.string().trim().min(2).max(60).required(),
    description: Joi.string().allow('').max(300)
  }),
  comment: Joi.object({ text: Joi.string().trim().min(2).max(500).required() }),
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10),
    search: Joi.string().max(100).allow(''),
    categoryId: Joi.number().integer().positive(),
    isPublic: Joi.boolean()
  })
};