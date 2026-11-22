import { InjectionToken } from '@angular/core';
import { ScheduleRepositoryPort } from './domain/ports/schedule-repository.port';
import { ClassChatGateway } from './domain/ports/class-chat-gateway.port';
import { IdentityReaderPort } from './domain/ports/identity-reader.port';
import { SyllabusFactsReader } from './domain/ports/syllabus-facts-reader.port';
import { SyncGatePort } from './domain/ports/sync-gate.port';

export const SCHEDULE_REPOSITORY = new InjectionToken<ScheduleRepositoryPort>('schedule-management.ScheduleRepository');
export const SYNC_GATE_PORT = new InjectionToken<SyncGatePort>('schedule-management.SyncGate');
export const SCHEDULE_IDENTITY = new InjectionToken<IdentityReaderPort>('schedule-management.IdentityReader');
export const CLASS_CHAT_GATEWAY = new InjectionToken<ClassChatGateway>('schedule-management.ClassChatGateway');
export const SYLLABUS_FACTS_READER = new InjectionToken<SyllabusFactsReader>('schedule-management.SyllabusFactsReader');
