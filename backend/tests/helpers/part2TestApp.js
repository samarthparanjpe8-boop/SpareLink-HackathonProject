const fs = require('fs');
const path = require('path');
const express = require('express');
const jwt = require('jsonwebtoken');
const part2Routes = require('../../src/routes/part2.routes');

function getJwtSecret() {
  const coreEnvPath = path.resolve(__dirname, '../../src/config/env.js');
  if (fs.existsSync(coreEnvPath)) {
    // eslint-disable-next-line global-require, import/no-dynamic-require
    return require(coreEnvPath).JWT_SECRET;
  }
  return process.env.JWT_SECRET;
}

function createPart2TestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1', part2Routes);

  // Local test error handler mirroring Part 1's global error handler format
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      code: err.code || 'INTERNAL_ERROR',
      message: err.message || 'Internal server error',
      ...(err.fieldErrors || err.details ? { fieldErrors: err.fieldErrors || err.details } : {}),
    });
  });

  return app;
}

function signTestToken(userId, role) {
  return jwt.sign({ userId: String(userId), role }, getJwtSecret(), {
    expiresIn: '1h',
  });
}

module.exports = {
  createPart2TestApp,
  signTestToken,
};
