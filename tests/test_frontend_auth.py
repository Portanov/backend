from uuid import uuid4

from playwright.sync_api import expect

from helpers import cleanup_user


def test_registration_login_and_authentication_error(page, api):
    email = f"browser-{uuid4().hex}@example.com"
    password = "Browser-Password-123!"

    try:
        expect(page.get_by_role("heading", name="Iniciar sesión")).to_be_visible()
        page.get_by_label("Nombre", exact=True).fill("Browser")
        page.get_by_label("Apellido", exact=True).fill("Journey")
        page.locator("#register-email").fill(email)
        page.locator("#register-password").fill(password)
        page.get_by_test_id("register-submit").click()
        expect(page.get_by_role("status")).to_contain_text("Cuenta creada")

        page.locator("#login-email").fill(email)
        page.locator("#login-password").fill("Wrong-Password-123!")
        page.get_by_test_id("login-submit").click()
        expect(page.get_by_role("status")).to_contain_text("Credenciales inválidas")
        expect(page.locator("#auth-view")).to_be_visible()

        page.locator("#login-password").fill(password)
        page.get_by_test_id("login-submit").click()
        expect(page.get_by_role("heading", name="Usuarios registrados")).to_be_visible()
        expect(page.get_by_text(email, exact=True)).to_be_visible()
        expect(page.get_by_text("Browser Journey", exact=True)).to_be_visible()
    finally:
        cleanup_user(api, email, password)
