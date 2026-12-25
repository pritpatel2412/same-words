import pytest

from pipeline.cases import assign_case
from pipeline.gate import gate_errors
from pipeline.languages import LANGUAGES, adapt, translate
from pipeline.paid import PaidCalls
from pipeline.schema import Draft

SCORES = {"neutral": .8, "happy": .1, "sad": .04, "afraid": .03, "angry": .03}
DRAFT = Draft(title="पार्क की बेंच", story="किसी ने दादा की टोपी उठा ली।", sentence="टोपी बेंच के नीचे रखी थी।")
SOURCE = assign_case(DRAFT, SCORES, 0, 100)


def test_language_variant_requires_native_script_and_keeps_witness_clue() -> None:
    line = "ટોપી બેન્ચની નીચે રાખી હતી."
    case = adapt(SOURCE, "gu-IN", line, SCORES, 14)
    assert case.sentence == line
    assert case.id != SOURCE.id and case.source_id == SOURCE.id
    assert case.lang == "gu-IN" and case.evidence == SOURCE.evidence
    assert gate_errors(case, [line] * 3) == []
    assert gate_errors(case, [line, line, SOURCE.sentence])[0].startswith("G2")
    assert case == adapt(SOURCE, "gu-IN", line, SCORES, 14)
    with pytest.raises(ValueError, match="script"):
        adapt(SOURCE, "ta-IN", line, SCORES, 14)
    with pytest.raises(ValueError, match="script"):
        adapt(SOURCE, "mr-IN", SOURCE.sentence, SCORES, 14)


def test_rotation_varies_culprit_and_speaker_across_languages() -> None:
    variants = [adapt(SOURCE, lang, chr(start + 21) * 6, SCORES, 19)
                for lang, (_, start) in LANGUAGES.items()]
    assert len({v.id for v in variants}) == len(variants)
    assert len({v.culprit for v in variants}) == 3
    assert len({person.speaker for v in variants for person in v.suspects if person.id == v.culprit}) == 3
    assert all(not gate_errors(v, [v.sentence] * 3) for v in variants)


def test_translation_caches_by_language_and_text(tmp_path) -> None:
    class Stub:
        def translate(self, **kwargs):
            assert kwargs["target_language_code"] == "ta-IN"
            assert kwargs["source_language_code"] == "hi-IN"
            assert kwargs["input"] == SOURCE.sentence
            return type("Result", (), {"translated_text": "  தொப்பி பெஞ்சின் கீழ் இருந்தது.  "})()

    calls = PaidCalls(tmp_path)
    calls.client = type("Client", (), {"text": Stub()})()
    line = translate(calls, SOURCE.sentence, "ta-IN")
    assert line == "தொப்பி பெஞ்சின் கீழ் இருந்தது."
    calls.client = None
    assert translate(calls, SOURCE.sentence, "ta-IN") == line
