import { audioEngine } from './audio';
import { useSession } from './sessionStore';
import { getInstrument } from '../core/music/instrument';
import { useSettings, type Settings } from './settingsStore';

/**
 * Wires the framework-agnostic engine to the stores. Called once at startup.
 * - mic NoteEvents → session
 * - detection settings + the instrument's pitch range → engine config
 * - training area or instrument change during a quiz → restart the quiz with the new pool
 */
export function initBridge(): () => void {
  const applyDetection = (s: Settings) => {
    const { minHz, maxHz, lowpassHz } = getInstrument(s.instrumentId);
    audioEngine.setConfig({ ...s.detection, minHz, maxHz, lowpassHz });
  };
  applyDetection(useSettings.getState());

  const unsubs = [
    audioEngine.notes.on((e) => useSession.getState().handleNote(e)),
    useSettings.subscribe((s, prev) => {
      const instrumentChanged = s.instrumentId !== prev.instrumentId;
      if (s.detection !== prev.detection || instrumentChanged) applyDetection(s);
      // A position from the old instrument may not exist on the new one.
      if (instrumentChanged) useSession.setState({ lastNote: null });
      const areaChanged = instrumentChanged || s.presetId !== prev.presetId || s.fretCount !== prev.fretCount;
      if (areaChanged && useSession.getState().mode === 'quiz') useSession.getState().startQuiz();
    }),
  ];
  return () => unsubs.forEach((u) => u());
}
