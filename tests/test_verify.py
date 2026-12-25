from pathlib import Path

import numpy as np
import pytest
import soundfile as sf

from pipeline.verify import read_audio, word_error_rate


def test_wer_preserves_devanagari_marks_and_ignores_cues() -> None:
    assert word_error_rate("फ़ाइल यहाँ रखी थी।", "<sad>फ़ाइल यहाँ, रखी थी [SIGH]") == 0
    assert word_error_rate("फ़ाइल यहाँ रखी थी।", "फ़ाइल यहाँ थी।") == 0.25
    assert word_error_rate("फ़ाइल यहाँ।", "फ़ाइल वहीं।") == 0.5
    assert word_error_rate("फ़ाइल यहाँ।", "") == 1


@pytest.mark.parametrize(("samples", "reason"), [
    (np.zeros(16000), "silent"),
    (np.ones(16000), "clipped"),
    (np.ones(8000) / 2, "duration"),
])
def test_audio_quality_rejects_invalid_clips(tmp_path: Path, samples: np.ndarray, reason: str) -> None:
    wav = tmp_path / "fixture.wav"
    sf.write(wav, samples, 16000)
    with pytest.raises(ValueError, match=reason):
        read_audio(wav)
