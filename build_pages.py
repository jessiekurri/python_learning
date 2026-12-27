"""Export Jessie's Shop for GitHub Pages into a new directory."""
import re
import shutil
import sys
from pathlib import Path

from test import app, menu


def export(destination):
    destination.mkdir(parents=True)
    static = Path(app.static_folder)
    pages = {"/": "index.html", "/cat-food": "cat-food.html", "/games": "games.html"}
    pages.update({f"/item/{slug}": f"{slug}.html" for slug in menu})
    client = app.test_client()
    for route, filename in pages.items():
        response = client.get(route)
        assert response.status_code == 200
        html = response.get_data(as_text=True)
        for path, target in pages.items():
            html = html.replace(f'href="{path}"', f'href="{target}"')
        html = html.replace('"/static/', '"static/')
        if route.startswith("/item/"):
            html = html.replace('</main>', '</main>\n<script defer src="static/pages-calculator.js"></script>')
        (destination / filename).write_text(html, encoding="utf-8")

    shutil.copytree(static, destination / "static", ignore=shutil.ignore_patterns(".*"))
    (destination / ".nojekyll").touch()
    for page in destination.glob("*.html"):
        for link in re.findall(r'(?:src|href)="([^"]+)"', page.read_text(encoding="utf-8")):
            assert not link.startswith("/") and (destination / link).is_file(), link


if __name__ == "__main__":
    export(Path(sys.argv[1]))
