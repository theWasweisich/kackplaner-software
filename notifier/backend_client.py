import logging
from typing import Any

import httpx
from datetime import datetime, timezone
from dataclasses import dataclass

@dataclass(frozen=True)
class MeResponse:
    id: int = -1
    username: str | None = ""
    displayName: str | None = ""


class UnlinkedIdentityError(Exception):
    """Raised when a Telegram chat ID is not lined to a user profile"""

class InvalidLinkCodeError(Exception):
    """Raised when the provided link code is invalid or expired."""

class BackendClient:
    def __init__(self, base_url: str, api_token: str):
        self._client = httpx.AsyncClient(
            base_url=base_url.rstrip("/") + "/",
            headers={"Authorization": f"Bearer {api_token}"},
            timeout=5.0
        )

    async def _request(
            self,
            method: str,
            path: str,
            chat_id: int | None = None,
            **kwargs,
    ) -> httpx.Response:
        headers = dict(kwargs.pop("headers", {}))
        if chat_id is not None:
            headers["X-External-Id"] = str(chat_id)

        res = await self._client.request(method, path.lstrip("/"), headers=headers, **kwargs)

        if res.status_code == 404:
            try:
                if res.json().get("code") == "UNLINKED_IDENTITY":
                    raise UnlinkedIdentityError()
            except ValueError:
                pass

        res.raise_for_status()
        return res

    async def get_days_since_last_event(self, chat_id: int) -> int | None:
        try:
            res = await self._request(
                "GET",
                "/kackevent/latest/date",
                chat_id=chat_id,
            )
            latest_date = res.json().get("latestDate")
            if not latest_date:
                return None

            last_dt = datetime.fromisoformat(latest_date)
            today = datetime.now(timezone.utc)
            days_since_event = (today - last_dt).days

            logging.info(f"Calculating days since last event! {repr(last_dt)=} {repr(today)=} {days_since_event=}")

            return max(0, days_since_event)
        except UnlinkedIdentityError:
            raise
        except httpx.HTTPStatusError as e:
            logging.error(f"Backend returned {e.response.status_code} for {chat_id}: {e.response.text}")
            return None
        except httpx.HTTPError as e:
            logging.error(f"Backend failed for chat {chat_id}: {e}")
            return None

    async def link_account(self, chat_id: int, code: str) -> str | None:
        try:
            res = await self._request(
                "POST",
                "/identities/link",
                json={ "code": code.strip(), "externalId": str(chat_id) },
            )
            return res.json().get("username")
        except httpx.HTTPStatusError as e:
            logging.error(f"Link request failed for chat {chat_id}: {e} ({e.response.text})")
            if e.response.status_code == 400:
                raise InvalidLinkCodeError() from e
            return None
        except (httpx.HTTPError, ValueError) as e:
            logging.error(f"Link request failed for chat {chat_id}: {e}")
            return None

    async def unlink_account(self, chat_id: int) -> bool | None:
        try:
            res = await self._request(
                "POST",
                "/identities/unlink",
                json={ "externalId": str(chat_id) },
            )
            return res.status_code == 200
        except httpx.HTTPStatusError as e:
            logging.error(f"Unlink request failed for chat {chat_id}: {e}")
            return None
        except (httpx.HTTPError, ValueError) as e:
            logging.error(f"Unlink request failed for chat {chat_id}: {e}")
            return None

    async def me(self, chat_id: int) -> MeResponse | None:
        try:
            res = await self._request(
                "GET",
                "/users/me",
                chat_id
            )
            response: dict[str, Any] = res.json()
            logging.info(response)

            _id = response.get("id", -1)
            username = response.get("username", None)
            displayName = response.get("displayName", None)

            if not username:
                username = ""
            if not displayName:
                displayName = ""

            return MeResponse(
                id=_id,
                username=username,
                displayName=displayName,
            )
        except httpx.HTTPStatusError as e:
            logging.error(f"Me request failed for chat {chat_id}: {e} ({e.response.text})")
        except httpx.HTTPError as e:
            logging.error(f"Me request failed for chat {chat_id}: {e}")

    async def close(self):
        await self._client.aclose()

    async def set_display_name(self, chat_id: int, display_name: str):
        try:
            res = await self._request(
                "PATCH",
                "/users/me",
                chat_id=chat_id,
                json={"displayName": display_name},
            )
            return res.is_success
        except UnlinkedIdentityError:
            raise
        except httpx.HTTPStatusError as e:
            logging.error(f"Set display name failed for chat {chat_id}: {e} ({e.response.text})")
            return False
        except httpx.HTTPError as e:
            logging.error(f"Set display name failed for chat {chat_id}: {e}")
            return False

    async def set_profile_picture(self, chat_id: int, image_bytes: bytes) -> bool:
        try:
            res = await self._request(
                "PUT",
                "/users/me/profile-picture",
                chat_id=chat_id,
                content=image_bytes,
                headers={
                    "Content-Type": "image/jpeg"
                },
            )
            return res.is_success
        except UnlinkedIdentityError:
            raise
        except httpx.HTTPStatusError as e:
            logging.error(f"Set profile picture failed for chat {chat_id}: {e} ({e.response.text})")
            return False
