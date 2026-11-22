import re


def escape_markdown_v2(text: str) -> str:
    """Escapes strings for Telegram's strict MarkdownV2 formatting."""
    return re.sub(r'([_*\[\]()~`>#+\-=|{}.!])', r'\\\1', str(text))
