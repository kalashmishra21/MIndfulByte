const invalid = (res, message) => {
  res.status(400);
  throw new Error(message);
};

const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;

const validateByteData = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid(res, 'Please provide a valid Byte');
  const { title, summary, example, category, quiz, tags, datePublished } = body;
  if (!text(title, 120) || !text(category, 60)) return invalid(res, 'Title and category are required (up to 120 and 60 characters)');
  if (typeof summary !== 'string' || typeof example !== 'string') return invalid(res, 'Summary and example are required');

  // Validate summary length
  if (summary.length < 100 || summary.length > 200) {
    return invalid(res, 'Summary must be between 100 and 200 characters');
  }

  // Validate example length
  if (example.length < 100 || example.length > 200) {
    return invalid(res, 'Example must be between 100 and 200 characters');
  }

  // Validate quiz
  if (!quiz || typeof quiz !== 'object' || Array.isArray(quiz) || !text(quiz.question, 300) || !text(quiz.correctAnswer, 200)) return invalid(res, 'Quiz must include a question and correct answer');

  // Validate quiz options
  if (!Array.isArray(quiz.options) || quiz.options.length < 2 || quiz.options.length > 4) {
    return invalid(res, 'Quiz must have between 2 and 4 options');
  }
  if (!quiz.options.every(option => text(option, 200)) || new Set(quiz.options).size !== quiz.options.length) return invalid(res, 'Quiz options must be distinct, non-empty text');

  // Validate correct answer is in options
  if (!quiz.options.includes(quiz.correctAnswer)) {
    return invalid(res, 'Correct answer must be one of the options');
  }

  if (tags !== undefined && (!Array.isArray(tags) || tags.length > 10 || !tags.every(tag => text(tag, 30)))) return invalid(res, 'Tags must be a list of up to 10 short labels');
  if (datePublished !== undefined && (typeof datePublished !== 'string' || !Number.isFinite(Date.parse(datePublished)))) return invalid(res, 'Please provide a valid publish date');

  next();
};

// User registration validation middleware
const validateUserRegistration = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid(res, 'Please provide valid registration details');
  const { firstName, lastName, email, password } = body;

  // Check if all required fields are present
  if (typeof firstName !== 'string' || (lastName !== undefined && typeof lastName !== 'string') || typeof email !== 'string' || typeof password !== 'string' || !firstName || !email || !password) {
    res.status(400);
    throw new Error('Please provide all required fields');
  }

  // Validate names
  if (firstName.trim().length < 2 || firstName.trim().length > 25) {
    res.status(400);
    throw new Error('First name must be between 2 and 25 characters');
  }

  if (lastName && lastName.trim().length > 25) {
    res.status(400);
    throw new Error('Last name cannot exceed 25 characters');
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (email.length > 254 || !emailRegex.test(email.trim())) {
    res.status(400);
    throw new Error('Please provide a valid email address');
  }

  // Validate password strength
  if (password.length < 6 || password.length > 128) {
    res.status(400);
    throw new Error('Password must be between 6 and 128 characters long');
  }

  // Validate name fields
  if (!firstName || firstName.trim().length === 0) {
    res.status(400);
    throw new Error('First name is required');
  }

  next();
};

// Export both validation middlewares
module.exports = {
  validateByteData,
  validateUserRegistration
};
