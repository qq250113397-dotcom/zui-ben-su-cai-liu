#!/usr/bin/env python3
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BASE = Path("/Users/chengwei/zui-ben-su-cai-liu/video-work")
OUT = BASE / "overlays_hook"
FONT = "/System/Library/Fonts/Hiragino Sans GB.ttc"

SCENES = [
    {
        "title": "先看结果：10分钟真网站",
        "body": "一句话把 Claude Code 叫起来",
    },
    {
        "title": "我告诉 Claude Code",
        "body": "个人作品集\n三张卡片\n联系表单\n手机能看",
    },
    {
        "title": "它真的做出来了",
        "body": "index.html / style.css / script.js\n网站能跑，手机也没问题",
    },
]


def wrap_text(draw, text, font, max_width):
    lines = []
    for paragraph in text.split("\n"):
        if not paragraph:
            lines.append("")
            continue
        current = ""
        for ch in paragraph:
            test = current + ch
            if draw.textbbox((0, 0), test, font=font)[2] <= max_width or not current:
                current = test
            else:
                lines.append(current)
                current = ch
        if current:
            lines.append(current)
    return lines


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    title_font = ImageFont.truetype(FONT, 62)
    body_font = ImageFont.truetype(FONT, 39)
    badge_font = ImageFont.truetype(FONT, 26)

    for index, scene in enumerate(SCENES, start=1):
        img = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)

        draw.rounded_rectangle((42, 42, 302, 98), radius=20, fill=(18, 26, 48, 190))
        draw.text((68, 57), "嘴笨素材流", font=badge_font, fill=(255, 255, 255, 230))

        draw.rounded_rectangle((40, 1180, 1040, 1760), radius=36, fill=(8, 10, 18, 186))

        title_lines = wrap_text(draw, scene["title"], title_font, 900)
        body_lines = wrap_text(draw, scene["body"], body_font, 900)

        y = 1230
        for line in title_lines:
            draw.text((70, y), line, font=title_font, fill=(255, 255, 255, 248))
            y += 76
        y += 14
        for line in body_lines:
            draw.text((70, y), line, font=body_font, fill=(221, 230, 255, 230))
            y += 54

        draw.rounded_rectangle((40, 1770, 1040, 1840), radius=22, fill=(15, 20, 34, 160))
        draw.text((70, 1789), f"第 {index} 段", font=badge_font, fill=(235, 239, 255, 220))
        draw.text((165, 1789), "Hook 版 / IndexTTS2", font=badge_font, fill=(133, 197, 255, 220))

        img.save(OUT / f"scene{index}.png")


if __name__ == "__main__":
    main()
