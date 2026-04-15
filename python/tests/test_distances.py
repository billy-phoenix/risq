import unittest
from distances import haversine, closest_friendlies, closest_adversaries


class TestHaversine(unittest.TestCase):
    """Tests for the haversine distance formula."""

    # --- Tests that should pass ---

    def test_same_point_returns_zero(self):
        """Distance between a point and itself should be 0."""
        result = haversine(53.3498, -6.2603, 53.3498, -6.2603)
        self.assertEqual(result, 0.0)

    def test_known_distance_dublin_to_cork(self):
        """Dublin to Cork is roughly 219 km (~219,000 m)."""
        result = haversine(53.3498, -6.2603, 51.8985, -8.4756)
        self.assertAlmostEqual(result, 219_000, delta=5000)

    def test_known_distance_london_to_paris(self):
        """London to Paris is roughly 343 km (~343,000 m)."""
        result = haversine(51.5074, -0.1278, 48.8566, 2.3522)
        self.assertAlmostEqual(result, 343_000, delta=5000)

    def test_returns_positive_value(self):
        """Distance should always be non-negative."""
        result = haversine(0, 0, 1, 1)
        self.assertGreater(result, 0)

    def test_symmetric(self):
        """haversine(A, B) should equal haversine(B, A)."""
        d1 = haversine(53.3498, -6.2603, 51.8985, -8.4756)
        d2 = haversine(51.8985, -8.4756, 53.3498, -6.2603)
        self.assertAlmostEqual(d1, d2, places=2)

    def test_equator_one_degree_longitude(self):
        """One degree of longitude at the equator is ~111,320 m."""
        result = haversine(0, 0, 0, 1)
        self.assertAlmostEqual(result, 111_320, delta=500)

    def test_result_is_in_meters(self):
        """Ensure the output is in meters (not km) by checking a known short distance."""
        # ~1 km apart
        result = haversine(53.3498, -6.2603, 53.3588, -6.2603)
        self.assertGreater(result, 500)
        self.assertLess(result, 2000)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_antipodal_points_max_distance(self):
        """Antipodal points should be roughly half the Earth's circumference (~20,015 km)."""
        result = haversine(0, 0, 0, 180)
        # Earth circumference ~40,030 km, half = ~20,015 km = ~20,015,000 m
        self.assertAlmostEqual(result, 20_015_000, delta=100_000)

    def test_negative_coordinates(self):
        """Negative lat/lon should still produce a valid distance."""
        result = haversine(
            -33.8688, 151.2093, -37.8136, 144.9631
        )  # Sydney to Melbourne
        self.assertGreater(result, 0)
        self.assertAlmostEqual(result, 714_000, delta=20_000)

    def test_zero_to_zero(self):
        """Origin to origin should be zero."""
        result = haversine(0, 0, 0, 0)
        self.assertEqual(result, 0.0)


class TestClosestFriendlies(unittest.TestCase):
    """Tests for the closest_friendlies function."""

    def _make_friendly(self, id, lat, lon, manpower):
        return {"ID": id, "Latitude": lat, "Longitude": lon, "Manpower": manpower}

    # --- Tests that should pass ---

    def test_returns_five_closest(self):
        """Should return exactly 5 closest friendlies when more than 5 exist."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        friendlies = [target] + [
            self._make_friendly(i, 53.35 + i * 0.01, -6.26, 50) for i in range(1, 8)
        ]
        result = closest_friendlies(target, friendlies)
        self.assertEqual(len(result["closest_friendlies"]), 5)

    def test_does_not_include_self(self):
        """The target friendly should not appear in its own closest list."""
        target = self._make_friendly(1, 53.35, -6.26, 100)
        friendlies = [
            target,
            self._make_friendly(2, 53.36, -6.26, 50),
            self._make_friendly(3, 53.37, -6.26, 60),
        ]
        result = closest_friendlies(target, friendlies)
        ids_in_result = [f["Distance"] for f in result["closest_friendlies"]]
        # All distances should be > 0 (not zero = not self)
        for d in ids_in_result:
            self.assertGreater(d, 0)

    def test_sorted_by_distance_ascending(self):
        """Closest friendlies should be sorted by distance in ascending order."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        friendlies = [target] + [
            self._make_friendly(i, 53.35 + i * 0.05, -6.26, 50) for i in range(1, 8)
        ]
        result = closest_friendlies(target, friendlies)
        distances_list = [f["Distance"] for f in result["closest_friendlies"]]
        self.assertEqual(distances_list, sorted(distances_list))

    def test_total_manpower_calculated(self):
        """Total manpower of closest friendlies should be sum of their manpower."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        friendlies = [target] + [
            self._make_friendly(i, 53.35 + i * 0.01, -6.26, 50) for i in range(1, 6)
        ]
        result = closest_friendlies(target, friendlies)
        expected_total = sum(f["Manpower"] for f in result["closest_friendlies"])
        self.assertEqual(result["closest_friendlies_total"], expected_total)

    def test_output_dict_has_required_keys(self):
        """Result should have 'closest_friendlies' and 'closest_friendlies_total' keys."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        friendlies = [target, self._make_friendly(1, 53.36, -6.26, 50)]
        result = closest_friendlies(target, friendlies)
        self.assertIn("closest_friendlies", result)
        self.assertIn("closest_friendlies_total", result)  # Note: typo in original code

    def test_each_entry_has_distance_and_manpower(self):
        """Each entry in closest_friendlies should have Distance and Manpower."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        friendlies = [target, self._make_friendly(1, 53.36, -6.26, 50)]
        result = closest_friendlies(target, friendlies)
        for entry in result["closest_friendlies"]:
            self.assertIn("Distance", entry)
            self.assertIn("Manpower", entry)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_fewer_than_five_friendlies(self):
        """When fewer than 5 other friendlies exist, return whatever is available."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        friendlies = [target, self._make_friendly(1, 53.36, -6.26, 50)]
        result = closest_friendlies(target, friendlies)
        self.assertEqual(len(result["closest_friendlies"]), 1)

    def test_only_self_in_list(self):
        """When only the target exists, closest list should be empty."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        result = closest_friendlies(target, [target])
        self.assertEqual(len(result["closest_friendlies"]), 0)
        self.assertEqual(result["closest_friendlies_total"], 0)

    def test_distances_are_rounded_integers(self):
        """Distances should be rounded to integers (meters)."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        friendlies = [target, self._make_friendly(1, 53.36, -6.27, 50)]
        result = closest_friendlies(target, friendlies)
        for entry in result["closest_friendlies"]:
            self.assertIsInstance(entry["Distance"], int)


class TestClosestAdversaries(unittest.TestCase):
    """Tests for the closest_adversaries function."""

    def _make_friendly(self, id, lat, lon, manpower):
        return {"ID": id, "Latitude": lat, "Longitude": lon, "Manpower": manpower}

    def _make_adversary(self, id, lat, lon, manpower):
        return {"ID": id, "Latitude": lat, "Longitude": lon, "Manpower": manpower}

    # --- Tests that should pass ---

    def test_returns_five_closest_adversaries(self):
        """Should return exactly 5 closest adversaries when more than 5 exist."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        adversaries = [
            self._make_adversary(i, 53.35 + i * 0.01, -6.26, 80) for i in range(1, 8)
        ]
        result = closest_adversaries(target, adversaries)
        self.assertEqual(len(result["closest_adversaries"]), 5)

    def test_sorted_by_distance_ascending(self):
        """Closest adversaries should be sorted by distance ascending."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        adversaries = [
            self._make_adversary(i, 53.35 + i * 0.05, -6.26, 80) for i in range(1, 8)
        ]
        result = closest_adversaries(target, adversaries)
        distances_list = [a["Distance"] for a in result["closest_adversaries"]]
        self.assertEqual(distances_list, sorted(distances_list))

    def test_total_manpower_calculated(self):
        """Total adversary manpower should equal sum of closest adversaries' manpower."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        adversaries = [
            self._make_adversary(i, 53.35 + i * 0.01, -6.26, 80) for i in range(1, 6)
        ]
        result = closest_adversaries(target, adversaries)
        expected_total = sum(a["Manpower"] for a in result["closest_adversaries"])
        self.assertEqual(result["closest_adversaries_total"], expected_total)

    def test_output_dict_has_required_keys(self):
        """Result should contain 'closest_adversaries' and 'closest_adversaries_total'."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        adversaries = [self._make_adversary(1, 53.36, -6.26, 80)]
        result = closest_adversaries(target, adversaries)
        self.assertIn("closest_adversaries", result)
        self.assertIn("closest_adversaries_total", result)

    def test_each_entry_has_distance_and_manpower(self):
        """Each adversary entry should have Distance and Manpower keys."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        adversaries = [self._make_adversary(1, 53.36, -6.26, 80)]
        result = closest_adversaries(target, adversaries)
        for entry in result["closest_adversaries"]:
            self.assertIn("Distance", entry)
            self.assertIn("Manpower", entry)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_no_adversaries(self):
        """When no adversaries exist, closest list should be empty."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        result = closest_adversaries(target, [])
        self.assertEqual(len(result["closest_adversaries"]), 0)
        self.assertEqual(result["closest_adversaries_total"], 0)

    def test_fewer_than_five_adversaries(self):
        """When fewer than 5 adversaries exist, return whatever is available."""
        target = self._make_friendly(0, 53.35, -6.26, 100)
        adversaries = [self._make_adversary(1, 53.36, -6.26, 80)]
        result = closest_adversaries(target, adversaries)
        self.assertEqual(len(result["closest_adversaries"]), 1)

    def test_adversary_with_same_id_as_friendly_excluded(self):
        """Adversary with the same ID as the friendly should be excluded."""
        target = self._make_friendly(1, 53.35, -6.26, 100)
        adversaries = [
            self._make_adversary(1, 53.36, -6.26, 80),  # Same ID — should be excluded
            self._make_adversary(2, 53.37, -6.26, 90),
        ]
        result = closest_adversaries(target, adversaries)
        # Only adversary ID=2 should remain
        self.assertEqual(len(result["closest_adversaries"]), 1)


if __name__ == "__main__":
    unittest.main()
