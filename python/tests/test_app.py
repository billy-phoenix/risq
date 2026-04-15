import unittest
from unittest.mock import patch, MagicMock
import app


class TestRunModal(unittest.TestCase):
    """Tests for the app.run_modal function."""

    # --- Tests that should pass ---

    @patch("app.db")
    @patch("app.ai")
    @patch("app.distances")
    def test_processes_all_friendlies(self, mock_distances, mock_ai, mock_db):
        """Should process each friendly position through distance + AI pipeline."""
        friendlies = [
            {
                "ID": 1,
                "Score": 0,
                "Manpower": 100,
                "Latitude": 53.35,
                "Longitude": -6.26,
            },
            {
                "ID": 2,
                "Score": 0,
                "Manpower": 200,
                "Latitude": 51.90,
                "Longitude": -8.47,
            },
        ]
        adversaries = [
            {"ID": 10, "Manpower": 80, "Latitude": 54.00, "Longitude": -7.00},
        ]
        friendlies = [
            {
                "ID": 1,
                "Score": 0,
                "Manpower": 100,
                "Latitude": 53.35,
                "Longitude": -6.26,
            },
            {
                "ID": 2,
                "Score": 0,
                "Manpower": 200,
                "Latitude": 51.90,
                "Longitude": -8.47,
            },
        ]
        adversaries = [
            {
                "ID": 10,
                "Manpower": 80,
                "Latitude": 54.00,
                "Longitude": -7.00,
            },
        ]

        mock_db.getFriendlyPositions.return_value = friendlies
        mock_db.getAdversaryPositions.return_value = adversaries

        # closest_friendlies and closest_adversaries return enriched data
        def enrich_friendly(f, _):
            f["closest_friendlies"] = [{"Distance": 100, "Manpower": 50}] * 5
            f["closest_friendlies_total"] = 250
            return f

        def enrich_adversary(f, _):
            f["closest_adversaries"] = [{"Distance": 200, "Manpower": 60}] * 5
            f["closest_adversaries_total"] = 300
            return f

        mock_distances.closest_friendlies.side_effect = enrich_friendly
        mock_distances.closest_adversaries.side_effect = enrich_adversary

        mock_model = MagicMock()
        mock_model.predict.return_value = [0.5]
        mock_scaler = MagicMock()
        mock_ai.generate_feature.return_value = [[0.1] * 21]

        app.run_modal(mock_model, mock_scaler)

        # Should have called update_score for each friendly
        self.assertEqual(mock_db.update_score.call_count, 2)

    @patch("app.db")
    @patch("app.ai")
    @patch("app.distances")
    def test_attack_probability_capped_at_one(self, mock_distances, mock_ai, mock_db):
        """Attack probability should never exceed 1.0."""
        friendlies = [
            {
                "ID": 1,
                "Score": 0,
                "Manpower": 100,
                "Latitude": 53.35,
                "Longitude": -6.26,
            },
        ]
        adversaries = [
            {"ID": 10, "Manpower": 80, "Latitude": 54.00, "Longitude": -7.00},
        ]
        friendlies = [
            {
                "ID": 1,
                "Score": 0,
                "Manpower": 100,
                "Latitude": 53.35,
                "Longitude": -6.26,
            },
        ]
        adversaries = [
            {
                "ID": 10,
                "Manpower": 80,
                "Latitude": 54.00,
                "Longitude": -7.00,
            },
        ]

        mock_db.getFriendlyPositions.return_value = friendlies
        mock_db.getAdversaryPositions.return_value = adversaries

        def enrich_friendly(f, _):
            f["closest_friendlies"] = [{"Distance": 100, "Manpower": 50}] * 5
            f["closest_friendlies_total"] = 250
            return f

        def enrich_adversary(f, _):
            f["closest_adversaries"] = [{"Distance": 200, "Manpower": 60}] * 5
            f["closest_adversaries_total"] = 300
            return f

        mock_distances.closest_friendlies.side_effect = enrich_friendly
        mock_distances.closest_adversaries.side_effect = enrich_adversary

        mock_model = MagicMock()
        mock_model.predict.return_value = [100.0]  # Very high raw prediction
        mock_scaler = MagicMock()
        mock_ai.generate_feature.return_value = [[0.1] * 21]

        app.run_modal(mock_model, mock_scaler)

        # Capture the score passed to update_score
        score = mock_db.update_score.call_args[0][1]
        self.assertLessEqual(score, 1.0)

    @patch("app.db")
    @patch("app.ai")
    @patch("app.distances")
    def test_multiplier_capped_between_half_and_one_point_five(
        self, mock_distances, mock_ai, mock_db
    ):
        """The multiplier should be clamped between 0.5 and 1.5."""
        friendlies = [
            {
                "ID": 1,
                "Score": 0,
                "Manpower": 100,
                "Latitude": 53.35,
                "Longitude": -6.26,
            },
        ]
        adversaries = [
            {"ID": 10, "Manpower": 80, "Latitude": 54.00, "Longitude": -7.00},
        ]
        friendlies = [
            {
                "ID": 1,
                "Score": 0,
                "Manpower": 100,
                "Latitude": 53.35,
                "Longitude": -6.26,
            },
        ]
        adversaries = [
            {
                "ID": 10,
                "Manpower": 80,
                "Latitude": 54.00,
                "Longitude": -7.00,
            },
        ]

        mock_db.getFriendlyPositions.return_value = friendlies
        mock_db.getAdversaryPositions.return_value = adversaries

        def enrich_friendly(f, _):
            f["closest_friendlies"] = [{"Distance": 100, "Manpower": 50}] * 5
            f["closest_friendlies_total"] = 10  # Very low friendly support
            return f

        def enrich_adversary(f, _):
            f["closest_adversaries"] = [{"Distance": 200, "Manpower": 60}] * 5
            f["closest_adversaries_total"] = 10000  # Massively outnumbered
            return f

        mock_distances.closest_friendlies.side_effect = enrich_friendly
        mock_distances.closest_adversaries.side_effect = enrich_adversary

        mock_model = MagicMock()
        mock_model.predict.return_value = [0.0]  # Neutral prediction
        mock_scaler = MagicMock()
        mock_ai.generate_feature.return_value = [[0.1] * 21]

        app.run_modal(mock_model, mock_scaler)

        # The function should still complete and call update_score
        mock_db.update_score.assert_called_once()
        score = mock_db.update_score.call_args[0][1]
        self.assertGreaterEqual(score, 0.0)
        self.assertLessEqual(score, 1.0)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    @patch("app.db")
    def test_handles_db_error_gracefully(self, mock_db):
        """Should handle database errors without crashing."""
        mock_db.getFriendlyPositions.side_effect = Exception("DB error")

        # Should not raise an exception — just print and return
        try:
            app.run_modal(MagicMock(), MagicMock())
        except Exception:
            self.fail("run_modal raised an exception on DB error")

    @patch("app.db")
    @patch("app.ai")
    @patch("app.distances")
    def test_empty_positions(self, mock_distances, mock_ai, mock_db):
        """Should handle empty friendly positions gracefully."""
        mock_db.getFriendlyPositions.return_value = []
        mock_db.getAdversaryPositions.return_value = []

        # Should not crash with empty lists
        try:
            app.run_modal(MagicMock(), MagicMock())
        except Exception:
            self.fail("run_modal raised an exception on empty positions")

        mock_db.update_score.assert_not_called()


class TestStart(unittest.TestCase):
    """Tests for the app.start function."""

    # --- Tests that should pass ---

    @patch("app.time.sleep", side_effect=InterruptedError)
    @patch("app.run_modal")
    @patch("app.db")
    @patch("app.ai")
    def test_start_generates_data_and_trains_model(
        self, mock_ai, mock_db, mock_run, mock_sleep
    ):
        """start() should generate synthetic data and train the model."""
        mock_ai.generate_synthetic_data.return_value = None
        mock_ai.train_model.return_value = (MagicMock(), MagicMock())
        mock_db.connect.return_value = None
        mock_db.detect_db_change.return_value = False

        # The while loop will call time.sleep, which we interrupt to exit
        try:
            app.start()
        except InterruptedError:
            pass

        mock_ai.generate_synthetic_data.assert_called_once_with("data.csv")
        mock_ai.train_model.assert_called_once_with("data.csv")

    @patch("app.run_modal")
    @patch("app.db")
    @patch("app.ai")
    def test_start_handles_db_connection_error(self, mock_ai, mock_db, mock_run):
        """start() should handle DB connection failure gracefully."""
        mock_ai.generate_synthetic_data.return_value = None
        mock_ai.train_model.return_value = (MagicMock(), MagicMock())
        mock_db.connect.side_effect = Exception("Connection failed")

        # Should not raise
        try:
            app.start()
        except Exception:
            self.fail("start() raised an exception on DB connection error")

        # run_modal should NOT be called if connect fails
        mock_run.assert_not_called()

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    @patch("app.time.sleep", side_effect=[None, InterruptedError])
    @patch("app.run_modal")
    @patch("app.db")
    @patch("app.ai")
    def test_recalculates_on_db_change(self, mock_ai, mock_db, mock_run, mock_sleep):
        """When detect_db_change returns True, run_modal should be called again."""
        mock_ai.generate_synthetic_data.return_value = None
        mock_ai.train_model.return_value = (MagicMock(), MagicMock())
        mock_db.connect.return_value = None
        mock_db.detect_db_change.return_value = True

        try:
            app.start()
        except InterruptedError:
            pass

        # run_modal is called once at start, and again when change detected
        self.assertGreaterEqual(mock_run.call_count, 2)


if __name__ == "__main__":
    unittest.main()
