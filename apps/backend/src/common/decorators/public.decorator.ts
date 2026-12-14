import { SetMetadata } from '@nestjs/common';
import { IS_PUBLIC_KEY } from '../constants';

/** Opts a route or controller out of the global JWT guard. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
