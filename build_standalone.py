#!/usr/bin/env python3
"""Merges index.html and all available exam_XX.js files into a single self-contained HTML file."""
import glob, re

with open("index.html", "r", encoding="utf-8") as f:
    html = f.read()

exam_scripts = []
for path in sorted(glob.glob("exam_*.js")):
    with open(path, "r", encoding="utf-8") as ef:
        exam_scripts.append(f"<!-- Embedded {path} -->\n<script>\n{ef.read()}\n</script>")

html_no_ext = re.sub(r'<script src="exam_\d+\.js"></script>\s*', '', html)
bundle_block = "\n".join(exam_scripts) + "\n"
standalone_html = html_no_ext.replace("<!-- Modular Exam Bank Scripts", bundle_block + "<!-- Modular Exam Bank Scripts")

with open("dva-c03-simulator-standalone.html", "w", encoding="utf-8") as out:
    out.write(standalone_html)

print(f"Built dva-c03-simulator-standalone.html ({len(standalone_html):,} bytes) with {len(exam_scripts)} embedded exam(s).")
