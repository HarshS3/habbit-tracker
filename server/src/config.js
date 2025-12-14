export const config = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/habit-tracker',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
};
