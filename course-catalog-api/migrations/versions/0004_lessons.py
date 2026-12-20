"""Create ordered course lessons."""
from alembic import op
import sqlalchemy as sa

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "lessons",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), primary_key=True),
        sa.Column("course_id", sa.Text(), sa.ForeignKey("courses.id", ondelete="CASCADE"), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), server_default=sa.text("''"), nullable=False),
        sa.Column("duration_seconds", sa.Integer(), nullable=False),
        sa.Column("is_preview", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("video_key", sa.Text()),
        sa.Column("video_type", sa.Text()),
        sa.Column("video_size", sa.BigInteger()),
        sa.CheckConstraint("position >= 1", name=op.f("lessons_position_check")),
        sa.CheckConstraint("duration_seconds BETWEEN 1 AND 21600", name=op.f("lessons_duration_check")),
        sa.CheckConstraint("char_length(title) BETWEEN 3 AND 120", name=op.f("lessons_title_check")),
        sa.CheckConstraint("(video_key IS NULL AND video_type IS NULL AND video_size IS NULL) OR (video_key IS NOT NULL AND video_type IN ('mp4', 'webm') AND video_size > 0)", name=op.f("lessons_video_check")),
        sa.PrimaryKeyConstraint("id", name=op.f("lessons_pkey")),
    )
    op.create_index("lessons_course_id_idx", "lessons", ["course_id"])
    op.create_table(
        "lesson_progress",
        sa.Column("student_id", sa.BigInteger(), sa.ForeignKey("students.id", ondelete="CASCADE"), nullable=False),
        sa.Column("lesson_id", sa.BigInteger(), sa.ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("student_id", "lesson_id", name=op.f("lesson_progress_pkey")),
    )


def downgrade() -> None:
    op.drop_table("lesson_progress")
    op.drop_table("lessons")
