"""Publish an allowlisted subset of the sibling research repo. No full texts."""

import json
import shutil
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
library = root.parent / "open-pretrain"
records = json.loads((library / "manifest.json").read_text(encoding="utf-8"))
paper_notes = json.loads((library / "catalog" / "paper_notes.json").read_text(encoding="utf-8"))
papers = []
for record in records:
    aid = record["arxiv_id"]
    note = paper_notes[aid]
    item = {
        k: record[k]
        for k in (
            "arxiv_id",
            "title",
            "authors",
            "abstract",
            "published",
            "short_label",
        )
    }
    item["tldr"] = note["tldr"].strip()
    item["why_it_matters"] = note["why"].strip() or record["why_it_matters"].strip()
    assert item["tldr"] and item["why_it_matters"], f"Missing tldr/why for {aid}"
    item["topic"] = int(record["category"][:2]) - 1
    assert 0 <= item["topic"] < 9
    papers.append(item)
assert len({p["arxiv_id"] for p in papers}) == len(papers)
(root / "papers.json").write_text(
    json.dumps(papers, ensure_ascii=False, indent=1) + "\n"
)
for name in ("abstracts.txt", "abstracts.jsonl"):
    shutil.copyfile(library / "corpus" / name, root / name)
shutil.copyfile(library / "assets" / "open-pretrain.svg", root / "assets" / "mark.svg")

runs_dir = library / "runs"
if runs_dir.is_dir():
    dragon_data = root / "data" / "dragon"
    dragon_data.mkdir(parents=True, exist_ok=True)
    for json_path in sorted(runs_dir.glob("*.json")):
        shutil.copyfile(json_path, dragon_data / json_path.name)

subprocess.run([sys.executable, str(root / "scripts/build_plates.py")], check=True)
subprocess.run([sys.executable, str(root / "scripts/build_series.py")], check=True)
subprocess.run([sys.executable, str(root / "scripts/build_chinchilla.py")], check=True)
subprocess.run([sys.executable, str(root / "scripts/build_timeline.py")], check=True)
