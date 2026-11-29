# WSL side: serve /var/run/usbmuxd and forward each client through win_relay.py (Windows Python via WSL interop).
import os, socket, subprocess, sys, threading
PY, RELAY = sys.argv[1], sys.argv[2]
PATH = "/var/run/usbmuxd"
if os.path.exists(PATH):
    os.unlink(PATH)
srv = socket.socket(socket.AF_UNIX)
srv.bind(PATH); os.chmod(PATH, 0o660); srv.listen(16)  # the owner and the group only, not every user
if os.environ.get("SUDO_GID"):  # relay.sh runs under sudo: the group is the user's, so xtool without sudo still connects
    os.chown(PATH, -1, int(os.environ["SUDO_GID"]))
def handle(c):
    p = None
    try:
        p = subprocess.Popen([PY, "-u", RELAY], stdin=subprocess.PIPE, stdout=subprocess.PIPE, bufsize=0)
        def down():
            try:
                while True:
                    d = p.stdout.read1(65536) if hasattr(p.stdout, "read1") else os.read(p.stdout.fileno(), 65536)
                    if not d:
                        break
                    c.sendall(d)
            except OSError:
                pass  # the client went away: handle closes it
            c.close()
        t = threading.Thread(target=down, daemon=True); t.start()
        while True:
            d = c.recv(65536)
            if not d:
                break
            p.stdin.write(d)
        p.stdin.close()
        p.wait(timeout=5)  # the relay sends the rest of its reply and ends
        t.join(5)  # and that reply reaches the client before it is closed
    except subprocess.TimeoutExpired:
        pass  # a relay that will not end is stopped below; any other error still shows, after the clean-up
    finally:
        c.close()
        if p is not None:
            p.terminate()
            p.wait()
while True:
    c, _ = srv.accept()
    threading.Thread(target=handle, args=(c,), daemon=True).start()
