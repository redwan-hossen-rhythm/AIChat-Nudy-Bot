import json
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import server as app_server


class MockLMStudioHandler(BaseHTTPRequestHandler):
    chat_request = None
    fail_chat = False

    def do_GET(self):
        body = json.dumps({"data": [{"id": "test-model"}]}).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        type(self).chat_request = json.loads(self.rfile.read(length).decode("utf-8"))
        if type(self).fail_chat:
            body = json.dumps({
                "error": {
                    "message": "Conversation roles must alternate user/assistant/user/assistant.",
                    "type": "invalid_request_error",
                },
            }).encode("utf-8")
            self.send_response(400)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        body = json.dumps({
            "model": "test-model",
            "choices": [{"message": {"content": "A thoughtful local-model reply."}}],
        }).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format_string, *args):
        pass


class LMStudioProxyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model_server = ThreadingHTTPServer(("127.0.0.1", 0), MockLMStudioHandler)
        cls.model_thread = threading.Thread(target=cls.model_server.serve_forever, daemon=True)
        cls.model_thread.start()
        cls.app_server = ThreadingHTTPServer(("127.0.0.1", 0), app_server.RequestHandler)
        cls.app_thread = threading.Thread(target=cls.app_server.serve_forever, daemon=True)
        cls.app_thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.app_server.shutdown()
        cls.app_server.server_close()
        cls.model_server.shutdown()
        cls.model_server.server_close()
        cls.app_thread.join()
        cls.model_thread.join()

    def setUp(self):
        app_server.LM_STUDIO_BASE_URL = f"http://127.0.0.1:{self.model_server.server_port}/v1"
        app_server.LM_STUDIO_MODEL = ""
        app_server.LM_STUDIO_API_KEY = ""
        MockLMStudioHandler.chat_request = None
        MockLMStudioHandler.fail_chat = False

    def post_chat(self, payload):
        request = Request(
            f"http://127.0.0.1:{self.app_server.server_port}/api/chat",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urlopen(request, timeout=5) as response:
            return json.loads(response.read().decode("utf-8"))

    def test_chat_proxy_sends_persona_and_recent_context(self):
        result = self.post_chat({
            "persona": {
                "name": "GenEE",
                "subtitle": "Intellectual and curious",
                "about": "An adult companion who values consent and clear boundaries.",
                "traits": ["Curious", "Thoughtful"],
            },
            "messages": [
                {"role": "user", "content": "What did we discuss earlier?"},
                {"role": "assistant", "content": "We were talking about astronomy."},
                {"role": "user", "content": "Tell me more."},
            ],
        })

        self.assertEqual(result["reply"], "A thoughtful local-model reply.")
        forwarded = MockLMStudioHandler.chat_request
        self.assertEqual(forwarded["model"], "test-model")
        self.assertIn("You are GenEE", forwarded["messages"][0]["content"])
        self.assertIn("always speak as GenEE", forwarded["messages"][0]["content"])
        self.assertEqual(forwarded["messages"][-2]["content"], "We were talking about astronomy.")
        self.assertEqual(forwarded["messages"][-1]["content"], "Tell me more.")

    def test_consecutive_failed_user_turns_are_merged(self):
        result = self.post_chat({
            "persona": {"name": "GenEE"},
            "messages": [
                {"role": "user", "content": "First attempt"},
                {"role": "user", "content": "Second attempt"},
            ],
        })

        self.assertIn("reply", result)
        forwarded = MockLMStudioHandler.chat_request["messages"]
        self.assertEqual(len(forwarded), 2)
        self.assertEqual(forwarded[-1], {
            "role": "user",
            "content": "First attempt\nSecond attempt",
        })

    def test_lm_studio_error_detail_is_returned(self):
        MockLMStudioHandler.fail_chat = True
        request = Request(
            f"http://127.0.0.1:{self.app_server.server_port}/api/chat",
            data=json.dumps({
                "persona": {"name": "GenEE"},
                "messages": [{"role": "user", "content": "Test"}],
            }).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with self.assertRaises(HTTPError) as raised:
            urlopen(request, timeout=5)

        body = json.loads(raised.exception.read().decode("utf-8"))
        self.assertEqual(raised.exception.code, 400)
        self.assertIn("Conversation roles must alternate", body["error"])

    def test_invalid_chat_payload_returns_a_client_error(self):
        request = Request(
            f"http://127.0.0.1:{self.app_server.server_port}/api/chat",
            data=b"{}",
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with self.assertRaises(HTTPError) as raised:
            urlopen(request, timeout=5)

        self.assertEqual(raised.exception.code, 400)
        self.assertIsNone(MockLMStudioHandler.chat_request)


if __name__ == "__main__":
    unittest.main()
