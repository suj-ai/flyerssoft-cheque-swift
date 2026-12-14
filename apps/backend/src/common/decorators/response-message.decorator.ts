import { SetMetadata } from '@nestjs/common';
import { RESPONSE_MESSAGE_KEY, SKIP_ENVELOPE_KEY } from '../constants';

/** Sets the `message` of the success envelope for this route. */
export const ResponseMessage = (message: string) => SetMetadata(RESPONSE_MESSAGE_KEY, message);

/** Sends the handler's return value as-is (files, streams, third-party webhooks). */
export const SkipEnvelope = () => SetMetadata(SKIP_ENVELOPE_KEY, true);
