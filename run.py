"""Start the bundled web app locally with Python 3.9+."""
import argparse
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Assets(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".js": "text/javascript",
        ".ttf": "font/ttf",
        ".svg": "image/svg+xml",
    }


def main():
    parser = argparse.ArgumentParser(description="Open Paperwink in a local browser.")
    parser.add_argument("--port", type=int, default=8100)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    directory = Path(__file__).resolve().parent / "dist"
    handler = partial(Assets, directory=str(directory))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as error:
        print(f"Cannot use port {args.port}. {error}")
        print("Try another port with python run.py --port 8101")
        raise SystemExit(1) from error
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Paperwink is available at {url}", flush=True)
        print("Press Ctrl+C to stop the server.", flush=True)
        if not args.no_browser:
            webbrowser.open_new_tab(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("Paperwink stopped.")


if __name__ == "__main__":
    main()

