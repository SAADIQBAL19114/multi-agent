const User = require('../../video/models/User');

const userCache = new Map();

const getUserSummary = async (userId) => {
  if (!userId) return 'unknown user';

  const key = userId.toString();
  if (userCache.has(key)) return userCache.get(key);

  try {
    const user = await User.findById(key).select('firstName lastName email').lean();
    const summary = user
      ? `${user.firstName} ${user.lastName} (${user.email})`
      : `userId=${key}`;
    userCache.set(key, summary);
    setTimeout(() => userCache.delete(key), 5 * 60 * 1000);
    return summary;
  } catch (_error) {
    return `userId=${key}`;
  }
};

const printBlock = (title, lines) => {
  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`[Communication Manager] ${title}`);
  lines.forEach((line) => console.log(`  ${line}`));
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
};

const logJobEvent = async (title, { userId, jobId, status, resultText, extra = {} }) => {
  const user = await getUserSummary(userId);
  const lines = [
    `User:   ${user}`,
    `Job:    ${jobId || '—'}`,
  ];

  if (status) lines.push(`Status: ${status}`);
  if (resultText) lines.push(`Result: ${resultText}`);

  Object.entries(extra).forEach(([key, value]) => {
    lines.push(`${key}: ${value}`);
  });

  printBlock(title, lines);
};

module.exports = {
  getUserSummary,
  logJobEvent,
  printBlock,
};
