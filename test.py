from flask import Flask, render_template, request

app = Flask(__name__)


@app.route("/", methods=["GET", "POST"])
def calculator():
    price = request.form.get("price", "10")
    rating = request.form.get("rating", "4.9")
    try:
        result = int(float(price) * float(rating))
    except (ValueError, OverflowError):
        result = None

    return render_template("index.html", price=price, rating=rating, result=result)


if __name__ == "__main__":
    app.run(port=5050)
