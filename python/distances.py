import math


# Haversine formula to calculate distance between two lat/long points in meters
def haversine(lat1, lon1, lat2, lon2):
    R = 6371  # Radius of Earth in kilometers
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    # Convert kilometers to meters
    return R * c * 1000  # Distance in meters


def closest_friendlies(friendly, friendlies):
    # Extract friendly position
    friendly_lat = friendly["Latitude"]
    friendly_lon = friendly["Longitude"]

    # List to hold distances and corresponding manpower
    distances = []

    # Calculate the distance between the given friendly and all other friendlies
    for other_friendly in friendlies:
        if other_friendly["ID"] != friendly["ID"]:
            distance = haversine(
                friendly_lat,
                friendly_lon,
                other_friendly["Latitude"],
                other_friendly["Longitude"],
            )
            manpower = other_friendly["Manpower"]
            distances.append((distance, manpower))

    # Sort friendlies based on distance (ascending) and get the closest 5
    distances.sort(key=lambda x: x[0])
    closest_five = [
        {"Distance": round(distance), "Manpower": manpower}
        for distance, manpower in distances[:5]
    ]

    # Calculate the total manpower of all distances
    total = 0
    for dist in closest_five:
        total += dist["Manpower"]

    # Add the closest friendlies with their distance and manpower to the position dictionary
    friendly["closest_friendlies"] = closest_five
    friendly["closest_friendlies_total"] = total

    return friendly


def closest_adversaries(friendly, adversaries):
    # Extract friendly position
    friendly_lat = friendly["Latitude"]
    friendly_lon = friendly["Longitude"]

    # List to hold distances and corresponding manpower
    distances = []

    # Calculate the distance between the given friendly and all adversaries
    for adversary in adversaries:
        if adversary["ID"] != friendly["ID"]:
            distance = haversine(
                friendly_lat,
                friendly_lon,
                adversary["Latitude"],
                adversary["Longitude"],
            )
            manpower = adversary["Manpower"]
            distances.append((distance, manpower))

    # Sort adversaries based on distance (ascending) and get the closest 5
    distances.sort(key=lambda x: x[0])
    closest_five = [
        {"Distance": round(distance), "Manpower": manpower}
        for distance, manpower in distances[:5]
    ]

    # Calculate the total manpower of all distances
    total = 0
    for dist in closest_five:
        total += dist["Manpower"]

    # Add the closest adversaries with their distance and manpower to the position dictionary
    friendly["closest_adversaries"] = closest_five
    friendly["closest_adversaries_total"] = total

    return friendly
