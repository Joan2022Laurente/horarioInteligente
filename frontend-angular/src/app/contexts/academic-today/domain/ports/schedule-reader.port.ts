import { Observable } from 'rxjs';
import { TodaySnapshot } from '../entities/today-class.entity';

/** Puerto de lectura del horario. El adaptante oculta ScheduleService y su ACL. */
export interface ScheduleReaderPort {
  observe(): Observable<TodaySnapshot>;
  cached(): TodaySnapshot | null;
  load(): void;
  sync(): void;
}
