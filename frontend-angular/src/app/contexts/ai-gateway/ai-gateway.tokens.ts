import { InjectionToken } from '@angular/core';
import { AiGatewayPort } from './domain/ports/ai-gateway.port';
import { AiIdentityPort } from './domain/ports/identity.port';
import { PeriodReaderPort } from './domain/ports/period-reader.port';

export const AI_GATEWAY = new InjectionToken<AiGatewayPort>('ai-gateway.Gateway');
export const AI_IDENTITY = new InjectionToken<AiIdentityPort>('ai-gateway.Identity');
export const PERIOD_READER = new InjectionToken<PeriodReaderPort>('ai-gateway.PeriodReader');
