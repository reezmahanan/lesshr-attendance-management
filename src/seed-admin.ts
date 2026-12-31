import { Logger } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getModelToken } from '@nestjs/mongoose';
import { NestFactory } from '@nestjs/core';
import { isEmail } from 'class-validator';
import type { Model } from 'mongoose';
import { AppModule } from './app.module';
import { configureDnsFromEnvironment } from './configure-dns';
import { User, UserRole } from './users/user.schema';

const logger = new Logger('SeedAdmin');

async function seedAdmin(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (
    !email ||
    !isEmail(email) ||
    !password ||
    password.length < 16 ||
    password.length > 128
  ) {
    throw new Error(
      'Set a valid ADMIN_EMAIL and an ADMIN_PASSWORD between 16 and 128 characters in the local environment.',
    );
  }

  configureDnsFromEnvironment();
  const app = await NestFactory.createApplicationContext(AppModule);

  try {
    const users = app.get<Model<User>>(getModelToken(User.name));
    const existing = await users.findOne({ email }).exec();
    if (existing) {
      if (existing.role !== UserRole.Admin) {
        throw new Error(
          'ADMIN_EMAIL already belongs to a non-administrator account.',
        );
      }
      logger.log('An account already uses ADMIN_EMAIL; no changes were made.');
      return;
    }

    const passwordHasher = app.get(PasswordHasher);
    await users.create({
      email,
      passwordHash: await passwordHasher.hash(password),
      role: UserRole.Admin,
      fullName: process.env.ADMIN_NAME?.trim() || 'System Administrator',
      isActive: true,
      mustChangePassword: false,
    });

    logger.log('Initial administrator created.');
  } finally {
    await app.close();
  }
}

void seedAdmin().catch((error: unknown) => {
  logger.error(
    error instanceof Error ? error.message : 'Admin creation failed.',
  );
  process.exitCode = 1;
});
