"""Optional visual smoke test. Requires Playwright + Chromium and npm run build."""
import base64
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
VIEWER = ROOT / "dist" / "anime-pilot.html"
OUT = ROOT / "dist" / "renders"


def capture(page, name, yaw, variant, style, full=False, with_ink=True):
    url = page.evaluate(
        "args => window.pilotStudy.capture(...args)", [yaw, variant, style, full, with_ink]
    )
    (OUT / f"{name}.png").write_bytes(base64.b64decode(url.split(",", 1)[1]))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM_PATH"),
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
                  "--disable-dev-shm-usage", "--single-process"],
        )
        page = browser.new_page(viewport={"width": 480, "height": 520}, device_scale_factor=1)
        issues, external = [], []
        page.on("console", lambda msg: issues.append(msg.text) if msg.type == "error" else None)
        page.on("pageerror", lambda error: issues.append(str(error)))
        page.on("request", lambda req: external.append(req.url) if req.url.startswith(("http:", "https:")) else None)
        page.goto(VIEWER.as_uri(), timeout=120_000)
        page.wait_for_function("!!window.pilotStudy", timeout=180_000)
        print(page.evaluate("window.pilotStudy.stats"), flush=True)
        for style in ("ink", "sculpt"):
            for yaw in (0, -30, -45, -52, -56, -60, -75, -90, 30, 45, 52, 56, 60, 75, 90):
                for version in ("classic", "refined"):
                    capture(page, f"{style}-{version}-{yaw}", yaw, version, style)
        for yaw in (30, 45, 56, -45):
            for version in ("classic", "refined"):
                capture(page, f"no-ink-{version}-{yaw}", yaw, version, "ink", with_ink=False)
        for yaw in range(46,65,2):
            for side in (yaw,-yaw):
                capture(page, f"continuous-{side}", side, "refined", "ink")
        page.get_by_role("button", name="Full body").click()
        page.select_option("#motion", index=2)
        page.wait_for_timeout(1000)
        page.select_option("#motion", index=0)
        capture(page, "full-body", 30, "refined", "ink", True)
        # Endpoints and the unpainted surface must remain identical. Testing
        # screenshots uses only the rendered scene (the toolbar is excluded).
        for yaw in (0, 90, -90):
            assert (OUT / f"ink-classic-{yaw}.png").read_bytes() == (OUT / f"ink-refined-{yaw}.png").read_bytes()
        for yaw in (30, 45, 60, -30, -45, -60):
            assert (OUT / f"ink-classic-{yaw}.png").read_bytes() != (OUT / f"ink-refined-{yaw}.png").read_bytes()
        for yaw in (0, 45, -45, 90, -90):
            assert (OUT / f"sculpt-classic-{yaw}.png").read_bytes() == (OUT / f"sculpt-refined-{yaw}.png").read_bytes()
        for yaw in (35, -35):
            capture(page, f"control-refined-{yaw}", yaw, "refined", "ink")
        # Use a synthetic guide. Stop applying it before the camera reaches
        # profile because the orbit target need not coincide with the head joint.
        page.evaluate("""pilotStudy.setTurnGuide([
            { degrees: 35, near: { width: 1.1 }, far: { x: -0.08 } },
            { degrees: 80 }
        ], 30)""")
        for yaw in (0, -90, 90, -35, 35, -45, 45):
            capture(page, f"guided-{yaw}", yaw, "refined", "ink")
            ref = "control-refined" if abs(yaw) == 35 else "ink-refined"
            same = (OUT / f"guided-{yaw}.png").read_bytes() == (OUT / f"{ref}-{yaw}.png").read_bytes()
            assert same == (abs(yaw) in (0, 90)), yaw
        for version, style in (("classic", "ink"), ("refined", "sculpt")):
            capture(page, f"guided-{style}-{version}", 45, version, style)
            assert (OUT / f"guided-{style}-{version}.png").read_bytes() == (OUT / f"{style}-{version}-45.png").read_bytes()
        for approach in (44.9, 45.1):
            capture(page, f"approach-{approach}", approach, "refined", "ink")
            capture(page, f"return-{approach}", 45, "refined", "ink")
            assert (OUT / f"guided-45.png").read_bytes() == (OUT / f"return-{approach}.png").read_bytes()
        page.evaluate("pilotStudy.setTurnGuide([], 30)")
        capture(page, "restored", 45, "refined", "ink")
        assert (OUT / "restored.png").read_bytes() == (OUT / "ink-refined-45.png").read_bytes()
        page.evaluate("""pilotStudy.setContourGuide({
            window:[10, 40, 50, 80], frontDepth:[0, 25],
            pins:[{at:[0, 1410], radius:[32, 32], across:6, lift:2}]
        })""")
        for yaw in (0, 45, -45, 90, -90):
            capture(page, f"shape-{yaw}", yaw, "refined", "ink")
            same = (OUT / f"shape-{yaw}.png").read_bytes() == (OUT / f"ink-refined-{yaw}.png").read_bytes()
            assert same == (abs(yaw) != 45), yaw
        for version, style in (("classic", "ink"), ("refined", "sculpt")):
            capture(page, f"shape-{style}-{version}", 45, version, style)
            assert (OUT / f"shape-{style}-{version}.png").read_bytes() == (OUT / f"{style}-{version}-45.png").read_bytes()
        page.evaluate("pilotStudy.setContourGuide(null)")
        capture(page, "shape-restored", 45, "refined", "ink")
        assert (OUT / "shape-restored.png").read_bytes() == (OUT / "ink-refined-45.png").read_bytes()
        assert not issues, issues
        assert not external, external
        print("113 real WebGL views; no external HTTP requests or browser errors.")
        browser.close()


if __name__ == "__main__":
    main()
