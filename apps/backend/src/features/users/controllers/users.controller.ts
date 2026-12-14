import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import type { PaginatedResult } from '../../../common/dto/paginated-result';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { CreateUserDto } from '../dto/create-user.dto';
import { ListUsersQueryDto } from '../dto/list-users-query.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { UsersService } from '../services/users.service';

/** HTTP only: parse input, call the service, map to response DTOs. No business logic here. */
@ApiTags('Users')
@ApiBearerAuth()
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ResponseMessage('Users fetched')
  async list(@Query() query: ListUsersQueryDto): Promise<PaginatedResult<UserResponseDto>> {
    const page = await this.usersService.list(query);
    return page.map(UserResponseDto.from);
  }

  @Get(':id')
  @ResponseMessage('User fetched')
  async getById(@Param('id', ParseObjectIdPipe) id: string): Promise<UserResponseDto> {
    return UserResponseDto.from(await this.usersService.getById(id));
  }

  @Post()
  @Roles('admin')
  @ResponseMessage('User created')
  async create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    return UserResponseDto.from(await this.usersService.create(dto));
  }

  @Patch(':id')
  @Roles('admin')
  @ResponseMessage('User updated')
  async update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return UserResponseDto.from(await this.usersService.update(id, dto));
  }

  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('User deleted')
  async remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @CurrentUser('id') actorId: string,
  ): Promise<{ id: string }> {
    await this.usersService.remove(id, actorId);
    return { id };
  }
}
