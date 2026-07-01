#!/usr/bin/env python3
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BASE = Path("/Users/chengwei/zui-ben-su-cai-liu/video-work")
OUT = BASE / "overlays"
FONT = "/System/Library/Fonts/Hiragino Sans GB.ttc"

SCENES = [
    {
        "title": "10分钟，从零搭一个真实可访问的网站",
        "body": "全程只用自然语言，不手写一行代码",
    },
    {
        "title": "我告诉 Claude Code",
        "body": "帮我搭一个个人作品集网站\n首页、卡片、联系表单",
    },
    {
        "title": "网站真的跑起来了",
        "body": "index.html / style.css / script.js\n手机看也没问题",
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
    title_font = ImageFont.truetype(FONT, 60)
    body_font = ImageFont.truetype(FONT, 38)
    badge_font = ImageFont.truetype(FONT, 26)

    for index, scene in enumerate(SCENES, start=1):
        img = Image.new("RGBA", (1080, 1920), (0, 0, 0, 0))
        draw = ImageDraw.Draw(img)

        draw.rounded_rectangle((42, 42, 302, 98), radius=20, fill=(18, 26, 48, 190))
        draw.text((68, 57), "嘴笨素材流", font=badge_font, fill=(255, 255, 255, 230))

        draw.rounded_rectangle((40, 1180, 1040, 1760), radius=36, fill=(8, 10, 18, 178))

        title_lines = wrap_text(draw, scene["title"], title_font, 900)
        body_lines = wrap_text(draw, scene["body"], body_font, 900)

        y = 1240
        for line in title_lines:
            draw.text((70, y), line, font=title_font, fill=(255, 255, 255, 245))
            y += 74
        y += 18
        for line in body_lines:
            draw.text((70, y), line, font=body_font, fill=(221, 230, 255, 225))
            y += 52

        draw.rounded_rectangle((40, 1770, 1040, 1840), radius=22, fill=(15, 20, 34, 160))
        draw.text((70, 1789), f"第 {index} 段", font=badge_font, fill=(235, 239, 255, 220))
        draw.text((165, 1789), "Pexels + IndexTTS2", font=badge_font, fill=(133, 197, 255, 220))

        img.save(OUT / f"scene{index}.png")


if __name__ == "__main__":
    main()
