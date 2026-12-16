"""Single edit decision list for the master, the phone cut and the web player."""

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PUBLIC = ROOT / "public"
RUSHES = HERE.parent / "sources"
WORK = HERE.parent / "render" / "vie"
WORK.mkdir(exist_ok=True, parents=True)
FPS = 60
LENGTH = 127
# Index in the original film's list of texts, independent of the new cut.
QUOTES = json.loads((HERE.parent / "chapters.json").read_text(encoding="utf8"))["chapters"]
SCENES = [
    (0, "question", "Ouverture"),
    (6, "rome", 0),
    (11, "dice", 2),
    (17, "moon", 3),
    (23, "caesar", 1),
    (29, "saturn", 4),
    (35, "sun", 5),
    (41, "maze", 7),
    (49, "eclipse", 9),
    (56, "nebula", 8),
    (62, "flower", 10),
    (68, "swim", 6),
    (74, "asics", "ASICS"),
    (81, "road", "Audi"),
    (86, "pen", "Et cetera"),
    (91, "chat", "A priori"),
    (96, "question2", "Et demain ?"),
    (99, "ocean", 11),
    (106, "stars", 12),
    (116, "reply", "Une langue vivante"),
    (121, "earth", "Le latin. Pour la vie."),
]
SOURCES = {
    "rome": "rome.jpg",
    "dice": "rolling-dice-pexels.mp4",
    "moon": "apollo-bootprint.jpg",
    "caesar": "caesar-camuccini.jpg",
    "saturn": "saturn-cassini.jpg",
    "sun": "solar-flare-304-nasa-stamped.webm",
    "maze": "maze.svg",
    "eclipse": "eclipse-totality-2017.jpg",
    "nebula": "southern-ring-webb-esa.jpg",
    "flower": "flower.mp4",
    "swim": "incognito-swimming.mp4",
    "road": "incognito-road.mp4",
    "pen": "incognito-notebook.mp4",
    "chat": "incognito-chat.mp4",
    "ocean": "waves.mp4",
    "stars": "eso-yepun-4k.mp4",
    "earth": "earth-blue.jpg",
}


def chapters():
    result = []
    for i, (start, name, entry) in enumerate(SCENES):
        end = SCENES[i + 1][0] if i + 1 < len(SCENES) else LENGTH
        text = QUOTES[entry] if isinstance(entry, int) else {"latin": entry, "translation": "", "author": ""}
        result.append(dict(**{k: text[k] for k in ("latin", "translation", "author")}, start=start, end=end))
    return {"title": "Le latin. Pour la vie.", "duration": LENGTH, "chapters": result, "captions": None}


if __name__ == "__main__":
    (WORK / "chapters.json").write_text(
        json.dumps(chapters(), ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )
