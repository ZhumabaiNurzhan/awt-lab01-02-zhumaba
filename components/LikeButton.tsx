"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type LikeButtonProps = {
  initialLikes: number;
};

export default function LikeButton({ initialLikes }: LikeButtonProps) {
  const [likes, setLikes] = useState<number>(initialLikes);
  const [hasLiked, setHasLiked] = useState<boolean>(false);

  const handleLike = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();

    if (!hasLiked) {
      setLikes((prev) => prev + 1);
      setHasLiked(true);
    } else {
      setLikes((prev) => prev - 1);
      setHasLiked(false);
    }
  };

  return (
    <Button
      type="button"
      variant="like"
      size="default"
      onClick={handleLike}
      className={`rounded-full px-5 gap-2 ${
        hasLiked
          ? "bg-rose-500 text-white hover:bg-rose-600 shadow-md shadow-rose-200 scale-105 dark:bg-rose-600 dark:hover:bg-rose-500 dark:shadow-rose-950/40"
          : ""
      }`}
    >
      <span>{hasLiked ? "❤️" : "🤍"}</span>
      <span>{likes}</span>
    </Button>
  );
}
