"""Regenerate the guild sprite using the current town art and anchor."""

from pathlib import Path
from runpy import run_path


if __name__ == '__main__':
    generator = run_path(str(Path(__file__).with_name('draw-town.py')))
    generator['house']('adventurer_guild').png(generator['OUT'] / 'adventurer_guild.png')
