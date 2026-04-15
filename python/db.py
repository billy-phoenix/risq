import psycopg2
from psycopg2 import OperationalError
import time

HOST = "risq-database"
PORT = 5432
DBNAME = "risq"
DB_USER = "postgres"
DB_PASSWORD = "password"

DB_CONN = None

_last_friendly_count = None
_last_adversary_count = None


def connect():
    global DB_CONN
    conn_info = (
        f"host={HOST} port={PORT} dbname={DBNAME} user={DB_USER} "
        f"password={DB_PASSWORD} sslmode=require"
    )
    # Retry logic to connect to the database up to 5 times
    for attempt in range(5):
        try:
            connection = psycopg2.connect(conn_info)
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                connection.commit()
            DB_CONN = connection
            print("Connected to the database successfully!")
            return
        except OperationalError as e:
            print(
                f"Connection attempt {attempt + 1} failed: {e}. Retrying in 5 seconds..."
            )
            time.sleep(5)
    raise Exception("Failed to connect to the database after 5 attempts.")


def getFriendlyPositions():
    if DB_CONN is None:
        raise Exception("Database connection is not established.")

    with DB_CONN.cursor() as cursor:
        cursor.execute("SELECT * FROM friendly_data")
        result = cursor.fetchall()

        positions = []
        for res in result:
            position = {
                "ID": res[0],
                "Score": res[1],
                "Manpower": res[2],
                "Latitude": res[3],
                "Longitude": res[4],
            }
            positions.append(position)
        return positions


def getAdversaryPositions():
    if DB_CONN is None:
        raise Exception("Database connection is not established.")

    with DB_CONN.cursor() as cursor:
        cursor.execute("SELECT * FROM adversary_data")
        result = cursor.fetchall()
        positions = []
        for res in result:
            position = {
                "ID": res[0],
                "Manpower": res[1],
                "Latitude": res[2],
                "Longitude": res[3],
            }
            positions.append(position)
        return positions


def update_score(id, score):
    if DB_CONN is None:
        raise Exception("Database connection is not established.")

    with DB_CONN.cursor() as cursor:
        update_query = """
            UPDATE friendly_data
            SET score = %s
            WHERE id = %s;
            """
        try:
            cursor.execute(update_query, (score, id))
            DB_CONN.commit()
        except Exception as e:
            DB_CONN.rollback()
            print(f"Error updating score for ID {id}: {e}")


def detect_db_change():
    global _last_friendly_count, _last_adversary_count

    if DB_CONN is None:
        raise Exception("Database connection is not established.")

    try:
        with DB_CONN.cursor() as cursor:
            cursor.execute("SELECT COUNT(*) FROM friendly_data")
            friendly_count = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(*) FROM adversary_data")
            adversary_count = cursor.fetchone()[0]

    except Exception as e:
        print(f"DB change detection error: {e}")
        return False

    changed = False

    # First run — store and exit
    if _last_friendly_count is None:
        _last_friendly_count = friendly_count
    elif friendly_count != _last_friendly_count:
        changed = True
        _last_friendly_count = friendly_count

    if _last_adversary_count is None:
        _last_adversary_count = adversary_count
    elif adversary_count != _last_adversary_count:
        changed = True
        _last_adversary_count = adversary_count

    return changed
