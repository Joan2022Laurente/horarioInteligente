import { Provider } from '@angular/core';
import { HttpAiGateway } from './infrastructure/http/http-ai-gateway.adapter';
import { AuthIdentityAdapter } from './infrastructure/http/auth-identity.adapter';
import { SchedulePeriodReader } from './infrastructure/http/schedule-period-reader.adapter';
import { AiStore } from './application/stores/ai.store';
import { AiFacade } from './application/facades/ai.facade';
import { AI_GATEWAY, AI_IDENTITY, PERIOD_READER } from './ai-gateway.tokens';

export const AI_GATEWAY_PROVIDERS: Provider[] = [
  { provide: AI_GATEWAY, useClass: HttpAiGateway },
  { provide: AI_IDENTITY, useClass: AuthIdentityAdapter },
  { provide: PERIOD_READER, useClass: SchedulePeriodReader },
  AiStore,
  AiFacade,
];
