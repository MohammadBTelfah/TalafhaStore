// Promote an existing user to admin:  node scripts/makeAdmin.js user@example.com
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  const email = (process.argv[2] || '').trim().toLowerCase();
  if (!email) { console.error('Usage: node scripts/makeAdmin.js <email>'); process.exit(1); }
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOneAndUpdate({ email }, { role: 'admin', verified: true }, { new: true });
  console.log(user ? `✅ ${user.email} is now admin` : `❌ No user with email ${email}`);
  await mongoose.disconnect();
})().catch(err => { console.error(err.message); process.exit(1); });
