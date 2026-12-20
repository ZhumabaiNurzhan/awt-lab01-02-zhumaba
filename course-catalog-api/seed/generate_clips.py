"""Optional authoring utility. Bundled MP4 files are ready to use without it.

Requires Pillow and imageio-ffmpeg.
"""
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent
SLIDES = {
    "frontend": [
        ("React components", "A component returns a piece of the interface.", "Compose small components into a page."),
        ("Props", "Pass data from a parent to a child through props.", "A course card can receive a title and credits."),
        ("State", "State stores values that change in the interface.", "Updating state causes React to render again."),
    ],
    "backend": [
        ("FastAPI routes", "A route maps an HTTP method and path to a function.", "GET /courses returns the course catalog."),
        ("Request data", "A Pydantic model describes the expected input.", "FastAPI reports invalid input to the client."),
        ("Service layer", "Keep application rules in reusable functions.", "REST and GraphQL can call the same service."),
    ],
    "database": [
        ("Tables and keys", "A primary key identifies one row.", "A foreign key connects rows in related tables."),
        ("Relationships", "An enrollment links a student to a course.", "A unique pair prevents duplicate enrollments."),
        ("Transactions", "A transaction groups changes into one unit.", "Commit saves the changes. Rollback discards them."),
    ],
}


def font(size: int):
    for path in ("DejaVuSans.ttf", "C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


def main():
    for name, slides in SLIDES.items():
        frames = []
        for index, (title, line1, line2) in enumerate(slides, 1):
            image = Image.new("RGB", (960, 540), "#142544")
            draw = ImageDraw.Draw(image)
            draw.rectangle((0, 0, 960, 12), fill="#6366f1")
            draw.text((55, 45), f"COURSE CATALOG   /   LESSON {index}", font=font(20), fill="#a5b4fc")
            draw.text((55, 150), title, font=font(46), fill="white")
            draw.text((55, 255), line1, font=font(23), fill="#e2e8f0")
            draw.text((55, 305), line2, font=font(23), fill="#e2e8f0")
            frames.append(image.tobytes())
        cmd = [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "960x540", "-r", "12", "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(ROOT / f"{name}.mp4")]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as process:
            for frame in frames:
                for _ in range(48):
                    process.stdin.write(frame)
            process.stdin.close()
            if process.wait() != 0:
                raise RuntimeError("Video generation failed")


if __name__ == "__main__":
    main()
