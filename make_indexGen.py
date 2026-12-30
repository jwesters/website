#!/usr/bin/env python3
'''
make_indexGen.py

Generate a polished static index page for jwesters.github.io/website or a similar folder tree.

What this version does differently:
- Groups apps by purpose, using the reorganized repository folders as the primary source of truth.
- Keeps a Recent Changes section at the bottom.
- Keeps an optional repository-folder view at the bottom for maintenance.
- Excludes root-level files by default, matching the previous generator.
- Always excludes source.html files from generated indexes.
- Labels index.html links with the page's HTML title instead of "Index".
- Can hide filenames containing "nsfw" with --hide-nsfw.
- Also writes an education-only indexEDU.html by default.
- Automatically writes sitemap.xml for Google discovery.
- Detects Physical Education (PE) resources from folders, filenames and HTML titles.
- Always keeps NSFW filenames/paths out of indexEDU.html.
- Uses only the Python standard library (Git is optional for --recent-source git).
- Keeps exact app overrides and secondary search tags in this Python file; no external catalog required.
- Writes index_audit.json only when a problem needs review and removes stale clean reports.
- Reviews generic or mismatched app icons, broad categories, and recently changed unreviewed entries.
- Uses purpose-specific overrides for reviewed apps, including versioned folders.
- Separates dice games from classic board games, with new racing, geography, astronomy and reference sections.
- Classification works with the folder reorganization completed in November 2026.
- Can build audit-only: python make_indexGen.py --audit-only
- Can use committed timestamps: python make_indexGen.py --recent-source git

Examples:
  python make_indexGen.py
  python make_indexGen.py --root .
  python make_indexGen.py --root "C:\\Users\\you\\Documents\\website"
  python make_indexGen.py --ext .html --ext .pdf
  python make_indexGen.py --exclude-dir .git --exclude-dir node_modules
  python make_indexGen.py --hide-nsfw
  python make_indexGen.py --out index.html
  python make_indexGen.py --no-folder-view
'''

from __future__ import annotations

import argparse
import codecs
import collections
import hashlib
import json
import subprocess
import os
import re
import time
from functools import lru_cache
from dataclasses import dataclass, field
from typing import Any
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Dict, Iterable, List, Sequence, Tuple
from urllib.parse import quote, urlsplit
import xml.etree.ElementTree as ET


# ---------------------------------------------------------------------------
# Icons
# ---------------------------------------------------------------------------

# Exact file/folder icon overrides. These are used before keyword rules.
CUSTOM_ICONS = {'BillboardNumberOne.html': '🎵',
 'Yahtzee.html': '🎲',
 'yahtzee.html': '🎲',
 'HockeyStats.html': '🏒',
 'RealCityOrNot.html': '🌆',
 'SoccerStats.html': '⚽',
 'WeightGame.html': '⚖️',
 'binaryDLE.html': '💾',
 'CanPrices.html': '🥫',
 'CityPop.html': '🌆',
 'polygon_guess.html': '🔷',
 'truth_or_bologna.html': '🤔',
 'Acrostic-Poem-Builder.html': '📝',
 'create_a_wordle.html': '🟩',
 'fry-speak-check-300.html': '🗣️',
 'haiku-checker.html': '🌸',
 'PWIM_Shareable_Link_Annotator.html': '🖼️',
 'RAFT_Randomizer.html': '🎲',
 'word_scrambler_maker.html': '🔤',
 '10frames.html': '🧮',
 'magic-square-generator.html': '🔢',
 'Math_Questions_Generator.html': '❓',
 'dice_roller.html': '🎲',
 'Random_Card.html': '🃏',
 'attendance_maker.html': '✅',
 'draw_from_memory.html': '🧠',
 'ELA6_practice_site.html': '📚',
 'grade5_science.html': '🔬',
 'pitch_higher_quiz.html': '🎼',
 'QR_Creator.html': '🔳',
 'random_group_maker_offline.html': '👥',
 'rorschach.html': '🪞',
 'scattergories.html': '💡',
 'science6_practice_site.html': '🧪',
 'word_cloud_builder.html': '☁️',
 'WordSearchGenerator.html': '🔎',
 'anti-dots-and-boxes.html': '◻️',
 'antiSOS.html': '🆘',
 'Ataxx_Clone.html': '⚔️',
 'black-hole.html': '⚫',
 'bomb_hunt_minesweeper.html': '💣',
 'bridgit.html': '🌉',
 'classic_minesweeper.html': '💣',
 'dots-and-boxes.html': '◼️',
 'HexaSudoku.html': '🔢',
 'HexVariants.html': '⬡',
 'hold-the-line.html': '📏',
 'NIM.html': '🪙',
 'Obstruction.html': '🚧',
 'ShikakuBlanks.html': '▭',
 'tetromino-battleship.html': '🚢',
 'exact-four-10x10.html': '4️⃣',
 'expandable-tic-tac-toe-4inarow.html': '❌',
 'order-and-chaos.html': '🔀',
 'row_call.html': '📣',
 'antiSimon.html': '🔁',
 'CrazyJezzball.html': '⚪',
 'drop67.html': '🧱',
 'ghost_vs_pacman.html': '👻',
 'LineDraw.html': '✏️',
 'pong.html': '🏓',
 'SIM.html': '🧠',
 'Wheel_Of_Fortune.html': '🎡',
 'word-ladder.html': '🪜',
 'Typing_Test.html': '⌨️',
 'Rotate_Tetris.html': '🧱',
 'Tetris_Left_to_Right.html': '🧱',
 'Tetris_No_Rotate.html': '🧱',
 'Tetris_Random.html': '🧱',
 'Tetris_Reverse_Gravity.html': '🧱',
 'Tetris_Right_to_Left.html': '🧱',
 'DLE_and_ThisOrThat_Games': '🟩',
 'Math_Games': '➗',
 'Misc': '🧰',
 'Misc_Games': '🎮',
 'Tetris_Games': '🧱',
 'SnakesAndLadders.html': '🎲',
 'snakes_and_ladders.html': '🎲',
 'Go.html': '⚫',
 'go_game.html': '⚫',
 'Scrabble.html': '🔠',
 'scrabble_like_game.html': '🔠',
 'ascii_art_generator.html': '🖼️',
 'Image_to_ASCII_Art.html': '🎨',
 'Pool-ball Drop Stack.html': '🎱',
 'pool_ball_drop_stack.html': '🎱',
 'Paint_Maze_Arcade.html': '🎨',
 'paint_maze_arcade.html': '🎨',
 'Arrow_Escape.html': '🏹',
 'arrow_escape.html': '🏹',
 'Stacker.html': '🧱',
 'autorunner.html': '🏃',
 'snake.html': '🐍',
 'word_definition_quiz.html': '📚',
 'image_to_ascii_art.html': '🎨',
 'Teacher_Tools': '🍎',
 'Subject_Specific': '📚',
 'Art Related': '🎨',
 'Epub_Reader': '📚',
 'Music': '🎵',
 'Ear_Training': '👂',
 'ArcadeGames': '🕹️',
 'CardGames': '🃏',
 'Card_Games': '🃏',
 'cardgames': '🃏',
 'card_games': '🃏',
 'ChessGames': '♟️',
 'Strategy_Games': '♟️',
 'WordGames': '🔤',
 'SubjectTests': '📝',
 'ELA': '📚',
 'Science': '🔬',
 'Math': '➗',
 'Mazes': '🧩',
 'Hangman': '🪓',
 'BillboardNumberOnes': '🎵',
 'HockeyStats': '🏒',
 'RealCityOrNot': '🌆',
 'SoccerStats': '⚽',
 'WeightGame': '⚖️',
 'TicTacToeGames': '❌',
 'MathBingo': '🎟️',
 'MathFacts': '⏱️',
 'Random': '🎲',
 'Shikaku': '▭',
 'typing_tetris': '⌨️',
 'Scrabble100': '🔠',
 'BingoCardGenerator.html': '🎟️',
 'MathBingo.html': '🎟️',
 'FactsCountDown.html': '⏱️',
 'FactsCountUp.html': '⏱️',
 'AlgFactsCountUp.html': '𝑥',
 'multiplication_practice_app.html': '✖️',
 'Division_2_and_3.html': '➗',
 'Multi_2_and_3.html': '✖️',
 'Four_Facts_Race_Time.html': '⏱️',
 'OperationMemory.html': '🧠',
 'OperationsGames.html': '➕',
 'input_output_machine_numbers.html': '🔁',
 'input_output_machine.html': '🔁',
 '15-TicTacToe.html': '❌',
 '7dice.html': '🎲',
 'CartesianTicTacToe.html': '📍',
 'decimal_guess_number.html': '🔢',
 'Dice_Grid_Game.html': '🎲',
 'Divisibility-rules-2-10.html': '➗',
 'lying_guess_number.html': '🤥',
 'Math-Crossword.html': '➗',
 'PEDMASgame.html': '🧮',
 'target_number_golf.html': '⛳',
 'Telling_Time.html': '⏰',
 'blank_comic_strip_generator.html': '💬',
 'pointillism_art_maker.html': '🖌️',
 'reveal_color_app.html': '🌈',
 'Epub_Reader.html': '📖',
 'Mobile-Epub_Reader.html': '📱',
 'clickable_aac_word_board.html': '🗣️',
 'madlib_story_maker.html': '✍️',
 'major-system-quiz.html': '🧠',
 'mandala_generator.html': '🌸',
 'oblique_strategies.html': '🎴',
 'Tabata_Maker.html': '⏲️',
 'typing-test.html': '⌨️',
 'breathing_voice_reordered.html': '🫁',
 'alive_for.html': '⏳',
 'build_the_chord.html': '🎹',
 'chord_ear_training.html': '👂',
 'chord_progression_trainer.html': '🎼',
 'ear_training_suite.html': '🎧',
 'interval_ear_training.html': '📏',
 'melody_dictation.html': '🎶',
 'mode_recognition.html': '🎵',
 'note_in_chord.html': '🎹',
 'scale_recognition.html': '🎼',
 'guitar_chord_finder.html': '🎸',
 'guitar_scale_mapper.html': '🎸',
 'ukulele_chord_finder.html': '🪕',
 'ball_runner.html': '🏃',
 'multi-pool_ball_drop_stack.html': '🎱',
 'sky_stacker_endless.html': '🏗️',
 'snake_game.html': '🐍',
 'target_practice_game.html': '🎯',
 'knight-tour-multiplayer.html': '♞',
 'knights-tour-blocked.html': '♞',
 'local_chess_with_cpu.html': '♟️',
 'misere-chess-self-checkmate.html': '♔',
 'misere-chess960-self-checkmate.html': '♔',
 'numdle.html': '🔢',
 'Hangman.html': '🪓',
 'Maze_Creator.html': '🧩',
 'Maze_Creator_Game.html': '🧩',
 'Shikaku.html': '▭',
 'Shikaku_Level_Progression.html': '▭',
 'Go_Local.html': '⚫',
 'hex_merge.html': '⬡',
 'rabbit_hunt.html': '🐇',
 'Tetris_Targets.html': '🎯',
 'ultimate_tic_tac_toe.html': '❌',
 'ultimate_tic_tac_toe_4x4_3inarow.html': '❌',
 'ultimate_tic_tac_toe_5x5.html': '❌',
 'TicTacToe_7x7.html': '❌',
 'Scrabble100.html': '🔠',
 'unusual_words_game.html': '📚',
 'Word_Maker_Game.html': '🔤',
 'word_memory_challenge.html': '🧠',
 'number_memory_challenge.html': '🧠',
 'Canada_Click_Challenge.html': '🇨🇦',
 'World_Click_Challenge.html': '🌍',
 'checkers_game.html': '🔴',
 'Snakes_And_Ladders.html': '🎲',
 'Timer_Accuracy.html': '⏱️',
 'moon_phases_tutorial_quiz.html': '🌙',
 'Spelling-Test-Audio.html': '🔊',
 'Grade3_Math.html': '➗',
 'Grade5_Math.html': '➗',
 'Grade5_Science.html': '🔬',
 'Grade5_Social.html': '🌎',
 'Grade5_ELA.html': '📚',
 'Grade6_ELA.html': '📚',
 'Grade6_Math.html': '➗',
 'Grade6_Science.html': '🔬',
 'Grade6_Social.html': '🌎',
 'Creative_Tools': '🎨',
 'Learning_Reference': '📘',
 'Sports_Fitness': '🏃',
 'Utilities': '🛠️',
 'Generators': '⚙️',
 'Simulations': '🧪',
 'Accessibility_Communication': '🗣️',
 'Classroom_Utilities': '🍎',
 'Documents_Files': '📄',
 'Web_Sharing': '🔗',
 'Reading': '📖',
 'Wellness': '🫁',
 'Audio': '🔊',
 'Basketball': '🏀',
 'Fitness_Tools': '🏃',
 'Driver_Education': '🚗',
 'MemoryGames': '🧠',
 'Firework_Chemistry_Lab.html': '🎆',
 'Nuclear_Consequences_Educational_Map.html': '☢️',
 'Link_Card.html': '🔗',
 'Bingo_Caller.html': '🎟️'}

CUSTOM_ICONS_CASEFOLD = {name.casefold(): symbol for name, symbol in CUSTOM_ICONS.items()}

# Reviewed app icons. These match normalized app names, regardless of whether
# the app uses a single HTML file or an index.html inside a dedicated folder.
# Spaces, underscores, hyphens, CamelCase, and conventional version suffixes
# are supported. Add a path-specific "icon" to EMBEDDED_CATALOG_DATA["apps"]
# when two different apps have the same name and require different icons.
APP_NAME_ICONS = {
    # Dice / arcade / strategy games.
    "Piggy": "🎲",
    "Piggy Dice": "🎲",
    "Piggy Dice Game": "🎲",
    "Farkle": "🎲",
    "Farkle Dice": "🎲",
    "Farkle Dice Game": "🎲",
    "Shut the Box": "🎲",
    "Shut the Box Dice": "🎲",
    "Ship Captain and Crew": "🎲",
    "Ship Captain Crew": "🎲",
    "Ship Captain and Crew Dice": "🎲",
    "Ship Captain Crew Dice": "🎲",
    "Bomb Blitz": "💣",
    "BoxBall": "🟦",
    "Tank Battle Reloaded": "💥",
    "Pocket Mayor": "🏙️",
    "Fairway Classic": "⛳",
    "Klotski": "🧩",
    "Klotski Sliding Blocks": "🧩",
    "One Peg Left": "🔴",
    "Neon Tower": "⚡",
    "Dinosaur Dodge": "🦖",
    "Airplane Race": "✈️",
    "Airplane Race Game": "✈️",
    "Juggling": "🤹",
    "Juggling Game": "🤹",
    "Match 3": "💎",
    "Brick Breaker Rotate": "🧱",
    "Kiwi Down Under": "🥝",
    "Summit Sprint": "🏔️",
    "Red Light Green Light": "🚦",
    "Shell Ya": "🐚",
    "POP A THON": "🎈",
    "Speed Tiles": "⚡",
    "Connect 4": "🔴",
    "Connect 4 Game": "🔴",
    "Connect 4 Multiplayer": "🔴",
    "Connect Four": "🔴",
    "Connect Four Game": "🔴",
    "Connect Four Multiplayer": "🔴",
    "Cliff Dive": "🌊",
    # Teaching apps and utilities.
    "Number Line Explorer": "📏",
    "Palindrome Lab": "🔁",
    "Bill Nye the Science Guy": "🔬",
    "Bill Nye the Science Guy Video Assignment Creator": "🔬",
    "Bill Nye Video Assignment Creator": "🔬",
    "The Magic School Bus": "🚌",
    "The Magic School Bus Video Assignment Creator": "🚌",
    "Magic School Bus Video Assignment Creator": "🚌",
    "The Magic School Assignment Creator": "🚌",
    "Magic School Assignment Creator": "🚌",
    "Spinning Wheel": "🎡",
    "Periodic Element Explorer": "⚛️",
    "Periodic Compound Builder": "🧪",
    "Fraction Archery": "🏹",
    "Fraction Archery Rational Numbers": "🏹",
    "Alberta Curriculum I Can Statements": "📋",
    "Alberta I Can Statements": "📋",
    "WordPrefect": "📝",
    "WordPrefect 6.x": "📝",
    "WordPrefect 6.x Web": "📝",
    "ArcadeWeaver Studio": "🎮",
    "ArcadeWeaver Studio Offline Game Creator": "🎮",
    # Newer apps (only affect them if they are found during a scan).
    "Timber Tower": "🪵",
    "Twin Stack": "🧱",
    "Cash Please": "💵",
    "Tournament Creator": "🏆",
    "Noise Meter": "🔊",
    "Double Cross": "🧩",
    "Palindrome Builder": "🔤",
    "Street Trader": "💰",
    "Domino Simulator": "🁣",
    "Domino Sandbox": "🁣",
}

# App-name category overrides are deliberately narrow, so a dice game is
# categorized correctly even if it lives in a general arcade or card folder.
DICE_GAME_CATEGORY = ("Strategy, Board & Logic Games", "Dice Games")
APP_NAME_CATEGORIES = {
    name: DICE_GAME_CATEGORY
    for name in ("Piggy", "Piggy Dice", "Piggy Dice Game",
                 "Farkle", "Farkle Dice", "Farkle Dice Game",
                 "Shut the Box", "Shut the Box Dice",
                 "Ship Captain and Crew", "Ship Captain Crew",
                 "Ship Captain and Crew Dice", "Ship Captain Crew Dice", "Fifty",
                 "Fifty Dice", "Fifty Dice Game", "Yahtzee")
}

BOWLING_APPS = ("Pinfall", "Pinfall Bowling", "Pinfall 3D", "Pinfall 3D Bowling")
for _name in BOWLING_APPS:
    APP_NAME_ICONS[_name] = "🎳"
    APP_NAME_CATEGORIES[_name] = ("Arcade & Action Games", "Sports Games")


# Manually reviewed site entries. A compact name matches the same app when
# saved as a standalone file, a versioned folder, or a folder/index.html.
# Use the embedded path catalog for any genuinely different app with the
# same name. Keep icons and category overrides together in this section.
ARCADE_CATEGORY = "Arcade & Action Games"
STRATEGY_CATEGORY = "Strategy, Board & Logic Games"
WORD_CATEGORY = "Word, Trivia & Quiz Games"
SCIENCE_CATEGORY = "Science & Social Studies"
REVIEWED_APP_GROUPS = [
    (ARCADE_CATEGORY, "Simulation & Sandbox Games", {
        "Pocket Mayor": "🏙️", "Domino Lab": "🁣", "Domino Simulator": "🁣",
        "Domino Sandbox": "🁣", "Street Trader": "💰",
    }),
    (ARCADE_CATEGORY, "Sports Games", {
        "Pong": "🏓", "Dirt Rush": "🏍️", "Bankshot": "🥌", "Rebound": "🥌",
        "Home Run Derby": "⚾", "Skate Free": "🛹", "Snowboard Free": "🏂",
        "Volley Clash": "🏐", "Arcade Volleyball": "🏐", "Pinfall": "🎳",
        "Fairway Classic": "⛳", "Croquet Club": "🏑", "Cliff Dive": "🌊", "Golfbound": "🏌",
        "Janky Mini Golf": "⛳", "Mini Golf": "⛳", "Neon Eight Pool": "🎱",
    }),
    (ARCADE_CATEGORY, "Platform & Runner Games", {
        "Ball Runner": "🏃", "Parkour Runner": "🏃", "Summit Sprint": "🏔️",
    }),
    (ARCADE_CATEGORY, "Physics & Skill Games", {
        "Timer Accuracy": "⏱️", "Juggling": "🤹", "Juggling Game": "🤹",
        "Timber Tower": "🪵", "Bottle Flip": "🍾",
    }),
    (ARCADE_CATEGORY, "Tetris & Falling Blocks", {
        "Twin Stack": "🧱", "Capsule Clash": "💊", "Drop 67": "🧱",
        "Pool Ball Drop Stack": "🎱", "Multi Pool Ball Drop Stack": "🎱",
        "Pool Ball Plus Minus Drop": "🎱",
    }),
    (ARCADE_CATEGORY, "Racing Games", {
        "Rollbound": "🏁", "Airplane Race": "✈️", "Airplane Race Game": "✈️",
    }),
    (STRATEGY_CATEGORY, "Logic & Number Puzzles", {
        "Match 3": "💎", "Classic Minesweeper": "💣", "Bomb Hunt Minesweeper": "💣",
        "Little Mysteries": "🔎", "ShapeFit": "🧩", "Shape Fit": "🧩",
        "Meowdoku": "🐱", "Klotski": "🧩", "Klotski Sliding Blocks": "🧩",
        "One Peg Left": "🔴", "Hex Merge": "⬡",
    }),
    (STRATEGY_CATEGORY, "Abstract Strategy Games", {"Warheads SE": "💥", "Warheads": "💥"}),
    (STRATEGY_CATEGORY, "Classic Board Games", {
        "Checkers Game": "🔴", "Checkers": "🔴", "Snakes and Ladders": "🎲",
    }),
    (*DICE_GAME_CATEGORY, {name: "🎲" for name in APP_NAME_CATEGORIES
                           if APP_NAME_CATEGORIES[name] == DICE_GAME_CATEGORY}),
    (WORD_CATEGORY, "Memory Games", {"Simon Wheel Game": "🧠", "Anti Simon": "🧠"}),
    (WORD_CATEGORY, "Word Games", {
        "PolyCross": "🔤", "Poly Cross": "🔤", "Last Letters": "🔠",
        "Double Cross": "🧩", "Palindrome Builder": "🔤", "Boggle Game": "🔤",
    }),
    (WORD_CATEGORY, "Trivia & Guessing Games", {
        "Geography Trivia Game": "🌍", "Music Trivia Board": "🎵",
    }),
    ("Literacy & ELA", "Typing & Keyboarding", {"Typing Tetris": "⌨️"}),
    ("Literacy & ELA", "Word Work Generators", {"Palindrome Lab": "🔤"}),
    ("Math & Numeracy", "Skill Practice", {
        "Divisibility Rules 2 to 10": "➗", "Divisibility Rules 2 10": "➗",
    }),
    ("Math & Numeracy", "Math Games", {
        "Potion Panic": "🧪", "Rational Rift": "➗", "Shape Split": "📐",
        "Shut Your Pie Hole": "🥧", "Coin Count Challenge": "🪙",
        "Math Crossword": "🧩", "Cash Please": "💵",
    }),
    ("Math & Numeracy", "Concept Explorers & Lessons", {"Fraction Studio": "🍕"}),
    (SCIENCE_CATEGORY, "Astronomy & Space", {
        "Daylight Explorer": "☀️", "Moonlight Explorer": "🌙", "Shadow Explorer": "🌤️",
        "Solar Explorer": "☀️", "Moon Phases Tutorial Quiz": "🌙",
        "Sun & Moon Explorer": "🌗", "Sun and Moon Explorer": "🌗",
        "Sun Moon Explorer": "🌗",
    }),
    (SCIENCE_CATEGORY, "Geography & Earth Science", {
        "Time Zone Explorer": "🕒", "Timezone Explorer": "🕒", "Earth Explorer": "🌎",
        "World Explorer": "🗺️", "Population Explorer": "👥",
    }),
    ("Music & Ear Training", "Music Analysis & Reference", {
        "Music Explorer": "🎵", "Billboard Music Metadata": "🎵",
        "Billboard Top 100 Analyzer": "🎵",
    }),
    ("Music & Ear Training", "MIDI & Music Creation", {"MIDI Drum Pattern Maker": "🥁"}),
    ("Music & Ear Training", "Music Theory & Instruments", {"Harmonic Chord Builder": "🎹"}),
    ("Art, Media & Creation", "Art & Image Tools", {
        "Colouring Page Creator": "🖍️", "Coloring Page Creator": "🖍️",
        "Ransom Letter Generator": "✂️",
    }),
    ("Teacher Tools", "Printable Generators", {
        "Circle Graph Generator": "📊", "Graph Paper Generator": "📐",
    }),
    ("Teacher Tools", "Tournament & Event Management", {
        "Tournament Creator": "🏆", "Tournament Bracket Maker": "🏆",
    }),
    ("Teacher Tools", "Classroom Management", {"Noise Meter": "🔊"}),
    ("Utilities & Tools", "Audio & Video Tools", {
        "YouTube Transcript Extractor": "📝", "YouTube Transcript App": "📝",
    }),
    ("Utilities & Tools", "Audio Tools", {"Audiobook Builder": "🎧"}),
    ("Utilities & Tools", "Document & File Tools", {
        "HEIC to JPG Batch Converter": "🖼️", "To JPEG Converter": "🖼️",
    }),
]
for _category, _subcategory, _apps in REVIEWED_APP_GROUPS:
    for _app, _icon in _apps.items():
        APP_NAME_ICONS[_app] = _icon
        APP_NAME_CATEGORIES[_app] = (_category, _subcategory)

# Owner-confirmed audit resolutions. Exact app identities ensure these
# icons and categories follow the apps even if their folders are moved.
for _category, _subcategory, _apps in [
    ("Math & Numeracy", "Math Generators", {"Alberta Math Review": "🧮"}),
    ("Utilities & Tools", "Document & File Tools", {
        "Local PDF Utility": "📑", "PowerPoint Compressor": "📊",
    }),
    ("Art, Media & Creation", "Creative Generators", {"NSFW Metal Band Name": "🤘"}),
    (ARCADE_CATEGORY, "Classic Arcade", {
        "Bouncing Balls Breaker": "🫧", "Drop Dash": "⬇️",
        "Jak's Game The Amazing Spider Dude": "🕷️",
        "NSFW Steady Stream": "💦", "Speed Tracer": "✏️",
    }),
    (STRATEGY_CATEGORY, "Mazes & Logic Puzzles", {"3D Maze Game": "🧩"}),
]:
    for _app, _icon in _apps.items():
        APP_NAME_ICONS[_app] = _icon
        APP_NAME_CATEGORIES[_app] = (_category, _subcategory)

# Icon-only reviews keep the existing otherwise appropriate categories.
APP_NAME_ICONS.update({
    "RAFT Randomizer": "✍️", "Green Blade": "⚔️", "Red Light Green Light": "🚦",
    "Fraction Archery": "🏹", "Fraction Archery Rational Numbers": "🏹",
    "Spinning Wheel": "🎡", "Sixty Seven Drop": "🧱",
})


# Keyword rules. Longest keyword match wins.
ICON_RULES = [('canadian', '🇨🇦'),
 ('canada', '🇨🇦'),
 ('yahtzee', '🎲'),
 ('multiplication', '✖️'),
 ('division', '➗'),
 ('bingo', '🎟️'),
 ('facts', '⏱️'),
 ('crossword', '🧩'),
 ('target_number', '🎯'),
 ('telling_time', '⏰'),
 ('moon_phase', '🌙'),
 ('moon', '🌙'),
 ('comic', '💬'),
 ('speech', '💬'),
 ('bubble', '💬'),
 ('pointillism', '🖌️'),
 ('mandala', '🌸'),
 ('reveal_color', '🌈'),
 ('color', '🌈'),
 ('epub', '📚'),
 ('madlib', '✍️'),
 ('mad_lib', '✍️'),
 ('aac', '🗣️'),
 ('audio', '🔊'),
 ('ear_training', '👂'),
 ('chord', '🎹'),
 ('scale', '🎼'),
 ('interval', '📏'),
 ('melody', '🎶'),
 ('mode', '🎵'),
 ('guitar', '🎸'),
 ('ukulele', '🪕'),
 ('tabata', '⏲️'),
 ('timer', '⏱️'),
 ('breathing', '🫁'),
 ('alive', '⏳'),
 ('checkers', '🔴'),
 ('target_practice', '🎯'),
 ('world_click', '🌍'),
 ('canada_click', '🗺️'),
 ('ultimate', '❌'),
 ('hex', '⬡'),
 ('rabbit', '🐇'),
 ('jezzball', '⚪'),
 ('sky', '🏗️'),
 ('attendance', '✅'),
 ('science', '🔬'),
 ('experiment', '🧪'),
 ('weather', '⛅'),
 ('climate', '🌦️'),
 ('coding', '💻'),
 ('computer', '💻'),
 ('binary', '💾'),
 ('algorithm', '⚙️'),
 ('input_output', '🔁'),
 ('input-output', '🔁'),
 ('input output', '🔁'),
 ('divisibility', '➗'),
 ('decimal', '🔢'),
 ('fraction', '➗'),
 ('algebra', '🧮'),
 ('polygon', '🔷'),
 ('cartesian', '📍'),
 ('operations', '➕'),
 ('pedmas', '🧮'),
 ('number', '🔢'),
 ('count', '🔢'),
 ('math', '➗'),
 ('dice', '🎲'),
 ('spelling', '✎'),
 ('acrostic', '📝'),
 ('haiku', '🌸'),
 ('wordsearch', '🔎'),
 ('word_search', '🔎'),
 ('wordle', '🟩'),
 ('word', '🔤'),
 ('reading', '📖'),
 ('writing', '✍️'),
 ('ela', '📚'),
 ('vocab', '🧠'),
 ('poem', '📝'),
 ('scrambler', '🔤'),
 ('raft', '📝'),
 ('word_cloud', '☁️'),
 ('cloud', '☁️'),
 ('qr_creator', '🔳'),
 ('qrcode', '🔳'),
 ('qr', '🔳'),
 ('image', '🖼️'),
 ('annotator', '🖍️'),
 ('generator', '⚙️'),
 ('creator', '🛠️'),
 ('builder', '🧰'),
 ('tool', '🛠️'),
 ('randomizer', '🎲'),
 ('tetris', '🧱'),
 ('kolumn', '🧱'),
 ('tetromino', '🧱'),
 ('hangman', '🪓'),
 ('maze', '🧩'),
 ('sudoku', '🔢'),
 ('shikaku', '▭'),
 ('minesweeper', '💣'),
 ('battleship', '🚢'),
 ('tictactoe', '❌'),
 ('tic_tac_toe', '❌'),
 ('tic-tac-toe', '❌'),
 ('chess', '♔'),
 ('knight', '♞'),
 ('cardgames', '🃏'),
 ('card_games', '🃏'),
 ('card-games', '🃏'),
 ('solitaire', '🃏'),
 ('card', '🃏'),
 ('deck', '🃏'),
 ('game', '🎮'),
 ('play', '🎮'),
 ('puzzle', '🧩'),
 ('simon', '🔁'),
 ('fortune', '🎡'),
 ('pacman', '👻'),
 ('ghost', '👻'),
 ('pong', '🏓'),
 ('billboard', '🎵'),
 ('pitch', '🎼'),
 ('hockey', '🏒'),
 ('soccer', '⚽'),
 ('city', '🌆'),
 ('weight', '⚖️'),
 ('time', '⏰'),
 ('clock', '⏰'),
 ('pool', '🎱'),
 ('ball', '🎱'),
 ('paint', '🎨'),
 ('arcade', '🕹️'),
 ('arrow', '🏹'),
 ('escape', '🚪'),
 ('snake', '🐍'),
 ('ladder', '🪜'),
 ('scrabble', '🔠'),
 ('letter', '🔤'),
 ('ascii', '🖼️'),
 ('stack', '🧱'),
 ('runner', '🏃'),
 ('run', '🏃'),
 ('go', '⚫'),
 ('index', '🏠')]

DEFAULT_FOLDER_ICON = "📁"
DEFAULT_FILE_ICON = "📄"

# Acronyms that should be kept together when turning filenames into titles.
# This prevents names such as "toJPEGconverter.html" from becoming "To JPE Gconverter".
ACRONYMS = {
    "AAC", "ASCII", "AVIF", "CPU", "DLE", "ELA", "EPUB", "HTML",
    "JPEG", "JPG", "JTIF", "NIM", "NSFW", "PDF", "PEDMAS", "PNG",
    "QR", "SIM", "WEBP", "WTW",
}
ACRONYM_LOOKUP = {acro.casefold(): acro for acro in ACRONYMS}

# Exact display-name overrides for filenames whose intended title cannot be
# inferred cleanly from underscores/camel case alone.
DISPLAY_NAME_OVERRIDES = {
    "ultimate_tic_tac_toe_4x4_3inarow.html": "Ultimate Tic Tac Toe 4 X 4 3 In A Row",
}
ACRONYM_PATTERN = re.compile("|".join(re.escape(acro) for acro in sorted(ACRONYMS, key=len, reverse=True)))


# ---------------------------------------------------------------------------
# Logical category rules
# ---------------------------------------------------------------------------

CATEGORY_ORDER = [
    "Math & Numeracy",
    "Literacy & ELA",
    "Science & Social Studies",
    "Physical Education (PE)",
    "Teacher Tools",
    "Learning & Reference",
    "Sports & Fitness",
    "Utilities & Tools",
    "Art, Media & Creation",
    "Music & Ear Training",
    "Arcade & Action Games",
    "Strategy, Board & Logic Games",
    "Card & Table Games",
    "Word, Trivia & Quiz Games",
    "Other / Unsorted",
]

CATEGORY_ICONS = {
    "Math & Numeracy": "➗",
    "Literacy & ELA": "📚",
    "Science & Social Studies": "🌎",
    "Physical Education (PE)": "🏅",
    "Teacher Tools": "🍎",
    "Learning & Reference": "📘",
    "Sports & Fitness": "🏃",
    "Utilities & Tools": "🛠️",
    "Art, Media & Creation": "🎨",
    "Music & Ear Training": "🎵",
    "Arcade & Action Games": "🕹",
    "Strategy, Board & Logic Games": "♟",
    "Card & Table Games": "🃏",
    "Word, Trivia & Quiz Games": "🔤",
    "Other / Unsorted": "📁",
}

# Subcategory icons are used as a safe fallback when a filename does not have
# a clear icon match. This prevents a file from inheriting the wrong icon just
# because it lives inside a broad folder.
SUBCATEGORY_ICONS = {
    "ELA Practice & Spelling": "📚",
    "Writing & Word Work": "✍️",
    "Typing & Keyboarding": "⌨️",
    "Reading Tools": "📖",
    "Word Work Generators": "🔎",
    "Math Practice & Assessments": "➗",
    "Math Facts & Operations": "⏱️",
    "Multiplication & Division": "✖️",
    "Number Sense & Problem Solving": "🔢",
    "Math Games": "➗",
    "Science": "🔬",
    "Science Simulations & Labs": "🧪",
    "Social Studies": "🌎",
    "Subject Practice & Tests": "📝",
    "Classroom Utilities": "🍎",
    "Accessibility & Communication": "🗣️",
    "Timers & Routines": "⏱️",
    "Driver Education": "🚗",
    "Basketball": "🏀",
    "Fitness Tools": "🏃",
    "Audio Tools": "🔊",
    "Document & File Tools": "📄",
    "General Utilities": "🛠️",
    "Reading Utilities": "📖",
    "Wellness Tools": "🫁",
    "Web & Sharing Tools": "🔗",
    "Art & Image Tools": "🎨",
    "Comic & Annotation Tools": "💬",
    "Creative Generators": "⚙️",
    "Ear Training": "👂",
    "Guitar, Chords & Theory": "🎸",
    "Music & Practice Tools": "🎵",
    "Chess & Knight Games": "♟️",
    "Card & Solitaire Games": "🃏",
    "Connect Four Variants": "🔴",
    "Strategy & Logic Games": "♟️",
    "Tic-Tac-Toe Variants": "❌",
    "Mazes & Logic Puzzles": "🧩",
    "Trivia & Guessing Games": "🤔",
    "Word Games": "🔤",
    "Memory Games": "🧠",
    "Geography Games": "🌍",
    "Party & Word Games": "🎡",
    "Other Games": "🎮",
    # Purpose-first subcategories. Physical repository folders are unchanged.
    "Curriculum & Grade-Level Practice": "📘",
    "Concept Explorers & Lessons": "🧭",
    "Skill Practice": "✏️",
    "Test Preparation": "📝",
    "Math Generators": "📐",
    "Creative Writing & Prompts": "✍️",
    "Vocabulary & Spelling": "🔤",
    "ELA Practice": "📚",
    "Science Lessons": "🔬",
    "Classroom Management": "🍎",
    "Printable Generators": "🖨️",
    "Instructional Resources": "📋",
    "Game Rules & Tutorials": "📖",
    "General Reference": "📘",
    "Simulation & Sandbox Games": "🐠",
    "Sports Instruction": "🏀",
    "PE Lessons & Resources": "🏅",
    "PE Assessments & Worksheets": "📝",
    "Sports Skills & Rules": "🏀",
    "Fitness & Conditioning": "🏃",
    "Gym Games & Activities": "🤸",
    "Game Creation": "🕹️",
    "Music Theory & Instruments": "🎹",
    "MIDI & Music Creation": "🎼",
    "Sound Generation": "🎧",
    "Classic Arcade": "🕹️",
    "Platform & Runner Games": "🏃",
    "Physics & Skill Games": "🎯",
    "Sports Games": "🏌️",
    "Abstract Strategy Games": "♟️",
    "Classic Board Games": "♟️",
    "Dice Games": "🎲",
    "Racing Games": "🏁",
    "Astronomy & Space": "🌙",
    "Geography & Earth Science": "🌎",
    "Music Analysis & Reference": "🎵",
    "Audio & Video Tools": "🎬",
    "Tournament & Event Management": "🏆",
    "Tetris & Falling Blocks": "🧱",
    "Logic & Number Puzzles": "🧩",
    "Tic-Tac-Toe & Connect Four": "❌",
    "Casino Games": "🎰",
}

# ---------------------------------------------------------------------------
# Purpose-first classification overrides
# ---------------------------------------------------------------------------
# A file's purpose wins over incidental words in its parent folder or name.
# Use exact filenames only for distinct apps; use directory prefixes for groups.
# The old keyword rules below remain as a fallback for unrecognized paths.
# All matching is case-insensitive. Neither URLs nor physical files are moved.

EXACT_APP_CATEGORIES: Dict[str, Tuple[str, str]] = {
    # Writing, word work, and literacy.
    "consider_this_writing_prompts.html": ("Literacy & ELA", "Creative Writing & Prompts"),
    "acrostic-poem-builder.html": ("Literacy & ELA", "Creative Writing & Prompts"),
    "haiku-checker.html": ("Literacy & ELA", "Creative Writing & Prompts"),
    "raft_randomizer.html": ("Literacy & ELA", "Creative Writing & Prompts"),
    "madlib_story_maker.html": ("Literacy & ELA", "Creative Writing & Prompts"),
    "create_a_wordle.html": ("Literacy & ELA", "Word Work Generators"),
    "word_scrambler_maker.html": ("Literacy & ELA", "Word Work Generators"),
    "pwim_shareable_link_annotator.html": ("Literacy & ELA", "Word Work Generators"),
    "fry-speak-check-300.html": ("Literacy & ELA", "Vocabulary & Spelling"),
    "spelling-test-audio.html": ("Literacy & ELA", "Vocabulary & Spelling"),
    "wtw_analyzer.html": ("Literacy & ELA", "Vocabulary & Spelling"),
    "typing_test.html": ("Literacy & ELA", "Typing & Keyboarding"),
    "typing-test.html": ("Literacy & ELA", "Typing & Keyboarding"),

    # Curriculum, math games, exam preparation, and teaching materials.
    "grade_9_math_pat_practice_part_a_no_calculator.html": ("Math & Numeracy", "Test Preparation"),
    "grade_9_math_pat_practice_part_b_calculator_allowed.html": ("Math & Numeracy", "Test Preparation"),
    "gr8_sps-eics_questions.html": ("Math & Numeracy", "Test Preparation"),
    "gr9_sps-eics_questions.html": ("Math & Numeracy", "Test Preparation"),
    "mathpursuit_grade7_5ins.html": ("Math & Numeracy", "Math Games"),
    "mathpursuit_grade8_5ins.html": ("Math & Numeracy", "Math Games"),
    "mathpursuit_grade9_5ins.html": ("Math & Numeracy", "Math Games"),
    "alberta_math_review.html": ("Math & Numeracy", "Math Generators"),
    "math_questions_generator.html": ("Math & Numeracy", "Math Generators"),
    "magic-square-generator.html": ("Math & Numeracy", "Math Generators"),
    "exponent_explorer.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "fraction_explorer.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "ratio_explorer.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "probability_explorer.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "mental_math_academy.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "prime_numbers.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "rational_numbers_explorer.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "pedmas_explorer.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "bedmas_explorer.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "bedmas_and_powers_explorer.html": ("Math & Numeracy", "Concept Explorers & Lessons"),
    "equivalent_fractions_practice.html": ("Math & Numeracy", "Skill Practice"),
    "fraction_conversion_practice.html": ("Math & Numeracy", "Skill Practice"),
    "integer_practice.html": ("Math & Numeracy", "Skill Practice"),
    "long_division_practice.html": ("Math & Numeracy", "Skill Practice"),
    "order_of_operations.html": ("Math & Numeracy", "Skill Practice"),
    "input_output_machine_numbers.html": ("Math & Numeracy", "Skill Practice"),
    "telling_time.html": ("Math & Numeracy", "Skill Practice"),
    "divisibility-rules-2-10.html": ("Math & Numeracy", "Skill Practice"),
    "15-tictactoe.html": ("Math & Numeracy", "Math Games"),
    "7dice.html": ("Math & Numeracy", "Math Games"),
    "algebra_equation_game.html": ("Math & Numeracy", "Math Games"),
    "cartesiantictactoe.html": ("Math & Numeracy", "Math Games"),
    "decimal_guess_number.html": ("Math & Numeracy", "Math Games"),
    "dice_grid_game.html": ("Math & Numeracy", "Math Games"),
    "fraction_archery.html": ("Math & Numeracy", "Math Games"),
    "pedmasgame.html": ("Math & Numeracy", "Math Games"),
    "target_number_golf.html": ("Math & Numeracy", "Math Games"),
    "input_output_machine.html": ("Math & Numeracy", "Number Sense & Problem Solving"),
    "10frames.html": ("Math & Numeracy", "Skill Practice"),

    # The source files stay in their existing folders for now.
    "bingocardgenerator.html": ("Teacher Tools", "Printable Generators"),
    "wordsearchgenerator.html": ("Teacher Tools", "Printable Generators"),
    "maze_creator.html": ("Teacher Tools", "Printable Generators"),
    "graph_paper_generator.html": ("Teacher Tools", "Printable Generators"),
    "circle_graph_generator.html": ("Teacher Tools", "Printable Generators"),
    "attendance_maker.html": ("Teacher Tools", "Classroom Management"),
    "random_group_maker_offline.html": ("Teacher Tools", "Classroom Management"),
    "instructional_intelligence.html": ("Teacher Tools", "Instructional Resources"),
    "mnemonic_maker.html": ("Teacher Tools", "Instructional Resources"),
    "poker_basics.html": ("Learning & Reference", "Game Rules & Tutorials"),

    # Music creation is different from musical ear training.
    "music_trivia_board.html": ("Word, Trivia & Quiz Games", "Trivia & Guessing Games"),
    "piano melody maker.html": ("Music & Ear Training", "MIDI & Music Creation"),
    "pitch_in_the_middle.html": ("Music & Ear Training", "Ear Training"),
    "midi_drum_pattern_maker.html": ("Music & Ear Training", "MIDI & Music Creation"),
    "scale_midi_maker.html": ("Music & Ear Training", "MIDI & Music Creation"),
    "binaural_beat_maker.html": ("Music & Ear Training", "Sound Generation"),
    "binaural_beat_journey_maker.html": ("Music & Ear Training", "Sound Generation"),

    # Board, table, memory, and recreational sports games.
    "draw_from_memory.html": ("Word, Trivia & Quiz Games", "Memory Games"),
    "word_memory_challenge.html": ("Word, Trivia & Quiz Games", "Memory Games"),
    "number_memory_challenge.html": ("Word, Trivia & Quiz Games", "Memory Games"),
    "major-system-quiz.html": ("Word, Trivia & Quiz Games", "Memory Games"),
    "roulette_casino.html": ("Card & Table Games", "Casino Games"),
    "royal_felt_baccarat.html": ("Card & Table Games", "Casino Games"),
    "royal_felt_blackjack.html": ("Card & Table Games", "Casino Games"),
    "texas_holdem.html": ("Card & Table Games", "Casino Games"),
    "snakes_and_ladders.html": ("Strategy, Board & Logic Games", "Classic Board Games"),
    "snakesandladders.html": ("Strategy, Board & Logic Games", "Classic Board Games"),
    "yahtzee.html": DICE_GAME_CATEGORY,
    "piggy.html": DICE_GAME_CATEGORY,
    "farkle.html": DICE_GAME_CATEGORY,
    "shut_the_box.html": DICE_GAME_CATEGORY,
    "ship_captain_and_crew.html": DICE_GAME_CATEGORY,
    "ship_captain_crew.html": DICE_GAME_CATEGORY,
    "checkers_game.html": ("Strategy, Board & Logic Games", "Classic Board Games"),
    "retro_mahjongg.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "jigsaw_puzzle.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "tangram_puzzles.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "sliding_number_puzzle.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "slidingnumberpuzzle.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "meowdoku.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "hexa_sudoku.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "hexasudoku.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "shikaku.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "shikakublanks.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "shikaku_level_progression.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "hex_merge.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "number_match_and_10.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    "croquet_club.html": ("Arcade & Action Games", "Sports Games"),
    "neon_eight_pool.html": ("Arcade & Action Games", "Sports Games"),
    "mini_golf.html": ("Arcade & Action Games", "Sports Games"),
    "janky_mini_golf.html": ("Arcade & Action Games", "Sports Games"),
    "cliff_dive.html": ("Arcade & Action Games", "Sports Games"),
    "wordnomino.html": ("Word, Trivia & Quiz Games", "Word Games"),
    "blank_comic_strip_generator.html": ("Art, Media & Creation", "Comic & Annotation Tools"),
    "comic_text_remover.html": ("Art, Media & Creation", "Comic & Annotation Tools"),
    "scattergories.html": ("Word, Trivia & Quiz Games", "Party & Word Games"),
    "wheel_of_fortune.html": ("Word, Trivia & Quiz Games", "Party & Word Games"),
}

# Separate prefix rules from filename keyword rules: an explicit folder match
# must be a real path prefix, never a substring found in a filename.
FOLDER_CATEGORY_PREFIXES: List[Tuple[str, str, str]] = [
    ("learning_reference/game_rules_tutorials/", "Learning & Reference", "Game Rules & Tutorials"),
    ("learning_reference/driver_education/", "Learning & Reference", "Driver Education"),
    ("learning_reference/study_skills/", "Learning & Reference", "Study & Memory Skills"),
    ("learning_reference/", "Learning & Reference", "General Reference"),
    ("creative_tools/writing/", "Literacy & ELA", "Creative Writing & Prompts"),
    ("teacher_tools/printable_generators/", "Teacher Tools", "Printable Generators"),
    ("teacher_tools/accessibility_communication/", "Teacher Tools", "Accessibility & Communication"),
    ("teacher_tools/classroom_utilities/", "Teacher Tools", "Classroom Utilities"),
    ("teacher_tools/instructional_resources/", "Teacher Tools", "Instructional Resources"),
    ("teacher_tools/", "Teacher Tools", "Classroom Utilities"),
    ("subject_specific/math/test_preparation/", "Math & Numeracy", "Test Preparation"),
    ("subject_specific/math/generators/", "Math & Numeracy", "Math Generators"),
    ("subject_specific/math/concept_explorers/", "Math & Numeracy", "Concept Explorers & Lessons"),
    ("subject_specific/math/skill_practice/", "Math & Numeracy", "Skill Practice"),
    ("subject_specific/math/curriculum_practice/", "Math & Numeracy", "Curriculum & Grade-Level Practice"),
    ("subject_specific/math/", "Math & Numeracy", "Curriculum & Grade-Level Practice"),
    ("subject_specific/ela/writing/", "Literacy & ELA", "Creative Writing & Prompts"),
    ("subject_specific/ela/curriculum_practice/", "Literacy & ELA", "ELA Practice"),
    ("subject_specific/ela/spelling_word_work/", "Literacy & ELA", "Vocabulary & Spelling"),
    ("subject_specific/ela/", "Literacy & ELA", "ELA Practice"),
    ("subject_specific/science/simulations/", "Science & Social Studies", "Science Simulations & Labs"),
    ("subject_specific/science/curriculum_practice/", "Science & Social Studies", "Science Lessons"),
    ("subject_specific/science/", "Science & Social Studies", "Science Lessons"),
    ("subject_specific/social_studies/curriculum_practice/", "Science & Social Studies", "Social Studies"),
    ("subject_specific/social_studies/", "Science & Social Studies", "Social Studies"),
    ("sports_fitness/basketball/", "Sports & Fitness", "Sports Instruction"),
    ("sports_fitness/fitness_tools/", "Sports & Fitness", "Fitness Tools"),
    ("utilities/audio/", "Utilities & Tools", "Audio Tools"),
    ("utilities/documents_files/", "Utilities & Tools", "Document & File Tools"),
    ("utilities/general/", "Utilities & Tools", "General Utilities"),
    ("utilities/reading/", "Utilities & Tools", "Reading Utilities"),
    ("utilities/web_sharing/", "Utilities & Tools", "Web & Sharing Tools"),
    ("utilities/wellness/", "Utilities & Tools", "Wellness Tools"),
    ("creative_tools/art/", "Art, Media & Creation", "Art & Image Tools"),
    ("creative_tools/generators/", "Art, Media & Creation", "Creative Generators"),
    ("creative_tools/music/ear_training/", "Music & Ear Training", "Ear Training"),
    ("creative_tools/music/music_creation/", "Music & Ear Training", "MIDI & Music Creation"),
    ("creative_tools/music/music_theory/", "Music & Ear Training", "Music Theory & Instruments"),
    ("creative_tools/music/sound_generation/", "Music & Ear Training", "Sound Generation"),
    ("creative_tools/music/", "Music & Ear Training", "Music Theory & Instruments"),
    ("misc_games/casinogames/", "Card & Table Games", "Casino Games"),
    ("misc_games/cardgames/", "Card & Table Games", "Card & Solitaire Games"),
    ("misc_games/card_games/", "Card & Table Games", "Card & Solitaire Games"),
    ("misc_games/sportsgames/", "Arcade & Action Games", "Sports Games"),
    ("misc_games/memorygames/", "Word, Trivia & Quiz Games", "Memory Games"),
    ("misc_games/geographygames/", "Word, Trivia & Quiz Games", "Geography Games"),
    ("misc_games/hangman/", "Word, Trivia & Quiz Games", "Word Games"),
    ("misc_games/kolumns/", "Arcade & Action Games", "Tetris & Falling Blocks"),
    ("misc_games/aquariumsandbox/", "Arcade & Action Games", "Simulation & Sandbox Games"),
    ("misc_games/trivia/", "Word, Trivia & Quiz Games", "Trivia & Guessing Games"),
    ("misc_games/dle_and_thisorthat_games/", "Word, Trivia & Quiz Games", "Trivia & Guessing Games"),
    ("misc_games/wordgames/", "Word, Trivia & Quiz Games", "Word Games"),
    ("misc_games/chessgames/", "Strategy, Board & Logic Games", "Chess & Knight Games"),
    ("misc_games/connectfour/", "Strategy, Board & Logic Games", "Tic-Tac-Toe & Connect Four"),
    ("misc_games/tictactoegames/", "Strategy, Board & Logic Games", "Tic-Tac-Toe & Connect Four"),
    ("misc_games/boardgames/", "Strategy, Board & Logic Games", "Classic Board Games"),
    ("misc_games/racinggames/", "Arcade & Action Games", "Racing Games"),
    ("misc_games/physics_skill_games/", "Arcade & Action Games", "Physics & Skill Games"),
    ("misc_games/platform_runner_games/", "Arcade & Action Games", "Platform & Runner Games"),
    ("misc_games/simulation_sandbox_games/", "Arcade & Action Games", "Simulation & Sandbox Games"),
    ("misc_games/racing_games/", "Arcade & Action Games", "Racing Games"),
    ("subject_specific/science/astronomy/", "Science & Social Studies", "Astronomy & Space"),
    ("subject_specific/science/geography/", "Science & Social Studies", "Geography & Earth Science"),
    ("subject_specific/social_studies/geography/", "Science & Social Studies", "Geography & Earth Science"),
    ("creative_tools/music/music_analysis/", "Music & Ear Training", "Music Analysis & Reference"),
    ("utilities/audio_video/", "Utilities & Tools", "Audio & Video Tools"),
    ("teacher_tools/tournament_event_management/", "Teacher Tools", "Tournament & Event Management"),
    ("misc_games/logicpuzzles/", "Strategy, Board & Logic Games", "Logic & Number Puzzles"),
    ("misc_games/strategy_games/", "Strategy, Board & Logic Games", "Abstract Strategy Games"),
    ("misc_games/mazes/", "Strategy, Board & Logic Games", "Mazes & Logic Puzzles"),
    ("misc_games/tetris_games/", "Arcade & Action Games", "Tetris & Falling Blocks"),
    ("misc_games/arcadegames/", "Arcade & Action Games", "Classic Arcade"),
    ("math_games/mathpursuit/", "Math & Numeracy", "Math Games"),
    ("math_games/mathbingo/", "Math & Numeracy", "Math Games"),
    ("math_games/mathfacts/", "Math & Numeracy", "Math Facts & Operations"),
    ("math_games/", "Math & Numeracy", "Math Games"),
]

# File-specific overrides that must include their parent folder, e.g. an
# index.html file with an otherwise meaningless basename.
EXACT_PATH_CATEGORIES: Dict[str, Tuple[str, str]] = {
    "creative_tools/generators/arcadeweaver_studio/index.html": ("Art, Media & Creation", "Game Creation"),
    "creative_tools/generators/arcade_weaver_studio/index.html": ("Art, Media & Creation", "Game Creation"),
    "misc_games/strategy_games/meowdoku/index.html": ("Strategy, Board & Logic Games", "Logic & Number Puzzles"),
}


def classify_subject_test(filename: str) -> Tuple[str, str]:
    """Infer subject for files still sharing the legacy SubjectTests folder."""
    n = normalize_for_keyword_match(filename)
    if any(word in n for word in ("math", "algebra", "numeracy")):
        return "Math & Numeracy", "Test Preparation"
    if any(word in n for word in ("ela", "english", "literacy", "spelling")):
        return "Literacy & ELA", "ELA Practice"
    if "science" in n:
        return "Science & Social Studies", "Science Lessons"
    if "social" in n or "history" in n:
        return "Science & Social Studies", "Social Studies"
    return "Teacher Tools", "Instructional Resources"


# Some apps may temporarily exist in more than one repository location while
# folders are being reorganized. These titles should appear only once in the
# generated indexes. Matching is based on the displayed title, not the path.
DEDUPLICATE_DISPLAY_TITLES = {
    "airplane race game",
}


def deduplicate_entries(entries: List["FileEntry"]) -> List["FileEntry"]:
    """Remove known duplicate app cards while preferring their canonical folder."""
    if not entries:
        return entries

    def preference(entry: "FileEntry") -> tuple[int, int, int, str]:
        rel = normalize_path(entry.rel_path).casefold()

        # Canonical home for Airplane Race Game.
        if entry.title.casefold() == "airplane race game":
            canonical = 0 if "misc_games/arcadegames/" in rel else 1
            return (0 if entry.canonical else 1, canonical, len(rel), rel)

        return (0 if entry.canonical else 1, 0, len(rel), rel)

    grouped: Dict[str, List["FileEntry"]] = {}
    passthrough: List["FileEntry"] = []

    canonical_titles = {e.title.casefold() for e in entries if e.canonical}
    for entry in entries:
        title_key = entry.title.casefold()
        if title_key in DEDUPLICATE_DISPLAY_TITLES or title_key in canonical_titles:
            grouped.setdefault(title_key, []).append(entry)
        else:
            passthrough.append(entry)

    for title_key, duplicates in grouped.items():
        duplicates.sort(key=preference)
        passthrough.append(duplicates[0])

    return passthrough


# Classroom relevance is a separate decision from display category. Broad game
# categories and all casino games are NOT automatically educational.
EDUCATIONAL_CATEGORIES = {
    "Math & Numeracy",
    "Literacy & ELA",
    "Science & Social Studies",
    "Physical Education (PE)",
    "Teacher Tools",
    "Learning & Reference",
    "Sports & Fitness",
    "Art, Media & Creation",
    "Music & Ear Training",
}

# Hard blocks run before every other education rule, including explicit allows.
# The path check also protects against new casino games added in the future.
EDUCATIONAL_BLOCKED_PATH_TOKENS = (
    "casino", "roulette", "baccarat", "blackjack", "holdem", "slot_machine",
    "slots_game", "poker_solitaire", "real_money", "betting",
)
EDUCATIONAL_EXCLUDE_FILENAMES = {
    "alive_for.html",
    "billboardnumberone.html",
    "drop67.html",
    "hockeystats.html",
    "linedraw.html",
    "snakes_and_ladders.html",
    "snakesandladders.html",
    "soccerstats.html",
    "weightgame.html",
}
# Educational games are opted in by individual purpose/name, not by the broad
# category they happen to appear in. Other strategy/word/card games remain on
# the public index and can be added here after an intentional review.
EDUCATIONAL_GAME_INCLUDE_FILENAMES = {
    "antisimon.html", "music_trivia_board.html", "chess_add_ranks_files.html", "chess_blocked_squares.html",
    "chess_point_removal.html", "chess_remove_files.html",
    "chess_remove_ranks.html", "chess_same_piece_army.html",
    "local_chess_with_cpu.html", "knights_tour.html",
    "knights-tour-blocked.html", "knight-tour-multiplayer.html",
    "boggle_game.html", "cryptoquip.html", "scraggle.html",
    "scattergories.html", "scrabble100.html", "word-ladder.html",
    "word_maker_game.html", "unusual_words_game.html", "hangman.html",
    "word_memory_challenge.html", "number_memory_challenge.html",
    "draw_from_memory.html", "major-system-quiz.html",
    "numdle.html", "binarydle.html", "shikaku.html",
    "shikaku_blanks.html", "shikaku_level_progression.html",
    "hexa_sudoku.html", "meowdoku.html", "sliding_number_puzzle.html",
    "tangram_puzzles.html", "jigsaw_puzzle.html", "wordnomino.html",
    "word_vault.html", "canada_click_challenge.html",
    "world_click_challenge.html", "geography_trivia_game.html",
    "canadian_trivia_game.html", "history_date_challenge.html",
    "kids_teens_trivia.html", "polygon_guess.html", "realcityornot.html",
    "word_definition_quiz.html", "word_scrambler_maker.html",
}
# New classroom-focused game titles can still be detected conservatively, but
# a blanket "word" or "quiz" filename match is too permissive.
EDUCATIONAL_INCLUDE_KEYWORDS = (
    "algebra", "cartesian", "decimal", "divisibility", "fraction",
    "geography", "grammar", "math", "multiplication", "numeracy",
    "science", "spelling", "vocabulary", "chess", "sudoku",
)

# Each rule is:
#   (tokens_to_match, category, subcategory)
#
# The first matching rule wins, so keep specific rules above broad rules.
# Tokens are checked against the full relative path and filename.
CATEGORY_RULES: List[Tuple[Tuple[str, ...], str, str]] = [
    # -----------------------------------------------------------------------
    # New directory structure: explicit folder rules come first.
    # This makes the repository layout the primary source of truth and keeps
    # broad filename keywords from pulling moved apps into the wrong category.
    # -----------------------------------------------------------------------

    # Science simulations moved out of Misc.
    (("subject_specific/science/simulations/",), "Science & Social Studies", "Science Simulations & Labs"),

    # Teacher Tools subfolders must be checked before the broad Teacher_Tools rule.
    (("teacher_tools/accessibility_communication/",), "Teacher Tools", "Accessibility & Communication"),
    (("teacher_tools/classroom_utilities/",), "Teacher Tools", "Classroom Utilities"),

    # Learning / reference.
    (("learning_reference/driver_education/",), "Learning & Reference", "Driver Education"),

    # Sports / fitness.
    (("sports_fitness/basketball/",), "Sports & Fitness", "Basketball"),
    (("sports_fitness/fitness_tools/",), "Sports & Fitness", "Fitness Tools"),

    # Utilities. These rules intentionally come before older QR/audio/EPUB
    # keyword rules so the new Utilities folders win.
    (("utilities/audio/",), "Utilities & Tools", "Audio Tools"),
    (("utilities/documents_files/",), "Utilities & Tools", "Document & File Tools"),
    (("utilities/general/",), "Utilities & Tools", "General Utilities"),
    (("utilities/reading/",), "Utilities & Tools", "Reading Utilities"),
    (("utilities/wellness/",), "Utilities & Tools", "Wellness Tools"),
    (("utilities/web_sharing/",), "Utilities & Tools", "Web & Sharing Tools"),

    # Creative Tools. Music gets its more specific rules later, before the
    # general creative_tools/music/ fallback.
    (("creative_tools/generators/",), "Art, Media & Creation", "Creative Generators"),
    (("creative_tools/art/",), "Art, Media & Creation", "Art & Image Tools"),

    # New game subfolder.
    (("misc_games/memorygames/",), "Word, Trivia & Quiz Games", "Memory Games"),

    # -----------------------------------------------------------------------
    # Subject-specific / curriculum folders
    # -----------------------------------------------------------------------
    # Specific ELA files must come before the broad Subject_Specific/ELA rule.
    (("subject_specific/ela/typing-test", "subject_specific/ela/typing_test"), "Literacy & ELA", "Typing & Keyboarding"),
    (("subject_specific/ela/madlib",), "Literacy & ELA", "Writing & Word Work"),

    # Keep ELA-specific names here, before Science/Social rules, so files like
    # "Alberta ELA Practice.html" do not fall into a broader grouping.
    ((
        "subject_specific/ela/",
        "grade6_ela",
        "grade5_ela",
        "grade_6_ela",
        "grade_5_ela",
        "ela6",
        "ela5",
        "alberta ela",
        "alberta_ela",
        "ela practice",
        "ela_practice",
        "english language arts",
        "english_language_arts",
        "english-language-arts",
        "language arts",
        "language_arts",
        "spelling-test-audio",
    ), "Literacy & ELA", "ELA Practice & Spelling"),
    (("subject_specific/math/", "grade3_math", "grade5_math", "grade6_math", "math_questions_generator"), "Math & Numeracy", "Math Practice & Assessments"),
    (("grade5_science", "grade6_science", "moon_phases", "subject_specific/science/"), "Science & Social Studies", "Science"),
    (("grade5_social", "grade6_social", "social"), "Science & Social Studies", "Social Studies"),
    # SubjectTests files are routed by their actual subject before this table.
    (("subjecttests",), "Teacher Tools", "Instructional Resources"),

    # -----------------------------------------------------------------------
    # Explicit cross-folder exceptions
    # -----------------------------------------------------------------------
    # Bingo Card Generator is a classroom utility even though the file is
    # physically stored inside Math_Games/MathBingo.
    (("bingocardgenerator.html",), "Teacher Tools", "Classroom Utilities"),

    # -----------------------------------------------------------------------
    # Math
    # -----------------------------------------------------------------------
    (("math_games/mathfacts/", "factscount", "four_facts", "operationmemory", "operationsgames"), "Math & Numeracy", "Math Facts & Operations"),
    # Do NOT use generic "multi_" here: it incorrectly matches filenames such
    # as multiplayer. Use specific multiplication terms instead.
    (("multiplication", "multi_2_and_3", "division", "long_division", "divisibility"), "Math & Numeracy", "Multiplication & Division"),
    (("algebra", "input_output", "input-output", "pedmas", "decimal", "fraction", "target_number"), "Math & Numeracy", "Number Sense & Problem Solving"),
    # Generic "bingo" is intentionally omitted so Bingo Caller can remain a
    # classroom utility. Actual Math Bingo files/folders still match mathbingo.
    (("mathbingo",), "Math & Numeracy", "Math Games"),
    (("cartesian", "dice_grid", "7dice", "15-tictactoe", "telling_time", "10frames", "magic-square"), "Math & Numeracy", "Number Sense & Problem Solving"),
    (("math_games/",), "Math & Numeracy", "Math Games"),

    # -----------------------------------------------------------------------
    # Literacy, language, and reading
    # -----------------------------------------------------------------------
    (("acrostic", "haiku", "poem", "raft", "pwim", "fry", "word_scrambler", "wordle", "madlib"), "Literacy & ELA", "Writing & Word Work"),
    (("epub_reader", "reading"), "Literacy & ELA", "Reading Tools"),
    (("wordsearchgenerator", "word_search", "wordsearch"), "Literacy & ELA", "Word Work Generators"),

    # -----------------------------------------------------------------------
    # Teacher/classroom tools
    # -----------------------------------------------------------------------
    (("clickable_aac", "aac_word_board"), "Teacher Tools", "Accessibility & Communication"),
    (("attendance", "random_group", "word_cloud", "dice_roller", "random_card", "bingo_caller"), "Teacher Tools", "Classroom Utilities"),
    (("teacher_tools/",), "Teacher Tools", "Classroom Utilities"),

    # -----------------------------------------------------------------------
    # Art, media, creation
    # -----------------------------------------------------------------------
    (("annotator", "blank_comic"), "Art, Media & Creation", "Comic & Annotation Tools"),
    (("art related/", "comic", "pointillism", "rorschach", "mandala", "image_to_ascii", "ascii_art", "reveal_color"), "Art, Media & Creation", "Art & Image Tools"),

    # -----------------------------------------------------------------------
    # Music
    # -----------------------------------------------------------------------
    (("creative_tools/music/ear_training/", "ear_training/", "ear_training", "chord_ear", "interval", "melody", "mode_recognition", "scale_recognition", "pitch_higher", "note_in_chord"), "Music & Ear Training", "Ear Training"),
    (("guitar", "ukulele", "harmonic", "build_the_chord", "chord_progression", "chord_finder", "scale_mapper"), "Music & Ear Training", "Guitar, Chords & Theory"),
    (("creative_tools/music/", "music/"), "Music & Ear Training", "Music & Practice Tools"),

    # -----------------------------------------------------------------------
    # Arcade/action
    # -----------------------------------------------------------------------
    # Specific falling-block families come before the broad ArcadeGames folder
    # rule so they stay together even when stored inside ArcadeGames.
    (("kolumn", "tetris_games/", "tetris", "typing_tetris"), "Arcade & Action Games", "Tetris & Falling Blocks"),
    (("line_draw", "arcadegames/", "arcade", "jezzball", "pacman", "ghost", "pong", "snake", "runner", "target_practice", "pool_ball", "drop", "sky_stacker", "antisimon", "timer_accuracy", "airplane race game"), "Arcade & Action Games", "Arcade Games"),
    (("arrow_escape", "paint_maze"), "Arcade & Action Games", "Action Challenges"),

    # -----------------------------------------------------------------------
    # Strategy/board/logic
    # -----------------------------------------------------------------------
    (("cardgames/", "card_games/", "card-games/", "cardgames", "card_games", "card-games", "solitaire"), "Card & Table Games", "Card & Solitaire Games"),
    (("chessgames/", "chess", "knight-tour", "knights-tour"), "Strategy, Board & Logic Games", "Chess & Knight Games"),
    (("connectfour/", "connect4", "connect_4"), "Strategy, Board & Logic Games", "Tic-Tac-Toe & Connect Four"),
    (("sliding number puzzle", "sliding_number_puzzle", "strategy_games/", "shikaku", "go_local", "go.html", "hex", "nim", "ataxx", "minesweeper", "dots-and-boxes", "bridgit", "obstruction", "battleship", "checkers", "snakes_and_ladders", "snakes-and-ladders", "sim.html", "hold-the-line", "black-hole", "rabbit_hunt"), "Strategy, Board & Logic Games", "Strategy & Logic Games"),
    (("tictactoegames/", "tic_tac_toe", "tictactoe", "ultimate_tic", "order-and-chaos", "exact-four", "row_call"), "Strategy, Board & Logic Games", "Tic-Tac-Toe & Connect Four"),
    (("maze", "hexa", "sudoku"), "Strategy, Board & Logic Games", "Mazes & Logic Puzzles"),

    # -----------------------------------------------------------------------
    # Word, trivia, quizzes, memory
    # -----------------------------------------------------------------------
    (("dle_and_thisorthat_games/", "dle", "thisorthat", "truth_or_bologna", "realcity", "citypop", "billboard", "hockey", "soccer", "weightgame", "canprices", "polygon_guess", "numdle", "binarydle", "canadian trivia game", "geography trivia game", "history date challenge", "kids teens trivia"), "Word, Trivia & Quiz Games", "Trivia & Guessing Games"),
    (("wordgames/", "hangman", "scrabble", "boggle", "word-ladder", "word_maker", "unusual_words", "word_memory"), "Word, Trivia & Quiz Games", "Word Games"),
    (("number_memory", "draw_from_memory", "major-system"), "Word, Trivia & Quiz Games", "Memory Games"),
    (("canada_click", "world_click"), "Word, Trivia & Quiz Games", "Geography Games"),
    (("scattergories", "wheel_of_fortune"), "Word, Trivia & Quiz Games", "Party & Word Games"),

    # Fallback broad game folder only. There is intentionally NO Misc fallback:
    # Misc was removed from the repository structure and should not silently map
    # to Teacher Tools if an old folder is accidentally reintroduced.
    (("misc_games/",), "Strategy, Board & Logic Games", "Other Games"),
]



# ---------------------------------------------------------------------------
# Data structures
# ---------------------------------------------------------------------------

@dataclass
class FileEntry:
    name: str
    rel_path: str
    title: str
    category: str
    subcategory: str
    icon: str
    mtime: float | None = None
    tags: Tuple[str, ...] = ()
    classification_source: str = "legacy-keyword"
    educational_override: bool | None = None
    canonical: bool = False
    size: int | None = None
    noindex: bool | None = None
    page_title: str = ""


@dataclass
class FolderNode:
    name: str
    rel_path: str
    count: int = 0
    files: List[FileEntry] = field(default_factory=list)
    dirs: Dict[str, "FolderNode"] = field(default_factory=dict)


# ---------------------------------------------------------------------------
# Basic helpers
# ---------------------------------------------------------------------------

def esc(s: object) -> str:
    text = "" if s is None else str(s)
    return (
        text.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace('"', "&quot;")
    )


def href_for(rel_path: str) -> str:
    # Preserve folder separators while safely encoding spaces and special characters.
    return quote(rel_path, safe="/")


@lru_cache(maxsize=4096)
def normalize_path(s: str) -> str:
    return s.replace("\\", "/").strip("/")


@lru_cache(maxsize=4096)
def normalize_ext(ext: str) -> str:
    e = ext.strip()
    if not e:
        return ""
    if not e.startswith("."):
        e = "." + e
    return e.casefold()


def safe_icon(icon: str) -> str:
    # Variation selectors can display oddly in text extractors. Removing them
    # keeps the generated text cleaner while still leaving recognizable symbols.
    return icon.replace("\ufe0f", "")


@lru_cache(maxsize=4096)
def split_camel_and_numbers(text: str) -> str:
    """Add spaces around acronyms, CamelCase, and letter/number boundaries."""
    text = ACRONYM_PATTERN.sub(lambda match: f" {ACRONYM_LOOKUP[match.group(0).casefold()]} ", text)
    text = re.sub(r"(?<=[a-z0-9])(?=[A-Z])", " ", text)
    text = re.sub(r"(?<=[A-Z])(?=[A-Z][a-z])", " ", text)
    text = re.sub(r"(?<=[A-Za-z])(?=[0-9])", " ", text)
    text = re.sub(r"(?<=[0-9])(?=[A-Za-z])", " ", text)
    return re.sub(r"\s+", " ", text).strip()


@lru_cache(maxsize=4096)
def normalize_for_keyword_match(text: str) -> str:
    """Normalize paths and filenames for safer keyword matching."""
    text = normalize_path(split_camel_and_numbers(text)).casefold()
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


# These short/common words should only match as their own token/phrase.
# This prevents false positives such as "go" matching "Boggle" or "logo".
BROAD_ICON_KEYWORDS = {
    "go",
    "qr",
    "dle",
    "sim",
    "nim",
    "hex",
    "sky",
    "run",
    "ball",
    "city",
    "time",
    "mode",
    "word",
    "game",
    "play",
    "run", "runner", "stack", "count", "number", "facts", "letter",
}

BROAD_CATEGORY_TOKENS = {
    "go",
    "go.html",
    "sim.html",
    "nim.html",
    "dle",
    "sim",
    "nim",
    "hex",
    "maze",
    "social",
    "drop",
}


@lru_cache(maxsize=4096)
def match_forms(text: str) -> tuple[str, str]:
    normal = normalize_for_keyword_match(text)
    return f" {normal} ", normal.replace(" ", "")


def prepare_rule(keyword: str, broad: set[str]) -> tuple[str, bool]:
    key = keyword.casefold().strip()
    normal = normalize_for_keyword_match(key)
    # Normalized text has exactly one space between tokens. Padding both
    # sides preserves whole-phrase boundaries without a regex per comparison.
    whole = key in broad or (len(normal) <= 3 and " " not in normal)
    if not normal:
        return "", False
    return (f" {normal} ", True) if whole else (normal.replace(" ", ""), False)


def matches_rule(forms: tuple[str, str], rule: tuple[str, bool]) -> bool:
    needle, whole = rule
    return bool(needle) and needle in forms[0 if whole else 1]


def keyword_matches(text: str, keyword: str, *, broad_keywords: set[str]) -> bool:
    return matches_rule(match_forms(text), prepare_rule(keyword, broad_keywords))


# Stable sorting preserves the original winner for equal-length matches.
ORDERED_ICONS = [(key, prepare_rule(key, BROAD_ICON_KEYWORDS), icon)
                 for key, icon in sorted(ICON_RULES, key=lambda item: -len(item[0]))]
FILE_ICONS = [(rule, icon) for key, rule, icon in ORDERED_ICONS
              if key not in {"index", "game", "play"}]
ORDERED_FOLDERS = sorted(FOLDER_CATEGORY_PREFIXES, key=lambda rule: -len(rule[0]))
MATCH_CATEGORIES = [
    ([prepare_rule(token, BROAD_CATEGORY_TOKENS) for token in tokens], category, subcategory)
    for tokens, category, subcategory in CATEGORY_RULES
]


@lru_cache(maxsize=4096)
def app_name_key(text: str) -> str:
    """Compact, case-insensitive identity key; punctuation is immaterial."""
    return re.sub(r"[^a-z0-9]+", "", text.casefold())


@lru_cache(maxsize=4096)
def is_dice_games_directory(rel_path: str) -> bool:
    """Match an exact ancestor folder, regardless of case or separators.

    Supports DiceGames, Dice_Games, Dice Games, and Dice-Games anywhere
    in the repository, including nested apps with generic entrypoints.
    Never matches a filename or a folder such as DiceGamesArchive.
    """
    return any(app_name_key(part) == "dicegames"
               for part in normalize_path(rel_path).split("/")[:-1])


GENERIC_APP_NAMES = {"index", "home", "main", "app", "game", "untitled",
                     "untitleddocument", "welcome", "start", "default"}


@lru_cache(maxsize=4096)
def app_name_keys(text: str) -> Tuple[str, ...]:
    """Match a full app name, a versionless name, or a title before a subtitle.

    These are exact compact-name matches, not substring matches. A game
    titled "Piggy Bank Calculator" must not become a dice game.
    """
    text = re.sub(r"\.html?$", "", text.strip(), flags=re.IGNORECASE)
    candidates = [text]
    split = re.split(r"\s*(?:[:—–|·]|\s+-\s+)\s*", text, maxsplit=1)
    if len(split) > 1:
        candidates.append(split[0])
    keys = []
    for candidate in candidates:
        versionless = re.sub(
            r"(?i)(?:[\s_-]+(?:v(?:ersion)?[\s_-]*)?\d+(?:[._]\d+)+|"
            r"[\s_-]+v(?:ersion)?[\s_-]*\d+|(?<=[a-z])v\d+(?:[._]\d+)+)$",
            "", candidate.strip(),
        )
        for name in (candidate.strip(), versionless):
            key = app_name_key(name)
            if key and key not in GENERIC_APP_NAMES:
                keys.append(key)
                # Some files add "Game" to a familiar app name.
                if key.endswith("game") and len(key) > 4:
                    keys.append(key[:-4])
    return tuple(dict.fromkeys(keys))


APP_ICON_KEYS = {app_name_key(name): icon for name, icon in APP_NAME_ICONS.items()}
APP_CATEGORY_KEYS = {app_name_key(name): cat for name, cat in APP_NAME_CATEGORIES.items()}
# Broad section folders are not app names. Only the immediate parent of a
# generic entrypoint may be used, and not if it is a known category folder.
GENERIC_PARENT_KEYS = {
    app_name_key(prefix.rstrip("/").split("/")[-1])
    for prefix, _, _ in FOLDER_CATEGORY_PREFIXES
} | {"assets", "src", "pages", "public", "html", "dist", "build", "docs",
     "miscgames", "games", "dicegames", "apps", "website"}


@lru_cache(maxsize=4096)
def app_identity_sources(rel_path: str, page_title: str = "",
                         display_title: str = "") -> Tuple[str, ...]:
    path = Path(normalize_path(rel_path))
    filename = path.stem
    generic_entry = app_name_key(filename) in GENERIC_APP_NAMES
    parent = path.parent.name
    sources = [] if generic_entry else [filename]
    sources.extend(t for t in (display_title, page_title) if t.strip())
    if generic_entry and parent and (
        app_name_key(parent) not in GENERIC_PARENT_KEYS or
        any(key in APP_ICON_KEYS or key in APP_CATEGORY_KEYS for key in app_name_keys(parent))
    ):
        sources.append(parent)
    # Never infer a home icon or match "game" from a generic entrypoint.
    return tuple(dict.fromkeys(
        t.strip() for t in sources if app_name_key(t) not in GENERIC_APP_NAMES
    ))


def app_name_override(rel_path: str, page_title: str, display_title: str,
                      overrides: Dict[str, Any]) -> Any:
    for source in app_identity_sources(rel_path, page_title, display_title):
        for key in app_name_keys(source):
            if key in overrides:
                return overrides[key]
    return None


@lru_cache(maxsize=4096)
def has_canada_term(text: str) -> bool:
    """Return True for Canada/Canadian terms in filenames or folder paths."""
    normalized = normalize_for_keyword_match(text)
    return any(
        re.search(rf"(?<![a-z0-9]){term}(?![a-z0-9])", normalized)
        for term in ("canada", "canadian")
    )


@lru_cache(maxsize=4096)
def has_yahtzee_term(text: str) -> bool:
    """Return True for Yahtzee filenames or paths."""
    return keyword_matches(text, "yahtzee", broad_keywords=BROAD_ICON_KEYWORDS)

@lru_cache(maxsize=4096)
def slugify(s: str) -> str:
    out = []
    for ch in s.lower():
        if ch.isalnum():
            out.append(ch)
        elif ch in " _-/&":
            out.append("-")
    slug = "".join(out)
    while "--" in slug:
        slug = slug.replace("--", "-")
    return slug.strip("-") or "section"


@lru_cache(maxsize=4096)
def display_name(name: str, *, strip_extension: bool = False) -> str:
    base = Path(name).name
    override = DISPLAY_NAME_OVERRIDES.get(base.casefold())
    if override:
        return override

    raw = base
    if strip_extension:
        raw = Path(raw).stem

    raw = raw.replace("_", " ").replace("-", " ")
    raw = split_camel_and_numbers(raw)
    raw = re.sub(r"\s+", " ", raw).strip()

    words = []
    for word in raw.split(" "):
        low = word.casefold()
        if low in ACRONYM_LOOKUP:
            words.append(ACRONYM_LOOKUP[low])
        elif word.isupper():
            words.append(word)
        else:
            words.append(word[:1].upper() + word[1:])
    return " ".join(words)


class HeadParser(HTMLParser):
    """Collect both fields in one bounded read, ignoring body content."""
    def __init__(self):
        super().__init__()
        self.parts = []
        self.in_title = self.have_title = self.done = self.noindex = False

    def handle_starttag(self, tag, attrs):
        if self.done:
            return
        if tag == "body":
            self.done = True
        elif tag == "title" and not self.have_title:
            self.in_title = True
        elif tag == "meta":
            values = dict(attrs)
            if (values.get("name") or "").strip().casefold() in {"robots", "googlebot"}:
                directives = re.split(r"[,\s]+", (values.get("content") or "").casefold())
                if {"noindex", "none"}.intersection(directives):
                    self.noindex = True

    def handle_endtag(self, tag):
        if tag == "head":
            self.done = True
        elif tag == "title":
            self.in_title = False
            self.have_title = True

    def handle_data(self, data):
        if self.in_title and not self.done:
            self.parts.append(data)


def read_head(path: Path) -> tuple[str, bool]:
    if path.suffix.casefold() not in {".html", ".htm"}:
        return "", False
    parser = HeadParser()
    decoder = codecs.getincrementaldecoder("utf-8-sig")(errors="replace")
    try:
        with path.open("rb") as stream:
            remaining = 512 * 1024
            while remaining and not parser.done:
                chunk = stream.read(min(8192, remaining))
                if not chunk:
                    break
                remaining -= len(chunk)
                parser.feed(decoder.decode(chunk))
            if not parser.done:
                parser.feed(decoder.decode(b"", final=True))
                parser.close()
    except (OSError, ValueError, AssertionError):
        pass
    return re.sub(r"\s+", " ", "".join(parser.parts)).strip(), parser.noindex


def html_page_title(path: Path) -> str:
    return read_head(path)[0]


def title_for_path(path: Path) -> str:
    """Choose the visible link title, with special handling for index.html."""
    if path.name.casefold() != "index.html":
        return display_name(path.name, strip_extension=True)

    page_title = html_page_title(path)
    if page_title:
        return page_title

    if path.parent.name:
        return display_name(path.parent.name)
    return "Home"


def should_exclude_dir(dirname: str, exclude_dirs: Sequence[str]) -> bool:
    d = dirname.casefold()
    return any(d == x.casefold() for x in exclude_dirs)


def should_include_file(
    path: Path,
    root: Path,
    exts_norm: Sequence[str],
    include_root_files: bool,
    hide_root_index_html: bool,
    hide_all_index_html: bool,
    hide_nsfw_anywhere: bool,
) -> bool:
    rel = path.relative_to(root).as_posix()
    lower_rel = rel.casefold()
    lower_fn = path.name.casefold()

    if path.suffix.casefold() not in exts_norm:
        return False
    if lower_fn in {"source.html", "sources.html", "preview.html", "preview.htm"}:
        return False
    if not include_root_files and "/" not in rel:
        return False
    if hide_all_index_html and lower_fn == "index.html":
        return False
    if hide_root_index_html and lower_rel == "index.html":
        return False
    if hide_nsfw_anywhere and "nsfw" in lower_rel:
        return False
    return True


# ---------------------------------------------------------------------------
# Icons and categorization
# ---------------------------------------------------------------------------

@lru_cache(maxsize=4096)
def icon_for(name: str, is_dir: bool) -> str:
    base = Path(name).name

    if is_dir:
        reviewed = next((APP_ICON_KEYS[key] for key in app_name_keys(base)
                         if key in APP_ICON_KEYS), None)
        if reviewed:
            return safe_icon(reviewed)
    if has_canada_term(name):
        return safe_icon("🇨🇦")
    if has_yahtzee_term(name):
        return safe_icon("🎲")

    if base.casefold() in CUSTOM_ICONS_CASEFOLD:
        return safe_icon(CUSTOM_ICONS_CASEFOLD[base.casefold()])

    forms = match_forms(name.casefold())
    for _, rule, icon in ORDERED_ICONS:
        if matches_rule(forms, rule):
            return safe_icon(icon)

    return DEFAULT_FOLDER_ICON if is_dir else DEFAULT_FILE_ICON


@lru_cache(maxsize=4096)
def icon_for_file(rel_path: str, category: str, subcategory: str,
                  page_title: str = "", display_title: str = "") -> str:
    """Resolve a meaningful app icon, including folder-based index pages.

    The scanner handles explicit catalog icons first. Then use a manual
    filename or app-name override, the existing category-specific rules,
    informative title/filename/parent keywords, and category fallbacks.
    """
    base = Path(normalize_path(rel_path)).name
    if is_dice_games_directory(rel_path) or (category, subcategory) == DICE_GAME_CATEGORY:
        return safe_icon("🎲")
    # Reviewed app identities supersede older generic or filename icons.
    reviewed_file = next((APP_ICON_KEYS[key] for key in app_name_keys(base)
                          if key in APP_ICON_KEYS), None)
    if reviewed_file:
        return safe_icon(reviewed_file)
    reviewed = app_name_override(rel_path, page_title, display_title, APP_ICON_KEYS)
    if reviewed:
        return safe_icon(reviewed)
    if base.casefold() in CUSTOM_ICONS_CASEFOLD:
        return safe_icon(CUSTOM_ICONS_CASEFOLD[base.casefold()])

    sources = app_identity_sources(rel_path, page_title, display_title)
    # Only app-specific names may trigger these special icons, not broad
    # ancestor folders that happen to mention Canada or Yahtzee.
    if any(has_canada_term(t) for t in sources):
        return safe_icon("🇨🇦")
    if any(has_yahtzee_term(t) for t in sources):
        return safe_icon("🎲")

    if category == "Physical Education (PE)":
        for pattern, icon in ((r"\bbasketball\b", "🏀"), (r"\bvolleyball\b", "🏐"),
                              (r"\bbadminton\b", "🏸"),
                              (r"\b(?:soccer|football)\b", "⚽"),
                              (r"\b(?:track and field|track field|athletics)\b", "🏃")):
            if any(re.search(pattern, pe_normalize(t)) for t in sources):
                return safe_icon(icon)
        return safe_icon(SUBCATEGORY_ICONS.get(subcategory, CATEGORY_ICONS[category]))

    if category == "Card & Table Games":
        return safe_icon("🎰" if subcategory == "Casino Games" else "🃏")

    # Specific keywords outrank generic ones and generic index/home/game
    # labels never determine an icon. Keep the historical longest-match rule.
    texts = [match_forms(t) for t in sources]
    for rule, icon in FILE_ICONS:
        for forms in texts:
            if matches_rule(forms, rule):
                return safe_icon(icon)

    return safe_icon(SUBCATEGORY_ICONS.get(
        subcategory, CATEGORY_ICONS.get(category, DEFAULT_FILE_ICON)
    ))


# ---------------------------------------------------------------------------
# Embedded category and app metadata: edit this single Python file.
# ---------------------------------------------------------------------------
# No index_catalog.json file is required or read. The metadata below replaces
# the former external catalog. Category precedence:
# Dice Games directory > exact app > built-in exact path > filename >
# reviewed app name > built-in filename > PE rules > folder >
# built-in folder > legacy keyword fallbacks.
# Title/tags/educational/canonical overrides merge folder < filename < app.

EMBEDDED_CATALOG_DATA: Dict[str, Any] = {'version': 1,
 'apps': {'Learning_Reference/Game_Rules_Tutorials/Poker_Basics.html': {'title': 'Poker Basics',
                                                                        'tags': ['hand rankings',
                                                                                 'playing cards',
                                                                                 'beginner rules'],
                                                                        'educational': True},
          'Subject_Specific/ELA/Writing/Consider_This_Writing_Prompts.html': {'title': 'Consider This '
                                                                                       'Writing Prompts',
                                                                              'tags': ['writing '
                                                                                       'exercises',
                                                                                       'writing '
                                                                                       'instruction',
                                                                                       'creative '
                                                                                       'nonfiction']},
          'Subject_Specific/Math/Concept_Explorers/BEDMAS_and_Powers_Explorer.html': {'title': 'BEDMAS & '
                                                                                               'Powers '
                                                                                               'Explorer',
                                                                                      'tags': ['PEMDAS',
                                                                                               'order of '
                                                                                               'operations',
                                                                                               'exponents',
                                                                                               'powers']},
          'Math_Games/MathPursuit/MathPursuit_Grade7_5Ins.html': {'title': 'Math Pursuit — Grade 7',
                                                                  'tags': ['math review',
                                                                           'multiplayer',
                                                                           'grade 7']},
          'Math_Games/MathPursuit/MathPursuit_Grade8_5Ins.html': {'title': 'Math Pursuit — Grade 8',
                                                                  'tags': ['math review',
                                                                           'multiplayer',
                                                                           'grade 8']},
          'Math_Games/MathPursuit/MathPursuit_Grade9_5Ins.html': {'title': 'Math Pursuit — Grade 9',
                                                                  'tags': ['math review',
                                                                           'multiplayer',
                                                                           'grade 9']},
          'Subject_Specific/Math/Test_Preparation/Grade_9_Math_PAT_Practice_Part_A_No_Calculator.html': {'title': 'Grade '
                                                                                                                  '9 '
                                                                                                                  'Math '
                                                                                                                  'PAT '
                                                                                                                  'Practice '
                                                                                                                  '— '
                                                                                                                  'Part '
                                                                                                                  'A',
                                                                                                         'tags': ['provincial '
                                                                                                                  'achievement '
                                                                                                                  'test',
                                                                                                                  'no '
                                                                                                                  'calculator',
                                                                                                                  'grade '
                                                                                                                  '9']},
          'Subject_Specific/Math/Test_Preparation/Grade_9_Math_PAT_Practice_Part_B_Calculator_Allowed.html': {'title': 'Grade '
                                                                                                                       '9 '
                                                                                                                       'Math '
                                                                                                                       'PAT '
                                                                                                                       'Practice '
                                                                                                                       '— '
                                                                                                                       'Part '
                                                                                                                       'B',
                                                                                                              'tags': ['provincial '
                                                                                                                       'achievement '
                                                                                                                       'test',
                                                                                                                       'calculator '
                                                                                                                       'allowed',
                                                                                                                       'grade '
                                                                                                                       '9']},
          'Misc_Games/CasinoGames/Roulette_Casino.html': {'educational': False,
                                                          'tags': ['roulette', 'casino', 'table game']},
          'Misc_Games/CasinoGames/Royal_Felt_Baccarat.html': {'educational': False,
                                                              'tags': ['baccarat',
                                                                       'casino',
                                                                       'table game']},
          'Misc_Games/CasinoGames/Royal_Felt_Blackjack.html': {'educational': False,
                                                               'tags': ['blackjack',
                                                                        'casino',
                                                                        'table game']},
          'Misc_Games/CasinoGames/Texas_Holdem.html': {'educational': False,
                                                       'tags': ['poker', "Texas Hold'em", 'casino']}},
 'filenames': {'WordSearchGenerator.html': {'tags': ['word search', 'puzzle worksheet', 'PDF']},
               'Circle_Graph_Generator.html': {'tags': ['pie chart',
                                                        'circle graph',
                                                        'printable',
                                                        'math']},
               'Graph_Paper_Generator.html': {'tags': ['coordinate plane',
                                                       'graphing',
                                                       'printable',
                                                       'math']}},
 'folders': [{'prefix': 'Misc_Games/GeographyGames/',
              'category': 'Word, Trivia & Quiz Games',
              'subcategory': 'Geography Games',
              'tags': ['countries', 'maps', 'geography']},
             {'prefix': 'Teacher_Tools/Printable_Generators/',
              'category': 'Teacher Tools',
              'subcategory': 'Printable Generators',
              'tags': ['teacher printable', 'printable PDF']}]}



@dataclass
class Catalog:
    apps: Dict[str, Dict[str, Any]] = field(default_factory=dict)
    filenames: Dict[str, Dict[str, Any]] = field(default_factory=dict)
    folders: List[Tuple[str, Dict[str, Any]]] = field(default_factory=list)
    source: str = "built-in"


def catalog_path_key(raw: str, *, folder: bool = False) -> str:
    if not isinstance(raw, str) or not raw.strip():
        raise ValueError("Catalog keys must be nonempty paths/filenames")
    key = raw.strip().replace("\\", "/")
    if key.startswith("/") or ":" in key or any(part in ("", ".", "..") for part in key.strip("/").split("/")):
        raise ValueError(f"Unsafe catalog path: {raw!r}")
    if folder:
        return key.strip("/").casefold() + "/"
    return key.casefold()


def validate_metadata(value: object, label: str, *, require_category: bool = False) -> Dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{label}: expected a dict")
    allowed = {"category", "subcategory", "title", "tags", "icon", "educational", "canonical", "exclude"}
    unknown = set(value) - allowed
    if unknown:
        raise ValueError(f"{label}: unknown fields {sorted(unknown)}")
    if ("category" in value) != ("subcategory" in value) or (require_category and "category" not in value):
        raise ValueError(f"{label}: category and subcategory must be supplied together")
    for field_name in ("category", "subcategory", "title", "icon"):
        if field_name in value and (not isinstance(value[field_name], str) or not value[field_name].strip()):
            raise ValueError(f"{label}: {field_name} must be nonempty text")
    if "category" in value and value["category"] not in CATEGORY_ORDER:
        raise ValueError(f"{label}: unknown main category {value['category']!r}")
    for field_name in ("educational", "canonical", "exclude"):
        if field_name in value and not isinstance(value[field_name], bool):
            raise ValueError(f"{label}: {field_name} must be true or false")
    if "tags" in value:
        tags = value["tags"]
        if not isinstance(tags, list) or any(not isinstance(x, str) or not x.strip() for x in tags):
            raise ValueError(f"{label}: tags must be a list of nonempty strings")
    return dict(value)


@lru_cache(maxsize=1)
def builtin_catalog() -> Catalog:
    """Validate and prepare the metadata embedded in this Python script."""
    data = EMBEDDED_CATALOG_DATA
    if data.get("version") != 1:
        raise ValueError("Unsupported embedded catalog version")
    result = Catalog()
    for group_name, dest in (("apps", result.apps), ("filenames", result.filenames)):
        group = data.get(group_name, {})
        if not isinstance(group, dict):
            raise ValueError(f"Embedded {group_name} must be a dict")
        for raw_key, raw_meta in group.items():
            key = catalog_path_key(raw_key)
            if group_name == "filenames" and "/" in key:
                raise ValueError(f"Filename rule must not contain a folder: {raw_key}")
            if key in dest:
                raise ValueError(f"Duplicate case-insensitive key: {raw_key}")
            dest[key] = validate_metadata(raw_meta, f"{group_name}.{raw_key}")
    seen = set()
    for i, rule in enumerate(data.get("folders", [])):
        if not isinstance(rule, dict) or "prefix" not in rule:
            raise ValueError(f"Embedded folders[{i}] needs a prefix")
        prefix = catalog_path_key(rule["prefix"], folder=True)
        if prefix in seen:
            raise ValueError(f"Duplicate folder prefix: {prefix}")
        seen.add(prefix)
        meta = validate_metadata({k: v for k, v in rule.items() if k != "prefix"},
                                 f"folders[{i}]", require_category=True)
        result.folders.append((prefix, meta))
    result.folders.sort(key=lambda pair: -len(pair[0]))
    return result


def catalog_parts(rel_path: str, catalog: Catalog) -> Tuple[Dict[str, Any], Dict[str, Any], Dict[str, Any]]:
    rel = normalize_path(rel_path).casefold()
    prefix_meta = next((meta for prefix, meta in catalog.folders if rel.startswith(prefix)), {})
    return prefix_meta, catalog.filenames.get(Path(rel).name, {}), catalog.apps.get(rel, {})


def effective_metadata(rel_path: str, catalog: Catalog) -> Dict[str, Any]:
    folder_meta, filename_meta, path_meta = catalog_parts(rel_path, catalog)
    metadata: Dict[str, Any] = {}
    tag_sets: List[str] = []
    for layer in (folder_meta, filename_meta, path_meta):
        tag_sets.extend(layer.get("tags", []))
        metadata.update({key: value for key, value in layer.items() if key != "tags"})
    metadata["tags"] = list(dict.fromkeys(tag_sets))
    return metadata


# Searchable secondary tags, on top of user-written catalog tags.
SUBCATEGORY_SEARCH_TAGS = {
    "Concept Explorers & Lessons": ("tutorial", "lessons", "learn"),
    "Test Preparation": ("exam", "assessment", "practice test"),
    "Math Generators": ("worksheet", "generate"),
    "Printable Generators": ("printable", "worksheet", "PDF"),
    "Creative Writing & Prompts": ("writing", "creative writing", "prompts"),
    "Vocabulary & Spelling": ("spelling", "vocabulary"),
    "Casino Games": ("casino", "table game"),
    "Classic Board Games": ("board game", "table game"),
    "Dice Games": ("dice", "dice game", "table game"),
    "Racing Games": ("racing", "race", "sports"),
    "Astronomy & Space": ("astronomy", "space", "sun", "moon"),
    "Geography & Earth Science": ("geography", "earth", "maps"),
    "Music Analysis & Reference": ("music", "analysis", "reference", "tempo", "key"),
    "Audio & Video Tools": ("audio", "video", "transcript"),
    "Tournament & Event Management": ("tournament", "brackets", "events"),
    "Sports Games": ("sports", "game"),
    "PE Lessons & Resources": ("PE", "physical education", "phys ed", "gym", "lesson plans"),
    "PE Assessments & Worksheets": ("PE", "physical education", "gym", "assessment", "worksheet", "rubric"),
    "Sports Skills & Rules": ("PE", "physical education", "gym", "sports", "skills", "rules", "drills"),
    "Fitness & Conditioning": ("PE", "physical education", "gym", "fitness", "exercise", "workout"),
    "Gym Games & Activities": ("PE", "physical education", "gym", "activities", "movement", "games"),
    "Memory Games": ("memory", "training"),
    "Game Rules & Tutorials": ("rules", "tutorial", "how to play"),
    "MIDI & Music Creation": ("music", "MIDI", "composition"),
    "Sound Generation": ("sound", "audio"),
}


def tags_for(rel_path: str, subcategory: str, meta: Dict[str, Any], icon: str = "") -> Tuple[str, ...]:
    derived = SUBCATEGORY_SEARCH_TAGS.get(subcategory, ())
    all_tags = list(meta.get("tags", [])) + list(derived)
    if icon == "🎳" and subcategory == "Sports Games":
        all_tags.append("bowling game")
    return tuple(dict((tag.casefold(), tag) for tag in all_tags).values())


# PE-specific matching deliberately does not use the existing compact-substring
# matcher: "PE" must not match PEDMAS, speed, paper, or similar words.
PE_CATEGORY = "Physical Education (PE)"


def pe_normalize(text: str) -> str:
    # Split camel case and digits without expanding embedded acronyms.
    text = re.sub(r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])", " ", text)
    text = re.sub(r"(?<=[a-zA-Z])(?=[0-9])|(?<=[0-9])(?=[a-zA-Z])", " ", text)
    text = re.sub(r"\bp\s*\.\s*e\b\.?", " PE ", text, flags=re.I)
    return re.sub(r"[^a-z0-9]+", " ", text.casefold()).strip()


PE_EXPLICIT = re.compile(
    r"\b(?:pe|peplaybook|phys ed|physed|physical ed(?:ucation)?|physicaleducation|"
    r"physical literacy|gym(?:nasium)?|gym class|gymclass|adaptive physical education)\b"
)
PE_FITNESS = re.compile(
    r"\b(?:fitness|conditioning|workouts?|tabata|hiit|aerobics|calisthenics|"
    r"stretching|warm ups?|warmups?|cool downs?|cooldowns?|exercise routines?|"
    r"strength training|circuit training|heart rate training|active living|"
    r"health related fitness|physical activity)\b"
)
PE_SPORT = re.compile(
    r"\b(?:sports?|athletics|basketball|volleyball|badminton|soccer|football|"
    r"flag football|rugby|hockey|floor hockey|baseball|softball|handball|"
    r"dodgeball|kickball|pickleball|tennis|table tennis|track and field|track field|"
    r"trackandfield|cross country|gymnastics|swimming|curling|lacrosse|"
    r"cricket|ultimate frisbee|frisbee|archery|golf|bowling|wrestling|"
    r"skipping|jump rope|high jump|long jump|triple jump|shot put|discus|"
    r"javelin|hurdles|relay races?|sprints?|orienteering|dance|yoga)\b"
)
PE_ASSESSMENT = re.compile(r"\b(?:assessments?|worksheets?|assignments?|quizz?es?|quiz|tests?|rubrics?|exit tickets?|checklists?|question banks?|report cards?)\b")
PE_TEACHING = re.compile(r"\b(?:lessons?|lesson plans?|curriculum|instruction|instructional|teaching|teacher|coaching|coach|drills?|skills?|rules?|tutorials?|practice|playbook|sportsmanship|strategies|techniques|fundamentals|stations?|activities|activity|tactics)\b")
PE_ACTIVITY = re.compile(r"\b(?:gym games?|movement(?: skills)?|brain breaks?|active games?|team building|teamwork|cooperative games?|obstacle courses?|tag games?|parachute games?|recreation activities|outdoor activities)\b")
PE_NONCLASSROOM = re.compile(r"\b(?:stats|statistics|scores|scoreboard|standings|fantasy|trivia|simulator|simulation|arcade|video game|esports|manager|predictions?|betting)\b")
PE_OTHER_SUBJECT = re.compile(r"\b(?:math|numeracy|algebra|fraction[s]?|geometry|science|physics|chemistry|literacy|ela|spelling|grammar|history|geography|social studies)\b")


def classify_pe(rel_path: str, page_title: str = "") -> Tuple[str, str] | None:
    """Recognize PE purpose, not merely a sports theme in an unrelated app."""
    original = normalize_path(rel_path)
    parts = original.split("/")
    folders = [pe_normalize(part) for part in parts[:-1]]
    name = pe_normalize(Path(parts[-1]).stem)
    title = pe_normalize(page_title)
    local = f"{name} {title}"
    folder_pe = any(PE_EXPLICIT.search(part) for part in folders)
    explicit = bool(PE_EXPLICIT.search(local))
    # Keep non-PE sports statistics and recreational games in their existing areas.
    if not (explicit or folder_pe):
        if PE_OTHER_SUBJECT.search(local) or PE_NONCLASSROOM.search(local):
            return None
        if any(part in {"misc games", "math games", "arcade games", "sports games", "strategy games"} for part in folders):
            return None
        sports_instruction_folder = any(part == "sports fitness" for part in folders) and any(
            PE_SPORT.search(part) for part in folders if part != "sports fitness"
        )
        fitness_folder = any(part in {"fitness tools", "fitness conditioning", "workouts"} for part in folders)
        classroom_folder = any(part in {"teacher tools", "subject specific", "subject tests", "subjecttests"} for part in folders)
        if not (PE_FITNESS.search(local) or PE_ACTIVITY.search(local) or
                (PE_SPORT.search(local) and (PE_TEACHING.search(local) or PE_ASSESSMENT.search(local) or classroom_folder)) or
                sports_instruction_folder or fitness_folder):
            return None
    context = " ".join([part for part in folders if part != "sports fitness"] + [local])
    if PE_ASSESSMENT.search(local):
        subcategory = "PE Assessments & Worksheets"
    elif PE_ACTIVITY.search(local) or re.search(r"\b(?:games?|activities|stations?)\b", local) and not PE_SPORT.search(local):
        subcategory = "Gym Games & Activities"
    elif PE_FITNESS.search(context):
        subcategory = "Fitness & Conditioning"
    elif PE_SPORT.search(context):
        subcategory = "Sports Skills & Rules"
    else:
        subcategory = "PE Lessons & Resources"
    return PE_CATEGORY, subcategory


def classify_with_source(rel_path: str, catalog: Catalog, page_title: str = "",
                         display_title: str = "") -> Tuple[str, str, str]:
    rel = normalize_path(rel_path).casefold()
    filename = Path(rel).name
    # The dedicated Dice Games directory is authoritative, even when a
    # filename, HTML title, or another ancestor suggests a different category.
    if is_dice_games_directory(rel_path):
        return (*DICE_GAME_CATEGORY, "dice-games-directory")
    folder_meta, file_meta, path_meta = catalog_parts(rel, catalog)
    if "category" in path_meta:
        return path_meta["category"], path_meta["subcategory"], "catalog-path"
    if rel in EXACT_PATH_CATEGORIES:
        return (*EXACT_PATH_CATEGORIES[rel], "built-in-path")
    if "category" in file_meta:
        return file_meta["category"], file_meta["subcategory"], "catalog-filename"
    reviewed_category = app_name_override(
        rel_path, page_title, display_title, APP_CATEGORY_KEYS
    )
    if reviewed_category:
        return (*reviewed_category, "app-name-override")
    if filename in EXACT_APP_CATEGORIES:
        return (*EXACT_APP_CATEGORIES[filename], "built-in-filename")
    # Explicit file overrides retain priority, but PE resources can live in
    # broad teacher, subject, generator or miscellaneous folders.
    pe = classify_pe(rel_path, " ".join(filter(None, (display_title, page_title))))
    if pe:
        return (*pe, "physical-education")
    if "category" in folder_meta:
        return folder_meta["category"], folder_meta["subcategory"], "catalog-folder"
    if rel.startswith("subject_specific/subjecttests/"):
        return (*classify_subject_test(filename), "legacy-subject-test")
    if rel.startswith("creative_tools/generators/") and any(
        piece in rel for piece in ("arcadeweaver", "arcade_weaver")
    ):
        return "Art, Media & Creation", "Game Creation", "special-case"
    # Longest matching prefix wins; a parent folder cannot override its child.
    for prefix, category, subcategory in ORDERED_FOLDERS:
        if rel.startswith(prefix):
            return category, subcategory, "built-in-folder"
    # A filename is the final portion of the normalized relative path.
    forms = match_forms(rel)
    for rules, category, subcategory in MATCH_CATEGORIES:
        for rule in rules:
            if matches_rule(forms, rule):
                return category, subcategory, "legacy-keyword"
    return "Other / Unsorted", "Other", "unclassified"


@lru_cache(maxsize=4096)
def categorize_file(rel_path: str) -> Tuple[str, str]:
    """Classification using the Python-embedded rules and metadata."""
    category, subcategory, _ = classify_with_source(rel_path, builtin_catalog())
    return category, subcategory



def is_educational(entry: FileEntry) -> bool:
    """Include classroom-relevant apps, excluding gambling and NSFW content."""
    filename = entry.name.casefold()
    rel_path = normalize_path(entry.rel_path).casefold()

    if "nsfw" in rel_path:
        return False
    if any(token in rel_path for token in EDUCATIONAL_BLOCKED_PATH_TOKENS):
        return False
    if filename in EDUCATIONAL_EXCLUDE_FILENAMES:
        return False
    if "tetris" in filename or "tetris_games/" in rel_path or any(
        key == "typingtetris" for key in app_name_keys(entry.title)
    ):
        return False
    if entry.educational_override is not None:
        return entry.educational_override

    if entry.category in EDUCATIONAL_CATEGORIES:
        return True
    if filename in EDUCATIONAL_GAME_INCLUDE_FILENAMES:
        return True
    # Allow recognizable educational game topics, but only when there is no
    # excluded casino or adult content in the path (checked above).
    return any(keyword in filename for keyword in EDUCATIONAL_INCLUDE_KEYWORDS)


# ---------------------------------------------------------------------------
# Scanning
# ---------------------------------------------------------------------------

def iter_matching_files(
    root: Path,
    exts: Sequence[str],
    exclude_dirs: Sequence[str],
    include_root_files: bool,
    hide_root_index_html: bool,
    hide_all_index_html: bool,
    hide_nsfw_anywhere: bool,
) -> Iterable[Path]:
    exts_norm = {normalize_ext(e) for e in exts} - {""} or {".html"}
    excluded = {d.casefold() for d in exclude_dirs}
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d.casefold() not in excluded]
        directory = Path(dirpath)
        if directory == root and not include_root_files:
            continue
        for filename in filenames:
            if os.path.splitext(filename)[1].casefold() not in exts_norm:
                continue
            path = directory / filename
            if should_include_file(
                path=path,
                root=root,
                exts_norm=exts_norm,
                include_root_files=include_root_files,
                hide_root_index_html=hide_root_index_html,
                hide_all_index_html=hide_all_index_html,
                hide_nsfw_anywhere=hide_nsfw_anywhere,
            ):
                yield path


def scan_files(
    root: Path,
    exts: Sequence[str],
    exclude_dirs: Sequence[str],
    include_root_files: bool,
    hide_root_index_html: bool,
    hide_all_index_html: bool,
    hide_nsfw_anywhere: bool,
    catalog: Catalog | None = None,
    recent_source: str = "filesystem",
    return_raw: bool = False,
    prefer_page_titles: bool = False,
    outputs: Sequence[Path] = (),
) -> List[FileEntry]:
    entries: List[FileEntry] = []
    catalog = catalog or builtin_catalog()
    git_timestamps = git_last_changed(root) if recent_source == "git" else {}
    if recent_source == "git" and not git_timestamps:
        print("Note: Git dates unavailable; falling back to filesystem dates.")

    skip = {Path(os.path.abspath(p)) for p in outputs}
    for path in iter_matching_files(
        root=root,
        exts=exts,
        exclude_dirs=exclude_dirs,
        include_root_files=include_root_files,
        hide_root_index_html=hide_root_index_html,
        hide_all_index_html=hide_all_index_html,
        hide_nsfw_anywhere=hide_nsfw_anywhere,
    ):
        if path in skip:
            continue
        rel = path.relative_to(root).as_posix()
        try:
            # Some extracted archives carry ZIP times ahead of the computer clock.
            # Cap those invalid future timestamps without changing the file itself.
            stat = path.stat()
            size = stat.st_size
            mtime = min(stat.st_mtime, time.time())
        except OSError:
            mtime = size = None

        meta = effective_metadata(rel, catalog)
        if meta.get("exclude", False):
            continue
        # Inspect HTML titles even when filename-based display titles are used.
        # The title reader is bounded to 512 KiB; PDFs and other formats use paths.
        page_title, noindex = read_head(path)
        category, subcategory, method = classify_with_source(
            rel, catalog, page_title, meta.get("title", "")
        )
        suggested_title = (page_title or display_name(path.parent.name)) if path.name.casefold() == "index.html" else title_for_path(path)
        # A short HTML title is preferable to the filename only when explicitly requested.
        if prefer_page_titles and page_title and len(page_title) <= 75 and "\n" not in page_title:
            suggested_title = page_title
        title = meta.get("title", suggested_title)
        stamp = git_timestamps.get(rel.casefold(), mtime)
        icon = ("🎲" if is_dice_games_directory(rel) else meta.get("icon")) or icon_for_file(
            rel, category, subcategory, page_title, title
        )
        entries.append(
            FileEntry(
                name=Path(rel).name,
                rel_path=rel,
                title=title,
                category=category,
                subcategory=subcategory,
                icon=icon,
                mtime=stamp, size=size, noindex=noindex,
                tags=tags_for(rel, subcategory, meta, icon),
                classification_source=method, page_title=page_title,
                educational_override=meta.get("educational"),
                canonical=meta.get("canonical", False),
            )
        )

    if return_raw:
        return entries
    return sorted_entries(deduplicate_entries(entries))


def sorted_entries(entries: List[FileEntry]) -> List[FileEntry]:
    category_rank = {category: index for index, category in enumerate(CATEGORY_ORDER)}
    entries.sort(
        key=lambda item: (
            category_rank.get(item.category, 999),
            item.subcategory.casefold(),
            item.title.casefold(),
            item.rel_path.casefold(),
        )
    )
    return entries


# ---------------------------------------------------------------------------
# Folder tree, used for optional maintenance view
# ---------------------------------------------------------------------------

def get_or_create_dir(parent: FolderNode, dir_name: str, full_rel: str) -> FolderNode:
    if dir_name not in parent.dirs:
        parent.dirs[dir_name] = FolderNode(name=dir_name, rel_path=full_rel)
    return parent.dirs[dir_name]


def add_file_to_tree(tree: FolderNode, entry: FileEntry) -> None:
    parts = [p for p in normalize_path(entry.rel_path).split("/") if p]
    parts.pop()  # filename
    node = tree
    node.count += 1
    accum = ""
    for dirname in parts:
        accum = f"{accum}/{dirname}" if accum else dirname
        node = get_or_create_dir(node, dirname, accum)
        node.count += 1
    node.files.append(entry)


def build_folder_tree(entries: Sequence[FileEntry]) -> FolderNode:
    tree = FolderNode(name="", rel_path="")
    for entry in entries:
        add_file_to_tree(tree, entry)
    return tree


def absolute_day_label(mtime: float) -> str:
    return datetime.fromtimestamp(mtime).strftime("%B %d, %Y")


def recent_entries(entries: Sequence[FileEntry], days: int) -> List[FileEntry]:
    cutoff = datetime.now().timestamp() - (days * 24 * 60 * 60)
    recent = [entry for entry in entries if entry.mtime is not None and entry.mtime >= cutoff]
    recent.sort(key=lambda item: item.mtime or 0, reverse=True)
    return recent


# ---------------------------------------------------------------------------
# Page assets
# ---------------------------------------------------------------------------

INDEX_CSS = r"""  :root {
    color-scheme: light;
    --bg:#f4f6f8;
    --panel:#ffffff;
    --panel-soft:#fafbfc;
    --border:#e4e8ee;
    --text:#1f2937;
    --muted:#667085;
    --link:#0b66d0;
    --accent:#2563eb;
    --accent-soft:#eef5ff;
    --shadow:0 8px 28px rgba(15, 23, 42, .08);
    --radius:18px;
  }
  * { box-sizing:border-box; }
  html { scroll-behavior:smooth; }
  body { margin:0; font-family:Arial, sans-serif; color:var(--text); background:var(--bg); }
  a { color:var(--link); text-decoration:none; }
  a:hover { text-decoration:underline; }
  .page { max-width:1500px; margin:0 auto; padding:24px; }
  .hero {
    background:linear-gradient(135deg, #ffffff, #f8fbff);
    border:1px solid var(--border);
    border-radius:24px;
    box-shadow:var(--shadow);
    padding:24px;
    margin-bottom:20px;
  }
  .hero h1 { margin:0 0 8px; font-size:clamp(26px, 3vw, 38px); letter-spacing:-.03em; }
  .hero p { margin:0; color:var(--muted); line-height:1.5; }
  .hero .index-summary { line-height:1.25; }
  .hero .ai-note { margin-top:0; }
  .hero .ai-note a { font-weight:800; }
  .pill-row { display:flex; flex-wrap:wrap; gap:8px; margin-top:14px; }
  .pill {
    display:inline-flex; align-items:center; gap:6px;
    padding:6px 10px; border:1px solid var(--border); border-radius:999px;
    background:#fff; color:var(--muted); font-size:.92rem;
  }
  .layout {
    display:grid;
    grid-template-columns:300px minmax(0, 1fr);
    grid-template-areas:"sidebar search" "sidebar content";
    gap:20px;
    align-items:start;
  }
  .layout-search { grid-area:search; }
  .sidebar {
    grid-area:sidebar;
    position:sticky;
    top:18px;
    background:var(--panel);
    border:1px solid var(--border);
    border-radius:var(--radius);
    box-shadow:var(--shadow);
    padding:18px;
  }
  .sidebar h2 { margin:0 0 14px; font-size:18px; }
  .sidebar-list { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:5px; }
  .sidebar-list a { display:block; padding:8px 10px; border-radius:12px; color:var(--text); }
  .sidebar-list a:hover { background:var(--accent-soft); color:var(--link); text-decoration:none; }
  .content { grid-area:content; display:flex; flex-direction:column; gap:18px; }
  .category-block {
    background:var(--panel);
    border:1px solid var(--border);
    border-radius:var(--radius);
    box-shadow:var(--shadow);
    padding:18px;
  }
  .category-heading {
    display:flex;
    align-items:center;
    gap:10px;
    font-size:21px;
    font-weight:800;
    margin-bottom:14px;
    letter-spacing:-.02em;
  }
  [hidden] { display:none !important; }
  @media screen {
    body:not(.filtering) .subcategory-block {
      content-visibility:auto;
      contain-intrinsic-height:auto var(--estimate);
    }
  }
  .subcategory-block {
    border:1px solid var(--border);
    border-radius:16px;
    background:var(--panel-soft);
    padding:14px;
  }
  .subcategory-block + .subcategory-block { margin-top:14px; }
  .subcategory-block h3 { margin:0 0 10px; font-size:16px; }
  .app-list { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:8px; }
  .app-item {
    min-width:0;
    padding:10px 12px;
    border-radius:12px;
    background:#fff;
    border:1px solid rgba(228,232,238,.75);
  }
  .app-item:hover { border-color:#cbd8e8; box-shadow:0 4px 16px rgba(15,23,42,.06); }
  .app-item a { display:inline-flex; align-items:center; gap:4px; font-weight:700; color:var(--text); }
  .app-item a:hover { color:var(--link); text-decoration:none; }
  .app-title { overflow-wrap:anywhere; }
  .path-note { display:block; margin-top:4px; color:var(--muted); font-size:.82rem; overflow-wrap:anywhere; }
  .changed-note { display:inline-block; margin-left:8px; color:var(--muted); font-size:.88rem; }
  .muted { color:var(--muted); font-weight:400; margin-left:4px; font-size:.92em; }
  .icon { display:inline-block; width:24px; text-align:center; margin-right:2px; flex:0 0 auto; }
  .new-badge {
    display:inline-block;
    margin-left:8px;
    padding:2px 8px;
    border-radius:999px;
    background:#ffe7a8;
    color:#7a5300;
    font-size:.75rem;
    font-weight:800;
    vertical-align:middle;
  }
  .recent-empty, .section-note { margin:0 0 12px; color:var(--muted); line-height:1.45; }
  .search-panel {
    background:var(--panel);
    border:1px solid var(--border);
    border-radius:var(--radius);
    box-shadow:var(--shadow);
    padding:16px 18px;
  }
  .search-label { display:block; font-size:14px; font-weight:800; margin-bottom:8px; color:var(--muted); }
  .search-input {
    width:100%;
    padding:12px 14px;
    border:1px solid var(--border);
    border-radius:12px;
    font-size:16px;
    background:#fff;
    color:var(--text);
  }
  .search-input:focus {
    outline:none;
    border-color:#b9d4f5;
    box-shadow:0 0 0 4px rgba(11, 102, 208, .10);
  }
  .search-help { margin-top:8px; color:var(--muted); font-size:.92em; }
  .search-empty {
    display:none;
    background:var(--panel);
    border:1px solid var(--border);
    border-radius:var(--radius);
    box-shadow:var(--shadow);
    padding:18px;
    color:var(--muted);
  }
  details {
    margin:10px 0;
    border:1px solid var(--border);
    border-radius:14px;
    background:var(--panel-soft);
    overflow:hidden;
  }
  summary {
    cursor:pointer;
    padding:12px 14px;
    font-weight:800;
    user-select:none;
    list-style:none;
  }
  summary::-webkit-details-marker { display:none; }
  summary::before { content:"▸"; display:inline-block; width:18px; color:#666; }
  details[open] summary::before { content:"▾"; }
  .nested { padding:0 12px 12px 18px; }
  .folder-list { padding:10px 0; }
  .footer { margin-top:18px; color:var(--muted); font-size:.95em; }
  .last-updated { margin-bottom:0; }
  .footer a { font-weight:800; }
  @media (max-width: 980px) {
    .page { padding:14px; }
    .layout {
      grid-template-columns:1fr;
      grid-template-areas:"search" "sidebar" "content";
    }
    .sidebar { position:static; }
  }"""

INDEX_JS = r"""(() => {
  const byId = id => document.getElementById(id);
  const input = byId('site-search');
  const folder = byId('folder-view');
  const recent = byId('recently-changed');
  const [tree, changes] = JSON.parse(byId('index-data').textContent);
  const cards = Array.from(document.querySelectorAll('.subcategory-block .app-item'));
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  function show(el, visible) {
    if (el.hidden === visible) el.hidden = !visible;
  }
  const copy = id => {
    const el = cards[id].cloneNode(true);
    el.hidden = false;
    el.removeAttribute('data-tags');
    return el;
  };
  const recentCards = [];
  if (changes.length) {
    const date = new Intl.DateTimeFormat(undefined, {dateStyle:'long'});
    const time = new Intl.DateTimeFormat(undefined, {hour:'numeric',minute:'2-digit'});
    const day = d => Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
    const now = new Date();
    const list = make('ul','app-list recent-list');
    for (const [id, ms] of changes) {
      const d = new Date(Math.min(ms, now.getTime()));
      const age = (day(now) - day(d)) / 86400000;
      const item = copy(id);
      item.classList.add('recent-item');
      item.querySelector('.new-badge')?.remove();
      const note = make('span','changed-note', age === 0 ? 'Today' : age === 1 ? 'Yesterday' : age + ' days ago');
      note.title = 'Changed ' + date.format(d) + ' at ' + time.format(d);
      item.append(note);
      list.append(item);
      recentCards.push([id,item]);
    }
    recent.append(list);
  }

  // Only mount a branch when opened or when it contains a search match.
  let matches = null;
  function branch([icon,label,count,files,children,root]) {
    let box;
    function header() {
      if (box) return box;
      box = make('details','dir-block');
      const summary = make('summary','');
      summary.append(make('span','icon',icon),label+' ',make('span','muted','('+count+')'));
      box.append(summary);
      box.addEventListener('toggle', () => { if (box.open) mount(); });
      if (root) { box.open = true; mount(); }
      return box;
    }
    let nested;
    const rows = [];
    function mount() {
      if (nested) return;
      nested = make('div','nested');
      for (const child of branches) nested.append(child.header());
      if (files.length) {
        const list = make('ul','app-list folder-list');
        for (const id of files) {
          const row = copy(id);
          rows.push([id,row]);
          list.append(row);
        }
        nested.append(list);
      }
      box.append(nested);
    }
    const branches = children.map(branch);
    let wasOpen = !!root;
    function filter(first) {
      if (first) wasOpen = !!box?.open;
      let visible = !matches || files.some(id => matches[id]);
      for (const child of branches) if (child.filter(first)) visible = true;
      if (!box && !matches) return visible;
      header();
      if (matches && visible) mount();
      show(box,visible);
      box.open = matches ? visible : wasOpen;
      for (const [id,row] of rows) show(row,!matches || matches[id]);
      return visible;
    }
    return {header,filter};
  }
  const folders = tree.map(branch);
  for (const entry of folders) folder.append(entry.header());

  // Build the search strings on first input, using the static links and headings.
  const links = Array.from(document.querySelectorAll('.sidebar-list a'), a => [a.parentElement,byId(a.hash.slice(1))]);
  let index;
  function prepare(card) {
    const sub = card.closest('.subcategory-block');
    const cat = sub.parentElement;
    const path = decodeURIComponent(card.querySelector('a').getAttribute('href'));
    const title = card.querySelector('.app-title').textContent;
    const heading = cat.querySelector('.category-heading').children[1].textContent;
    const group = sub.querySelector('h3').firstChild.textContent.trim();
    const text = [title,path.split('/').pop(),path,heading,group,card.dataset.tags || ''].join(' ').toLowerCase();
    return {text,sub,cat};
  }
  let frame, previous = '';
  function search() {
    const q = input.value.trim().toLowerCase();
    if (q === previous) return;
    if (!index) index = cards.map(prepare);
    const first = !previous;
    previous = q;
    document.body.classList.toggle('filtering',!!q);
    const visible = new Set();
    matches = q ? index.map(row => row.text.includes(q)) : null;
    for (const [id,row] of index.entries()) {
      const hit = !matches || matches[id];
      show(cards[id],hit);
      if (hit) { visible.add(row.sub); visible.add(row.cat); }
    }
    for (const el of sections) show(el,!q || visible.has(el));
    for (const [id,row] of recentCards) show(row,!matches || matches[id]);
    show(recent,!matches || recentCards.some(([id]) => matches[id]));
    for (const dir of folders) dir.filter(first);
    if (folder) show(folder,!q || visible.size > 0);
    for (const [li,target] of links) show(li,!target || !target.hidden);
    byId('search-empty').style.display = q && !visible.size ? 'block' : 'none';
  }
  const sections = document.querySelectorAll('.subcategory-block,.searchable-category:not(.recent-section)');
  input.addEventListener('input', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(search);
  });
  window.addEventListener('pageshow',search);
})();
"""


def compact_asset(source: str) -> str:
    # The embedded assets use full-line comments and no multiline strings.
    return "".join(line.strip() for line in source.splitlines()
                   if not line.lstrip().startswith("//"))


def render_app_item(entry: FileEntry, recent_paths: set[str]) -> str:
    badge = '<span class="new-badge">RECENT</span>' if entry.rel_path in recent_paths else ""
    tags = f' data-tags="{esc(" ".join(entry.tags))}"' if entry.tags else ""
    return (
        f'<li class="app-item"{tags}>'
        f'<a href="{esc(href_for(entry.rel_path))}" target="_blank" rel="noopener noreferrer">'
        f'<span class="icon">{esc(entry.icon)}</span>'
        f'<span class="app-title">{esc(entry.title)}</span></a>{badge}</li>'
    )


def render_recent_section(recent: Sequence[FileEntry], recent_days: int) -> str:
    message = "" if recent else (
        f'<p class="recent-empty">No files were added or changed in the last {recent_days} days.</p>'
    )
    return (
        '<section class="category-block recent-section searchable-category" id="recently-changed">'
        '<div class="category-heading"><span class="icon">🕒</span><span>Recent Changes</span></div>'
        + message + '</section>'
    )


def group_entries(entries: Sequence[FileEntry]) -> Dict[str, Dict[str, List[FileEntry]]]:
    grouped: Dict[str, Dict[str, List[FileEntry]]] = {category: {} for category in CATEGORY_ORDER}

    for entry in entries:
        grouped.setdefault(entry.category, {})
        grouped[entry.category].setdefault(entry.subcategory, []).append(entry)

    # The input already follows category, subcategory, title and path order.
    return grouped


def render_sidebar(entries: Sequence[FileEntry], recent_count: int, include_folder_view: bool) -> str:
    counts: Dict[str, int] = {category: 0 for category in CATEGORY_ORDER}
    for entry in entries:
        counts[entry.category] = counts.get(entry.category, 0) + 1

    links: List[str] = []

    for category in CATEGORY_ORDER:
        count = counts.get(category, 0)
        if count <= 0:
            continue
        links.append(
            f'<li><a href="#{esc(slugify(category))}"><span class="icon">{esc(CATEGORY_ICONS.get(category, "📁"))}</span>'
            f'{esc(category)} <span class="muted">({count})</span></a></li>'
        )

    if include_folder_view:
        links.append('<li><a href="#folder-view"><span class="icon">🗂</span>Folder View</a></li>')

    links.append(
        f'<li><a href="#recently-changed"><span class="icon">🕒</span>'
        f'Recent Changes <span class="muted">({recent_count})</span></a></li>'
    )

    return '<ul class="sidebar-list">' + "\n".join(links) + '</ul>'


def render_category_sections(grouped: Dict[str, Dict[str, List[FileEntry]]], recent_paths: set[str]) -> str:
    sections: List[str] = []

    for category in CATEGORY_ORDER:
        subgroups = grouped.get(category, {})
        if not subgroups:
            continue

        category_count = sum(len(items) for items in subgroups.values())
        category_icon = CATEGORY_ICONS.get(category, "📁")
        subcategory_html: List[str] = []

        for subcategory in sorted(subgroups.keys(), key=lambda s: s.casefold()):
            items = subgroups[subcategory]
            item_html = "".join(render_app_item(entry, recent_paths) for entry in items)
            subcategory_html.append(
                f'<section class="subcategory-block" style="--estimate:{20 + 50*len(items)}px">'
                f'<h3>{esc(subcategory)} <span class="muted">({len(items)})</span></h3>'
                f'<ul class="app-list">{item_html}</ul>'
                f'</section>'
            )

        sections.append(
            f'<section class="category-block searchable-category" id="{esc(slugify(category))}">'
            f'<div class="category-heading"><span class="icon">{esc(category_icon)}</span>'
            f'<span>{esc(category)}</span><span class="muted">({category_count})</span></div>'
            + "".join(subcategory_html)
            + '</section>'
        )

    return "".join(sections)


def folder_data(entries: Sequence[FileEntry], ids: Dict[str, int]) -> list:
    """Store only folder labels, counts and references to static cards."""
    tree = build_folder_tree(entries)

    def files(node):
        return [ids[e.rel_path] for e in sorted(node.files, key=lambda e: e.title.casefold())]

    def children(node):
        return [[icon_for(child.name, True), display_name(child.name), child.count,
                 files(child), children(child)]
                for child in sorted(node.dirs.values(), key=lambda d: d.name.casefold())]

    result = children(tree)
    if tree.files:
        result.insert(0, ["🏠", "Root Files", len(tree.files), files(tree), [], True])
    return result


FOLDER_VIEW = (
    '<section class="category-block folder-view-section" id="folder-view">'
    '<div class="category-heading"><span class="icon">🗂</span><span>Repository Folder View</span></div>'
    '<p class="section-note">This maintenance view keeps the original folder structure, but the main list above is grouped by app purpose.</p>'
    '</section>'
)


def render_page(
    entries: Sequence[FileEntry],
    recent_days: int,
    include_folder_view: bool,
    title: str = "jwesters website",
    intro: str | None = None,
) -> str:
    # Numeric card references must follow the exact rendered order.
    groups = group_entries(entries)
    entries = [item for cat in CATEGORY_ORDER for key in sorted(groups[cat], key=str.casefold)
               for item in groups[cat][key]]
    now = datetime.now()
    formatted = now.strftime("%B %d, %Y at %I:%M %p")
    generated_date_iso = now.date().isoformat()
    intro_text = intro or "Apps are grouped by purpose first, with the original folder view kept for maintenance."
    total_items = len(entries)
    status = "No matching files found." if total_items == 0 else f"{total_items} files indexed"

    recent = recent_entries(entries, recent_days)
    recent_paths = {entry.rel_path for entry in recent}

    sidebar_html = render_sidebar(entries, recent_count=len(recent), include_folder_view=include_folder_view)
    recent_html = render_recent_section(recent, recent_days)
    category_html = render_category_sections(groups, recent_paths)
    folder_html = FOLDER_VIEW if include_folder_view else ""
    ids = {entry.rel_path: i for i, entry in enumerate(entries)}
    folders = folder_data(entries, ids) if include_folder_view else []
    changes = [[ids[e.rel_path], round(e.mtime * 1000)] for e in recent]
    # Escape HTML delimiters so filenames cannot terminate the JSON script.
    data = json.dumps([folders, changes], ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")

    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="google-site-verification" content="SBtRtL4U9h1--pGC9ClZ9FYoPDZgBFoah6SZm6kX39g" />
<title>{esc(title)}</title>
<style>
{compact_asset(INDEX_CSS)}
</style>
<noscript><style>.layout-search,.folder-view-section,.recent-section,.sidebar-list a[href="#folder-view"],.sidebar-list a[href="#recently-changed"]{{display:none}}</style></noscript>
</head>
<body data-generated-date="{esc(generated_date_iso)}">
  <div class="page">
    <header class="hero">
      <h1>{esc(title)}</h1>
      <p class="index-summary">{esc(status)} · {esc(intro_text)}</p>
      <p class="ai-note">Apps were created with the use of AI. Please see my <a href="https://github.com/jwesters/" target="_blank" rel="noopener noreferrer">Github</a> for more info.<br>
      Generated: <strong>{esc(formatted)}</strong></p>
    </header>

    <div class="layout">
      <section class="search-panel layout-search">
        <label class="search-label" for="site-search">Search apps</label>
        <input id="site-search" class="search-input" type="search" placeholder="Type a file, topic, folder, or category..." autocomplete="off" />
        <div class="search-help">Search updates the app list, sidebar, recent files, and folder view instantly.</div>
      </section>

      <aside class="sidebar">
        <h2>Browse</h2>
        {sidebar_html}
      </aside>

      <main class="content">
        <div id="search-empty" class="search-empty">No matching apps found.</div>
        {category_html}
        {folder_html}
        {recent_html}
        <div class="footer">
          <div class="last-updated">Last updated: <strong>{esc(formatted)}</strong></div>
          <a href="https://github.com/jwesters/" target="_blank" rel="noopener noreferrer">jwesters github repo</a>
        </div>
      </main>
    </div>
  </div>

<script type="application/json" id="index-data">{data}</script>
<script>
{compact_asset(INDEX_JS)}
</script>
</body>
</html>
'''


# ---------------------------------------------------------------------------
# Git dates, audit, and self-checks
# ---------------------------------------------------------------------------

@lru_cache(maxsize=4)
def git_last_changed(root: Path) -> Dict[str, float]:
    """One Git invocation for last-committed dates; untracked files use mtime.

    Unlike filesystem timestamps, committed Git dates are not changed merely
    by extracting an archive or copying a directory. A newly renamed path
    gets its rename commit date after that commit is made.
    """
    try:
        proc = subprocess.run(
            ["git", "-c", "core.quotepath=false", "log", "--no-renames", "--format=__INDEX_COMMIT__%ct", "--name-only", "--", "."],
            cwd=root, capture_output=True, text=True, encoding="utf-8", errors="replace",
            timeout=45, check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return {}
    if proc.returncode:
        return {}
    times: Dict[str, float] = {}
    stamp: float | None = None
    now = time.time()
    for raw in proc.stdout.splitlines():
        line = raw.strip()
        if line.startswith("__INDEX_COMMIT__"):
            try:
                stamp = min(float(line.split("__INDEX_COMMIT__", 1)[1]), now)
            except ValueError:
                stamp = None
        elif stamp is not None and line and not line.startswith("__INDEX_"):
            times.setdefault(normalize_path(line).casefold(), stamp)
    return times


def normalized_duplicate_title(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", title.casefold()).strip()


def find_identical_files(root: Path, entries: Sequence[FileEntry]) -> List[List[str]]:
    """Detect byte-for-byte duplicates even when their filenames or titles differ.

    Size checking avoids hashing every large application on each index build.
    """
    same_size: Dict[int, List[FileEntry]] = collections.defaultdict(list)
    for entry in entries:
        try:
            size = entry.size if entry.size is not None else (root / entry.rel_path).stat().st_size
            same_size[size].append(entry)
        except OSError:
            pass
    identical: List[List[str]] = []
    for group in same_size.values():
        if len(group) < 2:
            continue
        hashes: Dict[str, List[str]] = collections.defaultdict(list)
        for entry in group:
            path = root / entry.rel_path
            try:
                hasher = hashlib.sha256()
                with path.open("rb") as stream:
                    for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                        hasher.update(chunk)
                hashes[hasher.hexdigest()].append(entry.rel_path)
            except OSError:
                continue
        identical.extend(sorted(paths) for paths in hashes.values() if len(paths) > 1)
    return sorted(identical)


def audit_entries(root: Path, raw: Sequence[FileEntry], indexed: Sequence[FileEntry],
                  catalog: Catalog, recent_source: str, recent_days: int = 7) -> Dict[str, Any]:
    """Find actionable issues without altering or deleting any application."""
    by_title: Dict[str, List[FileEntry]] = collections.defaultdict(list)
    counts: Dict[str, int] = collections.Counter()
    categories: Dict[str, Dict[str, int]] = collections.defaultdict(lambda: collections.Counter())
    for entry in raw:
        by_title[normalized_duplicate_title(entry.title)].append(entry)
        counts[entry.classification_source] += 1
    for entry in indexed:
        categories[entry.category][entry.subcategory] += 1

    duplicate_groups = []
    for title, group in sorted(by_title.items()):
        if not title or len(group) <= 1:
            continue
        duplicate_groups.append({
            "title": title,
            "paths": sorted(e.rel_path for e in group),
            "automatically_suppressed": (title in DEDUPLICATE_DISPLAY_TITLES or
                                         any(e.canonical for e in group)),
        })

    identical_groups = find_identical_files(root, raw)
    indexed_paths = {e.rel_path.casefold() for e in indexed}
    unclassified = sorted(e.rel_path for e in raw if e.category == "Other / Unsorted")
    fallback = sorted(e.rel_path for e in indexed if e.classification_source in
                      ("legacy-keyword", "unclassified", "legacy-subject-test"))
    missing = sorted(e.rel_path for e in indexed if not (root / e.rel_path).is_file())
    all_scanned_paths = {e.rel_path.casefold() for e in raw}
    stale_metadata = sorted(path for path in catalog.apps if path not in all_scanned_paths)
    suppressed = sorted(e.rel_path for e in raw if e.rel_path.casefold() not in indexed_paths)
    # Review hints are not proof of a wrong category. Recent timestamps are
    # a proxy for new or changed apps, not a historical first-seen database.
    icon_review = []
    category_review = []
    recent_unreviewed = []
    cutoff = time.time() - max(1, recent_days) * 86400
    generic_icons = {safe_icon(x) for x in ("🏠", "📁", "📄", "🎮", "🕹️", "🛠️", "⚙️", "🧰")}
    for entry in indexed:
        rel = entry.rel_path
        base = entry.name.casefold()
        meta = effective_metadata(rel, catalog)
        expected_icon = app_name_override(rel, entry.page_title, entry.title, APP_ICON_KEYS)
        expected_category = app_name_override(rel, entry.page_title, entry.title, APP_CATEGORY_KEYS)
        if is_dice_games_directory(rel):
            expected_icon, expected_category = "🎲", DICE_GAME_CATEGORY
        ico = safe_icon(entry.icon)
        actual = (entry.category, entry.subcategory)
        explicit_cat = entry.classification_source in (
            "catalog-path", "built-in-path", "catalog-filename",
            "built-in-filename", "app-name-override", "dice-games-directory")
        explicit_icon = bool(meta.get("icon") or expected_icon or base in CUSTOM_ICONS_CASEFOLD)
        item = {"path": rel, "title": entry.title, "category": entry.category,
                "subcategory": entry.subcategory, "icon": entry.icon,
                "classification_source": entry.classification_source}
        reasons = []
        if ico == "🏠":
            reasons.append("home icon on an application")
        elif ico in generic_icons and not explicit_icon:
            reasons.append("generic icon; consider a specific app icon")
        if actual == DICE_GAME_CATEGORY and ico != "🎲":
            reasons.append("dice game without dice icon")
        if ico == "🎲" and actual == ("Math & Numeracy", "Math Games") and not explicit_icon:
            reasons.append("dice icon on a math game without an explicit dice rule")
        if expected_icon and ico != safe_icon(expected_icon) and not meta.get("icon"):
            reasons.append("icon differs from reviewed app rule")
        # Only flag strongly suggestive icons, not general cross-subject icons
        # (e.g. a target can be appropriate in both math and arcade games).
        sports_icons = {"🎳", "🏌", "⛳", "🏐", "🏀", "⚾", "🏓", "🛹", "🏂", "🏍", "🥌"}
        if (ico in sports_icons and entry.category == ARCADE_CATEGORY and
                entry.subcategory not in ("Sports Games", "Racing Games") and not explicit_cat):
            reasons.append("sports-themed icon in a non-sports arcade section; verify gameplay")
        if reasons:
            icon_review.append({**item, "reasons": reasons,
                                "suggested_icon": expected_icon})
        if expected_category and actual != expected_category and entry.classification_source not in (
                "catalog-path", "catalog-filename", "built-in-path"):
            category_review.append({**item, "reason": "category differs from reviewed app rule",
                                    "suggested_category": expected_category[0],
                                    "suggested_subcategory": expected_category[1]})
        elif entry.subcategory == "Other Games" or entry.category == "Other / Unsorted":
            category_review.append({**item, "reason": "broad fallback category; review purpose"})
        if entry.mtime is not None and entry.mtime >= cutoff and not explicit_cat and not explicit_icon:
            recent_unreviewed.append({**item, "reason": "recent app without reviewed icon or exact category"})
    warnings = []
    if icon_review:
        warnings.append(f"{len(icon_review)} app icon(s) need review")
    if category_review:
        warnings.append(f"{len(category_review)} app categorization(s) need review")
    if recent_unreviewed:
        warnings.append(f"{len(recent_unreviewed)} recent app(s) have no explicit icon/category review")
    if unclassified:
        warnings.append(f"{len(unclassified)} unclassified app(s) need review")
    if duplicate_groups:
        warnings.append(f"{len(duplicate_groups)} duplicate display-title group(s) found (including automatically hidden copies)")
    if identical_groups:
        warnings.append(f"{len(identical_groups)} byte-identical file group(s) found")
    if missing:
        warnings.append(f"{len(missing)} indexed path(s) do not exist")
    if stale_metadata:
        warnings.append(f"{len(stale_metadata)} embedded app override(s) refer to missing paths")
    if fallback:
        warnings.append(f"{len(fallback)} app(s) rely on legacy keyword classification and need review")

    return {
        "generated": datetime.now().astimezone().isoformat(timespec="seconds"),
        "root": str(root),
        "recent_source": recent_source,
        "summary": {
            "scanned": len(raw), "indexed": len(indexed), "suppressed_known_duplicates": len(suppressed),
            "educational": sum(is_educational(e) for e in indexed),
            "unclassified": len(unclassified), "duplicate_title_groups": len(duplicate_groups),
            "unresolved_duplicate_title_groups": sum(not g["automatically_suppressed"] for g in duplicate_groups),
            "identical_content_groups": len(identical_groups),
            "legacy_rules_used": len(fallback), "stale_catalog_paths": len(stale_metadata),
            "icon_review_count": len(icon_review), "category_review_count": len(category_review),
            "recent_unreviewed_count": len(recent_unreviewed),
        },
        "category_counts": {cat: dict(sorted(subgroups.items())) for cat, subgroups in sorted(categories.items())},
        "classification_sources": dict(sorted(counts.items())),
        "warnings": warnings,
        "unclassified_paths": unclassified,
        "legacy_classified_paths": fallback,
        "icon_review": icon_review,
        "category_review": category_review,
        "recent_unreviewed_apps": recent_unreviewed,
        "duplicate_titles": duplicate_groups,
        "identical_content": identical_groups,
        "suppressed_duplicate_paths": suppressed,
        "missing_index_targets": missing,
        "stale_catalog_paths": stale_metadata,
    }


def audit_has_problems(report: Dict[str, Any]) -> bool:
    """Only actionable issues warrant an on-disk audit file.

    Intentionally suppressed duplicates still count: a second physical copy
    remains on disk even if only one link is shown in the HTML index.
    """
    summary = report["summary"]
    return any((
        summary["unclassified"], summary["duplicate_title_groups"],
        summary["identical_content_groups"], summary["legacy_rules_used"],
        summary["stale_catalog_paths"], report["missing_index_targets"],
        summary.get("icon_review_count", 0), summary.get("category_review_count", 0),
        summary.get("recent_unreviewed_count", 0),
    ))


def write_audit(path: Path, report: Dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def remove_stale_audit(path: Path) -> bool:
    """Remove an earlier report only when it is recognizable as our audit JSON."""
    if not path.is_file():
        return False
    try:
        old = json.loads(path.read_text(encoding="utf-8-sig"))
    except (OSError, ValueError):
        print(f"Note: {path} is not a readable audit report; preserving it.")
        return False
    if not (isinstance(old, dict) and isinstance(old.get("summary"), dict) and
            "generated" in old and "duplicate_titles" in old and "unclassified_paths" in old):
        print(f"Note: {path} does not look like an index audit; preserving it.")
        return False
    try:
        path.unlink()
    except OSError as exc:
        print(f"Warning: Could not remove clean audit report {path}: {exc}")
        return False
    return True


def print_audit(report: Dict[str, Any]) -> None:
    summary = report["summary"]
    print("\nINDEX AUDIT")
    print(f"  Apps indexed: {summary['indexed']} | Education: {summary['educational']}")
    print(f"  Unclassified: {summary['unclassified']} | Duplicate titles: {summary['duplicate_title_groups']} | Byte duplicates: {summary['identical_content_groups']}")
    print(f"  Known duplicates hidden in index: {summary['suppressed_known_duplicates']} | Legacy fallback: {summary['legacy_rules_used']}")
    print(f"  Icon review: {summary.get('icon_review_count', 0)} | Category review: {summary.get('category_review_count', 0)} | Recent unreviewed: {summary.get('recent_unreviewed_count', 0)}")
    for warning in report["warnings"]:
        print(f"  Review: {warning}")
    if not report["warnings"]:
        print("  No problems detected.")


# ---------------------------------------------------------------------------
# Search engine discovery
# ---------------------------------------------------------------------------

DEFAULT_SITE_URL = "https://jwesters.github.io/website/"
SITEMAP_NAMESPACE = "http://www.sitemaps.org/schemas/sitemap/0.9"


def site_url(value: str) -> str:
    """Normalize the published website base, including its project subdirectory."""
    value = value.strip()
    parsed = urlsplit(value)
    if (parsed.scheme not in {"http", "https"} or not parsed.hostname
            or parsed.query or parsed.fragment or parsed.username or parsed.password
            or any(ch.isspace() for ch in value)):
        raise argparse.ArgumentTypeError("Use a full HTTP(S) site URL without credentials, a query or fragment.")
    return value.rstrip("/") + "/"


def explicitly_noindex(path: Path) -> bool:
    return read_head(path)[1]


def reliable_git_dates(root: Path) -> Dict[str, float]:
    """Avoid assigning fresh checkout dates or shallow-boundary dates as lastmod."""
    try:
        shallow = subprocess.run(
            ["git", "rev-parse", "--is-shallow-repository"],
            cwd=root, capture_output=True, text=True, timeout=10, check=False,
        )
    except (OSError, subprocess.TimeoutExpired):
        return {}
    if shallow.returncode != 0 or shallow.stdout.strip() != "false":
        return {}
    return git_last_changed(root)


def sitemap_page_url(base_url: str, rel_path: str) -> str:
    # Canonicalize the actual homepage; keep nested app paths as linked by the index.
    if rel_path == "index.html":
        return base_url
    return base_url + href_for(rel_path)


def write_sitemap(
    root: Path,
    entries: Sequence[FileEntry],
    generated_paths: Sequence[Path],
    base_url: str,
) -> int:
    """List the same public, deduplicated pages as the index plus generated indexes."""
    root = root.resolve()
    dates = reliable_git_dates(root)
    in_ci = os.environ.get("GITHUB_ACTIONS", "").lower() == "true"
    urls: Dict[str, float | None] = {}

    def add_page(path: Path, stamp: float | None = None, generated: bool = False,
                 noindex: bool | None = None) -> None:
        try:
            rel_path = path.absolute().relative_to(root).as_posix()
            path.resolve().relative_to(root)
        except ValueError:
            return  # Never publish a URL for an output or symlink outside the site.
        if (not path.is_file() or path.suffix.casefold() not in {".html", ".htm", ".pdf"}
                or (explicitly_noindex(path) if noindex is None else noindex)):
            return
        # A real commit date is preferable; omit uncertain checkout dates in Actions.
        modified = None if generated else dates.get(rel_path.casefold(), None if in_ci else stamp)
        urls[sitemap_page_url(base_url, rel_path)] = modified

    for entry in entries:
        add_page(root / entry.rel_path, entry.mtime, noindex=entry.noindex)

    # The home page is normally excluded from the file scan, but belongs in the sitemap.
    if (root / "index.html").is_file():
        add_page(root / "index.html", generated=True)
    for path in generated_paths:
        add_page(path, generated=True)

    ET.register_namespace("", SITEMAP_NAMESPACE)
    urlset = ET.Element(f"{{{SITEMAP_NAMESPACE}}}urlset")
    for loc, stamp in sorted(urls.items(), key=lambda item: (item[0] != base_url, item[0])):
        element = ET.SubElement(urlset, f"{{{SITEMAP_NAMESPACE}}}url")
        ET.SubElement(element, f"{{{SITEMAP_NAMESPACE}}}loc").text = loc
        if stamp is not None:
            ET.SubElement(element, f"{{{SITEMAP_NAMESPACE}}}lastmod").text = (
                datetime.fromtimestamp(min(stamp, time.time()), tz=timezone.utc).date().isoformat()
            )
    if len(urls) > 50_000:
        raise ValueError("A sitemap may contain at most 50,000 URLs; split this site into multiple sitemaps.")
    ET.indent(urlset, space="  ")
    ET.ElementTree(urlset).write(root / "sitemap.xml", encoding="utf-8", xml_declaration=True)
    return len(urls)


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main() -> int:
    parser = argparse.ArgumentParser(description="Generate a logically grouped static website index.")
    parser.add_argument("--root", default=".", help="Root folder to scan. Default: current folder.")
    parser.add_argument("--out", default="indexGen.html", help="Output HTML filename. Default: indexGen.html.")
    parser.add_argument("--ext", action="append", default=[], help="File extension to include. Repeatable. Default: .html")
    parser.add_argument("--exclude-dir", action="append", default=[".git", "node_modules"], help="Directory name to skip. Repeatable.")
    parser.add_argument("--include-root-files", action="store_true", help="Include files directly in the root folder. Default: off.")
    parser.add_argument("--hide-root-index-html", action="store_true", help='Hide only root "index.html". Root files are excluded unless --include-root-files is used.')
    parser.add_argument("--hide-all-index-html", action="store_true", help='Hide every ".../index.html".')
    parser.add_argument("--hide-nsfw", action="store_true", help='Hide files where "nsfw" appears anywhere in the filename.')
    parser.add_argument("--recent-days", type=int, default=7, help="How many days count as recent. Default: 7.")
    parser.add_argument("--no-folder-view", action="store_true", help="Hide the original repository folder view at the bottom.")
    parser.add_argument("--edu-out", default="indexEDU.html", help="Education-only output HTML filename. Default: indexEDU.html.")
    parser.add_argument("--no-edu-index", action="store_true", help="Do not write the education-only indexEDU.html file.")
    # Backward-compatible obsolete switches: accepted but no longer read a JSON file.
    parser.add_argument("--catalog", default=None, help=argparse.SUPPRESS)
    parser.add_argument("--no-catalog", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--audit-out", default="index_audit.json", help="Issue-only audit JSON filename, relative to --root.")
    parser.add_argument("--no-audit", action="store_true", help="Do not create or remove an audit report.")
    parser.add_argument("--audit-only", action="store_true", help="Generate the audit without writing either HTML index.")
    parser.add_argument("--strict-audit", action="store_true", help="Exit with status 2 if the organization audit finds any problems.")
    parser.add_argument("--recent-source", choices=("filesystem", "git"), default="filesystem",
                        help="Recent Changes timestamps: filesystem (default) or last Git commit per path.")
    parser.add_argument("--prefer-page-titles", action="store_true", help="Use short HTML <title> text for non-index pages where available.")

    parser.add_argument("--site-url", type=site_url, default=DEFAULT_SITE_URL,
                        help="Published website base URL used by sitemap.xml.")
    parser.add_argument("--no-sitemap", action="store_true", help="Do not generate sitemap.xml.")
    parser.add_argument("--no-robots", action="store_true", help=argparse.SUPPRESS)

    args = parser.parse_args()
    started = time.perf_counter()

    root = Path(args.root).expanduser().resolve()
    if not root.exists() or not root.is_dir():
        raise SystemExit(f"Root folder does not exist or is not a directory: {root}")

    try:
        catalog = builtin_catalog()
    except ValueError as error:
        parser.error(str(error))
    if args.catalog or args.no_catalog:
        print("Note: external catalog switches are obsolete; all metadata is embedded in make_indexGen.py.")

    raw_entries = scan_files(
        root=root,
        exts=args.ext,
        exclude_dirs=args.exclude_dir,
        include_root_files=args.include_root_files,
        hide_root_index_html=args.hide_root_index_html,
        hide_all_index_html=args.hide_all_index_html,
        hide_nsfw_anywhere=args.hide_nsfw,
        catalog=catalog,
        recent_source=args.recent_source,
        return_raw=True,
        prefer_page_titles=args.prefer_page_titles,
        outputs=[root / args.out, root / args.edu_out],
    )
    entries = sorted_entries(deduplicate_entries(raw_entries))
    issues_found = False
    if not args.no_audit or args.strict_audit or args.audit_only:
        audit = audit_entries(root, raw_entries, entries, catalog, args.recent_source, args.recent_days)
        print_audit(audit)
        issues_found = audit_has_problems(audit)
    if not args.no_audit:
        audit_path = root / args.audit_out
        if issues_found:
            write_audit(audit_path, audit)
            print(f"Issues found. Wrote audit: {audit_path}")
        elif remove_stale_audit(audit_path):
            print(f"Clean scan. Removed previous audit: {audit_path}")
        else:
            print("Clean scan. No audit JSON needed.")
    if args.audit_only:
        return 2 if args.strict_audit and issues_found else 0

    recent_days = max(1, args.recent_days)
    include_folder_view = not args.no_folder_view

    html_text = render_page(
        entries=entries,
        recent_days=recent_days,
        include_folder_view=include_folder_view,
        title="jwesters website",
    )

    out_path = root / args.out
    out_path.write_text(html_text, encoding="utf-8")
    print(f"Wrote: {out_path}")
    print(f"Indexed: {len(entries)} files")
    generated_paths = [out_path]

    if not args.no_edu_index:
        edu_entries = [entry for entry in entries if is_educational(entry)]
        edu_html_text = render_page(
            entries=edu_entries,
            recent_days=recent_days,
            include_folder_view=include_folder_view,
            title="jwesters educational links",
            intro="Only links classified as educational or classroom-useful are shown here.",
        )
        edu_out_path = root / args.edu_out
        edu_out_path.write_text(edu_html_text, encoding="utf-8")
        print(f"Wrote: {edu_out_path}")
        print(f"Indexed EDU: {len(edu_entries)} files")
        generated_paths.append(edu_out_path)

    if not args.no_sitemap:
        sitemap_count = write_sitemap(root, entries, generated_paths, args.site_url)
        print(f"Wrote: {root / 'sitemap.xml'} ({sitemap_count} URLs)")

    print(f"Scanned {len(raw_entries)} files in {time.perf_counter() - started:.2f} seconds total.")
    if args.strict_audit and issues_found:
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
