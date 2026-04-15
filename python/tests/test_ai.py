import unittest
import os
import csv
import tempfile
import pandas as pd

from ai import simulate_attack, generate_synthetic_data, generate_feature


class TestSimulateAttack(unittest.TestCase):
    """Tests for the simulate_attack function."""

    # --- Tests that should pass ---

    def test_returns_zero_or_one(self):
        """simulate_attack should always return 0 or 1."""
        for _ in range(200):
            result = simulate_attack(
                [100, 200, 300, 400, 500],
                [100, 200, 300, 400, 500],
            )
            self.assertIn(result, [0, 1])

    def test_close_enemies_far_friendlies_high_attack_rate(self):
        """When enemies are very close and friendlies are very far, attack rate should be high."""
        attacks = 0
        trials = 1000
        for _ in range(trials):
            result = simulate_attack(
                [2000, 2000, 2000, 2000, 2000],
                [10, 10, 10, 10, 10],
            )
            attacks += result
        attack_rate = attacks / trials
        self.assertGreater(attack_rate, 0.5)

    def test_far_enemies_close_friendlies_low_attack_rate(self):
        """When enemies are far and friendlies are close, attack rate should be low."""
        attacks = 0
        trials = 1000
        for _ in range(trials):
            result = simulate_attack(
                [10, 10, 10, 10, 10],
                [2000, 2000, 2000, 2000, 2000],
            )
            attacks += result
        attack_rate = attacks / trials
        self.assertLess(attack_rate, 0.1)

    def test_deterministic_with_seed(self):
        """With a fixed random seed, simulate_attack should be deterministic."""
        import random

        random.seed(42)
        result1 = simulate_attack([300, 400], [100, 200])
        random.seed(42)
        result2 = simulate_attack([300, 400], [100, 200])
        self.assertEqual(result1, result2)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_all_distances_at_zero(self):
        """Edge case: all distances at zero. Should not crash."""
        result = simulate_attack([0, 0, 0], [0, 0, 0])
        self.assertIn(result, [0, 1])

    def test_very_large_distances(self):
        """Edge case: extremely large distances should still return 0 or 1."""
        result = simulate_attack(
            [1_000_000, 1_000_000],
            [1_000_000, 1_000_000],
        )
        self.assertIn(result, [0, 1])

    def test_single_distance_each(self):
        """Should work with single-element distance lists."""
        result = simulate_attack([250], [250])
        self.assertIn(result, [0, 1])

    def test_enemies_beyond_500_never_attack(self):
        """When all enemies are beyond 500m, threat is 0, so attack rate should be 0."""
        attacks = 0
        trials = 500
        for _ in range(trials):
            result = simulate_attack(
                [2000, 2000, 2000, 2000, 2000],
                [600, 700, 800, 900, 1000],
            )
            attacks += result
        self.assertEqual(attacks, 0)


class TestGenerateSyntheticData(unittest.TestCase):
    """Tests for the generate_synthetic_data function."""

    # --- Tests that should pass ---

    def test_creates_file(self):
        """Should create a CSV file at the given path."""
        with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
            path = tmp.name
        try:
            generate_synthetic_data(path, rows=10)
            self.assertTrue(os.path.exists(path))
        finally:
            os.unlink(path)

    def test_correct_number_of_rows(self):
        """CSV should contain the header + the specified number of data rows."""
        with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
            path = tmp.name
        try:
            generate_synthetic_data(path, rows=25)
            with open(path) as f:
                reader = csv.reader(f)
                rows = list(reader)
            self.assertEqual(len(rows), 26)
        finally:
            os.unlink(path)

    def test_correct_number_of_columns(self):
        """Each row should have 22 columns (1 + 5*4 + 1)."""
        with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
            path = tmp.name
        try:
            generate_synthetic_data(path, rows=5)
            with open(path) as f:
                reader = csv.reader(f)
                header = next(reader)
                self.assertEqual(len(header), 22)
                for row in reader:
                    self.assertEqual(len(row), 22)
        finally:
            os.unlink(path)

    def test_header_contains_expected_columns(self):
        """Header should include Manpower, f_dist_*, f_manpower_*, e_dist_*, e_manpower_*, attacked."""
        with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
            path = tmp.name
        try:
            generate_synthetic_data(path, rows=1)
            with open(path) as f:
                reader = csv.reader(f)
                header = next(reader)
            self.assertIn("Manpower", header)
            self.assertIn("attacked", header)
            self.assertIn("f_dist_1", header)
            self.assertIn("e_manpower_5", header)
        finally:
            os.unlink(path)

    def test_attacked_column_is_binary(self):
        """The 'attacked' column should only contain '0' or '1'."""
        with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
            path = tmp.name
        try:
            generate_synthetic_data(path, rows=100)
            with open(path) as f:
                reader = csv.reader(f)
                next(reader)  # skip header
                for row in reader:
                    self.assertIn(row[-1], ["0", "1"])
        finally:
            os.unlink(path)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_zero_rows_creates_header_only(self):
        """Generating 0 rows should still create a file with just the header."""
        with tempfile.NamedTemporaryFile(suffix=".csv", delete=False) as tmp:
            path = tmp.name
        try:
            generate_synthetic_data(path, rows=0)
            with open(path) as f:
                reader = csv.reader(f)
                rows = list(reader)
            self.assertEqual(len(rows), 1)  # header only
        finally:
            os.unlink(path)

    def test_overwrites_existing_file(self):
        """Generating into an existing file should overwrite it."""
        with tempfile.NamedTemporaryFile(suffix=".csv", delete=False, mode="w") as tmp:
            tmp.write("old,data\n1,2\n")
            path = tmp.name
        try:
            generate_synthetic_data(path, rows=5)
            with open(path) as f:
                reader = csv.reader(f)
                header = next(reader)
            self.assertIn("Manpower", header)
        finally:
            os.unlink(path)


class TestGenerateFeature(unittest.TestCase):
    """Tests for the generate_feature function."""

    # --- Tests that should pass ---

    def test_output_shape(self):
        """Output should be a 2D array with shape (1, 21)."""
        from sklearn.preprocessing import StandardScaler

        # Build a scaler fitted on dummy data with 21 features
        scaler = StandardScaler()
        scaler.fit(
            pd.DataFrame(
                [list(range(21))] * 10,
                columns=[
                    "Manpower",
                    *[f"f_dist_{i}" for i in range(1, 6)],
                    *[f"f_manpower_{i}" for i in range(1, 6)],
                    *[f"e_dist_{i}" for i in range(1, 6)],
                    *[f"e_manpower_{i}" for i in range(1, 6)],
                ],
            )
        )

        data = {
            "Manpower": 100,
            "closest_friendlies": [
                {"Distance": 100, "Manpower": 50},
                {"Distance": 200, "Manpower": 60},
                {"Distance": 300, "Manpower": 70},
                {"Distance": 400, "Manpower": 80},
                {"Distance": 500, "Manpower": 90},
            ],
            "closest_adversaries": [
                {"Distance": 150, "Manpower": 40},
                {"Distance": 250, "Manpower": 55},
                {"Distance": 350, "Manpower": 65},
                {"Distance": 450, "Manpower": 75},
                {"Distance": 550, "Manpower": 85},
            ],
        }

        result = generate_feature(data, scaler)
        self.assertEqual(result.shape, (1, 21))

    def test_output_is_scaled(self):
        """Output should be standardized (not raw values)."""
        from sklearn.preprocessing import StandardScaler

        scaler = StandardScaler()
        scaler.fit(
            pd.DataFrame(
                [[500] * 21] * 50,
                columns=[
                    "Manpower",
                    *[f"f_dist_{i}" for i in range(1, 6)],
                    *[f"f_manpower_{i}" for i in range(1, 6)],
                    *[f"e_dist_{i}" for i in range(1, 6)],
                    *[f"e_manpower_{i}" for i in range(1, 6)],
                ],
            )
        )

        data = {
            "Manpower": 500,
            "closest_friendlies": [
                {"Distance": 500, "Manpower": 500},
                {"Distance": 500, "Manpower": 500},
                {"Distance": 500, "Manpower": 500},
                {"Distance": 500, "Manpower": 500},
                {"Distance": 500, "Manpower": 500},
            ],
            "closest_adversaries": [
                {"Distance": 500, "Manpower": 500},
                {"Distance": 500, "Manpower": 500},
                {"Distance": 500, "Manpower": 500},
                {"Distance": 500, "Manpower": 500},
                {"Distance": 500, "Manpower": 500},
            ],
        }

        result = generate_feature(data, scaler)
        # All values are at the mean, so scaled values should be ~0
        for val in result[0]:
            self.assertAlmostEqual(val, 0.0, places=5)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_missing_closest_friendlies_raises(self):
        """Should raise KeyError when 'closest_friendlies' is missing."""
        from sklearn.preprocessing import StandardScaler

        scaler = StandardScaler()
        scaler.fit(
            pd.DataFrame(
                [list(range(21))] * 5,
                columns=[
                    "Manpower",
                    *[f"f_dist_{i}" for i in range(1, 6)],
                    *[f"f_manpower_{i}" for i in range(1, 6)],
                    *[f"e_dist_{i}" for i in range(1, 6)],
                    *[f"e_manpower_{i}" for i in range(1, 6)],
                ],
            )
        )

        data = {
            "Manpower": 100,
            "closest_adversaries": [
                {"Distance": 150, "Manpower": 40},
            ]
            * 5,
        }

        with self.assertRaises(KeyError):
            generate_feature(data, scaler)

    def test_missing_closest_adversaries_raises(self):
        """Should raise KeyError when 'closest_adversaries' is missing."""
        from sklearn.preprocessing import StandardScaler

        scaler = StandardScaler()
        scaler.fit(
            pd.DataFrame(
                [list(range(21))] * 5,
                columns=[
                    "Manpower",
                    *[f"f_dist_{i}" for i in range(1, 6)],
                    *[f"f_manpower_{i}" for i in range(1, 6)],
                    *[f"e_dist_{i}" for i in range(1, 6)],
                    *[f"e_manpower_{i}" for i in range(1, 6)],
                ],
            )
        )

        data = {
            "Manpower": 100,
            "closest_friendlies": [
                {"Distance": 100, "Manpower": 50},
            ]
            * 5,
        }

        with self.assertRaises(KeyError):
            generate_feature(data, scaler)


if __name__ == "__main__":
    unittest.main()
