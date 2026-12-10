"""Offline tests for ZCode OAuth Coding Plan exchange, GLM-5.3-Flash Max, and 7.3.4 Parabola/Parabola+Line PDF+DOCX sheets."""
from __future__ import annotations

import copy
import importlib.util
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.error import HTTPError

HERE = Path(__file__).resolve().parents[1]
REPO = HERE.parents[1]
sys.path[:0] = [str(HERE / "lean_skill" / "scripts"), str(HERE)]

import cloud_author_adapter as caa
import general_source
import lean_worker_runner as lwr
import provider
from runtime_catalog import catalog, scope_for_lesson
from validation import GenerationError

ELEM_DIR = Path(
    os.environ.get(
        "ELEMENTARY_SKILL_PATH",
        "/Users/noamdoron/agy-site/staged-reference-skills/elementary-1.0.5/hebrew-math-worksheet-elementary",
    )
)
MID_DIR = Path(
    os.environ.get(
        "MIDDLE_SKILL_PATH",
        "/Users/noamdoron/agy-site/staged-reference-skills/middle-7.3.4/hebrew-math-worksheet-v5",
    )
)


class _StreamResponse:
    def __init__(self, body_bytes: bytes, content_type: str = "application/json", status: int = 200):
        self._buf = io.BytesIO(body_bytes)
        self.headers = {"Content-Type": content_type}
        self.status = status

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def read(self, n=-1):
        return self._buf.read(n)

    def readline(self, n=-1):
        return self._buf.readline(n)


class ZaiAndParabolaGraphTests(unittest.TestCase):
    def test_zai_oauth_config_makes_zero_network_calls_and_requires_credential(self):
        with patch.dict(os.environ, {"TEACHER_AUTHOR_PROVIDER": "zai"}, clear=True):
            with self.assertRaises(GenerationError) as ctx:
                provider.author_config()
            self.assertEqual(ctx.exception.code, "PROVIDER_NOT_CONFIGURED")

        with patch.dict(
            os.environ,
            {"TEACHER_AUTHOR_PROVIDER": "zai", "ZAI_OAUTH_TOKEN": "fixture-oauth-session-token"},
            clear=True,
        ):
            key, target, model = provider.author_config()
            self.assertEqual(key, "zcode-oauth:fixture-oauth-session-token")
            self.assertEqual(target, provider.ZAI_ANTHROPIC_MESSAGES_URL)
            self.assertEqual(model, "GLM-5.3-Flash")

    def test_zai_oauth_coding_plan_exchange_cache_401_refresh_and_anthropic_sse(self):
        oauth_tok = "fixture-oauth-tok-test"
        provider._ZAI_LOCATION_CACHE.pop(oauth_tok, None)
        provider._ZAI_ACCESS_CACHE.pop(oauth_tok, None)

        seen: list[tuple[str, dict, bytes | None]] = []
        msg_calls = 0

        class _Opener:
            def open(self, req, timeout=None):
                nonlocal msg_calls
                hdrs = {k.lower(): v for k, v in req.header_items()}
                seen.append((req.full_url, hdrs, req.data))
                if req.full_url == provider.ZAI_AUTH_LOGIN_URL:
                    return _StreamResponse(json.dumps({"code": 0, "data": {"access_token": "biz-tok-1"}}).encode())
                if req.full_url == provider.ZAI_CUSTOMER_INFO_URL:
                    return _StreamResponse(
                        json.dumps({
                            "code": 200,
                            "data": {
                                "organizations": [{
                                    "organizationId": "org-1",
                                    "organizationName": "默认机构",
                                    "projects": [{"projectId": "proj-1", "projectName": "默认项目", "projectType": 1}],
                                }]
                            },
                        }).encode()
                    )
                if req.full_url.endswith("/api_keys"):
                    return _StreamResponse(
                        json.dumps({"code": 200, "data": [{"apiKey": "key-id-1", "name": "zcode-api-key"}]}).encode()
                    )
                if req.full_url.endswith("/access_tokens"):
                    tok_val = "cp-access-tok-1" if msg_calls == 0 else "cp-access-tok-2"
                    return _StreamResponse(
                        json.dumps({
                            "code": 200,
                            "data": {"enabled": True, "accessToken": tok_val, "expiresIn": 600, "expiresAt": 4_100_000_000},
                        }).encode()
                    )
                if req.full_url == provider.ZAI_ANTHROPIC_MESSAGES_URL:
                    msg_calls += 1
                    if msg_calls == 1:
                        raise HTTPError(req.full_url, 401, "Unauthorized", {}, io.BytesIO(b'{"error":{"message":"expired"}}'))
                    fenced = '```json\n{"ok": true, "model": "glm-5.3-flash"}\n```'
                    sse = (
                        b'data: {"type":"message_start","message":{"model":"GLM-5.3-Flash","usage":{"input_tokens":120}}}\n\n'
                        b'data: {"type":"content_block_delta","delta":{"type":"thinking_delta","thinking":"plan"}}\n\n'
                        + f'data: {json.dumps({"type": "content_block_delta", "delta": {"type": "text_delta", "text": fenced}})}\n\n'.encode()
                        + b'data: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":45}}\n\n'
                        b'data: {"type":"message_stop"}\n\n'
                    )
                    return _StreamResponse(sse, content_type="text/event-stream")
                raise AssertionError(f"Unexpected URL: {req.full_url}")

        body = {
            "model": "GLM-5.3-Flash",
            "messages": [{"role": "system", "content": "System"}, {"role": "user", "content": json.dumps({"x": 1})}],
            "response_format": {
                "type": "json_schema",
                "json_schema": {"name": "test_schema", "strict": True, "schema": {"type": "object"}},
            },
        }
        measured: dict = {}
        with patch.dict(os.environ, {"TEACHER_AUTHOR_PROVIDER": "zai", "ZAI_OAUTH_TOKEN": oauth_tok}, clear=True):
            with patch.object(provider, "build_opener", return_value=_Opener()):
                reply = provider.request_author_json(
                    provider.ZAI_ANTHROPIC_MESSAGES_URL,
                    f"zcode-oauth:{oauth_tok}",
                    body,
                    measured,
                    timeout=30,
                )

        self.assertEqual(reply, {"ok": True, "model": "glm-5.3-flash"})
        self.assertEqual(measured["provider"], "zai")
        self.assertEqual(measured["responseModel"], "GLM-5.3-Flash")
        self.assertEqual(measured["usage"]["prompt_tokens"], 120)
        self.assertEqual(measured["usage"]["completion_tokens"], 45)
        self.assertEqual(msg_calls, 2)
        auth_calls = [u for u, _, _ in seen if u != provider.ZAI_ANTHROPIC_MESSAGES_URL]
        # Second attempt reuses cached location and refreshes only login + access_tokens.
        self.assertEqual(len([u for u in auth_calls if u == provider.ZAI_CUSTOMER_INFO_URL]), 1)

        msg_req_headers = [h for u, h, _ in seen if u == provider.ZAI_ANTHROPIC_MESSAGES_URL][-1]
        self.assertEqual(msg_req_headers.get("authorization"), "Bearer cp-access-tok-2")
        self.assertEqual(msg_req_headers.get("x-api-key"), "cp-access-tok-2")
        sent_msg_body = json.loads([b for u, _, b in seen if u == provider.ZAI_ANTHROPIC_MESSAGES_URL][-1])
        self.assertEqual(sent_msg_body["output_config"], {"effort": "max"})
        self.assertEqual(sent_msg_body["thinking"]["type"], "enabled")

    def test_release_guard_accepts_zai_oauth_without_api_key(self):
        rel_path = REPO / "tools" / "release" / "teacher-cloudflare-release.py"
        spec = importlib.util.spec_from_file_location("cloud_guard_zai_test", rel_path)
        guard = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(guard)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            repo_dir = root / "repo"
            repo_dir.mkdir()
            sec = root / "runtime.json"
            sec.write_text(
                json.dumps({
                    "TEACHER_CLOUD_OPERATOR_KEY": "a" * 64,
                    "TEACHER_GENERATION_SERVICE_KEY": "svc",
                    "TEACHER_AUTHOR_PROVIDER": "zai",
                    "ZAI_OAUTH_TOKEN": "oauth-fixture",
                    "ZAI_MODEL": "GLM-5.3-Flash",
                    "ZAI_REASONING_EFFORT": "max",
                })
            )
            sec.chmod(0o600)
            loaded = guard.runtime_secrets(sec, repo_dir, "a" * 64)
            self.assertEqual(loaded["TEACHER_AUTHOR_PROVIDER"], "zai")

            sec.write_text(
                json.dumps({
                    "TEACHER_CLOUD_OPERATOR_KEY": "a" * 64,
                    "TEACHER_GENERATION_SERVICE_KEY": "svc",
                    "TEACHER_AUTHOR_PROVIDER": "zai",
                    "ZAI_OAUTH_TOKEN": "oauth-fixture",
                    "ZAI_MODEL": "GLM-5.3-Flash",
                    "ZAI_REASONING_EFFORT": "max",
                    "TEACHER_FALLBACK_PROVIDER": "openai",
                    "OPENAI_API_KEY": "sk-fallback-fixture",
                    "OPENAI_MODEL": "gpt-6.1-terra",
                })
            )
            sec.chmod(0o600)
            combined = guard.runtime_secrets(sec, repo_dir, "a" * 64)
            self.assertEqual(combined["TEACHER_FALLBACK_PROVIDER"], "openai")
            self.assertEqual(combined["OPENAI_API_KEY"], "sk-fallback-fixture")

            sec.write_text(
                json.dumps({
                    "TEACHER_CLOUD_OPERATOR_KEY": "a" * 64,
                    "TEACHER_GENERATION_SERVICE_KEY": "svc",
                    "TEACHER_AUTHOR_PROVIDER": "zai",
                })
            )
            sec.chmod(0o600)
            with self.assertRaises(guard.GuardError):
                guard.runtime_secrets(sec, repo_dir, "a" * 64)

    def _build_analytic_v23_draft(self, tid: str, grade: int, count: int = 20) -> dict:
        import re as _re

        cat = json.loads((HERE / "lean_skill" / "topic_catalog.json").read_text(encoding="utf-8"))
        by_id = {t["topicId"]: t for t in cat["topics"]}
        bank = caa._load_verified_geometry_bank(by_id[tid], grade)
        self.assertGreaterEqual(len(bank), 5)
        caa._ENGINE_REPO_DIR = HERE
        if str(MID_DIR) not in sys.path:
            sys.path.insert(0, str(MID_DIR))

        def _intro_ints(txt: str) -> set[int]:
            return {abs(int(m)) for m in _re.findall(r"-?\d+", txt)} | {int(m) for m in _re.findall(r"-?\d+", txt)}

        def _eval_poly(expr_s: str, xv: int) -> int:
            return int(eval(expr_s.replace("^", "**").replace("x", f"({xv})")))

        def _non_leaking_eval_items(expr_s: str, intro_s: str, forbid: set[int]) -> list[dict]:
            blocked = _intro_ints(intro_s) | set(forbid)
            picked = []
            for xv in (4, 5, 6, 7, -4, -5, 8, -6):
                val = _eval_poly(expr_s, xv)
                if xv in blocked or abs(xv) in blocked:
                    continue
                if val in blocked or abs(val) in blocked or val in (1, 2, 3):
                    continue
                blocked.update({xv, abs(xv), val, abs(val)})
                picked.append({
                    "hebrew_prompt": f"חשבו את ערך הפונקציה הראשונה עבור [[x = {xv}]].",
                    "math_display": "",
                    "task": {
                        "kind": "evaluate",
                        "expression": expr_s.replace("x", f"({xv})"),
                        "rhs_expression": None,
                        "figure_operation": None,
                        "figure_point": None,
                        "unit": "",
                    },
                })
                if len(picked) == 2:
                    return picked
            raise AssertionError(f"Could not find 2 non-leaking evaluate points for {expr_s!r}")

        def _sketch_q(slot_id: str, intro_txt: str, lhs: str, rhs: str, *, star: bool = False) -> dict:
            return {
                "slot_id": slot_id,
                "is_challenge": star,
                "hebrew_intro": intro_txt,
                "table": None,
                "figure": None,
                "drawing_from_words": True,
                "items": [
                    {
                        "hebrew_prompt": "מצאו את שיעורי ה־x של נקודות החיתוך.",
                        "math_display": "",
                        "task": {"kind": "solve_quadratic" if "x^2" in lhs else "solve_linear", "expression": lhs, "rhs_expression": rhs, "figure_operation": None, "figure_point": None, "unit": ""},
                    },
                    *_non_leaking_eval_items(lhs, intro_txt, {0}),
                ],
            }

        need_curves = count - 5 if count == 20 else count - 2
        qs = []
        candidates = []
        if tid == "g9r:system_degree_2":
            for r1 in (-3, -2, -1):
                for r2 in (1, 2, 3):
                    for a in (1, -1):
                        for line_m in (1, -1):
                            for line_k in (-1, 0, 1, 2):
                                b = line_m - a * (r1 + r2)
                                c = line_k + a * r1 * r2
                                ya = line_m * r1 + line_k
                                yb = line_m * r2 + line_k
                                vx = -b / (2.0 * a)
                                vy = c - (b * b) / (4.0 * a)
                                if not (-7 <= ya <= 7 and -7 <= yb <= 7 and -4 <= vx <= 4 and -7 <= vy <= 7):
                                    continue
                                fig = {
                                    "kind": "coordinate_plane",
                                    "xr": [-5, 5],
                                    "yr": [-8, 8],
                                    "points": [{"name": "A", "x": r1, "y": ya}, {"name": "B", "x": r2, "y": yb}],
                                    "segments": [],
                                    "curves": [{"a": a, "b": b, "c": c, "label": "f"}, {"a": 0, "b": line_m, "c": line_k, "label": "g"}],
                                    "placement": "wide" if (len(candidates) + 1) % 3 != 0 else "side",
                                }
                                expr1 = f"{a}*x^2 + ({b})*x + ({c})"
                                expr2 = f"({line_m})*x + ({line_k})"
                                intro = f"בסרטוט מתוארים הפרבולה [[y = {a if abs(a)!=1 else ('-' if a<0 else '')}x^2 {b:+d}x {c:+d}]] והישר [[y = {line_m}x {line_k:+d}]], הנחתכים בנקודות [[A]] ו־[[B]]."
                                candidates.append((fig, expr1, expr2, intro, "solve_quadratic", {r1, r2, ya, yb}))
        elif tid == "g9r:quad_func_and_eq":
            for a in (1, -1, 2, -2):
                for r1 in (-4, -3, -2, -1):
                    for r2 in (1, 2, 3, 4):
                        b = -a * (r1 + r2)
                        c = a * r1 * r2
                        vy = c - (b * b) / (4.0 * a)
                        if not (-7 <= c <= 7 and -7 <= vy <= 7):
                            continue
                        fig = {
                            "kind": "coordinate_plane",
                            "xr": [-5, 5],
                            "yr": [-8, 8],
                            "points": [
                                {"name": "A", "x": r1, "y": 0},
                                {"name": "B", "x": r2, "y": 0},
                                {"name": "C", "x": 0, "y": c},
                            ],
                            "segments": [],
                            "curves": [{"a": a, "b": b, "c": c, "label": "f"}],
                            "placement": "wide" if (len(candidates) + 1) % 3 != 0 else "side",
                        }
                        expr1 = f"{a}*x^2 + ({b})*x + ({c})"
                        expr2 = "0"
                        intro = f"בסרטוט מתוארת הפרבולה [[y = {expr1}]], החותכת את ציר ה־x בנקודות [[A]] ו־[[B]] ואת ציר ה־y בנקודה [[C]]."
                        candidates.append((fig, expr1, expr2, intro, "solve_quadratic", {r1, r2, c}))
        else:
            for px in (-3, -2, -1, 1, 2, 3):
                for py in (-2, -1, 1, 2, 3):
                    for m1 in (1, 2):
                        for m2 in (-1, -2):
                            k1, k2 = py - m1 * px, py - m2 * px
                            if not (-6 <= k1 <= 6 and -6 <= k2 <= 6):
                                continue
                            fig = {
                                "kind": "coordinate_plane",
                                "xr": [-5, 5],
                                "yr": [-8, 8],
                                "points": [{"name": "P", "x": px, "y": py}, {"name": "A", "x": 0, "y": k1}],
                                "segments": [],
                                "curves": [{"a": 0, "b": m1, "c": k1, "label": "f"}, {"a": 0, "b": m2, "c": k2, "label": "g"}],
                                "placement": "wide" if (len(candidates) + 1) % 3 != 0 else "side",
                            }
                            expr1 = f"{m1}*x + ({k1})"
                            expr2 = f"{m2}*x + ({k2})"
                            intro = f"בסרטוט מתוארים הישרים [[y = {expr1}]] ו־[[y = {expr2}]], הנחתכים בנקודה [[P]]."
                            candidates.append((fig, expr1, expr2, intro, "solve_linear", {px, py, k1, k2}))

        seen_sigs = set()
        for fig, expr1, expr2, intro, tkind, forbid in candidates:
            fig_sig = json.dumps({"curves": fig["curves"], "points": fig["points"]}, sort_keys=True)
            if fig_sig in seen_sigs:
                continue
            cand_q = {
                "slot_id": f"Q{len(qs) + 1}",
                "is_challenge": False,
                "hebrew_intro": intro,
                "table": None,
                "figure": fig,
                "drawing_from_words": False,
                "items": [
                    {"hebrew_prompt": "מצאו את שיעורי ה־x של החיתוך.", "math_display": "", "task": {"kind": tkind, "expression": expr1, "rhs_expression": expr2, "figure_operation": None, "figure_point": None, "unit": ""}},
                    *_non_leaking_eval_items(expr1, intro, forbid),
                ],
            }
            ok, _compiled, _codes = caa.validate_v2_question_and_compile_to_v4(
                cand_q, grade=grade, eval_fn=caa.safe_eval_math_expr, allow_figures=True, topic_meta=by_id[tid]
            )
            if ok:
                seen_sigs.add(fig_sig)
                qs.append(cand_q)
                if len(qs) == need_curves:
                    break
        self.assertEqual(len(qs), need_curves, f"Expected {need_curves} valid curves for {tid}, got {len(qs)}")

        if count == 20:
            qs.append({
                "slot_id": "Q16",
                "is_challenge": False,
                "hebrew_intro": "השלימו מתוך הטבלה שלפניכם עבור הפונקציה הנתונה.",
                "table": {"head": ["x", "y"], "rows": [["1", "4"], ["2", "9"], ["3", "16"]]},
                "figure": None,
                "drawing_from_words": False,
                "items": [
                    {"hebrew_prompt": "חשבו את סכום ערכי ה־y בעמודות הראשונות.", "math_display": "", "task": {"kind": "evaluate", "expression": "4 + 9", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                    {"hebrew_prompt": "חשבו את ההפרש בין הערך השלישי לערך הראשון בעמודת ה־y.", "math_display": "", "task": {"kind": "evaluate", "expression": "16 - 4", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                    {"hebrew_prompt": "חשבו את סכום שלושת ערכי ה־y בטבלה.", "math_display": "", "task": {"kind": "evaluate", "expression": "4 + 9 + 16", "rhs_expression": None, "figure_operation": None, "figure_point": None, "unit": ""}},
                ],
            })
            sketch_specs = [(17, 1, False), (18, 2, True), (19, 3, True), (20, 4, True)]
        else:
            sketch_specs = [(5, 1, True), (6, 2, True)]

        for sk_idx, d, is_star in sketch_specs:
            base_lhs = f"x^2 - {3 + d}*x + {2 + d}" if grade == 9 else f"2*x - {2 * d}"
            txt = f"סרטטו במערכת צירים את הגרף המתאים עבור [[y = {base_lhs}]] ומצאו חיתוך עם [[y = 0]]."
            qs.append(_sketch_q(f"Q{sk_idx}", txt, base_lhs, "0", star=is_star))

        return {
            "schema_version": "worksheet-cloud-pdf/v2.3",
            "title": f"דף תרגול — {by_id[tid]['title']}",
            "rule_hebrew": "במציאת נקודות חיתוך משווים בין הפונקציות ומוצאים שיעורי x ו־y.",
            "questions": qs,
            "reserves": [],
        }

    @unittest.skipUnless(MID_DIR.is_dir(), "Pinned 7.3.4 middle skill unavailable")
    def test_end_to_end_parabola_and_parabola_line_and_linear_pdf_docx(self):
        for tid, grade in (("g9r:system_degree_2", 9), ("g9r:quad_func_and_eq", 9), ("g8:systems_basic", 8)):
            with self.subTest(topic=tid):
                lesson = {"gradeNumber": grade, "topicId": tid, "level": "a" if grade == 9 else "b", "questionCount": 20, "lessonGoal": "practice"}
                draft = self._build_analytic_v23_draft(tid, grade)
                # Verify offline through remote_worker -> lean_worker_runner -> ZAI provider stub!
                with tempfile.TemporaryDirectory() as tmp:
                    target = Path(tmp) / f"job-{tid.replace(':', '-')}"
                    env_patch = {
                        "TEACHER_AUTHOR_PROVIDER": "zai",
                        "ZAI_OAUTH_TOKEN": "fixture-oauth-tok",
                        "TEACHER_PARALLEL_AUTHOR": "0",
                        "ELEMENTARY_SKILL_PATH": str(ELEM_DIR),
                        "MIDDLE_SKILL_PATH": str(MID_DIR),
                    }
                    with patch.dict(os.environ, env_patch, clear=False):
                        with patch.object(lwr, "request_author_json", return_value=draft):
                            manifest, artifact_dir = lwr.author_and_render_lean_job(
                                lesson,
                                target,
                                app_dir=HERE,
                                set_phase=lambda _p: None,
                                lost_check=lambda: False,
                            )
                    self.assertEqual(manifest["status"], "needs_review")
                    self.assertTrue(manifest["automatedChecksPassed"])
                    self.assertEqual({a["kind"] for a in manifest["artifacts"]}, {"pdf", "docx"})
                    self.assertTrue((artifact_dir / "deliverables/sheet.pdf").is_file())
                    self.assertTrue((artifact_dir / "deliverables/sheet.docx").is_file())

    @unittest.skipUnless(MID_DIR.is_dir(), "Pinned 7.3.4 middle skill unavailable")
    def test_zai_automatic_failover_to_previous_openai_mechanism(self):
        lesson = {"gradeNumber": 8, "topicId": "g8:systems_basic", "level": "b", "questionCount": 6, "explicitShortSheet": True, "lessonGoal": "practice"}
        draft = self._build_analytic_v23_draft("g8:systems_basic", 8, count=6)
        seen_urls = []
        metadata = {}

        def _failover_request(url, key, body, call_meta=None, timeout=None, **_kwargs):
            seen_urls.append(url)
            if url in provider.ZAI_ALLOWED_URLS:
                raise GenerationError("PROVIDER_UNAVAILABLE", "ZCode upstream error")
            self.assertEqual(url, provider.OPENAI_CHAT_URL)
            self.assertEqual(key, "sk-openai-fallback")
            if isinstance(call_meta, dict):
                call_meta.update({"httpStatus": 200, "attempts": 1, "responseReceived": True, "responseModel": "gpt-6.1-terra"})
            return copy.deepcopy(draft)

        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "job-failover"
            env_patch = {
                "TEACHER_AUTHOR_PROVIDER": "zai",
                "ZAI_OAUTH_TOKEN": "fixture-oauth-tok",
                "TEACHER_FALLBACK_PROVIDER": "openai",
                "OPENAI_API_KEY": "sk-openai-fallback",
                "TEACHER_PARALLEL_AUTHOR": "0",
                "ELEMENTARY_SKILL_PATH": str(ELEM_DIR),
                "MIDDLE_SKILL_PATH": str(MID_DIR),
            }
            with patch.dict(os.environ, env_patch, clear=False):
                with patch.object(lwr, "request_author_json", side_effect=_failover_request):
                    manifest, artifact_dir = lwr.author_and_render_lean_job(
                        lesson,
                        target,
                        app_dir=HERE,
                        set_phase=lambda _p: None,
                        lost_check=lambda: False,
                        metadata=metadata,
                    )
            self.assertEqual(manifest["status"], "needs_review")
            self.assertIn(provider.OPENAI_CHAT_URL, seen_urls)
            self.assertTrue(any(u in provider.ZAI_ALLOWED_URLS for u in seen_urls))
            self.assertEqual(metadata.get("fallbackFrom", {}).get("provider"), "zai")
            self.assertEqual(metadata.get("provider"), "openai")
            self.assertTrue((artifact_dir / "deliverables/sheet.pdf").is_file())
            self.assertTrue((artifact_dir / "deliverables/sheet.docx").is_file())

    def test_function_properties_prompt_repair_prose_and_no_duplicate_coordinate_prompt(self):
        import printed_parts
        from compact_authoring import spans as ca_spans
        from general_geometry import solve_figure_task

        lesson = {
            "gradeNumber": 9,
            "topicId": "g9r:function_properties",
            "level": "e",
            "questionCount": 20,
            "lessonGoal": "practice",
        }
        rules = {
            "domain": "algebra",
            "allowedConcepts": [
                "תכונות של גרף: חיתוך עם הצירים, תחומי חיוביות ושליליות, נקודות קיצון, תחומי עלייה וירידה",
                "הקשר בין משוואות לגרף של פונקציה",
                "הזזה אנכית, הזזה אופקית",
                "שיקוף ביחס לציר ה-x",
            ],
            "forbiddenConcepts": [],
            "figurePolicy": {"geometryFiguresAllowed": True, "coordinatePlaneOnly": True},
        }
        cfg = caa.ProviderConfig(
            provider="openai",
            model="gpt-6.1-terra",
            base_url="https://api.openai.com/v1",
        )
        req = caa.build_cloud_request_body(config=cfg, lesson=lesson, extracted_rules=rules)
        sys_msg = req["messages"][0]["content"]
        user_obj = json.loads(req["messages"][1]["content"])

        # Analytic system prompt must NOT contradict [[f(x) = ...]] or emit Grade-7 y=mx+b ban!
        self.assertIn("[[f(x) = x^2 - 4x + 3]]", sys_msg)
        self.assertIn("solve_quadratic", sys_msg)
        self.assertNotIn("סרטוטים בגיאומטריה בלבד", sys_msg)
        geo_contract = user_obj["topicRules"]["notationContract"]["geometryContract"]
        self.assertNotIn("כרונולוגיית ז׳", geo_contract)
        self.assertIn("solve_quadratic", geo_contract)

        # Dedicated g9r:function_properties slot plan covers shifts + reflection with 2-curve graphs.
        slot_plan = user_obj["topicRules"]["analyticGraphSlotPlan"]
        joined_slots = "\n".join(slot_plan["slots"])
        self.assertIn("הזזה אנכית", joined_slots)
        self.assertIn("שיקוף ביחס לציר ה־x", joined_slots)
        self.assertIn("curves=[{f}, {g}]", joined_slots)

        # Targeted repair request for analytic graph preserves curves + solve_quadratic in schema.
        rep = caa.build_targeted_repair_request_body(
            config=cfg,
            lesson=lesson,
            empty_slots=[5, 9],
            refusals=[{"slot": 5, "codes": ["ITEM_1_MATH_UNSOLVABLE"]}],
            allow_figures=True,
            extracted_rules=rules,
        )
        rep_schema = rep["response_format"]["json_schema"]["schema"]
        q_props = rep_schema["properties"]["questions"]["items"]["properties"]
        fig_props = q_props["figure"]["anyOf"][0]["properties"]
        self.assertIn("curves", fig_props)
        self.assertIn("dashed_segments", fig_props)
        task_kinds = q_props["items"]["items"]["properties"]["task"]["properties"]["kind"]["enum"]
        self.assertIn("solve_quadratic", task_kinds)
        self.assertIn("solve_quadratic", rep["messages"][0]["content"])

        # _prepare_analytic_prose wraps bare f(x)=..., g(x)=-f(x), f(3), inequalities, keeping trailing period outside.
        wrapped, scrubbed = caa._prepare_analytic_prose(
            "בסרטוט מתוארת הפרבולה f(x) = x^2 - 4x + 3 והשיקוף g(x) = -f(x). חשבו את f(3) בתחום -2 < x < 3.",
            9,
        )
        self.assertIn("[[f(x) = x^2 - 4x + 3]]", wrapped)
        self.assertIn("[[g(x) = -f(x)]].", wrapped)
        self.assertIn("[[f(3)]]", wrapped)
        self.assertIn("[[-2 < x < 3]].", wrapped)
        self.assertEqual(caa._check_prose_clean(scrubbed), [])

        # Coordinate x/y figure_measure must not duplicate "קראו את שיעור..." when prompt already names axis + point.
        fig = {"kind": "coordinate_plane", "xr": [-4, 4], "yr": [-4, 4], "points": [{"name": "C", "x": 0, "y": 3}], "segments": []}
        solved = solve_figure_task(fig, "y_coordinate", "C")
        named_item = {"prompt": ca_spans("מצאו את שיעור ה־[[y]] של נקודת החיתוך [[C]] עם ציר ה־[[y]].", 9)}
        unnamed_item = {"prompt": ca_spans("מצאו את שיעור ה־[[y]] של נקודת החיתוך עם ציר ה־[[y]].", 9)}
        self.assertFalse(printed_parts.shows_task({"figure": fig}, named_item, solved))
        self.assertTrue(printed_parts.shows_task({"figure": fig}, unnamed_item, solved))

        # Safety-net bank for g9r:function_properties includes 2-curve shift & reflection items.
        bank = caa._analytic_graph_bank("g9r:function_properties")
        self.assertGreaterEqual(len(bank), 6)
        self.assertTrue(any(len(q["figure"].get("curves") or []) == 2 for q in bank))
        self.assertTrue(any("שיקוף" in q["intro"] for q in bank))
        self.assertTrue(any("הזזה" in q["intro"] for q in bank))

        # Off-curve floating point (e.g. A(0,4) on g(x)=-x^2+2x+3 where g(0)=3) must be rejected fail-closed!
        bad_fig = {
            "kind": "coordinate_plane",
            "xr": [-4, 4],
            "yr": [-6, 6],
            "points": [{"name": "A", "x": 0, "y": 4}, {"name": "W", "x": 1, "y": 4}],
            "segments": [],
            "curves": [{"a": -1, "b": 2, "c": 3, "label": "g"}],
            "placement": "wide",
        }
        compiled_fig, fig_errs = caa._normalize_and_validate_figure(bad_fig)
        self.assertIsNone(compiled_fig)
        self.assertIn("INVALID_COORD_POINT_NOT_ON_CURVE:A", fig_errs)

        # drawingFromWords shift calculation with negated constant (-4 + 3) must NOT print arithmetic spoiler.
        from math_tasks import validate_and_solve_task
        from compact_authoring import expression as ca_expr

        dw_q = {
            "intro": ca_spans("סרטטו את [[f(x) = x^2 - 4]] ואת הפרבולה המוזזת 3 יחידות למעלה.", 9),
            "drawingFromWords": True,
            "items": [{"prompt": ca_spans("חשבו את שיעור ה־[[y]] של קדקוד הפרבולה המוזזת.", 9)}],
        }
        dw_solved = validate_and_solve_task({"kind": "evaluate", "expression": ca_expr("-4 + 3", 9)})
        self.assertFalse(printed_parts.shows_task(dw_q, dw_q["items"][0], dw_solved, middle_geometry=True))


if __name__ == "__main__":
    unittest.main()
