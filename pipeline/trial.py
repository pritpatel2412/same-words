import json
import sqlite3
from contextlib import closing
from pathlib import Path
from typing import TypedDict

from pydantic import BaseModel, Field

from pipeline.config import DATA, write_atomic

TRIAL_DIR = DATA / "killtest"
REPORT_PATH = DATA / "killtest_report.json"


class Clip(BaseModel):
    id: str
    sentence: str
    speaker: str
    delivery: str
    wav: str = Field(pattern=r"^[a-f0-9]{64}\.wav$")


class Trial(BaseModel):
    model: str
    language: str
    deliveries: list[str]
    clips: dict[str, Clip]
    listeners: dict[str, list[str]]


class Accuracy(TypedDict):
    n: int
    correct: int
    accuracy: float | None


class Report(Accuracy):
    model: str
    listeners_expected: int
    listeners_completed: int
    labels_expected: int
    by_delivery: dict[str, Accuracy]
    decision: str
    retained_deliveries: list[str]


class TrialStore:
    def __init__(self, directory: Path = TRIAL_DIR, report_path: Path = REPORT_PATH) -> None:
        self.trial = Trial.model_validate_json((directory / "manifest.json").read_bytes())
        self.database = directory / "labels.db"
        self.report_path = report_path
        with closing(self.connect()) as connection, connection:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS labels (
                    listener TEXT NOT NULL,
                    clip_id TEXT NOT NULL,
                    label TEXT NOT NULL,
                    PRIMARY KEY (listener, clip_id)
                )
            """)

    def connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self.database, timeout=10)

    def listener_labels(self, listener: str) -> dict[str, str]:
        with closing(self.connect()) as connection:
            return self.read_labels(connection, listener)

    @staticmethod
    def read_labels(connection: sqlite3.Connection, listener: str) -> dict[str, str]:
        return dict(connection.execute(
            "SELECT clip_id, label FROM labels WHERE listener = ?", (listener,)
        ))

    def record(self, listener: str, clip_id: str, label: str) -> None:
        order = self.trial.listeners[listener]
        if clip_id not in order or label not in self.trial.deliveries:
            raise ValueError("Unknown clip or delivery label.")
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            labels = self.read_labels(connection, listener)
            if clip_id in labels:
                if labels[clip_id] != label:
                    raise ValueError("This clip already has a saved label.")
                return
            if clip_id != order[len(labels)]:
                raise ValueError("Label the current clip before advancing.")
            connection.execute("INSERT INTO labels VALUES (?, ?, ?)", (listener, clip_id, label))

    def save_report(self) -> Report:
        with closing(self.connect()) as connection, connection:
            connection.execute("BEGIN IMMEDIATE")
            report = summarize(self.trial, list(connection.execute("SELECT * FROM labels")))
            write_atomic(self.report_path, (json.dumps(report, indent=2) + "\n").encode("utf-8"))
            return report


def accuracy(n: int, correct: int) -> Accuracy:
    return {"n": n, "correct": correct, "accuracy": correct / n if n else None}


def summarize(trial: Trial, rows: list[tuple[str, str, str]]) -> Report:
    trials_by_listener = dict.fromkeys(trial.listeners, 0)
    counts = {delivery: [0, 0] for delivery in trial.deliveries}
    for listener, clip_id, label in rows:
        delivery = trial.clips[clip_id].delivery
        trials_by_listener[listener] += 1
        counts[delivery][0] += 1
        counts[delivery][1] += label == delivery

    overall = accuracy(len(rows), sum(correct for _, correct in counts.values()))
    by_delivery = {delivery: accuracy(*count) for delivery, count in counts.items()}
    completed = sum(trials_by_listener[listener] == len(order) for listener, order in trial.listeners.items())
    decision = "pending"
    retained: list[str] = []
    if completed == len(trial.listeners):
        if overall["correct"] / overall["n"] >= 0.60:
            decision = "continue"
            retained = trial.deliveries
        else:
            retained = [delivery for delivery, (n, correct) in counts.items() if n and correct / n >= 0.60]
            decision = "keep_separable" if len(retained) >= 3 else "replan"

    return {
        "model": trial.model,
        "listeners_expected": len(trial.listeners),
        "listeners_completed": completed,
        "labels_expected": sum(map(len, trial.listeners.values())),
        **overall,
        "by_delivery": by_delivery,
        "decision": decision,
        "retained_deliveries": retained,
    }
