import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { Model } from 'mongoose';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { User } from '../users/user.schema';
import { toUserResponse } from '../users/user-response';
import type { AuthenticatedUser } from './auth.types';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.users
      .findOne({ email: dto.email.trim().toLowerCase() })
      .select('+passwordHash')
      .exec();
    const passwordIsValid = await this.passwordHasher.verify(
      dto.password,
      user?.passwordHash,
    );

    if (!user || !user.isActive || !passwordIsValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.tokens.issue(user.id, { method: 'password' });
    return {
      ...tokens,
      tokenType: 'Bearer',
      user: toUserResponse(user),
    };
  }

  async changePassword(
    currentUser: AuthenticatedUser,
    dto: ChangePasswordDto,
  ) {
    const user = await this.users
      .findById(currentUser.id)
      .select('+passwordHash')
      .exec();

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    const currentPasswordIsValid = await this.passwordHasher.verify(
      dto.currentPassword,
      user.passwordHash,
    );
    if (!currentPasswordIsValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    if (await this.passwordHasher.verify(dto.newPassword, user.passwordHash)) {
      throw new BadRequestException(
        'New password must be different from the current password',
      );
    }

    const passwordHash = await this.passwordHasher.hash(dto.newPassword);
    const result = await this.users
      .updateOne(
        { _id: user._id, passwordHash: user.passwordHash },
        { $set: { passwordHash, mustChangePassword: false } },
      )
      .exec();

    if (result.modifiedCount !== 1) {
      throw new ConflictException(
        'Password changed by another request; sign in again',
      );
    }

    return { message: 'Password changed successfully' };
  }

  currentUser(user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
