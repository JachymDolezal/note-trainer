import { useCallback, useEffect, useState } from 'react';
import { listInputDevices } from '../core/audio/AudioInput';
import { audioEngine, useEngineStatus, useLiveFrame } from '../state/audio';
import { useSettings } from '../state/settingsStore';
import { useTrainingContext } from '../state/trainingContext';
import { CentsNeedle, LevelMeter } from '../ui/LevelMeter';
import { NoteName } from '../ui/NoteName';

/** Start/stop listening, pick the input device, and see live level + tuner. */
export function MicPanel() {
  const { status, error, deviceLabel } = useEngineStatus();
  const deviceId = useSettings((s) => s.inputDeviceId);
  const update = useSettings((s) => s.update);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  const refreshDevices = useCallback(() => {
    listInputDevices().then(setDevices, () => setDevices([]));
  }, []);

  useEffect(() => {
    refreshDevices();
    navigator.mediaDevices?.addEventListener?.('devicechange', refreshDevices);
    return () => navigator.mediaDevices?.removeEventListener?.('devicechange', refreshDevices);
  }, [refreshDevices]);

  // Device labels are only visible after permission is granted.
  useEffect(() => {
    if (status === 'listening') refreshDevices();
  }, [status, refreshDevices]);

  const listening = status === 'listening' || status === 'starting';

  const onDeviceChange = (id: string) => {
    const value = id || null;
    update({ inputDeviceId: value });
    if (listening) void audioEngine.start(value);
  };

  return (
    <section className="card mic">
      <div className="mic__row">
        <button
          className={`btn ${listening ? 'btn--danger' : 'btn--primary'}`}
          onClick={() => (listening ? audioEngine.stop() : void audioEngine.start(deviceId))}
        >
          {status === 'starting' ? 'Starting…' : listening ? '■ Stop listening' : '🎙 Start listening'}
        </button>
        <select
          className="select"
          value={deviceId ?? ''}
          onChange={(e) => onDeviceChange(e.target.value)}
          aria-label="Input device"
        >
          <option value="">Default input</option>
          {devices
            .filter((d) => d.deviceId && d.deviceId !== 'default')
            .map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || `Input ${i + 1}`}
              </option>
            ))}
        </select>
      </div>
      {status === 'error' && <p className="error">{error}</p>}
      {status === 'listening' && deviceLabel && <p className="muted small">Listening on: {deviceLabel}</p>}
      {status === 'listening' ? <LiveReadout /> : <p className="muted small">Or click the fretboard to play notes.</p>}
    </section>
  );
}

/** Re-renders every frame, so it's isolated in its own component. */
function LiveReadout() {
  const frame = useLiveFrame();
  const gateDb = useSettings((s) => s.detection.gateDb);
  const { speller } = useTrainingContext();
  const mf = frame?.midiFloat ?? null;
  const nearest = mf === null ? null : Math.round(mf);
  const cents = mf === null || nearest === null ? null : (mf - nearest) * 100;
  return (
    <div className="live">
      <div className="live__note">
        <NoteName spelling={nearest === null ? null : speller(nearest)} size="md" />
        <span className="muted small">{frame?.hz && mf !== null ? `${frame.hz.toFixed(1)} Hz` : ''}</span>
        {frame?.suppressed && <span className="badge">playing sound…</span>}
      </div>
      <CentsNeedle cents={cents} />
      <LevelMeter db={frame?.db ?? null} gateDb={gateDb} />
    </div>
  );
}
