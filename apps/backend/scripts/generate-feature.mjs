#!/usr/bin/env node
// Scaffolds a backend feature with the standard layout and registers it.
//
//   pnpm --filter @flyers/backend gen:feature projects
//   pnpm --filter @flyers/backend gen:feature categories --singular category
//
// Creates src/features/<name>/{controllers,services,repositories,dto,types,__tests__,__seed__},
// a working CRUD slice on a `name` field, then registers the module in app.module.ts and the
// seeder in database/seed.ts. Nothing is overwritten: it stops if the feature folder exists.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src');

// ── Arguments ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const name = args.find((arg) => !arg.startsWith('--'));
const singularFlag = args.indexOf('--singular');
const fail = (message) => {
  console.error(`✖ ${message}`);
  process.exit(1);
};

if (!name || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
  fail('Usage: gen:feature <plural-kebab-name> [--singular <name>]   e.g. gen:feature projects');
}
const singular =
  singularFlag >= 0
    ? args[singularFlag + 1]
    : name.endsWith('ies')
      ? `${name.slice(0, -3)}y`
      : name.replace(/s$/, '');
if (!singular || singular === name)
  fail('Could not derive a singular name: pass --singular <name>.');

const pascal = (kebab) => kebab.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
const camel = (kebab) => pascal(kebab).replace(/^./, (c) => c.toLowerCase());
const N = { kebab: name, Pascal: pascal(name), camel: camel(name) };
const S = { kebab: singular, Pascal: pascal(singular), camel: camel(singular) };
const label = singular.replace(/-/g, ' ');
const Label = label.charAt(0).toUpperCase() + label.slice(1);
const Plural = name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, ' ');
const FIXTURES = `${N.kebab.toUpperCase().replace(/-/g, '_')}_FIXTURES`;

const root = join(SRC, 'features', N.kebab);
if (existsSync(root)) fail(`src/features/${N.kebab} already exists.`);

// ── Templates ────────────────────────────────────────────────────────────────
const files = {
  [`types/${S.kebab}.types.ts`]: `export interface ${S.Pascal} {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}
`,
  'types/index.ts': `export * from './${S.kebab}.types';
`,

  [`repositories/schemas/${S.kebab}.schema.ts`]: `import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

@Schema({ collection: '${N.kebab.replace(/-/g, '_')}', timestamps: true, versionKey: false })
export class ${S.Pascal}Model {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  createdAt: Date;
  updatedAt: Date;
}

export type ${S.Pascal}Document = HydratedDocument<${S.Pascal}Model>;
export const ${S.Pascal}Schema = SchemaFactory.createForClass(${S.Pascal}Model);
`,

  [`repositories/${N.kebab}.repository.ts`]: `import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { BaseRepository } from '../../../common/repositories/base.repository';
import type { ${S.Pascal} } from '../types/${S.kebab}.types';
import { ${S.Pascal}Model } from './schemas/${S.kebab}.schema';

/** All MongoDB access for ${N.kebab.replace(/-/g, ' ')}. Services depend on this, never on the Mongoose model. */
@Injectable()
export class ${N.Pascal}Repository extends BaseRepository<${S.Pascal}Model, ${S.Pascal}> {
  constructor(@InjectModel(${S.Pascal}Model.name) model: Model<${S.Pascal}Model>) {
    super(model);
  }

  protected toEntity(doc: Record<string, unknown>): ${S.Pascal} {
    return {
      id: String(doc._id),
      name: doc.name as string,
      createdAt: doc.createdAt as Date,
      updatedAt: doc.updatedAt as Date,
    };
  }
}
`,

  [`dto/create-${S.kebab}.dto.ts`]: `import { IsString, Length } from 'class-validator';

export class Create${S.Pascal}Dto {
  @IsString()
  @Length(2, 120)
  name: string;
}
`,
  [`dto/update-${S.kebab}.dto.ts`]: `import { PartialType } from '@nestjs/swagger';
import { Create${S.Pascal}Dto } from './create-${S.kebab}.dto';

export class Update${S.Pascal}Dto extends PartialType(Create${S.Pascal}Dto) {}
`,
  [`dto/${S.kebab}-response.dto.ts`]: `import type { ${S.Pascal} } from '../types/${S.kebab}.types';

/** Public shape of a ${label}. Controllers return this, never the entity or the document. */
export class ${S.Pascal}ResponseDto {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;

  static from(entity: ${S.Pascal}): ${S.Pascal}ResponseDto {
    return Object.assign(new ${S.Pascal}ResponseDto(), {
      id: entity.id,
      name: entity.name,
      createdAt: new Date(entity.createdAt).toISOString(),
      updatedAt: new Date(entity.updatedAt).toISOString(),
    });
  }
}
`,
  'dto/index.ts': `export * from './create-${S.kebab}.dto';
export * from './update-${S.kebab}.dto';
export * from './${S.kebab}-response.dto';
`,

  [`services/${N.kebab}.service.ts`]: `import { ErrorCode } from '@flyers/shared';
import { Injectable } from '@nestjs/common';
import type { PaginatedResult } from '../../../common/dto/paginated-result';
import type { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { AppException } from '../../../common/errors/app.exception';
import type { Create${S.Pascal}Dto } from '../dto/create-${S.kebab}.dto';
import type { Update${S.Pascal}Dto } from '../dto/update-${S.kebab}.dto';
import { ${N.Pascal}Repository } from '../repositories/${N.kebab}.repository';
import type { ${S.Pascal} } from '../types/${S.kebab}.types';

const notFound = () => new AppException(ErrorCode.NOT_FOUND, { message: '${Label} not found.' });

/** Business rules for ${N.kebab.replace(/-/g, ' ')}. Throws AppException; never touches HTTP. */
@Injectable()
export class ${N.Pascal}Service {
  constructor(private readonly ${N.camel}Repository: ${N.Pascal}Repository) {}

  list({ page, limit }: PaginationQueryDto): Promise<PaginatedResult<${S.Pascal}>> {
    return this.${N.camel}Repository.findPage({ page, limit });
  }

  async getById(id: string): Promise<${S.Pascal}> {
    const entity = await this.${N.camel}Repository.findById(id);
    if (!entity) throw notFound();
    return entity;
  }

  create(dto: Create${S.Pascal}Dto): Promise<${S.Pascal}> {
    return this.${N.camel}Repository.create(dto);
  }

  async update(id: string, dto: Update${S.Pascal}Dto): Promise<${S.Pascal}> {
    const entity = await this.${N.camel}Repository.updateById(id, dto);
    if (!entity) throw notFound();
    return entity;
  }

  async remove(id: string): Promise<void> {
    if (!(await this.${N.camel}Repository.deleteById(id))) throw notFound();
  }
}
`,

  [`controllers/${N.kebab}.controller.ts`]: `import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../../common/decorators/response-message.decorator';
import type { PaginatedResult } from '../../../common/dto/paginated-result';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { ParseObjectIdPipe } from '../../../common/pipes/parse-object-id.pipe';
import { Create${S.Pascal}Dto } from '../dto/create-${S.kebab}.dto';
import { ${S.Pascal}ResponseDto } from '../dto/${S.kebab}-response.dto';
import { Update${S.Pascal}Dto } from '../dto/update-${S.kebab}.dto';
import { ${N.Pascal}Service } from '../services/${N.kebab}.service';

/** HTTP only: parse input, call the service, map to response DTOs. */
@ApiTags('${N.Pascal}')
@ApiBearerAuth()
@Controller({ path: '${N.kebab}', version: '1' })
export class ${N.Pascal}Controller {
  constructor(private readonly ${N.camel}Service: ${N.Pascal}Service) {}

  @Get()
  @ResponseMessage('${Plural} fetched')
  async list(@Query() query: PaginationQueryDto): Promise<PaginatedResult<${S.Pascal}ResponseDto>> {
    return (await this.${N.camel}Service.list(query)).map(${S.Pascal}ResponseDto.from);
  }

  @Get(':id')
  @ResponseMessage('${Label} fetched')
  async getById(@Param('id', ParseObjectIdPipe) id: string): Promise<${S.Pascal}ResponseDto> {
    return ${S.Pascal}ResponseDto.from(await this.${N.camel}Service.getById(id));
  }

  @Post()
  @ResponseMessage('${Label} created')
  async create(@Body() dto: Create${S.Pascal}Dto): Promise<${S.Pascal}ResponseDto> {
    return ${S.Pascal}ResponseDto.from(await this.${N.camel}Service.create(dto));
  }

  @Patch(':id')
  @ResponseMessage('${Label} updated')
  async update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: Update${S.Pascal}Dto,
  ): Promise<${S.Pascal}ResponseDto> {
    return ${S.Pascal}ResponseDto.from(await this.${N.camel}Service.update(id, dto));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseObjectIdPipe) id: string): Promise<void> {
    await this.${N.camel}Service.remove(id);
  }
}
`,

  [`${N.kebab}.module.ts`]: `import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ${N.Pascal}Controller } from './controllers/${N.kebab}.controller';
import { ${N.Pascal}Repository } from './repositories/${N.kebab}.repository';
import { ${S.Pascal}Model, ${S.Pascal}Schema } from './repositories/schemas/${S.kebab}.schema';
import { ${N.Pascal}Service } from './services/${N.kebab}.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: ${S.Pascal}Model.name, schema: ${S.Pascal}Schema }])],
  controllers: [${N.Pascal}Controller],
  providers: [${N.Pascal}Service, ${N.Pascal}Repository],
  exports: [${N.Pascal}Service],
})
export class ${N.Pascal}Module {}
`,

  'index.ts': `// Public surface of the ${N.kebab} feature. Other features import from here, never from internals.
export * from './${N.kebab}.module';
export * from './services/${N.kebab}.service';
export * from './dto/${S.kebab}-response.dto';
export * from './types';
`,

  [`__seed__/${N.kebab}.fixtures.ts`]: `export const ${FIXTURES} = [
  { name: 'First ${label}' },
  { name: 'Second ${label}' },
  { name: 'Third ${label}' },
];
`,
  [`__seed__/${N.kebab}.seed.ts`]: `import type { Connection } from 'mongoose';
import type { Seeder } from '../../../database/seeder.types';
import { ${S.Pascal}Schema } from '../repositories/schemas/${S.kebab}.schema';
import { ${FIXTURES} } from './${N.kebab}.fixtures';

/** Idempotent: upserts by name, so running it twice never duplicates documents. */
export const ${N.camel}Seeder: Seeder = {
  name: '${N.kebab}',
  async run(connection: Connection, { fresh }) {
    const Model = connection.models.${S.Pascal}Model ?? connection.model('${S.Pascal}Model', ${S.Pascal}Schema);
    if (fresh) await Model.deleteMany({});

    let inserted = 0;
    for (const fixture of ${FIXTURES}) {
      const result = await Model.updateOne({ name: fixture.name }, { $setOnInsert: fixture }, { upsert: true });
      if (result.upsertedCount > 0) inserted += 1;
    }
    return \`\${inserted} inserted, \${${FIXTURES}.length - inserted} already present\`;
  },
};
`,

  [`__tests__/${N.kebab}.service.spec.ts`]: `import { ErrorCode } from '@flyers/shared';
import type { ${N.Pascal}Repository } from '../repositories/${N.kebab}.repository';
import { ${N.Pascal}Service } from '../services/${N.kebab}.service';
import type { ${S.Pascal} } from '../types/${S.kebab}.types';

const entity: ${S.Pascal} = {
  id: '665f1c2e8b3f4a0012345678',
  name: 'First ${label}',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('${N.Pascal}Service', () => {
  let repo: jest.Mocked<${N.Pascal}Repository>;
  let service: ${N.Pascal}Service;

  beforeEach(() => {
    repo = {
      findPage: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateById: jest.fn(),
      deleteById: jest.fn(),
    } as unknown as jest.Mocked<${N.Pascal}Repository>;
    service = new ${N.Pascal}Service(repo);
  });

  it('returns an existing ${label}', async () => {
    repo.findById.mockResolvedValue(entity);
    await expect(service.getById(entity.id)).resolves.toEqual(entity);
  });

  it('throws NOT_FOUND for a missing ${label}', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.getById(entity.id)).rejects.toMatchObject({
      response: { errorCode: ErrorCode.NOT_FOUND },
    });
  });

  it('throws NOT_FOUND when deleting a missing ${label}', async () => {
    repo.deleteById.mockResolvedValue(false);
    await expect(service.remove(entity.id)).rejects.toMatchObject({
      response: { errorCode: ErrorCode.NOT_FOUND },
    });
  });
});
`,
};

// ── Write files ──────────────────────────────────────────────────────────────
for (const [relative, content] of Object.entries(files)) {
  const target = join(root, relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  console.log(`  + src/features/${N.kebab}/${relative}`);
}

// ── Register module and seeder ───────────────────────────────────────────────
function insertAfterLast(file, pattern, line, label) {
  const path = join(SRC, file);
  const source = readFileSync(path, 'utf8');
  const matches = [...source.matchAll(pattern)];
  const last = matches.at(-1);
  if (!last) {
    console.warn(`  ! Could not register ${label} in ${file}: add it by hand.`);
    return source;
  }
  const end = last.index + last[0].length;
  const updated = `${source.slice(0, end)}\n${line}${source.slice(end)}`;
  writeFileSync(path, updated);
  return updated;
}

insertAfterLast(
  'app.module.ts',
  /^import \{ \w+Module \} from '\.\/features\/[\w-]+';$/gm,
  `import { ${N.Pascal}Module } from './features/${N.kebab}';`,
  'the module import',
);
insertAfterLast('app.module.ts', /^ {4}\w+Module,$/gm, `    ${N.Pascal}Module,`, 'the module');
insertAfterLast(
  'database/seed.ts',
  /^import \{ \w+Seeder \} from '\.\.\/features\/[\w-]+\/__seed__\/[\w-]+\.seed';$/gm,
  `import { ${N.camel}Seeder } from '../features/${N.kebab}/__seed__/${N.kebab}.seed';`,
  'the seeder import',
);
const seedPath = join(SRC, 'database/seed.ts');
const seedSource = readFileSync(seedPath, 'utf8');
const seeders = /const SEEDERS: Seeder\[\] = \[([^\]]*)\];/;
if (seeders.test(seedSource)) {
  writeFileSync(
    seedPath,
    seedSource.replace(
      seeders,
      (_, list) => `const SEEDERS: Seeder[] = [${list.trim()}, ${N.camel}Seeder];`,
    ),
  );
} else {
  console.warn('  ! Could not add the seeder to SEEDERS in database/seed.ts: add it by hand.');
}

try {
  const targets = [root, join(SRC, 'app.module.ts'), join(SRC, 'database/seed.ts')];
  execFileSync('pnpm', ['exec', 'prettier', '--write', '--log-level', 'warn', ...targets], {
    stdio: 'inherit',
  });
} catch {
  console.warn('  ! Prettier did not run: format the new files with `pnpm format`.');
}

console.log(`
✔ Feature "${N.kebab}" created and registered.
  Routes:  /api/v1/${N.kebab}   (JWT required; add @Roles or @Public as needed)
  Seed:    pnpm --filter @flyers/backend seed ${N.kebab}
  Next:    add feature error codes to packages/shared/src/errors if the generic ones do not fit.`);
