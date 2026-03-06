import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Agent } from '@mastra/core/agent';
import { google } from '@ai-sdk/google';
import { GoogleGenAI } from '@google/genai';
import { CreateAiContentDto } from './dto/create-ai-content.dto';
import { UpdateAiContentDto } from './dto/update-ai-content.dto';
import { AiContent, AiContentDocument } from './schemas/ai-content.schema';

const captionAgent = new Agent({
  id: 'caption-agent',
  name: 'caption-agent',
  instructions:
    'You are a social media copywriter. Improve the caption. Return only the improved caption text.',
  model: google('gemini-2.5-flash'),
});

@Injectable()
export class AiContentService {
  private genAI?: GoogleGenAI;

  constructor(
    @InjectModel(AiContent.name)
    private readonly aiContentModel: Model<AiContentDocument>,
  ) {}

  private getGenAI() {
    if (!this.genAI) {
      this.genAI = new GoogleGenAI({
        apiKey:
          process.env.GOOGLE_GENERATIVE_AI_API_KEY ??
          process.env.GOOGLE_API_KEY ??
          '',
      });
    }
    return this.genAI;
  }

  async create(createAiContentDto: CreateAiContentDto) {
    const prompt = `Improve this caption for social media. Keep it short and friendly. Original: "${createAiContentDto.caption}"`;
    const result = await captionAgent.generateLegacy([
      { role: 'user', content: prompt },
    ]);
    const improvedCaption = result.text?.trim() || createAiContentDto.caption;

    const imagePrompt = `Create a low-resolution (VGA 640x480) social media image that matches this caption: "${improvedCaption}"`;
    const imageResponse = await this.getGenAI().models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: imagePrompt,
    });
    const parts = imageResponse.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((part) => part.inlineData);
    const imageBase64 = imagePart?.inlineData?.data;
    const imageMimeType = imagePart?.inlineData?.mimeType;

    return this.aiContentModel.create({
      ...createAiContentDto,
      caption: improvedCaption,
      imageBase64,
      imageMimeType,
    });
  }

  findAll() {
    return this.aiContentModel.find().exec();
  }

  findOne(id: string) {
    return this.aiContentModel.findById(id).exec();
  }

  update(id: string, updateAiContentDto: UpdateAiContentDto) {
    return this.aiContentModel.findByIdAndUpdate(id, updateAiContentDto, {
      new: true,
    }).exec();
  }

  remove(id: string) {
    return this.aiContentModel.findByIdAndDelete(id).exec();
  }
}
