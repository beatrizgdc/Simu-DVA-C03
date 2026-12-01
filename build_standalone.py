#!/usr/bin/env python3
"""Build a self-contained simulator from the modular source files."""

from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent
INDEX_PATH = ROOT / "index.html"
STANDALONE_PATH = ROOT / "dva-c03-simulator-standalone.html"


def read_text(relative_path: str) -> str:
    return (ROOT / relative_path).read_text(encoding="utf-8")


html = read_text("index.html")

styles = read_text("assets/css/styles.css").strip()
html = html.replace(
    '<link rel="stylesheet" href="assets/css/styles.css" />',
    f"<style>\n{styles}\n</style>",
)

registry = read_text("assets/js/exam-registry.js").strip()
html = html.replace(
    '<script src="assets/js/exam-registry.js"></script>',
    f"<script>\n{registry}\n</script>",
)

for config_path in (
    "config/app.config.js",
    "config/certifications/aws-dva-c03.config.js",
):
    config_script = read_text(config_path).strip()
    html = html.replace(
        f'<script src="{config_path}"></script>',
        f"<script>\n{config_script}\n</script>",
    )

exam_scripts = []
for exam_path in sorted((ROOT / "data/certifications").rglob("*.js")):
    relative_path = exam_path.relative_to(ROOT).as_posix()
    exam_scripts.append(
        f'<!-- Embedded {relative_path} -->\n<script>\n'
        f"{exam_path.read_text(encoding='utf-8').strip()}\n</script>"
    )

html = re.sub(
    r'<script src="data/certifications/[^"]+\.js"></script>\s*',
    "",
    html,
)
html = html.replace(
    "<!-- Certification Question Bank Scripts -->",
    "\n".join(exam_scripts),
)

app = read_text("assets/js/app.js").strip()
html = html.replace(
    '<script src="assets/js/app.js"></script>',
    f"<script>\n{app}\n</script>",
)

STANDALONE_PATH.write_text(html, encoding="utf-8")
print(
    f"Built {STANDALONE_PATH.name} "
    f"({len(html):,} bytes) with {len(exam_scripts)} embedded exam(s)."
)
