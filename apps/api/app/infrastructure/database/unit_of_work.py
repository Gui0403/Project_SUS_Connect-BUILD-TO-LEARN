from sqlalchemy.orm import Session


class SqlAlchemyUnitOfWork:
    """Implementa a porta UnitOfWork usando a sessão do SQLAlchemy."""

    def __init__(self, session: Session):
        self._session = session

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()