from app.auth.passwords import hash_password, verify_password


def test_password_hash_is_not_plaintext_and_verifies() -> None:
    password = "correct-horse"
    stored = hash_password(password)
    assert stored != password
    assert stored.startswith("$argon2")
    assert verify_password(password, stored)
    assert not verify_password("wrong-horse", stored)
