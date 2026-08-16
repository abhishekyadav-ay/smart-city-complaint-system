const dotenv = require('dotenv');
dotenv.config();

const { app, connectDB, ensureRequiredEnv } = require('./app');

ensureRequiredEnv();
connectDB();

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';

const startServer = () => {
  app.listen(PORT, HOST, () => {
    console.log(`🚀 Server running on http://${HOST}:${PORT}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = { startServer };



