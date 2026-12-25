from random import Random

from pipeline.schema import EMOTIONS, SUSPECTS, Case, Delivery, Draft, Suspect

SPEAKERS = ("roopa_hi_conversational", "mohit_hi_conversational", "simran_hi_conversation")
EVIDENCE: dict[Delivery, str] = {
    "neutral": "गवाह ने बताया कि ज़िम्मेदार व्यक्ति ने बिल्कुल सपाट और सहज आवाज़ में जवाब दिया।",
    "happy": "गवाह ने बताया कि ज़िम्मेदार व्यक्ति की आवाज़ में खुशी साफ़ सुनाई दी।",
    "sad": "गवाह ने बताया कि ज़िम्मेदार व्यक्ति ने उदास आवाज़ में जवाब दिया।",
    "afraid": "गवाह ने बताया कि जवाब देते समय ज़िम्मेदार व्यक्ति की आवाज़ डर से काँप रही थी।",
    "angry": "गवाह ने बताया कि ज़िम्मेदार व्यक्ति ने गुस्से में जवाब दिया।",
}


def assign_case(draft: Draft, prism: dict[Delivery, float], index: int, seed: int) -> Case:
    rng = Random(seed)
    speaker_order = rng.sample(SPEAKERS, len(SPEAKERS))
    delivery_order = rng.sample(EMOTIONS, len(EMOTIONS))
    culprit_slot = (index + rng.randrange(len(SUSPECTS))) % len(SUSPECTS)
    suspects = tuple(
        Suspect(
            id=suspect,
            speaker=speaker_order[(index + slot) % len(SPEAKERS)],
            delivery=delivery_order[(index * len(SUSPECTS) + slot) % len(EMOTIONS)],
        )
        for slot, suspect in enumerate(SUSPECTS)
    )
    culprit = suspects[culprit_slot]
    return Case(
        **draft.model_dump(),
        id=f"c{index + 1:02}",
        evidence=EVIDENCE[culprit.delivery],
        target_delivery=culprit.delivery,
        suspects=suspects,
        culprit=culprit.id,
        prism=prism,
    )
