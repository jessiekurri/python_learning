from flask import Flask, render_template, request

app = Flask(__name__)


@app.route("/", methods=["GET", "POST"])
def calculator():
    price = request.form.get("price", "10")
    rating = request.form.get("rating", "4.9")
    too_high = False
    try:
        score = float(rating)
        too_high = score > 5
        result = None if too_high else int(float(price) * score)
    except (ValueError, OverflowError):
        result = None

    return render_template(
        "index.html", price=price, rating=rating, result=result,
        too_high=too_high,
    )


if __name__ == "__main__":
    app.run(port=5050)
