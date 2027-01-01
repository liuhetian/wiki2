#!/usr/bin/env python3
"""git-lfs 的上传下载后端：文件存到腾讯云 COS 的 LFS 桶，不用另起服务。

git-lfs 在 push、pull 时按需拉起本脚本（scripts/setup-lfs.sh 把它登记进本仓库的 git config），
两边在标准输入输出上按行传 JSON。协议：https://github.com/git-lfs/git-lfs/blob/main/docs/custom-transfers.md

LFS 桶是所有项目共用的，一个项目一个前缀。文件按内容的 sha256 存在 <前缀>/ab/cd/<sha256>，
同一份内容只存一份，传过的不再传。

配置读仓库根的 .env：
  LFS_BUCKET、LFS_PREFIX                 桶名、本项目的前缀
  COS_REGION                             地域
  LFS_SECRET_ID、LFS_SECRET_KEY          只管这个前缀的密钥；没写就用 COS_SECRET_ID、COS_SECRET_KEY
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent.parent


def load_env():
    env = {}
    for line in (PROJECT_DIR / ".env").read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, _, v = line.partition("=")
        env[k.strip()] = v.strip().strip("'\"")
    return env


def reply(obj):
    sys.stdout.write(json.dumps(obj) + "\n")
    sys.stdout.flush()


def log(msg):
    print(f"[lfs-cos-agent] {msg}", file=sys.stderr, flush=True)


class Agent:
    def __init__(self):
        self.prefix = None
        self.client = None
        self.bucket = None
        self.tmpdir = None

    def key(self, oid):
        # sha256 的前两级做目录，免得一层里堆上百万个文件
        return f"{self.prefix}/{oid[:2]}/{oid[2:4]}/{oid}"

    def handle_init(self, msg):
        try:
            from qcloud_cos import CosConfig, CosS3Client

            env = load_env()
            self.bucket = env["LFS_BUCKET"]
            self.prefix = env["LFS_PREFIX"].strip("/")
            self.client = CosS3Client(
                CosConfig(
                    Region=env["COS_REGION"],
                    SecretId=env.get("LFS_SECRET_ID") or env["COS_SECRET_ID"],
                    SecretKey=env.get("LFS_SECRET_KEY") or env["COS_SECRET_KEY"],
                )
            )
            # 下载先落在 .git/lfs/tmp：和仓库同一个文件系统，git-lfs 挪走时不会跨设备
            try:
                gitdir = subprocess.check_output(
                    ["git", "rev-parse", "--absolute-git-dir"], text=True
                ).strip()
                self.tmpdir = Path(gitdir) / "lfs" / "tmp"
                self.tmpdir.mkdir(parents=True, exist_ok=True)
            except Exception:
                self.tmpdir = Path(tempfile.mkdtemp(prefix="lfs-cos-"))
            reply({})
        except Exception as e:
            reply({"error": {"code": 1, "message": f"init 失败: {e!r}"}})

    def handle_upload(self, msg):
        oid = msg["oid"]
        try:
            key = self.key(oid)
            if self.client.object_exists(Bucket=self.bucket, Key=key):
                log(f"跳过（桶里已有）{oid[:12]}")
            else:
                self.client.upload_file(
                    Bucket=self.bucket, Key=key, LocalFilePath=msg["path"]
                )
                log(f"上传 {msg.get('size', '?')}B {oid[:12]}")
            reply({"event": "complete", "oid": oid})
        except Exception as e:
            reply(
                {
                    "event": "complete",
                    "oid": oid,
                    "error": {"code": 2, "message": f"上传 {self.key(oid)} 失败: {e}"},
                }
            )

    def handle_download(self, msg):
        oid = msg["oid"]
        try:
            fd, tmp = tempfile.mkstemp(dir=self.tmpdir, prefix=oid[:12] + "-")
            os.close(fd)
            self.client.download_file(
                Bucket=self.bucket, Key=self.key(oid), DestFilePath=tmp
            )
            log(f"下载 {msg.get('size', '?')}B {oid[:12]}")
            reply({"event": "complete", "oid": oid, "path": tmp})
        except Exception as e:
            reply(
                {
                    "event": "complete",
                    "oid": oid,
                    "error": {"code": 2, "message": f"下载 {self.key(oid)} 失败: {e}"},
                }
            )


def main():
    agent = Agent()
    handlers = {
        "init": agent.handle_init,
        "upload": agent.handle_upload,
        "download": agent.handle_download,
    }
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        msg = json.loads(line)
        event = msg.get("event")
        if event == "terminate":
            break
        if event in handlers:
            handlers[event](msg)
        else:
            log(f"忽略未知事件: {event}")


if __name__ == "__main__":
    main()
