// useUpload (F9): where one upload stands, for its progress bar. The state is
// a useReducer, because four kinds of event move it and each move depends on
// where it stands (a choice made while a file is on its way changes nothing):
//
//   idle ──choose──▶ chosen ──progress──▶ uploading ──end ok──▶ done
//                                             └────────end fail──▶ failed ──choose──▶ chosen
//
// "choose" comes from the form (a file picked or removed); "progress" and
// "end" from models/api/http.js, which announces them on window as
// app:upload-progress and app:upload-end for each request with a FormData
// body. The view listens for the events, so it needn't import a model.
// Which files are chosen stays the presenter's; this holds only the phase and
// the percentage, which no presenter has.

import { useEffect, useReducer } from 'react';

export const IDLE = { phase: 'idle', percent: 0 };

const percentOf = (loaded, total, before) => (total ? Math.min(100, Math.floor((loaded / total) * 100)) : before);

export function uploadReducer(state, action) {
  switch (action.type) {
    case 'choose':
      if (state.phase === 'uploading') return state;
      return action.chosen ? { phase: 'chosen', percent: 0 } : IDLE;
    case 'progress':
      return { phase: 'uploading', percent: percentOf(action.loaded, action.total, state.percent) };
    case 'end':
      return action.ok ? { phase: 'done', percent: 100 } : { phase: 'failed', percent: state.percent };
    default:
      return state;
  }
}

/** The upload to `path` (as the API call names it): [state, dispatch]. */
export function useUpload(path) {
  const [state, dispatch] = useReducer(uploadReducer, IDLE);
  useEffect(() => {
    const progress = (e) => {
      if (e.detail.path === path) dispatch({ type: 'progress', loaded: e.detail.loaded, total: e.detail.total });
    };
    const end = (e) => {
      if (e.detail.path === path) dispatch({ type: 'end', ok: e.detail.ok });
    };
    window.addEventListener('app:upload-progress', progress);
    window.addEventListener('app:upload-end', end);
    return () => {
      window.removeEventListener('app:upload-progress', progress);
      window.removeEventListener('app:upload-end', end);
    };
  }, [path]);
  return [state, dispatch];
}
