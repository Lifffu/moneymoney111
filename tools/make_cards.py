#!/usr/bin/env python3
"""
生成 NFC 卡片激活码。

每张卡一个随机激活码，网址形如  https://你的域名/?c=7KQ2M9XA3TRD
输出两个文件（放在 tools/output/ 里，不会被提交到 git）：
  cards_<批次>.csv  → 发给 NFC 卡供应商写卡、加锁、印序号；也是你装盒时的对照表
  cards_<批次>.sql  → 粘贴到 Supabase 的 SQL Editor 运行，把卡片导入数据库

用法示例：
  python3 tools/make_cards.py --site https://budoudou.com --batch B1 \
      --plan "dog=19,lamb=19,bunny=19,panda=19,siamese=19,husky=19,otter=19,fox=19,penguin=19,teddy=19,redpanda=19,elephant=19,piggy=19,calico=19,secret_cat=10,secret_bunny=10,secret_sheep=5"

  （--plan 里写每一款要做几张卡，要和你实际装盒的数量一致）

只用 Python 自带的库，Windows / Mac 都能直接运行。
"""
import argparse
import csv
import os
import secrets
import sys

# Crockford Base32：去掉了容易看错的 I L O U
ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"
KNOWN = {
    "dog": "糯米狗", "lamb": "绵绵羊", "bunny": "碎花兔", "panda": "星星熊猫", "siamese": "可可暹罗",
    "husky": "二哈哈", "otter": "奶盖獭", "fox": "狐小橘", "penguin": "企鹅绅士", "teddy": "奶茶熊",
    "redpanda": "团子小熊猫", "elephant": "樱桃象", "piggy": "花花猪", "calico": "三花喵",
    "secret_sheep": "【大隐藏】墨绵绵", "secret_cat": "【小隐藏】午夜喵", "secret_bunny": "【小隐藏】黑糖兔",
}


def new_code(n=12):
    return "".join(secrets.choice(ALPHABET) for _ in range(n))  # 60 位随机数，猜中概率可以忽略


def pretty(code):
    return "-".join(code[i:i + 4] for i in range(0, len(code), 4))


def parse_plan(text):
    plan = []
    for part in text.split(","):
        part = part.strip()
        if not part:
            continue
        doll, _, num = part.partition("=")
        doll = doll.strip()
        if doll not in KNOWN:
            sys.exit(f"不认识的小崽：{doll}（可用：{', '.join(KNOWN)}）")
        plan.append((doll, int(num)))
    return plan


def main():
    ap = argparse.ArgumentParser(description="生成 NFC 卡片激活码")
    ap.add_argument("--site", required=True, help="正式域名，例如 https://budoudou.com（写进卡后无法修改！）")
    ap.add_argument("--batch", required=True, help="批次名，例如 B1")
    ap.add_argument("--plan", required=True, help='每款几张，例如 "dog=20,fox=20,secret_sheep=5"')
    ap.add_argument("--start", type=int, default=1, help="序号从几开始（默认 1）")
    args = ap.parse_args()

    site = args.site.rstrip("/")
    if not site.startswith("https://"):
        sys.exit("网址必须以 https:// 开头")
    plan = parse_plan(args.plan)

    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "output")
    os.makedirs(out_dir, exist_ok=True)
    csv_path = os.path.join(out_dir, f"cards_{args.batch}.csv")
    sql_path = os.path.join(out_dir, f"cards_{args.batch}.sql")
    if os.path.exists(csv_path):
        sys.exit(f"{csv_path} 已存在，换一个批次名，避免覆盖已经写进卡里的码")

    rows, used = [], set()
    serial = args.start
    for doll, num in plan:
        for _ in range(num):
            code = new_code()
            while code in used:
                code = new_code()
            used.add(code)
            rows.append({
                "serial": serial, "batch": args.batch, "doll_id": doll, "doll_name": KNOWN[doll],
                "code": pretty(code), "url": f"{site}/?c={code}", "_code": code,
            })
            serial += 1

    with open(csv_path, "w", newline="", encoding="utf-8-sig") as f:  # utf-8-sig：Excel 打开中文不乱码
        w = csv.DictWriter(f, fieldnames=["serial", "batch", "doll_id", "doll_name", "code", "url"])
        w.writeheader()
        for r in rows:
            w.writerow({k: v for k, v in r.items() if not k.startswith("_")})

    with open(sql_path, "w", encoding="utf-8") as f:
        f.write(f"-- 批次 {args.batch}：{len(rows)} 张卡。粘贴到 Supabase SQL Editor 运行一次即可。\n")
        f.write("insert into public.cards (code, doll_id, batch, serial) values\n")
        f.write(",\n".join(f"  ('{r['_code']}', '{r['doll_id']}', '{args.batch}', {r['serial']})" for r in rows))
        f.write(";\n")

    print(f"✅ 生成 {len(rows)} 张卡")
    for doll, num in plan:
        print(f"   {KNOWN[doll]:<12} {num} 张")
    print(f"📄 发给 NFC 供应商 / 装盒对照：{csv_path}")
    print(f"🗄  导入数据库：{sql_path}")


if __name__ == "__main__":
    main()
