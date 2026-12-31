import { Bootstrap, Injectable } from '../config/bootstrap';
import { ApiResponse, BaseService } from './base.service';
import { AppService } from './app.service';
import { GeminiService } from './ai/gemini.service';

import { HandPhotoReading, handPhotoQuestions, readHandPhotoAnswers } from '../../model/hand-photo.model';
import { authid } from '../../model/id.model';

const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BASE64_LENGTH = 5 * 1024 * 1024; // Lambda rejects requests over 6MB
const TIMEOUT = 10000; // readings take 1-4 seconds; two tries must fit in API Gateway's 29 second limit

@Injectable()
@Bootstrap()
export class HandPhotoService extends BaseService {
    constructor(protected appService: AppService, private geminiService: GeminiService) {
        super(appService);
    }

    /** Counts the tiles in a photo of a hand. The photo is only passed on to be read: it is never stored or logged. */
    async read(data: any, mimeType: any, userId: authid): Promise<ApiResponse<HandPhotoReading>> {
        if (typeof data !== 'string' || !MIME_TYPES.includes(mimeType) || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
            return new ApiResponse(false, null, 'That file is not a photo we can read');
        }
        if (data.length > MAX_BASE64_LENGTH) {
            return new ApiResponse(false, null, 'That photo is too large');
        }

        const ask = () => this.geminiService.getDecision([{ type: 'image', data, mime_type: mimeType, resolution: 'ultra_high' }], handPhotoQuestions(), { timeout: TIMEOUT }, userId);
        let result = await ask();
        if (!result.success) {
            result = await ask();
        }
        if (!result.success) {
            console.error('hand photo reading failed', result.data?.error?.code);
            return new ApiResponse(false, null, 'We couldn\'t read that photo right now, please try again');
        }

        const reading = readHandPhotoAnswers(result.data.answers);
        return reading ? new ApiResponse(true, reading) : new ApiResponse(false, null, 'We couldn\'t see any tiles in that photo');
    }
}
