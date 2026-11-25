import logging

from telebot.types import Message, CallbackQuery

from auto_dismiss_async_bot import AutoDismissAsyncTeleBot


def register(bot: AutoDismissAsyncTeleBot):
    @bot.message_handler(func=lambda message: True)
    async def catchall(message: Message):
        logging.info(f"Could not find a use for message id {message.id} from {message.chat.id} ({message.chat.username})")

    @bot.callback_query_handler(func=lambda call: True)
    async def catchall_query_callbacks(call: CallbackQuery):
        logging.info(f"Could not find a use for callbackQuery {call.id} ({call.data})")