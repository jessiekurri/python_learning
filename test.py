from flask import Flask, abort, render_template

app = Flask(__name__)
app.config["TEMPLATES_AUTO_RELOAD"] = True
# Each milkshake occupies a 100px strip starting at the given x coordinate.
app.jinja_env.globals["flavors"] = {
    "matcha-scoop": ("Mango", "Matcha", "Taro", "Strawberry", "Vanilla", "Coffee", "Chocolate"),
    "peach": {"Watermelon": 25, "Strawberry": 181, "Peach Mango": 337,
              "Pineapple": 493, "Green Apple": 652, "Grape": 975},
    "chocolate": {"Dark": 377, "Milk": 217, "White": 54},
    "milkshake": {"Strawberry": 117, "Chocolate": 218,
                  "Peach": 318, "Vanilla": 419, "Dark Chocolate": 520},
}


@app.template_global()
def cart_key(slug, flavor):
    # Preserve cart entries saved before these products had flavor options.
    if not flavor or (slug, flavor) in {("peach", "Peach Mango"), ("matcha-scoop", "Matcha")}:
        return slug
    return slug + "-" + flavor.lower().replace(" ", "-")


# Name, category, sample price in USD, rating, photo
menu = {
    "coconut-mango": ("Coconut Mango Boom", "Drinks", 10, 4.9, "menu/boom.jpg"),
    "peach": ("Fruit Slush", "Drinks", 6, 4.8, "menu/preview/slush.jpg"),
    "milkshake": ("Milkshake", "Drinks", 5.50, 4.8, "menu/milkshake.jpeg"),
    "matcha": ("Iced Matcha Latte", "Drinks", 6.50, 4.8, "menu/preview/matcha-clean.jpg"),
    "matcha-scoop": ("Ice Cream Cone", "Ice Cream", 5, 4.9, "menu/preview/milk-cone.jpg"),
    "latte": ("Iced Latte", "Drinks", 5.50, 4.6, "menu/preview/latte-clean.jpg"),
    "cappuccino": ("Cappuccino", "Drinks", 6, 4.8, "menu/preview/cappuccino.png"),
    "coffee-ice": ("Häagen-Dazs Coffee Ice Cream", "Ice Cream", 4, 4.7, "menu/coffee-ice.jpg"),
    "tiramisu-cup": ("Tiramisu Cup", "Desserts", 6.50, 4.8, "menu/preview/tiramisu.jpg"),
    "cheesecake": ("Plain Cheesecake", "Desserts", 5.50, 4.8, "menu/cheesecake.jpeg"),
    "dango": ("Hanami Dango", "Desserts", 4.50, 4.8, "menu/dango.jpg"),
    "chocolate": ("Chocolate Bar", "Desserts", 4.50, 4.8, "menu/chocolate.jpeg"),
    "coconut-jelly": ("Coconut Jelly", "Desserts", 6.25, 4.7, "menu/preview/coconut-jelly.jpg"),
}


@app.get("/games")
def games():
    return render_template("games.html")


@app.get("/cat-food")
def cat_food():
    return render_template("cat-food.html")


@app.get("/")
def start():
    return render_template("start.html")


@app.get("/shop")
def home():
    return render_template("menu.html", menu=menu)


@app.get("/item/<slug>")
def product(slug):
    if slug not in menu:
        abort(404)
    name, _, _, _, photo = menu[slug]
    return render_template("index.html", menu=menu, name=name, slug=slug, photo=photo)


if __name__ == "__main__":
    app.run(port=5050)
