#!/usr/bin/env python3
"""对 CDN 做两件事，域名读 .env 的 COS_DOMAIN，密钥读 COS_SECRET_ID、COS_SECRET_KEY：

  python3 scripts/cdn.py purge                       部署后清缓存（只刷有变化的）
  python3 scripts/cdn.py check                       验一下密钥：长度对不对、能不能读这个域名的解析记录
  python3 scripts/cdn.py cert <证书链文件> <私钥文件>  把证书推给域名和 CDN_ALIASES 里的域名，开 HTTPS 和 HTTP 跳转；挂成 acme.sh 的 reloadcmd

接入域名、缓存规则、用量封顶是一次性的，记在「部署」那篇的维护记录里，不在这里。
"""
import hashlib
import hmac
import json
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_env():
    env = {}
    for line in (ROOT / ".env").read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, _, v = line.partition("=")
            env[k.strip()] = v.strip().strip("'\"")
    return env


def cdn(env, action, body, service="cdn", version="2018-06-06"):
    """腾讯云 API 3.0 签名（TC3-HMAC-SHA256），出错就抛。"""
    host, payload = f"{service}.tencentcloudapi.com", json.dumps(body)
    ts = int(time.time())
    date = time.strftime("%Y-%m-%d", time.gmtime(ts))
    sha = lambda s: hashlib.sha256(s.encode()).hexdigest()
    sign = lambda k, s: hmac.new(k, s.encode(), hashlib.sha256).digest()
    canonical = "\n".join(["POST", "/", "", f"content-type:application/json\nhost:{host}\n", "content-type;host", sha(payload)])
    scope = f"{date}/{service}/tc3_request"
    key = sign(sign(sign(("TC3" + env["COS_SECRET_KEY"]).encode(), date), service), "tc3_request")
    signature = hmac.new(key, "\n".join(["TC3-HMAC-SHA256", str(ts), scope, sha(canonical)]).encode(), hashlib.sha256).hexdigest()
    req = urllib.request.Request(f"https://{host}", data=payload.encode(), headers={
        "Authorization": f"TC3-HMAC-SHA256 Credential={env['COS_SECRET_ID']}/{scope}, SignedHeaders=content-type;host, Signature={signature}",
        "Content-Type": "application/json", "Host": host,
        "X-TC-Action": action, "X-TC-Version": version, "X-TC-Timestamp": str(ts),
    })
    res = json.load(urllib.request.urlopen(req, timeout=30))["Response"]
    if "Error" in res:
        raise SystemExit(f"{service}.{action}：{res['Error']['Code']} {res['Error']['Message']}")
    return res


def main():
    env = load_env()
    domain = env["COS_DOMAIN"]
    args = sys.argv[1:]
    if args == ["purge"]:
        cdn(env, "PurgePathCache", {"Paths": [f"https://{domain}/", f"http://{domain}/"], "FlushType": "flush"})
        print(f"已提交清缓存：{domain}")
    elif args == ["check"]:
        # 续证书前先验密钥：长度对不对，能不能读这个域名的解析记录。不显示密钥本身
        sid, key = env["COS_SECRET_ID"], env["COS_SECRET_KEY"]
        print(f"SecretId 长度 {len(sid)}（应为 36），SecretKey 长度 {len(key)}（应为 32）")
        if not sid or not key:
            raise SystemExit("有一个密钥是空的：仓库的 Actions 密钥里要有 TENCENT_SECRET_ID 和 TENCENT_SECRET_KEY 两个，名字一个字母都不能差")
        if sid != sid.strip() or key != key.strip() or "=" in sid or "=" in key:
            raise SystemExit("密钥里混进了空白或等号：只填等号后面的那一串，前后不要有空格和换行")
        cdn(env, "DescribeRecordList", {"Domain": domain, "Limit": 1}, service="dnspod", version="2021-03-23")
        print("密钥可用：能读这个域名的解析记录")
    elif len(args) == 3 and args[0] == "cert":
        # 同一张证书也推给 CDN_ALIASES 里的域名（空格分开，比如 www 的那个），它们整站跳到主域名
        for d in [domain, *env.get("CDN_ALIASES", "").split()]:
            cdn(env, "UpdateDomainConfig", {
                "Domain": d,
                "Https": {"Switch": "on", "Http2": "on", "CertInfo": {"Certificate": Path(args[1]).read_text(), "PrivateKey": Path(args[2]).read_text()}},
                "ForceRedirect": {"Switch": "on", "RedirectType": "https", "RedirectStatusCode": 301},
            })
            print(f"证书已推给 {d}，HTTP 跳 HTTPS 已开")
    else:
        raise SystemExit(__doc__)


if __name__ == "__main__":
    main()
