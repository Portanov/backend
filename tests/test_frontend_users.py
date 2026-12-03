from uuid import uuid4

from playwright.sync_api import expect

from helpers import cleanup_user


def test_user_update_and_delete_are_persisted(page, api):
    email = f"users-ui-{uuid4().hex}@example.com"
    password = "Users-Password-123!"
    registration = api.post(
        "/api/auth/register",
        data={
            "name": "Before",
            "lastname": "Update",
            "email": email,
            "password": password,
        },
    )
    assert registration.status == 201
    user_id = registration.json()[0]["id"]

    try:
        page.locator("#login-email").fill(email)
        page.locator("#login-password").fill(password)
        page.get_by_test_id("login-submit").click()

        row = page.get_by_test_id(f"user-row-{user_id}")
        expect(row).to_be_visible()
        page.get_by_test_id(f"edit-user-{user_id}").click()
        page.get_by_test_id(f"edit-name-{user_id}").fill("After")
        page.get_by_test_id(f"edit-lastname-{user_id}").fill("Update")
        page.get_by_test_id(f"save-user-{user_id}").click()
        expect(page.get_by_role("status")).to_contain_text("se actualizaron")

        login = api.post("/api/auth/login", data={"email": email, "password": password})
        token = login.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}
        persisted = api.get(f"/api/users/{user_id}", headers=headers)
        assert persisted.status == 200
        assert persisted.json()["name"] == "After"

        page.on("dialog", lambda dialog: dialog.accept())
        page.get_by_test_id(f"delete-user-{user_id}").click()
        expect(page.get_by_test_id(f"user-row-{user_id}")).to_have_count(0)
        expect(page.get_by_role("status")).to_contain_text("Usuario eliminado")
        assert api.get(f"/api/users/{user_id}", headers=headers).status == 400
    finally:
        cleanup_user(api, email, password)
