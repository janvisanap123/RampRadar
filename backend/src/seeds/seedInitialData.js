import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { env } from '../config/env.js';
import { College, SystemSetting, User } from '../models/index.js';
import { AI_DISCLAIMER, ROLES } from '../utils/constants.js';
import { logger } from '../utils/safeLogger.js';
import { hashPassword } from '../utils/security.js';

/**
 * Idempotent initial seed script.
 * IMPORTANT: Never invents fake verified Parul University building coordinates or pathways.
 * Only seeds the institutional record (marked unverified for map geometry), default settings,
 * and an optional Platform Admin if SEED_PLATFORM_ADMIN_PASSWORD is explicitly supplied in .env.
 */
async function seed() {
  await connectDatabase(env.mongoUri);

  let parul = await College.findOne({ code: 'PU-VAD' });
  if (!parul) {
    parul = await College.create({
      name: 'Parul University, Vadodara',
      code: 'PU-VAD',
      address: 'P.O. Limda, Ta. Waghodia',
      city: 'Vadodara',
      state: 'Gujarat',
      country: 'India',
      verificationStatus: 'approved',
      isPilotDataUnverified: true,
      notes:
        'Pilot institution shell. Verified building coordinates and pathway graph must be entered by authorized College Management.',
    });
    logger.info('Seeded pilot college record: Parul University, Vadodara (PU-VAD).');
  } else {
    logger.info('Parul University (PU-VAD) already exists — skipped.');
  }

  const defaults = [
    {
      key: 'upload_policy',
      value: { maxImageMb: 5, allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] },
      description: 'Global image upload size and MIME restrictions.',
    },
    {
      key: 'ai_policy',
      value: { allowedFamily: 'Google DeepMind Gemma 4 ONLY', disclaimer: AI_DISCLAIMER },
      description: 'Enforced AI model family restriction and user-facing disclaimer.',
    },
  ];
  for (const item of defaults) {
    await SystemSetting.updateOne({ key: item.key }, { $setOnInsert: item }, { upsert: true });
  }
  logger.info('Ensured default system_settings records exist.');

  const adminEmail = (process.env.SEED_PLATFORM_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = (process.env.SEED_PLATFORM_ADMIN_PASSWORD || '').trim();
  if (adminEmail && adminPassword.length >= 8) {
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      await User.create({
        fullName: process.env.SEED_PLATFORM_ADMIN_NAME || 'Platform Administrator',
        email: adminEmail,
        passwordHash: await hashPassword(adminPassword),
        role: ROLES.PLATFORM_ADMIN,
        collegeId: null,
        accountStatus: 'active',
        emailVerified: true,
      });
      logger.info(`Created Platform Admin account: ${adminEmail}`);
    } else {
      logger.info(`Platform Admin ${adminEmail} already exists — skipped.`);
    }
  } else {
    logger.warn(
      'Skipped Platform Admin seed (set SEED_PLATFORM_ADMIN_EMAIL and SEED_PLATFORM_ADMIN_PASSWORD >= 8 chars in backend/.env).',
    );
  }

  await disconnectDatabase();
}

seed().catch(async (err) => {
  logger.error('Seed failed', { error: err.message });
  await disconnectDatabase();
  process.exit(1);
});
