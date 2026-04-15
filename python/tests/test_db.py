import unittest
from unittest.mock import patch, MagicMock
import db


class TestConnect(unittest.TestCase):
    """Tests for the db.connect function."""

    def setUp(self):
        """Reset DB_CONN before each test."""
        db.DB_CONN = None

    # --- Tests that should pass ---

    @patch("db.psycopg2.connect")
    def test_connect_success_on_first_attempt(self, mock_connect):
        """Should connect on the first attempt and set DB_CONN."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        mock_connect.return_value = mock_conn

        db.connect()

        self.assertIsNotNone(db.DB_CONN)
        mock_connect.assert_called_once()

    @patch("db.time.sleep")
    @patch("db.psycopg2.connect")
    def test_connect_retries_on_failure(self, mock_connect, mock_sleep):
        """Should retry up to 5 times before raising an exception."""
        from psycopg2 import OperationalError

        mock_connect.side_effect = OperationalError("connection refused")

        with self.assertRaises(Exception) as ctx:
            db.connect()

        self.assertIn("Failed to connect", str(ctx.exception))
        self.assertEqual(mock_connect.call_count, 5)

    @patch("db.time.sleep")
    @patch("db.psycopg2.connect")
    def test_connect_succeeds_on_third_attempt(self, mock_connect, mock_sleep):
        """Should succeed if the third attempt works."""
        from psycopg2 import OperationalError

        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)

        mock_connect.side_effect = [
            OperationalError("fail 1"),
            OperationalError("fail 2"),
            mock_conn,
        ]

        db.connect()

        self.assertIsNotNone(db.DB_CONN)
        self.assertEqual(mock_connect.call_count, 3)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    @patch("db.time.sleep")
    @patch("db.psycopg2.connect")
    def test_connect_sleep_between_retries(self, mock_connect, mock_sleep):
        """Should sleep 5 seconds between each retry attempt."""
        from psycopg2 import OperationalError

        mock_connect.side_effect = OperationalError("fail")

        with self.assertRaises(Exception):
            db.connect()

        # Should have slept between each failed attempt
        self.assertEqual(mock_sleep.call_count, 5)
        mock_sleep.assert_called_with(5)


class TestGetFriendlyPositions(unittest.TestCase):
    """Tests for the getFriendlyPositions function."""

    def setUp(self):
        db.DB_CONN = None

    # --- Tests that should pass ---

    def test_returns_correct_structure(self):
        """Should return a list of dicts with ID, Score, Manpower, Latitude, Longitude."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_cursor.fetchall.return_value = [
            (1, 0.5, 100, 53.35, -6.26),
            (2, 0.3, 200, 51.90, -8.47),
        ]
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        result = db.getFriendlyPositions()

        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]["ID"], 1)
        self.assertEqual(result[0]["Score"], 0.5)
        self.assertEqual(result[0]["Manpower"], 100)
        self.assertAlmostEqual(result[0]["Latitude"], 53.35)
        self.assertAlmostEqual(result[0]["Longitude"], -6.26)

    def test_returns_empty_list_when_no_data(self):
        """Should return an empty list when the table has no rows."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_cursor.fetchall.return_value = []
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        result = db.getFriendlyPositions()
        self.assertEqual(result, [])

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_raises_when_not_connected(self):
        """Should raise an exception when DB_CONN is None."""
        db.DB_CONN = None
        with self.assertRaises(Exception) as ctx:
            db.getFriendlyPositions()
        self.assertIn("not established", str(ctx.exception))


class TestGetAdversaryPositions(unittest.TestCase):
    """Tests for the getAdversaryPositions function."""

    def setUp(self):
        db.DB_CONN = None

    # --- Tests that should pass ---

    def test_returns_correct_structure(self):
        """Should return a list of dicts with ID, Manpower, Latitude, Longitude."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_cursor.fetchall.return_value = [
            (1, 80, 54.00, -7.00),
            (2, 120, 52.00, -9.00),
        ]
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        result = db.getAdversaryPositions()

        self.assertEqual(len(result), 2)
        self.assertEqual(result[0]["ID"], 1)
        self.assertEqual(result[0]["Manpower"], 80)

    def test_returns_empty_list_when_no_data(self):
        """Should return an empty list when the table is empty."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_cursor.fetchall.return_value = []
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        result = db.getAdversaryPositions()
        self.assertEqual(result, [])

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_raises_when_not_connected(self):
        """Should raise an exception when DB_CONN is None."""
        db.DB_CONN = None
        with self.assertRaises(Exception) as ctx:
            db.getAdversaryPositions()
        self.assertIn("not established", str(ctx.exception))


class TestUpdateScore(unittest.TestCase):
    """Tests for the update_score function."""

    def setUp(self):
        db.DB_CONN = None

    # --- Tests that should pass ---

    def test_executes_update_query(self):
        """Should execute an UPDATE query with the correct parameters."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        db.update_score(1, 0.75)

        mock_cursor.execute.assert_called_once()
        args = mock_cursor.execute.call_args
        self.assertIn("UPDATE friendly_data", args[0][0])
        self.assertEqual(args[0][1], (0.75, 1))
        mock_conn.commit.assert_called_once()

    def test_rollback_on_error(self):
        """Should rollback the transaction if the update fails."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_cursor.execute.side_effect = Exception("DB error")
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        db.update_score(1, 0.5)  # Should not raise, just rollback

        mock_conn.rollback.assert_called_once()

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_raises_when_not_connected(self):
        """Should raise an exception when DB_CONN is None."""
        db.DB_CONN = None
        with self.assertRaises(Exception) as ctx:
            db.update_score(1, 0.5)
        self.assertIn("not established", str(ctx.exception))


class TestDetectDbChange(unittest.TestCase):
    """Tests for the detect_db_change function."""

    def setUp(self):
        db.DB_CONN = None
        db._last_friendly_count = None
        db._last_adversary_count = None

    # --- Tests that should pass ---

    def test_first_call_returns_false(self):
        """First call should initialize counts and return False."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_cursor.fetchone.side_effect = [(10,), (5,)]
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        result = db.detect_db_change()
        self.assertFalse(result)

    def test_detects_friendly_count_change(self):
        """Should return True when friendly count changes."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        # First call — initialize
        mock_cursor.fetchone.side_effect = [(10,), (5,)]
        db.detect_db_change()

        # Second call — friendly count changed
        mock_cursor.fetchone.side_effect = [(12,), (5,)]
        result = db.detect_db_change()
        self.assertTrue(result)

    def test_detects_adversary_count_change(self):
        """Should return True when adversary count changes."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        # First call — initialize
        mock_cursor.fetchone.side_effect = [(10,), (5,)]
        db.detect_db_change()

        # Second call — adversary count changed
        mock_cursor.fetchone.side_effect = [(10,), (8,)]
        result = db.detect_db_change()
        self.assertTrue(result)

    def test_no_change_returns_false(self):
        """Should return False when counts haven't changed."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        # First call
        mock_cursor.fetchone.side_effect = [(10,), (5,)]
        db.detect_db_change()

        # Second call — same counts
        mock_cursor.fetchone.side_effect = [(10,), (5,)]
        result = db.detect_db_change()
        self.assertFalse(result)

    # --- Tests that verify failure/edge cases (but still pass the test) ---

    def test_raises_when_not_connected(self):
        """Should raise an exception when DB_CONN is None."""
        db.DB_CONN = None
        with self.assertRaises(Exception) as ctx:
            db.detect_db_change()
        self.assertIn("not established", str(ctx.exception))

    def test_returns_false_on_query_error(self):
        """Should return False if the query throws an error."""
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_cursor.execute.side_effect = Exception("query failed")
        mock_conn.cursor.return_value.__enter__ = MagicMock(return_value=mock_cursor)
        mock_conn.cursor.return_value.__exit__ = MagicMock(return_value=False)
        db.DB_CONN = mock_conn

        result = db.detect_db_change()
        self.assertFalse(result)


if __name__ == "__main__":
    unittest.main()
