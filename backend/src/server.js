const env = require('./config/env');
const app = require('./app');
const { connectDB } = require('./config/database');

const startServer = async () => {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`🚀 HMS V9 Server running on http://localhost:${env.PORT}`);
    console.log(`🩺 Health Check: http://localhost:${env.PORT}/api/v1/health`);
  });
};

startServer();