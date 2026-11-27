# https://github.com/eternnoir/pyTelegramBotAPI
from auto_dismiss_async_bot import AutoDismissAsyncTeleBot
from middlewares.chat_id_middleware import RestrictChatMiddleware
from backend_client import BackendClient
from handlers import common, status, events, linking, users, catchall, start
from dataclasses import dataclass
import telebot.types
import logging
import asyncio
import re
import os
import os.path

class IncompleteConfiguration(Exception): pass

@dataclass(frozen=True)
class Config:
    telegram_token: str
    backend_url: str
    backend_api_token: str
    allowed_chat_ids: list[int]

def load_config() -> Config:
    telegram_token = os.getenv("TELEGRAM_TOKEN")
    backend_url = os.getenv("BACKEND_URL")
    backend_api_token = os.getenv("BACKEND_API_TOKEN")
    chat_id = os.getenv("CHAT_ID")
    whitelist_path = os.getenv("CHAT_ID_WHITELIST")

    if not telegram_token:
        raise IncompleteConfiguration("No TELEGRAM_TOKEN was provided")
    if not backend_api_token:
        raise IncompleteConfiguration("No BACKEND_API_TOKEN was provided")
    if not backend_url:
        raise IncompleteConfiguration("No BACKEND_URL was provided")

    allowed_chat_ids: list[int] = []
    if whitelist_path:
        allowed_chat_ids.extend(load_chat_id_whitelist_file(whitelist_path))
    if chat_id:
        try:
            allowed_chat_ids.append(int(chat_id))
        except ValueError:
            pass

    if not allowed_chat_ids:
        raise IncompleteConfiguration("no chat id(s) provided")

    return Config(
        telegram_token=telegram_token,
        backend_url=backend_url,
        backend_api_token=backend_api_token,
        allowed_chat_ids=allowed_chat_ids
    )

def load_chat_id_whitelist_file(filepath: str) -> list[int]:
    if not os.path.isfile(filepath):
        return []
    with open(filepath, "r") as f:
        return [int(num) for num in re.findall(r"\d+", f.read())]

config = load_config()

bot = AutoDismissAsyncTeleBot(config.telegram_token)
backend = BackendClient(config.backend_url, config.backend_api_token)
bot.setup_middleware(
    RestrictChatMiddleware(
        allowed_ids=config.allowed_chat_ids
    )
)

UNLINKED_COMMANDS = [
    *linking.COMMANDS_UNLINKED,
]

LINKED_COMMANDS = [
    *events.COMMANDS,
    *status.COMMANDS,
    *linking.COMMANDS_LINKED,
    *users.COMMANDS
]

async def set_default_commands():
    await bot.set_my_commands(
        commands=UNLINKED_COMMANDS,
        scope=telebot.types.BotCommandScopeDefault()
    )

async def set_linked_commands(chat_id: int):
    await bot.set_my_commands(
        commands=LINKED_COMMANDS,
        scope=telebot.types.BotCommandScopeChat(chat_id=chat_id)
    )

async def remove_linked_commands(chat_id: int):
    await bot.delete_my_commands(
        scope=telebot.types.BotCommandScopeChat(chat_id=chat_id)
    )

async def test_me() -> bool:
    me = await bot.get_me()
    if not me.is_bot:
        logging.error("Why on earth am I not a bot !?!?!?!?!")
        return False

    username = me.username
    first_name = me.first_name

    logging.info(f"Hello. My name is {username}, but you probably know me as {first_name}")
    return True

events.register(bot, backend)
status.register(bot)
linking.register(bot, backend, set_linked_commands, remove_linked_commands)
common.register(bot)
users.register(bot, backend)
catchall.register(bot)
start.register(bot, backend)

async def main():
    everything_ok = await test_me()
    if not everything_ok:
        return

    logging.info("Starting polling bot")
    await set_default_commands()
    for h in bot.callback_query_handlers:
        logging.info("CB handler: %s | filters=%s", h["function"].__name__, h["filters"])
    try:
        await bot.polling(non_stop=True)
    finally:
        await backend.close()

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(main())
