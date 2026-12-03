def cleanup_user(api, email, password):
    login = api.post("/api/auth/login", data={"email": email, "password": password})
    if login.status != 200:
        return

    token = login.json()["token"]
    users = api.get("/api/users", headers={"Authorization": f"Bearer {token}"})
    if users.status != 200:
        raise AssertionError(f"Could not list users while cleaning up {email}: HTTP {users.status}")

    for user in users.json():
        if user["email"] == email:
            deletion = api.delete(
                f"/api/users/{user['id']}",
                headers={"Authorization": f"Bearer {token}"},
            )
            if deletion.status != 200:
                raise AssertionError(f"Could not delete test user {email}: HTTP {deletion.status}")
