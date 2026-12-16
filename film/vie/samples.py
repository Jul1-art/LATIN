"""Prepare the small subset of VSCO 2 CE used for the score. CC0, Sam Gossner & Simon Dalzell."""

import hashlib
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

WORK = Path(__file__).resolve().parents[1] / "render" / "vie"
REV = "440300901dfe9275fd84e0b7763af1f8443ae62e"
RAW = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/" + REV + "/"
PACK = WORK / "vsco"
# Directory, name filter. The octave in the instruments' filenames uses C3 = middle C.
PATCHES = {
    "piano": ("Keys/Upright Nr1", "UR1_[CG][1-5]_pp_RR1"),
    "harp": ("Strings/Harp", "KSHarp_[A-G][2-5]_mf"),
    "cello": ("Strings/Cello Section/susvib", "susvib_.*[12]_v3_1"),
    "pulse": ("Strings/Cello Section/spic", "spic_.*[12]_v2_RR[12]"),
    "viola": ("Strings/Viola Section/susvib", "ViolaEns_susvib_.*[23]_v1_1"),
    "violin": ("Strings/Violin Section/susVib", "VlnEns_susVib_.*[34]_v2"),
    "short": ("Strings/Violin Section/Spic", "VlnEns_Spic_.*[34]_v2_rr[12]"),
    "horn": ("Brass/F Horn/sus", "MOHorn_sus_.*[123]_v2_1"),
    "bell": ("Percussion/Glock", "glock_medium_[CG][45]"),
    "bass": ("VSCO 1 Percussion/drums/bass", "bdrum_(ff_1|mp_1|muted_ff_1|muted_mp_2|roll_short_1)"),
    "deep": ("VSCO 1 Percussion/drums/other/ethnic/giant/mallet", "EthnicLargeMallet_hit_.*"),
    "metal": ("VSCO 1 Percussion/varMetal/Cymbals/susp", "susp_hit_softmall_(p|f|roll2_cresc)"),
    "snare": ("VSCO 1 Percussion/drums/snare/drum2", "(sfx_click|snare2_(f_1|click_1|rimshot_mf_1))"),
    "wood": ("VSCO 1 Percussion/varWood/log_drum", "slitdrum[03]_p_[12]"),
}


def download(item):
    patch, entry = item
    path = PACK / patch / Path(entry["path"]).name
    path.parent.mkdir(parents=True, exist_ok=True)

    def valid(b):
        return hashlib.sha1(b"blob %d\0" % len(b) + b).hexdigest() == entry["sha"]

    if path.exists() and valid(path.read_bytes()):
        return
    for trial in range(4):
        try:
            with urlopen(RAW + quote(entry["path"]), timeout=40) as res:
                blob = res.read()
            if not valid(blob):
                raise ValueError("Bad checksum")
            path.write_bytes(blob)
            return
        except OSError:
            if trial == 3:
                print("Failed:", entry["path"])
                raise
            time.sleep(2**trial)


if __name__ == "__main__":
    WORK.mkdir(exist_ok=True, parents=True)
    tree = WORK / "bank.json"
    if not tree.exists():
        with urlopen(
            "https://api.github.com/repos/sgossner/VSCO-2-CE/git/trees/" + REV + "?recursive=1"
        ) as res:
            tree.write_bytes(res.read())
    data = json.loads(tree.read_text(encoding="utf-8"))
    assert data["sha"] == REV
    selected = [
        (patch, item)
        for patch, (folder, regex) in PATCHES.items()
        for item in data["tree"]
        if re.fullmatch(re.escape(folder) + "/" + regex + r"\.wav", item["path"])
    ]
    print("VSCO 2 CE:", len(selected), "samples,", sum(e["size"] for _, e in selected) // 1000000, "MB")
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(download, selected))
    print("Verified", len(selected), "files")
