import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';
import { USER_ROLES, USER_STATUSES, type UserRole, type UserStatus } from '../../types/user.types';

@Schema({ collection: 'users', timestamps: true, versionKey: false })
export class UserModel {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  /** Excluded from every query unless explicitly selected with `+passwordHash`. */
  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, enum: USER_ROLES, default: 'member', index: true })
  role: UserRole;

  @Prop({ type: String, enum: USER_STATUSES, default: 'active', index: true })
  status: UserStatus;

  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<UserModel>;
export const UserSchema = SchemaFactory.createForClass(UserModel);
