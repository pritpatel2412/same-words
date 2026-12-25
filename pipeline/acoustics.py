import librosa
import numpy as np


def describe(samples: np.ndarray, rate: int) -> dict[str, float | None]:
    rms = librosa.feature.rms(y=samples)[0]
    rms_db = 20 * np.log10(max(float(np.sqrt(np.mean(samples**2))), 1e-8))
    pitch, _, _ = librosa.pyin(samples, fmin=librosa.note_to_hz("C2"), fmax=librosa.note_to_hz("C6"), sr=rate)
    voiced = pitch[np.isfinite(pitch)]
    return {
        "duration_s": round(len(samples) / rate, 3),
        "rms_db": round(float(rms_db), 2),
        "pause_ratio": round(float(np.mean(rms < 0.02 * np.max(rms))), 3),
        "pitch_median_hz": round(float(np.median(voiced)), 2) if voiced.size else None,
        "pitch_range_semitones": round(float(12 * np.log2(np.max(voiced) / np.min(voiced))), 2) if voiced.size else None,
    }
