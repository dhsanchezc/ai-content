import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Agent } from '@mastra/core/agent';
import { google } from '@ai-sdk/google';
import { GoogleGenAI } from '@google/genai';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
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
  private readonly s3: S3Client;

  constructor(
    @InjectModel(AiContent.name)
    private readonly aiContentModel: Model<AiContentDocument>,
  ) {
    this.s3 = new S3Client({
      region: process.env.AWS_REGION,
    });
  }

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

  private getS3Bucket(): string {
    const bucket =
      process.env.S3_BUCKET_NAME ||
      process.env.S3_BUCKET ||
      process.env.AWS_S3_BUCKET;
    if (!bucket) {
      throw new Error(
        'S3 bucket is not configured. Set S3_BUCKET_NAME (or S3_BUCKET/AWS_S3_BUCKET).',
      );
    }
    return bucket;
  }

  private getImageExtension(mimeType?: string) {
    switch (mimeType) {
      case 'image/jpeg':
        return 'jpg';
      case 'image/png':
        return 'png';
      case 'image/webp':
        return 'webp';
      default:
        return 'bin';
    }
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

    let imageKey: string | undefined;
    let imageBucket: string | undefined;
    let imageRegion: string | undefined;

    if (imageBase64) {
      const bucket = this.getS3Bucket();
      const extension = this.getImageExtension(imageMimeType);
      const key = `ai-content/${Date.now()}-${randomUUID()}.${extension}`;
      const body = Buffer.from(imageBase64, 'base64');

      await this.s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: body,
          ContentType: imageMimeType || 'application/octet-stream',
        }),
      );

      imageKey = key;
      imageBucket = bucket;
      imageRegion = process.env.AWS_REGION;
    }

    return this.aiContentModel.create({
      ...createAiContentDto,
      caption: improvedCaption,
      imageKey,
      imageBucket,
      imageRegion,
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
