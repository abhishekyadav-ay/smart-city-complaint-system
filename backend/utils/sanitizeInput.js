const MAX_TEXT_LENGTH = 2000;
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MAX_ADDRESS_LENGTH = 240;
const MAX_NOTES_LENGTH = 2000;
const ALLOWED_CATEGORIES = ['Pothole', 'Garbage', 'Streetlight', 'Water Issue', 'Others'];
const SUSPICIOUS_PATTERNS = [/<script/i, /javascript:/i, /on\w+=/i, /<iframe/i, /<svg/i, /eval\(/i];

const normalizeWhitespace = (value) =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim();

const stripHtml = (value) =>
  String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .trim();

const sanitizeText = (value, options = {}) => {
  const { maxLength = MAX_TEXT_LENGTH, allowEmpty = false } = options;
  if (value === undefined || value === null) {
    return allowEmpty ? '' : '';
  }

  const normalized = normalizeWhitespace(stripHtml(value));
  const truncated = normalized.slice(0, maxLength);

  if (!truncated && !allowEmpty) {
    return '';
  }

  return truncated;
};

const sanitizeName = (value) => sanitizeText(value, { maxLength: MAX_NAME_LENGTH });
const sanitizeEmail = (value) => {
  const email = sanitizeText(value, { maxLength: MAX_EMAIL_LENGTH, allowEmpty: true }).toLowerCase();
  return email;
};
const sanitizeAddress = (value) => sanitizeText(value, { maxLength: MAX_ADDRESS_LENGTH });
const sanitizeAdminNotes = (value) => sanitizeText(value, { maxLength: MAX_NOTES_LENGTH, allowEmpty: true });

const containsSuspiciousContent = (value) => {
  const text = String(value || '').toLowerCase();
  return SUSPICIOUS_PATTERNS.some((pattern) => pattern.test(text));
};

const validateComplaintInput = (payload) => {
  const name = sanitizeName(payload.name);
  const email = sanitizeEmail(payload.email);
  const address = sanitizeAddress(payload.address);
  const description = sanitizeText(payload.description, { maxLength: MAX_TEXT_LENGTH });
  const issueType = payload.issueType && ALLOWED_CATEGORIES.includes(payload.issueType) ? payload.issueType : 'Others';

  if (!name || name.length < 2) {
    throw new Error('Please provide a valid name');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please provide a valid email address');
  }

  if (!address || address.length < 4) {
    throw new Error('Please provide a valid address');
  }

  if (!description || description.length < 10) {
    throw new Error('Description must be at least 10 characters');
  }

  if (description.length > MAX_TEXT_LENGTH) {
    throw new Error('Description is too long');
  }

  if (containsSuspiciousContent(name) || containsSuspiciousContent(address) || containsSuspiciousContent(description)) {
    throw new Error('Input contains unsupported content');
  }

  return {
    name,
    email,
    address,
    description,
    issueType,
  };
};

const validateStatusUpdate = (status, notes) => {
  const validStatuses = ['Pending', 'In Progress', 'Resolved'];
  if (!validStatuses.includes(status)) {
    throw new Error('Invalid status');
  }

  const adminNotes = sanitizeAdminNotes(notes);
  if (containsSuspiciousContent(adminNotes)) {
    throw new Error('Notes contain unsupported content');
  }

  return { status, adminNotes };
};

module.exports = {
  sanitizeText,
  sanitizeName,
  sanitizeEmail,
  sanitizeAddress,
  sanitizeAdminNotes,
  containsSuspiciousContent,
  validateComplaintInput,
  validateStatusUpdate,
  ALLOWED_CATEGORIES,
};
