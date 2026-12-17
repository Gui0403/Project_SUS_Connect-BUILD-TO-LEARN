from app.config import normalize_database_url


def test_plain_postgresql_url_gets_the_psycopg_driver():
    assert (
        normalize_database_url("postgresql://u:p@host:5432/db")
        == "postgresql+psycopg://u:p@host:5432/db"
    )


def test_short_postgres_scheme_gets_the_psycopg_driver():
    assert normalize_database_url("postgres://u:p@host/db") == "postgresql+psycopg://u:p@host/db"


def test_url_that_already_names_the_driver_is_kept():
    url = "postgresql+psycopg://u:p@host/db"
    assert normalize_database_url(url) == url
