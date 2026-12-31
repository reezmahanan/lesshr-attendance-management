import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RolePolicy } from '../auth/role.policy';
import { User, UserSchema } from '../users/user.schema';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]),
  ],
  controllers: [EmployeesController],
  providers: [EmployeesService, RolePolicy],
})
export class EmployeesModule {}
