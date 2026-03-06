#!/usr/bin/env python3
"""
Chronicles Story Engine - Root Test Script
==========================================
Quick test from project root directory with multiple scenarios.
"""

import sys
import os

# Fix Windows console encoding
if sys.platform == "win32":
    import codecs
    sys.stdout = codecs.getwriter("utf-8")(sys.stdout.buffer, "strict")
    sys.stderr = codecs.getwriter("utf-8")(sys.stderr.buffer, "strict")

# Add backend to path
backend_path = os.path.join(os.path.dirname(__file__), "Chronicles-Engine", "backend")
sys.path.insert(0, backend_path)

from chain import generate_story
from schemas import StoryRequest, Culture, Timeline, Theme
import asyncio

print("=" * 70)
print("🧪 CHRONICLES STORY ENGINE - ROOT TEST")
print("=" * 70)

# Test scenarios
test_scenarios = [
    {
        "name": "Egyptian Messenger",
        "request": StoryRequest(
            seed_idea="A messenger who carries letters to the dead",
            culture=Culture.EGYPTIAN,
            timeline=Timeline.BRONZE_AGE,
            theme=Theme.BETRAYAL
        )
    },
    {
        "name": "Japanese Blacksmith",
        "request": StoryRequest(
            seed_idea="A blacksmith who forges a blade from meteorite iron",
            culture=Culture.JAPANESE,
            timeline=Timeline.MEDIEVAL,
            theme=Theme.AMBITION
        )
    },
    {
        "name": "Viking Shieldmaiden",
        "request": StoryRequest(
            seed_idea="A warrior who must protect her village from invaders",
            culture=Culture.VIKING,
            timeline=Timeline.IRON_AGE,
            theme=Theme.SACRIFICE
        )
    },
]

async def run_test(name: str, request: StoryRequest) -> bool:
    """Run a single test scenario."""
    print(f"\n{'=' * 70}")
    print(f"📖 Testing: {name}")
    print(f"{'=' * 70}")
    print(f"\n📝 Seed: {request.seed_idea}")
    print(f"🏛️  Culture: {request.culture.value}")
    print(f"⏳ Timeline: {request.timeline.value}")
    print(f"   Theme: {request.theme.value}")
    print("\n⏳ Generating (may take 15-30 seconds)...\n")

    try:
        result = await generate_story(request)

        print("=" * 70)
        print(f"✅ SUCCESS: {result.title}")
        print("=" * 70)
        print(f"\n📊 Word Count: {len(result.story.split())}")
        print(f"👥 Characters: {len(result.characters)}")
        
        if result.stereotypes_flagged:
            print(f"⚠️  Stereotypes flagged: {result.stereotypes_flagged}")
        else:
            print("✅ No stereotypes detected")
        
        print(f"\n📜 Story Preview:\n{'-' * 70}")
        preview = result.story[:300] + "..." if len(result.story) > 300 else result.story
        print(preview)
        print("-" * 70)
        
        return True
    except Exception as e:
        print(f"❌ FAILED: {e}")
        import traceback
        traceback.print_exc()
        return False


async def main():
    """Run all test scenarios."""
    results = []
    
    for scenario in test_scenarios:
        success = await run_test(scenario["name"], scenario["request"])
        results.append((scenario["name"], success))
    
    # Summary
    print("\n" + "=" * 70)
    print("📊 TEST SUMMARY")
    print("=" * 70)
    
    passed = sum(1 for _, success in results if success)
    total = len(results)
    
    for name, success in results:
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"   {status}: {name}")
    
    print(f"\nTotal: {passed}/{total} passed ({(passed/total)*100:.1f}%)")
    
    if passed == total:
        print("\n🎉 ALL TESTS PASSED!")
    else:
        print(f"\n⚠️  {total - passed} test(s) failed")
    
    return passed == total


if __name__ == "__main__":
    success = asyncio.run(main())
    sys.exit(0 if success else 1)
