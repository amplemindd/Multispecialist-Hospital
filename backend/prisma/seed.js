const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL || 'admin@hospital.com';
  const password = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const password_hash = await bcrypt.hash(password, 12);

  const admin = await prisma.users.upsert({
    where: { email },
    update: {},
    create: {
      username: 'superadmin',   
      email,
      password_hash,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
      allowed_floor_ids: [],
    },
  });

  console.log('✅ SUPER_ADMIN ready:', admin.email);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });