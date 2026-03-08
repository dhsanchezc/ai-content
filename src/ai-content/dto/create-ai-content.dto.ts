import { AiContentStatus } from '../schemas/ai-content.schema';

export class CreateAiContentDto {
  caption: string;

  status: AiContentStatus;
}
