import { Global, Module } from '@nestjs/common';
import { EnginePersistenceService } from './engine-persistence.service';

@Global()
@Module({
  providers: [EnginePersistenceService],
  exports: [EnginePersistenceService],
})
export class EnginePersistenceModule {}
