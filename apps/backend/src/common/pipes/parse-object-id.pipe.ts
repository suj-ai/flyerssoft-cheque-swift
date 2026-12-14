import { Injectable, type PipeTransform } from '@nestjs/common';
import { ErrorCode } from '@flyers/shared';
import { isValidObjectId } from 'mongoose';
import { AppException } from '../errors/app.exception';

/** Rejects malformed ObjectIds before they reach the database. */
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!isValidObjectId(value)) {
      throw new AppException(ErrorCode.INVALID_ID, {
        message: `"${value}" is not a valid id.`,
        details: [{ field: 'id', message: 'Must be a 24-character hex ObjectId.' }],
      });
    }
    return value;
  }
}
