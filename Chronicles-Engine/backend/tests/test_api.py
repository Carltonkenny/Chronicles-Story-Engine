#!/usr/bin/env python3
"""
Chronicles Story Engine - Comprehensive Test Suite
==================================================
Tests the story generation pipeline with diverse scenarios.
"""

import sys
import asyncio
from typing import NamedTuple

# Fix Windows console encoding
if sys.platform == "win32":
    import codecs
    sys.stdout = codecs.getwriter("utf-8")(sys.stdout.buffer, "strict")
    sys.stderr = codecs.getwriter("utf-8")(sys.stderr.buffer, "strict")

# Test case definition
class TestCase(NamedTuple):
    name: str
    seed_idea: str
    culture: str
    timeline: str
    theme: str


# Diverse test cases covering different cultures, timelines, and themes
TEST_CASES = [
    TestCase(
        name="Egyptian Bronze Age - Loss",
        seed_idea="A messenger who carries letters to the dead",
        culture="egyptian",
        timeline="bronze_age",
        theme="loss"
    ),
    TestCase(
        name="Japanese Medieval - Ambition",
        seed_idea="A blacksmith who forges a blade from meteorite iron",
        culture="japanese",
        timeline="medieval",
        theme="ambition"
    ),
    TestCase(
        name="Greek Ancient - Betrayal",
        seed_idea="A philosopher who discovers his patron's dark secret",
        culture="greek",
        timeline="bronze_age",
        theme="betrayal"
    ),
    TestCase(
        name="Viking Iron Age - Sacrifice",
        seed_idea="A shieldmaiden who must choose between love and duty",
        culture="viking",
        timeline="iron_age",
        theme="sacrifice"
    ),
    TestCase(
        name="Persian Enlightenment - Discovery",
        seed_idea="An astronomer who maps the stars to predict the future",
        culture="persian",
        timeline="enlightenment",
        theme="discovery"
    ),
    TestCase(
        name="Aztec Post-Classic - Redemption",
        seed_idea="A priest who questions the gods' demand for blood",
        culture="aztec",
        timeline="medieval",
        theme="redemption"
    ),
    TestCase(
        name="South Indian Chola - Hope",
        seed_idea="A dancer whose performance brings peace to warring kingdoms",
        culture="south_indian",
        timeline="medieval",
        theme="hope"
    ),
    TestCase(
        name="Celtic Iron Age - Endurance",
        seed_idea="A druid who preserves knowledge as Rome advances",
        culture="celtic",
        timeline="iron_age",
        theme="endurance"
    ),
]


def print_header(text: str, char: str = "=") -> None:
    """Print a formatted header."""
    print(f"\n{char * 70}")
    print(text)
    print(f"{char * 70}\n")


def print_section(text: str, char: str = "-") -> None:
    """Print a section divider."""
    print(f"\n{char * 70}")
    print(f"{text}\n")


async def run_single_test(test: TestCase) -> bool:
    """Run a single test case and return success status."""
    from chain import generate_story
    from schemas import StoryRequest, Culture, Timeline, Theme

    try:
        request = StoryRequest(
            seed_idea=test.seed_idea,
            culture=Culture(test.culture),
            timeline=Timeline(test.timeline),
            theme=Theme(test.theme)
        )

        print(f"   Seed: {request.seed_idea}")
        print(f"   Culture: {request.culture.value}")
        print(f"   Timeline: {request.timeline.value}")
        print(f"   Theme: {request.theme.value}")
        print("   Generating (may take 15-30 seconds)...\n")

        result = await generate_story(request)

        # Validate output
        word_count = len(result.story.split())
        print(f"   Title: {result.title}")
        print(f"   Word Count: {word_count}")
        print(f"   Characters: {len(result.characters)}")
        print(f"   Stereotypes Flagged: {len(result.stereotypes_flagged)}")

        # Validate constraints
        from config import CONFIG
        if word_count < CONFIG.MIN_STORY_WORDS:
            print(f"   ⚠️  WARNING: Story below minimum ({CONFIG.MIN_STORY_WORDS} words)")
        if word_count > CONFIG.MAX_STORY_WORDS:
            print(f"   ⚠️  WARNING: Story above maximum ({CONFIG.MAX_STORY_WORDS} words)")

        if result.stereotypes_flagged:
            print(f"   ⚠️  Flags: {result.stereotypes_flagged[:2]}")

        print("   ✅ SUCCESS\n")
        return True

    except Exception as e:
        print(f"   ❌ FAILED: {e}\n")
        import traceback
        traceback.print_exc()
        return False


async def run_all_tests() -> tuple[int, int]:
    """Run all test cases and return (passed, total) counts."""
    passed = 0
    total = len(TEST_CASES)

    for i, test in enumerate(TEST_CASES, 1):
        print_section(f"[TEST {i}/{total}] {test.name}", char="-")
        if await run_single_test(test):
            passed += 1

    return passed, total


def main() -> int:
    """Main test runner."""
    print_header("🧪 CHRONICLES STORY ENGINE - COMPREHENSIVE TEST SUITE")

    # Test 1: Configuration
    print_section("[TEST 0] Loading Configuration")
    try:
        from config import CONFIG
        print(f"   ✅ Config loaded successfully")
        print(f"   Model: {CONFIG.POLLINATIONS_MODEL}")
        print(f"   Base URL: {CONFIG.POLLINATIONS_BASE_URL}")
        print(f"   API Key: {'Configured' if CONFIG.POLLINATIONS_API_KEY else 'Not set (anonymous tier)'}")
        print(f"   Word Limits: {CONFIG.MIN_STORY_WORDS}-{CONFIG.MAX_STORY_WORDS}")
        print(f"   Timeout: {CONFIG.REQUEST_TIMEOUT}s, Retries: {CONFIG.MAX_RETRIES}")
    except Exception as e:
        print(f"   ❌ Config failed: {e}")
        return 1

    # Test 2: Run all story generation tests
    print_header("📝 RUNNING STORY GENERATION TESTS")

    try:
        passed, total = asyncio.run(run_all_tests())
    except Exception as e:
        print(f"\n❌ Test suite crashed: {e}")
        import traceback
        traceback.print_exc()
        return 1

    # Summary
    print_header("📊 TEST SUMMARY")
    print(f"   Passed: {passed}/{total}")
    print(f"   Failed: {total - passed}/{total}")
    print(f"   Success Rate: {(passed/total)*100:.1f}%")

    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
        return 0
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
        return 1


if __name__ == "__main__":
    sys.exit(main())
