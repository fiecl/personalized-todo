import { HttpEventType, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { tap } from 'rxjs';

import { AchievementNotifier } from './achievement.notifier';

/** After every successful write (POST/PUT/DELETE) look for newly unlocked achievements. */
export const achievementInterceptor: HttpInterceptorFn = (req, next) => {
  const injector = inject(Injector);
  const isWrite = req.method !== 'GET';
  const relevant = req.url.startsWith('/api/') && !req.url.startsWith('/api/achievements') && !req.url.startsWith('/api/auth');

  return next(req).pipe(
    tap((event) => {
      if (isWrite && relevant && event.type === HttpEventType.Response) {
        injector.get(AchievementNotifier).check();
      }
    }),
  );
};
