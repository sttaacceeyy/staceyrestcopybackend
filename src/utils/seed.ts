import { PrismaClient } from '@prisma/client';
import { hashPassword } from './hash';

const prisma = new PrismaClient();

async function main() {
  try {
    // Clear existing data
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();

    const defaultPassword = await hashPassword('password123');
    const adminPassword = await hashPassword('admin123');
    const hqPassword = await hashPassword('hq123');

    // Create 3 branches
    const branches = await Promise.all([
      prisma.branch.create({
        data: { name: 'Branch 1', location: 'Downtown' },
      }),
      prisma.branch.create({
        data: { name: 'Branch 2', location: 'Midtown' },
      }),
      prisma.branch.create({
        data: { name: 'Branch 3', location: 'Uptown' },
      }),
    ]);

    // Create admin and HQ manager (no branch) with their specific passwords
    await prisma.user.create({
      data: {
        username: 'admin',
        password: adminPassword,
        role: 'ADMIN',
      },
    });

    await prisma.user.create({
      data: {
        username: 'hqmanager',
        password: hqPassword,
        role: 'HQMANAGER',
      },
    });

    // Create staff for each branch with default password
    for (const branch of branches) {
      await prisma.user.create({
        data: {
          username: `chef_branch_${branch.id}`,
          password: defaultPassword,
          role: 'CHEF',
          branchId: branch.id,
        },
      });

      await prisma.user.create({
        data: {
          username: `manager_branch_${branch.id}`,
          password: defaultPassword,
          role: 'MANAGER',
          branchId: branch.id,
        },
      });

      await prisma.user.create({
        data: {
          username: `cashier_branch_${branch.id}`,
          password: defaultPassword,
          role: 'CASHIER',
          branchId: branch.id,
        },
      });
    }

    console.log('✅ Database seeded with 3 branches and staff');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
