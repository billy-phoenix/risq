import ai
import db
import distances
import math
import time


def run_modal(model, scaler):
    try:
        friendly_positions = db.getFriendlyPositions()
        adversary_positions = db.getAdversaryPositions()
    except Exception as e:
        print(f"Error: {e}")
        return

    for friendly in friendly_positions:
        friendly = distances.closest_friendlies(friendly, friendly_positions)
        friendly = distances.closest_adversaries(friendly, adversary_positions)
        features = ai.generate_feature(friendly, scaler)
        raw_pred = model.predict(features)[0]
        attack_probability = 1 / (1 + math.exp(-raw_pred))
        # Calculate the initial multiplier based on the ratio
        multiplier = (
            friendly["closest_friendlies_total"] / friendly["closest_adversaries_total"]
        )
        # Cap the multiplier to the range
        multiplier = max(0.5, min(multiplier, 1.5))
        # Adjust attack probability based on the multiplier
        attack_probability /= multiplier
        # Ensure attack probability doesn't exceed 1
        attack_probability = min(attack_probability, 1)
        db.update_score(friendly["ID"], round(attack_probability, 2))


def start():
    file = "data.csv"
    # Generate synthetic data & train the model
    ai.generate_synthetic_data(file)
    model, scaler = ai.train_model(file)
    try:
        db.connect()
    except Exception as e:
        print(f"Error: {e}")
        return
    run_modal(model, scaler)
    while True:
        time.sleep(5)
        if db.detect_db_change():
            print("Database change detected — recalculating scores...")
            run_modal(model, scaler)
    start()
