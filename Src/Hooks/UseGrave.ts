/**
 * 1基の墓と、そのお参り回数・前回のお参りを読み込む
 * 画面が表に出たときと、データが変わったとき（DataVersionStore）に読み直す
 */

import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import type { Grave } from '../Domain/Grave';
import { getGraveService } from '../Data/AppData';
import type { VisitSummary } from '../Data/GraveRepository';
import { useCurrentGraveStore } from '../Store/CurrentGraveStore';
import { useDataVersionStore } from '../Store/DataVersionStore';

export type GraveState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'error'; message: string }
  | { status: 'ready'; grave: Grave; visit: VisitSummary };

export function useGrave(graveId: string): { state: GraveState; reload: () => void } {
  const [state, setState] = useState<GraveState>({ status: 'loading' });
  const version = useDataVersionStore(s => s.version);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick(t => t + 1), []);

  // 画面が表に出たら読み直し、サイドバーで「今表示している墓」として目立たせる
  const setCurrent = useCurrentGraveStore(s => s.setGraveId);
  useFocusEffect(
    useCallback(() => {
      reload();
      setCurrent(graveId);
    }, [reload, setCurrent, graveId]),
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const service = await getGraveService();
        const grave = await service.getGrave(graveId);
        if (!alive) {
          return;
        }
        if (!grave) {
          setState({ status: 'missing' });
          return;
        }
        const visit = await service.getVisitSummary(graveId);
        if (alive) {
          setState({ status: 'ready', grave, visit });
        }
      } catch (e) {
        if (alive) {
          setState({ status: 'error', message: e instanceof Error ? e.message : String(e) });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [graveId, version, tick]);

  return { state, reload };
}
