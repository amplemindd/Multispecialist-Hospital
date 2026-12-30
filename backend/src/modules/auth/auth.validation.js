const { z } = require('zod');

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, 'Username or email is required'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters'),
});

module.exports = { loginSchema };