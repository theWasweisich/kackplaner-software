import logging.config
from dataclasses import dataclass
from typing import Awaitable, Callable
import time
from datetime import timedelta

from telebot.types import (
    CallbackQuery,
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    Message
)

CALLBACK_PREFIX = "me:"
CANCEL_CALLBACK = f"{CALLBACK_PREFIX}cancel"
PROMPT_TIMEOUT_SECONDS = int(timedelta(minutes=5).total_seconds())

RefreshMenu = Callable[[int, int], Awaitable[None]]

@dataclass(frozen=True)
class MenuItem:
    key: str
    label: str

    @property
    def callback_data(self):
        return f"{CALLBACK_PREFIX}{self.key}"

    def matches(self, call: CallbackQuery) -> bool:
        logging.info(f"MenuItem:matches : {repr(call.data)=} {repr(self.callback_data)}")
        return call.data == self.callback_data

@dataclass(frozen=True)
class PendingInput:
    key: str
    menu_message_id: int
    expires_at: float

class MenuState:
    _timeout: int
    _pending: dict[int, PendingInput]

    def __init__(self, timeout_seconds: int = PROMPT_TIMEOUT_SECONDS):
        self._timeout = timeout_seconds
        self._pending = {}

    def set(self, chat_id: int, key: str, menu_message_id: int) -> None:
        self._pending[chat_id] = PendingInput(
            key=key,
            menu_message_id=menu_message_id,
            expires_at=time.monotonic() + self._timeout
        )

    def get(self, chat_id: int) -> PendingInput | None:
        pending = self._pending.get(chat_id, None)
        if pending is None:
            return pending
        if time.monotonic() > pending.expires_at:
            self._pending.pop(chat_id, None)
            return None
        return pending

    def clear(self, chat_id: int) -> PendingInput | None:
        return self._pending.pop(chat_id, None)

    def is_pending(self, key: str) -> Callable[[Message], bool]:
        def predicate(message: Message) -> bool:
            pending = self.get(message.chat.id)
            if pending is None or pending.key != key:
                return False
            if (message.text or "").startswith("/"):
                self.clear(message.chat.id)
                return False
            return True

        return predicate

def build_menu_markup(items: list[MenuItem]) -> InlineKeyboardMarkup:
    markup = InlineKeyboardMarkup(row_width=2)
    markup.add(
        *(InlineKeyboardButton(item.label, callback_data=item.callback_data) for item in items)
    )
    return markup


def build_cancel_markup() -> InlineKeyboardMarkup:
    markup = InlineKeyboardMarkup()
    markup.add(InlineKeyboardButton("Cancel", callback_data=CANCEL_CALLBACK))
    return markup
