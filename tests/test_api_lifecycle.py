from uuid import uuid4

from helpers import cleanup_user


def test_health_authentication_and_user_persistence(api):
    health = api.get("/api/health")
    assert health.status == 200
    assert health.json()["status"] == "ok"

    unauthorized = api.get("/api/users")
    assert unauthorized.status == 401
    assert unauthorized.json()["message"] == "Token requerido"

    email = f"pytest-{uuid4().hex}@example.com"
    password = "Test-Password-123!"
    account = {
        "name": "Pytest",
        "lastname": "Initial",
        "email": email,
        "password": password,
    }

    try:
        registration = api.post("/api/auth/register", data=account)
        assert registration.status == 201
        created = registration.json()[0]
        assert created["email"] == email
        assert "password" not in created

        invalid_login = api.post(
            "/api/auth/login",
            data={"email": email, "password": "Wrong-Password-123!"},
        )
        assert invalid_login.status == 401

        login = api.post("/api/auth/login", data={"email": email, "password": password})
        assert login.status == 200
        token = login.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        updated = api.put(
            f"/api/users/{created['id']}",
            headers=headers,
            data={"name": "Pytest", "lastname": "Updated"},
        )
        assert updated.status == 200

        persisted = api.get(f"/api/users/{created['id']}", headers=headers)
        assert persisted.status == 200
        assert persisted.json()["lastname"] == "Updated"

        deletion = api.delete(f"/api/users/{created['id']}", headers=headers)
        assert deletion.status == 200
        assert deletion.json()["message"] == "Usuario eliminado"
    finally:
        cleanup_user(api, email, password)
