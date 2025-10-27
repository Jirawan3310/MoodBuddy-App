import React from "react";
import clsx from "clsx";

type Props = {
  emoji?: string;
  url?: string;          // เผื่ออนาคตใช้รูปจริง
  size?: number;         // px
  alt?: string;
  className?: string;
};

const Avatar: React.FC<Props> = ({ emoji = "🙂", url, size = 72, alt = "avatar", className }) => {
  return (
    <div
      className={clsx(
        "rounded-full bg-secondary overflow-hidden flex items-center justify-center",
        className
      )}
      style={{ width: size, height: size }}
      aria-label={alt}
    >
      {url ? (
        <img src={url} alt={alt} className="w-full h-full object-cover" />
      ) : (
        <span style={{ fontSize: Math.floor(size * 0.6) }}>{emoji}</span>
      )}
    </div>
  );
};

export default Avatar;
