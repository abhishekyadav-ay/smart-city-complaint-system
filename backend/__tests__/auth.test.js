process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || 'admin-secret';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { app } = require('../app');
const Admin = require('../models/Admin');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongoServer.getUri();
  process.env.JWT_SECRET = 'test-secret';
  process.env.ADMIN_SECRET_KEY = 'admin-secret';
  await mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await Admin.deleteMany({});
});

describe('Auth route', () => {
  test('TC-01: Admin logs in with valid credentials', async () => {
    const admin = await Admin.create({
      username: 'superadmin',
      password: 'Password123',
      name: 'Super Admin',
      role: 'super',
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ loginId: admin.username, password: 'Password123' })
      .expect('Content-Type', /json/)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
    expect(response.body.admin).toBeDefined();
    expect(response.body.admin.username).toBe('superadmin');
  });

  test('TC-02: Admin logs in with wrong password', async () => {
    await Admin.create({
      username: 'superadmin',
      password: 'Password123',
      name: 'Super Admin',
      role: 'super',
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ loginId: 'superadmin', password: 'WrongPassword' })
      .expect('Content-Type', /json/)
      .expect(401);

    expect(response.body.message).toBe('Invalid Admin ID or password');
  });
});
