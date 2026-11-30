#!/usr/bin/env python3
"""
hunter.py — 本地源码漏洞线索筛选器（只读本地代码，不碰任何线上网站）

做什么：
  1. 读 targets.txt 里的开源项目（git 地址），克隆/更新到本地 work/ 目录
  2. 用 semgrep（如果装了）+ 内置规则扫描源码，找可疑点
  3. 重点看【最近新提交】改动的文件（新代码最容易出新漏洞，也最少人看过）
  4. 把线索按可疑程度排好，写进 reports/<项目名>.md，每条带 文件:行号 + 代码片段
  5. --loop 模式：每隔一段时间自动更新、重扫，只报告【新增】线索

不做什么：
  - 不扫描线上网站、不发任何攻击请求
  - 不自动提交报告。线索 ≠ 漏洞，必须你自己读代码、复现、确认后再提交

用法：
  python3 hunter.py                 # 扫一遍
  python3 hunter.py --loop 6        # 每 6 小时更新并重扫（电脑开着就行）
  python3 hunter.py --recent 30     # 只重点扫最近 30 天改动的文件（默认 60）
"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).parent
WORK, REPORTS, STATE = ROOT / "work", ROOT / "reports", ROOT / "state.json"

SKIP_DIRS = {".git", "node_modules", "vendor", "dist", "build", "test", "tests",
             "__tests__", "spec", "docs", "examples", "third_party", ".venv", "help"}
CODE_EXT = {".py", ".js", ".ts", ".jsx", ".tsx", ".go", ".java", ".php", ".rb",
            ".rs", ".c", ".cc", ".cpp", ".h", ".cs", ".sol", ".kt"}

# (规则名, 正则, 严重度 1-3, 说明, 适用后缀；None=全部)
RULES = [
    ("命令注入", r"\b(os\.system|subprocess\.\w+\(.*shell\s*=\s*True|popen|exec\.Command|child_process\.exec|Runtime\.getRuntime\(\)\.exec|shell_exec|passthru)\b", 3,
     "用户输入若进入这里可能执行任意命令。去看参数从哪来。", None),
    ("SQL 拼接", r"(execute|query|raw)\s*\(\s*(f[\"']|[\"'].*(\+|%|\.format|\$\{))", 3,
     "字符串拼接 SQL，疑似注入。看拼进去的变量是否用户可控。", None),
    ("不安全反序列化", r"\b(pickle\.loads?|yaml\.load\((?!.*Loader)|ObjectInputStream|unserialize\(|Marshal\.load|BinaryFormatter)", 3,
     "反序列化不可信数据可导致代码执行。", None),
    ("命令注入", r"\b(exec|system|proc_open)\s*\(", 3,
     "PHP 命令执行。用户输入若拼进去可执行任意命令。", {".php"}),
    ("代码执行 eval", r"\beval\s*\(|new Function\(|vm\.runIn", 3,
     "动态执行代码，看参数是否用户可控。", None),
    ("代码执行 exec", r"\bexec\s*\(", 3,
     "Python exec 动态执行代码，看参数是否用户可控。", {".py"}),
    ("SSRF 线索", r"(requests\.(get|post)|http\.Get|axios\.(get|post)|urlopen)\s*\(\s*(req|request|params|user|input|url)", 2,
     "服务端按用户给的 URL 发请求，能否访问内网/元数据地址？", None),
    ("SSRF 线索(fetch)", r"\bfetch\s*\(\s*(req|request|params|user|input|url)", 2,
     "Node 服务端 fetch 用户给的 URL？（浏览器端的 fetch 不算，已自动跳过 client/static 等目录）", {".js", ".ts"}),
    ("路径穿越", r"(open|readFile|sendFile|send_file|File)\s*\(.*(req\.|request\.|params|\+\s*(name|path|file))", 2,
     "文件名/路径来自用户时检查是否能 ../ 穿越。", None),
    ("硬编码密钥", r"(?i)(api[_-]?key|secret|token|passwd|password)\s*[:=]\s*[\"'][A-Za-z0-9_\-/+=]{16,}[\"']", 2,
     "疑似硬编码凭据。注意区分示例值/测试值。", None),
    ("弱加密/随机", r"\b(md5|sha1)\b.*(password|token|secret)|Math\.random\(\).*(token|session|id)", 1,
     "密码/令牌用了弱哈希或不安全随机。", None),
    ("关闭证书校验", r"verify\s*=\s*False|rejectUnauthorized\s*:\s*false|InsecureSkipVerify\s*:\s*true", 1,
     "TLS 校验被关闭。通常赏金不收，除非影响明显。", None),
    ("缺少权限检查线索", r"(?i)#\s*todo.*(auth|permission|check)|//\s*todo.*(auth|permission|check)", 2,
     "开发者自己标了没做权限检查。顺着去看这个接口。", None),
    ("tx.origin 鉴权", r"tx\.origin", 3, "合约用 tx.origin 做权限判断，可被钓鱼合约利用。", {".sol"}),
    ("低级调用未检查", r"\.call\{?.*\}?\(.*\)\s*;", 2, "合约低级调用，检查返回值与重入。", {".sol"}),
    ("delegatecall", r"delegatecall", 3, "delegatecall 目标若可控后果严重。", {".sol"}),
    ("selfdestruct", r"selfdestruct", 2, "检查是否有权限控制。", {".sol"}),
]
RULES = [(n, re.compile(p), s, d, e) for n, p, s, d, e in RULES]


# 这几类规则：只有当参数里混入了【变量】才算线索。纯写死的字符串（如 shell_exec("git log")）直接跳过
DYNAMIC_ONLY = {"命令注入", "代码执行 eval", "代码执行 exec"}
# fetch 规则：这些目录里的 JS 通常是浏览器端代码，不是服务端，跳过
CLIENT_DIRS = {"static", "public", "client", "frontend", "components", "pages", "assets", "www"}
HTML_PROSE = re.compile(r"</?(p|li|ul|div|span|td|th|tr|h[1-6]|em|strong|b)\b[^>]*>", re.I)
_STR = re.compile(r"\"(?:\\.|[^\"\\])*\"|'(?:\\.|[^'\\])*'")


def is_prose(line):
    """带网页标签、又没有变量($x)和赋值(=)的行，基本是说明文字，不是代码。"""
    return bool(HTML_PROSE.search(line)) and not re.search(r"\$\w|=", line)


def is_dynamic(line):
    """参数里有没有变量/拼接？没有（纯写死字符串）返回 False。拿不准时返回 True（宁可多报）。"""
    if re.search(r'\bf["\']|\.format\(|"[^"]*(\$\w|\{\$)[^"]*"', line):
        return True  # Python f-string / .format / PHP 双引号里内嵌变量
    s = _STR.sub('""', line)
    i = s.find("(")
    if i < 0:
        return True
    args = s[i + 1:].replace('""', "")
    return bool(re.search(r"[A-Za-z_$]", args))


def sh(cmd, cwd=None):
    r = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def load_state():
    return json.loads(STATE.read_text()) if STATE.exists() else {"seen": {}}


def save_state(st):
    STATE.write_text(json.dumps(st, indent=1))


def read_targets():
    f = ROOT / "targets.txt"
    if not f.exists():
        sys.exit("先创建 targets.txt，每行一个【在赏金范围内的】开源项目 git 地址。见 targets.example.txt")
    return [l.split("#")[0].strip() for l in f.read_text().splitlines() if l.split("#")[0].strip()]


def sync(url):
    name = re.sub(r"\.git$", "", url.rstrip("/")).split("/")[-1]
    dest = WORK / name
    WORK.mkdir(exist_ok=True)
    if dest.exists():
        sh(["git", "fetch", "--quiet", "origin"], dest)
        sh(["git", "reset", "--quiet", "--hard", "FETCH_HEAD"], dest)
    else:
        code, _, err = sh(["git", "clone", "--quiet", "--filter=blob:none", url, str(dest)])
        if code:
            print(f"  ! 克隆失败 {url}: {err[:120]}")
            return None, None
    return name, dest


def recent_files(repo, days):
    code, out, _ = sh(["git", "log", f"--since={days}.days", "--name-only", "--pretty=format:"], repo)
    return {l for l in out.splitlines() if l} if code == 0 else set()


def iter_code(repo):
    for p in repo.rglob("*"):
        if p.suffix not in CODE_EXT or not p.is_file():
            continue
        if SKIP_DIRS & set(p.relative_to(repo).parts):
            continue
        if p.stat().st_size > 400_000:
            continue
        yield p


def builtin_scan(repo, recent):
    hits = []
    for p in iter_code(repo):
        rel = str(p.relative_to(repo))
        try:
            lines = p.read_text(errors="ignore").splitlines()
        except OSError:
            continue
        for i, line in enumerate(lines, 1):
            if len(line) > 400 or line.lstrip().startswith(("#", "//", "*")):
                continue
            for name, rx, sev, desc, exts in RULES:
                if exts and p.suffix not in exts:
                    continue
                if rx.search(line):
                    if name in DYNAMIC_ONLY and (not is_dynamic(line) or is_prose(line)):
                        continue  # 参数写死，或这行其实是网页里的说明文字
                    if name == "SSRF 线索(fetch)" and CLIENT_DIRS & set(p.relative_to(repo).parts):
                        continue
                    # 最近改动的文件加权：新代码更值得看
                    score = sev * 10 + (5 if rel in recent else 0)
                    hits.append(dict(rule=name, file=rel, line=i, code=line.strip()[:200],
                                     why=desc, score=score, recent=rel in recent, src="builtin"))
    return hits


def semgrep_scan(repo, recent):
    if not shutil.which("semgrep"):
        return []
    code, out, _ = sh(["semgrep", "scan", "--config", "p/security-audit", "--config", "p/owasp-top-ten",
                       "--json", "--quiet", "--timeout", "20", str(repo)])
    try:
        data = json.loads(out)
    except Exception:
        return []
    hits = []
    for r in data.get("results", []):
        rel = os.path.relpath(r["path"], repo)
        sev = {"ERROR": 3, "WARNING": 2}.get(r["extra"].get("severity"), 1)
        hits.append(dict(rule=r["check_id"].split(".")[-1], file=rel, line=r["start"]["line"],
                         code=r["extra"].get("lines", "").strip()[:200],
                         why=r["extra"].get("message", "")[:200],
                         score=sev * 10 + (5 if rel in recent else 0) + 3, recent=rel in recent, src="semgrep"))
    return hits


def fingerprint(name, h):
    return hashlib.sha1(f"{name}|{h['file']}|{h['rule']}|{h['code']}".encode()).hexdigest()[:16]


def write_report(name, hits, new_ids, repo_head):
    REPORTS.mkdir(exist_ok=True)
    hits = sorted(hits, key=lambda h: -h["score"])
    out = [f"# {name} — 漏洞线索（共 {len(hits)} 条，新增 {len(new_ids)} 条）",
           f"\n版本：`{repo_head}`  时间：{time.strftime('%Y-%m-%d %H:%M')}\n",
           "> **这些只是线索，不是漏洞。** 每条都要你自己读代码、确认输入是否用户可控、能否复现。\n",
           "> 标 🆕 的是上次之后新出现的；标 🔥 的在最近改过的文件里。\n"]
    for h in hits[:150]:
        tag = ("🆕 " if h["id"] in new_ids else "") + ("🔥 " if h["recent"] else "")
        out += [f"\n## {tag}[{h['rule']}] `{h['file']}:{h['line']}`  (分数 {h['score']}, {h['src']})",
                f"- 为什么可疑：{h['why']}", f"```\n{h['code']}\n```"]
    (REPORTS / f"{name}.md").write_text("\n".join(out))


def run_once(days):
    st = load_state()
    summary = []
    for url in read_targets():
        print(f"→ {url}")
        name, repo = sync(url)
        if not repo:
            continue
        recent = recent_files(repo, days)
        hits = semgrep_scan(repo, recent) + builtin_scan(repo, recent)
        seen = set(st["seen"].get(name, []))
        for h in hits:
            h["id"] = fingerprint(name, h)
        new_ids = {h["id"] for h in hits} - seen
        st["seen"][name] = sorted(seen | {h["id"] for h in hits})
        head = sh(["git", "rev-parse", "--short", "HEAD"], repo)[1]
        write_report(name, hits, new_ids, head)
        summary.append((name, len(hits), len(new_ids)))
        print(f"  线索 {len(hits)} 条，新增 {len(new_ids)} 条 → reports/{name}.md")
    save_state(st)
    return summary


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--loop", type=float, help="每 N 小时重扫一次")
    ap.add_argument("--recent", type=int, default=60, help="重点关注最近 N 天改动的文件")
    a = ap.parse_args()
    if not shutil.which("semgrep"):
        print("提示：没装 semgrep，只用内置规则。装上准确度更高：pip install semgrep\n")
    while True:
        run_once(a.recent)
        if not a.loop:
            break
        print(f"\n睡 {a.loop} 小时后再扫…（Ctrl+C 退出）")
        time.sleep(a.loop * 3600)


if __name__ == "__main__":
    main()
