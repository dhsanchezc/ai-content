import { AiContentStatus } from '../schemas/ai-content.schema';

export class CreateAiContentDto {
  caption: string;

  imageBase64?: string;
  imageMimeType?: string;

  status: AiContentStatus;
}
