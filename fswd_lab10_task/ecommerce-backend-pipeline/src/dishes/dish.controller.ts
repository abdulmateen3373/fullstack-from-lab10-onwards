import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { DishService } from './dish.service';
import { DishQueryDto } from './dto/dish-query.dto';
import { RequestGuard } from '../common/request.guard';

@Controller('dishes')
@UseGuards(RequestGuard)
export class DishController {
  constructor(private readonly dishService: DishService) {}

  @Get()
  async findAll(@Query() query: DishQueryDto) {
    return { success: true, data: await this.dishService.findAll(query.category) };
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return { success: true, data: await this.dishService.findOne(id) };
  }
}
