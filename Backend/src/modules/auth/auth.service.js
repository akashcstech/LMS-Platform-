const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const jwtConfig = require('../../config/jwt');
const authRepository = require('./auth.repository');

const register = async ({ email, password, name }) => {
  const existing = await authRepository.findByEmail(email);
  if (existing) {
    throw { status: 409, message: 'Email already registered.' };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await authRepository.create({ email, passwordHash, name });

  const token = jwt.sign(
    { id: user.id, email: user.email },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );

  return { user: { id: user.id, email: user.email, name: user.name }, token };
};

const login = async ({ email, password }) => {
  const user = await authRepository.findByEmail(email);
  if (!user) {
    throw { status: 401, message: 'Invalid email or password.' };
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw { status: 401, message: 'Invalid email or password.' };
  }

  const token = jwt.sign(
    { id: user.id, email: user.email },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );

  return { user: { id: user.id, email: user.email, name: user.name }, token };
};

module.exports = { register, login };
