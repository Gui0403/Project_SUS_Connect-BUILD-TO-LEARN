"""LocalFileStorage de verdade (em uma pasta temporária): é o adaptador real da porta FileStorage."""
import os
import tempfile

import pytest

from app.infrastructure.storage import LocalFileStorage


def test_creates_the_base_directory_when_it_does_not_exist():
    with tempfile.TemporaryDirectory() as tmp:
        target = os.path.join(tmp, "novo", "sub")
        LocalFileStorage(target)
        assert os.path.isdir(target)


def test_save_then_read_returns_the_same_bytes():
    with tempfile.TemporaryDirectory() as tmp:
        storage = LocalFileStorage(tmp)
        storage.save("abc123", b"conteudo do exame")
        assert storage.read("abc123") == b"conteudo do exame"


def test_saving_the_same_key_twice_keeps_the_latest_content():
    with tempfile.TemporaryDirectory() as tmp:
        storage = LocalFileStorage(tmp)
        storage.save("abc123", b"primeiro")
        storage.save("abc123", b"segundo")
        assert storage.read("abc123") == b"segundo"


def test_delete_removes_the_file():
    with tempfile.TemporaryDirectory() as tmp:
        storage = LocalFileStorage(tmp)
        storage.save("abc123", b"x")
        storage.delete("abc123")
        with pytest.raises(FileNotFoundError):
            storage.read("abc123")


def test_delete_of_a_missing_key_is_harmless():
    with tempfile.TemporaryDirectory() as tmp:
        LocalFileStorage(tmp).delete("nao-existe")


def test_read_of_a_missing_key_raises_file_not_found():
    with tempfile.TemporaryDirectory() as tmp:
        with pytest.raises(FileNotFoundError):
            LocalFileStorage(tmp).read("nao-existe")


def test_keys_that_escape_the_base_directory_are_rejected():
    with tempfile.TemporaryDirectory() as tmp:
        storage = LocalFileStorage(tmp)
        for dangerous in ("../fora", "a/b", "/etc/passwd", "..", ".", ""):
            with pytest.raises(ValueError):
                storage.save(dangerous, b"x")


def test_dangerous_keys_are_rejected_on_read_and_delete_too():
    with tempfile.TemporaryDirectory() as tmp:
        storage = LocalFileStorage(tmp)
        with pytest.raises(ValueError):
            storage.read("../fora")
        with pytest.raises(ValueError):
            storage.delete("../fora")


def test_nothing_is_written_outside_the_base_directory():
    with tempfile.TemporaryDirectory() as tmp:
        base = os.path.join(tmp, "exames")
        storage = LocalFileStorage(base)
        with pytest.raises(ValueError):
            storage.save("../vazou", b"x")
        assert os.listdir(tmp) == ["exames"] and os.listdir(base) == []