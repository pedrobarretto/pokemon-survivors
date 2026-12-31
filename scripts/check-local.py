"""Queue full checks across this clone's worktrees on macOS and Linux."""

import fcntl
import os
from pathlib import Path
import subprocess
import sys


def check():
    common = subprocess.check_output(["git", "rev-parse", "--git-common-dir"], text=True).strip()
    # Lock the same inode in every worktree. The kernel releases it on exit,
    # even after a crash. Never unlink it while other checks might be waiting.
    with (Path(common) / "local-check.lock").open("a") as slot:
        print("Waiting for the local test and build slot…", flush=True)
        fcntl.flock(slot, fcntl.LOCK_EX)
        print(f"Running checks in {Path.cwd()}", flush=True)
        cpus = len(os.sched_getaffinity(0)) if hasattr(os, "sched_getaffinity") else os.cpu_count() or 1
        workers = min(4, cpus)
        for command in [
            ["npm", "test", "--", "--pool=threads", f"--maxWorkers={workers}"],
            ["npm", "run", "build"],
        ]:
            result = subprocess.run(command, pass_fds=(slot.fileno(),))
            if result.returncode:
                return result.returncode


if __name__ == "__main__":
    try:
        sys.exit(check())
    except KeyboardInterrupt:
        sys.exit(130)
