import { Provider } from '@angular/core';
import { KERNEL_PROVIDERS } from '../../kernel/index';
import { HttpScheduleRepository } from './infrastructure/http/schedule-repository.adapter';
import { HttpClassChatGateway } from './infrastructure/http/class-chat-gateway.adapter';
import { CachedSyllabusFactsReader } from './infrastructure/http/cached-syllabus-facts-reader.adapter';
import { LegacyIdentityReader } from './infrastructure/http/legacy-identity-reader.adapter';
import { SyncGateStorage } from './infrastructure/storage/sync-gate.storage';
import { ScheduleSyncGate } from './application/services/schedule-sync-gate.service';
import { ScheduleStore } from './application/stores/schedule.store';
import { ScheduleFacade } from './application/facades/schedule.facade';
import { ClassDetailFacade } from './application/facades/class-detail.facade';
import { ClassDetailStore } from './application/stores/class-detail.store';
import { CLASS_CHAT_GATEWAY, SCHEDULE_IDENTITY, SCHEDULE_REPOSITORY, SYLLABUS_FACTS_READER, SYNC_GATE_PORT } from './schedule-management.tokens';

/** Composition root del contexto schedule-management. */
export const SCHEDULE_MANAGEMENT_PROVIDERS: Provider[] = [
  ...KERNEL_PROVIDERS,
  { provide: SCHEDULE_REPOSITORY, useClass: HttpScheduleRepository },
  { provide: SYNC_GATE_PORT, useClass: SyncGateStorage },
  { provide: SCHEDULE_IDENTITY, useClass: LegacyIdentityReader },
  { provide: CLASS_CHAT_GATEWAY, useClass: HttpClassChatGateway },
  { provide: SYLLABUS_FACTS_READER, useClass: CachedSyllabusFactsReader },
  ClassDetailStore,
  ClassDetailFacade,
  ScheduleSyncGate,
  ScheduleStore,
  ScheduleFacade,
];
