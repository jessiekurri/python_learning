"""Export Mimi’s Shop for GitHub Pages into a new directory."""
from hashlib import sha256
import re
import shutil
import sys
from pathlib import Path

from test import app, menu


def export(destination):
    destination.mkdir(parents=True)
    static = Path(app.static_folder)
    versions = {p.name: sha256(p.read_bytes()).hexdigest()[:12] for p in static.glob("*.js")}
    pages = {"/desktop": "desktop.html", "/van": "van.html", "/": "index.html", "/shop": "shop.html", "/cat-food": "cat-food.html", "/games": "games.html"}
    pages.update({f"/item/{slug}": f"{slug}.html" for slug in menu})
    client = app.test_client()
    for route, filename in pages.items():
        response = client.get(route)
        assert response.status_code == 200
        html = response.get_data(as_text=True)
        for path, target in pages.items():
            html = html.replace(f'href="{path}"', f'href="{target}"')
        html = html.replace('"/static/', '"static/')
        html = html.replace('href="/van#', 'href="van.html#')
        for name, version in versions.items():
            html = html.replace(f'"static/{name}"', f'"static/{name}?v={version}"')
        (destination / filename).write_text(html, encoding="utf-8")

    # The camper embeds its economy and save loader in the HTML itself.
    version = sha256((destination / "van.html").read_bytes()).hexdigest()[:12]
    start = destination / "index.html"
    start.write_text(start.read_text(encoding="utf-8").replace(
        'href="van.html', f'href="van.html?v={version}'
    ), encoding="utf-8")

    shutil.copytree(static, destination / "static", ignore=shutil.ignore_patterns(".*"))
    (destination / ".nojekyll").touch()
    for page in destination.glob("*.html"):
        for link in re.findall(r'(?:src|href)="([^"]+)"', page.read_text(encoding="utf-8")):
            if not link.startswith("#"):
                assert not link.startswith("/") and (destination / link.partition("#")[0].partition("?")[0]).is_file(), link


if __name__ == "__main__":
    export(Path(sys.argv[1]))
