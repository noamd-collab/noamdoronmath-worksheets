#!/usr/bin/env python3
"""Official ZCode browser OAuth helper (zero API key, 0600 private session storage)."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import secrets
import ssl
import time
from urllib.parse import urlparse
from urllib.request import HTTPRedirectHandler, HTTPSHandler, Request, build_opener

import certifi

DEFAULT_STATE_DIR = Path.home() / ".config" / "noam-teacher-worker"
ZCODE_OAUTH_BASE = "https://zcode.z.ai/api/v1"


class _NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def _opener():
    cafile = os.environ.get("SSL_CERT_FILE") or certifi.where()
    ctx = ssl.create_default_context(cafile=cafile)
    return build_opener(_NoRedirects(), HTTPSHandler(context=ctx))


def _write_0600(path: Path, data: dict) -> None:
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    path.parent.chmod(0o700)
    tmp = path.with_suffix(".tmp")
    flags = os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, "O_NOFOLLOW", 0)
    with os.fdopen(os.open(tmp, flags, 0o600), "w", encoding="utf-8") as handle:
        handle.write(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    tmp.replace(path)
    path.chmod(0o600)


def _api_call(path: str, *, headers: dict[str, str], body: dict | None = None) -> dict:
    raw_body = None if body is None else json.dumps(body).encode("utf-8")
    req = Request(ZCODE_OAUTH_BASE + path, data=raw_body, headers=headers, method="GET" if body is None else "POST")
    with _opener().open(req, timeout=20) as resp:
        envelope = json.loads(resp.read(65536).decode("utf-8"))
    if not isinstance(envelope, dict) or envelope.get("code") != 0 or not isinstance(envelope.get("data"), dict):
        raise RuntimeError(f"ZCode OAuth API error (code={envelope.get('code') if isinstance(envelope, dict) else '?'})")
    return envelope["data"]


def cmd_init(state_dir: Path) -> None:
    poll_token = secrets.token_hex(32)
    data = _api_call(
        "/oauth/cli/init",
        headers={"Authorization": f"Bearer {poll_token}", "Content-Type": "application/json"},
        body={"provider": "zai"},
    )
    auth_url = str(data.get("authorize_url") or "")
    u = urlparse(auth_url)
    if u.scheme != "https" or not u.hostname:
        raise RuntimeError("Invalid authorize_url returned by ZCode OAuth init")
    flow = {
        "provider": "zai",
        "flowId": str(data["flow_id"]),
        "pollToken": poll_token,
        "pollIntervalSec": max(1, min(15, int(data.get("poll_interval_sec") or 2))),
        "expiresAt": int(data.get("expires_at") or (time.time() + 600)),
        "authorizeUrl": auth_url,
    }
    _write_0600(state_dir / "zcode_oauth_flow.json", flow)
    print(json.dumps({"authorizeUrl": auth_url, "expiresAt": flow["expiresAt"]}, ensure_ascii=False))


def cmd_wait(state_dir: Path, timeout_seconds: int) -> None:
    flow_path = state_dir / "zcode_oauth_flow.json"
    flow = json.loads(flow_path.read_text(encoding="utf-8"))
    deadline = time.monotonic() + timeout_seconds
    flow_id = str(flow["flowId"])
    poll_token = str(flow["pollToken"])
    interval = max(1.0, float(flow.get("pollIntervalSec") or 2))
    while time.monotonic() < deadline:
        data = _api_call(f"/oauth/cli/poll/{flow_id}", headers={"Authorization": f"Bearer {poll_token}"})
        status = data.get("status")
        if status == "ready":
            zai_obj = data.get("zai") or {}
            access_token = str(zai_obj.get("access_token") or zai_obj.get("accessToken") or "").strip()
            refresh_token = str(zai_obj.get("refresh_token") or zai_obj.get("refreshToken") or "").strip()
            user_id = str((data.get("user") or {}).get("user_id") or "")
            if not access_token:
                raise RuntimeError("OAuth ready response missing zai access_token")
            _write_0600(
                state_dir / "zcode_oauth.json",
                {
                    "provider": "zai",
                    "userId": user_id,
                    "accessToken": access_token,
                    "refreshToken": refresh_token,
                    "obtainedAt": int(time.time()),
                },
            )
            flow_path.unlink(missing_ok=True)
            print(json.dumps({"status": "ready", "userId": user_id}, ensure_ascii=False))
            return
        if status == "failed":
            raise RuntimeError("ZCode browser OAuth authorization failed")
        time.sleep(interval)
    raise TimeoutError("Timed out waiting for ZCode browser authorization")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--state-dir", type=Path, default=DEFAULT_STATE_DIR)
    p.add_argument("--init", action="store_true")
    p.add_argument("--wait", action="store_true")
    p.add_argument("--timeout", type=int, default=600)
    args = p.parse_args()
    if args.init == args.wait:
        p.error("Pass exactly one of --init or --wait")
    if args.init:
        cmd_init(args.state_dir)
    else:
        cmd_wait(args.state_dir, args.timeout)


if __name__ == "__main__":
    main()
