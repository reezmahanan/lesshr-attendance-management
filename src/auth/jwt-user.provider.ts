import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
} from '@nestjs/authentication';
import type { JwtClaims } from '@nestjs/authentication';
import { Types } from 'mongoose';
import type { Model } from 'mongoose';
import { User } from '../users/user.schema';
import { toUserResponse } from '../users/user-response';
import { AuthenticatedUser } from './auth.types';

@Injectable()
export class JwtUserProvider extends JwtBearerProvider<AuthenticatedUser> {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this, { order: 1 });
  }

  protected async validate(
    claims: JwtClaims,
  ): Promise<AuthenticatedUser | null> {
    if (!claims.sub || !Types.ObjectId.isValid(claims.sub)) {
      return null;
    }

    const user = await this.users.findById(claims.sub).exec();
    if (!user || !user.isActive) {
      return null;
    }

    return toUserResponse(user);
  }
}
