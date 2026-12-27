from flask import Flask, abort, render_template, request

app = Flask(__name__)


# Name, category, sample price in USD, rating, photo
menu = {
    "coconut-mango": ("Coconut Mango Boom", "Slushies", 10, 4.9, "menu/boom.jpg"),
    "latte": ("Iced Latte", "Coffee", 5.50, 4.6, "menu/latte-clean.png"),
    "matcha": ("Iced Matcha Latte", "Matcha", 6.50, 4.8, "menu/matcha-clean.png"),
    "coffee-ice": ("Häagen-Dazs Coffee Ice Cream", "Ice cream", 4, 4.7, "menu/coffee-ice.jpg"),
    "peach": ("Peach Mango Slush", "Slushies", 6, 4.8, "menu/peach-clean.png"),
    "coconut-jelly": ("Coconut Jelly", "Desserts", 6.25, 4.7, "menu/coconut-jelly.png"),
    "matcha-scoop": ("Matcha Ice Cream", "Ice cream", 5, 4.9, "menu/matcha-cone.png"),
    "milk-cone": ("Milk Ice Cream Cone", "Ice cream", 4.50, 4.6, "menu/milk-cone.png"),
    "cappuccino": ("Cappuccino", "Coffee", 6, 4.8, "menu/cappuccino.png"),
    "tiramisu-cup": ("Tiramisu Cup", "Desserts", 6.50, 4.8, "menu/tiramisu.png"),
}


@app.get("/cat-food")
def cat_food():
    return render_template("cat-food.html")


@app.get("/")
def home():
    return render_template("menu.html", menu=menu)


@app.route("/item/<slug>", methods=["GET", "POST"])
def calculator(slug):
    if slug not in menu:
        abort(404)
    name, category, default_price, default_rating, photo = menu[slug]
    price = request.form.get("price", f"{default_price:.2f}")
    rating = request.form.get("rating", str(default_rating))
    invalid_price = invalid_rating = False
    try:
        price = f"{float(price):.2f}"
        amount = float(price)
        invalid_price = amount <= 0
        score = float(rating)
        invalid_rating = not 0 <= score <= 5
        result = None if invalid_price or invalid_rating else int(amount * score)
    except (ValueError, OverflowError):
        result = None

    return render_template(
        "index.html", menu=menu, price=price, rating=rating, result=result,
        invalid_price=invalid_price, invalid_rating=invalid_rating, name=name, slug=slug, photo=photo,
    )


if __name__ == "__main__":
    app.run(port=5050)
