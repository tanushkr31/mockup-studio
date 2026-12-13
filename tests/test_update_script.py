"""Exercise the Windows updater against local Git remotes, without installing tools."""

import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
POWERSHELL = shutil.which("powershell.exe")


@unittest.skipUnless(POWERSHELL and shutil.which("git"), "Windows PowerShell and Git required")
class UpdateScriptTests(unittest.TestCase):
    def setUp(self):
        fixture_root = REPO / "runtime" / "update-tests"
        fixture_root.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=fixture_root)
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.remote = self.root / "remote.git"
        self.seed = self.root / "seed"
        self.checkout = self.root / "checkout"
        self.data = self.root / "custom data"
        self.data.mkdir()
        (self.data / "keep.txt").write_text("original artwork/data")
        self.git(self.root, "init", "--bare", str(self.remote))
        self.git(self.root, "clone", str(self.remote), str(self.seed))
        self.configure(self.seed)
        (self.seed / "scripts").mkdir()
        shutil.copy(REPO / "update.ps1", self.seed)
        shutil.copy(REPO / "scripts/common.ps1", self.seed / "scripts")
        (self.seed / "scripts/repair.ps1").write_text(
            "param($Profile, $DataRoot)\n"
            "Add-Content -LiteralPath (Join-Path $DataRoot 'calls.txt') -Value \"repair:$Profile\"\n"
            "if (Test-Path (Join-Path $DataRoot 'fail')) { throw 'test repair failure' }\n"
        )
        (self.seed / "run.ps1").write_text(
            "param($DataRoot, $Port, [switch]$NoBrowser, [switch]$PassThru)\n"
            "Add-Content -LiteralPath (Join-Path $DataRoot 'calls.txt') "
            '-Value "run:${Port}:$NoBrowser`:$PassThru"\n'
        )
        self.git(self.seed, "add", ".")
        self.git(self.seed, "commit", "-m", "fixture")
        self.git(self.seed, "push", "-u", "origin", "HEAD")
        self.git(self.root, "clone", str(self.remote), str(self.checkout))
        self.configure(self.checkout)

    def git(self, cwd, *args):
        result = subprocess.run(
            ["git", "-C", str(cwd), *args], check=False, capture_output=True, text=True, timeout=30
        )
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.strip()

    def configure(self, cwd):
        self.git(cwd, "config", "user.email", "fixture@example.invalid")
        self.git(cwd, "config", "user.name", "Updater fixture")

    def update(self):
        return subprocess.run(
            [
                POWERSHELL,
                "-NoProfile",
                "-ExecutionPolicy",
                "Bypass",
                "-File",
                str(self.checkout / "update.ps1"),
                "-DataRoot",
                str(self.data),
                "-Port",
                "8877",
                "-NoBrowser",
                "-PassThru",
            ],
            check=False,
            capture_output=True,
            text=True,
            timeout=30,
        )

    def test_fast_forward_repair_launch_and_repeat(self):
        (self.seed / "release.txt").write_text("new release")
        self.git(self.seed, "add", ".")
        self.git(self.seed, "commit", "-m", "release")
        self.git(self.seed, "push")
        for _ in range(2):
            result = self.update()
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual((self.checkout / "release.txt").read_text(), "new release")
        calls = (self.data / "calls.txt").read_text().splitlines()
        self.assertEqual(calls, ["repair:Developer", "run:8877:True:True"] * 2)
        self.assertEqual((self.data / "keep.txt").read_text(), "original artwork/data")

    def test_dirty_checkout_is_rejected(self):
        (self.checkout / "local.txt").write_text("keep me")
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Local changes found", result.stderr)
        self.assertFalse((self.data / "calls.txt").exists())

    def test_failed_pull_does_not_repair_or_launch(self):
        self.git(self.checkout, "remote", "set-url", "origin", str(self.root / "missing.git"))
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Git pull failed", result.stderr)
        self.assertFalse((self.data / "calls.txt").exists())

    def test_failed_repair_does_not_launch_and_can_retry(self):
        (self.data / "fail").touch()
        self.assertNotEqual(self.update().returncode, 0)
        self.assertEqual((self.data / "calls.txt").read_text().splitlines(), ["repair:Developer"])
        (self.data / "fail").unlink()
        result = self.update()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_divergence_is_rejected(self):
        for folder, name in [(self.seed, "remote"), (self.checkout, "local")]:
            (folder / f"{name}.txt").write_text(name)
            self.git(folder, "add", ".")
            self.git(folder, "commit", "-m", name)
        self.git(self.seed, "push")
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Git pull failed", result.stderr)
        self.assertFalse((self.data / "calls.txt").exists())


if __name__ == "__main__":
    unittest.main()
