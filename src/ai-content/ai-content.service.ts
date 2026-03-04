import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateAiContentDto } from './dto/create-ai-content.dto';
import { UpdateAiContentDto } from './dto/update-ai-content.dto';
import { AiContent, AiContentDocument } from './schemas/ai-content.schema';

@Injectable()
export class AiContentService {
  constructor(
    @InjectModel(AiContent.name)
    private readonly aiContentModel: Model<AiContentDocument>,
  ) {}

  create(createAiContentDto: CreateAiContentDto) {
    return this.aiContentModel.create(createAiContentDto);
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
