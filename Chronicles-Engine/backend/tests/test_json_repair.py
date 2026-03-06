"""Test suite for json_utils.py self-healing layer."""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from json_utils import repair_json, extract_and_repair_json
import json


def test_valid_json_passthrough():
    """Valid JSON should pass through without any changes."""
    print("Testing valid JSON passthrough...")
    raw = '{"title": "Test Story", "setting": "Rome"}'
    data = extract_and_repair_json(raw)
    assert data["title"] == "Test Story"
    print("  ✅ Passed")


def test_unified_string_known_key():
    """Fix "title: The Legacy" -> "title": "The Legacy" """
    print("Testing Unified String (known key)...")
    raw = '{ "title: The Legacy of Marcus", "setting": "Rome" }'
    repaired = repair_json(raw)
    data = json.loads(repaired)
    assert data["title"] == "The Legacy of Marcus"
    print("  ✅ Passed")


def test_unified_string_any_key():
    """Fix ANY snake_case key merged into value, not just whitelisted ones."""
    print("Testing Unified String (any snake_case key)...")
    raw = '{ "opening_image: A dark sky", "inciting_incident: The king falls", "climax: The battle rages" }'
    repaired = repair_json(raw)
    data = json.loads(repaired)
    assert data["opening_image"] == "A dark sky"
    assert data["inciting_incident"] == "The king falls"
    assert data["climax"] == "The battle rages"
    print("  ✅ Passed")


def test_mixed_valid_and_unified():
    """Mix of valid keys and unified string keys."""
    print("Testing mixed valid + unified string keys...")
    raw = '{ "title": "Good Title", "protagonist_name: Marcus Aurelius", "setting": "Rome" }'
    repaired = repair_json(raw)
    data = json.loads(repaired)
    assert data["title"] == "Good Title"
    assert data["protagonist_name"] == "Marcus Aurelius"
    assert data["setting"] == "Rome"
    print("  ✅ Passed")


def test_list_as_dict():
    """Fix ["Name": "Role"] -> ["Name: Role"]"""
    print("Testing List-as-Dict hallucination...")
    raw = '{ "supporting_characters": [ "Julia": "The Queen", "Marcus": "The Knight" ] }'
    repaired = repair_json(raw)
    data = json.loads(repaired)
    assert "Julia: The Queen" in data["supporting_characters"][0]
    print("  ✅ Passed")


def test_literal_newlines():
    """Fix real newlines inside strings."""
    print("Testing Literal Newlines...")
    raw = '{ "story": "Once upon a time\nThere was a king" }'
    repaired = repair_json(raw)
    data = json.loads(repaired)
    assert "Once upon a time" in data["story"]
    print("  ✅ Passed")


def test_trailing_commas():
    """Fix trailing commas in arrays and objects."""
    print("Testing Trailing Commas...")
    raw = '{ "list": [1, 2, 3,], "obj": {"a": 1,} }'
    repaired = repair_json(raw)
    data = json.loads(repaired)
    assert data["list"] == [1, 2, 3]
    print("  ✅ Passed")


def test_fenced_extraction():
    """Extract JSON from markdown code fences."""
    print("Testing Fenced Extraction...")
    raw = "Here is the JSON:\n```json\n{ \"title\": \"Test\" }\n```\nHope it helps!"
    data = extract_and_repair_json(raw)
    assert data["title"] == "Test"
    print("  ✅ Passed")


def test_trailing_garbage():
    """Strip text after final closing brace."""
    print("Testing Trailing Garbage...")
    raw = '{ "title": "Test" } I hope this helps! Let me know.'
    data = extract_and_repair_json(raw)
    assert data["title"] == "Test"
    print("  ✅ Passed")


def test_full_planner_unified():
    """Simulate the exact error pattern: full planner output with unified strings."""
    print("Testing Full Planner (unified strings)...")
    raw = """{
  "title": "The Hidden Dynasty",
  "setting: Inside the marble halls of the imperial palace, echoing with the sound of lyres and the scent of burning frankincense.",
  "protagonist_name: Lucius Servilius",
  "protagonist_role: Oathbound knight of patrician lineage",
  "protagonist_want: To restore honor to his clan by proving the rightful heir to the throne",
  "protagonist_wound: An ancient wound passed down through his family, symbolizing his clan's downfall",
  "supporting_characters": [
    "Livia Marcella: A wise and enigmatic queen",
    "Gaius Tullus: A loyal centurion"
  ],
  "opening_image": "Lucius kneels before the throne.",
  "climax": "The mirror shatters."
}"""
    data = extract_and_repair_json(raw)
    assert data["title"] == "The Hidden Dynasty"
    assert data["protagonist_name"] == "Lucius Servilius"
    assert data["protagonist_role"] == "Oathbound knight of patrician lineage"
    assert data["protagonist_wound"].startswith("An ancient wound")
    assert len(data["supporting_characters"]) == 2
    print("  ✅ Passed")


if __name__ == "__main__":
    tests = [
        test_valid_json_passthrough,
        test_unified_string_known_key,
        test_unified_string_any_key,
        test_mixed_valid_and_unified,
        test_list_as_dict,
        test_literal_newlines,
        test_trailing_commas,
        test_fenced_extraction,
        test_trailing_garbage,
        test_full_planner_unified,
    ]
    
    passed = 0
    failed = 0
    for test_fn in tests:
        try:
            test_fn()
            passed += 1
        except Exception as e:
            failed += 1
            print(f"  ❌ FAILED: {e}")
            import traceback
            traceback.print_exc()
    
    print(f"\n{'✨ ALL TESTS PASSED ✨' if failed == 0 else f'⚠️ {failed} FAILED, {passed} passed'}")
    if failed > 0:
        sys.exit(1)
