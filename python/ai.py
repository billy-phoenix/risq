import random
import csv
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score


# Simple combat-risk logic for attack likelihood
def simulate_attack(f_dists, e_dists):
    threat = max(0, (500 - min(e_dists)) / 500)
    support = max(0, (500 - min(f_dists)) / 500)
    base = threat - 0.5 * support
    p = min(1, max(0, base))
    return 1 if random.random() < p else 0


def generate_synthetic_data(filename, rows=50000):
    with open(filename, "w", newline="") as f:
        writer = csv.writer(f)

        header = [
            "Manpower",
            *[f"f_dist_{i}" for i in range(1, 6)],
            *[f"f_manpower_{i}" for i in range(1, 6)],
            *[f"e_dist_{i}" for i in range(1, 6)],
            *[f"e_manpower_{i}" for i in range(1, 6)],
            "attacked",
        ]
        writer.writerow(header)

        for _ in range(rows):
            manpower = random.randint(10, 1000)
            f_dists = sorted([round(random.uniform(50, 2000)) for _ in range(5)])
            f_manpower = sorted([random.randint(20, 1000) for _ in range(5)])
            e_dists = sorted([round(random.uniform(50, 2000)) for _ in range(5)])
            e_manpower = sorted([random.randint(20, 1000) for _ in range(5)])
            attacked = simulate_attack(f_dists, e_dists)
            writer.writerow(
                [manpower, *f_dists, *f_manpower, *e_dists, *e_manpower, attacked]
            )

    print(f"Generated: {filename}")


# Function to train a linear regression model
def train_model(file):
    data = pd.read_csv(file)
    features = (
        ["Manpower"]
        + [f"f_dist_{i}" for i in range(1, 6)]
        + [f"f_manpower_{i}" for i in range(1, 6)]
        + [f"e_dist_{i}" for i in range(1, 6)]
        + [f"e_manpower_{i}" for i in range(1, 6)]
    )
    target = "attacked"
    X = data[features]
    y = data[target]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    model = LinearRegression()
    model.fit(X_train_scaled, y_train)
    y_pred = model.predict(X_test_scaled)
    y_pred = [min(1, max(0, p)) for p in y_pred]
    mse = mean_squared_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)
    print(f"Mean Squared Error: {mse:.4f}")
    print(f"R^2 Score: {r2:.4f}")
    return model, scaler


def generate_feature(data, scaler):
    features = [
        data["Manpower"],
        *[item["Distance"] for item in data["closest_friendlies"]],
        *[item["Manpower"] for item in data["closest_friendlies"]],
        *[item["Distance"] for item in data["closest_adversaries"]],
        *[item["Manpower"] for item in data["closest_adversaries"]],
    ]
    features_df = pd.DataFrame(
        [features],
        columns=[
            "Manpower",
            *[f"f_dist_{i}" for i in range(1, 6)],
            *[f"f_manpower_{i}" for i in range(1, 6)],
            *[f"e_dist_{i}" for i in range(1, 6)],
            *[f"e_manpower_{i}" for i in range(1, 6)],
        ],
    )
    return scaler.transform(features_df)
